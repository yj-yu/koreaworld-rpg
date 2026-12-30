"""Filter offline island walk evidence. Python 3.10+, shapely>=2,<3.

python scripts/regional-services/island_components.py island-audit.json offsets.json

SGIS units can contain sea and several islands. They are exclusion boundaries,
not proof of a landing. Also require a small isolated ESA WorldCover component
and a walk checked by the game. Never move the underlying Wikidata point.
"""
import argparse
from collections import Counter
from functools import lru_cache
import gzip
import json
from math import floor, hypot, isfinite
from pathlib import Path
import zlib

from shapely import LineString, Point, Polygon, STRtree

ROOT = Path(__file__).resolve().parents[2]
SIDE = 400
CELL = 40
MAX_AREA = 1_000_000
MAX_DISTANCE = 120
MARGIN = 10
DIRECTIONS = ((40, 0), (-40, 0), (0, 40), (0, -40))


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def world(lon, lat):
    # scripts/lib/korea-cells.mjs, metres in the game's coordinate frame
    return (lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950


def ring(deltas):
    if len(deltas) < 6 or len(deltas) % 2:
        raise ValueError('Incomplete SGIS ring')
    x = z = 0
    for i in range(0, len(deltas), 2):
        x += deltas[i]
        z += deltas[i + 1]
        yield world(x / 1e6, z / 1e6)


def polygons(root):
    with gzip.open(root / 'data/places/regional-areas.json.gz') as f:
        source = json.load(f)
    if source['version'] != 1 or 'SGIS' not in source['attribution']:
        raise ValueError('Unexpected district snapshot')
    # One entry per polygon, not one per district. Keep all inner rings.
    for area, (_, _, parts) in enumerate(source['districts'], 1):
        for outer, *holes in parts:
            yield area, Polygon(list(ring(outer)), [list(ring(h)) for h in holes])


def landcover(root):
    @lru_cache(maxsize=12)
    def load(gx, gz):
        file = root / f'public/korea/lc_{gx}_{gz}.bin'
        if not file.exists():
            return None
        data = zlib.decompress(file.read_bytes(), -15)
        if data[:8] != b'SKLC\x90\x01(\x00' or len(data) < 8 + SIDE * SIDE:
            raise ValueError(f'Bad WorldCover tile {file}')
        return data

    def dry(x, z):
        gx, i = divmod(x // CELL, SIDE)
        gz, j = divmod(z // CELL, SIDE)
        tile = load(gx, gz)
        if tile is None or tile[8 + j * SIDE + i] == 255:
            return None  # absence of data cannot establish a water barrier
        return tile[8 + j * SIDE + i] != 13

    return dry


def neighbours(x, z):
    for dx, dz in DIRECTIONS:
        yield x + dx, z + dz


def centre(x, z):
    return x // CELL * CELL + CELL // 2, z // CELL * CELL + CELL // 2


def isolated(start, dry, inside):
    # A four-connected dry path out of the polygon could lead to the mainland.
    pending, seen = [start], {start}
    while pending:
        here = pending.pop()
        if not inside(*here):
            return False
        for cell in neighbours(*here):
            if cell in seen:
                continue
            land = dry(*cell)
            if land is None:
                return False
            if land:
                seen.add(cell)
                if len(seen) * CELL**2 > MAX_AREA:
                    return False
                pending.append(cell)
    return True


def verified_walk(candidate):
    path = candidate['path']
    if not isinstance(path, list) or len(path) < 2:
        return False
    if any(len(p) != 2 or not all(isfinite(n) for n in p) for p in path):
        return False
    x, z = candidate['x'], candidate['z']
    return (hypot(path[0][0] - x, path[0][1] - z) <= .01 and
            hypot(path[-1][0] - x, path[-1][1] - z) >= 12 and
            isfinite(candidate['height']) and candidate['cover'] not in (None, 3, 255))


class IslandFilter:
    def __init__(self, parts, dry, rows):
        self.areas, self.parts = zip(*parts)
        self.tree = STRtree(self.parts)
        self.dry = dry
        # Count all named pins, including those that were already walkable.
        self.counts = Counter(i for row in rows for i in self.hits(row['x'], row['z']))

    def hits(self, x, z):
        return self.tree.query(Point(x, z), predicate='intersects')

    def choose(self, row):
        x, z = row['x'], row['z']
        hits = self.hits(x, z)
        if len(hits) != 1 or not row['water'] or row.get('originWalk'):
            return 0
        i = hits[0]
        poly = self.parts[i]
        if (self.counts[i] != 1 or self.areas[i] != row['area'] or not poly.is_valid
                or not 0 < poly.area <= MAX_AREA or not poly.contains(Point(x, z))):
            return 0

        def inside(u, v):
            match = self.hits(u, v)
            return len(match) == 1 and match[0] == i and poly.contains(Point(u, v))

        def rank(p):
            return hypot(p['x'] - x, p['z'] - z), p['x'], p['z']

        # Cache only for this pin. Several 10 m samples share one 40 m cell.
        checked = {}
        for p in sorted(row['candidates'], key=rank):
            distance, u, v = rank(p)
            if distance > MAX_DISTANCE:
                break
            if not distance or type(u) is not int or type(v) is not int or u % 10 or v % 10:
                continue
            if not verified_walk(p) or not inside(u, v):
                continue
            # No cutting across a bay, inner hole or a shared boundary.
            line = LineString([(x, z), *p['path']])
            if (not poly.contains(line) or poly.boundary.intersects(line)
                    or poly.boundary.distance(Point(u, v)) < MARGIN):
                continue
            cell = centre(u, v)
            if cell not in checked:
                checked[cell] = (self.dry(*cell) and
                                 sum(self.dry(*q) is True for q in neighbours(*cell)) >= 2 and
                                 isolated(cell, self.dry, inside))
            if checked[cell]:
                return [u - x, v - z]
        return 0


def offsets(root, audit):
    if audit.get('version') != 1:
        raise ValueError('Unexpected island audit')
    rows = audit['rows']
    # An incomplete audit could make a shared polygon appear unambiguous.
    source = read(root / 'data/places/wikidata-nature.json')
    expected = Counter((name, *(floor(v + .5) for v in world(lon, lat)))
                       for _, name, lon, lat, kind in source['items'] if kind == 'Q23442')
    actual = Counter((p['name'], p['x'], p['z']) for p in rows)
    if not expected or actual != expected or any(n != 1 for n in actual.values()):
        raise ValueError('Missing, duplicated or stale island pins')
    if any(p['water'] is not (p['cover'] == 3) for p in rows):
        raise ValueError('Inconsistent water evidence')
    checker = IslandFilter(polygons(root), landcover(root), rows)
    return [[p['name'], p['x'], p['z'], checker.choose(p)] for p in rows if p['water']]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('audit', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--root', type=Path, default=ROOT)
    args = parser.parse_args()
    audit = read(args.audit)
    if audit.get('radius') != MAX_DISTANCE or audit.get('walk') != 12:
        raise ValueError('Run the complete 120 m audit with a 12 m walk')
    results = offsets(args.root, audit)
    args.output.write_text(json.dumps(results, ensure_ascii=False, separators=(',', ':')) + '\n',
                           encoding='utf8', newline='\n')
    print(len(results), 'water pins,', sum(bool(p[-1]) for p in results), 'offsets')
