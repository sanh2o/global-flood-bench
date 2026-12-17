"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from pathlib import Path
import io,json
import numpy as np
from tools.daily import evidence,landscape
from tools.local_daily import run
from tools.surface import spill
def check():
    r=json.loads(Path('docs/data/regions.json').read_text())
    a=r['rows']
    sites=[s for s in a if s['source']=='CAMELS-IND']
    assert len(sites)==242 and len(a)==246
    groups={s['id']:s['group'] for s in sites}
    assert len(groups)==242 and len(set(groups.values()))==15
    assert sum(bool(s['skip']) for s in sites)==39
    for s in sites:
        assert len({groups[k] for k in s['peers']})==5
        assert all(groups[k]!=s['group'] for k in s['peers'])
        if s['skip']:assert s['metrics'] is None and s['effects'] is None
        else:
            assert s['high']>=10 and s['threshold']>0 and s['ntest']>=365 and s['ntrain']>=1095
            for k,x,y in [('gauge','daily','lag'),('adaptive','lag','adapt'),('history','short','daily'),('timing','smooth','daily')]:
                assert np.isclose(s['effects'][k],100*(1-s['metrics'][y]['mae']/s['metrics'][x]['mae']))
    assert evidence(a)==r['evidence'] and landscape(a)==r['matching']
    assert r['evidence']['gauge']['sites']['wins']==169
    assert r['evidence']['adaptive']['sites']['losses']==137
    z=np.ones((5,5));z[2,2]=0
    c=np.zeros_like(z,dtype=bool)
    assert spill(z,c).sum()==1
    c[2,2]=True
    assert spill(z,c).sum()==0
    v=run(io.StringIO('date,rain,q\n2000-01-01,1,3\n'),2000,2005,2007)
    assert 'skip' in v
    print('Daily results, exclusions, separated donors, local gaps and spill checks passed')
if __name__=='__main__':check()
