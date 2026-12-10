# Overture Maps base/land_use 교육 시설 면 중 초등학교(이름에 '초등학교')와 유치원(class kindergarten) → raw/overture/schools.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). 어린이보호구역 근사(scripts/build-school-zones.mjs)에 쓴다.
# 사용: python3 scripts/fetch-overture-schools.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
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
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/schools.json', 'w'), ensure_ascii=False)
print(len(rows), 'schools', sum(r['kind'] == 'es' for r in rows), 'elementary')
