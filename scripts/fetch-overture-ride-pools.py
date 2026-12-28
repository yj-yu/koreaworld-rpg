#!/usr/bin/env python3
"""The pools of the water parks outside Seoul from Overture Maps (OpenStreetMap contributors, ODbL 1.0).

Writes data/grounds/ride-pools.json.gz in the form of the other files here (scripts/fetch-overture-grounds.py): one row for each pool whose middle lies in, or within
NEAR metres of, a place that data/grounds/rides-places.json calls a water park, paddling place or amusement park. Tags: park, the id of that place, and the name of the
pool where the map has one: it says which is the wave pool and which the river.

Run: python3 scripts/fetch-overture-ride-pools.py     needs pyarrow and shapely; reads the public bucket without a key
"""
import gzip
import json
import pathlib

import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely
import shapely.wkb

GROUNDS = pathlib.Path(__file__).resolve().parent.parent / 'data/grounds'
LAT, LON, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
NEAR = 15
LOOSE = .15  # metres a line may move when needless points go
KINDS = {'water', 'splash', 'amusement'}


def outline(line):
    x = z = 0
    out = []
    for dx, dz in zip(line[::2], line[1::2]):
        x, z = x + dx, z + dz
        out.append((x / 10, z / 10))
    return out


def packed(ring):
    line = shapely.LineString([((x - LON) * KX, (LAT - y) * KZ) for x, y, *_ in ring.coords]).simplify(LOOSE)
    points = [(round(x * 10), round(z * 10)) for x, z in line.coords][:-1]
    out = list(points[0])
    for (a, b), (x, z) in zip(points, points[1:]):
        out += [x - a, z - b]
    return out


def main():
    parks = json.loads(gzip.decompress((GROUNDS / 'parks.json.gz').read_bytes()))
    what = {p['id']: p['what'] for p in json.loads((GROUNDS / 'rides-places.json').read_text())['places']}
    places = sorted([(r[0], shapely.Polygon(outline(r[3])).buffer(NEAR)) for r in parks['rows'] if what[r[0]] in KINDS], key=lambda p: p[1].area)
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    data = ds.dataset(f"overturemaps-us-west-2/release/{parks['release']}/theme=base/type=water/", filesystem=s3, format='parquet')
    box = (ds.field('bbox', 'xmin') < 131) & (ds.field('bbox', 'xmax') > 124.5) & (ds.field('bbox', 'ymin') < 38.65) & (ds.field('bbox', 'ymax') > 33)
    rows = []
    for r in data.to_table(filter=box & (ds.field('class') == 'swimming_pool'), columns=['id', 'names', 'geometry']).to_pylist():
        shape = shapely.wkb.loads(r['geometry'])
        if shape.geom_type != 'Polygon':
            continue
        middle = shape.representative_point()
        at = shapely.Point((middle.x - LON) * KX, (LAT - middle.y) * KZ)
        park = next((i for i, area in places if area.contains(at)), None)
        if park:
            name = (r['names'] or {}).get('primary')
            rows.append([r['id'], 'pool', {'park': park, **({'name': name} if name else {})}, packed(shape.exterior)])
    rows.sort(key=lambda r: r[0])
    text = json.dumps({'source': parks['source'], 'release': parks['release'], 'rows': rows}, ensure_ascii=False, separators=(',', ':'))
    (GROUNDS / 'ride-pools.json.gz').write_bytes(gzip.compress(text.encode(), 9, mtime=0))
    print(len(rows), 'pools of', len({r[2]['park'] for r in rows}), 'places')


if __name__ == '__main__':
    main()
