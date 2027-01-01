"""Select freestanding public benches and bins. Pipe the rows to park-seats.mjs."""
import json
import math
import sys
import zlib

import numpy as np
import shapely as geom

from shelters import World, axes, public_nodes, rectangle
from sources import PUBLIC

# A point provides neither the direction of a seat nor its footprint.
# Face the nearest walkway, then a street if there is no closer walkway.
MARGIN = {'road': 1.3, 'path': .17, 'building': .62, 'bridge': 1.15, 'rail': 2.8}


def article(tags, _):
    if tags.get('indoor') == 'yes' or tags.get('level', '0') not in ('', '0'):
        return
    kind = tags.get('amenity')
    if kind in ('bench', 'waste_basket'):
        return int(kind == 'waste_basket')


def directions(point, near):
    lanes = (r for r in near if r[0] in ('path', 'road') and r[-1] > .1)
    used = set()
    for _, _, half, line, distance in sorted(lanes, key=lambda r: r[-1]-r[2]+3*(r[0] == 'road')):
        if distance-half > 19:
            continue
        at = line.project(point)
        a, b = [line.interpolate(t).coords[0] for t in (max(0, at-1.6), min(at+1.6, line.length))]
        if math.dist(a, b) < .1:
            continue
        angle = math.atan2(b[1]-a[1], b[0]-a[0])
        if np.subtract(line.interpolate(at).coords[0], point.coords[0]) @ axes(angle)[1] < 0:
            angle += math.pi
        yaw = round(math.degrees(angle)*100) % 36000
        if yaw not in used:
            yield yaw
            used.add(yaw)
        if len(used) == 6:
            return


def facing(p, near, benches, kind):
    angles = list(directions(p, near))
    if kind:
        yield from angles
        return
    # Seats in a line usually follow one path, even where another crosses it.
    # Prefer the local tangent that agrees with neighbouring mapped seats.
    close = benches.query(p, predicate='dwithin', distance=3.15)
    adjacent = [benches.geometries[i] for i in close if p.distance(benches.geometries[i]) > .1]

    def score(yaw):
        forward = axes(math.radians(yaw/100))[1]
        front = geom.Point(p.coords[0] + forward*1.02)
        blocked = any(front.distance(q) < 1.1 for q in adjacent)
        offset = sum(abs(np.subtract(q.coords[0], p.coords[0]) @ forward)
                     for q in adjacent if p.distance(q) > 1.98)
        return blocked, round(offset, 1)

    if adjacent:
        angles += [(a+18000) % 36000 for a in angles]
    yield from sorted(dict.fromkeys(angles), key=score)


def select(root):
    world = World(root)
    stops = json.loads(zlib.decompress((root / 'stops.bin').read_bytes(), -15))
    shelters = geom.STRtree([geom.Point(x/100, z/100) for x, z, *_ in stops])
    nodes = sorted(public_nodes(article))
    benches = geom.STRtree([geom.Point(pos) for _, pos, k in nodes if not k])
    occupied = []
    for fid, pos, kind in nodes:
        x, z = (round(v*100) for v in pos)
        p = geom.Point(x/100, z/100)
        if len(shelters.query(p, predicate='dwithin', distance=8)):
            continue
        if len(world.courts.query(p, predicate='dwithin', distance=1.3)):
            continue
        near = list(world.near(p))
        dims = (.63, .63) if kind else (1.88, .71)
        for yaw in facing(p, near, benches, kind):
            basis = axes(math.radians(yaw/100))
            area = rectangle(p.coords[0], basis, *dims)
            front = geom.Point(p.coords[0] + 1.02*basis[1])
            if len(world.courts.query(area, predicate='dwithin', distance=.61)):
                continue
            if any(area.distance(shape) < width + MARGIN[role] for role, _, width, shape, _ in near):
                continue
            if any(area.distance(other) < .45 or front.distance(other) < .35 or area.distance(at) < .35
                   for other, at in occupied):
                continue
            h = [world.floor(*v) for v in [*list(area.exterior.coords)[:4], p.coords[0]]]
            if None in h or max(h)-min(h) > (.071 if kind else .096):
                continue
            occupied.append((area, front))
            yield [x, z, yaw, kind, fid]
            break


if __name__ == '__main__':
    json.dump(list(select(PUBLIC / 'north')), sys.stdout, separators=(',', ':'))
