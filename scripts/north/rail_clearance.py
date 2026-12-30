"""Check existing North pages for estimated houses on ground railways.

    python scripts/north/rail_clearance.py
    python scripts/north/rail_clearance.py --out /tmp/updated-north-pages

The output directory contains the replacement atlas and all its p_*.bin
pages. Leave the other North assets alone. This pass needs the published
files, NumPy and Shapely 2, but no imagery, model or OpenStreetMap extract.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import struct
import zlib

import numpy as np
import shapely as geom

from paging import decode, encode


# Ballast runs 2.3 m either side of the centre line in props-ext/railways.js.
# Keep a further half metre to the nearest wall of an estimated building.
CLEARANCE = 2.8
NORTH = Path(__file__).resolve().parents[2] / 'public' / 'north'


def centreline(buf):
    """streets.rail_parts starts with absolute decimetres, then deltas."""
    points = np.asarray(buf, dtype='i8').reshape(-1, 3)
    return np.cumsum(points[:, :2], axis=0) / 10


def tracks(tile):
    for tram, buf in tile['t']:
        # No tunnels in the source. A raised deck can cross a building.
        if tram or len(buf) < 6 or buf[2] & 1:
            continue
        yield geom.LineString(centreline(buf))


def records(data):
    """Keep the original record bytes and slot order, including empty slots."""
    assert data[:4] == b'SKRB'
    offsets = struct.unpack_from('<1025I', data, 4)
    assert offsets[0] == 4104 and offsets[-1] == len(data)
    for a, b in zip(offsets, offsets[1:]):
        group = []
        if a != b:
            n, = struct.unpack_from('<H', data, a)
            a += 2
            for _ in range(n):
                count = data[a] & 15
                size = 4 + count * 4 if count else 10
                group.append(data[a:a+size])
                a += size
            assert a == b
        yield group


def clear_cell(tree, gx, gz, data):
    groups = list(records(data))
    ids, rings = [], []
    for slot, group in enumerate(groups):
        x = (gx * 32 + slot % 32) * 500 - 250
        z = (gz * 32 + slot // 32) * 500 - 250
        for j, record in enumerate(group):
            if not record[0] & 15 or record[3] != 1:
                continue
            # Only the four-corner volume format is used for infill.
            if record[0] & 15 != 4:
                raise ValueError('Unknown estimated footprint')
            ids.append((slot, j))
            corners = np.frombuffer(record, '<u2', 8, 4).reshape(4, 2)
            rings.append(corners / 64 + (x, z))
    if not rings:
        return data, 0
    shapes = geom.polygons(np.asarray(rings))
    # Query across page boundaries. Measure the whole footprint, including
    # a rail crossing the middle of a house whose four corners all miss it.
    pairs = tree.query(shapes, predicate='dwithin', distance=CLEARANCE)
    drop = np.unique(pairs[0])
    if not len(drop):
        return data, 0
    for i in reversed(drop):
        slot, j = ids[i]
        del groups[slot][j]
    out, offsets = bytearray(), [4104]
    for group in groups:
        if group:
            out.extend(struct.pack('<H', len(group)))
            out.extend(b''.join(group))
        offsets.append(4104 + len(out))
    return struct.pack('<4s1025I', b'SKRB', *offsets) + bytes(out), len(drop)


def digest(blob):
    return hashlib.sha256(blob).hexdigest()[:16]


def parts(root, row):
    raw = (root / f'p_{row[0]}.bin').read_bytes()
    assert digest(raw) == row[0]
    start = 0
    for k, gx, gz, end in zip(*[iter(row[1:])] * 4):
        yield k, gx, gz, raw[start:end]
        start = end
    assert start == len(raw)


def fix_pages(root, dest=None):
    atlas = json.loads(zlib.decompress((root / 'atlas.bin').read_bytes(), -15))
    # A railway and an intersecting house may be owned by different cells.
    lines = []
    for row in atlas['pages']:
        if 2 not in row[1::4]:
            continue
        for kind, _, _, blob in parts(root, row):
            if kind == 2:
                lines.extend(tracks(json.loads(zlib.decompress(blob, -15))))
    tree = geom.STRtree(lines)
    totals = Counter()
    if dest:
        dest.mkdir()
    for row in atlas['pages']:
        out, items = bytearray(), []
        for kind, gx, gz, blob in parts(root, row):
            if kind == 3:
                data = decode(zlib.decompress(blob, -15))
                clean, n = clear_cell(tree, gx, gz, data)
                if n:
                    totals['houses'] += n
                    totals['cells'] += 1
                    if dest:
                        packed = encode('m', zlib.compress(clean, 9, wbits=-15))
                        assert decode(zlib.decompress(packed, -15)) == clean
                        totals['bytes saved'] += len(blob) - len(packed)
                        blob = packed
            out.extend(blob)
            items.extend((kind, gx, gz, len(out)))
        if dest:
            name = digest(out)
            totals['pages'] += name != row[0]
            (dest / f'p_{name}.bin').write_bytes(out)
            row[:] = [name, *items]
    if dest:
        raw = json.dumps(atlas, separators=(',', ':'), ensure_ascii=False).encode()
        (dest / 'atlas.bin').write_bytes(zlib.compress(raw, 9, wbits=-15))
    return totals


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, help='new directory for the atlas and its pages')
    args = parser.parse_args()
    result = fix_pages(NORTH, args.out)
    print(dict(result))
    if result['houses'] and not args.out:
        raise SystemExit('Estimated houses overlap ground railways')
