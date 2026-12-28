#!/usr/bin/env python3
"""Which barriers of data/grounds/barriers.json.gz are areas in Overture Maps (OpenStreetMap contributors, ODbL 1.0).

The list of the barriers gives areas as rings without their last point and does not tell them from open lines. This writes the ids of the areas
to data/grounds/barrier-areas.json, for scripts/lib/grounds/barriers/lines.mjs, which closes their rings or draws thin ones as one line.

Run: python3 scripts/fetch-overture-barrier-areas.py     needs pyarrow and shapely; reads the public bucket without a key
"""
import gzip
import json
import pathlib

import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely.wkb

GROUNDS = pathlib.Path(__file__).resolve().parent.parent / 'data/grounds'


def main():
    known = json.loads(gzip.decompress((GROUNDS / 'barriers.json.gz').read_bytes()))
    ours = {row[0].split('/')[0] for row in known['rows']}
    classes = sorted({row[1] for row in known['rows']})
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    data = ds.dataset(f"overturemaps-us-west-2/release/{known['release']}/theme=base/type=infrastructure/", filesystem=s3, format='parquet')
    box = (ds.field('bbox', 'xmin') < 131) & (ds.field('bbox', 'xmax') > 124.5) & (ds.field('bbox', 'ymin') < 38.65) & (ds.field('bbox', 'ymax') > 33)
    table = data.to_table(filter=box & ds.field('class').isin(classes), columns=['id', 'geometry'])
    areas = sorted(r['id'] for r in table.to_pylist() if r['id'] in ours and shapely.wkb.loads(r['geometry']).geom_type.endswith('Polygon'))
    text = json.dumps({'source': known['source'], 'release': known['release'], 'areas': areas}, separators=(',', ':'))
    (GROUNDS / 'barrier-areas.json').write_text(text + '\n')
    print(len(areas), 'of', len(ours), 'barriers are areas')


if __name__ == '__main__':
    main()
