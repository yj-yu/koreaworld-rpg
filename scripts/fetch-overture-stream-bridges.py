# Overture Maps transportation/segment (roads and paths) in Seoul flagged is_bridge or is_tunnel/is_covered, and water features
# tagged culvert -> raw/overture/stream-bridges.json. Used by scripts/fix-stream-crossings.mjs to tell a real small bridge
# from a covered stream where a ground road dips into a stream channel.
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-stream-bridges.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.755, 37.405, 127.235, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
tb = seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['id', 'class', 'geometry', 'road_flags'])

def ranges(lst, keys):
    out = []
    for f in lst or []:
        if any(v in keys for v in f.get('values') or []):
            b = f.get('between') or [0, 1]
            out.append([round(b[0], 4), round(b[1], 4)])
    return out

out = []
for r in tb.to_pylist():
    br, tn = ranges(r['road_flags'], ('is_bridge',)), ranges(r['road_flags'], ('is_tunnel', 'is_covered'))
    if not br and not tn: continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    out.append({'id': r['id'], 'c': r['class'], 'br': br, 'tn': tn, 'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
# waterway culverts (OSM tunnel=culvert on streams) from base/water
wat = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=water/', filesystem=s3, format='parquet')
wt = wat.to_table(filter=bb, columns=['id', 'subtype', 'class', 'geometry', 'source_tags', 'level'])
cul = []
for r in wt.to_pylist():
    tg = dict(r['source_tags'] or [])
    if not (tg.get('tunnel') in ('culvert', 'yes', 'flooded') or tg.get('covered') == 'yes' or (r['level'] or 0) < 0): continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    cul.append({'id': r['id'], 'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
out.sort(key=lambda r: r['id']); cul.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'bbox': [W, S, E, N], 'segments': out, 'culverts': cul}, open('raw/overture/stream-bridges.json', 'w'))
from collections import Counter
print(len(out), 'flagged segments', Counter(r['c'] for r in out).most_common(10), len(cul), 'culverts', round(time.time() - t0), 's')
