"""Stele terrace of the Beopcheonsa temple site, Wonju: the Jigwang national
preceptor stele with its king marked tortoise, picture panel, dragon sides and
crown shaped capstone, inside stone walled hillside terraces.

python3 scripts/blender/gen_hero_ruin_wonju_beopcheonsaji.py
Game frame: metres, +Y up, terrace walls face +Z (south), the tortoise looks west
down the valley. Origin at the stele, y = 0 on the lower terrace. The plan follows
satellite pictures and the look follows photographs.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import GRANITE, Ruin, noise, steel_fence, tone  # noqa: E402

m = Ruin('ruin-wonju-beopcheonsaji', 41)
UP, NORTH = 2.6, 3.8
WEST, EAST, EDGE, FOOT = -14, 7, 7.3, 16
YAW = -pi / 2
m.gain = .72
SLATE = '4d5050'


def terraces():
    m.at()
    n1 = lambda x, z: .06 * noise(x * .6, z * .6)
    m.lawn([WEST, -10.5, -7, -3.5, 0, 3.5, EAST], [-4.6, -2, 1, 4, EDGE], lambda x, z: UP + n1(x, z), bare=lambda x, z: .7 if x > -6 and z < 3 else .35)
    m.lawn([WEST - 3, -12, -7, -2, 3, 8, 11], [EDGE, 10, 13, FOOT], lambda x, z: n1(x, z), bare=lambda x, z: .5 if abs(x + 3) < 1.6 else .05)
    m.lawn([WEST, -9, -4, 1, 6, 11], [-10, -8, -6], lambda x, z: NORTH + n1(x, z), bare=lambda x, z: .4)
    # Weathered dressed walls that face the valley.
    for a, b in ((WEST, -4.3), (-1.5, EAST + 4)):
        dressed((a, EDGE), (b, EDGE), -.3, UP + .05, .52)
    for a, b in ((WEST - 3, -8.1), (-5.5, 11)):
        dressed((a, FOOT), (b, FOOT), -2.6, .05, .52)
        m.rubble((a, FOOT - .15), (b, FOOT - .15), -5, -2.6, 1.1, top=False)
    m.rubble((WEST, -10), (WEST, EDGE), -5, UP + .05, 1.15)
    m.rubble((WEST, -10), (WEST, -5.9), UP, NORTH + .05, .6)
    m.rubble((WEST - 3, EDGE - 1), (WEST - 3, FOOT), -5, .05, 1.15)
    # Stepped courses along the north side of the yard.
    dressed((WEST, -4.6), (EAST, -4.6), UP - .1, UP + .42, .5)
    m.face([(WEST, UP + .4, -4.7), (EAST, UP + .4, -4.7), (EAST, UP + .4, -5.3), (WEST, UP + .4, -5.3)], '8d8672')
    dressed((WEST, -5.3), (EAST, -5.3), UP + .4, UP + .8, .4)
    m.face([(WEST, UP + .78, -5.4), (EAST, UP + .78, -5.4), (EAST, UP + .78, -6), (WEST, UP + .78, -6)], '8d8672')
    dressed((WEST, -6), (EAST, -6), UP + .78, NORTH + .06, .44)
    # Low wall behind the stele and the bank above it.
    dressed((EAST, -5.4), (EAST, EDGE), UP - .1, UP + .95, .5)
    dressed((EAST, EDGE), (EAST + 4, EDGE), UP, UP + .95, .5)
    m.lawn([EAST + .4, 9, 11], [-6, -2, 3, EDGE], lambda x, z: UP + .9 + n1(x, z))
    # Dressed base of a vanished building at the west end of the north strip.
    box = [(-13, -6.6), (-7, -6.6), (-7, -9.4), (-13, -9.4)]
    for a, b in zip(box, box[1:] + box[:1]):
        dressed(a, b, NORTH - .1, NORTH + .8, .8)
    m.face([(-13, NORTH + .74, -6.6), (-7, NORTH + .74, -6.6), (-7, NORTH + .74, -9.4), (-13, NORTH + .74, -9.4)], '9a917c')
    for x0, x1, top, n, z, drop in ((-4.3, -1.5, UP, 9, EDGE, UP), (-8.1, -5.5, 0, 14, FOOT, 4.2)):
        for i in range(n):
            y = top - drop * i / n
            m.block(x0, x1, y - .75, y, z - .15 + .33 * i, z - .15 + .33 * (i + 1), m.pick(GRANITE, .1), 'sewt')


def dressed(a, b, y0, y1, h):
    """Regular courses of long blocks, outer side to the right of a -> b."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, nz = -uz, ux
    p = lambda u, y, o: (a[0] + ux * u + nx * o, y, a[1] + uz * u + nz * o)
    n = max(1, round((y1 - y0) / h))
    for r in range(n):
        lo, hi = y0 + (y1 - y0) * r / n, y0 + (y1 - y0) * (r + 1) / n
        u = -m.rng.uniform(0, .8)
        while u < L:
            w = m.rng.uniform(.9, 2.0)
            s, e = max(0, u) + .012, min(L, u + w) - .012
            u += w
            if e - s < .08:
                continue
            o = m.rng.uniform(0, .05)
            c = m.pick(GRANITE + ['8f897b'], .13)
            m.face([p(s, lo + .01, o), p(e, lo + .01, o), p(e, hi - .012, o), p(s, hi - .012, o)], [tone(c, .72)] * 2 + [c] * 2)
            if r == n - 1:
                m.face([p(s, hi - .012, o), p(e, hi - .012, o), p(e, hi, -.45), p(s, hi, -.45)], tone(c, 1.1))
    m.face([p(0, y0, -.02), p(L, y0, -.02), p(L, y1 - .05, -.02), p(0, y1 - .05, -.02)], '45423a')


def yard():
    """Teal railing round the stele, planted bed in front of it, slab paving and loose stones."""
    m.at(0, UP, 0)
    steel_fence(m, -3.6, 2.9, -2.6, 2.6)
    # Bed with a granite kerb, shrubs and a slanted board without lettering.
    m.at(-7.4, UP, .4)
    for x0, x1, z0, z1 in ((-2.5, 2.5, 1.75, 2.05), (-2.5, 2.5, -2.05, -1.75), (-2.5, -2.2, -1.75, 1.75), (2.2, 2.5, -1.75, 1.75)):
        m.block(x0, x1, -.1, .2, z0, z1, 'aaa595', 'snewt')
    for i in range(9):
        x, z = -1.5 + 1.5 * (i % 3), -1.1 + 1.1 * (i // 3)
        m.blob(x + m.rng.uniform(-.2, .2), .1, z, m.rng.uniform(.5, .85), m.rng.uniform(.22, .5), m.rng.uniform(.4, .6), m.rng.choice(['55703a', '61793f', '4b6535']), 7, 4)
    m.face([(1.7, .25, 1.5), (1.7, .25, .3), (2.1, .8, .3), (2.1, .8, 1.5)], '56524a')
    # Worn slabs between the bed and the stepped wall.
    m.at(0, UP, 0)
    for i in range(11):
        for j in range(2):
            x, z = -12.4 + 1.05 * i, -3.9 + .95 * j
            m.block(x, x + m.rng.uniform(.75, 1), -.05, .09, z, z + m.rng.uniform(.65, .88), m.pick(GRANITE, .14), 't')
    for x, z in ((-12, -7), (-8.5, 5.6), (-11.5, 4.8), (4.2, -3.4)):
        m.footing(x, z, .5, .02 + (NORTH - UP if z < -6 else 0))
    for x, z in ((1.5, -7.2), (3.2, -7.9), (-2.5, -7.4)):
        m.block(x, x + 1.1, NORTH - UP - .05, NORTH - UP + .3, z, z + .55, m.pick(GRANITE, .12), chip=.05)


def picture(w, y0, y1):
    """Head of the slab: a crowded sky over the sacred mountain, in fine low relief."""
    c = '7f8184'
    p = lambda pts: m.face([(x, y, .007) for x, y in pts], tone(c, m.rng.uniform(.88, 1.1)))
    h = y1 - y0
    # Frame of tendrils round the panel.
    for i in range(15):
        x = -w / 2 + w * (i + .5) / 15
        for y in (y0 - .02, y1 + .02):
            m.blob(x, y, .004, .034, .026, .012, c, 5, 3, 0, True)
    # Rays from the sun and moon discs, then the tree on its mountain.
    for s in (-1, 1):
        cx, cy = s * w * .33, y0 + h * .56
        loop = [(cx + .085 * cos(i * tau / 9), cy + .085 * sin(i * tau / 9)) for i in range(9)]
        p(loop)
        m.face([(cx + .055 * cos(i * tau / 5), cy + .055 * sin(i * tau / 5), .011) for i in range(5)], '55575b')
        for i in range(3):
            x, y = s * w * (.42 - .13 * i), y0 + h * (.2 + .05 * (i % 2))
            p([(x - .07, y), (x + .05, y - .015), (x + .08, y + .03), (x, y + .05)])
    p([(-.17, y0 + .02), (.17, y0 + .02), (.09, y0 + h * .3), (0, y0 + h * .42), (-.09, y0 + h * .3)])
    p([(-.018, y0 + h * .4), (.018, y0 + h * .4), (.014, y0 + h * .66), (-.014, y0 + h * .66)])
    for x, y, r in ((0, .84, .075), (-.09, .74, .06), (.09, .74, .06), (-.06, .9, .05), (.06, .9, .05)):
        p([(x + r * cos(i * tau / 7), y0 + h * y + r * .75 * sin(i * tau / 7)) for i in range(7)])
    for s in (-1, 1):
        # Flying figures with trailing scarves.
        x, y = s * .24, y0 + h * .82
        p([(x, y - .02), (x + s * .05, y - .035), (x + s * .17, y + .02), (x + s * .21, y + .06), (x + s * .08, y + .02)][::s])


def stele():
    m.at(0, UP, 0, YAW)
    g = 'aaa290'
    m.block(-1.55, 1.55, -.1, .22, -1.95, 2.05, tone(g, .92), chip=.02)
    m.block(-1.42, 1.42, .22, .34, -1.8, 1.9, g)
    # Cloud scrolls cut in the slab under the feet.
    for s in (-1, 1):
        for i in range(5):
            m.blob(s * 1.42, .24, -1.35 + .68 * i, .22, .08, .05, 'b7af9e', 5, 3, s * pi / 2, True)
    m.at(.05, UP + .34, 0, YAW)
    m.turtle(2.35, 2.95, .92, 'king', g, reach=.62, up=.95)
    # Beard braces that prop the raised jaw against the chest.
    for s in (-1, 1):
        m.tube([(s * .13, 1.36, 2.12), (s * .17, .98, 2.1), (s * .2, .55, 1.86)], [.045, .055, .07], g, 5)
    # Lotus saddle.
    m.block(-.95, .95, .72, .98, -.42, .42, 'b0a897')
    for z in (-1, 1):
        for i in range(7):
            m.blob(-.78 + .26 * i, .9, z * .42, .12, .1, .06, 'b9b1a0', 5, 3, 0 if z > 0 else pi, True)
    y0, y1, w, t = .98, 3.68, 1.42, .16
    m.block(-w / 2, w / 2, y0, y1, -t, t, SLATE, low=.9)
    head = y1 - .56
    for s in (0, 2):
        def side(_):
            m.inscription(1.16, y0 + .14, head - .1, .004, '64676b', 17, 4)
            for x in (-w / 2 + .05, w / 2 - .05):
                for i in range(10):
                    m.blob(x, y0 + .16 + .235 * i, .002, .026, .07, .012, '777a7d', 5, 3, 0, True)
            if s == 0:
                picture(w - .2, head, y1 - .07)
        m.bay(s, t, side)
    # A pair of dragons climbs each narrow side through clouds.
    for s in (1, 3):
        def edge(_):
            for v, d in ((y0 + .1, 1), (y0 + 1.42, -1)):
                p = [(d * .075 * sin(i * 1.25), v + .105 * i, .02 + .018 * cos(i * 2.5)) for i in range(11)]
                m.tube(p, [.012] + [.034] * 8 + [.036, .03], '7d8083', 4)
                m.blob(p[-1][0] + d * .03, p[-1][1] + .05, .05, .07, .06, .05, '8a8d90', 6, 3)
            for i in range(12):
                m.blob((-1) ** i * .1, y0 + .14 + .215 * i, 0, .05, .05, .035, '6d7074', 5, 3, 0, True)
        m.bay(s, w / 2, edge)
    crown(y1)


def crown(y):
    """Capstone in the shape of a crown: deep canopy, upturned flower corners, lotus and jewel."""
    c = 'a49c8b'
    m.tier(1.52, y, y + .07, tone(c, .7), .1, d=.5)
    n = 8
    W, D = 2.0, 1.02
    for side in range(4):
        w, d = (W, D) if side % 2 == 0 else (D, W)
        a = side * pi / 2
        ca, sa = cos(a), sin(a)

        def p(t, r, v, lift):
            u = (2 * t - 1)
            e = abs(u) ** 3
            x, z, q = u * w / 2 * r, d / 2 * r * (1 + .06 * e), y + v + lift * e
            return (x * ca + z * sa, q, z * ca - x * sa)
        prof = [(.76, .06, .0), (1.0, .14, .2), (1.03, .24, .3), (.92, .3, .26), (.7, .38, .06), (.4, .52, 0), (.2, .58, 0)]
        for (r0, v0, l0), (r1, v1, l1), k0, k1 in zip(prof, prof[1:], (.45, .66, .95, .9, .92, 1), (.62, 1, 1.05, .96, 1.02, 1.05)):
            for i in range(n):
                t0, t1 = i / n, (i + 1) / n
                q = 1 + m.rng.uniform(-.04, .04)
                m.face([p(t0, r0, v0, l0), p(t1, r0, v0, l0), p(t1, r1, v1, l1), p(t0, r1, v1, l1)], [tone(c, k0 * q)] * 2 + [tone(c, k1 * q)] * 2)
        # Beads and petals along the eave.
        m.bay(side, 0, lambda _: [m.blob(-w / 2 * .62 + w * .62 * i / (6 if w == W else 3), y + .2, d / 2 * 1.02, .06, .05, .03, 'b6ae9d', 5, 3, 0, True) for i in range(7 if w == W else 4)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            a = (pi / 4 if sx * sz > 0 else -pi / 4) + (0 if sz > 0 else pi)
            for u, h, r in ((0, .62, .1), (-.09, .53, .075), (.09, .53, .075)):
                m.blob(sx * .98 + u * cos(a), y + h - .02, sz * .5 - u * sin(a), r, r * 1.35, .06, 'b8b09f', 6, 4, a)
    m.lathe(0, 0, [(.3, y + .56, tone(c, .7)), (.36, y + .64), (.22, y + .7), (.16, y + .73, tone(c, .7)), (.24, y + .8), (.1, y + .86)], 'b2aa99', 10, False)
    for k in range(8):
        a = k * tau / 8
        m.blob(.27 * sin(a), y + .67, .27 * cos(a), .09, .07, .05, 'bdb5a4', 5, 3, a, True)
    m.blob(0, y + .95, 0, .12, .13, .12, 'b9b1a0', 8, 5)
    m.blob(0, y + 1.09, 0, .035, .06, .035, 'b9b1a0', 5, 3)


if __name__ == '__main__':
    terraces()
    yard()
    stele()
    m.save()
