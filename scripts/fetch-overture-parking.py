# Overture Maps base/infrastructure 주차장 면(class parking, Polygon) → raw/overture/parking.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 지하,다층,옥상 주차장(source_tags parking=underground|multi-storey|rooftop|garage_boxes)은 뺀다(지상 노면 주차장만).
# 사용: python3 scripts/fetch-overture-parking.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
SKIP = {'underground', 'multi-storey', 'rooftop', 'garage_boxes'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'parking'))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'geometry', 'source_tags'])
rows, skipped = [], 0
for r in tb.to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda p: p.area)
    if g.geom_type != 'Polygon': continue
    tags = dict(r['source_tags'] or [])
    if tags.get('parking') in SKIP or tags.get('location') == 'underground' or tags.get('layer', '0').startswith('-'): skipped += 1; continue
    rows.append({'id': r['id'], 'parking': tags.get('parking'), 'ring': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/parking.json', 'w'))
print(len(rows), 'surface lots,', skipped, 'skipped (underground,multi-storey,rooftop) in', round(time.time() - t0), 's')
