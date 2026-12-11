# Overture Maps base/infrastructure class parking_entrance (OSM amenity=parking_entrance) for Seoul
# -> public/data/parking-entrances.json {src, s: [x, z, kind, ...]} in game coordinates (manifest origin)
# kind: 0 entrance and exit or unknown, 1 entrance (name has 입구), 2 exit (name has 출구 and not 입구)
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-parking-entrances.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
O = json.load(open('public/chunks/manifest.json'))['origin']
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'parking_entrance'))
out = []
for r in d.to_table(filter=f, columns=['bbox', 'names']).to_pylist():
    b = r['bbox']; lat, lon = (b['ymin'] + b['ymax']) / 2, (b['xmin'] + b['xmax']) / 2
    n = ((r['names'] or {}).get('primary') or '').replace(' ', '')
    k = 0 if '출입구' in n else 1 if '입구' in n else 2 if '출구' in n else 0
    p = [round((lon - O['lon']) * O['kx']), round(-(lat - O['lat']) * O['kz']), k]
    # 6 m 안에 겹친 점은 하나만
    if not any(abs(q[0] - p[0]) < 6 and abs(q[1] - p[1]) < 6 for q in out): out.append(p)
out.sort()
json.dump({'src': f'OpenStreetMap amenity=parking_entrance via Overture Maps {REL} (ODbL); sign side, facing and shape estimated', 's': [v for p in out for v in p]}, open('public/data/parking-entrances.json', 'w'), separators=(',', ':'))
print(len(out), 'parking entrances')
