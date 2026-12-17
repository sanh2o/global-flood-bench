"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
import yaml, shapely as sh, numpy as np,pandas as pd, json, re, time
from pyproj import Transformer,CRS
from shapely.geometry import LineString,Polygon,Point
def transform(fn,geometry):return sh.transform(geometry,fn,interleaved=False)
from pathlib import Path
import hashlib,urllib.request,urllib.parse
def digest(data):return hashlib.sha256(data).hexdigest()
def get(u,key,licence,limit,verify,params,tries,root):
    body=urllib.parse.urlencode(params).encode()
    with urllib.request.urlopen(urllib.request.Request(u,data=body,headers={'User-Agent':'GlobalFloodBench watershed research'}),timeout=100) as response:
        raw=response.read(limit+1)
        if len(raw)>limit:raise ValueError('Request exceeds per-layer limit')
    verify(raw)
    (root/key).write_bytes(raw)
def conf(file):
    c=yaml.safe_load(Path(file).read_text())
    if not re.fullmatch('[a-z][a-z0-9_-]*',c['id']):raise ValueError('Invalid ID')
    path=Path(c['boundary'])
    geo=json.loads(path.read_text())
    if geo.get('type')=='FeatureCollection' and len(geo['features'])==1:geo=geo['features'][0]
    if geo.get('type')=='Feature':geo=geo['geometry']
    b=sh.from_geojson(json.dumps(geo))
    if b.geom_type not in ('Polygon','MultiPolygon') or not b.is_valid or b.is_empty:raise ValueError('Need one valid watershed polygon')
    w,s,e,n=b.bounds
    if not (-180<=w<e<=180 and -90<s<n<90 and e-w<180):raise ValueError('Use WGS84, split antimeridian crossings')
    area=CRS.from_proj4(f'+proj=laea +lat_0={b.centroid.y} +lon_0={b.centroid.x} +datum=WGS84 +units=m')
    proj=Transformer.from_crs(4326,area,always_xy=True).transform
    border=transform(proj,b)
    if c.get('outlet') and border.distance(transform(proj,Point(c['outlet'])))>500:raise ValueError('outlet too far from polygon')
    c['polygon_km2']=border.area/1e6
    c.setdefault('area_km2',c['polygon_km2'])
    if not np.isfinite(c['area_km2']) or c['area_km2']<=0:raise ValueError('invalid area')
    return c,b,border,proj
def hourly(c):
    f=Path(c['hourly'])
    a=pd.read_parquet(f) if f.suffix=='.parquet' else pd.read_csv(f,index_col=0)
    a.index=pd.to_datetime(a.index,utc=True)
    if len(a)<2 or not all(a.index.diff()[1:]==pd.Timedelta(hours=1)):raise ValueError('regular hourly UTC grid required')
    notes=[]
    for col in ['rain','temp','pet','q','era']:
        if col not in a:a[col]=np.nan
        if np.isinf(a[col]).any():raise ValueError(col)
    if a.rain.isna().any() or (a.rain<0).any():raise ValueError('observed or proxy precipitation required, never assume dry')
    for k,p in [('temp','temperature_if_missing_c'),('pet','pet_if_missing_mm_h')]:
        missing=int(a[k].isna().sum())
        if missing:
            notes.append(dict(field=k,assumed=c['assumptions'][p],hours=missing))
            a[k]=a[k].fillna(c['assumptions'][p])
    if (a[['q','era','pet']]<0).any().any():raise ValueError('negative input')
    return a,notes
layers={'drainage':'way["waterway"];way["man_made"~"^(pipeline|outfall|pumping_station|wastewater_plant)$"];node["waterway"];node["man_made"~"^(outfall|pumping_station)$"]',
        'water':'way["natural"~"^(water|wetland)$"];way["landuse"~"^(reservoir|basin)$"]',
        'roads':'way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|service|unclassified|living_street)(_link)?$"]',
        'land':'way["landuse"~"^(industrial|commercial|residential|forest|grass|meadow|farmland|retail)$"];way["leisure"="park"]',
        'buildings':'way["building"]'}
def collect(c,b):
    w,s,e,n=b.bounds
    if c['polygon_km2']>600 or (n-s)*(e-w)>.08:raise ValueError('supply local clipped OSM extracts for larger catchments')
    root=Path(c['osm_cache'])
    for kind,query in layers.items():
        if (root/kind).exists():continue
        q=f'[out:json][timeout:90][bbox:{s:.6f},{w:.6f},{n:.6f},{e:.6f}];({query};);out tags geom;'
        def verify(v):
            j=json.loads(v)
            if 'remark' in j:raise ValueError(j['remark'])
            if 'elements' not in j:raise ValueError('Invalid response')
            return v
        try:
            get('https://overpass-api.de/api/interpreter',c['id']+'-'+kind,'© OpenStreetMap contributors ODbL 1.0',140000000,verify,{'data':q},tries=2,root=root)
            (root/(c['id']+'-'+kind)).replace(root/kind)
        except Exception as exc:print('missing',kind,type(exc).__name__,file=sys.stderr,flush=True)
        time.sleep(6)
def audit(c,b,border,proj):
    root=Path(c['osm_cache']);rows={};build=[];details={};receipts={}
    for kind in layers:
        f=root/kind
        if not f.exists():
            rows[kind]=None;continue
        raw=f.read_bytes();j=json.loads(raw)
        if j.get('remark'):raise ValueError('incomplete '+kind)
        receipts[kind]=dict(sha256=digest(raw),asof=j.get('osm3s',{}).get('timestamp_osm_base'))
        num=0;length=surface=0.;width=0;skipped=0
        for v in j['elements']:
            t=v.get('tags',{})
            p=[(pt['lon'],pt['lat']) for pt in v.get('geometry',[]) if pt]
            area=kind in ('buildings','water','land')
            if v['type']=='node':a=Point(v['lon'],v['lat'])
            elif area and len(p)>3 and p[0]==p[-1]:a=Polygon(p)
            elif len(p)>1 and not area:a=LineString(p)
            else:skipped+=1;continue
            if not a.is_valid:skipped+=1;continue
            g=transform(proj,a).intersection(border)
            if g.is_empty:continue
            num+=1
            if g.area:
                surface+=g.area
                if kind=='buildings':build.append(g)
            else:length+=g.length
            if 'width' in t:width+=1
            if kind=='drainage':
                key=t.get('waterway',t.get('man_made','other'))
                details[key]=details.get(key,0)+1
                if t.get('tunnel')=='culvert':details['tagged culvert']=details.get('tagged culvert',0)+1
        rows[kind]=dict(objects=num,km=length/1000,gross_km2=surface/1e6,tagged_width=width,discarded=skipped)
    roof=sh.union_all(build).area/1e6 if build else None
    params=c['assumptions']
    cases={}
    for i,key in enumerate(['low','central','high']):
        width,u,k=[params[x][i] for x in ('street_width_m','unmapped_hard_fraction','effective_connected')]
        hard=((roof or 0)+(rows['roads'] or {}).get('km',0)*width/1000)/c['polygon_km2']
        cases[key]=dict(street_m=width,unmapped=u,connected=k,hard_proxy=hard,impervious=float(np.clip((hard+(1-min(hard,1))*u)*k,.01,.95)))
    return dict(id=c['id'],area_km2=c['area_km2'],polygon_km2=c['polygon_km2'],source=c['source'],vintage=c['osm_vintage'],mapped=rows,roof_union_km2=roof,details=details,receipts=receipts,cases=cases,
      attribution='© OpenStreetMap contributors · ODbL 1.0',unknown=['Pipe connectivity and capacity','Control operations','Tag completeness','Mapped objects present during floods'])

if __name__=='__main__':
    import sys
    c,b,g,p=conf(sys.argv[1])
    if '--fetch' in sys.argv:
        Path(c['osm_cache']).mkdir(parents=True,exist_ok=True)
        collect(c,b)
    a=audit(c,b,g,p)
    if not all(a['mapped'][k] for k in ['roads','buildings']):
        a['cases']={}
        a['unknown'].append('Missing buildings or roads. No runoff substitutions.')
    a['disclaimer']=__doc__
    a['boundary_hash']=digest(Path(c['boundary']).read_bytes())
    print(json.dumps(a,allow_nan=False,indent=2))
