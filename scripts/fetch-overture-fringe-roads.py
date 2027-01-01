# Overture Maps transportation/segment (subtype road) around Seoul's edge -> raw/overture/fringe-roads.json
# Used by scripts/fill-fringe-roads.mjs to draw the Gyeonggi side of Seoul border chunks.
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-fringe-roads.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.755, 37.405, 127.235, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
tb = seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['id', 'class', 'subclass', 'geometry', 'road_flags', 'access_restrictions', 'level_rules'])

def ranges(lst, keys):
    out = []
    for f in lst or []:
        vals = f.get('values') or []
        if any(v in keys for v in vals):
            b = f.get('between') or [0, 1]
            out.append([round(b[0], 4), round(b[1], 4)])
    return out

out = []
for r in tb.to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    ow = 0
    for a in r['access_restrictions'] or []:
        if a.get('access_type') == 'denied' and (a.get('when') or {}).get('heading') in ('backward', 'forward') and not (a.get('when') or {}).get('mode'):
            ow = 1 if a['when']['heading'] == 'backward' else -1
    lv = 0
    for l in r['level_rules'] or []:
        if not l.get('between'): lv = l.get('value') or 0
    out.append({'id': r['id'], 'c': r['class'], 'sc': r['subclass'], 'br': ranges(r['road_flags'], ('is_bridge',)), 'tn': ranges(r['road_flags'], ('is_tunnel', 'is_covered')),
                'ow': ow, 'lv': lv, 'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
out.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'bbox': [W, S, E, N], 'segments': out}, open('raw/overture/fringe-roads.json', 'w'))
from collections import Counter
print(len(out), 'segments', Counter(r['c'] for r in out).most_common(14), round(time.time() - t0), 's')
