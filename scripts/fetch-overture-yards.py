#!/usr/bin/env python3
"""Overture Maps railway yards, building sites and open car parks around Seoul -> data/overture-yards.json.

Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL), read anonymously from S3 with pyarrow.
Underground, multi-storey and rooftop car parks are left out. Rings are kept to about 1 m, holes included.
Then run node scripts/paint-yards-seoul.mjs.
Usage: python3 scripts/fetch-overture-yards.py [release]
"""
import json, os, sys
import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data/overture-yards.json')
W, S, E, N = 126.76, 37.42, 127.19, 37.71
MIN = {'railway': 1500, 'construction': 1500, 'parking': 250}
SKIP = {'underground', 'multi-storey', 'rooftop', 'garage_boxes'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
rows = []
for typ, classes in (('land_use', ['railway', 'construction']), ('infrastructure', ['parking'])):
    d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type={typ}/', filesystem=s3, format='parquet')
    f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N)
         & (ds.field('bbox', 'ymax') > S) & ds.field('class').isin(classes))
    for r in d.to_table(filter=f, columns=['id', 'geometry', 'class', 'source_tags']).to_pylist():
        t = dict(r['source_tags'] or [])
        if t.get('parking') in SKIP or t.get('location') == 'underground' or t.get('layer', '0').startswith('-'): continue
        g = wkb.loads(r['geometry'])
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type != 'Polygon' or p.area * 110950 * 88237 < MIN[r['class']]: continue
            q = p.simplify(1e-5)
            rows.append([r['class'][0], [[c for x, y in ring.coords[:-1] for c in (round(x, 5), round(y, 5))]
                                         for ring in [q.exterior, *q.interiors]]])
rows.sort(key=lambda r: (r[0], r[1][0]))
with open(OUT, 'w') as f:
    f.write('{"source":"Overture Maps %s, OpenStreetMap contributors (ODbL)","kinds":{"r":"railway","c":"construction","p":"parking"},"rows":[\n' % REL)
    f.write(',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows) + '\n]}\n')
print(len(rows), {k: sum(r[0] == k for r in rows) for k in 'rcp'}, os.path.getsize(OUT) >> 10, 'KB')
