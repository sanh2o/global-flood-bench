"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from pathlib import Path
import json,sys,numpy as np,pandas as pd,subprocess,tempfile,yaml,hashlib
from tools import physics,extent
import rasterio
from rasterio.transform import from_origin
def test_area(root):
    p=root/'outline.geojson'
    p.write_text(json.dumps({'type':'Polygon','coordinates':[[[0,0],[.01,0],[.01,.01],[0,.01],[0,0]]]}))
    cfg=yaml.safe_load(Path('basin.yaml').read_text())
    cfg.update(boundary=str(p),osm_cache=str(root),outlet=[.005,.005])
    q=root/'setup.yaml';q.write_text(yaml.safe_dump(cfg))
    def check():return json.loads(subprocess.check_output([sys.executable,'-m','tools.catchment',q]))
    a=check()
    assert 1<a['area_km2']<1.3 and not a['cases']
    for k in ['roads','buildings']:
        coords=[(.001,.001),(.002,.001),(.002,.002),(.001,.001)]
        (root/k).write_text(json.dumps({'elements':[{'type':'way','geometry':[{'lon':x,'lat':y} for x,y in coords]}]}))
    a=check();assert a['mapped']['roads']['objects']==1 and a['cases']['low']['impervious']<a['cases']['high']['impervious']
    for i in [0,1]:
        with rasterio.open(root/f'{i}.tif','w',driver='GTiff',width=2,height=2,count=1,dtype='uint8',crs='EPSG:32643',transform=from_origin(5,50,1,1),nodata=255) as ds:ds.write(np.array([[1,i],[0,255]],'uint8'),1)
    assert extent.compare_masks(root/'0.tif',root/'1.tif')['iou']==.5
def test_runoff(node):
    d=pd.read_csv('docs/data/example.csv')
    report=json.loads(subprocess.check_output([node,'tools/compare.js','example.json']))
    s=report['items'][0]['result']['series']
    args=[d[k].values for k in ['rain','temp','pet']]
    for k,v in [('HBV',[200.,2.,.7,.15,.45,.06,.005,.12,6.,3.,4.,0.]),('SCS',[75.,.2,.2,8.,4.,0.])]:
        q=getattr(physics,k.lower())(*args,np.array(v),245.789871639/3.6)
        if k=='HBV':q=q[0]
        np.testing.assert_allclose(s[k],q[720:],rtol=1e-8)
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:test_area(Path(tmp))
    test_runoff(sys.argv[1] if len(sys.argv)>1 else 'node')
    print('Polygon, OSM, masks and two independent runoff replays passed')
