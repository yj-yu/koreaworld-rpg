"""Daegwallyeong Sky Ranch: cafe, store and rest hall in a row, the feed tower on the slope behind, the field of orange domes and the tractor wagon.

python3 scripts/blender/gen_hero_ranch_pyeongchang_sky.py
node scripts/regional-landmarks/gangwon/finish.mjs ranch-pyeongchang-sky

Metres, +Y up, downhill towards the road (west) is +Z. Plans follow the satellite picture, heights are estimates.
"""
from math import cos, floor, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, seams, sign, tint  # noqa: E402

BASE = 812
# Terrain in the model frame, every 10 m from x -60, z -30.
GROUND = [
    [824.2, 825.3, 825.9, 825.8, 825.1, 824.0, 823.2, 822.6, 821.3, 819.9, 818.8, 817.3, 815.7, 814.7],
    [819.9, 820.4, 821.0, 821.4, 821.4, 820.9, 820.5, 820.1, 819.2, 818.0, 817.0, 815.8, 814.3, 813.4],
    [816.2, 816.4, 816.6, 817.0, 817.5, 817.8, 818.2, 818.2, 817.6, 816.9, 816.0, 814.9, 813.5, 812.5],
    [813.0, 813.1, 812.8, 813.0, 813.5, 814.4, 815.8, 816.5, 816.3, 815.9, 815.2, 813.9, 812.6, 811.5],
    [810.3, 810.1, 809.7, 809.7, 810.5, 811.8, 813.3, 814.5, 814.6, 814.3, 813.5, 812.3, 811.1, 810.0],
    [808.3, 808.1, 807.7, 807.6, 808.6, 810.0, 811.0, 812.0, 812.6, 812.2, 811.6, 810.8, 809.7, 808.4],
    [807.1, 807.1, 807.0, 807.1, 807.3, 808.1, 809.3, 810.4, 811.0, 810.5, 810.0, 809.4, 808.3, 807.0],
    [806.3, 806.4, 806.6, 806.7, 806.4, 806.8, 808.3, 809.5, 809.7, 809.2, 808.7, 808.0, 806.8, 805.5],
    [805.9, 805.8, 805.8, 805.9, 805.8, 806.4, 807.8, 808.4, 808.3, 808.3, 807.9, 807.0, 805.7, 804.4],
    [806.0, 805.4, 805.0, 805.2, 805.6, 806.3, 807.2, 807.8, 807.9, 807.9, 807.5, 806.5, 805.2, 803.8],
]
DARK, PALE, FRAME = '6a6962', 'dfe1df', 'eceae2'


def lie(x, z):
    u, v = min(12.99, max(0, (x + 60) / 10)), min(8.99, max(0, (z + 30) / 10))
    i, j = floor(u), floor(v)
    u, v = u - i, v - j
    g = GROUND
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v - BASE


def gable(k, x0, x1, z0, z1, eave, ridge, color, over=.8, soffit='8d6a48'):
    """Ridge along x with two seamed slopes."""
    m = (z0 + z1) / 2
    drop = (ridge - eave) * over / ((z1 - z0) / 2)
    seams(k, x0 - over, x1 + over, m, ridge, z1 + over, eave - drop, color, 1.5, .22, soffit=soffit)
    seams(k, x0 - over, x1 + over, m, ridge, z0 - over, eave - drop, color, 1.5, .22, soffit=soffit)
    k.beam((x0 - over, ridge + .06, m), (x1 + over, ridge + .06, m), .5, .12, tint(color, 1.15))
    for z, s in ((z1 + over, 1), (z0 - over, -1)):
        k.face([(x0 - over, eave - drop - .22, z), (x1 + over, eave - drop - .22, z), (x1 + over, eave - drop, z), (x0 - over, eave - drop, z)],
               tint(color, 1.2), (0, 0, s))


def pent(k, x, z0, z1, y0, eave, ridge, color, s, boards=0):
    """Gable end wall at x, facing s."""
    m = (z0 + z1) / 2
    k.face([(x, y0, z0), (x, y0, z1), (x, eave, z1), (x, ridge, m), (x, eave, z0)], [tint(color, .75)] * 2 + [color] * 3, (s, 0, 0))
    for i in range(boards):
        z = z0 + (z1 - z0) * (i + .5) / boards
        top = eave + (ridge - eave) * (1 - abs(z - m) / (z1 - m))
        k.box(min(x, x + s * .05), max(x, x + s * .05), y0, top - .1, z - .04, z + .04, tint(color, .82), 'bt')


def silo(k, x, z, r, h):
    """Glass-lined steel tower: dark blue bolted sheets, white dome, caged ladder."""
    y0 = 9.2
    k.lathe([(r + .5, y0 - 4), (r + .5, y0 + .5), (r, y0 + .5)], '9b968b', 20, x, z)
    n, rows = 20, 10
    top = y0 + h
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        for j in range(rows):
            u, v = y0 + .5 + (h - .5) * j / rows, y0 + .5 + (h - .5) * (j + 1) / rows
            c = tint('23456f', .9 + .1 * ((i * 3 + j * 5) % 4))
            k.face([(x + r * sin(a), u, z + r * cos(a)), (x + r * sin(b), u, z + r * cos(b)), (x + r * sin(b), v, z + r * cos(b)),
                    (x + r * sin(a), v, z + r * cos(a))], 'e4e6e3' if j == rows - 1 else c)
    for j in range(1, rows):
        y = y0 + .5 + (h - .5) * j / rows
        k.lathe([(r + .04, y - .05), (r + .04, y + .05)], '16304f', n, x, z)
    k.lathe([(r + .12, top), (r + .12, top + .2), (r * .8, top + r * .32), (r * .4, top + r * .5), (0, top + r * .55)], 'dfe2df', n, x, z)
    # Ladder on the side facing the barn yard, with hoops.
    a = -.7
    with k.at(x + r * sin(a), z + r * cos(a), a):
        for s in (-.22, .22):
            k.box(s - .03, s + .03, y0 + .5, top + 1, .16, .22, 'c9cfcf', 'bt')
        for i in range(int(h / .9)):
            k.box(-.2, .2, y0 + .8 + i * .9, y0 + .85 + i * .9, .17, .2, 'c9cfcf', 'nbwe')
        for i in range(int(h / 1.6) - 1):
            y = y0 + 3 + i * 1.6
            pts = [(-.35, .2), (-.35, .75), (.35, .75), (.35, .2)]
            for p, q in zip(pts, pts[1:]):
                k.beam((p[0], y, p[1]), (q[0], y, q[1]), .04, .06, 'c9cfcf', ends=False)
        for s in (-.35, .35):
            k.box(s - .02, s + .02, y0 + 3, top, .73, .77, 'c9cfcf', 'bt')


def fence(k, path, color='e4e1d6', step=3.3, gate=()):
    """Post and three rails following the ground."""
    n = 0
    for a, b in zip(path, path[1:]):
        m = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step))
        pts = [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m + 1)]
        for p, q in zip(pts, pts[1:]):
            n += 1
            y, w = lie(*p), lie(*q)
            k.box(p[0] - .07, p[0] + .07, y - .5, y + 1.25, p[1] - .07, p[1] + .07, color, 'b', vary=.05)
            if n in gate:
                continue
            for h in (.4, .75, 1.1):
                k.beam((p[0], y + h, p[1]), (q[0], w + h, q[1]), .045, .13, color, ends=False)


def wheel(k, x, y, z, r, w, hub='d0a23a', n=14):
    """Tyre with its axle along x."""
    for s in (-1, 1):
        ring = [(x + s * w / 2, y + r * sin(tau * i / n), z + r * cos(tau * i / n)) for i in range(n)]
        rim = [(x + s * (w / 2 + .01), y + r * .55 * sin(tau * i / n), z + r * .55 * cos(tau * i / n)) for i in range(n)]
        k.face(ring, '1d1d1e', (s, 0, 0))
        k.face(rim, hub, (s, 0, 0))
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        k.face([(x - w / 2, y + r * sin(a), z + r * cos(a)), (x + w / 2, y + r * sin(a), z + r * cos(a)),
                (x + w / 2, y + r * sin(b), z + r * cos(b)), (x - w / 2, y + r * sin(b), z + r * cos(b))], '2a2a2b' if i % 2 else '191919',
               (0, sin(a + .2), cos(a + .2)))


def hall(k, x0, x1, z0, z1, f, color, roof, bays, door, name, end=0):
    """Low hall in standing seam sheet: gabled roof, framed glass front with raked struts."""
    eave, ridge = f + 3.5, f + 6
    k.box(x0, x1, f - 4, f, z0, z1, '8f8a80', 'bt')
    k.box(x0, x1, f, eave, z0, z1, color, 'btwe', foot=tint(color, .85))
    for x, s in ((x0, -1), (x1, 1)):
        pent(k, x, z0, z1, f, eave, ridge, color, s, 9)
    gable(k, x0, x1, z0, z1, eave, ridge, roof, .15, 'a9aaa5')
    for i in range(int((x1 - x0) / 1.1)):
        a = x0 + .5 + i * 1.1
        k.box(a - .03, a + .03, f, eave - .1, z1, z1 + .05, tint(color, .84), 'bt')
    # Terrace in front, level with the floor, then one broad step down to the ground.
    k.box(x0, x1, f - 2.5, f - .02, z1, z1 + 2.6, 'b3a893', 'nwe', top='c8bda8')
    k.box(x0, x1, f - 2.9, f - .4, z1 + 2.6, z1 + 5, 'aba08b', 'nwe', top='bfb49f')
    a, b = bays
    k.face([(a, f, z1 + .06), (b, f, z1 + .06), (b, f + 2.75, z1 + .06), (a, f + 2.75, z1 + .06)], ['2b3336'] * 2 + ['56666b'] * 2)
    k.box(a - .3, b + .3, f + 2.75, f + 3.1, z1, z1 + .75, FRAME, 'n', top=FRAME)
    k.face([(a - .3, f + 2.75, z1), (b + .3, f + 2.75, z1), (b + .3, f + 2.75, z1 + .75), (a - .3, f + 2.75, z1 + .75)], 'c9b48c', (0, -1, 0), glow=True)
    for x in (a - .15, b + .15):
        k.box(x - .15, x + .15, f, f + 2.75, z1, z1 + .75, FRAME, 'bt')
    n = max(3, round((b - a) / .8))
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        if door - 1 < (u + v) / 2 < door + 1:
            k.box(u, v, f + 2.1, f + 2.2, z1 + .06, z1 + .16, '4c5154', 'n')
            continue
        k.beam((u + .1, f, z1 + .5), (u + .34, f + 2.75, z1 + .5), .09, .2, 'e7e2d6', ends=False)
        if i % 3 != 1:
            k.face([(u + .08, f + 1.3, z1 + .08), (v - .08, f + 1.3, z1 + .08), (v - .08, f + 2.6, z1 + .08), (u + .08, f + 2.6, z1 + .08)], 'b59a68', glow=True)
    for s in (-1, 1):
        k.box(door + s * 1 - .09, door + s * 1 + .09, f, f + 2.7, z1 + .06, z1 + .4, '565b5d', 'bt')
    sign(k, name, b - 2.2, f + 3.13, z1 + .3, .62, '34383a' if color == PALE else 'f1efe6', True, 1.15, .13)
    if end:
        k.box(x1, x1 + .06, f, f + 2.2, -5.6, -4.5, 'f4f3ee', 'e')


def dome(k, x, z, r, h):
    n, rows, y = 9, 3, lie(x, z) - .15
    ring = [[(x + r * cos(pi / 2 * j / rows) * cos(tau * i / n), y + .15 + h * sin(pi / 2 * j / rows), z + r * cos(pi / 2 * j / rows) * sin(tau * i / n)) for i in range(n)]
            for j in range(rows)]
    for j in range(rows):
        for i in range(n):
            p, q = ring[j][i], ring[j][(i + 1) % n]
            o = ((p[0] + q[0]) / 2 - x, .3 + j * .6, (p[2] + q[2]) / 2 - z)
            c = tint('d99426', .8 + .12 * j)
            k.face([p, q, ring[j + 1][(i + 1) % n], ring[j + 1][i]] if j < rows - 1 else [p, q, (x, y + .15 + h, z)], c, o)


def field(k):
    # Bouncing domes in front of the cafe, scattered inside a light fence.
    for i in range(30):
        x, z = -46 + (i % 6) * 3.6 + k.rng.uniform(-.9, .9), 11 + (i // 6) * 4.2 + k.rng.uniform(-1, 1)
        r = (1.5, .8, 1.1, .65, 1.3)[i * 3 % 5]
        dome(k, x, z, r, r * .55)
    fence(k, [(-49, 32), (-49, 8), (-22, 8), (-22, 32), (-49, 32)], 'e6e7e4', 3.4, gate=(12,))
    # Painted log seesaw on the lawn.
    for i, c in enumerate(('a52f2c', 'd9582a', 'e2b632', '3f8a55', '356fae', '6a4f97')):
        a, b = 62 + i * 1.3, 63.3 + i * 1.3
        k.beam((a, lie(66, 25) + .3 + i * .14, 25), (b, lie(66, 25) + .44 + i * .14, 25), .5, .5, c)


def wagon(k):
    # Red tractor and the long covered passenger wagon, waiting on the paved turn.
    x, z = -13.2, 14.4
    slope = (lie(x, z + 10) - lie(x, z - 4)) / 14
    y = lie(x, z) + .1
    with k.at(x, z, 0, y):
        def lift(d):
            return slope * d
        wood, white, red = '70492f', 'e9e3d2', 'a8272b'
        hoop = [(1.25, 1.75), (1.28, 2.6), (.95, 3.2), (0, 3.45), (-.95, 3.2), (-1.28, 2.6), (-1.25, 1.75)]
        for i in range(4):
            a, b = -5 + i * 2.4, -5 + (i + 1) * 2.4
            h = lift((a + b) / 2)
            k.box(-1.2, 1.2, .95 + h, 1.75 + h, a, b, wood, '', foot=tint(wood, .7))
            grow = [1.1 - .035 * i, 1.1 - .035 * (i + 1)]
            for p, q in zip(hoop, hoop[1:]):
                o = (p[0] + q[0], p[1] + q[1] - 4.6, 0)
                k.face([(p[0], 1.75 + (p[1] - 1.75) * grow[0] + h, a), (p[0], 1.75 + (p[1] - 1.75) * grow[1] + h, b),
                        (q[0], 1.75 + (q[1] - 1.75) * grow[1] + h, b), (q[0], 1.75 + (q[1] - 1.75) * grow[0] + h, a)], white, o)
            for s in (-1, 1):
                k.face([(s * 1.3, 1.95 + h, a + .3), (s * 1.3, 1.95 + h, b - .3), (s * 1.31, 2.45 + h, b - .5), (s * 1.31, 2.45 + h, a + .5)], '4a4742', (s, 0, 0))
        for z1, h, s in ((-5.02, lift(-5), -1), (4.62, lift(4.6), 1)):
            k.face([(p, 1.75 + (q - 1.75) * (1.1 if s < 0 else .97) + h, z1) for p, q in hoop], '5a5148' if s < 0 else white, (0, 0, s))
        for s in (-1, 1):
            for d in (-3.2, -2.1):
                wheel(k, s * .8, .5 + lift(d), d, .5, .3, '6c6d6c', 12)
            wheel(k, s * 1.28, 1 + lift(-4.2), -4.2, .75, .1, red, 12)
            wheel(k, s * 1.28, .85 + lift(3.4), 3.4, .5, .1, red, 12)
        k.beam((0, .8 + lift(4.6), 4.6), (0, .7 + lift(6.2), 6.3), .14, .14, '3b3d3f')
        h = lift(8)
        k.box(-.42, .42, .8 + h, 1.75 + h, 8, 10.3, red, '', top=tint(red, 1.2), foot=tint(red, .7))
        for s in (-.26, .26):
            k.box(s - .08, s + .08, 1.38 + h, 1.54 + h, 10.3, 10.36, 'f0e6c4', 'n', glow=True)
        k.box(-.5, .5, .7 + h, 1.3 + h, 6.2, 8, '2c3033', '')
        k.box(-.78, .78, 1.3 + h, 1.75 + h, 6.4, 7.9, red, '')
        for s in (-1, 1):
            k.face([(s * .74, 1.75 + h, 6.45), (s * .74, 1.75 + h, 7.85), (s * .68, 2.85 + h, 7.6), (s * .68, 2.85 + h, 6.55)], ['31424c'] * 2 + ['5e7a88'] * 2, (s, 0, 0))
            wheel(k, s * 1.03, .85 + h, 6.9, .86, .46, 'c9c9c2')
            wheel(k, s * .86, .6 + h, 9.6, .6, .36, 'c9c9c2')
        for d, o in ((6.45, -1), (7.85, 1)):
            e = d + (.1 if o < 0 else -.25)
            k.face([(-.74, 1.75 + h, d), (.74, 1.75 + h, d), (.68, 2.85 + h, e), (-.68, 2.85 + h, e)], ['31424c'] * 2 + ['5e7a88'] * 2, (0, 0, o))
        k.box(-.82, .82, 2.85 + h, 3.02 + h, 6.35, 7.85, red, '')


if __name__ == '__main__':
    kit = Kit('Sky Ranch', (.95, .76, .46), seed=31)
    hall(kit, -37.5, -14, -12.1, -.6, 1.6, DARK, '6f6e66', (-34.8, -18.6), -23.6, '카페')
    hall(kit, -13.2, 6.2, -11.1, -.3, 3.3, PALE, 'c3cdd0', (-7, 2.8), -2.6, '매점')
    hall(kit, 9.2, 30.8, -9.6, -.8, 3.9, PALE, 'd3d8d8', (13, 24), 18.5, '쉼터', 1)
    silo(kit, 48.4, -51.6, 3.9, 27.5)
    wagon(kit)
    field(kit)
    kit.save('ranch-pyeongchang-sky')
