# Overture Maps buildings 중 이름이 있는 고층 건물(높이 45 m 이상 또는 15층 이상) 대표점 → raw/overture/tower-names.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). 고층 건물 꼭대기 이름 글자(scripts/build-tower-names.mjs)에 쓴다.
# 사용: python3 scripts/fetch-overture-tower-names.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type=building/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ((ds.field('height') >= 45) | (ds.field('num_floors') >= 15)))
rows = []
for r in d.to_table(filter=f, columns=['id', 'names', 'height', 'num_floors', 'class', 'geometry']).to_pylist():
    nm = r['names'] or {}
    n = (nm.get('primary') or '').strip()
    if not n: continue
    ko = None
    for c in (nm.get('common') or []) if isinstance(nm.get('common'), list) else (nm.get('common') or {}).items():
        k, v = (c if isinstance(c, tuple) else (c.get('key'), c.get('value')))
        if k == 'ko': ko = v
    p = wkb.loads(r['geometry']).representative_point()
    rows.append({'id': r['id'], 'name': n, 'ko': ko, 'h': r['height'], 'fl': r['num_floors'], 'cls': r['class'], 'lat': round(p.y, 7), 'lon': round(p.x, 7)})
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/tower-names.json', 'w'), ensure_ascii=False)
print(len(rows), 'named tall buildings')
