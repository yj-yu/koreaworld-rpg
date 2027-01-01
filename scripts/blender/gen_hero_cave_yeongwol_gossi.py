"""Gossi Cave, Yeongwol: the mouth in the river cliff, its landing and the long footbridge over the Namhan River.

python3 scripts/blender/gen_hero_cave_yeongwol_gossi.py. Metres, +Y up, +Z from the cave toward the road.
Y 0 is the bridge deck at the cave. SLOPE holds terrain samples relative to it.
"""
from math import pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import STROKES, letters
from gen_hero_cave_samcheok_hwanseongul import cave_mouth
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise

STROKES['ㅆ'] = [(.28, .1, .02, .9), (.24, .4, .5, .9), (.74, .1, .5, .9), (.72, .4, .98, .9)]
CONCRETE, GIRDER, RAILING, DECK = 'b3b0a7', '2f8468', 'e4e8e6', 'a79f92'
START, END, FACE = 26.0, 257.0, 13.0
# Rows z = -50 .. 40 step 10, columns x = -50 .. 50 step 10.
SLOPE = [(44.4, 43.5, 42.6, 41.7, 41.2, 41.3, 42.1, 44.0, 46.4, 48.8, 50.5),
         (37.6, 36.0, 34.4, 33.3, 33.2, 33.9, 35.4, 38.0, 40.3, 42.3, 44.0),
         (31.7, 29.5, 27.4, 25.8, 25.6, 26.4, 28.2, 31.0, 33.7, 36.2, 37.8),
         (25.3, 23.0, 20.9, 19.1, 18.1, 18.6, 20.1, 22.7, 26.2, 29.6, 32.1),
         (17.6, 15.8, 14.1, 12.3, 11.0, 11.0, 12.1, 14.3, 18.2, 22.7, 26.5),
         (10.2, 8.4, 6.8, 5.1, 3.9, 3.3, 3.8, 5.8, 9.7, 14.8, 19.9),
         (4.0, 1.9, -0.3, -2.2, -3.3, -4.2, -4.4, -3.0, 1.0, 6.5, 12.5),
         (-1.6, -3.4, -5.7, -7.8, -9.1, -10.0, -10.6, -10.0, -6.7, -1.7, 5.2),
         (-6.3, -7.9, -9.9, -11.5, -13.0, -14.0, -14.9, -15.1, -13.3, -9.0, -1.9),
         (-9.6, -11.2, -12.6, -13.7, -15.0, -16.2, -17.3, -18.2, -18.3, -15.5, -9.0)]


def ground(x, z):
    u, v = min(9.99, max(0, (x + 50) / 10)), min(8.99, max(0, (z + 50) / 10))
    i, j = int(u), int(v)
    u, v = u - i, v - j
    a, b = SLOPE[j], SLOPE[j + 1]
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (b[i] * (1 - u) + b[i + 1] * u) * v


def deck_y(z):
    """The deck falls a little toward the road, with a slight camber."""
    t = min(1, max(0, (z - START) / (END - START)))
    return -1.6 * t + 1.0 * sin(pi * t)


def bridge(k):
    n = 42
    zs = [START + (END - START) * i / n for i in range(n + 1)]
    half = 1.75
    for i, (a, b) in enumerate(zip(zs, zs[1:])):
        ya, yb = deck_y(a), deck_y(b)
        for p, q in ((a, (a + b) / 2), ((a + b) / 2, b)):
            k.quad(DECK, [(-half, deck_y(p), p), (-half, deck_y(q), q), (half, deck_y(q), q), (half, deck_y(p), p)], vary=.1)
        k.quad('5a5f5d', [(half, ya - .35, a), (half, yb - .35, b), (-half, yb - .35, b), (-half, ya - .35, a)])
        for s in (-1, 1):
            k.quad(CONCRETE, [(s * half, ya - .4, a), (s * half, yb - .4, b), (s * half, yb + .12, b), (s * half, ya + .12, a)][::-s])
            # Plate girder with a bottom flange and stiffeners, one side of the web is enough.
            x = s * 1.15
            k.quad(GIRDER, [(x, ya - 1.5, a), (x, yb - 1.5, b), (x, yb - .35, b), (x, ya - .35, a)][::-s], vary=.05)
            k.beam(GIRDER, (x, ya - 1.5, a), (x, yb - 1.5, b), .55, .1, ends=False, vary=.03)
            if i % 2:
                k.box(GIRDER, x + s * .12, ya - 1.5, a, .2, 1.1, .08)
            r = s * (half - .08)
            k.beam(RAILING, (r, ya + 1.25, a), (r, yb + 1.25, b), .1, .1, ends=False, vary=.02)
            for h in (.92, .64, .36):
                k.quad(RAILING, [(r, ya + h - .03, a), (r, yb + h - .03, b), (r, yb + h + .03, b), (r, ya + h + .03, a)], vary=.02)
            k.box('2f6f5a', r, ya, a, .11, 1.3, .11)
        if i % 4 == 0:
            k.beam(GIRDER, (-1, ya - 1, a), (1, ya - 1, a), .12, .5, ends=False)
    # River piers with cutwaters and hammerheads.
    for z, low in ((70, -19.6), (112.5, -19), (154, -14), (197, -8)):
        y = deck_y(z)
        for k0, w, d, y0, y1 in (('9d9a91', 2.2, 1.7, low, y - 3.0), ('8a877e', 3.6, 3.2, low, low + 4)):
            plan = [(-w / 2 - d * .45, z), (-w / 2, z - d / 2), (w / 2, z - d / 2), (w / 2 + d * .45, z), (w / 2, z + d / 2), (-w / 2, z + d / 2)]
            k.prism(k0, plan, y0, y1, shade=lambda x, yy, zz: .6 if yy < -12 else 1)
        k.add(CONCRETE, [(-1.3, y - 3, z - .75), (1.3, y - 3, z - .75), (1.3, y - 3, z + .75), (-1.3, y - 3, z + .75),
                         (-1.95, y - 2.1, z - .8), (1.95, y - 2.1, z - .8), (1.95, y - 2.1, z + .8), (-1.95, y - 2.1, z + .8)],
              [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], convex=True)
        k.box(CONCRETE, 0, y - 2.1, z, 3.9, .45, 1.6, bottom=True)
    # Stair tower down to the riverside car park, on the upstream side.
    y = deck_y(199)
    k.box('c4c0b5', 3.6, -8, 199, 3.4, y + 7.9, 4.2)
    k.rail(RAILING, [(1.9, y, 201.1), (5.2, y, 201.1), (5.2, y, 196.9), (1.9, y, 196.9)], 1.2, 1.8, rows=(1, .6), post='2f6f5a')
    for i in range(4):
        k.quad(GLASS, [(5.32, -5.6 + i * 1.3, 200.4), (5.32, -5.6 + i * 1.3, 197.6), (5.32, -4.8 + i * 1.3, 197.6), (5.32, -4.8 + i * 1.3, 200.4)])
    for z in range(38, 250, 30):
        s = 1 if z % 2 else -1
        y = deck_y(z)
        k.tube('dfe3e2', [(s * 1.9, y - .2, z), (s * 1.9, y + 3.6, z), (s * 1.4, y + 4.0, z), (s * .8, y + 4.05, z)], .06, 5)
        k.box('ffe2ae', s * .9, y + 3.93, z, .6, .07, .24, glow=True, bottom=True)


# z, height (None: above the terrain) and offset of each bed from the bank upward.
BEDS = [(18.5, None, -4.5), (16.6, -4, 0), (15.2, 0, 0), (14.6, 2.6, 0), (12.8, 3.3, 0), (12.3, 7.4, 0), (10.2, 8.3, 0), (9.6, 12.6, 0),
        (6.4, 13.6, 0), (5.7, 17.2, 0), (0, 18.6, 0), (-1.2, 21.5, 0), (-9, None, 7.5), (-10, None, 10.5), (-19, None, 5), (-20, None, 7.5), (-33, None, -3)]
PINES = ((-38, 2), (-29, -14), (-21, 1), (-13, -13), (-7, 2), (13, 1), (22, -13), (31, 0), (40, -12))


def cliff(k, ground=ground, steps=BEDS, hole=(4.3, -9, 6), pines=PINES, seed=0, nx=33, half=48):
    """One bedded limestone face: every column climbs from the river bank to the wooded slope behind.

    hole: half width, foot and head of the opening left for the cave mouth.
    """
    grid = []
    for i in range(nx + 1):
        x = -half + 2 * half * i / nx
        edge = min(1, (half - abs(x)) / 14)
        row = []
        for j, (z, y, up) in enumerate(steps):
            push = 2.6 * noise(x * .13 + seed, j * .22, 3) + 1.3 * noise(x * .43, j * .5, 8)
            zz = z + push * min(1, max(0, (abs(x) - 3) / 4)) - (1 - edge) * 5 + max(0, abs(x) - 20) * .12
            low = ground(x, zz)
            yy = low + up if y is None else y + 1.6 * noise(x * .1, j * .3, 5)
            row.append((x + .8 * noise(x, j), low - 2 + (max(yy, low - 1.5) - low + 2) * edge if j else low - 4, zz))
        grid.append(row)
    for i in range(nx):
        for j in range(len(steps) - 1):
            p = grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]
            mid = [sum(v[a] for v in p) / 4 for a in range(3)]
            if abs(mid[0]) < hole[0] and hole[1] < mid[1] < hole[2] and mid[2] > 5:
                continue
            face = abs(p[0][1] - p[3][1]) > .8 * abs(p[0][2] - p[3][2])
            color = ('a5a196', '949086', 'b0aca0')[(j // 2 + i // 5) % 3] if face else ('7c8060', '8f8c7c', '6d7753')[(i * 3 + j) % 3]
            tone = (.86 if face else 1) * (1 + .22 * noise(mid[0] * .5, mid[1] * .3, 1))
            for t in ((0, 1, 2), (0, 2, 3)):
                k.add(color, [p[v] for v in t], [(0, 1, 2)], vary=.07, shade=lambda *_, t=tone: t)
    for i, (x, z) in enumerate(pines):
        k.pine(x, max(ground(x, z) + 4, 0) + (6 if z > 0 else 3), z, 6 + i % 4, i, .12)


def landing(k):
    # Platform cut into the bank, on a coursed retaining wall.
    for x0, x1, z0, z1 in ((-8.5, 8.5, FACE - 4, START),):
        k.quad('a8a295', [(x0, .02, z0), (x0, .02, z1), (x1, .02, z1), (x1, .02, z0)])
        for r in range(9):
            y = -13.5 + r * 1.5
            for i in range(7):
                a, b = x0 + (x1 - x0) * i / 7, x0 + (x1 - x0) * (i + 1) / 7
                k.quad('918c80' if (i + r) % 3 else 'a39e92', [(a, y, z1), (b, y, z1), (b, y + 1.5, z1), (a, y + 1.5, z1)], vary=.12)
        for x, s in ((x0, -1), (x1, 1)):
            k.quad('8c877b', [(x, -13.5, z0), (x, -13.5, z1), (x, .02, z1), (x, .02, z0)][::-s])
            k.rail(RAILING, [(x, 0, 17), (x, 0, z1 - .2), (s * 1.9, 0, z1 - .2)], 1.25, 1.8, rows=(1, .68, .4), post='2f6f5a')
    for i in range(6):
        for j in range(7):
            if (i + j) % 2:
                x, z = -8.4 + i * 2.8, FACE + .8 + j * 1.75
                k.quad('b5afa2', [(x, .035, z), (x, .035, z + 1.75), (x + 2.8, .035, z + 1.75), (x + 2.8, .035, z)])
    # Artificial rock arch with spaced gilt letters and stone steps that climb inside.
    k.push(0, .05, FACE + 1.6)
    cave_mouth(k, 5.4, 4.8, 9, seed=7, spread=.95, rough=.7, smooth=.8, color='646b73')
    for a, b, c, d in ((-8, -3.6, 0, 8), (3.6, 8, 0, 8), (-3.6, 3.6, 5.4, 8)):  # rock behind the lip
        k.quad('a09c90', [(a, c, -2.9), (b, c, -2.9), (b, d, -2.9), (a, d, -2.9)])
    for ch, x, y in (('고', -2.9, 4.6), ('씨', 0, 5.75), ('굴', 2.9, 4.6)):
        letters(k, ch, x, y, 1.3, .9, 'd3a53a', depth=.12, weight=.15)
    k.steps('7d766a', (0, 0, -.6), (0, 1.9, -6.5), 4.2, 9)
    for s in (-1, 1):
        for z in (-1.5, -4.5):
            k.box('ffc877', s * 2.0, 2.0, z, .18, .24, .18, glow=True)
    k.pop()
    # Log-sided ticket cabin with a dark shingle roof, on the river side of the arch.
    k.push(-6.3, 0, 21.2, .12)
    k.box('8d887d', 0, -.6, 0, 4.0, .95, 5.0)
    for i in range(9):
        k.box('a5653a', 0, .35 + i * .27, 0, 3.8 - .05 * (i % 2), .27, 4.8 - .05 * (i % 2), vary=.1)
    for x in (-1.9, 1.9):
        for z in (-2.4, 2.4):
            k.box('6b4128', x, .3, z, .16, 2.5, .16)
    k.box('e6e2d6', 1.93, 1.75, .4, .06, .5, 1.9)
    k.quad('ffd89a', [(1.96, .95, 1.2), (1.96, .95, -.4), (1.96, 1.65, -.4), (1.96, 1.65, 1.2)], glow=True)
    k.quad('efece2', [(-.5, .4, 2.44), (.5, .4, 2.44), (.5, 2.35, 2.44), (-.5, 2.35, 2.44)])
    k.box('4a4742', 0, 2.78, 0, 5.0, .14, 6.0, bottom=True)
    k.box('55524c', 0, 2.92, 0, 4.9, 1.0, 5.9, top=.12)
    k.pop()
    # Cave map on two blue posts, right of the arch.
    k.push(5.6, 0, 17.6, -.3)
    for x in (-1.1, 1.1):
        k.box('2f6db0', x, 0, 0, .2, 1.1, .2)
    k.box('dfe3e4', 0, 1.0, .05, 3.3, 2.0, .12, bottom=True)
    k.quad('f0eee4', [(-1.55, 1.1, .12), (1.55, 1.1, .12), (1.55, 2.9, .12), (-1.55, 2.9, .12)])
    k.tube('a2805a', [(-1.2, 1.8, .15), (-.6, 2.2, .15), (.1, 1.9, .15), (.6, 2.4, .15), (1.25, 2.0, .15)], .06, 4)
    k.pop()
    for i, (x, z) in enumerate(((3.6, 16.2), (4.7, 16.9), (6.8, 18.6))):
        k.rock('8d8a80', x, z, [(-.4, .55), (.2, .5), (.5, .2)], 7, seed=i)


def road_end(k):
    """Approach slab and map board at the bridge head."""
    y = deck_y(END)
    k.box('8d877a', 0, -9, END + 6, 9, 9 + y - .02, 13)
    for i in range(3):
        for j in range(4):
            k.quad('b5afa2' if (i + j) % 2 else 'a8a295', [(-4.5 + i * 3, y + .01, END - .5 + j * 3.25), (-4.5 + i * 3, y + .01, END + 2.75 + j * 3.25), (-1.5 + i * 3, y + .01, END + 2.75 + j * 3.25), (-1.5 + i * 3, y + .01, END - .5 + j * 3.25)])
    for s in (-1, 1):
        k.rail(RAILING, [(s * 4.4, y, END + .8), (s * 4.4, y, END + 12)], 1.25, 1.9, rows=(1, .68, .4), post='2f6f5a')
    # Sign board with a cave map by the approach.
    k.push(-3.4, y, END + 8, .9)
    for x in (-1.2, 1.2):
        k.box('6a5138', x, 0, 0, .16, 2.4, .16)
    k.box('e8e4d6', 0, .95, .07, 2.5, 1.35, .08)
    k.tube('a2805a', [(-1, 1.3, .13), (-.5, 1.7, .13), (.1, 1.5, .13), (.5, 1.95, .13), (1, 1.6, .13)], .05, 4)
    k.box('6a5138', 0, 2.4, 0, 3, .12, .8, bottom=True)
    k.pop()


def build():
    k = Kit('cave-yeongwol-gossi', 23)
    for part in (landing, cliff, bridge, road_end):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
