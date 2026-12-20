#!/usr/bin/env python3
"""Read KO-OP survey tiles from a data-hdmap checkout or a local Git ref. No network."""
import argparse
import collections
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess
import sys


def require(value, message):
    if not value:
        raise ValueError(message)


def overlaps(a, b):
    return a[0] <= b[2] and a[2] >= b[0] and a[1] <= b[3] and a[3] >= b[1]


def expand(path):
    require(len(path) >= 3 and len(path) % 3 == 0, 'Bad coordinate stream')
    x = z = 0
    h = None
    result = []
    for i in range(0, len(path), 3):
        x += path[i]
        z += path[i+1]
        h = None if path[i+2] is None else (h or 0) + path[i+2]
        result.append((x/100, z/100, None if h is None else h/100))
    return result


def decode(kind, shape):
    if kind == 'Point':
        return expand(shape)[0]
    if kind == 'MultiLineString':
        return [expand(p) for p in shape]
    return [[expand(ring) for ring in poly] for poly in shape]


def rings(kind, geom):
    if kind == 'Point':
        yield (geom,)
    elif kind == 'MultiLineString':
        yield from geom
    else:
        for poly in geom:
            yield from poly


def inside_ring(x, z, ring):
    inside = False
    a, b, _ = ring[-1]
    for c, d, _ in ring:
        if (b > z) != (d > z) and x < a + (z-b)*(c-a)/(d-b):
            inside = not inside
        a, b = c, d
    return inside


class Window:
    def __init__(self, bounds, radius=None):
        l, t, r, b = self.bounds = bounds
        require(all(map(math.isfinite, bounds)) and r >= l and b >= t, 'Invalid window')
        self.x, self.z, self.radius = (l+r)/2, (t+b)/2, radius
        # A decimal edge such as 323.6 may round past 32360 cm.
        self.cm = [math.floor(l*100), math.floor(t*100), math.ceil(r*100), math.ceil(b*100)]

    def contains(self, x, z):
        if self.radius is not None:
            return math.hypot(x-self.x, z-self.z) <= self.radius
        l, t, r, b = self.bounds
        return l <= x <= r and t <= z <= b

    def segment(self, x, z, u, v):
        dx, dz = u-x, v-z
        if self.radius is not None:
            s = ((self.x-x)*dx+(self.z-z)*dz) / (dx*dx+dz*dz or 1)
            s = max(0, min(1, s))
            return self.contains(x+s*dx, z+s*dz)
        l, t, r, b = self.bounds
        lo, hi = 0, 1
        for a, delta, lower, upper in ((x, dx, l, r), (z, dz, t, b)):
            if delta == 0:
                if not lower <= a <= upper:
                    return False
            else:
                p, q = (lower-a)/delta, (upper-a)/delta
                lo, hi = max(lo, min(p, q)), min(hi, max(p, q))
                if lo > hi:
                    return False
        return True

    def touches(self, kind, geom):
        for ring in rings(kind, geom):
            x, z, _ = ring[-1] if kind == 'MultiPolygon' else ring[0]
            if self.contains(x, z):
                return True
            for a, b, _ in ring:
                if self.segment(x, z, a, b):
                    return True
                x, z = a, b
        # A small window may lie entirely in a large polygon or one of its holes.
        return kind == 'MultiPolygon' and any(
            inside_ring(self.x, self.z, poly[0]) and
            not any(inside_ring(self.x, self.z, hole) for hole in poly[1:]) for poly in geom)


class Survey:
    def __init__(self, root=None, ref=None):
        self.root = Path(root) if root else None
        self.ref = None
        if not self.root:
            try:
                self.ref = subprocess.check_output(
                    ['git', 'rev-parse', '--verify', '--end-of-options',
                     (ref or 'origin/data-hdmap')+'^{commit}'], stderr=subprocess.DEVNULL,
                    text=True).strip()
            except subprocess.CalledProcessError:
                raise ValueError('Fetch origin data-hdmap or specify --root /path/to/survey-3d') from None
        self.index = json.loads(self.read('index.json'))
        require(self.index['format'] == 'KO-OP survey 1', 'Unknown survey format')
        self.origin = self.index['origin']
        self.layers = self.index['layers']
        self.opened = 0

    def read(self, file):
        if self.root:
            return (self.root / file).read_bytes()
        return subprocess.check_output(['git', 'show', self.ref + ':survey-3d/' + file])

    def tile(self, stem, meta):
        require(re.fullmatch(r'-?\d+_-?\d+', stem), 'Invalid tile id')
        payload = self.read('tiles/' + stem + '.jsonl.gz')
        require(len(payload) == meta['bytes'] and
                hashlib.sha256(payload).hexdigest() == meta['sha256'], 'Corrupt tile ' + stem)
        self.opened += 1
        return payload

    def project(self, lon, lat):
        o = self.origin
        require(120 < lon < 135 and 30 < lat < 44, 'Use longitude, latitude in Korea')
        return (lon-o['lon'])*o['kx'], (o['lat']-lat)*o['kz']

    def lonlat(self, p):
        x, z, h = p
        o = self.origin
        q = [round(o['lon']+x/o['kx'], 9), round(o['lat']-z/o['kz'], 9)]
        if h is not None:
            q.append(h)
        return q

    def rows(self, window, layers, kind=None, oid=None):
        require(layers and layers <= self.layers.keys(), 'Unknown layer, use A1,A2,A3,A4,B2,B3,C1,C4')
        for stem, meta in self.index['tiles'].items():
            if not overlaps(window.cm, meta['bounds']) or layers.isdisjoint(meta['counts']):
                continue
            with gzip.GzipFile(fileobj=io.BytesIO(self.tile(stem, meta))) as stream:
                for line in stream:
                    if line[2:4].decode() not in layers:
                        continue
                    code, number, box, mask, attrs, shape = json.loads(line)
                    if not overlaps(window.cm, box):
                        continue
                    spec = self.layers[code]
                    props = dict(zip(spec['fields'], attrs, strict=True))
                    if (oid and props['id'] != oid) or (kind and str(props.get('kind')) != kind):
                        continue
                    geo = spec['geometry']
                    coords = decode(geo, shape)
                    if window.touches(geo, coords):
                        warnings = [v for k, v in self.index['flags'].items() if int(k) & mask]
                        yield code, number, props, geo, coords, warnings

    def feature(self, row, local=False):
        code, number, p, geo, coords, warnings = row
        if not local:
            def convert(points):
                if type(points) is tuple:
                    return self.lonlat(points)
                return [convert(s) for s in points]
            coords = convert(coords)
        return dict(type='Feature', id=f'{code}.{number}',
                    properties=dict(p, layer=code, warnings=warnings),
                    geometry=dict(type=geo, coordinates=coords))


def levels(rows, window, survey):
    """Find transverse A2 pairs with separated heights. Never infer a drivable clearance."""
    cells = collections.defaultdict(list)
    hits = {}
    for code, number, props, _, lines, warnings in rows:
        if code != 'A2' or warnings:
            continue
        for line in lines:
            for a, b in zip(line, line[1:]):
                x, z, h = a
                u, v, end = b
                if h is None or end is None or not window.segment(x, z, u, v):
                    continue
                dx, dz, dh = u-x, v-z, end-h
                length = math.hypot(dx, dz)
                if not length:
                    continue
                keys = [(i, j) for i in range(math.floor(min(x,u)/10), math.floor(max(x,u)/10)+1)
                        for j in range(math.floor(min(z,v)/10), math.floor(max(z,v)/10)+1)]
                for key in keys:
                    for prev, old, px, pz, ph, ex, ez, eh, norm in cells[key]:
                        det = dx*ez-dz*ex
                        if prev == number or abs(det) < .75*length*norm:
                            continue
                        t = ((px-x)*ez-(pz-z)*ex)/det
                        s = ((px-x)*dz-(pz-z)*dx)/det
                        if not (0 <= t < 1 and 0 <= s < 1):
                            continue
                        a1, a2 = x+t*dx, z+t*dz
                        y, py = h+t*dh, ph+s*eh
                        if abs(y-py) < 4 or not window.contains(a1, a2):
                            continue
                        def lane(n, p, height):
                            return dict(fid=f'A2.{n}', id=p['id'], roadtype=p['roadtype'],
                                        linktype=p['linktype'], sourceHeight=round(height, 3))
                        cur, prior = lane(number, props, y), lane(prev, old, py)
                        hits[prev, number] = dict(
                            lonlat=survey.lonlat([a1, a2, None]), x=round(a1, 3), z=round(a2, 3),
                            separation=round(abs(y-py), 3), upper=cur if y > py else prior,
                            lower=prior if y > py else cur)
                    cells[key].append((number, props, x, z, h, dx, dz, dh, length))
    return list(hits.values())


def emit(f, item):
    json.dump(item, f, ensure_ascii=False, allow_nan=False, separators=(',', ':'))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    source = p.add_mutually_exclusive_group()
    source.add_argument('--root', type=Path, help='Directory containing index.json and tiles/')
    source.add_argument('--ref', help='Local git ref containing survey-3d, default origin/data-hdmap')
    pick = p.add_mutually_exclusive_group(required=True)
    pick.add_argument('--bbox', type=float, nargs=4, metavar=('W', 'S', 'E', 'N'))
    pick.add_argument('--near', type=float, nargs=2, metavar=('LON', 'LAT'))
    pick.add_argument('--world', type=float, nargs=2, metavar=('X', 'Z'))
    pick.add_argument('--verify', action='store_true', help='Check every tile hash and the object totals')
    p.add_argument('--radius', type=float, default=120, help='Game metres for --near or --world')
    p.add_argument('--layers', help='Comma-separated layer codes, default all')
    p.add_argument('--kind', help='Match a kind code such as 501 or 530')
    p.add_argument('--id', help='Match a survey object reference in this area, possibly multiple results')
    p.add_argument('--format', choices=['geojson', 'game', 'summary', 'levels'], default='geojson')
    p.add_argument('--out', type=Path, help='Destination, defaults to stdout')
    a = p.parse_args()
    survey = Survey(a.root, a.ref)
    if a.verify:
        totals = collections.Counter()
        for stem, meta in survey.index['tiles'].items():
            survey.tile(stem, meta)
            totals.update(meta['counts'])
        require(totals == {k: v['counts']['objects'] for k, v in survey.layers.items()}, 'Totals mismatch')
        print('Verified', survey.opened, 'tiles,', sum(totals.values()), 'objects')
        return
    if a.bbox:
        w, s, e, n = a.bbox
        window = Window([*survey.project(w, n), *survey.project(e, s)])
    else:
        x, z = a.world or survey.project(*a.near)
        r = a.radius
        window = Window([x-r, z-r, x+r, z+r], r)
    layers = set(a.layers.upper().split(',')) if a.layers else set(survey.layers)
    if a.format == 'levels':
        require(not a.layers or layers == {'A2'}, 'Levels compare A2 lane links')
        layers = {'A2'}
    rows = survey.rows(window, layers, a.kind, a.id)
    info = {'source': survey.index['source'], 'fetched': survey.index['fetched'],
            'licence': survey.index['licence'], 'verticalDatum': 'unverified'}
    f = a.out.open('x', encoding='utf8') if a.out else sys.stdout
    try:
        if a.format == 'summary':
            counts = collections.Counter()
            issues = collections.Counter()
            for code, *_, warnings in rows:
                counts[code] += 1
                issues.update(warnings)
            emit(f, dict(info, objects=counts, flaggedObjects=issues, tiles=survey.opened))
        elif a.format == 'levels':
            emit(f, dict(info, unit='m', values='Interpolated A2 surface separations, not clearances',
                         crossings=levels(rows, window, survey)))
        else:
            game = a.format == 'game'
            if game:
                info.update(type='KO-OP survey', axes=['east_m', 'south_m', 'source_height_m'],
                            origin=survey.origin)
            else:
                info.update(type='FeatureCollection')
            f.write(json.dumps(info, ensure_ascii=False)[:-1] + ',"features":[')
            for i, row in enumerate(rows):
                f.write(',\n' if i else '\n')
                emit(f, survey.feature(row, game))
            f.write(']}')
        f.write('\n')
    except BaseException:
        if a.out:
            f.close()
            a.out.unlink(missing_ok=True)
        raise
    finally:
        if a.out:
            f.close()


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
