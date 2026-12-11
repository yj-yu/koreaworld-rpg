# Overture Maps transportation/segment subtype=road speed_limits (OSM maxspeed) for Seoul -> raw/overture/speed-limits.json
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-speed-limits.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.41, 127.19, 37.72
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
tb = seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['id', 'class', 'geometry', 'speed_limits', 'names'])
out, n_all = [], 0
for r in tb.to_pylist():
    n_all += 1
    sl = r['speed_limits']
    if not sl: continue
    lims = []
    for s in sl:
        mx = s.get('max_speed')
        if not mx or mx.get('value') is None: continue
        v = mx['value'] * (1.609 if mx.get('unit') == 'mph' else 1)
        lims.append([round(v), s.get('between'), bool(s.get('when'))])
    if not lims: continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    out.append({'id': r['id'], 'cls': r['class'], 'name': (r['names'] or {}).get('primary'), 'lim': lims, 'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
out.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'segments': out}, open('raw/overture/speed-limits.json', 'w'))
from collections import Counter
print(n_all, 'road segments,', len(out), 'with speed limits', Counter(l[0] for r in out for l in r['lim']).most_common(10), Counter(r['cls'] for r in out).most_common(8), round(time.time() - t0), 's')
