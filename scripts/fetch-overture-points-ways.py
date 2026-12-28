#!/usr/bin/env python3
"""What the map has round the single things of data/grounds/points.json.gz, from Overture Maps (OpenStreetMap contributors, ODbL 1.0): the road or path beside each
of them, the ways that leave from each guidepost, and the names of boards, guideposts and artworks.

Writes data/grounds/points-ways.json.gz: `classes` and `rows` as scripts/fetch-overture-standing-ways.py describes them, and
  arms:  {id: [direction, class, ...]}  the ways that leave from a guidepost, clockwise. direction: degrees from +x (east) towards +z (south), from the post
         to the place 15 m along the way, class: its number in `classes`
  names: {id: name}

Run: python3 scripts/fetch-overture-points-ways.py     needs pyarrow and shapely; reads about a gigabyte of the public bucket without a key
"""
import importlib.util
import json
import gzip
import math
import pathlib

import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('standing_ways', HERE / 'fetch-overture-standing-ways.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

NAMED = ['information', 'artwork']
AT = 9        # metres from a guidepost within which a way passes it
ALONG = 15    # metres along the way at which its direction is read
SHORT = 6     # a way that ends sooner leads nowhere
SAME = 25     # degrees between two arms


def leaving(line, point):
    """Directions in which a way leaves from the place, in degrees"""
    at = line.project(point)
    for way in (-1, 1):
        room = at if way < 0 else line.length - at
        if room >= SHORT:
            there = line.interpolate(at + way * min(ALONG, room))
            yield round(math.degrees(math.atan2(there.y - point.y, there.x - point.x))) % 360


def apart(a, b):
    return abs((a - b + 180) % 360 - 180)


def names(release, wanted):
    data = ds.dataset(f'overturemaps-us-west-2/release/{release}/theme=base/type=infrastructure/', filesystem=pafs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
    box = (ds.field('bbox', 'xmin') < 131) & (ds.field('bbox', 'xmax') > 124.5) & (ds.field('bbox', 'ymin') < 38.65) & (ds.field('bbox', 'ymax') > 33)
    table = data.to_table(filter=box & ds.field('class').isin(NAMED), columns=['id', 'names'])
    found = {r['id']: r['names']['primary'].strip() for r in table.to_pylist() if r['names'] and r['names']['primary']}
    return {i: found[i.split('/')[0]] for i in sorted(wanted) if i.split('/')[0] in found}


def main():
    release, source, ids, points = base.things('points')
    rows = json.loads(gzip.decompress((base.GROUNDS / 'points.json.gz').read_bytes()))['rows']
    posts = [j for j, row in enumerate(rows) if row[2].get('information') in ('guidepost', 'route_marker', 'guidepost,_map')]
    tree, near = shapely.STRtree(points), shapely.STRtree([points[j] for j in posts])
    best, arms = {}, {}
    for lines, kinds in base.ways(release):
        base.note_nearest(best, tree, points, lines, kinds)
        for i, k in near.query(lines, predicate='dwithin', distance=AT).T:
            for to in leaving(lines[i], points[posts[k]]):
                arms.setdefault(posts[k], set()).add((round(lines[i].distance(points[posts[k]]), 1), to, kinds[i]))
    classes = sorted({row[4] for row in best.values()})
    out = {}
    for j, all_ways in sorted(arms.items()):
        kept = []
        for _, to, kind in sorted(all_ways):  # the nearest way first
            if all(apart(to, k[0]) >= SAME for k in kept):
                kept.append((to, kind))
        out[ids[j]] = [v for to, kind in sorted(kept) for v in (to, classes.index(kind))]
    wanted = [row[0] for row in rows if row[1] in NAMED]
    base.write('points', best, ids, source, release, arms=out, names=names(release, wanted))
    print(len(out), 'of', len(posts), 'guideposts have ways')


if __name__ == '__main__':
    main()
