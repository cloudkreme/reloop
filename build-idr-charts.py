"""Rebuild chart inputs without copying customer details into the app."""
from pathlib import Path
import csv
import json

app = Path(__file__).resolve().parent
research = app.parent / 'Riset-ReLoop-ID'
data = app / 'data'
orders = json.loads((data / 'idr.json').read_text())
with (research / 'orders-simulated-IDR.csv').open(encoding='utf-8-sig') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == len(orders) == len(set(o['id'] for o in orders))
meta = {}
for o, r in zip(orders, rows):
    assert o['id'] == r['order_id']
    meta[o['id']] = dict(month=r['order_date'][:7], category=r['category'], label=int(r['was_returned']))
assert all(r['label'] in (0,1) for r in meta.values())
print(sorted(set(r['month'] for r in meta.values())), sorted(set(r['category'] for r in meta.values())))
with (research / 'DMC-portable' / 'test_scores.csv').open(encoding='utf-8-sig') as f:
    scores = list(csv.DictReader(f))
assert len(scores) == json.loads((data / 'dmc-audit.json').read_text())['n']
groups = []
for low in range(0,100,20):
    batch = [r for r in scores if min(99,int(float(r['probability'])*100))//20 == low//20]
    if batch:
        groups.append(dict(low=low,count=len(batch),predicted=sum(float(r['probability']) for r in batch)/len(batch),actual=sum(int(r['actual']) for r in batch)/len(batch)))
assert sum(x['count'] for x in groups) == len(scores)
print(groups)
(data / 'idr-charts.json').write_text(json.dumps(dict(meta=meta,history=groups),separators=(',',':'))+'\n')
