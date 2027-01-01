"""Coordinate and segment readers for the existing regional tile formats."""
from functools import lru_cache
import json
import math
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parents[2]
KOREA = ROOT / 'public' / 'korea'


def grid(x, z, width, radius):
    for gx in range(math.floor((x - radius) / width), math.floor((x + radius) / width) + 1):
        for gz in range(math.floor((z - radius) / width), math.floor((z + radius) / width) + 1):
            yield gx, gz


@lru_cache(4)
def roads(gx, gz):
    f = KOREA / f'r_{gx}_{gz}.bin'
    return zlib.decompress(f.read_bytes(), -15) if f.is_file() else None


def nearby_roads(x, z):
    # Same slot and flags as src/korea-stream. Keep bridge flags so that
    # a separate ground road directly below cannot silently win the match.
    for tx, tz in grid(x, z, 500, 45):
        raw = roads(tx >> 5, tz >> 5)
        if not raw:
            continue
        slot = ((tz & 31) << 5) | (tx & 31)
        offset, end = struct.unpack_from('<II', raw, 4 + slot * 4)
        if end <= offset + 2:
            continue
        n, = struct.unpack_from('<H', raw, offset)
        offset += 2
        for _ in range(n):
            cls, flags, width, m = struct.unpack_from('<BBHH', raw, offset)
            offset += 6
            a = None
            for _ in range(m):
                px, pz = struct.unpack_from('<hh', raw, offset)
                offset += 4
                b = tx * 500 + 250 + px / 10, tz * 500 + 250 + pz / 10
                if a and (min(a[0], b[0]) <= x + 32 and max(a[0], b[0]) >= x - 32 and
                          min(a[1], b[1]) <= z + 32 and max(a[1], b[1]) >= z - 32):
                    yield a, b, cls, flags, width
                a = b
        if offset != end:
            raise ValueError('Unexpected regional road slot length')


def decode(values):
    if len(values) % 3:
        raise ValueError('Truncated track')
    points = []
    x = z = height = 0
    for i in range(0, len(values), 3):
        dx, dz, ds = values[i:i + 3]
        x += dx
        z += dz
        height += ds
        points.append((x / 10, z / 10, height))
    return points


def encode(points):
    values = []
    prev = (0, 0, 0)
    for x, z, height in points:
        here = round(x * 10), round(z * 10), height
        values.extend(a - b for a, b in zip(here, prev))
        prev = here
    return values


@lru_cache(6)
def tile(key):
    f = KOREA / f'rw_{key}.json'
    if not f.is_file():
        return None
    return json.loads(f.read_bytes())


def nearby_tracks(x, z, restored):
    for gx, gz in grid(x, z, 16000, 320):
        key = f'{gx}_{gz}'
        content = restored.get(key) or tile(key)
        if not content:
            continue
        for i, (kind, values) in enumerate(content['t']):
            if abs(values[0] / 10 - x) > 290 or abs(values[1] / 10 - z) > 290:
                continue
            points = decode(values)
            if any(math.hypot(p[0] - x, p[1] - z) <= 38 for p in points):
                yield key, i, kind, points
