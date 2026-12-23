"""Jeongdongjin Station: small orange-roofed house, platform garden, lone pine and the rail bike track.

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

CREAM, TRIM, ROOF, WOOD, BLUE = 'e6dfcf', 'f1eee6', 'd0644a', '8a6242', '1f5688'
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


def gable(k, x0, x1, zc, half, eave, rise, over=.5, seam=.62, color=ROOF):
    """Standing seam roof, ridge along x, with thickness, soffit and ridge cap."""
    n = round((x1 - x0) / seam)
    for s in (1, -1):
        z = zc + s * (half + over)
        y = eave - rise * over / half
        top = eave + rise
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            c = tint(color, [.94, 1.03, .98][i % 3])
            k.face([(a, y + .16, z), (b, y + .16, z), (b, top + .16, zc), (a, top + .16, zc)], [tint(c, .86)] * 2 + [c] * 2, (0, 1, 0))
            if i:
                k.beam((a, y + .2, z), (a, top + .2, zc), .05, .08, tint(color, 1.2), ends=False)
        k.face([(x0, y - .02, z), (x1, y - .02, z), (x1, y + .16, z), (x0, y + .16, z)], TRIM, (0, 0, s))
        k.face([(x0, y - .02, z), (x1, y - .02, z), (x1, top - .02, zc), (x0, top - .02, zc)], '8d877a', (0, -1, 0))
        k.beam((x0, y - .06, z + s * .06), (x1, y - .06, z + s * .06), .13, .13, 'c9cbc8')
        for x in (x0, x1):
            d = 1 if x == x1 else -1
            k.face([(x, y - .1, z), (x, top - .1, zc), (x, top + .22, zc), (x, y + .22, z)], TRIM, (d, 0, 0))
    k.beam((x0 - .05, eave + rise + .22, zc), (x1 + .05, eave + rise + .22, zc), .4, .14, tint(color, .8))


def house(k):
    """Plan from satellite pictures: 16.3 m of orange roof, with a darker low annex on its west end."""
    w, d, h = 7.7, 2.75, 3.4
    k.box(-w - .15, w + .15, -4, .3, -d - .15, d + .15, '9a948a', vary=.03)
    k.box(-w, w, .3, h, -d, d, CREAM, 'bt', foot='cfc6b3')
    for x in (-w, w):
        s = 1 if x > 0 else -1
        k.face([(x, h, -d), (x, h, d), (x, h + 1.25, 0)], CREAM, (s, 0, 0))
        if s > 0:
            with k.at(x, 0, pi / 2):
                window(k, 0, 1.2, 1.8, 1.25, 0)
    for s in (1, -1):
        with k.at(0, 0, 0 if s > 0 else pi):
            k.box(-w, w, .3, 1.0, d, d + .05, 'a59c8c', 'nb', vary=.04)
            for i in range(16):
                a = -w + (i + .5) * w / 8
                if abs(a) > 1.8:
                    k.box(a - .02, a + .02, .3, 1.0, d + .05, d + .06, '8b8376', 'nb')
            for x in (-6.2, -3.9, 3.9, 6.2):
                window(k, x, 1.3, 1.6, 1.35, d + .02, x != -6.2)
            # Doors in both fronts, so passengers walk from the street to the platform.
            k.box(-1.55, 1.55, .3, 2.85, d, d + .08, TRIM, 'nb')
            for a in (-1.42, -.7, .04, .76):
                k.face([(a, .4, d + .1), (a + .66, .4, d + .1), (a + .66, 2.4, d + .1), (a, 2.4, d + .1)],
                       ['465c66', '465c66', '86a0aa', '86a0aa'], glow=True)
            k.box(-.05, .05, 1.1, 1.7, d + .1, d + .2, 'b7bcbc', 'nb')
            k.box(-1.42, 1.42, 2.47, 2.78, d + .08, d + .12, 'dce0d6', 'nb', glow=True)
            k.box(-2.3, 2.3, 2.95, 3.08, d, d + 1.3, 'd9dcd8', '')
            for x in (-2.2, 2.2):
                k.beam((x, 2.5, d + .05), (x, 2.95, d + 1.1), .06, .06, '7e8a92', ends=False)
            k.box(-2.3, 2.3, -4, .2, d, d + 1.7, 'aaa498', vary=.03)
            k.box(-1.0, 1.0, 2.9, 2.95, d + .5, d + .7, 'f3ead2', 't', glow=True)
    gable(k, -w - .45, w + .45, 0, d, h, 1.25)
    # Name board on the street eave.
    z = d + .62
    k.box(-2.7, 2.7, 3.12, 4.3, z, z + .16, 'eef1f0', 'n')
    k.box(-2.7, 2.7, 3.12, 3.27, z + .16, z + .19, BLUE, 'n')
    letters(k, '정동진역', 0, 3.36, z + .21, .82, '1a4a7c')
    for x in (-2.4, 2.4):
        k.beam((x, 4.2, z), (x, 4.2, z - 1.5), .06, .06, '7e8a92', ends=False)
    # Low annex with a dark red roof.
    k.box(-13.1, -w - .15, -4, 2.7, -2.4, 2.2, 'd8d0c0', 'bt', foot='bdb4a3')
    for s in (1, -1):
        k.face([(-13.1, 2.7, -2.4), (-13.1, 2.7, 2.2), (-13.1, 3.5, -.1)], 'd8d0c0', (-1, 0, 0))
    gable(k, -13.5, -w - .46, -.1, 2.3, 2.7, .8, .35, .62, '9c4a40')
    with k.at(0, 0, 0):
        window(k, -11.7, 1.15, 1.4, 1.1, 2.22, False)
        k.box(-9.7, -8.8, 0, 2.05, 2.2, 2.26, '6d7a80', 'nb')
    for x in (-5.4, 5.4):
        bench(k, x, d + .7, .02, 0)
    k.box(8.5, 9.1, 0, 1.25, d - .1, d + .4, 'b4322b', 'b', top='c94a40')
    k.box(8.6, 9.0, .92, .98, d + .4, d + .42, '2a2220', 'n')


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
    """Garden strip on the sea side of the platform, with the rail bike track below it."""
    x0, x1, z0, z1, y = -84, 42, -39.8, -33.2, DECK
    k.box(x0, x1, -5, y - .02, z0, z1, '9c968b', 'b', foot='6f6a62')
    k.box(x0 - .1, x1 + .1, y - .12, y + .02, z0 - .14, z0 + .3, 'bab4a9', '')
    for i in range(42):
        a = x0 + i * 3
        for j in range(2):
            c = ['b9b5ac', 'c2beb4', 'a9a69d', 'b3a698'][(i * 3 + j * 5) % 4]
            k.face([(a + .03, y + .005, z1 - 1.6 * j), (a + 2.97, y + .005, z1 - 1.6 * j),
                    (a + 2.97, y + .005, z1 - 1.6 * j - 1.57), (a + .03, y + .005, z1 - 1.6 * j - 1.57)], c, (0, 1, 0), vary=.05)
    for i in range(21):
        a = x0 + .2 + i * 6
        k.face([(a, y + .01, -36.6), (a + 5.6, y + .01, -36.6), (a + 5.6, y + .01, -39.4), (a, y + .01, -39.4)],
               ['5d7a41', '64813f', '557239', '6b8646'], (0, 1, 0), vary=.08)
    k.box(x0, x1, y, y + .1, -36.6, -36.43, 'b6b0a5', 'b')
    # Steps along the platform down to the track, then ballast, rails and the fence above the sand.
    for i in range(3):
        k.box(x0, x1, -5, y - .32 * (i + 1), z0 - .45 * (i + 1), z0 - .45 * i, ['aaa498', 'a09a8e', 'aaa498'][i], 'b')
    c, g = -43.1, -.05
    k.face([(x0, g, c + 1.95), (x1, g, c + 1.95), (x1, g, c - 1.7), (x0, g, c - 1.7)], '8d8983', (0, 1, 0))
    k.face([(x0, g, c - 1.7), (x1, g, c - 1.7), (x1, -4.4, c - 5.2), (x0, -4.4, c - 5.2)], ['a39a86', 'a39a86', 'c9b892', 'c9b892'], (0, .6, -1))
    for x, s in ((x0, -1), (x1, 1)):
        k.face([(x, g, z0 - 1.3), (x, g, c - 1.7), (x, -4.4, c - 5.2), (x, -4.4, z0 - 1.3)], '9a927f', (s, 0, 0))
    for i in range(84):
        x = x0 + .75 + i * 1.5
        k.face([(x - .13, g + .04, c - 1.1), (x + .13, g + .04, c - 1.1), (x + .13, g + .04, c + 1.1), (x - .13, g + .04, c + 1.1)], 'b7b2a6', (0, 1, 0))
    for s in (-.72, .72):
        k.box(x0, x1, g, g + .17, c + s - .04, c + s + .04, '7a4f3a', 'b', top='a08d80')
    for i in range(32):
        x = x0 + (x1 - x0) * i / 31
        k.box(x - .06, x + .06, g - .3, g + 1.05, c - 2.02, c - 1.9, '5f4a3b', 'b')
    for h in (.95, .5):
        k.beam((x0, g + h, c - 1.96), (x1, g + h, c - 1.96), .07, .07, '6f5645', ends=False)
    k.rail([(x0, y, z0 + .15), (x1, y, z0 + .15)], '9aa2a5', 1.05, 3.5, 2, .07)

    # The lone pine, leaning to the sea, inside a low ring and a rope fence.
    px, pz = -26, -36.9
    k.lathe([(2.3, y), (2.3, y + .42), (1.95, y + .42), (1.95, y + .3)], 'a59c8c', 20, px, pz, vary=.08)
    k.lathe([(1.95, y + .3), (0, y + .4)], '6b5a45', 14, px, pz)
    k.pine(px, pz, 7.2, (1.1, -.7), 1.12, 5, y + .3)
    for i in range(10):
        a, b = tau * i / 10, tau * (i + 1) / 10
        p, q = ((px + 2.7 * sin(t), pz + 2.7 * cos(t)) for t in (a, b))
        k.post(*p, .05, y, y + .75, '6c4c36', 6)
        k.beam((p[0], y + .62, p[1]), (q[0], y + .62, q[1]), .04, .04, 'c7b48e', ends=False)
    # Upright field stone that carries the place name.
    with k.at(-33.5, -37.8, .12, y):
        k.box(-1.5, 1.5, 0, .4, -.75, .75, '8b857a', 'b', vary=.04)
        ring = [(-.85, .4), (.8, .4), (.95, 1.5), (.78, 2.7), (.35, 3.35), (-.3, 3.45), (-.78, 2.9), (-.98, 1.6)]
        for s in (1, -1):
            k.face([(u, v, s * .34) for u, v in ring], ['8f8a80', '9a958a', 'a8a397', 'b1ac9f', 'bab5a8', 'b4af9f', 'a49f93', '989388'], (0, 0, s))
        for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
            k.face([(a, b, .34), (c, d, .34), (c, d, -.34), (a, b, -.34)], '867f74', (d - b, a - c, 0), vary=.1)
        letters(k, '정동진', 0, 2.35, .37, .72, '23262a', False, vertical=True)
    # Poem slabs without text, benches to the sea, lamps, small pines.
    for i, x in enumerate((-14, -41, -52, -63)):
        with k.at(x, -38, .1 * (i - 1.5), y):
            k.box(-.95, .95, 0, .3, -.4, .4, '817b71', 'b')
            k.prism([(-.8, -.14), (.8, -.14), (.8, .14), (-.8, .14)], .3, 1.55 + .12 * (i % 2), '4a4d50', top='6a6d6f')
            for j in range(5):
                k.box(-.6, .6 - .12 * ((i + j) % 3), .62 + j * .16, .65 + j * .16, .14, .15, 'a9aaa5', 'nb')
    for x in (-10, -19, -46, -57, -68, -76):
        bench(k, x, -35.6, y, pi)
    for i in range(6):
        lamp(k, -9 - i * 14, -36, y)
    for i, (x, h) in enumerate(((-47, 4.6), (-20, 4.2), (-7, 5.2), (4, 4.6), (14, 5.4), (25, 5.0), (36, 5.6))):
        k.pine(x, -38.2, h, (.5, -.4), .9, 11 + i, y)
    # Station name board, visible across the tracks with the sea behind it.
    with k.at(-39, -34.6, 0, y):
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
    with k.at(-72, -35.6, 0, y):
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
