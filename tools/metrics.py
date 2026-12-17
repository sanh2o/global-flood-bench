"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
"""All input flows in m³/s on an explicitly aligned regular grid. No interpolation."""
import math
import numpy as np

def paired(a,b):
    a,b=np.asarray(a,float),np.asarray(b,float)
    if a.ndim!=1 or not a.size or a.shape!=b.shape:
        raise ValueError("two aligned nonempty vectors required")
    return a,b

def ratio(a,b):
    return float(a/b) if b else None

def contingency(observed,predicted):
    o,p=paired(observed,predicted)
    if not (np.isin(o,[0,1]).all() and np.isin(p,[0,1]).all()):
        raise ValueError("mask nodata explicitly first")
    o,p=o.astype(bool),p.astype(bool)
    h,m,f=[int(x.sum()) for x in (o&p,o&~p,~o&p)]
    return dict(hits=h,misses=m,false_alarms=f,pod=ratio(h,h+m),far=ratio(f,h+f),
                csi=ratio(h,h+m+f),iou=ratio(h,h+m+f),f1=ratio(2*h,2*h+m+f))

def efficiency(o,p):
    d=((o-o.mean())**2).sum()
    return float(1-((o-p)**2).sum()/d) if d else None

def bias(o,p):
    return ratio(100*(p-o),o)

def hydrograph(obs,sim,*,step_h,thresholds=None,rain_mm=None,area_km2=None,
               train_peak=None,human_control="unknown",quality_flags=()):
    o,p=paired(obs,sim)
    if not math.isfinite(step_h) or step_h<=0: raise ValueError("step_h")
    if np.any(o<0): raise ValueError("flag sentinels or reverse flows before scoring")
    ok=np.isfinite(o)&np.isfinite(p)
    out=dict(n_total=len(o),n_valid=int(ok.sum()),missing_indices=np.flatnonzero(~ok).tolist(),
             negative_count=int((p<0).sum()),human_control=human_control,flags=list(quality_flags),
             warnings={k:None for k in ('2yr','5yr','10yr','bankfull')})
    out.update(dict.fromkeys("nse log_nse rmse kge r beta alpha peak_bias_pct timing_h volume_bias_pct runoff_rain_ratio extreme_tail".split()))
    if not ok.any():return out
    complete=bool(ok.all())
    o,p=o[ok],p[ok]
    r=float(np.corrcoef(o,p)[0,1]) if o.std() and p.std() else None
    a,b=ratio(p.std(),o.std()),ratio(p.mean(),o.mean())
    out.update(nse=efficiency(o,p),rmse=float(np.sqrt(((o-p)**2).mean())),r=r,alpha=a,beta=b)
    if None not in (r,a,b):out['kge']=1-math.dist((r,a,b),(1,1,1))
    if p.min()>=0:out['log_nse']=efficiency(np.log1p(o),np.log1p(p))
    for k,t in (thresholds or {}).items():
        if not math.isfinite(t) or t<=0: raise ValueError("threshold")
        out['warnings'][k]=contingency(o>=t,p>=t)
    if complete:
        out.update(peak_bias_pct=bias(o.max(),p.max()),volume_bias_pct=bias(o.sum(),p.sum()),
                   timing_h=float((p.argmax()-o.argmax())*step_h),
                   extreme_tail=None if train_peak is None else bool(o.max()>train_peak))
        if rain_mm is not None and area_km2 is not None:
            if area_km2<=0 or rain_mm<0 or not math.isfinite(rain_mm*area_km2):raise ValueError("rain/area")
            out['runoff_rain_ratio']=ratio(p.sum()*3600*step_h,rain_mm*area_km2*1000)
    return out

def peak_groups(obs,sim,years,training_q99):
    """Only complete water years supplied by caller. Top 1% uses frozen training cutoff."""
    o,p=paired(obs,sim)
    y=np.asarray(years)
    if y.shape!=o.shape or not np.isfinite([*o,*p,training_q99]).all():raise ValueError("incomplete")
    tail=o>=training_q99
    return dict(annual_max_bias_pct={str(i):bias(o[y==i].max(),p[y==i].max()) for i in np.unique(y)},
                top1_peak_bias_pct=bias(o[tail].max(),p[tail].max()) if tail.any() else None)

def check_split(train_end,cal_start,cal_end,test_start):
    if not train_end<cal_start<=cal_end<test_start:raise ValueError("overlap or reversed dates")

def interval(obs,lo,hi,level):
    y,l=paired(obs,lo)
    _,h=paired(obs,hi)
    if level not in (.8,.9) or (l>h).any() or not np.isfinite([y,l,h]).all():raise ValueError("interval")
    s=h-l+2/(1-level)*(np.maximum(l-y,0)+np.maximum(y-h,0))
    return dict(n=len(y),coverage=float(((l<=y)&(y<=h)).mean()),mean_width=float((h-l).mean()),winkler=float(s.mean()))

def split_radius(errors,level):
    s=np.abs(np.asarray(errors,float))
    if level not in (.8,.9) or s.ndim!=1 or not np.isfinite(s).all():raise ValueError("calibration")
    k=math.ceil((len(s)+1)*level)
    return float(np.partition(s,k-1)[k-1]) if k<=len(s) else None
