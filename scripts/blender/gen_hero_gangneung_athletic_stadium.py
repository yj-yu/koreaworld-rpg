"""Gangneung Stadium: roofed main stand on the west, an open bowl of coloured seats round a blue track.

python3 scripts/blender/gen_hero_gangneung_athletic_stadium.py
+X is east, +Z south, y 0 is the infield. Plan, track, seat colours and masts follow a
satellite picture; tier heights, the roof section and the outer walls are estimates.
"""
from math import atan2, cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_fport_gangneung_jumunjin import panes, text

CX, CZ, STRAIGHT = -7.4, -1.0, 42.2
CONC, WHITE, DARK = 'b7b4ab', 'e9ebe8', '3a454d'
SEATS = ('c9d3cc', 'c9d3cc', 'c9d3cc', 'c9d3cc')
PINK, SKY, GREEN, SAND, DEEP, BLUE, RED = 'c4767f', '83aed4', '4f9a83', 'd6c09a', '3a7a6b', '3f66b4', 'b25866'


def oval(r, n=16, start=0.0, end=tau):
    """Track shaped line, anticlockwise seen from above starting at the east."""
    pts = []
    for i in range(2 * n + 2):
        half = i <= n
        a = pi * (i if half else i - 1) / n
        pts.append((CX + r * cos(a), CZ + (STRAIGHT if half else -STRAIGHT) + r * sin(a)))
    return pts


def field(k):
    apron = [bowl_line(tau * i / 40, 67, 62, 92.5, 1) for i in range(40)]
    k.prism('a3aab2', apron, -3, -.9)
    n = 12
    for i in range(n):  # Mown bands on the pitch
        z0, z1 = CZ - 51.5 + 103 * i / n, CZ - 51.5 + 103 * (i + 1) / n
        k.quad('4f8443' if i % 2 else '5d9450', [(CX - 34, .16, z0), (CX - 34, .16, z1), (CX + 34, .16, z1), (CX + 34, .16, z0)], vary=.03)
    k.prism('a9b2bd', oval(36.4), -.6, .0)
    for r, s in ((36.5 + 1.22 * i, 37.62 + 1.22 * i) for i in range(8)):  # Lanes; gaps read as painted lines
        a, b = oval(r, 8), oval(s, 8)
        for i in range(len(a)):
            j = (i + 1) % len(a)
            k.quad('4a63b4', [(a[i][0], .2, a[i][1]), (b[i][0], .2, b[i][1]), (b[j][0], .2, b[j][1]), (a[j][0], .2, a[j][1])][::-1], vary=.02)
    a, b = oval(36.3, 10), oval(46.3, 10)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        k.quad('e4d9d0', [(a[i][0], -.3, a[i][1]), (b[i][0], -.3, b[i][1]), (b[j][0], -.3, b[j][1]), (a[j][0], -.3, a[j][1])][::-1], vary=0)

    k.quad('55883f', [(CX - 35.6, .08, CZ - 53.5), (CX - 35.6, .08, CZ + 53.5), (CX + 35.6, .08, CZ + 53.5), (CX + 35.6, .08, CZ - 53.5)])
    for s in (-1, 1):  # Run-ups in the two D areas
        k.box('4a63b4', CX - 2, 0, CZ + s * 69, 2.6, .05, 30)
        k.box('4a63b4', CX - 4, 0, CZ + s * 60, 40, .05, 1.2)
    k.box('4a63b4', CX - 50.6, -.9, CZ + 4, 8.4, 1, 128)

    def line(x0, z0, x1, z1):
        w = .09
        dx, dz = (w, 0) if x0 == x1 else (0, w)
        k.quad('f4f5ef', [(CX + x0 - dx, .3, CZ + z0 - dz), (CX + x0 - dx, .3, CZ + z1 + dz), (CX + x1 + dx, .3, CZ + z1 + dz), (CX + x1 + dx, .3, CZ + z0 - dz)], vary=0)
    line(-34, 0, 34, 0)
    for s in (-1, 1):
        line(s * 34, -51.5, s * 34, 51.5)
        line(-34, s * 51.5, 34, s * 51.5)
        for w, d in ((20.15, 16.5), (9.16, 5.5)):
            lo, hi = sorted((s * 51.5, s * (51.5 - d)))
            line(-w, s * (51.5 - d), w, s * (51.5 - d))
            line(-w, lo, -w, hi)
            line(w, lo, w, hi)
        z = CZ + s * 51.6
        for x in (-3.66, 3.66):
            k.tube(WHITE, [(CX + x, 0, z), (CX + x, 2.44, z)], .07, 4)
        k.beam(WHITE, (CX - 3.7, 2.44, z), (CX + 3.7, 2.44, z), .12, .12)
        k.quad('c9cfce', [(CX - 3.66, 2.4, z), (CX + 3.66, 2.4, z), (CX + 3.66, .05, z + s * 1.8), (CX - 3.66, .05, z + s * 1.8)])
    ring = [(CX + 9.15 * cos(tau * i / 24), CZ + 9.15 * sin(tau * i / 24)) for i in range(25)]
    for p, q in zip(ring, ring[1:]):
        k.beam('f4f5ef', (p[0], .29, p[1]), (q[0], .29, q[1]), .16, .02, ends=False, vary=0)


def bowl_line(a, east, west, half, cz):
    """Rounded oval, wider toward the east. a = 0 is east, pi / 2 is south."""
    p = 2.55
    c, d = cos(a), sin(a)
    r = ((abs(c) / (east if c > 0 else west)) ** p + (abs(d) / half) ** p) ** (-1 / p)
    return -11 + r * c, cz + r * d


SECTORS = ((-2.42, -1.93, PINK), (-1.93, -1.16, SKY), (-1.16, -.5, GREEN), (-.5, .52, SAND), (.52, 1.2, DEEP), (1.2, 1.88, BLUE), (1.88, 2.38, RED))


def horseshoe(k):
    """Coloured seat bowl. It is deepest on the south and east, with a low wall at the track."""
    path = []
    for a, b, c in SECTORS:
        n = max(3, round((b - a) / .165))
        path += [(a + (b - a) * i / n, c, i % 3 == 2) for i in range(n)]
    path.append((SECTORS[-1][1], RED, False))
    y0, crest = 1.5, 9.8

    def at(i, t, y):
        a = path[i][0]
        u, v = bowl_line(a, 66, 60, 91.5, 1)
        p, q = bowl_line(a, 88.5, 75, 113.5, 1.5)
        return u + (p - u) * t, y, v + (q - v) * t
    rows = 8
    total = len(path) - 1
    for i in range(total):
        j = i + 1
        _, color, _ = path[i]
        k.quad('a9a69d', [at(i, 0, -2), at(j, 0, -2), at(j, 0, y0 + .8), at(i, 0, y0 + .8)], shade=lambda x, y, z: .7 if y < 0 else 1)
        for r in range(rows):
            walk = r == 4
            ta, tb = r / rows * .93 + .005, (r + 1) / rows * .93 + .005
            ya, yb = y0 + (crest - y0) * r / rows, y0 + (crest - y0) * (r + 1) / rows
            c = 'cfcdc4' if walk else color
            k.quad(c, [at(i, ta, ya), at(j, ta, ya), at(j, ta, yb), at(i, ta, yb)], shade=lambda *_: .8)
            k.quad(c, [at(i, ta, yb), at(j, ta, yb), at(j, tb, yb), at(i, tb, yb)], vary=.05)
        if path[i][2]:  # Pale aisles between the blocks
            for r in range(0, rows, 2):
                ta, tb = r / rows * .93, (r + 2) / rows * .93
                ya, yb = y0 + (crest - y0) * r / rows + .75, y0 + (crest - y0) * (r + 2) / rows + .75
                p, q = at(i, ta, ya), at(i, tb, yb)
                k.beam('d8d6cd', p, q, 1.1, .1, ends=False)
        # Rim walkway, white parapet with a blue line, and the outer wall with ribs.
        k.quad('c6c2b7', [at(i, .93, crest), at(j, .93, crest), at(j, 1, crest), at(i, 1, crest)])
        k.quad(WHITE, [at(j, 1, crest - 1.6), at(i, 1, crest - 1.6), at(i, 1, crest + 1.2), at(j, 1, crest + 1.2)])
        k.quad(WHITE, [at(i, .985, crest), at(j, .985, crest), at(j, .985, crest + 1.2), at(i, .985, crest + 1.2)])
        k.quad(WHITE, [at(i, .985, crest + 1.2), at(j, .985, crest + 1.2), at(j, 1, crest + 1.2), at(i, 1, crest + 1.2)])
        k.quad('5b86b8', [at(j, 1.004, crest - 1.5), at(i, 1.004, crest - 1.5), at(i, 1.004, crest - .7), at(j, 1.004, crest - .7)])
        k.quad('b9b7ae', [at(j, .985, -18), at(i, .985, -18), at(i, .985, crest - 1.6), at(j, .985, crest - 1.6)], vary=.04, shade=lambda x, y, z: .72 if y < 0 else .92)
        k.beam('d5d3ca', at(i, 1.005, crest - 1.6), at(i, 1.005, -18), .7, .7, ends=False)
        if i % 2:
            p, q = at(i, .982, 0), at(j, .982, 0)
            m = [((p[0] + (q[0] - p[0]) * t) * 1.002, (p[2] + (q[2] - p[2]) * t) * 1.002) for t in (.2, .8)]
            k.quad(DARK, [(*m[1][:1], 2.6, m[1][1]), (*m[0][:1], 2.6, m[0][1]), (*m[0][:1], 5.4, m[0][1]), (*m[1][:1], 5.4, m[1][1])])
    for i in (0, total):
        k.quad('b2afa6', [at(i, 0, -18), at(i, .985, -18), at(i, .985, crest), at(i, .93, crest), at(i, 0, y0)])
    return at, total, 1, crest


def main_stand(k):
    """Three storey block with terraces towards the field under a cantilevered roof."""
    k.push(-65, 0, 1.5, 0)
    long = 109
    depth = [(-i * 1.34, 1.6 + i * .92) for i in range(12)]
    for i in range(18):
        z0, z1 = -long / 2 + long * i / 18, -long / 2 + long * (i + 1) / 18
        if i % 3 == 0:
            z1 = z0 + 2.0
            k.quad(CONC, [(depth[-1][0], depth[-1][1], z0), (depth[0][0], depth[0][1], z0), (depth[0][0], depth[0][1], z1), (depth[-1][0], depth[-1][1], z1)])
            z0, z1 = z1, -long / 2 + long * (i + 1) / 18
        for j, ((x, y), (u, v)) in enumerate(zip(depth, depth[1:])):
            c = ('e9ebe4', 'c0475a')[i in (8, 9)] if i in (8, 9) else SEATS[(i // 3) % 4]
            k.quad(c, [(x, y, z0), (x, y, z1), (x, v, z1), (x, v, z0)], shade=lambda *_: .8)
            k.quad(c, [(x, v, z0), (x, v, z1), (u, v, z1), (u, v, z0)], vary=.06)
    k.box('8f8c83', -.1, -3, 0, .3, 5.6, long, shade=lambda x, y, z: .7 if y < 0 else 1)
    for z in range(-2, 3):  # Vomitory mouths
        k.box(DARK, -5.6, 3.6, z * 20.5 + 6, .5, 2.4, 2.4)
    # Rear block and its west front.
    back, top = -14.74, 12.6
    k.box('dcd9cf', back - 6, -16, 0, 12, top + 16, long, shade=lambda x, y, z: .8 if y < -5 else 1)
    k.box('b9b5aa', back - 6, top, 0, 12.6, .35, long + .6, bottom=True)
    k.push(back - 12, 0, 0, -pi / 2)
    for i in range(16):
        x = -long / 2 + .5 + i * (long - 1) / 15
        k.box('c9c4b6', x, -16, .35, .8, top + 16.2, .75, shade=lambda x, y, z: .8 if y < -5 else 1)
    for y0, y1, seed in ((-10.6, -7.8, 1), (-5.2, -2.4, 3), (.2, 3.0, 2), (5.6, 8.4, 0)):
        for i in range(15):
            if y0 < -6 and (i % 2 == 0 or abs(i - 7) < 2):
                continue
            a = -long / 2 + 1.3 + i * (long - 1) / 15
            panes(k, a, a + 5.7, y0, y1, .06, 2.85, lit=5, seed=seed + i, sill=False)
    k.box('dfe2df', 0, -7.0, 3, 30, .5, 6.4, bottom=True)
    for x in (-14, -7, 7, 14):
        k.box('c9c4b6', x, -16, 5.4, .7, 9.0, .7)
    panes(k, -13.5, 13.5, -11.6, -7.4, .5, 2.25, lit=2, sill=False)
    k.box('2b6799', 0, 9.3, .8, 40, 2.6, .3)
    text(k, '강릉종합운동장', 0, 9.62, .97, 2.0, 'fff6df', glow=True, weight=.14)
    k.steps('a9a59b', (0, -14.4, 11), (0, -11.8, 5.6), 26, 8, skirt=2)
    k.box('a9a59b', 0, -16, 2.8, 30, 4.2, 5.8)
    k.pop()
    for s in (-1, 1):  # End walls under the terraces
        k.quad('b5b1a6', [(0, -14, s * long / 2), (back, -14, s * long / 2), (back, 11.7, s * long / 2), (0, 1.6, s * long / 2)])
    # Cantilever roof: raking masts, deep ribs, thin white shell with a lifted nose.
    ribs = 13
    under = [(-15.5, 14.2), (-9, 15.6), (-2, 17.2), (5.5, 19.2)]
    for i in range(ribs):
        z = -long / 2 + 1.5 + i * (long - 3) / (ribs - 1)
        k.beam('c6cac9', (back + .3, 9, z), (-15.5, 14.0, z), .6, .8)
        for (a, ya), (b, yb), d in zip(under, under[1:], (1.3, 1.0, .6)):
            k.beam('c6cac9', (a, ya - d / 2, z), (b, yb - d / 2 + .1, z), .28, d, ends=False)
        k.tube('c6cac9', [(back - 5.5, top, z), (-9, 15.2, z)], .16, 3)
    for i in range(20):
        z0, z1 = -long / 2 + long * i / 20, -long / 2 + long * (i + 1) / 20
        for (a, ya), (b, yb) in zip(under, under[1:]):
            k.quad('5a646b' if i % 5 else 'dfe3e2', [(a, ya + .6, z0), (a, ya + .6, z1), (b, yb + .6, z1), (b, yb + .6, z0)], vary=.02)
        k.quad('b9c0c0', [(-15.5, 14.16, z0), (5.5, 19.16, z0), (5.5, 19.16, z1), (-15.5, 14.16, z1)], shade=lambda *_: .62)
    k.box('2b6799', 5.55, 18.95, 0, .2, .6, long, bottom=True)
    for s in (-1, 1):
        for (a, ya), (b, yb) in zip(under, under[1:]):
            k.beam('2b6799', (a, ya, s * long / 2), (b, yb, s * long / 2), .16, .6)
    for i in range(12):
        k.box('fff3d6', 3.6, 17.95, -48 + i * 8.7, .5, .12, 2.2, glow=True, bottom=True)
    k.box(DARK, -13.4, 11.4, 0, 1.8, 2.1, 30)  # Press and control boxes
    for i in range(14):
        k.quad('ffdca0' if i % 3 == 0 else GLASS, [(-12.45, 11.9, -14.8 + i * 2.12), (-12.45, 11.9, -12.9 + i * 2.12), (-12.45, 13.2, -12.9 + i * 2.12), (-12.45, 13.2, -14.8 + i * 2.12)], glow=i % 3 == 0)
    k.pop()


def fittings(k, at, total, rim, crest):
    # Four lattice masts stand outside the corners and lean their lamp heads toward the pitch.
    for x, z in ((-84, -69), (62, -76), (-81, 80), (69, 80)):
        yaw = atan2(CX - x, CZ - z)
        k.push(x, 0, z, yaw)
        legs = [((-2.2, -2), (-.9, 1.2)), ((2.2, -2), (.9, 1.2)), ((0, 2), (0, 2.4))]
        for (a, b), (c, d) in legs:
            k.tube('cfd4d5', [(a, -18, b), (c, 38, d)], .3, 4)
        for lvl in range(7):
            t, u = lvl / 7, (lvl + 1) / 7
            P = [[(a + (c - a) * v, -18 + 56 * v, b + (d - b) * v) for (a, b), (c, d) in legs] for v in (t, u)]
            for e in range(3):
                k.beam('c3c9ca', P[0][e], P[1][(e + 1) % 3], .16, .16, ends=False)
        k.box('8d979b', 0, 35.5, 2.6, 9, 7.6, .5, bottom=True)
        for r in range(5):
            for c in range(4):
                k.box('fff6e2', -3.3 + c * 2.2, 35.95 + r * 1.42, 2.95, 1.7, .95, .2, glow=True, bottom=True)
        k.pop()
    # Scoreboard on the south rim, small tower with the flame bowl on the north rim.
    k.push(-8, crest, 113, pi)
    for s in (-9, -3, 3, 9):
        k.box('8d979b', s, -28, 0, .8, 29, .9)
    k.box('46525a', 0, 1.4, 0, 25, 11, 1.8, bottom=True)
    k.quad('1b242a', [(-11.8, 2.1, .92), (11.8, 2.1, .92), (11.8, 11.7, .92), (-11.8, 11.7, .92)])
    text(k, '강릉', -6, 8, .98, 2.3, 'ffd890', glow=True)
    for i in range(6):
        k.quad('ffd890', [(3 + i % 3 * 2.8, 3.6 + i // 3 * 3.6, .98), (4.8 + i % 3 * 2.8, 3.6 + i // 3 * 3.6, .98), (4.8 + i % 3 * 2.8, 5.9 + i // 3 * 3.6, .98), (3 + i % 3 * 2.8, 5.9 + i // 3 * 3.6, .98)], glow=True, vary=0)
    k.pop()
    k.box(WHITE, -15, -18, -114.5, 23, 18 + crest + 1.6, 4.5)
    k.box('dfe2df', -15, crest + 1.6, -114, 8, 3, 4)
    k.lathe('d7d4ca', -15, -114, [(crest + 4.6, .9), (crest + 7, .6), (crest + 7.4, 1.9), (crest + 8.2, 2.2), (crest + 8.2, 1.7), (crest + 7.8, .2)], 10, caps=(False, False), smooth=False)


def build():
    k = Kit('gangneung-athletic-stadium', 84)
    field(k)
    print('field', k.tris())
    parts = horseshoe(k)
    print('horseshoe', k.tris())
    main_stand(k)
    print('main stand', k.tris())
    fittings(k, *parts)
    return k


if __name__ == '__main__':
    build().export()
