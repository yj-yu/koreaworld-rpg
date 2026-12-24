#!/usr/bin/env python3
"""Ground patches (cfg.pads in public/data/korea-atlas.json) for three places in Gangwon and one in Jeju where the public elevation
grid does not show the water's real course:

- jujeongol: a ridge 20 m high blocks the Osaekcheon gorge just below Yongso falls. The stream line is OpenStreetMap's
  (ODbL, read through Overture Maps); its fall from the pool to the open valley is an even slope between two ground samples.
- goseokjeong: the mapped Hantan river is narrower than the real bend, so the lone rock stood on a hillside.
- jeongbang: the grid smooths the 23 m sea cliff into a slope, so the shore lay 10 to 20 m above the water. The cliff line
  follows the OpenStreetMap coast. scripts/gen-waterfall-seogwipo-jeongbang.mjs builds the face over the cut.
- abai: the radar surface puts both ferry quays 7 to 9 m over the sea; they stand about 1.5 m above it.

Depths and side slopes are estimates. Only land is changed: the game leaves cells it draws as water alone.
Usage: python3 scripts/bake-river-ground.py [NAME ...] [--check] [--hill]   (needs Pillow and the network, jujeongol also Blender's bpy; --hill prints the
hillside table for scripts/blender/gen_hero_waterfall_yangyang_osaek_jujeongol.py)
"""
import io
import json
import math
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / 'public/data/korea-atlas.json'
O = json.loads((ROOT / 'public/chunks/manifest.json').read_text())['origin']
DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/%d/%d.png'
N, CELL = 105, 10
tiles = {}


def dem(x, z):
    """Bilinear z14 sample at a world position, as in the game (korea-stream sampleH16)."""
    la, lo = O['lat'] - z / O['kz'], O['lon'] + x / O['kx']
    n, r = 1 << 14, math.radians(la)
    fx, fy = (lo + 180) / 360 * n, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    key = int(fx), int(fy)
    if key not in tiles:
        with urllib.request.urlopen(DEM % key, timeout=60) as f:
            tiles[key] = Image.open(io.BytesIO(f.read())).convert('RGB').load()
    px = tiles[key]

    def at(i, j):
        a, b, c = px[i, j]
        return a * 256 + b + c / 256 - 32768
    u, v = (min(255, max(0, (f - k) * 256 - .5)) for f, k in zip((fx, fy), key))
    i, j = int(u), int(v)
    k, m = min(255, i + 1), min(255, j + 1)
    u, v = u - i, v - j
    return (at(i, j) * (1 - u) + at(k, j) * u) * (1 - v) + (at(i, m) * (1 - u) + at(k, m) * u) * v


def ramp(a, b, t):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


# Offsets below are metres east and south of the place.
YONGSO = 38.0844313, 128.4302428
POOL = 487.0
STREAM = [(101, -143, 502), (75, -128, 500.5), (61, -111, 499.5), (58, -87, 498), (41, -48, 496), (17, -17, 494), (1, -3, 493),
          (0, 4, POOL - 1), (-7, 28, 484), (1, 62, 480.5), (18, 84, 477.5), (26, 109, 475), (66, 119, 471), (98, 138, 467)]


def gorge(x, z, h):
    best = h
    for (ax, az, ah), (bx, bz, bh) in zip(STREAM, STREAM[1:]):
        dx, dz = bx - ax, bz - az
        t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
        d = math.hypot(x - ax - dx * t, z - az - dz * t)
        best = min(best, ah + (bh - ah) * t + max(0, d - 6) * .95)
    return best


def jujeongol(x, z, h):
    h = gorge(x, z, h)
    if abs(x) < 29 and -21 < z < 31:  # under the modelled rock
        from gen_hero_waterfall_yangyang_osaek_jujeongol import rock
        h = min(h, POOL - 1.3 + min(rock(x + a, z + b) for a in (-9, -4.5, 0, 4.5, 9) for b in (-9, -4.5, 0, 4.5, 9)))
    return h


def goseokjeong(x, z, h):
    # Water round the east and south sides of the rock; its west side stays joined to the bank.
    wet = x > -45 and z > 31 and x < 12 and z < 75 or x > -56 and 52 < z < 78 and x < 0 or -21 < x < 25 and 6 < z <= 31
    return min(h, 123.6 + max(0, -.55 * x + .83 * z - 55) * .07) if wet else h


def abai(x, z, h):
    side = -28 - x if x < 0 else x - 19
    if side < -6:
        return 0
    w = (1 - ramp(28, 85, abs(z))) * (1 - (ramp(12, 62, side) if x < 0 else ramp(8, 24, side)))  # the main road east of the quay keeps its height
    return h + (min(h, 1.25 + max(0, side - 6) * .02) - h) * w


# The same line as in scripts/gen-waterfall-seogwipo-jeongbang.mjs, from the west to the east end.
CLIFF = [(-61, 62.5), (-48, 56), (-36, 47), (-24, 38), (-17, 26), (-12, 16), (-7, 10.6), (-3, 9), (1, 8.5), (7, 8.6), (13, 8.6),
         (22, 9), (32, 11), (42, 13.6), (52, 16.4), (62, 19.4)]


def jeongbang(x, z, h):
    best, side = 1e9, 1
    for (ax, az), (bx, bz) in zip(CLIFF, CLIFF[1:]):
        dx, dz = bx - ax, bz - az
        t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
        d = math.hypot(x - ax - dx * t, z - az - dz * t)
        if d < best:
            best, side = d, 1 if dx * (z - az) - dz * (x - ax) > 0 else -1
    d = best * side  # metres in front of the cliff
    if d < -12:  # one cell and a corner, so that the slope down stays behind the modelled face
        return h
    low = min(h, 1.7 - 1.3 * ramp(4, 26, d))
    return h + (low - h) * ramp(-64, -50, x) * (1 - ramp(54, 68, x))


# id, latitude, longitude, reach in metres, dry anchor cell (offset), shape
SITES = [
    ('jujeongol', *YONGSO, 175, (-100, 60), jujeongol),
    ('jeongbang', 33.2448150, 126.5715169, 90, (-60, -60), jeongbang),
    ('goseokjeong', 38.185292, 127.288413, 85, (-100, -60), goseokjeong),
    ('abai', 38.202971, 128.592638, 90, (-90, 90), abai),
]


def bake():
    out = []
    named = [a for a in sys.argv[1:] if a[0] != '-']
    for name, lat, lon, reach, (ax, az), shape in SITES:
        if named and name not in named:
            continue
        px, pz = (lon - O['lon']) * O['kx'], (O['lat'] - lat) * O['kz']
        tx, tz = math.floor(px / 1000), math.floor(pz / 1000)
        x0, z0 = tx * 1000 - 20, tz * 1000 - 20
        a = round((pz + az - z0) / CELL) * N + round((px + ax - x0) / CELL)
        base = dem(x0 + a % N * CELL, z0 + a // N * CELL)
        cells = []
        for q in range(N * N):
            wx, wz = x0 + q % N * CELL, z0 + q // N * CELL
            x, z = wx - px, wz - pz
            if max(abs(x), abs(z)) > reach:
                continue
            if not (2 < q % N < N - 3 and 2 < q // N < N - 3):
                continue
            h = dem(wx, wz)
            new = shape(x, z, h)
            if abs(new - h) >= .15 or name == 'abai' and new == 0:
                assert q != a, name + ': the anchor must stay as it is'
                cells.append([q - a, round((new - base) * 10)])
        print(f'{name}: tile {tx},{tz}, anchor {base:.1f} m, {len(cells)} cells')
        out.append([tx, tz, a, cells, 1])
    return out


def main():
    sys.path.insert(0, str(ROOT / 'scripts/blender'))
    if '--hill' in sys.argv:
        px, pz = (YONGSO[1] - O['lon']) * O['kx'], (O['lat'] - YONGSO[0]) * O['kz']
        for z in range(-30, 41, 10):
            print([round(gorge(x, z, dem(px + x, pz + z)) - POOL, 1) for x in range(-40, 41, 10)])
        return
    text = ATLAS.read_text()
    atlas = json.loads(text)
    new = bake()
    keys = {(p[0], p[1], p[2]) for p in new}
    pads = [p for p in atlas['cfg']['pads'] if (p[0], p[1], p[2]) not in keys] + new
    if '--check' in sys.argv:
        assert all(p in atlas['cfg']['pads'] for p in new), 'run python3 scripts/bake-river-ground.py'
        return
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    old = dump(atlas['cfg']['pads'])
    assert text.count(old) == 1
    ATLAS.write_text(text.replace(old, dump(pads)))


if __name__ == '__main__':
    main()
