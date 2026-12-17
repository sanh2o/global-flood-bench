"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
"""Fetch one public input whose original content hash was recorded."""
import argparse,hashlib,json,urllib.request,urllib.parse
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('stage');p.add_argument('id',type=int);p.add_argument('destination',type=Path)
args=p.parse_args()
a=next((r for r in json.loads(Path('docs/data/receipts.json').read_text()) if r['stage']==args.stage and r['id']==args.id),None)
if not a or not a.get('url') or a.get('error') or not a.get('source_sha256') or a.get('http')!=200:raise SystemExit('No verified downloadable full response for this record')
if not a['url'].startswith('https://') or a.get('source_bytes',1e8)>16_000_000:raise SystemExit('Only small HTTPS inputs are eligible')
with urllib.request.urlopen(a['url'],timeout=30) as r:
    b=r.read(16_000_001)
if len(b)>16_000_000 or hashlib.sha256(b).hexdigest()!=a['source_sha256']:raise SystemExit('Source changed or requires different request parameters. No file written.')
with args.destination.open('xb') as f:f.write(b)
print(len(b),'bytes verified')
