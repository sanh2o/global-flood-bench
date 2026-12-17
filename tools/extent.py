"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
"""Compare aligned, georeferenced flood masks on a common grid."""
import argparse, json
import numpy as np
import rasterio
from .metrics import contingency
def compare_masks(truth,sim):
    with rasterio.open(truth) as a,rasterio.open(sim) as b:
        if a.crs is None or a.crs!=b.crs or a.transform!=b.transform or a.shape!=b.shape:raise ValueError('Match grid, CRS and transform before comparing')
        counts=np.zeros(4,dtype='int64')
        for _,window in a.block_windows(1):
            x=a.read(1,window=window,masked=True)
            y=b.read(1,window=window,masked=True)
            ok=~(np.ma.getmaskarray(x)|np.ma.getmaskarray(y))
            i,j=x.data[ok],y.data[ok]
            if not (np.isin(i,[0,1]).all() and np.isin(j,[0,1]).all()):raise ValueError('Expect 0 dry, 1 wet, nodata excluded')
            counts+=np.bincount(i.astype(int)*2+j.astype(int),minlength=4)
        tn,fp,fn,tp=map(int,counts)
        if not counts.sum():raise ValueError('No jointly valid pixels')
        return dict(eligible=int(counts.sum()),hits=tp,misses=fn,false_alarms=fp,correct_dry=tn,iou=tp/(tp+fp+fn) if tp+fp+fn else None)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('observed');p.add_argument('predicted',nargs='+')
    a=p.parse_args()
    print(json.dumps(dict(disclaimer=__doc__,scores={f:compare_masks(a.observed,f) for f in a.predicted}),indent=2))
