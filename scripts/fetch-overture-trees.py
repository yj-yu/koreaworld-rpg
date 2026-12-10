# Overture Maps base/land 나무 점(OSM natural=tree)과 가로수 줄(natural=tree_row) → raw/overture/trees.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-trees.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
from collections import Counter

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(['tree', 'tree_row']))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'class', 'source_tags', 'geometry'])
from shapely import wkb
rows = []
for r in tb.to_pylist():
    g = wkb.loads(r['geometry']); tags = dict(r['source_tags'] or [])
    pts = [(round(x, 7), round(y, 7)) for x, y in (g.coords if g.geom_type in ('Point', 'LineString') else [])]
    rows.append({'class': r['class'], 'pts': pts, 'species': tags.get('species:ko') or tags.get('species') or tags.get('genus') or tags.get('taxon'),
                 'leaf': tags.get('leaf_type'), 'h': tags.get('height'), 'circ': tags.get('circumference')})
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'rows': rows}, open('raw/overture/trees.json', 'w'), ensure_ascii=False)
print(len(rows), 'rows in', round(time.time() - t0), 's', dict(Counter(r['class'] for r in rows)),
      Counter(r['species'] for r in rows).most_common(12))
