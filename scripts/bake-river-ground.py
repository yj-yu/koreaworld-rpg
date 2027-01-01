#!/usr/bin/env python3
"""Ground patches (cfg.pads in public/data/korea-atlas.json) for three places in Gangwon, four in Jeju and one in Yeosu where the public elevation
grid does not show the water's real course:

- jujeongol: a ridge 20 m high blocks the Osaekcheon gorge just below Yongso falls. The stream line is OpenStreetMap's
  (ODbL, read through Overture Maps); its fall from the pool to the open valley is an even slope between two ground samples.
- goseokjeong: the mapped Hantan river is narrower than the real bend, so the lone rock stood on a hillside.
- jeongbang: the grid smooths the 23 m sea cliff into a slope, so the shore lay 10 to 20 m above the water. The cliff line
  follows the OpenStreetMap coast. scripts/gen-waterfall-seogwipo-jeongbang.mjs builds the face over the cut.
- cheonjiyeon: the game cuts the stream above the fall as deep as the gorge below it, so nothing was left to fall. The stream
  bed goes back to the height of the plateau and the banks rise with it; the drop stands behind the modelled horseshoe.
- cheonjeyeon: the second fall of the Jungmun stream had no drop either, for the same reason. Its pool is a little lower too.
- jungmun: the mapped coast runs behind the sand, so the beach was open water.
- daepo: the grid leaves an 8 to 14 m high slope in front of the columns, where a low lava shelf meets the sea.
- manseongni: the radar surface lifts the beach 6 m over the water line; the sand runs down to it now.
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


# Heights the water keeps at a place, where the game's own river bed is wrong.
WET = {}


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


def in_front(line, x, z):
    """Metres in front of a cliff line, negative behind it."""
    best, side = 1e9, 1
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        dx, dz = bx - ax, bz - az
        t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
        d = math.hypot(x - ax - dx * t, z - az - dz * t)
        if d < best:
            best, side = d, 1 if dx * (z - az) - dz * (x - ax) > 0 else -1
    return best * side


def jeongbang(x, z, h):
    d = in_front(CLIFF, x, z)
    if d < -12:  # one cell and a corner, so that the slope down stays behind the modelled face
        return h
    low = min(h, 1.7 - 1.3 * ramp(4, 26, d))
    return h + (low - h) * ramp(-64, -50, x) * (1 - ramp(54, 68, x))


# Columns at Daepo, from the west cove to the spur with the deck. The same line as in scripts/gen-cliff-seogwipo-daepo-jusangjeolli.mjs.
DAEPO = [(-70, 20), (-58, 27), (-49, 33), (-40, 30), (-31, 23), (-20, 20), (-8, 21), (3, 26), (10, 35), (16, 44), (24, 50), (33, 50),
         (41, 44), (47, 34), (51, 20)]


def daepo(x, z, h):
    d = in_front(DAEPO, x, z)
    if d < -12 or z < 5:
        return h
    low = min(h, 4.6 - 3 * ramp(3, 42, d))
    out = max(0, d - 4) * .6  # the shelf widens towards the sea
    return h + (low - h) * ramp(-58 - out, -44 - out, x) * (1 - ramp(40 + out, 54 + out, x))


def manseongni(x, z, h):
    # x from the sea wall (8) to the water line (33), z along the shore
    if x < 5:
        return h
    return h + (min(h, max(1.4, 7.2 - .2 * x)) - h) * (1 - ramp(70, 88, abs(z)))


# Cheonjiyeon: centre of the horseshoe, bed below and stream above the lip.
HORSE, BELOW = (.2, 1.85), 16.3  # the bed; the water stands 1.1 m over it


def upper(z):
    return 34.7 + .0033 * max(0, -24 - z)


def cheonjiyeon(x, z, h):
    r = math.hypot(x - HORSE[0], z - HORSE[1])
    if x > 42 and 34 < z < 70 and x < 74:  # paved viewing place on the east bank
        return BELOW + 2.3
    if z > 8 or x < -34 or x > 52:
        return h
    if r < 23:
        return min(h, BELOW) if x < 14 and z < 2 else h
    back = (1 - ramp(12, 46, x)) if z > -30 else (1 - ramp(38, 52, x))
    return h + (max(h, upper(z) + .8) - h) * back


def cheonjiyeon_wet(x, z):
    r = math.hypot(x - HORSE[0], z - HORSE[1])
    return upper(z) if r >= 23 and z < -8 and -30 < x < 56 else None


WET['cheonjiyeon'] = cheonjiyeon_wet

# Cheonjeyeon second fall: the foot lies at (0, 3), the pool south of it, the stream comes from the north.
def cheonjeyeon(x, z, h):
    if 20 < x < 40 and -22 < z < -2:
        return 38.2
    return max(h, 38.2) if 20 < x < 40 and -45 < z < -20 else h


def cheonjeyeon_wet(x, z):
    if not -24 < x < 76 or z < -122:
        return None
    if z < -12:
        return 37.4
    return 19.5 - .012 * max(0, z - 35) if z < 68 else 18.9 if z < 78 and x < 20 else None


WET['cheonjeyeon'] = cheonjeyeon_wet

# Jungmun beach: metres east and south of its landmark, the inland edge and the water line of the sand in the aerial picture, west to east.
JUNGMUN = 33.244482, 126.413761
INLAND = [(-601, 4), (-585, -32), (-554, -54), (-478, -63), (-408, -74), (-305, -91), (-215, -101), (-132, -98), (-51, -92), (-40, -70), (-34, -38)]
WATER = [(-601, 12), (-557, -1), (-498, -15), (-408, -32), (-325, -41), (-201, -36), (-125, -32), (-102, -23), (-66, -18), (-34, -12)]


def beach(line_in, line_out, x, z):
    """Height of the sand and whether it lies on it: 3 m at the bank, 0.4 m at the water, up the bank behind."""
    d = in_front(line_in, x, z)
    out = in_front(line_out, x, z)
    if d < 0:
        return 3 - d * .9, False
    return .4 + 2.6 * -out / max(.1, d - out), out < 0


# id, latitude, longitude, reach in metres, dry anchor cell (offset), shape
SITES = [
    ('jujeongol', *YONGSO, 175, (-100, 60), jujeongol),
    ('jeongbang', 33.2448150, 126.5715169, 90, (-60, -60), jeongbang),
    ('cheonjiyeon', 33.246772, 126.554621, 240, (-60, -60), cheonjiyeon),
    ('cheonjeyeon', 33.250350, 126.416180, 130, (-60, -60), cheonjeyeon),
    ('daepo', 33.237654, 126.425197, 115, (0, -60), daepo),
    ('manseongni', 34.776364, 127.744913, 90, (-60, 0), manseongni),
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
        cells, wet, bed = [], [], WET.get(name)
        for q in range(N * N):
            wx, wz = x0 + q % N * CELL, z0 + q // N * CELL
            x, z = wx - px, wz - pz
            if max(abs(x), abs(z)) > reach:
                continue
            if not (2 < q % N < N - 3 and 2 < q // N < N - 3):
                continue
            h = dem(wx, wz)
            new = shape(x, z, h)
            if bed and bed(x, z) is not None:
                wet.append([q - a, round((bed(x, z) - base) * 10)])
            if abs(new - h) >= .15 or name == 'abai' and new == 0:
                assert q != a, name + ': the anchor must stay as it is'
                cells.append([q - a, round((new - base) * 10)])
        print(f'{name}: tile {tx},{tz}, anchor {base:.1f} m, {len(cells)} cells')
        out.append([tx, tz, a, cells, 1, wet] if wet else [tx, tz, a, cells, 1])
    return out + bake_beach(*JUNGMUN, INLAND, WATER, named)


def bake_beach(lat, lon, line_in, line_out, named):
    """Sand the map leaves out of the coast line: sea cells become sand, the bank behind comes down to it. One pad for each tile, seams included."""
    if named and 'jungmun' not in named:
        return []
    px, pz = (lon - O['lon']) * O['kx'], (O['lat'] - lat) * O['kz']
    east = O['kx'] / (111320 * math.cos(math.radians(lat)))  # world units for a metre of longitude at this latitude
    a_, b_ = ([(x * east, z) for x, z in v] for v in (line_in, line_out))
    x0, x1 = px + a_[0][0], px + a_[-1][0]
    out = []
    for tx in range(math.floor((x0 - 30) / 1000), math.floor((x1 + 30) / 1000) + 1):
        for tz in range(math.floor((pz - 160) / 1000), math.floor((pz + 60) / 1000) + 1):
            ox, oz, land, sand = tx * 1000 - 20, tz * 1000 - 20, {}, {}
            for q in range(N * N):
                wx, wz = ox + q % N * CELL, oz + q // N * CELL
                x, z = wx - px, wz - pz
                if not (a_[0][0] < x < a_[-1][0] and -160 < z < 60):
                    continue
                h, on = beach(a_, b_, x, z)
                if on:
                    sand[q] = h
                elif in_front(a_, x, z) < 0 and (g := dem(wx, wz)) - h >= .15:
                    land[q] = h
            if not sand:
                continue
            a = min((q for q in range(N * N) if q not in land and q not in sand and dem(ox + q % N * CELL, oz + q // N * CELL) > 34
                     and 5 < q % N < N - 6 and 5 < q // N < N - 6), key=lambda q: abs(ox + q % N * CELL - max(ox, min(ox + 1000, px + (a_[0][0] + a_[-1][0]) / 2))) + abs(oz + q // N * CELL - pz + 260))
            base = dem(ox + a % N * CELL, oz + a // N * CELL)
            pair = lambda c: [[q - a, round((h - base) * 10)] for q, h in c.items()]
            print(f'jungmun: tile {tx},{tz}, anchor {base:.1f} m, {len(land)} cells, {len(sand)} of sand')
            out.append([tx, tz, a, pair(land), 1, [], pair(sand)])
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
