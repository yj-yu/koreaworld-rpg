"""Extract rideable portions of mapped KP cycleways from the pinned OSM data.

Run after the street and terrain pages, shelters and atlas. This is a visual
sample, not a routing layer. Never bridge gaps or invent a road crossing.
"""
from collections import Counter
from itertools import product
from pathlib import Path
import json
import math
import sqlite3
import zlib

import numpy as np
import shapely as geom
from shapely.ops import substring
from sources import PUBLIC, MACRO, project
from shelters import World


def cells(line, size, pad):
    x, z, u, v = line.bounds
    return product(range(math.floor((x-pad)/size), math.floor((u+pad)/size)+1),
                   range(math.floor((z-pad)/size), math.floor((v+pad)/size)+1))


def clear_parts(world, line, stops):
    # Check the final packed game data, including trimmed roads, the
    # estimated width of the carriageway, custom plazas and tram tracks.
    cuts = []
    for gx, gz in cells(line, 500, 80):
        for kind in ('r', 'm'):
            for tag, _, half, item in world.slot(kind, gx, gz):
                if tag == 'path':
                    continue
                margin = half + (3 if tag == 'road' else 2)
                if geom.dwithin(line, item, margin):
                    cuts.append(item.buffer(margin))
    for gx, gz in cells(line, MACRO, 80):
        cuts.extend(t.buffer(4) for t in world.tracks(gx, gz) if geom.dwithin(line, t, 4))
    for tree, d in ((world.courts, 1.5), (stops, 5)):
        cuts.extend(tree.geometries[i].buffer(d)
                    for i in tree.query(line, predicate='dwithin', distance=d))
    if cuts:
        line = line.difference(geom.union_all(cuts))
    for part in geom.get_parts(line):
        if part.length >= 100:
            yield part


def samples(world, path):
    # A cyclist needs more than a narrow dry centre line. Reject wet banks,
    # steep slopes and sharp bends, with a metre for either end of the bike.
    n = math.ceil(path.length / 1.25)
    a = geom.get_coordinates(path.interpolate(np.linspace(0, path.length, n+1)))
    d = np.diff(a, axis=0)
    h = np.hypot(d[:, 0], d[:, 1])
    t = d / np.maximum(.01, h[:, None])
    ok = np.ones(n+1, dtype=bool)
    ok[1:-1] = (t[1:]*t[:-1]).sum(axis=1) > .965
    for side in (0, -.7, .7):
        pts = a + side*np.vstack([t, t[-1]])[:, ::-1]*[1, -1]
        y = np.array([world.floor(x, z) for x, z in pts], dtype=float)
        ok &= np.isfinite(y)
        grade = np.abs(np.diff(y)) < h*.145
        ok[1:] &= grade
        ok[:-1] &= grade
    for first, end in np.flatnonzero(np.diff(np.r_[False, ok, False])).reshape(-1, 2):
        lo, hi = first*path.length/n+1.5, (end-1)*path.length/n-1.5
        if hi-lo < 95:
            continue
        route = substring(path, lo, hi).simplify(.045).segmentize(45)
        yield np.rint(geom.get_coordinates(route)*10).astype(int)


def routes(db, root):
    world = World(root)
    stops = geom.STRtree([geom.Point(x/100, z/100)
                          for x, z, *_ in json.loads(zlib.decompress((root/'stops.bin').read_bytes(), -15))])
    query = """SELECT id, tags, shape FROM features WHERE kind='road'
               AND tags LIKE '%cycleway%' ORDER BY id"""
    tally = Counter()
    for fid, tags, data in db.execute(query):
        t = json.loads(tags)
        if t.get('highway') != 'cycleway':
            continue
        tally['mapped'] += 1
        if t.get('access', 'yes') not in ('yes', 'public', 'permissive', 'designated') or t.get('bicycle') in ('no', 'private'):
            tally['restricted'] += 1
            continue
        if t.get('bridge', 'no') != 'no' or t.get('tunnel', 'no') != 'no':
            continue
        line = project(geom.from_wkb(data))
        if line.length < 100:
            continue
        forward = t.get('oneway:bicycle', t.get('oneway'))
        if forward == '-1':
            line = line.reverse()
        one = int(forward in ('yes', 'true', '1', '-1'))
        for sub in clear_parts(world, line, stops):
            for pts in samples(world, sub):
                yield fid, one, pts
    print(dict(tally))


def bake():
    root = PUBLIC/'north'
    rows, ids, length = [], set(), 0
    db = sqlite3.connect('file:north.sqlite?mode=ro', uri=True)
    for fid, one, pts in routes(db, root):
        ids.add(fid)
        diff = np.diff(pts, axis=0)
        length += np.hypot(diff[:, 0], diff[:, 1]).sum()/10
        rows.append([one, *pts[0].tolist(), *diff.reshape(-1).tolist()])
    db.close()
    if not rows:
        raise ValueError('No eligible cycleway segments')
    raw = json.dumps(rows, separators=(',', ':')).encode()
    dest = root/'cycles.bin'
    dest.write_bytes(zlib.compress(raw, 9, wbits=-15))
    print(len(rows), 'segments on', len(ids), 'OSM ways,', round(length), 'm,', dest.stat().st_size, 'bytes')


if __name__ == '__main__':
    bake()
