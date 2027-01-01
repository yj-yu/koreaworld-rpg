"""Inje County Office: the long four storey hall of 1980 with its later wing, on a terrace over the town.

python3 scripts/blender/gen_hero_county_inje_hall.py. Metres, +Y up, +Z front (south south east).
Length, depth and height follow the regional footprint. The facade and forecourt are estimates.
"""
from math import sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import letters, on_wall, pane
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit

TILE, PALE, BAND, GRANITE, DARK = 'd9d3c3', 'eae7dd', 'b9b2a2', '9d978b', '39454b'
GLASS = '35505c'
F, H = .6, 3.4                       # ground floor level and storey height
TOP = F + 4 * H                      # 14.2
X0, X1, Z0, Z1 = -36.8, 36.8, -11.2, 10.2
CORE = (1.0, 15.4)                  # stair and entrance block standing forward
JOINT = 20.0                         # the later wing starts here
FRONT = 11.3


def lit(i, f):
    return (i * 7 + f * 5) % 11 in (0, 4, 5)


def storey_row(k, w, count, face_seed, later=False, floors=range(4)):
    """Windows between pilasters on the wall frame in use."""
    step = w / count
    for f in floors:
        y = F + f * H
        for i in range(count):
            x = -w / 2 + step * (i + .5)
            ww = step - (.34 if later else .74)
            on = lit(i + face_seed, f)
            k.quad('ffd89a' if on else GLASS, [(x - ww / 2, y + 1.0, -.14), (x + ww / 2, y + 1.0, -.14), (x + ww / 2, y + 2.7, -.14), (x - ww / 2, y + 2.7, -.14)], glow=on, vary=.12)
            # Sash bars and the reveal under the lintel.
            for u in ((-ww / 6, ww / 6) if later else (0,)):
                k.quad('d7dbda', [(x + u - .04, y + 1.0, -.09), (x + u + .04, y + 1.0, -.09), (x + u + .04, y + 2.7, -.09), (x + u - .04, y + 2.7, -.09)])
            k.quad('d7dbda', [(x - ww / 2, y + 2.05, -.09), (x + ww / 2, y + 2.05, -.09), (x + ww / 2, y + 2.13, -.09), (x - ww / 2, y + 2.13, -.09)])
            k.quad(TILE, [(x - ww / 2, y + 2.7, -.14), (x + ww / 2, y + 2.7, -.14), (x + ww / 2, y + 2.7, .02), (x - ww / 2, y + 2.7, .02)], shade=lambda *_: .5)
        color = 'c9cdca' if later else PALE
        k.quad(color, [(-w / 2, y + 2.7, .02), (w / 2, y + 2.7, .02), (w / 2, y + H, .02), (-w / 2, y + H, .02)], vary=.02)
        k.quad('9aa3a3' if later else TILE, [(-w / 2, y, .02), (w / 2, y, .02), (w / 2, y + 1.0, .02), (-w / 2, y + 1.0, .02)], vary=.03)
        # Sill course.
        k.quad(BAND, [(-w / 2, y + .9, .12), (w / 2, y + .9, .12), (w / 2, y + 1.0, .12), (-w / 2, y + 1.0, .12)])
        k.quad(BAND, [(-w / 2, y + 1.0, .12), (w / 2, y + 1.0, .12), (w / 2, y + 1.0, -.14), (-w / 2, y + 1.0, -.14)])
        k.quad(BAND, [(-w / 2, y + .9, .02), (w / 2, y + .9, .02), (w / 2, y + .9, .12), (-w / 2, y + .9, .12)], shade=lambda *_: .55)
    y0, y1 = F + floors[0] * H, F + (floors[-1] + 1) * H
    for i in range(count + 1):
        x = -w / 2 + step * i
        d, t = (.12, .34) if later else (.34, .56)
        k.add(PALE if not later else 'dfe1de', [(x - t / 2, y0, -.14), (x - t / 2, y0, d), (x + t / 2, y0, d), (x + t / 2, y0, -.14), (x - t / 2, y1, -.14), (x - t / 2, y1, d), (x + t / 2, y1, d), (x + t / 2, y1, -.14)],
              [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], vary=.03)


def plinth(k, w, low=-7):
    n = max(1, round(w / 2.2))
    for i in range(n):
        a, b = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
        k.quad(GRANITE, [(a, low, .06), (b, low, .06), (b, F, .06), (a, F, .06)], vary=.07, shade=lambda x, y, z: .7 if y < 0 else 1)
    k.quad('bab4a6', [(-w / 2, F, .06), (w / 2, F, .06), (w / 2, F, -.1), (-w / 2, F, -.1)])


def parapet(k, w, color):
    k.quad(color, [(-w / 2, TOP, .02), (w / 2, TOP, .02), (w / 2, TOP + .95, .02), (-w / 2, TOP + .95, .02)], vary=.02)
    k.box(BAND, 0, TOP + .95, -.08, w + .3, .14, .5, bottom=True)
    k.box(BAND, 0, TOP + .02, .16, w, .16, .3, bottom=True)


def main_block(k):
    runs = [((X0, Z1), (CORE[0], Z1), 11, False), ((CORE[1], Z1), (JOINT, Z1), 2, False), ((JOINT, Z1 + .5), (X1, Z1 + .5), 6, True),
            ((X1, Z1 + .5), (X1, Z0), 6, True), ((X1, Z0), (JOINT, Z0), 6, True), ((JOINT, Z0), (X0, Z0), 16, False)]
    for i, (a, b, n, later) in enumerate(runs):
        w = on_wall(k, a, b)
        storey_row(k, w, n, i * 3, later)
        plinth(k, w)
        parapet(k, w, 'dfe1de' if later else PALE)
        k.pop()
    # West gable: tiled wall with one column of corridor windows and an outside stair.
    w = on_wall(k, (X0, Z0), (X0, Z1))
    plinth(k, w)
    for i in range(6):
        for j in range(8):
            a, y = -w / 2 + w * i / 6, F + 4 * H * j / 8
            k.quad(TILE, [(a, y, .02), (a + w / 6, y, .02), (a + w / 6, y + 1.7, .02), (a, y + 1.7, .02)], vary=.045)
    for f in range(4):
        pane(k, -3.6, F + f * H + (0 if f == 0 else .9), 1.6, 2.3 if f == 0 else 1.6, lit=f == 2, mull=2, back=.06, glass=GLASS)
    parapet(k, w, PALE)
    k.pop()
    k.quad('6f9f88', [(X0, TOP + .03, Z1), (X1, TOP + .03, Z1), (X1, TOP + .03, Z0), (X0, TOP + .03, Z0)])
    # Return wall beside the later wing.
    k.box('dfe1de', JOINT, -5, Z1 + .2, .3, TOP + 5.95, .7)


def core(k):
    """Entrance and stair block with tall glazing, the porch and the county name."""
    a, b = CORE
    w, cx = b - a, (a + b) / 2
    top = TOP + 1.6
    k.box(PALE, cx, -5, FRONT - 1.2, w, top + 5, 4.4, shade=lambda x, y, z: .8 if y < 0 else 1)
    z = FRONT + 1.0
    k.box(BAND, cx, top, FRONT - 1.2, w + .5, .25, 4.9, bottom=True)
    # Stone piers frame three tall bays of glass over the doors.
    for i in range(4):
        x = a + .75 + (w - 1.5) * i / 3
        k.box('c6bfae', x, F, z + .2, 1.1, top - F - 1.9, .5)
    bay = (w - 1.5) / 3 - 1.1
    for i in range(3):
        x = a + .75 + (w - 1.5) * (i + .5) / 3
        for f in range(1, 4):
            for r in range(2):
                y = F + f * H + r * 1.62 - .05
                on = (i + f * 2 + r) % 5 == 0
                for s in (-1, 1):
                    k.quad('ffd89a' if on else GLASS, [(x + s * bay / 4 - bay / 4 + .05, y, z + .05), (x + s * bay / 4 + bay / 4 - .05, y, z + .05), (x + s * bay / 4 + bay / 4 - .05, y + 1.5, z + .05), (x + s * bay / 4 - bay / 4 + .05, y + 1.5, z + .05)], glow=on, vary=.12)
            k.box('aab0ae', x, F + f * H - .28, z + .06, bay, .2, .16, bottom=True)
        for s in (-1, 1):
            k.quad('ffd89a' if i == 1 else GLASS, [(x + (s - 1) * bay / 4 + .05, F, z + .06), (x + (s + 1) * bay / 4 - .05, F, z + .06), (x + (s + 1) * bay / 4 - .05, F + 2.5, z + .06), (x + (s - 1) * bay / 4 + .05, F + 2.5, z + .06)], glow=i == 1)
            k.box(STEEL, x + s * .16, F + .85, z + .12, .05, .7, .06)
    letters(k, '인제군청', cx, top - 1.6, z + .48, 1.45, '2c5b46', depth=.18, weight=.15)
    # Porch: deep slab on four square columns, with a car ramp at each side.
    k.box(PALE, cx, F + 3.0, z + 3.0, w + 1.4, .7, 6.0, bottom=True)
    k.box(BAND, cx, F + 3.7, z + 3.0, w + 1.7, .12, 6.3, bottom=True)
    for s in (-1, 1):
        for q in (1.2, 5.2):
            k.box('c6bfae', cx + s * (w / 2 - .3), F, z + q, .75, 3.0, .75)
            k.box(GRANITE, cx + s * (w / 2 - .3), F, z + q, .95, .35, .95)
        for q in (1.8, 4.2):
            k.quad('ffe6b8', [(cx + s * 2.6 - .7, F + 2.98, z + q), (cx + s * 2.6 + .7, F + 2.98, z + q), (cx + s * 2.6 + .7, F + 2.98, z + q + .5), (cx + s * 2.6 - .7, F + 2.98, z + q + .5)], glow=True)
    k.box('aaa498', cx, -5, z + 2.9, w + 1.2, F + 5, 6.2)
    for i in range(3):
        k.box('b7b1a4', cx, -5, z + 6.2 + i * .36, w + 1.2 - i * .02, 5 + F - .15 * (i + 1), .38)


def roof(k):
    # Large penthouse with a green roof and the lift room beside it, as in the satellite picture.
    k.box(TILE, 9.4, TOP, -4.2, 13.0, 3.0, 9.6)
    k.box(BAND, 9.4, TOP + 3.0, -4.2, 13.4, .3, 10.0, bottom=True)
    k.quad('6f9f88', [(3.2, TOP + 3.32, .3), (15.6, TOP + 3.32, .3), (15.6, TOP + 3.32, -8.7), (3.2, TOP + 3.32, -8.7)])
    k.box('c9cdca', 18.2, TOP, -2.4, 3.0, 2.6, 5.0)
    k.box(BAND, 18.2, TOP + 2.6, -2.4, 3.4, .2, 5.4, bottom=True)
    for x in (6.4, 18.2):
        k.push(x, TOP, .62 if x < 9 else .12)
        pane(k, 0, .1, 1.0, 2.1, mull=1, back=.03, glass='68757a')
        k.pop()
    for x in (-27, -23.6):
        k.lathe('cfd8d8', x, -5, [(TOP + .5, 1.35), (TOP + 2.3, 1.35), (TOP + 2.7, .4)], 12, smooth=False)
        k.box('6d7375', x, TOP, -5, 2.2, .5, 2.2)
    for i in range(5):
        k.box('b3bab9', -15 + i * 2.1, TOP + .1, -7, 1.3, 1.1, .9, vary=.05)
    k.tube('b04438', [(14, TOP + 3, -3.5), (14, TOP + 7.8, -3.5)], .07, 5)
    for h in (4.5, 6.2):
        k.beam('d9dcda', (13.4, TOP + h, -3.5), (14.6, TOP + h, -3.5), .06, .06)


def forecourt(k):
    # Paved terrace with a stone wall where the site drops towards the street.
    y, z0, z1, x0, x1 = .12, 10.2, 27.5, -33.0, 33.0
    nx, nz = 22, 6
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
            c, d = z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz
            k.quad(('a9a498', '9b968b', 'b3aea3')[(i * 2 + j) % 3], [(a, y, d), (b, y, d), (b, y, c), (a, y, c)], vary=.04)
    for a, b in (((x0, z0), (x0, z1)), ((x0, z1), (4, z1)), ((14, z1), (x1, z1)), ((x1, z1), (x1, z0))):
        w = on_wall(k, a, b)
        n = max(1, round(w / 1.6))
        for i in range(n):
            u, v = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
            for r in range(3):
                h0, h1 = (-8, -2.6, -1.2)[r], (-2.6, -1.2, y)[r]
                k.quad('8c867a', [(u, h0, 0), (v, h0, 0), (v, h1, 0), (u, h1, 0)], vary=.12)
        k.box('c0baad', 0, y, -.2, w, .22, .5)
        k.pop()
        k.rail('8f999c', [(a[0], y + .2, a[1]), (b[0], y + .2, b[1])], .9, 3.2, rows=(1, .5), t=.05)
    k.steps('b7b1a4', (9, -3.4, 34.4), (9, y, 27.5), 9.6, 20, skirt=2.5)
    for s in (-1, 1):
        k.rail(STEEL, [(9 + s * 4.6, y, 27.6), (9 + s * 4.6, -3.3, 34.3)], .9, 2, rows=(1,), t=.06)
    # Lawn beds with clipped shrubs, a name stone and flagpoles.
    for x, w in ((-12, 24), (24, 12)):
        k.box('b8b2a5', x, y, 23.4, w, .32, 4.6)
        k.quad('6f8650', [(x - w / 2 + .3, y + .34, 25.5), (x + w / 2 - .3, y + .34, 25.5), (x + w / 2 - .3, y + .34, 21.3), (x - w / 2 + .3, y + .34, 21.3)])
        for i in range(int(w / 2.4)):
            px = x - w / 2 + 1.6 + i * 2.4
            k.lathe('4d6b3a', px, 22.4 + .5 * (i % 2), [(y + .3, .55), (y + .8, .8), (y + 1.25, .45)], 7, smooth=False, vary=.15)
    k.box('8c8a83', -11.5, y + .3, 24.4, 6.6, .3, 1.1)
    k.box('6f6e69', -11.5, y + .6, 24.4, 5.8, 1.5, .5, top=.97)
    letters(k, '인제군청', -11.5, y + .92, 24.68, .85, 'ece8dc', depth=.06, weight=.13)
    for i, (c, h) in enumerate((('f1f1ee', 9.4), ('3e7f5c', 8.6), ('e9c34d', 8.6))):
        x = 18.2 + i * 1.7
        k.lathe('d6dada', x, 24, [(y, .09), (y + h, .05), (y + h + .02, .12), (y + h + .2, .06)], 7)
        # Plain cloths, no emblem.
        m = 5
        for j in range(m):
            a, b = x + .06 + 1.7 * j / m, x + .06 + 1.7 * (j + 1) / m
            za, zb = 24 + .14 * sin(j * 1.3), 24 + .14 * sin(j * 1.3 + 1.3)
            k.quad(c, [(a, y + h - 1.25 - j * .05, za), (b, y + h - 1.3 - j * .05, zb), (b, y + h - .08 - j * .05, zb), (a, y + h - .03 - j * .05, za)], vary=.05)
    for x in (-30.5, -13.5, 2.5, 31):
        k.tube('4d565a', [(x, y, 26.4), (x, y + 4.2, 26.4)], .07, 6)
        k.box('4d565a', x, y + 4.2, 26.0, .16, .1, 1.1, bottom=True)
        k.box('ffe6b8', x, y + 4.12, 25.7, .3, .08, .5, glow=True, bottom=True)
    # Side porch with a green flat roof west of the entrance.
    k.box(PALE, -19.6, 3.4, 14.4, 7.2, .5, 5.6, bottom=True)
    k.quad('6f9f88', [(-23, 3.92, 17), (-16.2, 3.92, 17), (-16.2, 3.92, 11.8), (-23, 3.92, 11.8)])
    for x in (-22.6, -16.6):
        for z in (12.4, 16.6):
            k.box('c6bfae', x, y, z, .5, 3.3, .5)
    # Pines trimmed in layers at both ends of the terrace.
    for x, z, h, i in ((-30.2, 22.8, 6.5, 1), (28, 23.6, 7.2, 3)):
        k.pine(x, y, z, h, i, .1)


def build():
    k = Kit('county-inje-hall', 1980)
    for part in (main_block, core, roof, forecourt):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
