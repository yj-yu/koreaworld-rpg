# Overture Maps base/infrastructure class lift_gate (OSM barrier=lift_gate, parking and entrance barrier arms) for Seoul
# -> public/data/lift-gates.json {src, s: [x, z, ...]} in game coordinates (manifest origin)
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-lift-gates.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
O = json.load(open('public/chunks/manifest.json'))['origin']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'lift_gate'))
out = []
for r in d.to_table(filter=f, columns=['bbox']).to_pylist():
    b = r['bbox']; lat, lon = (b['ymin'] + b['ymax']) / 2, (b['xmin'] + b['xmax']) / 2
    p = [round((lon - O['lon']) * O['kx']), round(-(lat - O['lat']) * O['kz'])]
    # 4 m 안에 겹친 차단기는 하나만
    if not any(abs(q[0] - p[0]) < 4 and abs(q[1] - p[1]) < 4 for q in out): out.append(p)
out.sort()
json.dump({'src': f'OpenStreetMap barrier=lift_gate via Overture Maps {REL} (ODbL); arm, post and booth shape estimated', 's': [v for p in out for v in p]}, open('public/data/lift-gates.json', 'w'), separators=(',', ':'))
print(len(out), 'lift gates')
