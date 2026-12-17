"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
import math,json
import numpy as np,pandas as pd
import torch
from torch import nn
from torch.nn import functional as F
from numba import njit
from pathlib import Path
from .catchment import hourly
torch.set_num_threads(1)
torch.set_num_interop_threads(1)
torch.use_deterministic_algorithms(True)
BASE=['DL1','DL2','DL3','HY1','HY2']
MODELS=BASE+['HY3','RL1','RL2']
EXPERTS=['HBV']+BASE
names=dict(DL1='LSTM',DL2='Causal TCN',DL3='Transformer',HY1='LSTM + HBV routing',HY2='HBV + neural residual',HY3='Supervised mixture',RL1='PPO + HBV routing',RL2='PPO + guided mixture',AVG='Equal weights',HBV='Fixed HBV')
T=torch.as_tensor
@njit
def bucket(r,t,e,x):
    fc,beta,lp,imp,k0,k1,k2,perc,uzl,dd,lag,base=x
    soil=fc*.5;up=low=snow=route=0.
    z=np.empty((len(r),6))
    for i in range(len(r)):
        w=r[i]
        if t[i]<=0:snow+=w;w=0.
        else:
            melt=min(snow,dd*t[i]/24)
            snow-=melt;w+=melt
        inf=(1-imp)*w
        rec=inf*(soil/fc)**beta
        soil+=inf-rec
        over=max(soil-fc,0.)
        soil-=over
        et=min(soil,e[i]*min(1.,soil/(fc*lp)))
        soil-=et
        up+=imp*w+rec+over
        per=min(up,perc);up-=per;low+=per
        fast=k0*max(up-uzl,0.);up-=fast
        mid=k1*up;up-=mid
        slow=k2*low;low-=slow
        supply=fast+mid+slow
        prev=route
        route+=supply
        release=route*(1-math.exp(-1/lag));route-=release
        z[i]=soil/fc,up,supply,prev,release,et
    return z
@njit
def routing(rates,supply):
    out=np.empty_like(supply)
    h=0.
    for i in range(len(rates)):
        h+=supply[i];out[i]=rates[i]*h;h-=out[i]
    return out,h
class Data:
    def __init__(self,c,d=None,case=None):
        self.c=c
        if d is None:d,_=hourly(c)
        self.d=d;self.idx=d.index
        self.unit=c['area_km2']/3.6
        params=json.loads(Path(c['hbv']).read_text())
        if pd.Timestamp(params['train_max'])>=pd.Timestamp(c['base_stop'],tz='UTC'):raise ValueError('future physics fit')
        self.par=np.array(params['best']['params'],float)
        if case is not None:self.par[3]=case
        self.base=self.par[-1]/self.unit
        self.rate=1-np.exp(-1/self.par[-2])
        self.y=d.q.to_numpy(float)/self.unit
        z=bucket(*(d[k].to_numpy(float) for k in ('rain','temp','pet')),self.par)
        self.z=z
        self.hbv=z[:,4]+self.base
        a=d.rain
        self.X=np.column_stack([np.log1p(a),np.log1p(a.rolling(3,min_periods=1).sum())/2,
          np.log1p(a.rolling(24,min_periods=1).sum())/3,np.log1p(a.rolling(168,min_periods=1).sum())/4,
          np.log1p(a.ewm(halflife=72,adjust=False).mean()),(d.temp-18)/12,d.pet,
          np.cos(self.idx.month*math.pi/6),np.sin(self.idx.month*math.pi/6)]).astype('f')
        self.hx=np.column_stack([self.X,z[:,0],np.log1p(z[:,1:4]),np.log1p(self.hbv*10)]).astype('f')
        assert np.isfinite(self.hx).all()
        self.out={'HBV':self.hbv}
        self.diag={}
    def pos(self,k):return self.idx.get_loc(pd.Timestamp(self.c[k],tz='UTC'))
    def feature(self,k):
        if k.startswith('DL'):return self.X
        if k=='HY3':return np.column_stack([self.hx,np.log1p(self.experts()*10)]).astype('f')
        return self.hx
    def experts(self):return np.column_stack([self.out[k] for k in EXPERTS])
class Net(nn.Module):
    def __init__(self,k,n,width=24):
        super().__init__()
        self.k=k
        if k in ['DL1','HY1','HY2']:
            self.net=nn.LSTM(n,width,batch_first=True)
        elif k=='DL2':
            self.net=nn.ModuleList([nn.Conv1d(n if i==0 else width,width,3,dilation=2**i) for i in range(6)])
        elif k=='DL3':
            self.input=nn.Linear(n,width)
            self.net=nn.TransformerEncoder(nn.TransformerEncoderLayer(width,4,64,dropout=0.,batch_first=True,activation='gelu'),2,enable_nested_tensor=False)
        else:self.net=nn.Sequential(nn.Linear(n,width),nn.Tanh(),nn.Linear(width,width),nn.Tanh())
        self.head=nn.Linear(width,6 if k=='HY3' else 1)
    def forward(self,x):
        if self.k=='DL2':
            h=x.transpose(1,2)
            for i,layer in enumerate(self.net):
                a=F.gelu(layer(F.pad(h,(2*2**i,0))))
                h=a+h if i else a
            h=h.transpose(1,2)
        elif self.k=='DL3':
            n=x.shape[1]
            pos=torch.arange(n).float()[:,None]*torch.exp(-torch.arange(0,24,2)*math.log(10000)/24)
            mask=torch.ones(n,n,dtype=torch.bool).triu(1)
            h=self.net(self.input(x)+torch.cat([pos.sin(),pos.cos()],1),mask=mask)
        elif self.k=='HY3':h=self.net(x)
        else:h=self.net(x)[0]
        a=self.head(h)
        if self.k=='HY3':return a.softmax(-1)
        a=a.squeeze(-1)
        if self.k=='HY1':return .025+.93*torch.sigmoid(a-1)
        if self.k=='HY2':return 2*torch.tanh(a)
        return torch.expm1(F.softplus(a).clamp(max=8))/10
def batches(d,k,idx):
    z=T(d.z[idx],dtype=torch.float32)
    exp=T(d.experts()[idx],dtype=torch.float32) if k=='HY3' else None
    return T(d.feature(k)[idx]),z,exp
def reconstruct(k,a,z,e,d):
    if k=='HY1':
        h=z[:,0,3];pred=[]
        for i in range(a.shape[1]):
            h=h+z[:,i,2]
            q=a[:,i]*h;h=h-q
            pred.append(q+d.base)
        return torch.stack(pred,1)
    if k=='HY2':return (z[:,:,4]+d.base)*a.exp()
    if k=='HY3':return (a*e).sum(-1)
    return a
def loss(y,p):
    # Normalized mm/hr, emphasize peaks and episode water volume.
    return ((torch.log1p(p*10)-torch.log1p(y*10))**2).mean()+.28*((p-y)**2).mean()+.045*((p.amax(1)-y.amax(1))**2).mean()+.35*((p.mean(1)-y.mean(1))**2).mean()
def frames(d,k,valid):
    a,b=('policy_start' if k=='HY3' else 'train','policy_stop' if k=='HY3' else 'base_stop')
    start=d.pos(b) if valid else d.pos(a)
    end=d.pos('cal_start' if k=='HY3' else 'policy_start') if valid else d.pos(b)
    return windows(d,start,end,96,48 if valid else 12)
def windows(d,start,end,length,step):
    j=np.arange(start,end-length+1,step)[:,None]+np.arange(length)
    j=j[np.isfinite(d.y[j]).all(1)]
    if not len(j):raise ValueError('no complete training or validation windows')
    return j
def fit(d,k,run):
    net=Net(k,d.feature(k).shape[1])
    opt=torch.optim.AdamW(net.parameters(),lr=.003)
    raw=[frames(d,k,i) for i in [False,True]]
    x=T(d.feature(k));z=T(d.z,dtype=torch.float32);y=T(d.y,dtype=torch.float32)
    e=T(d.experts(),dtype=torch.float32) if k=='HY3' else None
    def objective(j):
        a=net(x[j]);p=reconstruct(k,a,z[j],e[j] if e is not None else None,d)
        return loss(y[j][:,32:],p[:,32:])
    start=run.restore(net,opt)
    # torch fastpath ignores some masks in older versions. Keep only the explicit masked path.
    torch.backends.mha.set_fastpath_enabled(False)
    for epoch in range(start,run.epochs):
        order=torch.randperm(len(raw[0]))
        scores=[]
        for ids in order.split(64):
            run.check()
            val=objective(raw[0][ids.numpy()])
            opt.zero_grad();val.backward();nn.utils.clip_grad_norm_(net.parameters(),1.);opt.step()
            scores.append(val.item())
        with torch.no_grad():v=objective(raw[1]).item()
        run.commit(net,opt,epoch,float(np.mean(scores)),v)
    net.load_state_dict(run.best)
    return net.eval()
@torch.no_grad()
def apply(d,k,net):
    # 48 h of causal context for each subsequent 48 h block. No observed discharge inputs.
    torch.backends.mha.set_fastpath_enabled(False)
    x=d.feature(k);outputs=[]
    for i in range(0,len(x),48*96):
        starts=np.arange(i,min(i+48*96,len(x)),48)
        idx=starts[:,None]+np.arange(-48,48)
        a=net(T(x[np.clip(idx,0,len(x)-1)]))[:,48:]
        outputs.append(a.numpy().reshape((-1,6) if k=='HY3' else (-1,)))
    a=np.concatenate(outputs)[:len(x)]
    if k=='HY1':
        q,end=routing(a,d.z[:,2])
        assert abs(d.z[:,2].sum()-q.sum()-end)<1e-5
        d.diag[k]={'release_fraction':a}
        p=q+d.base
    elif k=='HY2':
        p=d.hbv*np.exp(a)
        d.diag[k]={'multiplier':np.exp(a)}
    elif k=='HY3':
        p=(d.experts()*a).sum(1)
        d.diag[k]={n:a[:,i] for i,n in enumerate(EXPERTS)}
        d.out['AVG']=d.experts().mean(axis=1)
    else:p=a
    if not np.isfinite(p).all() or p.min()<0:raise ValueError('invalid prediction')
    d.out[k]=p.astype(float)

