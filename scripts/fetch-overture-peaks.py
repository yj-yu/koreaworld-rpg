# Overture Maps base land (class peak) near Seoul: named summits citizens hike to.
# -> data/places/overture-peaks.json  [name, lat, lon, elevation m or null], used by scripts/bake-npc-mountains.mjs
# Source: Overture Maps Foundation base theme (the land type is OpenStreetMap data, ODbL)
# Usage: python3 scripts/fetch-overture-peaks.py [release]   (needs pyarrow: python3 -m venv /tmp/ov; /tmp/ov/bin/pip install pyarrow)
import json, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds, pyarrow.compute as pc

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.72
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land/', filesystem=s3, format='parquet')
f = ((pc.field('bbox', 'xmin') > W) & (pc.field('bbox', 'xmax') < E) & (pc.field('bbox', 'ymin') > S) & (pc.field('bbox', 'ymax') < N)
     & (pc.field('class') == 'peak'))
t0 = time.time()
rows = []
for r in d.to_table(filter=f, columns=['names', 'elevation', 'bbox']).to_pylist():
    name = (r['names'] or {}).get('primary')
    if not name:
        continue
    b = r['bbox']
    rows.append([name.translate(PUNCT).strip(), round((b['ymin'] + b['ymax']) / 2, 5), round((b['xmin'] + b['xmax']) / 2, 5), r.get('elevation')])
rows.sort(key=lambda r: (r[1], r[2], r[0]))
json.dump({'release': REL, 'bbox': [W, S, E, N], 'cols': ['name', 'lat', 'lon', 'elevationM'], 'rows': rows},
          open('data/places/overture-peaks.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'named peaks', round(time.time() - t0), 's')
