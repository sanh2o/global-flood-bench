"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from pathlib import Path
import json,heapq,hashlib
import numpy as np
import shapely as sh
from collections import Counter
def spill(z,sink):
    # Minimum over all paths to a mapped channel or open edge of the highest traversed elevation.
    h,w=z.shape
    seen=sink.copy()
    seen[[0,-1],:]=True;seen[:,[0,-1]]=True
    res=z.copy()
    q=[(z[i,j],i,j) for i,j in zip(*np.where(seen))]
    heapq.heapify(q)
    while q:
        level,i,j=heapq.heappop(q)
        for u,v in [(i-1,j),(i+1,j),(i,j-1),(i,j+1)]:
            if 0<=u<h and 0<=v<w and not seen[u,v]:
                seen[u,v]=True
                res[u,v]=max(z[u,v],level)
                heapq.heappush(q,(res[u,v],u,v))
    return res-z

def profile(root,b,g,proj,crs,feat,z,ch):
    # b is WGS84, g is a projected metre polygon. feat contains clipped building
    # and culvert geometries. z and ch are co-registered on the 30 m grid.
    root=Path(root)
    if z.shape!=ch.shape or ch.dtype!=bool or not np.isfinite(z).all():
        raise ValueError('Need aligned elevations and a boolean river mask')
    streets=Counter();green=[];bmat=Counter();lens=Counter();hashes={}
    for k in ['roads','land','buildings','drainage']:
        raw=(root/k).read_bytes();hashes[k]=hashlib.sha256(raw).hexdigest()
        for o in json.loads(raw)['elements']:
            v=[(p['lon'],p['lat']) for p in o.get('geometry',[]) if p]
            if len(v)<2:continue
            tag=o.get('tags',{})
            if k in ['land','buildings']:
                if len(v)<4 or v[0]!=v[-1]:continue
                a=sh.make_valid(sh.Polygon(v))
            else:a=sh.LineString(v)
            if not a.intersects(b):continue
            clip=sh.transform(a,proj,interleaved=False).intersection(g)
            if clip.is_empty:continue
            if k=='land' and (tag.get('leisure')=='park' or tag.get('landuse') in ('orchard','forest','meadow','grass') or tag.get('natural') in ('wood','grassland','scrub')):
                green.append(clip)
            if k=='buildings' and clip.area>0:bmat[tag.get('building:material','unknown')]+=1
            if k=='roads' and clip.length>0:
                label=tag.get('surface','unknown')
                streets[label]+=1;lens[label]+=clip.length

    s=spill(z,ch)
    bn=sh.union_all(feat['buildings'])
    green=sh.union_all(green)
    def distrib(x):
        return dict(total=sum(x.values()),known=sum(x.values())-x['unknown'],tags=dict(x.most_common()))
    return dict(roads=distrib(streets),building=distrib(bmat),length_km=sum(lens.values())/1000,
        green=green.area/g.area,roof=bn.area/g.area,culverts=len(feat['culvert']),
        relief=np.percentile(z,95)-np.percentile(z,5),slope=np.median(np.hypot(*np.gradient(z,30))),
        pocket=float(np.mean(s>=.5)),z=np.rint(31*(z-z.min())/max(np.ptp(z),1e-9)).astype(int).ravel().tolist(),channel=np.flatnonzero(ch).tolist(),
        pockets=np.flatnonzero(s>=.5).tolist(),hashes=hashes,epsg=crs,bounds=list(g.bounds))
