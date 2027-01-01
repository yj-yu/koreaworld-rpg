"""Cheorwon peace observatory: stone clad hilltop hall, brick forecourt and the monorail stop.

python3 scripts/blender/gen_hero_peace_cheorwon_observatory.py
Metres, +Y up, +Z front (south). The plan was read from a satellite picture, the front from photographs.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit, noise  # noqa: E402
from gen_hero_astro_yanggu_center import STROKES, letters  # noqa: E402

STROKES.update({'ㅡ': [(0, .5, 1, .5)], 'ㅛ': [(0, .85, 1, .85), (.32, .1, .32, .85), (.68, .1, .68, .85)],
                'ㅝ': [(0, .1, .7, .1), (.35, .1, .35, .8), (.95, -1.2, .95, 1), (.6, .45, .95, .45)],
                'ㅍ': [(.05, .1, .95, .1), (.3, .1, .3, .9), (.7, .1, .7, .9), (.05, .9, .95, .9)]})

STONE, JOINT, TEAL, DARK = 'b9b4aa', '77736b', '2f7f7c', '26302f'


def clad(k, a, b, y0, y1, cw=1.5, ch=.62, color=STONE, holes=(), vary=.055):
    """Stone courses from a to b (outside on the right hand of the walk seen from above, +Y up)."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    k.push(a[0], 0, a[1], -atan2(b[1] - a[1], b[0] - a[0]))
    us = sorted({0, L, *(L * i / max(1, round(L / cw)) for i in range(max(1, round(L / cw)))), *(v for h in holes for v in h[:2])})
    n = max(1, round((y1 - y0) / ch))
    vs = sorted({*(y0 + (y1 - y0) * i / n for i in range(n + 1)), *(v for h in holes for v in h[2:])})
    us, vs = [[v for i, v in enumerate(s) if not i or v - s[i - 1] > .02] for s in (us, vs)]
    for p, q in zip(us, us[1:]):
        for r, s in zip(vs, vs[1:]):
            if any(h[0] - .01 < p and q < h[1] + .01 and h[2] - .01 < r and s < h[3] + .01 for h in holes):
                continue
            k.quad(color, [(p, r, 0), (q, r, 0), (q, s, 0), (p, s, 0)], vary=vary,
                   shade=lambda x, y, z, r=r, p=p: (.86 if y < r + .01 else 1.03) * (.96 if x < p + .01 else 1))
    k.pop()


def block(k, x0, x1, z0, z1, y0, y1, sides='sew', cap=True, roof='a9a7a1', holes=(), **kw):
    """Clad volume; sides picks the faces that can be seen."""
    for side, a, b in (('s', (x0, z1), (x1, z1)), ('e', (x1, z1), (x1, z0)), ('n', (x1, z0), (x0, z0)), ('w', (x0, z0), (x0, z1))):
        if side in sides:
            clad(k, a, b, y0, y1, holes=holes if side == 's' else (), **kw)
    k.quad(roof, [(x0, y1 - .35, z1), (x1, y1 - .35, z1), (x1, y1 - .35, z0), (x0, y1 - .35, z0)], vary=.02)
    if cap:
        for a, b in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))):
            k.beam('cbc7bd', (a[0], y1 - .1, a[1]), (b[0], y1 - .1, b[1]), .5, .5, vary=.02)


def hall(k):
    F, G = 9.6, 4.1
    # Front wing with the recessed entrance and the shallow bay beside it.
    door, bay = (13.05, 23.5, 0, 5.5), (7.5, 12.2, 0, 5.5)
    block(k, -13.6, 13.6, G - .5, F, 0, 9.4, holes=(door, bay))
    for (u0, u1, y0, y1), deep, wall in ((door, 3.2, 'a39e93'), (bay, .7, 'b0aba0')):
        x0, x1, z = u0 - 13.6, u1 - 13.6, F - deep
        k.quad(wall, [(x0, 0, z), (x1, 0, z), (x1, y1, z), (x0, y1, z)], vary=0, shade=lambda x, y, zz: .8 if y > 3 else .95)
        k.quad('6f6b64', [(x0, y1, z), (x1, y1, z), (x1, y1, F), (x0, y1, F)], vary=0)
        for x, s in ((x0, 1), (x1, -1)):
            q = [(x, 0, F), (x, 0, z), (x, y1, z), (x, y1, F)]
            k.quad('a39e93', q if s < 0 else q[::-1], vary=.02)
    x0, x1, z = 1.3, 8.1, F - 3.1
    k.quad(DARK, [(x0, .3, z), (x1, .3, z), (x1, 4.1, z), (x0, 4.1, z)], vary=0)
    k.quad('3b4644', [(-.4, 4.5, z), (9.8, 4.5, z), (9.8, 5.35, z), (-.4, 5.35, z)], vary=0)
    for i in range(8):
        x = x0 + (x1 - x0) * i / 7
        k.box('c3c7c5', x, .3, z + .06, .09, 3.8, .1)
        if 1 < i < 6:
            k.quad('ffdca4', [(x + .1, .4, z + .03), (x + .86, .4, z + .03), (x + .86, 2.9, z + .03), (x + .1, 2.9, z + .03)], glow=True)
    for y in (.3, 3.0, 4.05):
        k.box('c3c7c5', (x0 + x1) / 2, y, z + .07, x1 - x0, .1, .1)
    for i in range(2):
        k.box('9d988e', 4.7, 0, F - 1.6 + .2 - .4 * i, 10.2, .15 + .15 * i, 3.1 - .8 * i, vary=.02)
    # Wheelchair ramp and planters by the shallow bay.
    k.box('a9a49a', -4.0, 0, F + .9, 4.6, .55, .25)
    k.box('8d897f', -4.0, 0, F + .35, 4.6, .3, 1.0)
    for x in (.3, 10.6):
        k.lathe('6a4c3b', x, F + .7, [(0, .28), (.45, .45), (.5, .42)], 8, smooth=False)
        k.lathe('4a6b3d', x, F + .7, [(.45, .4), (.8, .5), (1.1, .15)], 7, smooth=False)
    letters(k, '철원평화전망대', 3.2, 7.0, F + .12, 1.12, 'c59a3d', depth=.18, weight=.15)
    # English line below, as spaced bars that read as lettering.
    x = -1.2
    for word in (8, 5, 11):
        for i in range(word):
            tall = i == 0
            k.quad('d8dee6', [(x, 6.15, F + .1), (x + .24, 6.15, F + .1), (x + .24, 6.62 if tall else 6.5, F + .1), (x, 6.62 if tall else 6.5, F + .1)])
            x += .33
        x += .25
    for x in (-1.6, 3.2, 8):
        k.box('ffdca4', x, 9.42, F + .3, .5, .08, .12, glow=True)

    # Two blind towers and the glazed viewing floor recessed between them.
    back = -21.0
    block(k, -11.9, -2.9, back, G, 0, 16.4, 'sw')
    block(k, 6.7, 15.9, back, G, 0, 16.4, 'se')
    clad(k, (15.9, back), (-11.9, back), 0, 16.4, 2.4, 1.2, holes=((3, 24.8, 5.4, 9.2),))
    clad(k, (-2.9, G - 2.4), (6.7, G - 2.4), 12.6, 14.6)
    clad(k, (-2.9, G - 5), (6.7, G - 5), 14.4, 16.2)
    k.quad('a9a7a1', [(-2.9, 14.6, G - 2.4), (6.7, 14.6, G - 2.4), (6.7, 14.6, G - 5), (-2.9, 14.6, G - 5)])
    k.quad('a9a7a1', [(-2.9, 16.1, G - 5), (6.7, 16.1, G - 5), (6.7, 16.1, back), (-2.9, 16.1, back)])
    k.quad('b0aca3', [(-2.9, 9.0, G), (6.7, 9.0, G), (6.7, 9.0, G - 2.4), (-2.9, 9.0, G - 2.4)])
    for x, s in ((-2.9, 1), (6.7, -1)):
        q = [(x, 9, G), (x, 9, G - 5), (x, 16.4, G - 5), (x, 16.4, G)]
        k.quad('a49f95', q if s > 0 else q[::-1], vary=.02)
    z = G - 2.42
    for i in range(6):
        for j in range(4):
            a, b, c, d = -2.9 + 1.6 * i, -1.3 + 1.6 * i, 9.0 + .9 * j, 9.9 + .9 * j
            k.quad(TEAL if j in (0, 3) or i in (0, 5) else '1f5755', [(a, c, z), (b, c, z), (b, d, z), (a, d, z)], vary=.12)
        k.box('9fb9b5', -2.9 + 1.6 * i, 9, z + .05, .08, 3.6, .1)
    for j in range(5):
        k.box('9fb9b5', 1.9, 9 + .9 * j - .04, z + .05, 9.6, .08, .1)
    k.box('ffdca4', 1.9, 12.5, z + .2, 8.6, .06, .1, glow=True)
    # North side: the long viewing window over the plain, seen from the terrace.
    k.push(0, 0, back - .02, pi)
    for i in range(12):
        a = -12.9 + 1.817 * i
        k.quad('27484d', [(a, 5.4, -.5), (a + 1.817, 5.4, -.5), (a + 1.817, 9.2, -.5), (a, 9.2, -.5)], vary=.1)
        k.box('c3c7c5', a, 5.4, -.4, .1, 3.8, .14)
    k.pop()
    # The drum with its overhanging lid.
    cx, cz = 3.8, -3.3
    n = 28
    k.lathe('bcb7ad', cx, cz, [(14.4, 3.6), (18.6, 3.6)], n, caps=(False, False), smooth=False, vary=0)
    for y in (15.6, 16.6, 17.6):
        k.lathe(JOINT, cx, cz, [(y, 3.62), (y + .05, 3.62)], n, caps=(False, False), smooth=False, vary=0)
    k.lathe('c9c5bb', cx, cz, [(18.4, 3.6), (18.9, 4.6), (19.0, 4.75), (19.7, 4.75), (19.75, 4.5)], n, smooth=False, vary=0)

    # Portico over the west path, with the flag masts.
    x0, x1, z0, z1 = -15.2, -7.2, F - .1, F + 6.4
    for x, z, w, d in ((x0 + 1.0, z1 - .8, 2.0, 1.6), (x1 - .9, z1 - .8, 1.8, 1.6), (x0 + 1.0, z0 + 1.2, 2.0, 1.6), (x1 - .9, z0 + 1.2, 1.8, 1.6)):
        block(k, x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, 5.0, 'snew', False, cw=2, ch=.7)
    block(k, x0 - .3, x1 + .3, z0, z1 + .3, 5.0, 7.4, cw=1.6, ch=.8)
    k.quad('6b6861', [(x0 - .3, 5.0, z0), (x1 + .3, 5.0, z0), (x1 + .3, 5.0, z1 + .3), (x0 - .3, 5.0, z1 + .3)], vary=0)
    k.box('ffdca4', (x0 + x1) / 2, 4.93, F + 3.2, 2.2, .06, .5, glow=True)
    for i, x in enumerate((-13.2, -11.2, -9.4)):
        k.tube('d4d8d8', [(x, 7.0, F + 2.2), (x, 13.6 + (.7 if i == 1 else 0), F + 2.2)], .06, 5)
        y = 12.4 + (.7 if i == 1 else 0)
        k.quad('e9eaec', [(x + .05, y, F + 2.2), (x + 1.3, y - .5, F + 2.4), (x + 1.35, y + .4, F + 2.4), (x + .05, y + .95, F + 2.2)])


PLAZA = [(-12, 9.6), (10.6, 9.6), (9.6, 13.5), (11.2, 24.5), (14.2, 36), (20, 55), (23.4, 67.6), (15.4, 68.6),
         (9.2, 56.7), (-1, 44.8), (-6.2, 31), (-11.6, 15.8)]
ground = lambda z: max(0, (z - 12) * .013)


def forecourt(k):
    from bisect import bisect_right
    west = [(9.6, -12), (15.8, -11.6), (31, -6.2), (44.8, -1), (56.7, 9.2), (68, 15.4)]
    east = [(9.6, 10.6), (13.5, 9.6), (24.5, 11.2), (36, 14.2), (55, 20), (68, 23.4)]

    def at(side, z):
        i = min(len(side) - 2, bisect_right([p[0] for p in side], z) - 1)
        (a, x), (b, y) = side[i], side[i + 1]
        return x + (y - x) * (z - a) / (b - a)
    n = 26
    for j in range(n):
        z0, z1 = 9.6 + 58.4 * j / n, 9.6 + 58.4 * (j + 1) / n
        for i in range(9):
            q = [(at(west, z) * (1 - t) + at(east, z) * t, ground(z), z) for z, t in ((z1, i / 9), (z1, (i + 1) / 9), (z0, (i + 1) / 9), (z0, i / 9))]
            c = 'c79a72' if (i % 4 == 1 and j % 4 == 1) or (i % 4 == 3 and j % 4 == 3) else '6d443b' if (i + j) % 4 == 0 else '9a5a48'
            k.quad(c, q, vary=.09)
    # Retaining wall and fence on the valley side, planted block wall on the hill side.
    pts = [(x, z) for z, x in west]
    for (a, c), (b, d) in zip(pts, pts[1:]):
        k.quad('8f8a80', [(a, -9, c), (b, -7, d), (b, ground(d), d), (a, ground(c), c)][::-1], shade=lambda x, y, z: .6 if y < -2 else 1)
    k.rail('55605a', [(x + .2, ground(z), z) for x, z in pts[1:]], 1.15, 2.4, (1, .5), .05)
    for z0, z1 in zip((12, 16, 20, 24.5, 30, 36, 45, 55), (16, 20, 24.5, 30, 36, 45, 55, 66)):
        a, b = at(east, z0), at(east, z1)
        h0, h1 = [max(.4, 3.4 - .06 * abs(z - 16) ** 1.1) for z in (z0, z1)]
        rows = 4 if z0 < 36 else 2
        for r in range(rows):
            m = max(1, round((z1 - z0) / 1.5))
            for i in range(m):
                t0, t1 = i / m, (i + .94) / m
                y = lambda t, r: ground(z0) + (h0 + (h1 - h0) * t) * r / rows
                x = lambda t: a + (b - a) * t + .16 * r
                z = lambda t: z0 + (z1 - z0) * t
                p = [(x(t1), y(t1, r), z(t1)), (x(t0), y(t0, r), z(t0)), (x(t0), y(t0, r + .82), z(t0)), (x(t1), y(t1, r + .82), z(t1))]
                k.quad('8c8375' if (i + r) % 3 else '5f7a45', p, vary=.14)
        k.quad('66803f', [(a + .1, ground(z0) + h0 * .95, z0), (b + .1, ground(z1) + h1 * .95, z1), (b + 5, ground(z1) + h1 + .5, z1), (a + 5, ground(z0) + h0 + .5, z0)][::-1], vary=.1)
        k.quad('55703a', [(a + .75, ground(z0) - .2, z0), (b + .75, ground(z1) - .2, z1), (b + .75, ground(z1) + h1 * .95, z1), (a + .75, ground(z0) + h0 * .95, z0)], vary=.05)
    # West terrace, a storey below the towers in the picture but level with the court here.
    T = [(-11.9, 9.6), (-15.2, 9.6), (-21.4, -10.4), (-13.6, -13.6), (-13.3, -17.2), (-11.9, -17.4)]
    k.prism('87766b', T, -11, 0, shade=lambda x, y, z: .6 if y < -2 else 1)
    k.rail('c3c7c5', [(x, 0, z) for x, z in T[1:5]], 1.15, 2, (1, .7, .4), .05)
    for x, z in ((-17, 0), (-18, -4), (-19, -8)):
        k.lathe('4d5a5c', x, z, [(0, .22), (.1, .07), (1.2, .07)], 6)
        k.box('3f5f78', x, 1.2, z, .34, .34, .6)


def monorail(k):
    """Upper stop on the valley side of the court, with a two car train and the track going down."""
    k.push(-1.6, ground(52), 53, .19)
    k.box('8f8a80', 1.4, -8, 0, 2.6, 8, 13)
    k.box('b7b3aa', 1.4, 0, 0, 2.6, .14, 13)
    k.rail('c3c7c5', [(.2, .1, 6.4), (2.7, .1, 6.4)], 1.1, 1.3, (1, .5), .05)
    for z in (-3.6, 3.6):
        k.box('e8dcae', -1.3, .15, z, 1.9, 2.3, 6.4, top=.94)
        for s in (-1, 1):
            for i in range(5):
                a = z - 2.7 + 1.12 * i
                q = [(-1.3 + s * .97, .95, a), (-1.3 + s * .97, .95, a + .95), (-1.3 + s * .945, 1.95, a + .95), (-1.3 + s * .945, 1.95, a)]
                k.quad('ffdca4' if i == 2 else '2c3f48', q if s < 0 else q[::-1], glow=i == 2)
        k.box('c0473a', -1.3, .55, z, 1.96, .22, 6.44, vary=0)
    path = [(-1.3, .0, -8), (-1.3, 0, 8), (-2.6, -2.2, 20), (-5, -5.5, 32), (-8.5, -9.5, 44)]
    for a, b in zip(path, path[1:]):
        k.beam('6b7074', (a[0], a[1] - .15, a[2]), (b[0], b[1] - .15, b[2]), .3, .4)
        for i in range(3):
            t = (i + .5) / 3
            x, y, z = [u + (v - u) * t for u, v in zip(a, b)]
            k.box('80868a', x, y - 7, z, .2, 6.8, .2)
            k.box('80868a', x, y - .5, z, 1.5, .1, .1)
    k.pop()


if __name__ == '__main__':
    kit = Kit('peace-cheorwon-observatory', 53)
    kit.box('9c978c', 1.9, -6, -5.7, 28.4, 6, 30.6)
    hall(kit)
    forecourt(kit)
    monorail(kit)
    print(kit.tris())
    kit.export()
