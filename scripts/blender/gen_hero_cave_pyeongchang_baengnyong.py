"""Baengnyong Cave, Pyeongchang: the small mouth in the Dong River cliff reached by boat,
the roofed gallery along the rock, and the visitor centre upstream.

python3 scripts/blender/gen_hero_cave_pyeongchang_baengnyong.py. Metres, +Y up, +Z from the cliff toward the river.
Y 0 is the river bank, the water lies about 4.5 m lower. SLOPE holds terrain samples relative to it.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import STROKES, letters, pane
from gen_hero_cave_samcheok_hwanseongul import cave_mouth
from gen_hero_cave_yeongwol_gossi import cliff
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit, noise

SHELF, FACE = 11.0, 21.0  # cave floor over the river and the plane of the mouth
STROKES['ㅛ'] = [(0, .8, 1, .8), (.3, .1, .3, .8), (.7, .1, .7, .8)]
PLANK, PAVE, LOG = '9b7c55', 'aaa598', '6b4c32'
# Rows z = -50 .. 60 step 10, columns x = -60 .. 60 step 20.
SLOPE = [(92.9, 89.4, 84, 77.7, 69.7, 60.8, 42.8), (84.3, 78.3, 72.7, 65.6, 55.5, 45.3, 28.5), (74.5, 66, 60.9, 53.9, 42.5, 32, 17.5),
         (63.9, 53, 48.7, 42.7, 31.1, 21.4, 9.9), (52.7, 39.7, 36.1, 31.6, 20.8, 12.5, 4.1), (41.1, 27.1, 23.8, 20.5, 11.1, 4.6, -1.1),
         (30.9, 16.5, 13.2, 10.9, 3.6, -1.3, -4.6), (22.7, 8.5, 5.3, 4.1, -.7, -4.1, -5.7), (15.5, 2.6, -.1, -.2, -2.8, -4.4, -5),
         (8.8, -1.2, -3, -2.3, -3.5, -4.1, -4), (3.2, -2.9, -3.8, -2.9, -3.6, -4, -3.7), (-.9, -3.7, -3.5, -2.9, -3.5, -4.1, -3.8)]


def ground(x, z):
    u, v = min(5.99, max(0, (x + 60) / 20)), min(10.99, max(0, (z + 50) / 10))
    i, j = int(u), int(v)
    u, v = u - i, v - j
    a, b = SLOPE[j], SLOPE[j + 1]
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (b[i] * (1 - u) + b[i + 1] * u) * v


BEDS = [(29, None, -3), (27.5, 3, 0), (26, 6.5, 0), (24.8, 7.2, 0), (23.6, 10.1, 0), (22.4, 10.5, 0), (21.6, 15.4, 0), (19.6, 16.4, 0), (18.8, 21.5, 0),
        (15.4, 22.6, 0), (14.2, 28.5, 0), (9, 30, 0), (7.6, 35.5, 0), (-3, None, 14), (-5, None, 18), (-17, None, 8), (-19, None, 11), (-34, None, -3)]


def shelf(k):
    """Grated opening, hanging timber deck and the ladder stairs down to the boats."""
    k.push(0, SHELF, FACE)
    cave_mouth(k, 3.4, 2.7, 7, seed=9, spread=1.1)
    for a, b, c, d in ((-6, -2.4, 0, 6), (2.4, 6, 0, 6), (-2.4, 2.4, 3.2, 6)):  # rock behind the lip
        k.quad('57534a', [(a, c, -2.3), (b, c, -2.3), (b, d, -2.3), (a, d, -2.3)])
    for i in range(11):  # iron bars, with the door leaf open
        x = -1.55 + i * .3
        if i < 6:
            k.box('49443d', x, .05, -.35, .05, 2.3 - .5 * abs(x) / 1.6, .05)
    for y in (.35, 1.6):
        k.box('49443d', -.75, y, -.35, 1.7, .07, .07)
        k.beam('49443d', (.1, y, -.35), (.55, y, 1.05), .07, .07)
    for i in range(5):
        k.box('49443d', .16 + i * .09, .05, -.1 + i * .27, .05, 2.0, .05)
    k.pop()
    # Deck on raking struts.
    x0, x1, z0, z1 = -7.5, 5.5, FACE - .4, FACE + 5.2
    n = 26
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + .92) / n
        k.quad(PLANK, [(a, SHELF, z0), (a, SHELF, z1), (b, SHELF, z1), (b, SHELF, z0)], vary=.17)
    k.box('6b5236', (x0 + x1) / 2, SHELF - .32, z1 - .08, x1 - x0, .3, .16, bottom=True)
    for i in range(5):
        x = x0 + .3 + i * (x1 - x0 - .6) / 4
        k.beam('6b5236', (x, SHELF - .16, z0), (x, SHELF - .16, z1), .16, .28, ends=False)
        k.beam('6d777a', (x, SHELF - .3, z1 - .5), (x, SHELF - 4.6, z0 - 1.5), .16, .16, ends=False)
        k.box('6d777a', x, ground(x, z1) - 1, z1 - .6, .18, SHELF - ground(x, z1) + .8, .18)
    k.rail(PLANK, [(x0, SHELF, FACE + 1.5), (x0, SHELF, z1), (3.4, SHELF, z1)], 1.15, 1.5, rows=(1, .68, .36), t=.08, post='6b5236')
    # Rack of helmets and overalls, and a panel.
    k.push(-5.6, SHELF, FACE + 1.7, .25)
    for x in (-1.1, 1.1):
        k.box('6b5236', x, 0, 0, .1, 1.95, .1)
    k.box('6b5236', 0, 1.55, 0, 2.4, .1, .3, bottom=True)
    for i in range(6):
        k.lathe(('d8443a', 'e8b83c')[i % 2], -.95 + i * .38, 0, [(1.65, .16), (1.78, .14), (1.86, .05)], 7)
        if i % 2 == 0:
            k.box('c8402f', -.9 + i * .38, .55, .1, .34, .98, .12, vary=.08)
    k.pop()
    for x in (-3.4, 2.6):
        k.box('ffc877', x, SHELF + 1.0, FACE + 5.1, .16, .24, .16, glow=True)
    # Two flights with a landing down to the bank.
    y1, y2 = 5.6, 1.7
    k.steps(PLANK, (13.6, y1, 25.4), (5.6, SHELF, 25.4), 1.5, 22, skirt=.14)
    k.box(PLANK, 14.6, y1 - .2, 26.4, 2.4, .2, 3.6, bottom=True, vary=.1)
    k.steps(PLANK, (7.2, y2, 27.6), (13.4, y1, 27.6), 1.5, 17, skirt=.14)
    for z in (24.65, 26.15):
        k.rail(PLANK, [(13.6, y1, z), (5.6, SHELF, z)], 1.05, 1.5, rows=(1, .55), t=.07, post='6b5236')
    k.rail(PLANK, [(7.2, y2, 28.4), (13.4, y1, 28.4), (15.7, y1, 28.2), (15.7, y1, 24.7)], 1.05, 1.5, rows=(1, .55), t=.07, post='6b5236')
    for x, z in ((10, 25.4), (13.6, 24.8), (15.6, 24.8), (15.6, 28), (13.6, 28), (10.3, 27.6)):
        k.box('6b5236', x, ground(x, z) - 1, z, .18, (y1 if x > 13 else 8.0 if z < 26 else 3.4) - ground(x, z) + 1, .18)


def boat(k, x, y, z, yaw, color):
    """Flat bottomed aluminium boat with bench seats and an outboard engine."""
    k.push(x, y, z, yaw)
    out = [(-4.2, -1.15), (2.4, -1.15), (4.1, -.5), (4.1, .5), (2.4, 1.15), (-4.2, 1.15)]
    n = len(out)
    pts = [(a * .94, 0, b * .8) for a, b in out] + [(a, .72 + (.22 if a > 3 else 0), b) for a, b in out] + [(a * .95, .66, b * .88) for a, b in out] + [(a * .92, .16, b * .76) for a, b in out]
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces += [(i, n + i, n + j, j), (n + i, 2 * n + i, 2 * n + j, n + j), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j)]
    k.add('b7bfc1', pts, faces, vary=.03)
    k.quad('8b9396', pts[3 * n:4 * n][::-1])
    for i in range(n):
        j = (i + 1) % n
        a, b = pts[n + i], pts[n + j]
        k.beam(color, a, b, .1, .12, ends=False)
    for u in (-2.7, -1.3, .1, 1.5):
        k.box(PLANK, u, .5, 0, .42, .07, 1.95, bottom=True, vary=.1)
    k.box('2d3436', -4.45, .55, 0, .5, .62, .42)
    k.box('2d3436', -4.45, -.3, 0, .16, .9, .16)
    k.pop()


def bank(k):
    # Boulder shore, stepping stones and a floating pontoon.
    for i in range(9):
        x, z = -22 + i * 6.4 + 2 * noise(i * 1.9), 32 + 5 * noise(i * 2.7, 3)
        if abs(x - 7) > 4:
            k.push(x, ground(x, z), z)
            r = 1.0 + .8 * abs(noise(i * 3.3, 7))
            k.rock('a19e94', 0, 0, [(-1.2, r * 1.1), (.1, r), (r * .5, r * .8), (r * .9, r * .3)], 7, seed=i, rough=.4, dark=.7)
            k.pop()
    k.steps('9c9789', (6.4, -2.9, 41), (6.4, 1.7, 29), 2.2, 9, skirt=3)
    k.beam('7d868a', (6.4, -2.85, 41), (6.4, -3.4, 47), 1.4, .14)
    for s in (-1, 1):
        k.rail(STEEL, [(6.4 + s * .7, -2.8, 41), (6.4 + s * .7, -3.35, 47)], 1, 2, rows=(1, .55))
    for i in range(6):
        k.box('47778c', 1.4 + i * 2, -4.5, 48.6, 1.94, .85, 3, vary=.06)
    k.box(PLANK, 6.4, -3.65, 48.6, 12.2, .14, 3.2, vary=.05)
    for x in (.8, 12):
        k.lathe('dfe3e2', x, 47.4, [(-7, .09), (-1.6, .09)], 6)
    boat(k, 5.2, -4.25, 51.8, .06, 'd8602f')
    boat(k, 14.4, -4.25, 50.6, -.5, '2f7f95')
    # Curved canopy over the passenger boat.
    k.push(5.2, -4.25, 51.8, .06)
    for u in (-3.6, -1.3, 1, 2.6):
        for w in (-1, 1):
            k.box('c9b98a', u, .6, w, .06, 1.5, .06)
    arc = [(-1.35, 2), (-.8, 2.35), (0, 2.5), (.8, 2.35), (1.35, 2)]
    for (a, p), (b, q) in zip(arc, arc[1:]):
        k.quad('ece8d9', [(-4, p, a), (-4, q, b), (3, q, b), (3, p, a)])
        k.quad('bdb8a8', [(-4, p - .03, a), (3, p - .03, a), (3, q - .03, b), (-4, q - .03, b)])
    k.pop()


def gallery(k):
    """Roofed passage hung on the cliff: brown sheet roof with a kink, mesh panels and raking struts."""
    path = [(5.5, 11, 23), (12, 9.6, 23.1), (17, 9.6, 23.4), (24, 10.8, 24), (30, 11.8, 23.6), (36, 12.7, 21.6), (41, 13.4, 17.5)]
    for (x0, y0, z0), (x1, y1, z1) in zip(path, path[1:]):
        w, h, n = 1.05, 2.5, 2
        for i in range(n):
            t, u = i / n, (i + 1) / n
            a = [p + (q - p) * t for p, q in zip((x0, y0, z0), (x1, y1, z1))]
            b = [p + (q - p) * u for p, q in zip((x0, y0, z0), (x1, y1, z1))]
            k.quad(PLANK, [(a[0], a[1], a[2] - w), (a[0], a[1], a[2] + w), (b[0], b[1], b[2] + w), (b[0], b[1], b[2] - w)], vary=.1)
            for d in (w, -w):
                k.box('6d6a63', a[0], a[1] - .3, a[2] + d, .12, h + .3, .12)
            k.quad('8d8f8b', [(a[0], a[1] + .1, a[2] + w), (b[0], b[1] + .1, b[2] + w), (b[0], b[1] + 1.35, b[2] + w), (a[0], a[1] + 1.35, a[2] + w)], vary=.08)
            k.quad('767873', [(b[0], b[1] + .1, b[2] + w - .03), (a[0], a[1] + .1, a[2] + w - .03), (a[0], a[1] + 1.35, a[2] + w - .03), (b[0], b[1] + 1.35, b[2] + w - .03)])
            k.quad('8a7263', [(a[0], a[1] + h, a[2] + w + .45), (b[0], b[1] + h, b[2] + w + .45), (b[0], b[1] + h + .45, b[2] - w - .3), (a[0], a[1] + h + .45, a[2] - w - .3)], vary=.05)
            k.quad('5e5148', [(b[0], b[1] + h - .1, b[2] + w + .45), (a[0], a[1] + h - .1, a[2] + w + .45), (a[0], a[1] + h + .35, a[2] - w - .3), (b[0], b[1] + h + .35, b[2] - w - .3)])
            k.beam('6d777a', (a[0], a[1] - .2, a[2] + .8), (a[0], max(ground(a[0], a[2] - 1.6) - .5, a[1] - 9), a[2] - 1.6), .15, .15, ends=False)
        k.beam('6b5236', (x0, y0 - .16, z0 + w), (x1, y1 - .16, z1 + w), .14, .28, ends=False)


def walls(k, w, d, y, h, rise, color):
    """Four walls with gable ends, ridge along x."""
    a, b = w / 2, d / 2
    k.quad(color, [(-a, y, b), (a, y, b), (a, y + h, b), (-a, y + h, b)])
    k.quad(color, [(a, y, -b), (-a, y, -b), (-a, y + h, -b), (a, y + h, -b)])
    for s in (-1, 1):
        ring = [(s * a, y, s * b), (s * a, y, -s * b), (s * a, y + h, -s * b), (s * a, y + h + rise, 0), (s * a, y + h, s * b)]
        k.add(color, ring, [(0, 1, 2), (0, 2, 4), (2, 3, 4)])


def gable(k, w, d, y, rise, over, color='55524e'):
    """Sheet metal gable roof with standing seams, ridge along x."""
    a, b, drop = w / 2 + over, d / 2 + over, rise * over / (d / 2)
    n = round(2 * a / 1.6)
    for s in (-1, 1):
        for i in range(n):
            x, u = (-a + 2 * a * (i + t) / n for t in (0, 1))
            q = [(x, y - drop, s * b), (u, y - drop, s * b), (u, y + rise + .15, 0), (x, y + rise + .15, 0)]
            k.quad(color, q if s > 0 else q[::-1], vary=.05)
            q = [(p[0], p[1] - .18, p[2]) for p in q]
            k.quad('6e5a45', q[::-1] if s > 0 else q)
            if i % 4 == 0:
                k.beam('6a6762', (x, y - drop + .04, s * b), (x, y + rise + .19, 0), .07, .1, ends=False)
        k.beam('3f3a35', (-a, y - drop - .08, s * b), (a, y - drop - .08, s * b), .12, .24)
        for e in (-a, a):
            k.beam('3f3a35', (e, y - drop - .02, s * b), (e, y + rise + .1, 0), .12, .28, ends=False)
    k.beam('45423e', (-a, y + rise + .2, 0), (a, y + rise + .2, 0), .4, .12)


def ashlar(k, a, b, y0, y1, h, w):
    """Coursed stone retaining wall between two plan points, facing right of the walking direction."""
    d = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5
    n, m = max(1, round(d / w)), max(1, round((y1 - y0) / h))
    at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    for j in range(m):
        for i in range(n):
            p, q = at(i / n), at((i + 1) / n)
            u, v = y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m
            k.quad('958f83' if (i + j) % 2 else 'a19b8e', [(p[0], u, p[1]), (q[0], u, q[1]), (q[0], v, q[1]), (p[0], v, p[1])], vary=.08)


def centre(k):
    """Visitor and training centre at Munhui village, on its mapped 43 x 12 m plan."""
    k.push(-511.3, 19.8, 124.8, .184)
    k.box('8d877b', 0, -6, 0, 43.4, 6, 12.4)
    walls(k, 43, 12, 0, 5.0, 2.6, 'd6cdb8')
    gable(k, 43, 12, 5.0, 2.6, 1.3)
    for face, r in ((6, 0), (6, pi)):
        k.push(0, 0, 0, r)
        k.push(0, 0, face)
        for i in range(12):
            x = -19.7 + i * 3.58
            door = i in (6, 7) and r == 0
            pane(k, x, .1 if door else 1.0, 2.5, 2.9 if door else 2.0, lit=door or i % 5 == 2, sill=not door, mull=2, frame='4b3b2c')
        for i in range(13):
            k.box(LOG, -21.5 + i * 3.58, 0, .1, .28, 5, .24)
        k.quad('8b7f6c', [(-21.5, 0, .03), (21.5, 0, .03), (21.5, .85, .03), (-21.5, .85, .03)])
        k.pop()
        k.pop()
    # Cross gable porch with the name, terrace and steps.
    k.push(3.6, 0, 8.2, pi / 2)
    gable(k, 5.6, 8.6, 4.3, 2.3, .6)
    k.pop()
    for x in (0, 7.2):
        k.box(LOG, x, 0, 10.6, .34, 4.3, .34)
    k.box(LOG, 3.6, 4.0, 10.6, 8.2, .36, .3, bottom=True)
    k.add('cbbfa4', [(-.4, 4.36, 10.5), (7.6, 4.36, 10.5), (3.6, 6.4, 10.5)], [(0, 1, 2)])
    k.box('3a2c20', 3.6, 4.3, 10.75, 5.6, 1.15, .12, bottom=True)
    letters(k, '백룡동굴', 3.6, 4.44, 10.88, .92, 'f0e6c8', depth=.08, weight=.13)
    k.box('ffe2ae', 3.6, 3.92, 9.4, 4, .06, .16, glow=True, bottom=True)
    for i in range(16):
        for j in range(2):
            k.quad(PAVE if (i + j) % 2 else '9f9a8c', [(-21.6 + i * 2.7, .02, 6 + j * 3), (-21.6 + i * 2.7, .02, 9 + j * 3), (-18.9 + i * 2.7, .02, 9 + j * 3), (-18.9 + i * 2.7, .02, 6 + j * 3)], vary=.05)
    ashlar(k, (-21.6, 12), (21.6, 12), -6, .02, 3, 5.4)
    ashlar(k, (21.6, 12), (21.6, 6), -6, .02, 3, 5.4)
    ashlar(k, (-21.6, 6), (-21.6, 12), -6, .02, 3, 5.4)
    k.rail(LOG, [(-21.4, 0, 11.8), (.4, 0, 11.8)], 1.05, 2.4, rows=(1, .55), t=.08)
    k.rail(LOG, [(6.8, 0, 11.8), (21.4, 0, 11.8)], 1.05, 2.4, rows=(1, .55), t=.08)
    k.steps('b5afa2', (3.6, -3, 17.6), (3.6, 0, 12), 6, 15, skirt=2.6)
    k.pop()


def build():
    k = Kit('cave-pyeongchang-baengnyong', 67)
    cliff(k, ground, BEDS, (2.1, 11, 14.4), ((-36, 8), (-27, -8), (-18, 12), (-8, -6), (4, 9), (15, -8), (24, 6), (34, -4)), 21, 32, 46)
    print('cliff', k.tris())
    for part in (shelf, bank, gallery, centre):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
