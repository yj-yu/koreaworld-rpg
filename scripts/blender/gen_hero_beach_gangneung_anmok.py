"""Anmok Beach, Gangneung: paved promenade with its timber topped bench wall, boardwalk and giant cup.

python3 scripts/blender/gen_hero_beach_gangneung_anmok.py
node scripts/regional-landmarks/gangwon/finish.mjs beach-gangneung-anmok

+Z faces the sea, the coffee street runs along x behind the promenade. The strip follows satellite
pictures; the places of the cup, the round bay and the loungers along it are estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

BACK, EDGE, WOOD, CONC = -5.7, -.6, '84604f', 'b5afa3'
# Terrain along the strip relative to the origin, west north west is +x.
RISE = [(-36, 1.08), (-30, 1.0), (-24, .92), (-18, .76), (-12, .42), (-6, .14), (0, .02), (36, 0)]


def lift(x):
    for (a, p), (b, q) in zip(RISE, RISE[1:]):
        if x <= b:
            return .16 + p + (q - p) * max(0, x - a) / (b - a)
    return .16


def bay(x):
    """Sea edge of the paving: straight, with one round bay."""
    d = 7 ** 2 - (x - 24) ** 2
    return max(EDGE, -4.2 + d ** .5) if d > 0 else EDGE


def promenade(k):
    n = 34
    for i in range(n):
        a, b = -34 + 2 * i, -32 + 2 * i
        for j in range(4):
            z = lambda x, t: BACK + (bay(x) - BACK) * t / 4  # noqa: E731
            c = ['c9c5bb', 'bfbab0', 'd2cec5', 'c4c0b7'][(i * 3 + j) % 4]
            k.face([(a + .02, lift(a), z(a, j) + .02), (b, lift(b), z(b, j) + .02), (b, lift(b), z(b, j + 1)), (a + .02, lift(a), z(a, j + 1))], c, (0, 1, 0), vary=.04)
        k.face([(a, lift(a) - .02, BACK), (b, lift(b) - .02, BACK), (b, lift(b) - .02, bay(b)), (a, lift(a) - .02, bay(a))], '9b968c', (0, 1, 0))
        k.face([(a, lift(a) + .04, BACK), (b, lift(b) + .04, BACK), (b, -1.2, BACK), (a, -1.2, BACK)], '8f8a80', (0, 0, -1))
        k.face([(a, lift(a) + .04, BACK), (b, lift(b) + .04, BACK), (b, lift(b) + .04, BACK + .2), (a, lift(a) + .04, BACK + .2)], 'aaa59a', (0, 1, 0))
    for x in (-34, 34):
        k.face([(x, lift(x), BACK), (x, lift(x), EDGE), (x, -1.2, EDGE), (x, -1.2, BACK)], '8f8a80', (x, 0, 0))


def bench(k):
    """Low concrete wall with a boarded seat, open at the boardwalk and at two sand paths."""
    step, gaps = 1.0, ((7.8, 12.2), (-22.4, -20.6), (32.4, 34))
    for i in range(68):
        a, b = -34 + i * step, -33 + i * step
        if any(a < q and b > p for p, q in gaps):
            continue
        ends = [any(abs(a - q) < step and a >= q - .5 for p, q in gaps) or i == 0, any(abs(b - p) < step and b <= p + .5 for p, q in gaps) or i == 67]
        za, zb, ya, yb = bay(a), bay(b), lift(a), lift(b)
        for d, o in ((0, -1), (.42, 1)):
            k.face([(a, ya - 1.6 if o > 0 else ya - .1, za + d), (b, yb - 1.6 if o > 0 else yb - .1, zb + d), (b, yb + .38, zb + d), (a, ya + .38, za + d)],
                   ['9d978b', '9d978b', CONC, CONC], (0, 0, o), vary=.03)
        for j in range(3):
            u, v, c = -.07 + j * .19, .11 + j * .19, tint(WOOD, [1, .86, 1.1][(i // 3 + j) % 3])
            k.face([(a, ya + .47, za + u), (b, yb + .47, zb + u), (b, yb + .47, zb + v), (a, ya + .47, za + v)], c, (0, 1, 0))
        for d, o in ((-.07, -1), (.49, 1)):
            k.face([(a, ya + .36, za + d), (b, yb + .36, zb + d), (b, yb + .47, zb + d), (a, ya + .47, za + d)], tint(WOOD, .72), (0, 0, o))
        for e, x, y, z, o in ((ends[0], a, ya, za, -1), (ends[1], b, yb, zb, 1)):
            if e:
                k.face([(x, y - 1, z), (x, y - 1, z + .42), (x, y + .4, z + .42), (x, y + .4, z)], CONC, (o, 0, 0))
                k.face([(x, y + .36, z - .07), (x, y + .36, z + .49), (x, y + .47, z + .49), (x, y + .47, z - .07)], tint(WOOD, .8), (o, 0, 0))


def boardwalk(k):
    """Boards over the sand to a round ended platform."""
    y, x0, x1, z0, z1 = .3, 8.2, 11.8, EDGE, 13
    n = 44
    edge = lambda z: (x0 + .25 * z / 13, x1 - .25 * z / 13)  # noqa: E731
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + .94) / n
        l, r = edge(a)
        t = max(0, (a - 9.4) / 3.6)
        if t > 0:  # the platform swings out on both sides
            w = 3.4 * (1 - (1 - min(1, t * 1.6)) ** 2) ** .5
            l, r = l - w, r + w * .75
        c = tint(WOOD, [.94, 1.05, .86, 1.0, 1.1][i * 7 % 5])
        k.face([(l, y, a), (r, y, a), (r, y, b), (l, y, b)], c, (0, 1, 0), vary=.04)
        k.face([(l, y - .02, a), (l, y - .02, b), (l, y - 1.9, b), (l, y - 1.9, a)], '5f3d2f', (-1, 0, 0))
        k.face([(r, y - .02, a), (r, y - .02, b), (r, y - 1.9, b), (r, y - 1.9, a)], '5f3d2f', (1, 0, 0))
        if t > 0:
            k.face([(l, y - .02, a), (r, y - .02, a), (r, y - 1.9, a), (l, y - 1.9, a)], '5f3d2f', (0, 0, -1))
    k.box(4.9, 14.2, y - 1.9, y, z1 - .06, z1 + .04, '5f3d2f', 'b')
    for z in (2.5, 7.5):
        for s in (0, 1):
            x = edge(z)[s] + (.35 if s == 0 else -.35)
            k.lathe([(.12, y + .01), (.1, y + .04), (0, y + .04)], 'dfe6e4', 8, x, z, glow=True)


def cup(k):
    """Seat sized white bowl with a dark ring handle, left plain."""
    with k.at(8.1, 11.1, 0, .3):
        n, out = 36, [(1.25, 0), (1.3, .1), (1.16, .22), (1.2, .3), (1.55, .42), (1.95, .72), (2.2, 1.15), (2.3, 1.55), (2.24, 1.6), (2.16, 1.55), (2.0, 1.12), (1.7, .8), (1.6, .72)]
        k.lathe([(r, y, tint('f4f2ec', .84 + .16 * min(1, y / 1.1))) for r, y in out], 'f4f2ec', n)
        k.lathe([(1.7, .8, 'c2a27a'), (1.15, .82, 'b08d66'), (1.12, .46, '8d6d4d'), (0, .46, '9a7853')], 'c2a27a', n)
        m = 16
        ring = [(-2.62 - .4 * cos(tau * i / m + pi), 1.0 + .43 * sin(tau * i / m)) for i in range(m)]
        for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
            k.beam((a, b, 0), (c, d, 0), .2, .15, '25272a', ends=False)


def disc(k):
    """Upright cup seen from above in the round bay: white rim, brown tiled face, short handle."""
    y = lift(24)
    with k.at(24, .9, pi, y):
        k.box(-.85, .85, 0, .42, -.35, .35, 'eceae4', 'b')
        c, n = 1.75, 36
        P = lambda r, i, z: (r * sin(tau * i / n), c + r * cos(tau * i / n), z)  # noqa: E731
        for i in range(n):
            k.face([P(1.42, i, .2), P(1.42, i + 1, .2), P(1.26, i + 1, .2), P(1.26, i, .2)], 'f4f3ee', (0, 0, 1))
            k.face([P(1.42, i, .2), P(1.42, i + 1, .2), P(1.42, i + 1, -.2), P(1.42, i, -.2)], 'e6e4dd', (sin(tau * (i + .5) / n), cos(tau * (i + .5) / n), 0))
            k.face([P(1.26, i, .2), P(1.26, i + 1, .2), P(1.26, i + 1, .1), P(1.26, i, .1)], 'c9c6bd', (-sin(tau * (i + .5) / n), -cos(tau * (i + .5) / n), 0))
            k.face([P(1.26, i, .1), P(1.26, i + 1, .1), (0, c, .1)], ['6b5046', '745950', '655048'][i // 4 % 3], (0, 0, 1), vary=.04)
        k.face([P(1.42, i, -.2) for i in range(n)], 'dedcd5', (0, 0, -1))
        for u in (-.44, .44):
            h = (1.26 ** 2 - u * u) ** .5
            k.box(u - .012, u + .012, c - h, c + h, .1, .108, '4a3730', 'nbt')
            k.box(-h, h, c + u - .012, c + u + .012, .1, .108, '4a3730', 'nbt')
        for i in range(20):  # ring of small beans
            a = tau * i / 20
            x, q = .86 * sin(a), c + .86 * cos(a)
            k.face([(x + .07 * sin(t) * (1 if j % 2 else .6), q + .09 * cos(t), .112) for j, t in enumerate(tau * j / 6 for j in range(6))], 'b9a89d', (0, 0, 1))
        k.beam((-.98, c + .98, 0), (-1.62, c + 1.62, 0), .4, .34, 'f1f0ea')


def furniture(k):
    # Pairs of white framed loungers on the sand.
    for i, (x, z) in enumerate(((-28, 4.2), (-5.5, 4.5), (3.2, 4.8), (19.5, 6.2), (30.5, 4.6))):
        g = lift(x) - .16
        for s in (-.62, .62):
            with k.at(x + s, z, .12 * ((i % 3) - 1), g):
                for q in (-.4, .4):
                    k.beam((q, .42, .75), (q, .34, -.35), .05, .06, 'f2f2ee')
                    k.beam((q, .34, -.35), (q, 1.08, -.95), .05, .06, 'f2f2ee')
                    k.beam((q, .42, .7), (q, -.25, .78), .05, .05, 'f2f2ee', ends=False)
                    k.beam((q, .92, -.82), (q, -.25, -.95), .05, .05, 'f2f2ee', ends=False)
                for j in range(4):
                    a = .68 - j * .26
                    k.face([(-.38, .43 - j * .02, a), (.38, .43 - j * .02, a), (.38, .42 - j * .02, a - .22), (-.38, .42 - j * .02, a - .22)], '7b4a33', (0, 1, 0), vary=.08)
                for j in range(3):
                    p, q = (.4 + j * .22, -.38 - j * .18), (.59 + j * .22, -.535 - j * .18)
                    for o in (1, -1):
                        k.face([(-.38, p[0], p[1]), (.38, p[0], p[1]), (.38, q[0], q[1]), (-.38, q[0], q[1])], tint('7b4a33', 1 if o > 0 else .8), (0, o, o))
    # Street lamps on the parking side with small plain banners.
    for x in (-28, -9, 14, 33):
        y = lift(x)
        k.lathe([(.16, y), (.14, y + .5), (.07, y + .6), (.05, y + 6.2)], 'dfe1de', 8, x, -5.2)
        k.beam((x, y + 6.1, -5.2), (x, y + 6.35, -3.9), .07, .07, 'dfe1de')
        k.box(x - .13, x + .13, y + 6.3, y + 6.38, -4.3, -3.6, 'dfe1de', '')
        k.box(x - .1, x + .1, y + 6.26, y + 6.3, -4.25, -3.65, 'fff0cf', 't', glow=True)
        k.box(x + .1, x + .75, y + 2.7, y + 3.9, -5.21, -5.19, 'd98a4e', '')
    # Two bushy black pines at the sand edge, dune grass and a life ring post.
    k.pine(-17, 1.6, 5.4, (.4, .7), 1.25, 5, lift(-17) - .16)
    k.pine(-12.6, 2.0, 4.8, (-.5, .6), 1.25, 11, lift(-12.6) - .16)
    k.box(16.1, 16.2, -.6, 1.7, 8.1, 8.2, '9a6a45', 'b')
    k.box(15.8, 16.5, 1.35, 1.75, 8.2, 8.26, 'e9d9a5', '')
    k.lathe([(.12, .55), (.17, .75), (.13, 1.2), (0, 1.25)], 'd2553a', 8, 16.15, 8.3)
    for i in range(16):
        x = -33 + i * .62
        for j in range(3):
            a, z = i * 2.1 + j * 2.1, -5.35 + .25 * (i % 2)
            k.face([(x - .12, lift(x), z), (x + .12, lift(x), z), (x + .3 * sin(a), lift(x) + .75 + .1 * (i % 3), z + .3 * cos(a))], ['7f8a4a', '96a05c', 'a9a56a'][(i + j) % 3], (0, .3, 1 if j % 2 else -1))


if __name__ == '__main__':
    kit = Kit('Anmok Beach', (.72, .56, .34), .78, 0, 9)
    promenade(kit)
    bench(kit)
    boardwalk(kit)
    cup(kit)
    disc(kit)
    furniture(kit)
    kit.save('beach-gangneung-anmok')
