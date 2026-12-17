"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from .nets import *
from torch.distributions import Categorical

class Actor(nn.Module):
    def __init__(self,n,full):
        super().__init__()
        self.body=nn.Sequential(nn.Linear(n,48),nn.Tanh(),nn.Linear(48,32),nn.Tanh())
        self.pi=nn.Linear(32,9 if full else 3)
        self.value=nn.Linear(32,1)
    def forward(self,x):
        a=self.body(x)
        return self.pi(a),self.value(a).squeeze(-1)
class World:
    """Six hourly routing transitions per decision, shared physical mass balance."""
    def __init__(self,d,k):
        self.full=k=='RL2'
        self.x=T(d.feature('HY3' if self.full else 'RL1'))
        self.z=T(d.z)
        self.base=d.base
        self.frac=T([1-(1-d.rate)**v for v in (.40,1.,2.0)],dtype=torch.float64)
        if self.full:
            self.ex=T(d.experts())
            self.weights=T(np.column_stack([d.diag['HY3'][n] for n in EXPERTS]),dtype=torch.float64)
    def state(self,i,h):
        return torch.cat([self.x[i],torch.log1p(h[:,None]).float()],1)
    def step(self,i,h,act):
        f=self.frac[act%3]
        outputs=[];weights=[]
        for j in range(6):
            h=h+self.z[i+j,2]
            q=f*h
            if self.full:
                # adjust the supervised gate toward low / unchanged / high expert estimates.
                expert=self.ex[i+j]
                v=torch.log1p(10*expert)
                w=torch.softmax(self.weights[i+j].clamp_min(1e-9).log()+((act//3)-1)[:,None]*(v-v.mean(1,keepdim=True)),1)
                guide=((w*expert).sum(1)-self.base).clamp_min(0.)
                q=torch.minimum(.85*h,.45*q+.55*guide)
                weights.append(w)
            h=h-q
            outputs.append(q+self.base)
        return h,torch.stack(outputs,1),weights
def terminal(y,p,threshold):
    peak=(p.amax(1)-y.amax(1)).abs()/(.25+y.amax(1))
    lag=(p.argmax(1)-y.argmax(1)).abs()/24
    vol=(p.mean(1)-y.mean(1)).abs()/(.05+y.mean(1))
    event=(y>=threshold)|(p>=threshold)
    mis=((p>=threshold)^(y>=threshold)).sum(1)/event.sum(1).clamp_min(1)
    return -(.70*peak+.15*lag.clamp(max=3)+.35*vol+.2*mis)
@torch.no_grad()
def episode(env,net,idx,y,threshold,sample):
    states=[];actions=[];values=[];probs=[];pred=[]
    h=env.z[idx[:,0],3]
    for i in idx[:,::6].T:
        x=env.state(i,h)
        logits,v=net(x)
        dist=Categorical(logits=logits)
        a=dist.sample() if sample else logits.argmax(1)
        h,p,_=env.step(i,h,a)
        states.append(x);actions.append(a);values.append(v);probs.append(dist.log_prob(a));pred.append(p)
    p=torch.cat(pred,1)
    obs=y[idx]
    err=(torch.log1p(10*p)-torch.log1p(10*obs)).square()+.25*(p-obs).square()
    rewards=-err.reshape(len(idx),-1,6).mean(2).T.float()
    rewards[-1]+=terminal(obs,p,threshold).float()
    v=torch.stack(values)
    # GAE with bootstrap within episodes only. Targets never enter the state.
    advantage=torch.zeros_like(v)
    g=0.;next_v=0.
    for j in reversed(range(len(v))):
        g=rewards[j]+.985*next_v-v[j]+(.985*.94)*g
        advantage[j]=g;next_v=v[j]
    return [torch.cat(states),torch.cat(actions),torch.cat(probs),advantage.flatten(),(advantage+v).flatten()],rewards.sum(0).mean().item()
def fit(d,k,run):
    env=World(d,k)
    net=Actor(env.x.size(1)+1,env.full)
    opt=torch.optim.Adam(net.parameters(),lr=.00055)
    train=T(windows(d,d.pos('policy_start'),d.pos('policy_stop'),192,12))
    valid=T(windows(d,d.pos('policy_stop'),d.pos('cal_start'),192,48))
    y=T(d.y)
    weight=.1+y[train].amax(1).sqrt()
    threshold=float(np.nanquantile(d.y[:d.pos('base_stop')],.99))
    run.info.update(train_windows=len(train),validation_windows=len(valid),threshold_mm_h=threshold)
    start=run.restore(net,opt)
    for epoch in range(start,run.epochs):
        run.check()
        idx=train[torch.multinomial(weight,64,replacement=True)]
        (states,actions,logs,adv,target),reward=episode(env,net,idx,y,threshold,True)
        adv=(adv-adv.mean())/(adv.std()+1e-6)
        for _ in range(4):
            for j in torch.randperm(len(states)).split(256):
                logits,v=net(states[j])
                dist=Categorical(logits=logits)
                ratio=(dist.log_prob(actions[j])-logs[j]).exp()
                pol=-torch.minimum(ratio*adv[j],ratio.clamp(.8,1.2)*adv[j]).mean()
                value=F.smooth_l1_loss(v,target[j])
                obj=pol+.5*value-.012*dist.entropy().mean()
                opt.zero_grad();obj.backward();nn.utils.clip_grad_norm_(net.parameters(),.6);opt.step()
        _,score=episode(env,net,valid,y,threshold,False)
        run.commit(net,opt,epoch,-reward,-score,reward=reward,validation_reward=score,entropy=dist.entropy().mean().item())
    net.load_state_dict(run.best)
    return net.eval()
@torch.no_grad()
def apply(d,k,net):
    env=World(d,k)
    # Continuous deployment with the policy frozen. Vectorized MLP weights in NumPy.
    w=[(l.weight.numpy().astype(float),l.bias.numpy().astype(float)) for l in [net.body[0],net.body[2],net.pi]]
    arr=env.x.numpy()
    h=0.;p=[];act=[];weights=[]
    if env.full:
        expert=env.ex.numpy();wg=env.weights.numpy()
    rates=env.frac.numpy()
    for i in range(len(arr)):
        if i%6==0:
            x=np.append(arr[i],np.log1p(h))
            for a,b in w[:2]:x=np.tanh(a@x+b)
            action=int((w[2][0]@x+w[2][1]).argmax())
        h+=d.z[i,2];q=h*rates[action%3]
        if env.full:
            v=np.log1p(expert[i]*10)
            a=np.maximum(wg[i],1e-9)*np.exp((action//3-1)*(v-v.mean()))
            a/=a.sum()
            guide=max(0.,a@expert[i]-d.base)
            q=min(.85*h,.45*q+.55*guide)
            weights.append(a)
        h-=q
        act.append(action);p.append(q+d.base)
    p=np.array(p)
    assert np.isfinite(p).all() and p.min()>=0 and h>=0 and abs((p-d.base).sum()+h-d.z[:,2].sum())<1e-5
    d.out[k]=p
    d.diag[k]=dict(action=np.array(act),release_fraction=rates[np.array(act)%3])
    if env.full:d.diag[k].update({n:np.array(weights)[:,i] for i,n in enumerate(EXPERTS)})

