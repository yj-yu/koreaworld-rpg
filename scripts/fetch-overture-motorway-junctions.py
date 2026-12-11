# Overture Maps base/infrastructure class motorway_junction (OSM highway=motorway_junction: IC, JC name and exit ref) for Seoul
# -> raw/overture/motorway-junctions.json [[lat, lon, name, ref, name_en], ...]
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-motorway-junctions.py [release]   next: node scripts/build-exit-signs.mjs
import json, sys, os
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'motorway_junction'))
out = []
for r in d.to_table(filter=f, columns=['bbox', 'names', 'source_tags']).to_pylist():
    b = r['bbox']; tg = dict(r['source_tags'] or [])
    out.append([round(b['ymin'], 6), round(b['xmin'], 6), (r['names'] or {}).get('primary'), tg.get('ref'), tg.get('name:en')])
os.makedirs('raw/overture', exist_ok=True)
json.dump(out, open('raw/overture/motorway-junctions.json', 'w'), ensure_ascii=False)
print(len(out), 'motorway junctions')
