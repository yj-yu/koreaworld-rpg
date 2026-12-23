"""Maengbang beach front: stepped promenade edge, pavilion, lamps, wash house and rows of sunbeds.

python3 scripts/blender/gen_hero_beach_samcheok_maengbang.py. +Z faces the sea, +X runs north-west.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

TILE, RED_WOOD, WHITE, BLUE = '565b61', 'a0522f', 'f2f2ec', '1f4f9a'
# Terrain samples every 10 m along the shore (from -30) and every 6 m across it (from -36).
BASE = 7.3
SAND = [(8.1, 8.8, 9, 9.1, 9.5, 10.1, 10.6, 11.2), (7.8, 8.6, 8.8, 8.8, 9.3, 9.7, 10.2, 10.9), (7.5, 8.1, 8.4, 8.6, 8.9, 9.2, 9.7, 10.6), (7, 7.6, 7.9, 8.3, 8.5, 8.6, 9.2, 10.2),
        (6.6, 7.1, 7.5, 8, 8.1, 8.3, 8.9, 9.8), (6.3, 6.6, 7, 7.7, 7.9, 8.1, 8.7, 9.4), (6.1, 6.2, 6.5, 7.3, 7.7, 7.9, 8.3, 9.1), (6, 6, 6.2, 6.8, 7.2, 7.4, 7.9, 8.7),
        (5.9, 5.8, 5.8, 6.3, 6.7, 6.9, 7.3, 8.3), (5.7, 5.5, 5.6, 5.9, 6.1, 6.3, 6.7, 7.6), (5.1, 5.2, 5.3, 5.4, 5.3, 5.3, 6, 6.8)]


def ground(x, z):
    u, v = max(0, min(6.999, (x + 30) / 10)), max(0, min(9.999, (z + 36) / 6))
    i, j = int(u), int(v)
    a, b = (SAND[r][i] + (SAND[r][i + 1] - SAND[r][i]) * (u - i) for r in (j, j + 1))
    return a + (b - a) * (v - j) - BASE


def promenade(k):
    """Coping of the promenade and the concrete steps that run along it down to the sand."""
    xs = [-6 + 4 * i for i in range(13)]
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        ya, yb = (max(ground(x, z) for z in (-1, 0)) + .16 for x in (a, b))
        for z0, z1, color in ((-.9, -.45, '7fa9b8'), (-.45, 0, 'cfccc2')):
            k.quad(color, [(a, ya, z1), (b, yb, z1), (b, yb, z0), (a, ya, z0)], vary=.05)
        k.quad('8f8b82', [(b, yb, -.9), (b, yb - 2, -.9), (a, ya - 2, -.9), (a, ya, -.9)])
        for s in range(6):
            z0, z1 = s * .55, (s + 1) * .55
            da, db = (y + (min(y - .2, ground(x, 3.6)) - .12 - y) * (s + 1) / 6 for x, y in ((a, ya), (b, yb)))
            pa, pb = (y + (min(y - .2, ground(x, 3.6)) - .12 - y) * s / 6 for x, y in ((a, ya), (b, yb)))
            k.quad('a9a59b', [(a, da, z0), (b, db, z0), (b, pb, z0), (a, pa, z0)], vary=.04)
            k.quad('cbc7bc', [(a, da, z1), (b, db, z1), (b, db, z0), (a, da, z0)], vary=.05)
        k.quad('a9a59b', [(a, da - 1.4, 3.3), (b, db - 1.4, 3.3), (b, db, 3.3), (a, da, 3.3)])
        if i in (0, len(xs) - 2):
            x, y, d, s = (a, ya, da, 1) if i == 0 else (b, yb, db, -1)
            k.add('a9a59b', [(x, y, -.9), (x, y, 0), (x, d, 3.3), (x, d - 1.4, 3.3), (x, y - 2, -.9)], [(0, 4, 3, 2, 1)[::s]])


def lamp(k, x):
    """Blue post with a long arm, a red sail ornament and a round blank plate."""
    z = 4.6
    k.push(x, ground(x, z), z)
    k.lathe(BLUE, 0, 0, [(-1, .13), (3.2, .13), (3.3, .08), (8.6, .07)], 8, smooth=False)
    k.tube(BLUE, [(0, 7.7, 0), (0, 8.3, -.9), (0, 8.5, -2.6)], .05, 6)
    k.box(WHITE, 0, 8.42, -2.9, .28, .12, .8, bottom=True)
    k.quad('fff0c8', [(-.11, 8.41, -3.2), (.11, 8.41, -3.2), (.11, 8.41, -2.6), (-.11, 8.41, -2.6)], glow=True)
    k.tube(BLUE, [(0, 7.9, 0), (0, 8.2, .5)], .04, 5)
    for s in (-1, 1):
        k.add('d8452f', [(0, 8.6, -.42), (0, 8.6, .42), (0, 9.35, .05)], [(0, 1, 2)[::s]])
    k.lathe('d8452f', 0, 0, [(8.45, .1), (8.6, .3)], 8)
    for s in (-1, 1):
        k.add(BLUE, [(s * .06, 6.3 + .5 * cos(tau * i / 14), .1 + .5 * sin(tau * i / 14)) for i in range(14)], [tuple(range(14))[::-s]])
        k.quad('e9c95a', [(s * .065, 6.2, .1 - s * -.36), (s * .065, 6.2, .1 - s * .36), (s * .065, 6.44, .1 - s * .36), (s * .065, 6.44, .1 - s * -.36)])
    k.pop()


def pavilion(k):
    """Hexagonal timber shelter with a dark tiled roof."""
    k.push(-14.5, ground(-14.5, -29.5) + .1, -29.5, .3)
    pt = lambda r, i, y=0: (r * cos(tau * i / 6), y, r * sin(tau * i / 6))
    k.prism('b5b0a4', [pt(3.0, i)[::2] for i in range(6)], -1.4, .1)
    k.prism(RED_WOOD, [pt(2.55, i)[::2] for i in range(6)], .42, .58, bottom=True)
    for i in range(6):
        p = pt(2.35, i)
        k.lathe('c9c5ba', p[0], p[2], [(.05, .24), (.42, .2)], 8, smooth=False)
        k.lathe(RED_WOOD, p[0], p[2], [(.42, .13), (3.1, .12)], 8)
        a, b = pt(2.35, i), pt(2.35, i + 1)
        k.beam(RED_WOOD, (a[0], 2.95, a[2]), (b[0], 2.95, b[2]), .16, .26)
        if i != 1:
            k.beam(RED_WOOD, (a[0], 1.35, a[2]), (b[0], 1.35, b[2]), .1, .1)
            k.beam(RED_WOOD, (a[0], .85, a[2]), (b[0], .85, b[2]), .06, .3)
            for n in range(1, 6):
                t = n / 6
                k.box('b06238', a[0] + (b[0] - a[0]) * t, .58, a[2] + (b[2] - a[2]) * t, .06, .74, .06)
        # Curved roof panel with raised tile rows, corner ridge and rafters.
        prof = [(3.75, 3.0), (2.4, 3.55), (1.1, 4.3), (.3, 5.0)]
        up = lambda r, e: .3 * (r / 3.75) ** 4 * e
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            m0, m1 = [(pt(r0, i)[n] + pt(r0, i + 1)[n]) / 2 for n in (0, 2)], [(pt(r1, i)[n] + pt(r1, i + 1)[n]) / 2 for n in (0, 2)]
            c0, d0, c1, d1 = pt(r0, i, y0 + up(r0, 1)), pt(r0, i + 1, y0 + up(r0, 1)), pt(r1, i, y1 + up(r1, 1)), pt(r1, i + 1, y1 + up(r1, 1))
            m0, m1 = (m0[0], y0, m0[1]), (m1[0], y1, m1[1])
            k.quad(TILE, [c0, c1, m1, m0])
            k.quad(TILE, [m0, m1, d1, d0])
            rows = 9 if r0 > 3 else 5 if r0 > 2 else 3
            for n in range(1, rows):
                t = n / rows
                p, q = ([a + (b - a) * t for a, b in zip(c, d)] for c, d in ((c0, d0), (c1, d1)))
                e = up(r0, 1) * (1 - 2 * min(t, 1 - t)), up(r1, 1) * (1 - 2 * min(t, 1 - t))
                k.beam('62676d', (p[0], y0 + e[0] + .05, p[2]), (q[0], y1 + e[1] + .05, q[2]), .1, .09, ends=False)
            k.beam('8b8e90', (c0[0], c0[1] + .1, c0[2]), (c1[0], c1[1] + .1, c1[2]), .2, .2)
        c, d = pt(3.7, i, 3.2), pt(3.7, i + 1, 3.2)
        m = ((c[0] + d[0]) / 2, 2.93, (c[2] + d[2]) / 2)
        k.add('7a4a30', [c, m, d, (0, 3.25, 0)], [(0, 1, 3), (1, 2, 3)])
    k.lathe('8b8e90', 0, 0, [(4.95, .36), (5.2, .3), (5.35, .16), (5.75, .02)], 8)
    k.box('b06238', 0, .58, 0, 1.0, .42, 1.0)
    k.steps(RED_WOOD, (.0, -.1, 3.3), (.0, .56, 2.2), 1.3, 3, skirt=.1)
    k.pop()


def boards(k):
    """Map board and the inscribed stone at the edge of the pines, left blank."""
    k.push(-6.5, ground(-6.5, -29), -29)
    for x in (-1.6, 1.6):
        k.box('5f7f6a', x, -.8, 0, .14, 3.3, .14)
    k.box('5f7f6a', 0, .7, 0, 3.4, 1.7, .1, bottom=True)
    k.quad('e8efe8', [(-1.5, .85, .07), (1.5, .85, .07), (1.5, 2.15, .07), (-1.5, 2.15, .07)])
    k.quad('9cc7a5', [(-1.3, 1.0, .08), (.2, 1.0, .08), (.2, 1.95, .08), (-1.3, 1.95, .08)])
    k.quad('5b93c4', [(.35, 1.0, .08), (1.35, 1.0, .08), (1.35, 1.95, .08), (.35, 1.95, .08)])
    k.box('cfe0c4', 0, 2.4, 0, 3.6, .28, .16, bottom=True)
    k.pop()
    k.push(-.5, ground(-.5, -29.4), -29.4)
    k.box('b9b6ae', 0, -.8, 0, 2.6, 1.15, 1.5)
    k.rock('a9a69e', 0, 0, [(.35, .85), (.9, 1.15), (1.5, 1.1), (1.95, .55)], 12, rough=.3, seed=3, sx=1.15, sz=.4, dark=.9)
    k.box('6f6d68', 0, .5, .48, .7, .3, .04)
    k.pop()


def wash_house(k):
    """Low flat-roofed block that stands on the brick paving behind the steps."""
    k.push(13, ground(8, -12), -14.3)
    w, d = 13, 5.6
    k.box('aaa69c', 0, -1.6, 0, w + .6, 1.7, d + .6)
    k.box('dcdcd4', 0, .1, 0, w, 3, d)
    k.box('4c545a', 0, 3.1, 0, w + .7, .35, d + .7, bottom=True)
    k.box('6c7478', 0, 3.45, 0, w + .1, .06, d + .1)
    for x in (-3.8, 3.8):
        k.box('4aa3c4', x, .1, d / 2, 2.7, 2.95, .16)
        k.box('35474f', x, .1, d / 2 + .06, 1.25, 2.15, .1)
    for i, x in enumerate((-5.8, -1.6, 0, 1.6, 5.8)):
        lit = i % 2 == 1
        k.quad('ffdca0' if lit else GLASS, [(x - .5, 1.95, d / 2 + .03), (x + .5, 1.95, d / 2 + .03), (x + .5, 2.65, d / 2 + .03), (x - .5, 2.65, d / 2 + .03)], glow=lit)
        k.box('b7bab6', x, 1.86, d / 2 + .05, 1.15, .07, .12)
    for i in range(3):
        x = -8 - i * 1.1
        k.tube(STEEL, [(x, -.6, 0), (x, 2.3, 0), (x, 2.35, .4)], .04, 5)
    k.box('c3bfb4', -9.1, -1, .4, 3.8, 1.02, 2.2)
    k.pop()


def lounger(k, x, z, yaw):
    k.push(x, ground(x, z), z, yaw)
    for s in (-.36, .36):
        k.beam('8f979c', (s, .3, -.5), (s, .3, 1.2), .05, .05)
        for d in (-.4, 1.0):
            k.box('8f979c', s, -.2, d, .05, .5, .05)
        k.box('8f979c', s, .3, -.3, .05, .3, .5, bottom=True)
    k.box('2f8fc4', 0, .32, .4, .66, .05, 1.6)
    k.beam('2f8fc4', (0, .36, -.4), (0, 1.05, -.95), .66, .05)
    k.box(WHITE, 0, .37, .4, .16, .01, 1.55)
    k.pop()


def parasol(k, x, z):
    k.push(x, ground(x, z), z)
    k.tube(WHITE, [(0, -.5, 0), (0, 2.5, 0)], .035, 6)
    rim = [(1.35 * cos(tau * i / 8), 2.1, 1.35 * sin(tau * i / 8)) for i in range(8)]
    for i in range(8):
        a, b, c = rim[i], rim[(i + 1) % 8], 'd8452f' if i % 2 else 'f4efe2'
        k.add(c, [b, a, (0, 2.62, 0)], [(0, 1, 2), (2, 1, 0)], vary=.02)
        k.quad(c, [(b[0], 1.94, b[2]), (a[0], 1.94, a[2]), a, b], vary=.02)
    k.pop()


def guard_chair(k, x, z):
    """Tall white timber chair."""
    k.push(x, ground(x, z), z, .1)
    legs = [(-.55, -.5), (.55, -.5), (.55, .5), (-.55, .5)]
    for a, b in legs:
        k.beam(WHITE, (a * 1.35, -.5, b * 1.45), (a, 1.9, b), .1, .1)
    for h in (.35, 1.1):
        g = 1.35 - .15 * h
        for (a, b), (c, d) in zip(legs, legs[1:] + legs[:1]):
            k.beam(WHITE, (a * g, h, b * g), (c * g, h, d * g), .07, .1)
    k.box(WHITE, 0, 1.3, .55, 1.2, .07, .6, bottom=True)
    k.box(WHITE, 0, 1.9, 0, 1.25, .08, 1.1, bottom=True)
    for s in (-.58, .58):
        k.box(WHITE, s, 1.98, -.48, .09, 1.1, .09)
        k.box(WHITE, s, 1.98, .45, .09, .5, .09)
        k.box(WHITE, s, 2.48, 0, .11, .06, 1.1, bottom=True)
    for i in range(4):
        k.box(WHITE, 0, 2.2 + i * .24, -.5, 1.2, .16, .05, bottom=True)
    k.pop()


def build():
    k = Kit('beach-samcheok-maengbang', 61)
    promenade(k)
    for x in (-3, 18, 39):
        lamp(k, x)
    pavilion(k)
    boards(k)
    wash_house(k)
    for row, z in enumerate((11, 15)):
        for i in range(7):
            x = -9 + i * 2.1 + row * .7
            lounger(k, x, z, .03 * (i % 3 - 1))
            if i % 2 == 0 and i < 6:
                parasol(k, x + 1.05, z - .5)
    guard_chair(k, 14, 17)
    guard_chair(k, -18, 14)
    for i, (x, z) in enumerate(((-20, -36), (-10, -35), (-3, -34.5), (4, -33.5), (11, -31), (18, -30), (25, -28.5))):
        k.pine(x, ground(x, z) - .1, z, 7.5 + (i * 7 % 4), i, .1)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
