#!/usr/bin/env python3
"""Overture Maps squares and other open paved places for walkers around Seoul -> data/overture-squares.json.

Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL), read anonymously from S3 with pyarrow.
Places on another level (layer), inside buildings, or laid with grass, sand, soil or timber, and sports grounds are left out. Rings are kept to about 1 m, holes included.
Then run node scripts/paint-squares-seoul.mjs.
Usage: python3 scripts/fetch-overture-squares.py [release]
"""
import json, os, sys
import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data/overture-squares.json')
W, S, E, N = 126.76, 37.42, 127.19, 37.71
MIN = 400
SOFT = {'grass', 'sand', 'compacted', 'ground', 'dirt', 'earth', 'gravel', 'fine_gravel', 'pebblestone', 'wood', 'step'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N)
     & (ds.field('bbox', 'ymax') > S) & (ds.field('subtype') == 'pedestrian'))
rows = []
for r in d.to_table(filter=f, columns=['geometry', 'names', 'source_tags']).to_pylist():
    t = dict(r['source_tags'] or [])
    if t.get('surface') in SOFT or 'leisure' in t or t.get('layer', '0') != '0' or 'level' in t or t.get('indoor', 'no') != 'no' or t.get('tunnel', 'no') != 'no' or t.get('bridge', 'no') != 'no' or t.get('location') == 'underground': continue
    g = wkb.loads(r['geometry'])
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'Polygon' or p.area * 110950 * 88237 < MIN: continue
        q = p.simplify(1e-5)
        rows.append(['a' if t.get('surface') == 'asphalt' else 's', [[c for x, y in ring.coords[:-1] for c in (round(x, 5), round(y, 5))]
                                                                     for ring in [q.exterior, *q.interiors]]])
rows.sort(key=lambda r: (r[0], r[1][0]))
with open(OUT, 'w') as f:
    f.write('{"source":"Overture Maps %s, OpenStreetMap contributors (ODbL)","kinds":{"s":"paved square","a":"asphalt square"},"rows":[\n' % REL)
    f.write(',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows) + '\n]}\n')
print(len(rows), {k: sum(r[0] == k for r in rows) for k in 'sa'}, os.path.getsize(OUT) >> 10, 'KB')
