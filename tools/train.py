"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
"""Optional chronological fit for user-provided hourly catchment data."""
import argparse, json, random, sys, tempfile
from pathlib import Path
import pandas as pd,numpy as np
from . import nets,rl
from .adaptive import AdaptiveFlow
from .metrics import hydrograph
import lightgbm as lgb

class Fit:
    def __init__(self,epochs):
        self.epochs=epochs
        self.info={}
        self.history=[]
        self.loss=float('inf')
    def restore(self,model,opt):return 0
    def check(self):pass
    def commit(self,net,opt,epoch,train,valid,**extra):
        if not np.isfinite([train,valid]).all():raise ValueError('Unstable loss')
        self.history.append([epoch,float(train),float(valid)])
        if valid<self.loss:
            self.loss=valid
            self.best={k:v.detach().clone() for k,v in net.state_dict().items()}

def forest(d,kind):
    hybrid='+' in kind
    x=pd.DataFrame(d.hx if hybrid else d.X,index=d.idx)
    x.columns=['x'+str(i) for i in range(x.shape[1])]
    stop=d.pos('base_stop')
    if kind.startswith('LGB'):
        y=d.y-d.hbv if hybrid else d.y
        tr=np.flatnonzero(np.isfinite(y[:stop-1]))
        model=lgb.LGBMRegressor(n_estimators=160,num_leaves=16,n_jobs=1,verbosity=-1,deterministic=True,force_col_wise=True,random_state=41)
        model.fit(x.iloc[tr],y[tr])
        out=model.predict(x)+(d.hbv if hybrid else 0)
    else:
        model=AdaptiveFlow(int(d.idx[stop].timestamp())-1,residual=hybrid,trees=16)
        raw=[]
        for i,row in enumerate(x.to_dict('records')):
            if i==stop-1:model.freeze()
            ts=int(x.index[i].timestamp())+3600
            kw=dict(issue=ts,target=ts,latest_input=ts,physics_q=d.hbv[i] if hybrid else None)
            if i<stop-1 and np.isfinite(d.y[i]):model.learn(row,float(d.y[i]),available_at=ts,quality_ok=True,**kw)
            raw.append(0. if i<stop-1 else model.predict(row,**kw).raw)
        out=np.array(raw)
    d.out[kind]=np.maximum(0.,out)

def run(args):
    if args.epochs<1 or not 0<args.area<=1e8:raise ValueError('Positive epochs and area required')
    d=pd.read_csv(args.csv)
    d.index=pd.to_datetime(d.pop('time'),utc=True,errors='raise')
    if not (d.index.diff()[1:]==pd.Timedelta(hours=1)).all() or any(d.index!=d.index.floor('h')):raise ValueError('Use aligned UTC hours')
    if not np.isfinite(d[['rain','temp','pet']]).all().all() or (d[['rain','pet','q']]<0).any().any() or np.isinf(d.q).any():raise ValueError('Invalid weather or gauge')
    dates=['train','base_stop','policy_start','policy_stop','cal_start','test_start']
    config=dict(zip(dates,[d.index[0].strftime('%Y-%m-%dT%H:%M:%S'),*args.dates]))
    config['area_km2']=args.area
    i=[d.index.get_loc(pd.Timestamp(config[k],tz='UTC')) for k in dates]
    if min(np.diff(i))<192 or i[-1]>=len(d)-1:raise ValueError('Each chronological training block requires at least 192 hours')
    test=i[-1]
    obs=d.q.iloc[test:].values.copy()
    d.loc[d.index[test]:,'q']=np.nan
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/'params.json'
        p.write_text(json.dumps(dict(train_max=str(d.index[0]),best=dict(params=[200,2,.7,.15,.45,.06,.005,.12,6,3,4,0]))))
        config['hbv']=str(p)
        data=nets.Data(config,d)
    logs={};failures={}
    for k in [*nets.BASE,'HY3','RL1','RL2','ARF','ARF+HBV','LGB','LGB+HBV']:
        print('Training',k,file=sys.stderr,flush=True)
        try:
            if k.startswith(('ARF','LGB')):forest(data,k);continue
            random.seed(args.seed);np.random.seed(args.seed);nets.torch.manual_seed(args.seed)
            mod=rl if k.startswith('RL') else nets
            fit=Fit(args.epochs)
            net=mod.fit(data,k,fit)
            mod.apply(data,k,net)
            logs[k]=fit.history
        except Exception as e:
            failures[k]=type(e).__name__+' '+str(e)
    frame=d[['rain','temp','pet','q']].iloc[test-args.warm:test+len(obs)].copy()
    frame['q']=np.r_[np.full(args.warm,np.nan),obs]
    metrics={}
    for k,y in data.out.items():
        q=y[test:]*data.unit
        name='sim_'+k.replace('+','_')
        frame[name]=np.r_[np.full(args.warm,np.nan),q]
        metrics[k]=hydrograph(obs,q,step_h=1)
    path=Path(args.out)
    if path.exists() or path.with_suffix('.json').exists():raise FileExistsError('Use a new output name')
    frame.to_csv(path,index_label='time',date_format='%Y-%m-%dT%H:%M:%SZ')
    path.with_suffix('.json').write_text(json.dumps(dict(disclaimer=__doc__,config={k:v for k,v in config.items() if k!='hbv'},seed=args.seed,epochs=args.epochs,warm=args.warm,metrics=metrics,history=logs,failures=failures),allow_nan=False,indent=1))
    if failures:raise SystemExit('Partial output. Inspect the failure ledger.')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('csv');p.add_argument('out');p.add_argument('area',type=float)
    p.add_argument('dates',nargs=5,help='base stop, policy start, policy stop, calibration start, test start (UTC)')
    p.add_argument('--epochs',type=int,default=12);p.add_argument('--seed',type=int,default=41)
    p.add_argument('--warm',type=int,default=720)
    args=p.parse_args()
    if not 0<=args.warm<=960:raise ValueError('Use 0–960 spin-up hours')
    run(args)
