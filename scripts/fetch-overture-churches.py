# Overture Maps places 중 이름이 '교회'로 끝나는 곳(개신교 교회, 성당 제외) → raw/overture/churches.json
# 출처: Overture Maps Foundation (CDLA Permissive 2.0 / ODbL 섞임, places). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-churches.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time(); rows = []
for r in d.to_table(filter=f, columns=['id', 'geometry', 'names', 'taxonomy', 'basic_category', 'confidence']).to_pylist():
    nm = ((r['names'] or {}).get('primary') or '').strip()
    tx = (r['taxonomy'] or {}).get('primary') or ''
    if not nm.endswith('교회') or 'catholic' in tx or r['basic_category'] not in ('christian_place_of_worship', 'religious_organization'): continue
    g = wkb.loads(r['geometry'])
    rows.append({'id': r['id'], 'name': nm, 'lon': round(g.x, 7), 'lat': round(g.y, 7), 'conf': round(r['confidence'] or 0, 3)})
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/churches.json', 'w'))
print(len(rows), 'churches in', round(time.time() - t0), 's')
