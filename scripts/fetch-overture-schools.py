# Overture Maps base/land_use 교육 시설 면 중 초등학교(이름에 '초등학교')와 유치원(class kindergarten) → raw/overture/schools.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). 어린이보호구역 근사(scripts/build-school-zones.mjs)에 쓴다.
# 사용: python3 scripts/fetch-overture-schools.py [release] [--korea]
#   --korea: 전국(남한) 범위를 raw/overture/schools-korea.json으로 (scripts/build-school-zones.mjs의 지방 구역 입력)
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

KOREA = '--korea' in sys.argv
A = [a for a in sys.argv[1:] if not a.startswith('--')]
REL = A[0] if A else '2026-11-18.0'
W, S, E, N = (124.5, 33.0, 131.0, 38.65) if KOREA else (126.76, 37.42, 127.19, 37.71)
OUT = 'raw/overture/schools-korea.json' if KOREA else 'raw/overture/schools.json'
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('subtype') == 'education'))
rows = []
for r in d.to_table(filter=f, columns=['id', 'class', 'names', 'geometry']).to_pylist():
    n = ((r['names'] or {}).get('primary') or '').replace(',', ',')
    if not ('초등학교' in n or r['class'] == 'kindergarten'): continue
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda p: p.area)
    if g.geom_type != 'Polygon': continue
    rows.append({'id': r['id'], 'kind': 'kg' if r['class'] == 'kindergarten' else 'es', 'name': n or None, 'ring': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open(OUT, 'w'), ensure_ascii=False)
print(len(rows), 'schools', sum(r['kind'] == 'es' for r in rows), 'elementary')
