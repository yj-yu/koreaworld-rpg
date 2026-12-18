# Overture Maps base land_use (subtype park) near Seoul: named parks people actually walk to.
# -> data/places/overture-parks.json  [name, lat, lon, area m2], used by scripts/bake-npc-parks.mjs
# Source: Overture Maps Foundation base theme (the land_use type is OpenStreetMap data, ODbL)
# Usage: python3 scripts/fetch-overture-parks.py [release]   (needs pyarrow and shapely: uv venv /tmp/ovenv; uv pip install pyarrow shapely)
import json, math, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds
from shapely import wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S) & (ds.field('subtype') == 'park'))
KX, KY = 111320 * math.cos(math.radians(37.56)), 110950
rows = []
for r in d.to_table(filter=f, columns=['names', 'class', 'geometry']).to_pylist():
    n = ((r['names'] or {}).get('primary') or '').translate(PUNCT).strip()
    if not n or not any('\uac00' <= ch <= '\ud7a3' for ch in n): continue
    g = wkb.loads(r['geometry'])
    if g.geom_type not in ('Polygon', 'MultiPolygon') or g.is_empty: continue
    p = g.centroid if g.contains(g.centroid) else g.representative_point()
    if not (W < p.x < E and S < p.y < N): continue
    rows.append([n, round(p.y, 5), round(p.x, 5), round(g.area * KX * KY), r['class'] or ''])
rows.sort(key=lambda x: (x[1], x[2], x[0]))
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation base land_use (OpenStreetMap contributors, ODbL 1.0)', 'cols': ['name', 'lat', 'lon', 'areaM2', 'class'], 'rows': rows},
          open('data/places/overture-parks.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(rows), Counter(x[4] for x in rows))
