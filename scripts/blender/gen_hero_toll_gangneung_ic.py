"""Gangneung toll plaza on the expressway spur, with its 2018 winter games canopy.

python3 scripts/blender/gen_hero_toll_gangneung_ic.py
+Z faces the city side, +X the lower north-east end. The 50 m by 16 m canopy plan and both
carriageways follow the map; sweep, booths, heights and signs are estimates.
"""
from math import pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_fport_gangneung_jumunjin import text

WHITE, ICE, NAVY, RED, DARK, CONC = 'eef1f1', '6fb4d6', '1f4f86', 'c8453a', '3a454c', 'a3a29b'
# Terrain across the plaza, relative to the origin height.
GROUND = [(-30, 7), (-25, 5.8), (-20, 4.8), (-15, 3.8), (-10, 2.7), (-5, 1.4), (0, 0), (5, -1.35), (10, -2.6), (15, -3.9), (20, -5.1), (25, -6.3), (30, -7.4)]
ISLANDS = (-21.6, -16.6, -11.6, -1.4, 3.6, 9.2, 20.4)
LANES = ((-19.1, 0), (-14.1, 1), (-6.6, 2), (1.1, 1), (6.4, 0), (14.8, 2))

SKEW = -.12


def ground(x):
    for (a, h), (b, q) in zip(GROUND, GROUND[1:]):
        if x <= b:
            return h + (q - h) * max(0, x - a) / (b - a)
    return GROUND[-1][1]


def under(x):
    """Soffit line: level over the city lanes, sweeping up like a jump ramp to the west."""
    return 8.0 + 3.6 * max(0, (4 - x) / 29) ** 2.2


def canopy(k):
    n = 30
    xs = [-25 + 50 * i / n for i in range(n + 1)]

    def ring(x):
        t = (x + 25) / 50
        y = under(x)
        bulge = 1.2 * sin(pi * min(1, t * 1.05)) ** .8
        d0, d1 = 6.6 + bulge, 6.9 + 1.1 * sin(pi * t)
        return [(-d0, y + .2), (-d0 + .15, y + 1.35), (-3.2, y + 1.95), (2.8, y + 1.95), (d1 - .15, y + 1.35), (d1, y + .2), (d1 - 1, y), (-d0 + 1, y)]
    rings = [ring(x) for x in xs]
    # Roof hatch pair above the median.
    for x in (-4.6, -.4):
        k.box('5b676c', x, under(x) + 1.9, -2.2, 3.6, .3, 2.4)
    for i in range(n):
        a, b = rings[i], rings[i + 1]
        for j in range(8):
            q = (j + 1) % 8
            c = [ICE if i % 10 < 1 else WHITE, 'dfe5e6', 'e8edee' if i % 2 else 'dde3e5', 'dfe5e6', WHITE, 'c3cccf', 'b4bdc0', 'c3cccf'][j]
            k.quad(c, [(xs[i], a[j][1], a[j][0]), (xs[i], a[q][1], a[q][0]), (xs[i + 1], b[q][1], b[q][0]), (xs[i + 1], b[j][1], b[j][0])],
                   vary=.02, shade=(lambda *_: .66) if j in (5, 6, 7) else None)
        if i % 2 == 0:
            k.beam('b7c0c4', (xs[i], a[2][1] + .04, -3.2), (xs[i], a[2][1] + .04, 2.8), .1, .1, ends=False)
    for i, x in ((0, -25), (n, 25)):
        k.add('cfd6d8', [(x, y, z) for z, y in rings[i]], [tuple(range(8))])
    # Skate-trace bands: three tapering ribbons crossing both long fascias.
    for face in (1, -1):
        for band, (color, x0, x1, y0, y1, w) in enumerate(((NAVY, -25, 25, .45, .5, .42), (ICE, -25, 17, 2.3, .95, .34), (RED, -14, 25, .95, 2.2, .24))):
            m = 14
            pts = []
            for i in range(m + 1):
                t = i / m
                x = x0 + (x1 - x0) * t
                r = ring(x)
                z = (r[4][0] + .28 if face > 0 else r[1][0] - .28) + face * .05 * band
                pts.append((x, under(x) + y0 + (y1 - y0) * t ** 1.7, z, w * (.35 + .65 * sin(pi * (.12 + .76 * t)))))
            for (xa, ya, za, wa), (xb, yb, zb, wb) in zip(pts, pts[1:]):
                k.quad(color, [(xa, ya - wa, za), (xb, yb - wb, zb), (xb, yb + wb, zb), (xa, ya + wa, za)], vary=0)
                k.quad(color, [(xa, ya + wa, za), (xb, yb + wb, zb), (xb, yb + wb, zb - face * .5), (xa, ya + wa, za - face * .5)], vary=0)
        k.push(0, 0, 0, 0 if face > 0 else pi)
        s = face
        z = 8.35
        for x in (-4.4, 4.4):
            k.box(STEEL, x, under(s * x) + 1.4, z - 1.1, .2, 1.6, .2)
        k.box(NAVY, 0, 9.95, z - .9, 11.6, 3.0, .3, bottom=True)
        k.box(WHITE, 0, 12.95, z - .9, 11.9, .14, .4, bottom=True)
        text(k, '강릉', 0, 10.3, z - .72, 2.3, 'f4f8ff', glow=True, weight=.14)
        k.pop()
    for x in (-19.1, -14.1, -6.6, 1.1, 6.4, 14.8):  # Downlights over the lanes
        for z in (-3.6, 3.4):
            k.box('fff3d8', x, under(x) - .1, z, 1.7, .1, .5, glow=True, bottom=True)


def island(k, x, number):
    g = ground(x)
    w = 1.9
    k.box(CONC, x, g - 3, 0, w, 3.22, 20.5)
    k.box('c9c8c0', x, g + .22, 0, w - .15, .04, 20.4)
    for s in (-1, 1):  # Crash cushions and striped noses
        k.lathe('d9ac2e', x, s * 10.2, [(g - 1.5, w / 2), (g + .95, w / 2), (g + 1.05, w / 2 - .15)], 8, smooth=False)
        k.lathe(DARK, x, s * 10.2, [(g + .35, w / 2 + .02), (g + .62, w / 2 + .02)], 8, caps=(False, False), smooth=False)
        k.beam('d9ac2e', (x - w / 2 + .1, g + .55, s * 9), (x - w / 2 + .1, g + .55, s * 3.3), .12, .3, ends=False)
        k.beam('d9ac2e', (x + w / 2 - .1, g + .55, s * 9), (x + w / 2 - .1, g + .55, s * 3.3), .12, .3, ends=False)
    # Booth: dado, glazing all round, hood and lit interior.
    k.box(WHITE, x, g + .26, 0, 1.55, 1.05, 3.1)
    k.box(ICE, x, g + .95, 0, 1.6, .2, 3.15)
    k.box(GLASS, x, g + 1.31, 0, 1.45, 1.15, 3.0)
    for s in (-1, 1):
        k.quad('ffdca0', [(x + s * .74, g + 1.4, -.9), (x + s * .74, g + 1.4, .9), (x + s * .74, g + 2.36, .9), (x + s * .74, g + 2.36, -.9)], glow=True)
        for d in (-1.5, 1.5):
            k.box(WHITE, x + s * .72, g + 1.3, d, .1, 1.2, .1)
    k.box(WHITE, x, g + 2.46, 0, 1.95, .24, 3.7, bottom=True)
    # Columns rise out of the island as raking pairs.
    top = under(x) + .1
    for s in (-1, 1):
        k.beam('dce2e3', (x, g, s * 2.6), (x, top, s * 5.0), .5, .55, ends=False)
        k.beam('dce2e3', (x, top - 2.6, s * 4.15), (x, top, s * 1.6), .3, .3, ends=False)
    # Barrier arm, ticket post and reader gantry.
    k.box('d9ac2e', x + .45, g + .26, 5.4, .4, .95, .4)
    k.beam('e8ebe8', (x + .5, g + 1.05, 5.4), (x + 3.1, g + 1.05, 5.4), .08, .12)
    k.box(RED, x + 2.2, g + .98, 5.4, .5, .14, .1, bottom=True)
    k.box('8d979b', x - .45, g + .26, -4.8, .45, 1.35, .45)


def lane_sign(k, x, kind):
    """Hung lane board on both faces: green for cash, blue for tag lanes."""
    y = under(x)
    for face in (1, -1):
        z = face * 6.6
        k.push(x, 0, z, 0 if face > 0 else pi)
        for s in (-1, 1):
            k.box(STEEL, s, y - .5, 0, .07, .6, .07)
        k.box('1f5f9a' if kind == 2 else '2d7350', 0, y - 1.7, 0, 3.3, 1.25, .16, bottom=True)
        if (kind == 2) == (face > 0) or kind == 1:  # Open lane: a green arrow
            k.quad('8df0a8', [(-.1, y - 1.0, .1), (.1, y - 1.0, .1), (.1, y - .6, .1), (-.1, y - .6, .1)], glow=True, vary=0)
            k.add('8df0a8', [(-.4, y - 1.0, .1), (.4, y - 1.0, .1), (0, y - 1.5, .1)], [(0, 1, 2)], glow=True, vary=0)
        else:
            for d in (-1, 1):
                k.quad('ff7a66', [(-.4 * d - .09, y - 1.5, .1), (-.4 * d + .09, y - 1.5, .1), (.4 * d + .09, y - .62, .1), (.4 * d - .09, y - .62, .1)], glow=True, vary=0)
        for s in (-1.1, 1.1):
            k.quad('eef4f2', [(s - .3, y - 1.3, .1), (s + .3, y - 1.3, .1), (s + .3, y - .85, .1), (s - .3, y - .85, .1)], vary=0)
        k.pop()


def plaza(k):
    # Retaining wall along the cut on the hill side, and a parapet on the low side.
    for i in range(6):
        z = -12.5 + i * 5
        k.box('9a978e', -25.6, 1, z, .6, 5.8, 4.96, vary=.07)
        k.box('b9b6ac', 24.4, -12, z, .5, 5.7, 4.96, vary=.07)
    for x, _ in LANES:  # Rumble strips before the booths, laid just over the terrain
        g = ground(x)
        slope = (ground(x + 1.2) - ground(x - 1.2)) / 2.4
        for z in (-13.5, -12.5, 12.5, 13.5):
            k.quad('e2dcc4', [(x - 1.2, g + .14 - 1.2 * slope, z - .2), (x - 1.2, g + .14 - 1.2 * slope, z + .2), (x + 1.2, g + .14 + 1.2 * slope, z + .2), (x + 1.2, g + .14 + 1.2 * slope, z - .2)], vary=.03)


def build():
    k = Kit('toll-gangneung-ic', 18)
    # The roof lies about seven degrees askew to the lanes, as the satellite picture shows.
    k.push(0, 0, 0, SKEW)
    canopy(k)
    for x, kind in LANES:
        lane_sign(k, x, kind)
    k.pop()
    for i, x in enumerate(ISLANDS):
        island(k, x, i + 1)
    plaza(k)
    return k


if __name__ == '__main__':
    build().export()
