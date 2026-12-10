#!/usr/bin/env python3
"""Fetch Han River ferry terminals and piers from Overture Maps base/infrastructure (OpenStreetMap contributors, ODbL)
into data/hangang/overture-ferry.json. Reads the public S3 bucket anonymously with pyarrow.
Kept: class ferry_terminal (polygons and points) and pier polygons/lines between lon 126.76 and 127.19, lat 37.48 and 37.61.
Usage: python3 scripts/fetch-hangang-ferry.py [release]"""
import json, os, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.48, 127.19, 37.61
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(['ferry_terminal', 'pier']))
rows = []
for r in d.to_table(filter=f, columns=['id', 'class', 'names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'Point': coords = [[round(g.x, 7), round(g.y, 7)]]
    elif g.geom_type == 'Polygon': coords = [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]
    elif g.geom_type == 'LineString': coords = [[round(x, 7), round(y, 7)] for x, y in g.coords]
    else: continue
    rows.append({'id': r['id'], 'c': r['class'], 'n': (r['names'] or {}).get('primary'), 't': g.geom_type, 'p': coords})
rows.sort(key=lambda r: r['id'])
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'hangang', 'overture-ferry.json')
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump({'source': f'Overture Maps Foundation base/infrastructure release {REL}, OpenStreetMap contributors (ODbL)', 'rows': rows}, open(out, 'w'), ensure_ascii=False)
print(len(rows), 'rows ->', out)
