"""Naksan beach at the end of the sand path through its pine grove: two tone name letters,
straw sunshades and the rental tent.

python3 scripts/blender/gen_hero_beach_yangyang_naksan.py. +Z faces the beach road, -Z the sea.
"""
from math import cos, floor, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_sokcho import guard
from gen_hero_donghae_mukho_lighthouse import Kit, noise
from gen_hero_sokcho_jungang_market import flat_text

STRAW, FOLDED, WOOD, WHITE = 'b98a4a', 'a87c44', '8a6a48', 'f1f2ee'
TEAL, ORANGE = '1fa9b4', 'f0982c'
# Game ground every 10 m, x -40..40 and z -50..30, relative to the origin.
GROUND = (
    (-3.7, -3.6, -3.6, -3.6, -3.6, -3.7, -3.6, -3.6, -3.6),
    (-3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4),
    (-3.1, -3.1, -2.8, -1.8, -3.1, -3.2, -3.1, -3.1, -3.1),
    (-2.8, -2.9, -0.4, -0.9, -1.5, -2.7, -0.3, -2.2, -2.9),
    (-2.5, 0.3, 0.3, -0.3, -0.6, -0.4, -0.3, 0.5, -0.9),
    (0.0, 1.5, 1.2, 0.5, 0.0, 0.0, 0.0, 0.5, 1.4),
    (1.5, 1.5, 1.5, 1.3, 1.0, 0.8, 0.9, 1.2, 2.0),
    (1.5, 1.5, 1.6, 1.8, 1.8, 1.7, 1.8, 2.1, 2.6),
    (1.7, 1.5, 1.7, 2.2, 2.3, 2.4, 2.4, 2.5, 2.9),
)


def terrain(grid, x0, z0, x, z):
    u, v = (x - x0) / 10, (z - z0) / 10
    i, j = max(0, min(len(grid[0]) - 2, floor(u))), max(0, min(len(grid) - 2, floor(v)))
    u, v = max(0, min(1, u - i)), max(0, min(1, v - j))
    return ((grid[j][i] * (1 - u) + grid[j][i + 1] * u) * (1 - v) + (grid[j + 1][i] * (1 - u) + grid[j + 1][i + 1] * u) * v)


def level(x, z):
    return terrain(GROUND, -40, -50, x, z)


def bar(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def ring(cx, cy, rx, ry, a0, a1, n, t=.27):
    """Quads of an elliptical arc, t its stroke width."""
    at = lambda i, d: (cx + (rx - d) * cos(a0 + (a1 - a0) * i / n), cy + (ry - d) * sin(a0 + (a1 - a0) * i / n))
    return [[at(i, 0), at(i + 1, 0), at(i + 1, t), at(i, t)] for i in range(n)]


# Letter shapes as convex quads, height 1; the number is the width.
GLYPHS = {
    'N': (.72, [bar(0, 0, .24, 1), bar(.48, 0, .72, 1), [(.12, 1), (.24, 1), (.6, 0), (.48, 0)]]),
    'A': (.76, [[(0, 0), (.25, 0), (.5, 1), (.26, 1)], [(.51, 0), (.76, 0), (.5, 1), (.26, 1)], bar(.2, .2, .56, .4)]),
    'K': (.74, [bar(0, 0, .25, 1), [(.24, .36), (.24, .64), (.46, 1), (.74, 1)], [(.3, .56), (.46, .72), (.76, 0), (.48, 0)]]),
    'S': (.66, [bar(0, .77, .66, 1), bar(0, .5, .24, .78), bar(0, .4, .66, .6), bar(.42, .2, .66, .5), bar(0, 0, .66, .23)]),
    'B': (.68, [bar(0, 0, .25, 1), bar(.24, .78, .6, 1), bar(.24, .41, .6, .6), bar(.24, 0, .62, .22), bar(.44, .58, .66, .92), bar(.44, .08, .68, .43)]),
    'E': (.58, [bar(0, 0, .25, 1), bar(.24, .77, .58, 1), bar(.24, .4, .54, .61), bar(.24, 0, .58, .23)]),
    'C': (.66, [bar(0, .08, .25, .92), bar(.08, .77, .6, 1), bar(.08, 0, .6, .23), bar(.42, .62, .66, .92), bar(.42, .08, .66, .38)]),
    'H': (.72, [bar(0, 0, .25, 1), bar(.47, 0, .72, 1), bar(.24, .38, .48, .62)]),
    'J': (.66, [bar(.36, .3, .66, 1), bar(.06, .76, .4, 1), *ring(.33, .33, .33, .33, 0, -pi, 6)]),
    'U': (.76, [bar(0, .38, .27, 1), bar(.49, .38, .76, 1), *ring(.38, .38, .38, .38, 0, -pi, 6)]),
    'D': (.8, [bar(0, 0, .28, 1), *ring(.28, .5, .52, .5, -pi / 2, pi / 2, 7)]),
    'O': (.94, ring(.47, .5, .47, .5, 0, tau, 13)),
    ' ': (.3, []),
}


def below(quad, y, keep):
    """Part of a convex shape under (keep 1) or over (keep -1) the line y."""
    out = []
    for p, q in zip(quad, quad[1:] + quad[:1]):
        a, b = (y - p[1]) * keep, (y - q[1]) * keep
        if a >= 0:
            out.append(p)
        if a * b < 0:
            t = a / (a - b)
            out.append((p[0] + (q[0] - p[0]) * t, y))
    return out


def block_letters(k, text, x, y, z, size, depth, colors, gap=.12):
    """Standing block letters centred on x, painted in one colour or an upper and a lower one."""
    total = sum(GLYPHS[c][0] + gap for c in text) - gap
    u = x - total * size / 2
    for c in text:
        w, quads = GLYPHS[c]
        for q in quads:
            for color, keep in zip(colors, (0,) if len(colors) == 1 else (-1, 1)):
                p = below(q, .5, keep) if keep else q
                if len(p) < 3:
                    continue
                n = len(p)
                pts = [(u + a * size, y + b * size, z + s * depth / 2) for s in (1, -1) for a, b in p]
                k.add(color, pts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], convex=True, vary=.015)
        u += (w + gap) * size


def straw(k, x, z, folded=False, i=0):
    """Straw sunshade on a timber pole, open or tied up."""
    y = level(x, z)
    k.tube(WOOD, [(x, y - .8, z), (x, y + 2.5, z)], .05, 5)
    if folded:
        k.lathe(FOLDED, x, z, [(y + 1.15, .13), (y + 1.35, .26), (y + 2.3, .2), (y + 2.65, .05)], 6, start=i, smooth=False, vary=.14)
        return
    k.lathe(STRAW, x, z, [(y + 1.75, 1.28), (y + 1.98, 1.36), (y + 2.45, .72), (y + 2.85, .06)], 9, start=i, smooth=False, vary=.16)
    k.lathe('6d4f2c', x, z, [(y + 2.4, .05), (y + 1.8, 1.27)], 6, caps=(False, False), smooth=False)


def path(k):
    """Trodden sand between the pines."""
    rows = [(24.5, -2.9, 2.9), (18, -2.6, 2.4), (12, -2.4, 2.4), (6, -2.2, 2.3), (0, -2.4, 2.2), (-6, -2.8, 2.4), (-11, -3.3, 2.8), (-16, -4.6, 4.2)]
    for (z0, a0, b0), (z1, a1, b1) in zip(rows, rows[1:]):
        for j in range(3):
            at = lambda z, a, b, t: (a + (b - a) * t, level(a + (b - a) * t, z) + .07 * (.2 < t < .8) - .02, z)
            k.quad(('b69a78', 'c4ab87', 'b69a78')[j], [at(z0, a0, b0, j / 3), at(z0, a0, b0, (j + 1) / 3), at(z1, a1, b1, (j + 1) / 3), at(z1, a1, b1, j / 3)], vary=.06)


def grove(k):
    """Tall pines where the canopy stands on both sides of the path."""
    spots = ((-25.4, -11), (-29.8, -1.5), (-22.5, -5), (-21, 2.5), (-14.5, -5.5), (-11, -11), (-17.5, 7), (-23.5, 8),
             (-10.5, .5), (-19, 14), (-9.5, 9.5), (-22, 20.5), (-13, 20.5), (-22.5, -23.5),
             (6.5, -7.5), (10, -11.5), (6.8, 13.2), (17.5, 8), (17.5, -4), (23, -11), (18.2, -19.5),
             (31, -4), (11, 19), (22, 14.5), (28.5, 4.5))
    for i, (x, z) in enumerate(spots):
        h = 7.2 + 2.6 * abs(noise(i * 1.7, 3))
        y, a = level(x, z), i * 2.4
        tip = (x + .7 * cos(a), y + h * .8, z + .7 * sin(a))
        k.tube('7d5a44', [(x, y - .8, z), (x + .25 * cos(a), y + h * .45, z + .25 * sin(a)), tip], .16, 5, vary=.1)
        for j in range(4):
            t, r = a + j * 2.1, 2.1 - .28 * j
            cx, cy, cz = tip[0] + cos(t) * 1.2 * (j < 3), y + h * (.7 + .085 * j), tip[2] + sin(t) * 1.2 * (j < 3)
            k.lathe(('3c5735', '45613a', '385233')[(i + j) % 3], cx, cz, [(cy - .3, r * .35), (cy, r), (cy + .5, r * .75), (cy + .85, r * .2)], 6, caps=(True, True), start=t, smooth=False, vary=.13)


def tent(k, x, z, yaw=0):
    """Peaked rental tent, white with a blue band."""
    y = level(x, z)
    k.push(x, y, z, yaw)
    r, e = 2.5, 2.3
    square = lambda s, h: [(-s, h, s), (s, h, s), (s, h, -s), (-s, h, -s)]
    k.prism(WHITE, [(-r, -r), (r, -r), (r, r), (-r, r)], -.9, e, top=False, vary=.03)
    k.quad('565b5c', [(-.9, 0, r + .02), (.9, 0, r + .02), (.8, 1.75, r + .02), (-.8, 1.75, r + .02)])
    profile = ((r + .12, e, WHITE), (1.35, 3.0, '2f7fc0'), (.62, 3.85, WHITE), (.04, 5.1, WHITE))
    for (a, h, c), (b, g, _) in zip(profile, profile[1:]):
        lo, hi = square(a, h), square(b, g)
        for i in range(4):
            k.quad(c, [lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], vary=.03)
    k.tube('d8dcda', [(0, 5, 0), (0, 5.5, 0)], .02, 4)
    k.box('f2c82e', 0, 1.78, r + .06, 4.9, .58, .06, bottom=True)
    flat_text(k, '파라솔', -.75, 1.87, r + .1, .42, '2b3f8f', .15)
    k.pop()
    # Swim rings on a post.
    k.tube(WOOD, [(x - 3.8, y - .6, z + 1.2), (x - 3.8, y + 1.6, z + 1.2)], .04, 5)
    for i in range(4):
        k.lathe(('d9493a', 'f0c44a')[i % 2], x - 3.8, z + 1.2, [(y + i * .26, .42), (y + .13 + i * .26, .5), (y + .26 + i * .26, .42)], 9)


def shore(k):
    y = min(level(x, -29) for x in (3, 9, 15))
    block_letters(k, 'NAKSAN BEACH', 9, y - .05, -29, 1.75, .55, (TEAL, ORANGE), .07)
    for i in range(7):
        k.box('8f8a7e', 3.2 + 1.95 * i, y - .7, -29, .5, .67, .7)
    for j in range(3):
        for i in range(10):
            x, z = -29 + 6.4 * i + 1.6 * (j % 2), -36.5 - 4.2 * j - .5 * (i % 2)
            straw(k, x, z, (i * 5 + j * 3) % 7 > 1, i + j)
    straw(k, -1.8, -28.5)
    straw(k, 18.6, -26.8, False, 1)
    tent(k, 25.5, -29.5, -.1)
    guard(k, -15.5, level(-15.5, -32) - .1, -33)


def build():
    k = Kit('beach-yangyang-naksan', 37)
    for part in (path, grove, shore):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
