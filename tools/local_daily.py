"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
import argparse,json
from pathlib import Path
import pandas as pd
from .daily import experiment
def run(file,first,cut,end):
    if not 1800<=first<cut<end<=2200:raise ValueError('Check year boundaries')
    a=pd.read_csv(file,usecols=['date','rain','q'])
    t=pd.to_datetime(a.pop('date'),format='%Y-%m-%d',errors='raise')
    if t.isna().any() or t.duplicated().any():raise ValueError('Invalid or duplicate date')
    a.index=t
    a=a.astype(float).reindex(pd.date_range(f'{first}-01-01',f'{end-1}-12-31',freq='D'))
    return experiment(a,first,cut,end)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('file',type=Path)
    for k in ['first','cut','end']:p.add_argument(k,type=int)
    result=run(**vars(p.parse_args()))
    print(json.dumps(dict(disclaimer=__doc__,result=result),indent=2,allow_nan=False))
