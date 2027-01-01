# Overture Maps base/water lines (rivers, streams, canals, drains) in Seoul, sampled every ~60 m, for the flood module of
# the social problem lab (research/seoulsim/social.mjs). -> data/social/overture-waterways.json
# Source: Overture Maps Foundation (base theme from OpenStreetMap, ODbL). Anonymous S3 via pyarrow.
# Usage: /tmp/ovenv/bin/python scripts/fetch-overture-waterways.py [release]   (uv pip install pyarrow shapely)
import json, sys, time, math
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.41, 127.19, 37.72
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=water/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
tb = d.to_table(filter=f, columns=['subtype', 'class', 'names', 'geometry', 'is_intermittent'])
KEEP = {'river', 'stream', 'canal', 'drain', 'ditch'}
rows, names = [], {}
kx = 111320 * math.cos(math.radians(37.5665)); kz = 110950
for r in tb.to_pylist():
    c = r['class'] or ''
    if c not in KEEP: continue
    g = wkb.loads(r['geometry'])
    lines = [g] if g.geom_type == 'LineString' else list(g.geoms) if g.geom_type == 'MultiLineString' else []
    nm = ((r['names'] or {}).get('primary') or '').strip()
    for ln in lines:
        cs = list(ln.coords)
        for (x0, y0), (x1, y1) in zip(cs, cs[1:]):
            L = math.hypot((x1 - x0) * kx, (y1 - y0) * kz); n = max(1, int(L // 60))
            for k in range(n): rows.append([round(y0 + (y1 - y0) * k / n, 5), round(x0 + (x1 - x0) * k / n, 5), c[0]])
        if nm: names[nm] = names.get(nm, 0) + 1
rows = sorted({(a, b): [a, b, c] for a, b, c in rows}.values())
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation, OpenStreetMap contributors (ODbL)',
           'cols': ['lat', 'lon', 'class r river s stream c canal d drain or ditch'], 'rows': rows}, open('data/social/overture-waterways.json', 'w'), separators=(',', ':'))
from collections import Counter
print(len(rows), 'points', Counter(x[2] for x in rows), sorted(names.items(), key=lambda kv: -kv[1])[:30])
