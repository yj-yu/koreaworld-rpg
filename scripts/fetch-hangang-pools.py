#!/usr/bin/env python3
"""Fetch swimming pool polygons from Overture Maps base/water (class swimming_pool, OpenStreetMap contributors, ODbL)
into data/hangang/overture-pools.json. Reads the public S3 bucket anonymously with pyarrow.
scripts/build-hangang-pools.mjs keeps only the pools that the terrain drew as river level pits beside the Han.
Usage: python3 scripts/fetch-hangang-pools.py [release]"""
import json, os, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.48, 127.19, 37.61
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=water/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'swimming_pool'))
rows = []
for r in d.to_table(filter=f, columns=['id', 'names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'Polygon': continue
    rows.append({'id': r['id'], 'n': (r['names'] or {}).get('primary'), 'p': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
rows.sort(key=lambda r: r['id'])
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'hangang', 'overture-pools.json')
json.dump({'source': f'Overture Maps Foundation base/water class swimming_pool release {REL}, OpenStreetMap contributors (ODbL)', 'rows': rows}, open(out, 'w'), ensure_ascii=False)
print(len(rows), 'rows ->', out)
