# Overture Maps base/infrastructure 벤치, 휴지통, 공중화장실 점 → raw/overture/street-furniture.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 실내(level, indoor, location=indoor|underground), 지하층(layer < 0)은 뺀다.
# 사용: python3 scripts/fetch-overture-street-furniture.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
CLS = ['bench', 'waste_basket', 'toilets']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(CLS))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'class', 'geometry', 'source_tags'])
rows, skipped = [], 0
for r in tb.to_pylist():
    g = wkb.loads(r['geometry'])
    tags = dict(r['source_tags'] or [])
    if tags.get('indoor') in ('yes', 'room') or tags.get('location') in ('indoor', 'underground') or tags.get('level', '0').startswith('-') or tags.get('layer', '0').startswith('-'): skipped += 1; continue
    p = g if g.geom_type == 'Point' else g.centroid
    row = {'id': r['id'], 'c': r['class'], 'lon': round(p.x, 7), 'lat': round(p.y, 7)}
    if g.geom_type != 'Point': row['area'] = 1
    if tags.get('backrest'): row['backrest'] = tags['backrest']
    if tags.get('direction'): row['dir'] = tags['direction']
    if tags.get('fee'): row['fee'] = tags['fee']
    if tags.get('building'): row['bld'] = tags['building']
    rows.append(row)
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/street-furniture.json', 'w'))
from collections import Counter
print(Counter(r['c'] for r in rows), skipped, 'indoor/underground skipped in', round(time.time() - t0), 's')
