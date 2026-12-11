# Overture Maps base/infrastructure class height_restrictor (OSM barrier=height_restrictor, maxheight) for Seoul
# -> public/data/height-bars.json {src, s: [[x, z, maxheight m], ...]} in game coordinates (manifest origin)
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-height-bars.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
O = json.load(open('public/chunks/manifest.json'))['origin']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'height_restrictor'))
out = []
for r in d.to_table(filter=f, columns=['bbox', 'source_tags']).to_pylist():
    tg = dict(r['source_tags'] or [])
    try: h = float(str(tg.get('maxheight', '')).replace('m', '').strip())
    except ValueError: continue
    if not 1.5 <= h <= 6: continue
    b = r['bbox']; lat, lon = (b['ymin'] + b['ymax']) / 2, (b['xmin'] + b['xmax']) / 2
    p = [round((lon - O['lon']) * O['kx'], 1), round(-(lat - O['lat']) * O['kz'], 1), h]
    # 같은 높이 막대가 6 m 안에 겹쳐 있으면 하나만
    if not any(q[2] == h and abs(q[0] - p[0]) < 6 and abs(q[1] - p[1]) < 6 for q in out): out.append(p)
out.sort()
json.dump({'src': f'OpenStreetMap barrier=height_restrictor via Overture Maps {REL} (ODbL); bar and sign shape estimated', 's': out}, open('public/data/height-bars.json', 'w'), separators=(',', ':'))
print(len(out), 'height bars')
