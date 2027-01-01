"""Gyeongpo beach: the paved square in the gap of the pine belt, planters, letter bench and boardwalk.

python3 scripts/blender/gen_hero_beach_gangneung_gyeongpo.py
node scripts/regional-landmarks/gangwon/finish.mjs beach-gangneung-gyeongpo

+Z faces the sea. The outline follows satellite pictures, the furniture along it is placed by estimate.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

GREY, WHITE, SAND, DECK, STEEL = '77787c', 'dedcd6', 'cdb79a', '7a6462', '5b626b'
FRONT = 3.6
# Terrain under the boardwalk (z 3.5) and behind it, relative to the origin.
LEFT = [(-46, -.05), (-34, -.02), (-26, -.12), (-18, -.12)]
RIGHT = [(18, .12), (26, .06), (34, -.05), (42, -.1)]


def level(x, z):
    """Paving falls gently from the street side to the sand and rises a little to the east."""
    t = min(1, max(0, (z + 3) / 6.6))
    return .46 + .16 * min(1, max(0, (x - 4) / 12)) - (.36 + .06 * min(1, max(0, (x - 4) / 12))) * t


def ground(rows, x):
    for (a, p), (b, q) in zip(rows, rows[1:]):
        if x <= b:
            return p + (q - p) * max(0, x - a) / (b - a)
    return rows[-1][1]


def slab(k, x0, x1, z0, z1):
    """Dark paving with rows of pale and sand coloured triangles."""
    w, d = 2.9, 1.46
    nx, nz = max(1, round((x1 - x0) / w)), max(1, round((z1 - z0) / d))
    w, d = (x1 - x0) / nx, (z1 - z0) / nz
    P = lambda x, z, e=0: (x, level(x, z) + e, z)  # noqa: E731
    for i in range(nx):
        for j in range(nz):
            a, c = x0 + i * w, z0 + j * d
            k.face([P(a, c), P(a, c + d), P(a + w, c + d), P(a + w, c)], GREY, (0, 1, 0), vary=.05)
            m = a + w / 2
            col = SAND if (i * 2 + j * 3 + int(x0)) % 5 < 2 else WHITE
            k.face([P(a + .06, c + .05, .012), P(a + w - .06, c + .05, .012), P(m, c + d - .05, .012)], col, (0, 1, 0), vary=.04)
    for a, b, o in (((x0, z1), (x1, z1), (0, 0, 1)), ((x0, z0), (x1, z0), (0, 0, -1)), ((x0, z0), (x0, z1), (-1, 0, 0)), ((x1, z0), (x1, z1), (1, 0, 0))):
        p, q = P(*a), P(*b)
        k.face([p, q, (q[0], -1.3, q[2]), (p[0], -1.3, p[2])], ['a8a49b', 'a8a49b', '8a867d', '8a867d'], o)


def planter(k, x0, x1, z0, z1, seed):
    """Raised bed with a block wall, turf, flowers and a timber seat on the sea side."""
    y = max(level(x, z) for x in (x0, x1) for z in (z0, z1)) + .5
    n = max(2, round((x1 - x0) / 1.2))
    for z, o in ((z0, -1), (z1, 1)):
        for r in range(2):
            for i in range(n):
                a, b = x0 + (x1 - x0) * i / n + .01, x0 + (x1 - x0) * (i + 1) / n - .01
                t = y - .34 * r
                k.face([(a, t - .33, z), (b, t - .33, z), (b, t, z), (a, t, z)], ['b8a78c', 'a8977d', 'c4b498'][(i * 2 + r) % 3], (0, 0, o), vary=.05)
    for x, o in ((x0, -1), (x1, 1)):
        k.face([(x, -.5, z0), (x, -.5, z1), (x, y, z1), (x, y, z0)], 'ae9d83', (o, 0, 0))
    k.box(x0 - .06, x1 + .06, y, y + .09, z0 - .06, z0 + .3, 'cbbda3', 'b')
    k.box(x0 - .06, x1 + .06, y, y + .1, z1 - .4, z1 + .12, DECK, '')
    for x in (x0, x1 - .3):
        k.box(x - .03, x + .33, y, y + .09, z0 + .3, z1 - .4, 'cbbda3', 'b')
    k.face([(x0 + .3, y + .02, z0 + .3), (x1 - .3, y + .02, z0 + .3), (x1 - .3, y + .02, z1 - .4), (x0 + .3, y + .02, z1 - .4)], '6f7f42', (0, 1, 0))
    for i in range(int((x1 - x0) * 3)):
        x, z, h = k.rng.uniform(x0 + .5, x1 - .5), z0 + .45 + k.rng.uniform(0, 1.3), k.rng.uniform(.16, .3)
        c = ['e3b63a', 'd9822b', 'f0dd8a', '5d7a38'][(i + seed) % 4]
        k.face([(x - .16, y + .02, z), (x + .16, y + .02, z), (x, y + h, z - .05)], '56733a', (0, .2, -1))
        k.face([(x - .15, y + h, z - .1), (x + .15, y + h, z - .1), (x + .1, y + h + .06, z + .14), (x - .12, y + h + .06, z + .12)], c, (0, 1, 0))
    return y


GLYPH = {
    'G': [(1, .82), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (.8, 0), (1, .2), (1, .48), (.55, .48)],
    'Y': [(0, 1), (.5, .5), (1, 1), None, (.5, .5), (.5, 0)], 'E': [(1, 1), (0, 1), (0, 0), (1, 0), None, (0, .5), (.8, .5)],
    'O': [(.2, 1), (0, .8), (0, .2), (.2, 0), (.8, 0), (1, .2), (1, .8), (.8, 1), (.2, 1)],
    'N': [(0, 0), (0, 1), (1, 0), (1, 1)], 'P': [(0, 0), (0, 1), (.8, 1), (1, .85), (1, .6), (.8, .45), (0, .45)],
    'B': [(0, 0), (0, 1), (.8, 1), (.9, .75), (.75, .52), (0, .52), None, (.75, .52), (1, .27), (.8, 0), (0, 0)],
    'A': [(0, 0), (.5, 1), (1, 0), None, (.22, .4), (.78, .4)], 'C': [(1, .8), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (.8, 0), (1, .2)],
    'H': [(0, 0), (0, 1), None, (1, 0), (1, 1), None, (0, .5), (1, .5)],
}


def word(k, text, x, y, size, color, pitch, weight):
    """Place name in plain strokes, seen from the square."""
    for i, ch in enumerate(text):
        o, prev = x + i * pitch, None
        for p in GLYPH[ch] + [None]:
            if p and prev:
                k.beam((o + prev[0] * size * .62, y + prev[1] * size, 0), (o + p[0] * size * .62, y + p[1] * size, 0), .12, weight, color, ends=False)
            prev = p


def letter_bench(k):
    with k.at(0, 4.7, pi, -.28):  # reads left to right from the street side
        k.box(-2.9, 2.9, .78, .9, -.24, .24, '35b3c4', '')
        for s in (-2.83, 2.83):
            k.box(s - .07, s + .07, -.4, .78, -.24, .24, '2fa6b7', 'bt')
        word(k, 'GYEONGPO', -2.15, .95, .78, 'f4f4f0', .56, .11)
        word(k, 'BEACH', -1.12, .06, .62, 'f4f4f0', .47, .1)


def boardwalk(k):
    """Boards along the edge of the pines on both sides of the square."""
    for rows, x0, x1 in ((LEFT, -36, -19.2), (RIGHT, 18.3, 32)):
        n = round((x1 - x0) / .62)
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + .95) / n
            y = ground(rows, (a + b) / 2) + .22
            k.face([(a, y, 1.0), (b, y, 1.0), (b, y, 3.9), (a, y, 3.9)], tint(DECK, [1, .9, 1.1, .96][i * 5 % 4]), (0, 1, 0), vary=.05)
        m = 6
        for i in range(m):
            a, b = x0 + (x1 - x0) * i / m, x0 + (x1 - x0) * (i + 1) / m
            p, q = ground(rows, a) + .21, ground(rows, b) + .21
            for z, o in ((1.0, -1), (3.9, 1)):
                k.face([(a, p - 1, z), (b, q - 1, z), (b, q, z), (a, p, z)], '54423f', (0, 0, o))
            k.face([(a, p - .015, 1.0), (b, q - .015, 1.0), (b, q - .015, 3.9), (a, p - .015, 3.9)], '3f3331', (0, 1, 0))
        for x, o in ((x0, -1), (x1, 1)):
            y = ground(rows, x) + .21
            k.face([(x, y - 1, 1), (x, y - 1, 3.9), (x, y, 3.9), (x, y, 1)], '54423f', (o, 0, 0))
    y = ground(LEFT, -31) + .24
    for i in range(12):
        k.box(-33.6 + i * .45, -33.18 + i * .45, y - .9 if i in (0, 11) else y - .08, y, -2.6, .95, DECK, 'b', vary=.07)
    k.box(-33.6, -28.2, y - .9, y - .03, -2.6, .95, '54423f', 'bt')
    swing(k, -30.9, -.9, y)


def swing(k, x, z, y):
    """Steel frame with two white egg shaped seats."""
    with k.at(x, z, 0, y):
        for s in (-1.75, 1.75):
            for d in (-1, 1):
                k.beam((s, 0, d * .95), (s, 2.55, d * .3), .13, .13, STEEL)
            k.beam((s, 2.55, -.36), (s, 2.55, .36), .13, .13, STEEL)
        k.beam((-1.75, 2.55, 0), (1.75, 2.55, 0), .14, .14, STEEL)
        for u in (-.72, .72):
            n, rows = 10, [(0, .28), (.3, .34), (.47, .62), (.5, .95), (.4, 1.3), (.16, 1.52), (0, 1.55)]
            for i in range(n):
                a, b = tau * i / n, tau * (i + 1) / n
                if cos((a + b) / 2) > .55:
                    continue
                for (r, p), (q, t) in zip(rows, rows[1:]):
                    f = lambda e, c, h: (u + e * sin(c), h, e * .8 * cos(c))  # noqa: E731
                    pts = [f(r, a, p), f(r, b, p), f(q, b, t), f(q, a, t)]
                    pts = pts[1:] if r == 0 else pts[:3] if q == 0 else pts
                    m = (sin((a + b) / 2), 0, cos((a + b) / 2))
                    k.face(pts, 'f1f1ee', m if 0 < r or q else (0, -1, 0))
                    k.face(pts, 'cfcfcb', tuple(-v for v in m))
            k.beam((u, 1.5, 0), (u, 2.5, 0), .03, .03, '3b3f45', ends=False)


def postbox(k, x, z):
    """Tall red letter box facing the street, without lettering or emblem."""
    with k.at(x, z, pi, level(x, z)):
        n, w, d = 8, .62, .42
        arc = [(-w + 0, 2.0)] + [(-w * cos(pi * i / n), 2.0 + .34 * sin(pi * i / n)) for i in range(1, n)] + [(w, 2.0)]
        k.box(-w, w, .06, 2.0, -d, d, 'd4251f', 'bt', foot='b51d19')
        k.box(-w - .05, w + .05, 0, .08, -d - .05, d + .05, '8f1512', 'b')
        for (a, p), (b, q) in zip(arc, arc[1:]):
            k.face([(a, p, -d), (b, q, -d), (b, q, d), (a, p, d)], 'dc2c25', (a + b, 1, 0))
        k.face([(a, p, d) for a, p in arc], 'd4251f', (0, 0, 1))
        k.face([(a, p, -d) for a, p in arc], 'c0211c', (0, 0, -1))
        k.box(-.3, .3, 1.32, 1.46, d, d + .12, '7e1210', 'n')
        k.box(-.36, .36, .78, 1.2, d, d + .03, '2b3136', 'n')
        for u in (-.26, .26):
            k.face([(u + .13 * sin(tau * i / 10), 1.76 + .13 * cos(tau * i / 10), d + .02) for i in range(10)], '22262a', (0, 0, 1))


def furniture(k):
    # Tall mast at the edge of the pines, two lower lamps and slatted benches under the trees.
    y = level(-17.5, 0)
    k.lathe([(.42, y - .3), (.42, y + .35), (.3, y + .5), (.27, y + 5.4), (.36, y + 5.5), (.36, y + 5.8), (.2, y + 6), (.12, y + 13)], '666c73', 10, -18.4, .3)
    for i in range(3):
        a = tau * i / 3 + .5
        x, z = -18.4 + .75 * sin(a), .3 + .75 * cos(a)
        k.beam((-18.4, y + 12.8, .3), (x, y + 12.9, z), .07, .07, '666c73')
        k.box(x - .22, x + .22, y + 12.72, y + 12.8, z - .22, z + .22, 'fff0cc', '', glow=True)
        k.box(x - .26, x + .26, y + 12.8, y + 12.98, z - .26, z + .26, '555b61', 'b')
    for x, z in ((7.2, -9.6), (17.2, 1.8)):
        y = level(x, z)
        k.lathe([(.12, y), (.1, y + .5), (.06, y + .6), (.05, y + 4.6)], '555b61', 6, x, z)
        k.lathe([(.05, y + 4.6), (.24, y + 4.66), (.24, y + 4.86), (0, y + 4.95)], 'fff0cc', 8, x, z, glow=True)
    for x, z, a in ((-24.5, -4.6, .2), (24, -3.6, -.3), (-9.3, -6.2, pi / 2)):
        g = level(x, z) if x > -10 and x < 0 else .1
        with k.at(x, z, a, g):
            for s in (-.7, .7):
                k.box(s - .04, s + .04, -.2, .42, -.24, .24, '3b3a3c', 'b')
                k.beam((s, .42, -.22), (s, .92, -.36), .06, .06, '3b3a3c')
            for j in range(3):
                k.box(-.85, .85, .42, .47, -.24 + j * .16, -.11 + j * .16, '6b463a', '')
                k.beam((-.85, .56 + j * .14, -.27 - j * .035), (.85, .56 + j * .14, -.27 - j * .035), .035, .11, '6b463a')


def pines(k, left, right):
    for i, (x, z, h, y) in enumerate(((-15.8, -5.4, 7.6, left), (-12.0, -7.0, 8.4, left), (8.6, -5.6, 7.8, right), (13.4, -6.6, 8.6, right), (15.9, -4.2, 6.8, right),
                                      (-23.2, -1.8, 7.4, -.1), (-28.4, -5.4, 8.2, 0), (-35.2, -2.4, 7.8, 0), (22.8, -2.2, 7.4, .25), (29.5, -1.6, 7.0, 0))):
        k.pine(x, z, h, (.5 * (-1) ** i, .6), .95, 40 + i, y)


if __name__ == '__main__':
    kit = Kit('Gyeongpo Beach', (.95, .8, .5), .8, 0, 71)
    slab(kit, -9.6, 6, -11, -1)
    slab(kit, -19, 18, -1, FRONT)
    left = planter(kit, -18, -10.2, -8.6, -1.6, 0)
    right = planter(kit, 6.8, 17.4, -8.2, -1.8, 2)
    letter_bench(kit)
    boardwalk(kit)
    postbox(kit, -8.4, -10.1)
    furniture(kit)
    pines(kit, left, right)
    kit.save('beach-gangneung-gyeongpo')
