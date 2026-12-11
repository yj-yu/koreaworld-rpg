# Overture Maps base/infrastructure class stop / give_way (OSM highway=stop, highway=give_way) for Seoul
# -> public/data/stop-signs.json {src, s: [[x, z, kind 0 stop / 1 give way], ...]} in game coordinates (manifest origin)
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-stop-signs.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
O = json.load(open('public/chunks/manifest.json'))['origin']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class').isin(['stop', 'give_way'])))
out = []
for r in d.to_table(filter=f, columns=['bbox', 'class']).to_pylist():
    b = r['bbox']; lat, lon = (b['ymin'] + b['ymax']) / 2, (b['xmin'] + b['xmax']) / 2
    out.append([round((lon - O['lon']) * O['kx'], 1), round(-(lat - O['lat']) * O['kz'], 1), 0 if r['class'] == 'stop' else 1])
out.sort()
json.dump({'src': f'OpenStreetMap highway=stop and give_way via Overture Maps {REL} (ODbL); facing side and sign shape estimated', 's': out}, open('public/data/stop-signs.json', 'w'), separators=(',', ':'))
print(len(out), 'signs')
