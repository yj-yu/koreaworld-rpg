"""Jumunjin Lighthouse, 1918: white round tower on a drum, outside stair, two galleries and a domed lantern.

python3 scripts/blender/gen_hero_gangneung_jumunjin_lighthouse.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-jumunjin-lighthouse

The door and the 15 steps face +Z. The heritage page of the lighthouse association gives a 3.15 m base,
a 6.5 m tower 3.2 m across and a 3.17 m lantern: about 12.8 m in all, as the board on the site says 13 m.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

WHITE, BLACK, IRON = 'edece7', '2b2d30', '3a3d40'
B, TOP, G = 3.15, 9.65, .6  # door sill, lantern floor, level of the yard
YAW = .45


def gallery(k, r, y, h, n):
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        p, q = (r * sin(a), r * cos(a)), (r * sin(b), r * cos(b))
        k.box(p[0] - .03, p[0] + .03, y, y + h, p[1] - .03, p[1] + .03, IRON, 'bt')
        for t, w in ((h, .06), (h * .55, .035)):
            k.beam((p[0], y + t, p[1]), (q[0], y + t, q[1]), w, w, IRON, ends=False)


def tower(k):
    n = 28
    k.lathe([(2.15, -1.5), (2.15, .35), (2.02, .5), (1.98, B - .18), (2.08, B - .1), (2.08, B), (1.6, B + .06)], WHITE, n, vary=.012)
    k.lathe([(1.68, B), (1.66, B + .3), (1.6, B + .38), (1.52, 6.35), (1.62, 6.42), (1.62, 6.56), (1.54, 6.62), (1.54, 6.95)], WHITE, n, vary=.012)
    for i in range(22):  # dentils under the lower gallery
        a = tau * i / 22
        with k.at(1.56 * sin(a), 1.56 * cos(a), a):
            k.box(-.1, .1, 6.95, 7.2, -.06, .17, 'f5f4ef', 'n')
    k.lathe([(1.54, 6.95), (1.54, 7.2)], 'c7c4bb', n)
    k.lathe([(1.7, 7.2), (1.86, 7.24), (1.9, 7.42), (1.86, 7.5), (1.22, 7.54)], 'f3f2ed', n)
    gallery(k, 1.78, 7.5, .92, 14)
    k.lathe([(1.22, 7.5), (1.2, 8.5), (1.34, 8.75), (1.42, 9.05), (1.62, 9.2)], WHITE, n)
    # Iron lantern gallery with a dark deck edge on brackets.
    k.lathe([(1.5, 9.2), (2.08, 9.26), (2.12, 9.46), (2.08, 9.5), (.9, 9.52)], BLACK, n)
    for i in range(14):
        a = tau * (i + .5) / 14
        with k.at(0, 0, a):
            k.face([(0, 8.8, 1.36), (0, 9.24, 2.0), (0, 9.24, 1.5)], BLACK, (1, 0, 0))
            k.face([(0, 8.8, 1.36), (0, 9.24, 2.0), (0, 9.24, 1.5)], BLACK, (-1, 0, 0))
    gallery(k, 2.02, 9.5, .9, 14)


def lantern(k):
    n, r = 12, 1.14
    k.lathe([(r + .04, 9.5), (r + .04, 10.0), (r + .12, 10.04), (r + .12, 10.12), (r, 10.14)], WHITE, n)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        p = lambda t, y, d=0: ((r - .02 + d) * sin(t), y, (r - .02 + d) * cos(t))  # noqa: E731
        k.face([p(a, 10.12), p(b, 10.12), p(b, 11.2), p(a, 11.2)], ['4c6474', '4c6474', '8ba6b2', '8ba6b2'], glow=True)
        k.beam(p(a, 10.12, .03), p(a, 11.2, .03), .06, .07, BLACK, ends=False)
    k.lathe([(1.12, 11.2), (1.3, 11.22), (1.32, 11.34), (1.24, 11.4), (1.2, 11.62), (1.02, 11.98), (.7, 12.28), (.3, 12.42), (.24, 12.46), (.3, 12.62), (.26, 12.78), (0, 12.86)], 'efeeea', 20)
    k.lathe([(1.12, 11.2), (0, 11.2)], '8c9294', n)
    k.beam((0, 12.8, 0), (0, 13.75, 0), .05, .05, BLACK)
    k.beam((-.5, 13.35, 0), (.5, 13.35, 0), .04, .04, BLACK)
    k.beam((0, 13.35, -.35), (0, 13.35, .35), .04, .04, BLACK)
    k.box(.28, .55, 13.5, 13.68, -.01, .01, BLACK, '')
    k.beam((-1.75, 7.6, -.9), (-1.75, 12.6, -.9), .07, .07, '6a6d6f')
    k.box(-1.95, -1.55, 12.5, 12.85, -1.05, -.75, '55585b', '')


def door(k):
    """Projecting porch with a blind door, dark window and pediment."""
    k.box(-.92, .92, -1.2, B, 1.2, 2.45, WHITE, 'b')
    k.box(-.86, .86, B, 5.75, 1.0, 2.02, WHITE, 'b')
    for s in (-1, 1):
        k.box(s * .68 - .16, s * .68 + .16, B, 5.62, 2.02, 2.16, 'f6f5f1', 'nb')
        k.box(s * .68 - .2, s * .68 + .2, B, B + .3, 2.02, 2.2, 'e4e2da', 'nb')
    k.box(-.48, .48, B, 4.85, 2.02, 2.05, 'e2e1da', 'nb')
    k.box(-.44, .44, 5.0, 5.45, 2.02, 2.06, '30363b', 'nb')
    for a, b, c, d in ((-.18, .18, 4.0, 4.06), (-.03, .03, 3.85, 4.21)):
        k.box(a, b, c, d, 2.05, 2.08, 'b9b7ae', 'nb')
    k.box(-.98, .98, 5.62, 5.8, 1.0, 2.26, 'f6f5f1', 'n')
    for s in (-1, 1):
        k.face([(0, 6.26, 1.0), (0, 6.26, 2.3), (s * 1.06, 5.8, 2.3), (s * 1.06, 5.8, 1.0)], 'f3f2ed', (s * .4, 1, 0))
    k.face([(-1.0, 5.8, 2.24), (1.0, 5.8, 2.24), (0, 6.22, 2.24)], 'dcdad2', (0, 0, 1))
    for s in (-1, 1):
        k.beam((s * 1.02, 5.86, 2.24), (0, 6.24, 2.24), .12, .12, 'f8f7f3')


def stair(k):
    rise, run, z = B / 15, .33, 2.4
    for i in range(15):
        y, a = B - rise * i, z + run * i
        k.box(-.56, .56, -1.2, y, a, a + run, 'dcdad3', 'bnew', vary=.03, foot='c6c3ba')
    for s in (-1, 1):  # solid cheeks rising in blocks, a low rail in the middle of each
        x0, x1 = sorted((s * .56, s * .92))
        for j in range(5):
            a, y = z + j * 1.05, B - rise * 3 * j
            k.box(x0, x1, -1.2, y + .42, a, a + 1.05, WHITE, 'bn', foot='d3d0c7')
        k.box(x0 - .05, x1 + .05, -1.2, .95, z + 5.25, z + 5.7, 'f3f2ed', 'b', foot='d3d0c7')
        for j in range(4):
            a, y, x = z + .3 + j * 1.05, B - rise * 3 * j, (x0 + x1) / 2
            k.beam((x, y + .45, a), (x, y + 1.0, a), .04, .04, IRON, ends=False)
            k.beam((x, y + 1.0, a), (x, y + .5, a + .8), .04, .04, IRON, ends=False)


def yard(k):
    """Level knoll top: dry lawn round the tower, a ring of paving and a pale five sided plaza on a rubble wall."""
    plan = [(9, -11), (16.5, 3), (13, 10), (5, 14.5), (-1.5, 13.5), (-6, 8), (-6.5, -7), (-1, -9)]
    k.prism(plan, -5.5, -.03, '8d877a', top='d3d0c6', foot='6f6a60')
    for (ax, az), (bx, bz) in zip(plan[:5], plan[1:6]):
        L = ((bx - ax) ** 2 + (bz - az) ** 2) ** .5
        n, m = max(2, round(L / 1.5)), 6
        nx, nz = -(bz - az) / L, (bx - ax) / L
        s = 1 if nx * (ax + bx - 6) + nz * (az + bz - 2) > 0 else -1
        for row in range(m):
            for i in range(n):
                q = (row % 2) * .4
                t0, t1 = min(1, (i + q + .05) / n), min(1, (i + q + .95) / n)
                if t1 - t0 < .02:
                    continue
                P = lambda t, y: (ax + (bx - ax) * t + s * nx * .05, y, az + (bz - az) * t + s * nz * .05)  # noqa: E731
                y = -4 + row * .64
                k.face([P(t0, y), P(t1, y), P(t1, y + .56), P(t0, y + .56)], ['9b968b', '87827a', 'a8a296', '7d7970'][(i * 3 + row) % 4], (s * nx, 0, s * nz), vary=.08)
    P = lambda r, i, n: (1 + r * sin(tau * i / n), r * cos(tau * i / n))  # noqa: E731
    k.face([(x, .02, z) for x, z in ((-1.5, 13.2), (-5.7, 8), (-6.2, -6.8), (-1, -8.7), (3, -8))], 'a79a68', (0, 1, 0))
    for i in range(28):
        for r0, r1, c, y in ((0, 6.4, 'b3a56f', .05), (6.4, 7.1, 'c9c5ba', .06), (7.1, 8.3, '8f918f', .06), (9.2, 9.7, 'b1aea5', .02)):
            if r0 > 7 and 14 < i < 28 and P(r1, i, 28)[0] < -4:
                continue
            a, b, c2, d = P(r1, i, 28), P(r1, i + 1, 28), P(r0, i + 1, 28), P(r0, i, 28)
            pts = [(a[0], y, a[1]), (b[0], y, b[1]), (c2[0], y, c2[1])] + ([(d[0], y, d[1])] if r0 else [])
            k.face(pts, c, (0, 1, 0), vary=.05)
    # Flat stones set in the lawn from the plaza to the steps and round the tower.
    for i, (x, z, r) in enumerate(((3.2, 6.6, 0), (2.2, 5.6, .4), (4.3, 5.4, .2), (4.9, 4.0, .7), (5.2, 2.2, .1), (4.5, .4, .5), (4.7, -1.6, .2), (3.6, -3.2, .6), (.4, 6.4, .3), (-.8, 5.2, .5))):
        with k.at(x, z, r):
            k.box(-.55, .55, 0, .09, -.4, .4, ['b7b3a8', 'a5a198', 'c3bfb4'][i % 3], 'b', vary=.05)


def fence(k, path, h=1.05):
    """Brown timber fence: square posts and three boards."""
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        L = ((bx - ax) ** 2 + (bz - az) ** 2) ** .5
        n = max(1, round(L / 2.3))
        for i in range(n + 1):
            x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
            k.box(x - .07, x + .07, -.2, h + .1, z - .07, z + .07, '6d4335', 'b')
        for y in (.35, .65, h - .06):
            k.beam((ax, y, az), (bx, y, bz), .05, .13, '7e4f3e', ends=False)


def details(k):
    fence(k, [(-1, -8.8), (8.9, -10.7), (16.2, 3), (12.8, 9.8), (5, 14.2), (.6, 13.6)])
    fence(k, [(-1.8, 13.2), (-5.8, 8), (-6.3, -2.5)], 1.3)
    # Blue glazed canopy over the way to the office behind the tower.
    with k.at(-2.4, -6.7, -.45):
        for x in (-2.4, 0, 2.4):
            for z in (-1.15, 1.15):
                k.box(x - .05, x + .05, -.1, 2.3, z - .05, z + .05, '5b7f9a', 'bt')
        m = 6
        for i in range(m):
            a, b = pi * i / m, pi * (i + 1) / m
            p, q = (1.25 * cos(a), 2.3 + .75 * sin(a)), (1.25 * cos(b), 2.3 + .75 * sin(b))
            for j in range(4):
                x0, x1 = -2.6 + j * 1.3, -2.6 + (j + 1) * 1.3
                c = ['3b7fa6', '4b92b8'][(i + j) % 2]
                o = (0, sin((a + b) / 2), cos((a + b) / 2))
                pts = [(x0, p[1], p[0]), (x1, p[1], p[0]), (x1, q[1], q[0]), (x0, q[1], q[0])]
                k.face(pts, c, o)
                k.face(pts, tint(c, .7), tuple(-v for v in o))
        for z in (-1.15, 1.15):
            k.box(-2.5, 2.5, 2.22, 2.34, z - .06, z + .06, '49708c', '')
    # Raked timber frame at the plaza edge, a double lamp, an antenna mast and small garden pines.
    with k.at(11.4, -5.2, -1.08):
        for i in range(6):
            k.beam((-1.9 + i * .76, -.1, 0), (-1.9 + i * .76, 2.7, .25), .13, .13, 'c27a35', ends=False)
        k.beam((-2.4, 2.75, .25), (2.4, 2.75, .25), .24, .2, 'c98541')
        k.box(-2.0, 2.0, 2.86, 3.24, .17, .29, '4a3025', 'b')
    k.post(8.4, -8.6, .07, -.1, 4.6, '40677f', 6)
    for s in (-1, 1):
        k.beam((8.4, 4.4, -8.6), (8.4 + s * .9, 4.75, -8.6), .06, .06, '40677f')
        k.lathe([(.05, 4.5), (.2, 4.56), (.2, 4.66), (0, 4.76)], 'f6ead0', 8, 8.4 + s * .95, -8.6, glow=True)
    k.post(-4.6, 6.4, .07, -.1, 9.0, '6c6256', 5)
    k.beam((-5.6, 8.6, 6.4), (-3.6, 8.6, 6.4), .04, .04, '6c6256')
    k.box(-3.2, -2.0, .75, 1.25, 7.3, 7.4, 'e8e6df', '')
    k.box(-2.65, -2.55, 0, .8, 7.32, 7.38, '6b4a38', 'b')
    for x, z, h in ((-4.3, 1.2, 2.6), (-4.6, -3.6, 2.2)):
        k.pine(x, z, h, (.8, .3), 1.35, int(x * -10))


if __name__ == '__main__':
    kit = Kit('Jumunjin Lighthouse', (.98, .84, .55), .8, 0, 4)
    with kit.at(0, 0, 0, G):
        tower(kit)
        door(kit)
        stair(kit)
        lantern(kit)
        with kit.at(0, 0, -YAW):  # the yard follows the satellite outline, x east and z south
            yard(kit)
            details(kit)
    kit.save('gangneung-jumunjin-lighthouse')
