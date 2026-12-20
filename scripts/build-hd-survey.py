#!/usr/bin/env python3
"""Bake the off-line NGII height survey for data-hdmap. Standard library only."""

import argparse
from collections import Counter, OrderedDict
from datetime import datetime
from gzip import GzipFile
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import shutil
import tempfile
from zipfile import ZipFile

# These are the game's horizontal coordinates, not a national metric CRS.
ORIGIN = dict(lat=37.5665, lon=126.978, kx=88237.38064104556, kz=110950)
CELL_CM = 400_000
SCHEMA = {
    'A1': ('nodes', 'lt_p_a1node', 'Point', 'nodetype itsnodeid'),
    'A2': ('links', 'lt_l_a2link', 'MultiLineString',
           'fromnodeid tonodeid l_linkid r_linkid sectionid itslinkid roadrank roadtype roadno linktype laneno length'),
    'A3': ('driveways', 'lt_c_a3drivewaysection', 'MultiPolygon', 'kind roadtype'),
    'A4': ('sidewalks', 'lt_c_a4subsidiarysection', 'MultiPolygon',
           'subtype name direction gasstation lpgstation evcharger toilet'),
    'B2': ('surfaceLines', 'lt_l_b2surfacelinemark', 'MultiLineString', 'kind type l_linkid r_linkid'),
    'B3': ('surfaceMarks', 'lt_c_b3surfacemark', 'MultiPolygon', 'kind type linkid'),
    'C1': ('signals', 'lt_p_c1trafficlight', 'Point', 'type linkid ref_lane postid'),
    'C4': ('speedBumps', 'lt_c_c4speedbump', 'MultiPolygon', 'type linkid ref_lane'),
}
FLAGS = {1: 'missing_z', 2: 'z_out_of_range', 4: 'steep_step', 8: 'no_object_id'}
BY_NAME = {item[0]: code for code, item in SCHEMA.items()}


def checked(ok, message):
    if not ok:
        raise ValueError(message)


def attributes(code):
    return ['id', *SCHEMA[code][3].split(), 'updatedate']


def digest(f):
    h = sha256()
    for data in iter(lambda: f.read(1 << 20), b''):
        h.update(data)
    return h.hexdigest()


def compact(obj):
    return json.dumps(obj, separators=(',', ':'), allow_nan=False, ensure_ascii=False).encode()


def encode(code, feature, totals):
    """Lossless part topology. Horizontal quantization to 1 cm, heights in cm or null."""
    kind = SCHEMA[code][2]
    geom, prop = feature['geometry'], feature['properties']
    checked(geom['type'] == kind, f'Unexpected {code} geometry')
    data = geom['coordinates']
    fields = [prop.get(k) for k in attributes(code)]
    checked(all(v is None or type(v) in (int, float, str) for v in fields), 'Non-scalar road property')
    flags = 0 if fields[0] else 8
    lo_x = lo_z = 10**9
    hi_x = hi_z = -10**9
    count = 0

    def path(points):
        nonlocal lo_x, lo_z, hi_x, hi_z, flags, count
        x = z = 0
        h = None
        values = []
        for p in points:
            lon, lat = p[0], p[1]
            if not (120 < lon < 135 and 30 < lat < 44):
                raise ValueError('Expected lon, lat in Korea')
            a = round((lon - ORIGIN['lon']) * ORIGIN['kx'] * 100)
            b = round((ORIGIN['lat'] - lat) * ORIGIN['kz'] * 100)
            if a < lo_x:
                lo_x = a
            if a > hi_x:
                hi_x = a
            if b < lo_z:
                lo_z = b
            if b > hi_z:
                hi_z = b
            c = p[2] if len(p) > 2 else None
            if c is None:
                flags |= 1
                totals['missingVertices'] += 1
            elif type(c) not in (int, float) or not -200 <= c <= 2000:
                c = None
                flags |= 2
                totals['rangeVertices'] += 1
            else:
                c = round(c * 100)
            dx, dz = a - x, b - z
            dh = c
            if h is not None and c is not None:
                dh = c - h
                # Review abrupt changes. Preserve the observations, never level
                # a bridge, a tunnel or even a single suspect point here.
                if abs(dh) >= 50 and dh*dh*100 > 9*(dx*dx + dz*dz):
                    flags |= 4
            values.extend((dx, dz, dh))
            x, z, h = a, b, c
        count += len(points)
        return values

    if kind == 'Point':
        shape = path([data])
    elif kind == 'MultiLineString':
        shape = [path(line) for line in data]
        checked(all(len(s) >= 6 for s in shape), 'Empty or short line')
    else:
        shape = [[path(ring) for ring in poly] for poly in data]
        checked(all(poly and all(len(s) >= 9 for s in poly) for poly in shape), 'Empty or short ring')
    checked(count > 0, 'Empty geometry')
    totals['vertices'] += count
    for mask, name in FLAGS.items():
        if flags & mask:
            totals[name] += 1
    return [lo_x, lo_z, hi_x, hi_z], flags, fields, shape


class Bins:
    """Spool processed records to bounded open handles. Never clip an object at its home cell."""

    def __init__(self, tmp):
        self.tmp = Path(tmp)
        self.info = {}
        self.handles = OrderedDict()

    def close(self):
        while self.handles:
            self.handles.popitem()[1].close()

    def add(self, code, number, box, quality, properties, shape):
        l, t, r, b = box
        stem = f'{(l+r)//(2*CELL_CM)}_{(t+b)//(2*CELL_CM)}'
        item = self.info.get(stem)
        if item is None:
            item = self.info[stem] = {'bounds': list(box), 'counts': Counter()}
        else:
            a, c, d, e = item['bounds']
            item['bounds'] = [min(l, a), min(t, c), max(r, d), max(b, e)]
        item['counts'][code] += 1
        stream = self.handles.get(stem)
        if stream:
            self.handles.move_to_end(stem)
        else:
            if len(self.handles) >= 64:
                self.handles.popitem(last=False)[1].close()
            stream = self.handles[stem] = (self.tmp / stem).open('ab')
        stream.write(compact([code, number, box, quality, properties, shape]) + b'\n')

    def pack(self, folder):
        self.close()
        folder.mkdir()
        for stem, item in sorted(self.info.items()):
            target = folder / (stem + '.jsonl.gz')
            with (self.tmp / stem).open('rb') as inp, target.open('wb') as f:
                with GzipFile(filename='', mode='wb', fileobj=f, compresslevel=6, mtime=0) as out:
                    shutil.copyfileobj(inp, out)
            item['bytes'] = target.stat().st_size
            checked(item['bytes'] < 32 << 20, 'Oversize tile, review tile span')
            with target.open('rb') as f:
                item['sha256'] = digest(f)
        return self.info


def inventory(z, source):
    """The first archive's files list omits Seoul. Check every region against actual members."""
    checked(source['srs'].startswith('EPSG:4326 lon,lat') and 'KOGL Type 1' in source['license'],
            'Review CRS and attribution')
    counts, chunks = {}, {layer: [] for layer in SCHEMA}
    for region, meta in source['regions'].items():
        checked(re.fullmatch('[a-z]+(-[a-z]+)*', region), 'Bad region code')
        checked(set(meta['counts']) == set(BY_NAME), 'Incomplete layer coverage')
        counts[region] = {BY_NAME[k]: v for k, v in meta['counts'].items()}
    names = z.namelist()
    checked(len(set(names)) == len(names), 'Repeated ZIP member')
    for name in sorted(names):
        if name == 'manifest.json':
            continue
        parts = re.fullmatch(r'([a-z-]+)-([a-zA-Z]+)-[0-9]+\.geojson\.gz', name)
        checked(parts and parts[1] in counts and parts[2] in BY_NAME, 'Unrecognized ZIP member')
        chunks[BY_NAME[parts[2]]].append((parts[1], name))
    checked(counts and all(chunks.values()), 'Missing survey layers')
    return counts, chunks


def records(z, code, name):
    """Read the streaming FeatureCollection export, one feature per line."""
    layer, typename, _, _ = SCHEMA[code]
    with z.open(name) as f, GzipFile(fileobj=f) as g:
        first = g.readline().rstrip()
        header = json.loads(first + b']}')
        checked(header['type'] == 'FeatureCollection' and header['layer'] == layer and
                header['typename'] == typename and header['license'] == 'KOGL Type 1',
                'Review survey header')
        for line in g:
            row = line.strip()
            if row == b']}':
                checked(not g.read().strip(), 'Unexpected trailing data')
                return
            if not row:
                continue
            raw = row.removesuffix(b',')
            feature = json.loads(raw)
            key, dot, suffix = feature['id'].partition('.')
            checked(dot and key == typename and suffix.isdecimal() and str(int(suffix)) == suffix,
                    'Expected a numeric WFS identifier')
            yield int(suffix), sha256(raw).digest()[:16], feature
    raise ValueError('Truncated feature collection')


def build(archive, out, tmp, game):
    with ZipFile(archive) as z:
        source = json.loads(z.read('manifest.json'))
        stamp = datetime.fromisoformat(source['fetched'].replace('Z', '+00:00'))
        coverage, chunks = inventory(z, source)
        expected = json.loads(game.read_text(encoding='utf8'))['inputs'] if game else {}
        catalog = {
            'format': 'KO-OP survey 1', 'fetched': stamp.isoformat(),
            'source': '국토교통부 국토지리정보원 정밀도로지도, V-World WFS 2.0',
            'licence': 'KOGL Type 1', 'origin': ORIGIN, 'cellCm': CELL_CM,
            'row': ['layer', 'wfsNumber', 'bounds', 'flags', 'properties', 'geometry'],
            'flags': FLAGS, 'regionsBeforeDedup': coverage,
            'inputs': {}, 'layers': {},
        }
        actual = {r: Counter() for r in coverage}
        bins = Bins(tmp)
        try:
            for code, files in chunks.items():
                name, typename, geometry, _ = SCHEMA[code]
                seen = {}
                totals = Counter()
                for region, fn in files:
                    with z.open(fn) as data:
                        checksum = digest(data)
                    catalog['inputs'][fn] = checksum
                    for number, fingerprint, feature in records(z, code, fn):
                        actual[region][code] += 1
                        if number in seen:
                            checked(seen[number] == fingerprint, f'Conflicting {code} WFS number {number}')
                            totals['duplicates'] += 1
                            continue
                        seen[number] = fingerprint
                        bins.add(code, number, *encode(code, feature, totals))
                totals['objects'] = len(seen)
                catalog['layers'][code] = dict(name=name, typename=typename, geometry=geometry,
                                                fields=attributes(code), counts=totals)
                print(code, dict(totals), flush=True)
        finally:
            bins.close()
    for region, amounts in coverage.items():
        checked(actual[region] == Counter(amounts), 'Unexpected feature counts in ' + region)
    matched = sum(catalog['inputs'].get(k) == v for k, v in expected.items())
    catalog['gameInputs'] = dict(compared=len(expected), matched=matched)
    catalog['tiles'] = bins.pack(out / 'tiles')
    (out / 'index.json').write_text(json.dumps(
        catalog, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False) + '\n', encoding='utf8')
    print('Tiles', len(bins.info), 'bytes', sum(t['bytes'] for t in bins.info.values()),
          'game inputs matched', matched, '/', len(expected))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive', type=Path, help='Private archive, kept outside Git')
    p.add_argument('--out', type=Path, required=True, help='New directory in the data-hdmap worktree')
    p.add_argument('--compare', type=Path, help='Optional public/data/hd/sources.json from the game')
    args = p.parse_args()
    if args.out.exists():
        p.error('Choose a new directory. Existing surveys will not be overwritten.')
    with tempfile.TemporaryDirectory(prefix='hd-cells-') as tmp, tempfile.TemporaryDirectory(
            dir=args.out.parent, prefix='.hd-build-') as staging:
        build(args.archive, Path(staging), tmp, args.compare)
        Path(staging).rename(args.out)


if __name__ == '__main__':
    main()
