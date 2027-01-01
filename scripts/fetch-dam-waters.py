#!/usr/bin/env python3
"""The waters beside the mapped dams, from Overture Maps (OpenStreetMap contributors, ODbL 1.0): which side of a dam is the lake, and what it is called.

Writes data/grounds/dam-waters.json.gz: { source, release, rows: { id: { name, area, waters: [{ kind, name, area, probes, rings }] } } }
  id: as in data/grounds/dams.json.gz    name: of the dam, if the map has one    area: its line is an outline and not the crest
  kind: Overture class (reservoir, lake, river ...)    area: square metres
  probes: places inside the water on a grid of 7 by 7 over its box, where the running game reads its level (computeLakeLevel in public/app-ext/korea-stream.js)
  rings: the shore near the dam, cut off REACH metres round it. All places as in dams.json.gz: whole decimetres, differences after the first point

Run: python3 scripts/fetch-dam-waters.py [release]     after fetch-overture-grounds.py; needs pyarrow and shapely; reads the public bucket without a key
"""
import gzip
import json
import pathlib
import sys

import numpy as np
import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely
import shapely.wkb

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'data/grounds'
LAT, LON, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
REACH = 130  # metres
NEAR = 25    # metres between a dam and a water that belongs to it
LEAST = 60   # square metres of a shore piece


def to_grid(shape):
    return shapely.transform(shape, lambda a: np.column_stack([(a[:, 0] - LON) * KX, (LAT - a[:, 1]) * KZ]))


def points_of(line):
    x = z = 0
    out = []
    for i in range(0, len(line), 2):
        x += line[i]
        z += line[i + 1]
        out.append((x / 10, z / 10))
    return out


def packed(points):
    out, before = [], (0, 0)
    for x, z in points:
        p = (round(x * 10), round(z * 10))
        out += [p[0] - before[0], p[1] - before[1]]
        before = p
    return out


def probes(shape):
    x0, z0, x1, z1 = shape.bounds
    grid = [(x0 + (x1 - x0) / 8 * i, z0 + (z1 - z0) / 8 * j) for j in range(1, 8) for i in range(1, 8)]
    return [p for p in grid if shape.contains(shapely.Point(p))]


def pieces(shape):
    parts = [shape] if shape.geom_type == 'Polygon' else getattr(shape, 'geoms', [])
    return [p for p in parts if p.geom_type == 'Polygon' and p.area > LEAST]


def main():
    dams = json.loads(gzip.decompress((ROOT / 'dams.json.gz').read_bytes()))
    release = sys.argv[1] if len(sys.argv) > 1 else dams['release']
    shapes = {r[0]: shapely.LineString(points_of(r[3])) for r in dams['rows'] if len(r[3]) > 2}
    xs = [v for s in shapes.values() for v in (s.bounds[0], s.bounds[2])]
    zs = [v for s in shapes.values() for v in (s.bounds[1], s.bounds[3])]
    west, east = LON + min(xs) / KX - .01, LON + max(xs) / KX + .01
    south, north = LAT - max(zs) / KZ - .01, LAT - min(zs) / KZ + .01
    box = (ds.field('bbox', 'xmin') < east) & (ds.field('bbox', 'xmax') > west) & (ds.field('bbox', 'ymin') < north) & (ds.field('bbox', 'ymax') > south)
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    base = f'overturemaps-us-west-2/release/{release}/theme=base/type='
    read = lambda kind, what, columns: ds.dataset(base + kind + '/', filesystem=s3, format='parquet').to_table(filter=what, columns=columns).to_pylist()
    known = {r['id']: ((r['names'] or {}).get('primary'), 'Polygon' in shapely.wkb.loads(r['geometry']).geom_type)
             for r in read('infrastructure', box & (ds.field('class') == 'dam'), ['id', 'names', 'geometry'])}
    waters = []
    for r in read('water', box, ['id', 'names', 'class', 'geometry']):
        shape = shapely.wkb.loads(r['geometry'])
        if shape.geom_type in ('Polygon', 'MultiPolygon'):
            waters.append((r['id'], r['class'], (r['names'] or {}).get('primary'), shapely.make_valid(to_grid(shape))))
    tree = shapely.STRtree([w[3] for w in waters])
    rows = {}
    for key, line in sorted(shapes.items()):
        reach = shapely.box(*line.bounds).buffer(REACH, join_style='mitre')
        beside = [waters[i] for i in tree.query(line.buffer(NEAR)) if waters[i][3].distance(line) < NEAR]
        beside.sort(key=lambda w: (-w[3].area, w[0]))
        name, area = known[key.split('/')[0]]
        rows[key] = {'name': name, 'area': area, 'waters': [{
            'kind': kind, 'name': name, 'area': round(shape.area),
            'probes': packed(probes(shape)),
            'rings': [[packed(ring.coords[:-1]) for ring in (p.exterior, *p.interiors)] for p in pieces(shape.intersection(reach).simplify(.3))],
        } for _, kind, name, shape in beside]}
    text = json.dumps({'source': dams['source'], 'release': release, 'rows': rows}, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'dam-waters.json.gz').write_bytes(gzip.compress(text.encode(), 9, mtime=0))
    print(len(rows), 'dams,', sum(bool(r['waters']) for r in rows.values()), 'beside a water,', sum(bool(r['name']) for r in rows.values()), 'named')


if __name__ == '__main__':
    main()
