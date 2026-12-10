# Overture Maps base/land_use 운동장 면(class pitch, 종목 source_tags sport) → raw/overture/pitches.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기. 실내,지하,옥상(layer > 0 포함)은 뺀다.
# 사용: python3 scripts/fetch-overture-pitches.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'pitch'))
rows, skipped = [], 0
for r in d.to_table(filter=f, columns=['id', 'geometry', 'source_tags', 'surface']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda p: p.area)
    if g.geom_type != 'Polygon': continue
    t = dict(r['source_tags'] or [])
    if t.get('indoor') == 'yes' or t.get('location') in ('indoor', 'underground', 'roof', 'rooftop') or t.get('layer', '0') not in ('0', '') : skipped += 1; continue
    rows.append({'id': r['id'], 'sport': t.get('sport', ''), 'surface': r['surface'] or t.get('surface', ''), 'ring': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/pitches.json', 'w'))
from collections import Counter
print(len(rows), 'pitches,', skipped, 'skipped;', Counter(r['sport'] for r in rows).most_common(15))
