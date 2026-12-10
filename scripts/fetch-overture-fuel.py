# Overture Maps places 주유소,LPG 충전소,전기차 충전소 점 → raw/overture/fuel.json
# 출처: Overture Maps Foundation (places, CDLA Permissive 2.0 / ODbL 출처 포함). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-fuel.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
CATS = ['gas_station', 'fueling_station', 'ev_charging_station', 'charging_station']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time(); rows = []
for r in d.to_table(filter=f, columns=['id', 'names', 'taxonomy', 'basic_category', 'brand', 'confidence', 'geometry']).to_pylist():
    c = (r['taxonomy'] or {}).get('primary') or r['basic_category'] or ''
    if c not in CATS: continue
    p = wkb.loads(r['geometry'])
    b = r['brand'] or {}
    rows.append({'id': r['id'], 'c': c, 'name': ((r['names'] or {}).get('primary') or ''), 'brand': ((b.get('names') or {}).get('primary') or ''),
                 'conf': round(r['confidence'] or 0, 2), 'lat': round(p.y, 7), 'lon': round(p.x, 7)})
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/fuel.json', 'w'), ensure_ascii=False)
from collections import Counter
print(Counter(r['c'] for r in rows), 'in', round(time.time() - t0), 's')
