"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from pathlib import Path
import hashlib,io,json,zipfile
import numpy as np
import pandas as pd
ID='14999580'
def load_india(archive):
    z=zipfile.ZipFile(archive)
    obs=pd.read_csv(z.open('streamflow_timeseries/streamflow_observed.csv'),low_memory=False)
    obs.index=pd.to_datetime(obs[['year','month','day']])
    attrs=pd.concat([pd.read_csv(z.open('attributes_csv/camels_ind_'+k+'.csv')).set_index('gauge_id') for k in ('name','topo','soil','land','anth')],axis=1)
    assert attrs.index.is_unique
    rows=[]
    for n,r in attrs.iterrows():
        rows.append(dict(id=str(n),name=r.cwc_site_name,group=r.river_basin,river=r.cwc_river,area=r.ghi_area,grade=r.slope_mean,trees=r.trees_frac,built=r.built_area_frac,soil=r.soil_conductivity_top,dams=r.num_dams,source='CAMELS-IND'))
    def get(r):
        k=r['id']
        f=pd.read_csv(z.open('catchment_mean_forcings/'+k.zfill(5)+'.csv'),usecols=['year','month','day','prcp(mm/day)'])
        f.index=pd.to_datetime(f[['year','month','day']])
        assert f.index.equals(obs.index)
        return pd.DataFrame({'q':obs[k],'rain':f['prcp(mm/day)']}),2000,2015,2021
    return rows,get
def design(r):
    s=pd.Series(r)
    d=s.index.day_of_year.to_numpy()
    return np.column_stack([np.sin(d*2*np.pi/365.25),np.cos(d*2*np.pi/365.25),s,s.shift(1),s.shift(2)]+[s.rolling(k).mean() for k in [3,7,14,30,60]])
def ridge(x,y,fit,test):
    a=x[fit];m=a.mean(0);sd=a.std(0);sd[sd<1e-9]=1
    a=(a-m)/sd
    w=np.linalg.solve(a.T@a+10*np.eye(a.shape[1]),a.T@(y[fit]-y[fit].mean()))
    return np.maximum(0,y[fit].mean()+((x[test]-m)/sd)@w)
def experiment(frame,first,cut,end):
    frame=frame.loc[str(first):str(end-1)].copy()
    assert frame.index.is_unique and (frame.index.diff()[1:]==pd.Timedelta(days=1)).all()
    assert frame.index[0].strftime('%m-%d')=='01-01' and frame.index[-1].strftime('%m-%d')=='12-31'
    q=frame.q.to_numpy(float,copy=True)
    q[~np.isfinite(q)|(q<0)]=np.nan
    r=frame.rain.where((frame.rain>=0)&np.isfinite(frame.rain))
    past=np.r_[np.nan,q[:-1]]
    t=frame.index.year<cut
    fixed=design(r)
    weekly=design(r.rolling(7).mean())
    gauge=np.column_stack([fixed,past])
    good=np.isfinite(q)&np.isfinite(gauge).all(1)&np.isfinite(weekly).all(1)
    train=np.flatnonzero(t&good);test=np.flatnonzero(~t&good)
    info=dict(years=[first,cut,end],q_train=float(np.isfinite(q[t]).mean()),q_test=float(np.isfinite(q[~t]).mean()),rain=float(r.notna().mean()),ntrain=len(train),ntest=len(test),possible=int((~t).sum()))
    info['support']=round(100*min(info['q_train'],info['q_test'],info['rain']),1)
    if len(train)<1095:return dict(**info,skip='Fewer than 1,095 training pairs')
    if len(test)<365:return dict(**info,skip='Fewer than 365 test pairs')
    threshold=float(np.quantile(q[train],.95));high=q[test]>threshold
    info.update(high=int(high.sum()),threshold=threshold)
    if threshold<=0 or high.sum()<10:return dict(**info,skip='Nonpositive threshold or fewer than ten high days')
    pred=dict(short=ridge(fixed,q,train[-365:],test),smooth=ridge(weekly,q,train,test),daily=ridge(fixed,q,train,test),lag=ridge(gauge,q,train,test))
    bias=0.;prev=None;adaptive=[]
    for j,i in enumerate(test):
        if prev is None or i!=prev+1:bias=0.
        adaptive.append(max(0.,pred['lag'][j]+bias))
        bias=.8*bias+.2*(q[i]-pred['lag'][j])
        prev=i
    pred['adapt']=np.array(adaptive)
    pred['persistence']=past[test]
    actual=q[test];den=((actual-actual.mean())**2).sum()
    metrics={}
    for k,x in pred.items():
        metrics[k]=dict(mae=float(np.abs(x-actual)[high].mean()),nse=float(1-((x-actual)**2).sum()/den) if den else None)
    effects={}
    for k,a,b in [('history','short','daily'),('timing','smooth','daily'),('gauge','daily','lag'),('adaptive','lag','adapt')]:
        base=metrics[a]['mae']
        effects[k]=100*(1-metrics[b]['mae']/base) if base else None
    return dict(**info,metrics=metrics,effects=effects)
def evidence(rows):
    # Disjoint at the named basin-group level. Nested stations do not get extra votes.
    def summarize(values):
        return dict(n=len(values),median=float(np.median(values)),wins=sum(v>1.e-9 for v in values),losses=sum(v< -1.e-9 for v in values),q25=float(np.quantile(values,.25)),q75=float(np.quantile(values,.75)))
    out={}
    for k in ['history','timing','gauge','adaptive']:
        xs=[(r['group'],r['effects'][k]) for r in rows if (r.get('effects') or {}).get(k) is not None and r['source']=='CAMELS-IND']
        grouped={g:float(np.median([v for j,v in xs if j==g])) for g in sorted({i for i,v in xs})}
        held={};errors=[];correct=0
        for g,y in grouped.items():
            rest=[v for j,v in grouped.items() if j!=g]
            held[g]=dict(**summarize(rest),observed=y)
            if abs(y)>1.e-9:
                rate=sum(v>1.e-9 for v in rest)/len(rest)
                errors.append((rate-int(y>0))**2)
                correct+=int((rate>.5)==(y>0))
        out[k]=dict(**summarize(list(grouped.values())),held=held,sites=summarize([v for g,v in xs]),brier=float(np.mean(errors)),correct=correct,decisions=len(errors))
    return out

def landscape(rows):
    # Exploratory and retrospective only. Descriptors include land cover mapped through 2022.
    sites=[r for r in rows if r['source']=='CAMELS-IND']
    def vector(r):
        return np.array([np.log(r['area']),r['grade'],r['trees'],r['built'],r['soil'],np.log1p(r['dams'])])
    scored=[r for r in sites if r.get('effects')]
    summary={}
    for site in sites:
        donors=[r for r in scored if r['group']!=site['group']]
        x=np.array([vector(r) for r in donors])
        distance=np.linalg.norm((x-vector(site))/np.maximum(1e-8,x.std(axis=0)),axis=1)
        winners={}
        for i in np.argsort(distance,kind='stable'):
            r=donors[i]
            winners.setdefault(r['group'],r)
        near=list(winners.values())[:5]
        site['peers']=[r['id'] for r in near]
        site['signals']={}
        for k in near[0]['effects']:
            v=[r['effects'][k] for r in near]
            estimate=float(np.median(v))
            site['signals'][k]=dict(median=estimate,wins=sum(t>0 for t in v),min=min(v),max=max(v))
            if site.get('effects'):
                observed=site['effects'][k]
                pooled=np.median([np.median([r['effects'][k] for r in donors if r['group']==g]) for g in winners])
                summary.setdefault(k,[]).append([abs(observed-estimate),abs(observed-pooled),int((estimate>0)==(observed>0)),int((pooled>0)==(observed>0))])
    return {k:dict(zip(['peer_mae','pooled_mae','peer_hit','pooled_hit'],np.mean(v,axis=0).tolist())) for k,v in summary.items()}

def main():
    import argparse
    ap=argparse.ArgumentParser(description='Reproduce the Indian station panel from the original archive.')
    ap.add_argument('archive',type=Path)
    ap.add_argument('output',type=Path)
    args=ap.parse_args()
    with args.archive.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
    if sha!='4f2794bbef42bcd6707afb45e1e0ae8f21f4a2a17bf8c82006dce4273c82c664':
        raise ValueError('Expected CAMELS-IND release 14999580, sufficient streamflow archive')
    rows,get=load_india(args.archive)
    for r in rows:r.update(experiment(*get(r)))
    rows=json.loads(pd.DataFrame(rows).to_json(orient='records',double_precision=14))
    obj=dict(rows=rows,evidence=evidence(rows),sha256=sha,matching=landscape(rows))
    args.output.write_text(json.dumps(obj,allow_nan=False))

if __name__=='__main__':main()
