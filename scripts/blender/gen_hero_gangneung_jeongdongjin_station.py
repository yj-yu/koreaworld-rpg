"""Jeongdongjin Station: small station house, seaside garden strip, lone pine and railings.

python3 scripts/blender/gen_hero_gangneung_jeongdongjin_station.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-jeongdongjin-station

The street front faces +Z, the tracks run along x behind the house, the sea is at -Z.
The game lays the rails and platforms, so this file leaves their strip open.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

CREAM, TRIM, ROOF, WOOD, BLUE = 'e6dfcf', 'f1eee6', '56636f', '8a6242', '1f5688'
DECK = 1.2


def window(k, x, y, w, h, z, lit=True):
    k.box(x - w / 2 - .09, x + w / 2 + .09, y - .09, y + h + .09, z, z + .07, TRIM, 'nb')
    n = max(1, round(w / .9))
    for i in range(n):
        a = x - w / 2 + w * i / n + .04
        b = x - w / 2 + w * (i + 1) / n - .04
        k.face([(a, y + .04, z + .09), (b, y + .04, z + .09), (b, y + h - .04, z + .09), (a, y + h - .04, z + .09)],
               ['3e525e', '3e525e', '7893a0', '7893a0'], glow=lit)
    k.box(x - w / 2 - .18, x + w / 2 + .18, y - .2, y - .09, z, z + .2, 'b9b2a4', 'n')


def gable(k, x0, x1, zc, half, eave, rise, over=.75, seam=.62):
    """Standing seam roof, ridge along x, with thickness, soffit and ridge cap."""
    n = round((x1 - x0) / seam)
    for s in (1, -1):
        z = zc + s * (half + over)
        y = eave - rise * over / half
        top = eave + rise
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            c = tint(ROOF, [.94, 1.03, .98][i % 3])
            k.face([(a, y + .16, z), (b, y + .16, z), (b, top + .16, zc), (a, top + .16, zc)], [tint(c, .86)] * 2 + [c] * 2, (0, 1, 0))
            if i:
                k.beam((a, y + .2, z), (a, top + .2, zc), .05, .08, tint(ROOF, 1.2), ends=False)
        k.face([(x0, y - .02, z), (x1, y - .02, z), (x1, y + .16, z), (x0, y + .16, z)], TRIM, (0, 0, s))
        k.face([(x0, y - .02, z), (x1, y - .02, z), (x1, top - .02, zc), (x0, top - .02, zc)], '8d877a', (0, -1, 0))
        k.beam((x0, y - .06, z + s * .06), (x1, y - .06, z + s * .06), .13, .13, 'c9cbc8')
        for x in (x0, x1):
            d = 1 if x == x1 else -1
            k.face([(x, y - .1, z), (x, top - .1, zc), (x, top + .22, zc), (x, y + .22, z)], TRIM, (d, 0, 0))
    k.beam((x0 - .05, eave + rise + .22, zc), (x1 + .05, eave + rise + .22, zc), .4, .14, tint(ROOF, .8))


def house(k):
    w, d, h = 10, 4.3, 3.6
    k.box(-w - .15, w + .15, -4, .45, -d - .15, d + .15, '9a948a', vary=.03)
    for x0, x1, z0, z1, side in ((-w, w, -d, d, None),):
        k.box(x0, x1, .45, h, z0, z1, CREAM, 'bt', foot='cfc6b3')
    for x in (-w, w):
        s = 1 if x > 0 else -1
        k.face([(x, h, -d), (x, h, d), (x, h + 2, 0)], CREAM, (s, 0, 0))

        with k.at(x, 0, s * pi / 2):
            window(k, -1.9, 1.35, 1.5, 1.25, 0)
            window(k, 1.9, 1.35, 1.5, 1.25, 0)
            for j in range(5):
                k.box(-.45, .45, h + .45 + j * .16, h + .53 + j * .16, 0, .07, '9d9788', 'nb')
    # Stone wainscot in three courses.
    for s in (1, -1):
        with k.at(0, 0, 0 if s > 0 else pi):
            for row in range(3):
                for i in range(20):
                    a = -w + i + (.5 if row % 2 else 0)
                    b = min(w, a + .97)
                    if (abs((a + b) / 2) < 1.6):
                        continue
                    k.box(a, b, .45 + row * .27, .7 + row * .27, d, d + .06, ['a59c8c', 'b1a898', '978e80'][(i * 2 + row) % 3], 'nb')
            for x in (-8, -5.4, -2.9, 2.9, 5.4, 8):
                window(k, x, 1.42, 1.55, 1.45, d + .02, x not in (-8, 5.4))
            # Doors in both fronts, so passengers walk from the street to the platform.
            k.box(-1.55, 1.55, .45, 3.05, d, d + .08, TRIM, 'nb')
            for a in (-1.42, -.7, .04, .76):
                k.face([(a, .55, d + .1), (a + .66, .55, d + .1), (a + .66, 2.55, d + .1), (a, 2.55, d + .1)],
                       ['465c66', '465c66', '86a0aa', '86a0aa'], glow=True)
            k.box(-.05, .05, 1.2, 1.8, d + .1, d + .2, 'b7bcbc', 'nb')
            k.box(-1.42, 1.42, 2.62, 2.95, d + .08, d + .12, 'dce0d6', 'nb', glow=True)
    gable(k, -w - .7, w + .7, 0, d, h, 2.0)
    # Street porch: gable on four timber posts, signboard under the pediment.
    k.box(-3.6, 3.6, -4, .3, d, d + 3.3, 'aaa498', vary=.03)
    k.steps(-3.6, 3.6, d + 3.3, d + 4.2, -.02, .3, 2, 'b3ada2', -4)
    for x in (-3.1, 3.1):
        for z in (d + .35, d + 2.75):
            k.box(x - .24, x + .24, .3, .75, z - .24, z + .24, 'a59c8c', 'b')
            k.box(x - .14, x + .14, .75, 3.35, z - .14, z + .14, WOOD, 'bt', foot=tint(WOOD, .8))
            k.beam((x, 2.7, z), (x * .78, 3.35, z), .1, .12, tint(WOOD, .9))
    k.box(-3.35, 3.35, 3.35, 3.62, d + .15, d + 2.95, tint(WOOD, 1.05), '')
    z1 = d + 3.35
    for s in (1, -1):
        for i in range(12):
            za, zb = z1 - 5.2 * i / 12, z1 - 5.2 * (i + 1) / 12
            c = tint(ROOF, [.94, 1.03, .98][i % 3])
            k.face([(s * 4.1, 3.5, za), (s * 4.1, 3.5, zb), (0, 5.72, zb), (0, 5.72, za)], [tint(c, .86)] * 2 + [c] * 2, (0, 1, 0))
            k.beam((s * 4.1, 3.54, za), (0, 5.76, za), .05, .08, tint(ROOF, 1.2), ends=False)
        k.face([(s * 4.1, 3.34, z1), (0, 5.54, z1), (0, 5.54, d), (s * 4.1, 3.34, d)], '8d877a', (0, -1, 0))
        k.face([(s * 4.1, 3.3, z1 + .02), (s * 4.1, 3.56, z1 + .02), (0, 5.8, z1 + .02), (0, 5.5, z1 + .02)], TRIM, (0, 0, 1))
    k.beam((0, 5.8, z1 + .05), (0, 5.8, z1 - 5.2), .36, .14, tint(ROOF, .8))
    k.face([(-3.4, 3.62, d + 2.9), (3.4, 3.62, d + 2.9), (0, 5.45, d + 2.9)], CREAM)
    k.box(-2.35, 2.35, 3.42, 4.5, d + 2.95, d + 3.12, 'eef1f0', 'n')
    k.box(-2.35, 2.35, 3.42, 3.55, d + 3.12, d + 3.15, BLUE, 'n')
    letters(k, '정동진역', 0, 3.63, d + 3.17, .78, '1a4a7c')
    # Platform side awning.
    k.box(-6, 6, 3.05, 3.2, -d - 2.5, -d, '7c8890', '')
    for x in (-5.6, -1.9, 1.9, 5.6):
        k.box(x - .07, x + .07, -4, 3.05, -d - 2.35, -d - 2.21, 'a9b2b6', 'bt')
    for x in (-4, 0, 4):
        k.box(x - .6, x + .6, 3, 3.05, -d - 1.4, -d - 1.2, 'f3ead2', 't', glow=True)
    for x in (-6, 6):
        bench(k, x, d + .9, .02, 0)
    k.box(8.7, 9.3, 0, 1.25, d + .5, d + 1, 'b4322b', 'b', top='c94a40')
    k.box(8.8, 9.2, .92, .98, d + 1, d + 1.02, '2a2220', 'n')


def bench(k, x, z, y, yaw):
    with k.at(x, z, yaw, y):
        for a in (-.8, .8):
            k.box(a - .05, a + .05, 0, .42, -.22, .22, '3c4247', 'b')
            k.beam((a, .42, -.2), (a, .9, -.32), .05, .06, '3c4247')
        for i in range(4):
            k.box(-1, 1, .42, .47, -.23 + i * .12, -.13 + i * .12, tint(WOOD, 1.1), 'b', vary=.08)
        for i in range(2):
            k.box(-1, 1, .6 + i * .16, .72 + i * .16, -.3 - i * .03, -.26 - i * .03, tint(WOOD, 1.1), '', vary=.08)


def lamp(k, x, z, y):
    k.lathe([(.16, y - .1), (.16, y + .3), (.07, y + .45), (.055, y + 3.6), (.03, y + 3.75)], '39434a', 7, x, z)
    k.lathe([(.05, y + 3.6), (.2, y + 3.72), (.24, y + 4.0), (.1, y + 4.18), (0, y + 4.2)], 'f7ebcf', 8, x, z, glow=True)
    k.lathe([(.28, y + 4.12), (0, y + 4.34)], '39434a', 8, x, z)


def seaside(k):
    """Garden strip between the sea platform and the beach."""
    x0, x1, z0, z1, y = -84, -6, -43, -33.4, DECK
    k.box(x0, x1, -5, y, z0, z1, '9c968b', 'bt', foot='6f6a62')
    k.box(x0 - .1, x1 + .1, y - .12, y + .02, z0 - .14, z0 + .3, 'bab4a9', '')
    # Block paving by the platform and a lawn band by the rail.
    for i in range(39):
        a = x0 + i * 2
        for j in range(3):
            c = ['a86f58', 'b27c63', 'a0a097', 'b38a72'][(i * 3 + j * 5) % 4]
            k.face([(a + .03, y + .005, z1 - 1.7 * j), (a + 1.97, y + .005, z1 - 1.7 * j),
                    (a + 1.97, y + .005, z1 - 1.7 * j - 1.67), (a + .03, y + .005, z1 - 1.7 * j - 1.67)], c, (0, 1, 0), vary=.05)
    k.face([(x0, y - .01, z0), (x1, y - .01, z0), (x1, y - .01, z1), (x0, y - .01, z1)], '86806f', (0, 1, 0))
    for i in range(13):
        a = x0 + .2 + i * 6
        k.face([(a, y + .01, -38.7), (a + 5.6, y + .01, -38.7), (a + 5.6, y + .01, -41.4), (a, y + .01, -41.4)],
               ['5d7a41', '64813f', '557239', '6b8646'], (0, 1, 0), vary=.08)
    k.box(x0, x1, y, y + .1, -38.72, -38.55, 'b6b0a5', 'b')
    # Timber railing over the beach: thick posts, two rails and rope.
    for i in range(27):
        x = x0 + (x1 - x0) * i / 26
        k.post(x, z0 + .35, .1, y, y + 1.15, '7c5a40', 6)
        k.lathe([(.125, y + 1.15), (.06, y + 1.25), (0, y + 1.25)], '5e432f', 6, x, z0 + .35)
    for h, s in ((1.0, .1), (.55, .08)):
        k.beam((x0, y + h, z0 + .35), (x1, y + h, z0 + .35), s, s, '8d694b')
    for x in (x0, x1):
        k.rail([(x, y, z0 + .4), (x, y, z1 - 1)], '8d694b', 1.1, 1.5, 2, .09)
    # Stairs to the sand.
    k.steps(-9.5, -6.8, z0, z0 - 5.4, -2.2, y, 19, 'a8a296', -5)

    # The lone pine, leaning to the sea, inside a low ring and a rope fence.
    px, pz = -26, -39.6
    k.lathe([(2.3, y), (2.3, y + .42), (1.95, y + .42), (1.95, y + .3)], 'a59c8c', 20, px, pz, vary=.08)
    k.lathe([(1.95, y + .3), (0, y + .4)], '6b5a45', 14, px, pz)
    k.pine(px, pz, 7.2, (1.1, -.7), 1.12, 5, y + .3)
    for i in range(10):
        a, b = tau * i / 10, tau * (i + 1) / 10
        p, q = ((px + 2.7 * sin(t), pz + 2.7 * cos(t)) for t in (a, b))
        if abs(p[1]) > 42.4 or abs(q[1]) > 42.4:
            continue
        k.post(*p, .05, y, y + .75, '6c4c36', 6)
        k.beam((p[0], y + .62, p[1]), (q[0], y + .62, q[1]), .04, .04, 'c7b48e', ends=False)
    # Upright field stone that carries the place name.
    with k.at(-33.5, -39.6, .12, y):
        k.box(-1.5, 1.5, 0, .4, -.75, .75, '8b857a', 'b', vary=.04)
        ring = [(-.85, .4), (.8, .4), (.95, 1.5), (.78, 2.7), (.35, 3.35), (-.3, 3.45), (-.78, 2.9), (-.98, 1.6)]
        for s in (1, -1):
            k.face([(u, v, s * .34) for u, v in ring], ['8f8a80', '9a958a', 'a8a397', 'b1ac9f', 'bab5a8', 'b4af9f', 'a49f93', '989388'], (0, 0, s))
        for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
            k.face([(a, b, .34), (c, d, .34), (c, d, -.34), (a, b, -.34)], '867f74', (d - b, a - c, 0), vary=.1)
        letters(k, '정동진', 0, 2.35, .37, .72, '23262a', False, vertical=True)
    # Poem slabs without text, benches to the sea, lamps, small pines.
    for i, x in enumerate((-14, -41, -52, -63)):
        with k.at(x, -39.7, .1 * (i - 1.5), y):
            k.box(-.95, .95, 0, .3, -.4, .4, '817b71', 'b')
            k.prism([(-.8, -.14), (.8, -.14), (.8, .14), (-.8, .14)], .3, 1.55 + .12 * (i % 2), '4a4d50', top='6a6d6f')
            for j in range(5):
                k.box(-.6, .6 - .12 * ((i + j) % 3), .62 + j * .16, .65 + j * .16, .14, .15, 'a9aaa5', 'nb')
    for x in (-10, -19, -46, -57, -68, -76):
        bench(k, x, -37.6, y, pi)
    for i in range(6):
        lamp(k, -9 - i * 14, -38.1, y)
    for i, (x, h) in enumerate(((-47, 4.6), (-58, 5.4), (-70, 4.9), (-80, 5.6))):
        k.pine(x, -40.3, h, (.5, -.4), .9, 11 + i, y)
    # Station name board, visible across the tracks with the sea behind it.
    with k.at(-39, -35.2, 0, y):
        for x in (-1.5, 1.5):
            k.box(x - .06, x + .06, 0, 2.35, -.06, .06, '7e8a92', 'b')
        k.box(-1.75, 1.75, 1.05, 2.3, .06, .14, 'f1f3f2', '')
        k.box(-1.75, 1.75, 1.05, 1.32, .14, .16, BLUE, 'n')
        letters(k, '정동진', 0, 1.5, .17, .62, '1d2f42')
        k.box(-1.6, 1.6, 2.32, 2.4, .02, .3, '6d7a83', '')
        k.box(-1.4, 1.4, 2.29, 2.32, .1, .26, 'f7efd9', 't', glow=True)
        with k.at(0, 0, pi):
            letters(k, '정동진', 0, 1.5, -.05, .62, '1d2f42', False)
    # Open timber shelter with a tiled hip roof.
    with k.at(-72, -36.2, 0, y):
        for x in (-2, 2):
            for z in (-1.1, 1.1):
                k.box(x - .1, x + .1, 0, 2.5, z - .1, z + .1, WOOD, 'b')
                k.beam((x, 2, z), (x * .75, 2.45, z), .08, .09, WOOD)
        k.box(-2.2, 2.2, 2.45, 2.62, -1.3, 1.3, tint(WOOD, .9), '')
        e, r = [(-2.7, -1.75), (2.7, -1.75), (2.7, 1.75), (-2.7, 1.75)], (1.1, 3.75)
        ridge = [(-1.1, 3.75, 0), (1.1, 3.75, 0)]
        k.face([(-2.7, 2.6, 1.75), (2.7, 2.6, 1.75), ridge[1], ridge[0]], '6b5148', (0, 1, 1))
        k.face([(-2.7, 2.6, -1.75), (2.7, 2.6, -1.75), ridge[1], ridge[0]], '604840', (0, 1, -1))
        for s, q in ((1, ridge[1]), (-1, ridge[0])):
            k.face([(s * 2.7, 2.6, -1.75), (s * 2.7, 2.6, 1.75), q], '664d44', (s, 1, 0))
        k.face([(x, 2.58, z) for x, z in e], '6e5a48', (0, -1, 0))
        k.beam((-1.2, 3.78, 0), (1.2, 3.78, 0), .16, .14, '3f302b')
        k.box(-1.7, 1.7, .4, .48, -.95, -.55, tint(WOOD, 1.1), '')


def forecourt(k):
    for i in range(-7, 7):
        for j in range(3):
            if abs(i + .5) * 1.7 < 3.7 and j < 2:
                continue
            k.box(i * 1.7 + .02, i * 1.7 + 1.68, -4 if j == 2 else -.3, .06, 4.5 + j * 1.6, 6.08 + j * 1.6,
                  ['a7a197', 'b0aaa0', '9b958b'][(i + 2 * j) % 3], 'bn', vary=.05)
    lamp(k, -11, 8.2, 0)
    lamp(k, 11, 8.2, 0)
    with k.at(-8.2, 8.3, 0):
        for x in (-.9, .9):
            k.box(x - .05, x + .05, 0, 2, -.05, .05, '56616a', 'b')
        k.box(-1.05, 1.05, .8, 1.95, .05, .11, 'e9ece8', '')
        k.box(-.95, .95, .9, 1.6, .11, .12, '8fb4be', 'n')
        k.box(-.95, .95, 1.66, 1.86, .11, .12, BLUE, 'n')
        k.box(-.2, .5, 1.05, 1.4, .12, .13, 'a9bd8b', 'n')


if __name__ == '__main__':
    kit = Kit('Jeongdongjin Station', (.95, .74, .46))
    house(kit)
    forecourt(kit)
    seaside(kit)
    kit.save('gangneung-jeongdongjin-station')
