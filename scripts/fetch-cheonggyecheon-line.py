#!/usr/bin/env python3
"""Fetch the 청계천 centerline from Overture Maps (base/water, ODbL) into data/cheonggyecheon-line.json.
Needs pyarrow and shapely; reads the public S3 bucket anonymously. Usage: python3 scripts/fetch-cheonggyecheon-line.py"""
import json, os
import pyarrow.fs as pf, pyarrow.dataset as ds, pyarrow.compute as pc
import shapely, shapely.wkb, shapely.ops

s3 = pf.S3FileSystem(anonymous=True, region='us-west-2')
rel = sorted(i.path for i in s3.get_file_info(pf.FileSelector('overturemaps-us-west-2/release')))[-1]
d = ds.dataset(f'{rel}/theme=base/type=water', filesystem=s3, format='parquet')
f = (pc.field('bbox', 'xmin') < 127.06) & (pc.field('bbox', 'xmax') > 126.97) & (pc.field('bbox', 'ymin') < 37.58) & (pc.field('bbox', 'ymax') > 37.55)
rows = [r for r in d.to_table(filter=f, columns=['id', 'names', 'class', 'geometry']).to_pylist() if (r['names'] or {}).get('primary') == '청계천']
lines = [shapely.wkb.loads(r['geometry']) for r in rows]
lines, ids = [g for g in lines if g.geom_type == 'LineString'], [r['id'] for r, g in zip(rows, lines) if g.geom_type == 'LineString']
m = shapely.ops.linemerge(shapely.MultiLineString(lines))
out = {'source': f'Overture Maps Foundation base/water release {rel.rsplit("/", 1)[-1]} (ODbL), feature 청계천 class river LineString merged', 'ids': ids, 'line': [[round(x, 6), round(y, 6)] for x, y in m.coords]}
path = os.path.join(os.path.dirname(__file__), '..', 'data', 'cheonggyecheon-line.json')
json.dump(out, open(path, 'w'), ensure_ascii=False)
print(len(out['line']), 'points ->', path)
