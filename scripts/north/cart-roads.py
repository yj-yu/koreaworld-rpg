"""Match KP access road surfaces to the exact published records, in a private bake folder."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import sqlite3
import struct
import zlib

import numpy as np
import shapely as geom

from paging import decode
from sources import PUBLIC
from streets import lines, road_spec, split


def material(t):
    # Do not guess from the default width. Some tracks are explicitly sealed.
    if t.get('highway') not in ('track', 'service') or t.get('bridge', 'no') != 'no' or 'ford' in t:
        return
    surface = t.get('surface')
    grade = t.get('tracktype')
    if surface:
        if surface not in ('unpaved', 'ground', 'dirt', 'earth', 'gravel', 'compacted',
                           'grass', 'fine_gravel', 'sand'):
            return
    elif grade not in ('grade2', 'grade3', 'grade4', 'grade5'):
        return
    if grade == 'grade1':
        return
    if surface == 'sand':
        return 3
    if t['highway'] == 'service' or grade == 'grade2' or surface in ('gravel', 'compacted', 'fine_gravel'):
        return 2
    return 1


def access_roads(db):
    # Supply only candidate rows to the same clipping and way filters as streets.py.
    class Roads:
        def execute(self, sql):
            for row in db.execute(sql):
                if row[1] == 'road' and material(json.loads(row[2])):
                    yield row

    for fid, _, line, tags in lines(Roads()):
        spec = road_spec(tags, fid)
        if not spec:
            continue
        c, one, width, _ = spec
        if c != 5 or not 25 <= width <= 46:
            continue
        pts = np.rint(geom.get_coordinates(line.segmentize(95)) * 10).astype(int).tolist()
        if tags.get('oneway') == '-1':
            pts.reverse()
        for (tx, tz), seq, _, _ in split(pts, 500):
            pairs = []
            for x, z in seq:
                p = x - tx*5000 - 2500, z - tz*5000 - 2500
                if not pairs or pairs[-1] != p:
                    pairs.append(p)
            if len(pairs) < 2:
                continue
            record = struct.pack('<BBHH', c, 2 if one else 0, width, len(pairs))
            record += b''.join(struct.pack('<hh', *p) for p in pairs)
            yield tx, tz, record, material(tags), fid


def indices(wire, gx, gz, pending, stats):
    raw = decode(zlib.decompress(wire, -15))
    if raw[:4] != b'SKRR':
        raise ValueError('Unexpected road grid')
    offsets = struct.unpack_from('<1025I', raw, 4)
    last = 0
    for slot, (a, b) in enumerate(zip(offsets, offsets[1:])):
        local = pending.get((gx*32 + slot%32, gz*32 + slot//32))
        if not local or a == b:
            continue
        count, = struct.unpack_from('<H', raw, a)
        at, order = a + 2, 0
        for _ in range(count):
            c, flags, width, n = struct.unpack_from('<BBHH', raw, at)
            end = at + 6 + 4*n
            if c == 5:
                kind = local.pop(raw[at:end], None)
                if kind:
                    if order >= 1024 or flags & 1:
                        raise ValueError('Expected an ordinary access road')
                    # Node fitting reorders classes 1 to 4. Class 5 stays in file order.
                    yield (((slot-last)*1024 + order)*32 + width-20)*4 + kind
                    stats[kind] += 1
                    last = slot
                order += 1
            at = end
        if at != b:
            raise ValueError('Truncated road cell')


def pack(db, root):
    pending = defaultdict(dict)
    ways = set()
    for x, z, record, kind, fid in access_roads(db):
        table = pending[x, z]
        if record in table:
            raise ValueError(f'Duplicate access road in {x},{z}')
        table[record] = kind
        ways.add(fid)
    keys = {(x//32, z//32) for x, z in pending}
    meta = json.loads(zlib.decompress((root/'atlas.bin').read_bytes(), -15))
    rows, stats = {}, Counter()
    for name, *entries in meta['pages']:
        page, a = None, 0
        for i, x, z, b in zip(*[iter(entries)]*4):
            if i == 1 and (x, z) in keys:
                if page is None:
                    page = (root/f'p_{name}.bin').read_bytes()
                entries_here = list(indices(page[a:b], x, z, pending, stats))
                if entries_here:
                    rows[f'{x}_{z}'] = [name, *entries_here]
            a = b
    if not rows or any(pending.values()):
        raise ValueError('Bake the current vector pages before matching the surfaces')
    print(len(ways), 'ways', len(pending), 'cells', len(rows), 'grids', stats)
    return zlib.compress(json.dumps(rows, separators=(',', ':')).encode(), 9, wbits=-15)


def areas(blob):
    # One 4 km bit per quarter on either axis. No lookup or geometry for remote play.
    masks = []
    for key, row in sorted(json.loads(zlib.decompress(blob, -15)).items()):
        x, z = map(int, key.split('_'))
        slot = mask = 0
        for q in row[1:]:
            slot += q >> 17
            mask |= 1 << ((slot >> 8)*4 + ((slot >> 3) & 3))
        masks.append(f"  '{x}_{z}':{mask},\n")
    return ('// Baked by scripts/north/cart-roads.py. The 16 bits run west to east, then south.\n'
            'export const quarters={\n' + ''.join(masks) + '};\n')


if __name__ == '__main__':
    root = PUBLIC/'north'
    with sqlite3.connect('file:north.sqlite?mode=ro', uri=True) as db:
        blob = pack(db, root)
    (root/'cart-roads.bin').write_bytes(blob)
    (PUBLIC/'app-ext'/'north-cart-grids.js').write_text(areas(blob))
