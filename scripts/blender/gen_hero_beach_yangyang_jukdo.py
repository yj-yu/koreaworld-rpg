"""Jukdo surf beach: name letters, heart seat, surfboard bench, board racks, lesson boards on the sand.

python3 scripts/blender/gen_hero_beach_yangyang_jukdo.py. +Z is the village side, -Z the sea.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_sokcho import guard, sunshades
from gen_hero_beach_yangyang_naksan import block_letters, terrain
from gen_hero_donghae_mukho_lighthouse import Kit

DARKWOOD, PALE, WHITE = '6f5439', 'b8966a', 'f1f2ee'
BOARDS = ('f1efe6', '2f86b5', 'dfe9ec', 'f1efe6', '58b3a4', 'f4f2ea', '8fc4dc', 'e8b83c')
# Game ground every 10 m, x -40..60 and z -60..30, relative to the origin.
GROUND = (
    (0.5, -1.1, -1.4, -1.6, -1.8, -2.0, -2.0, -2.0, -2.0, -1.9, -1.8),
    (0.5, -0.9, -1.1, -1.4, -1.6, -1.6, -1.7, -1.7, -1.6, -1.5, -1.4),
    (1.0, 0.1, -0.9, -1.1, -1.3, -1.3, -1.3, -1.3, -1.1, -1.0, -0.9),
    (1.3, 1.0, -0.7, -0.9, -0.9, -1.0, -1.0, -0.9, -0.8, -0.6, -0.4),
    (1.3, 1.0, -0.4, -0.6, -0.7, -0.7, -0.6, -0.5, -0.4, -0.2, 0.1),
    (1.7, 1.2, 0.1, -0.2, -0.3, -0.4, -0.3, -0.2, 0.1, 0.3, 0.6),
    (1.9, 1.2, 0.6, 0.1, 0, 0, 0.1, 0.2, 0.5, 0.7, 1.0),
    (2.0, 1.5, 0.8, 0.4, 0.3, 0.2, 0.4, 0.6, 0.8, 1.1, 1.5),
    (2.1, 1.9, 1.5, 1.1, 1.0, 0.9, 0.9, 0.9, 0.9, 0.8, 0.7),
    (2.6, 2.1, 1.8, 1.7, 1.7, 1.7, 1.6, 1.1, 0.6, 0.0, -0.3),
)


def level(x, z):
    return terrain(GROUND, -40, -60, x, z)


def board(k, color, foot, tip, across, width=.56, thick=.07, stripe=None):
    """Surfboard from foot to tip; across is the unit vector of its width."""
    axis = [b - a for a, b in zip(foot, tip)]
    length = sum(v * v for v in axis) ** .5
    up = [v / length for v in axis]
    n = [across[1] * up[2] - across[2] * up[1], across[2] * up[0] - across[0] * up[2], across[0] * up[1] - across[1] * up[0]]
    shape = [(0, .17), (.05, .32), (.25, .47), (.5, .5), (.75, .42), (.92, .22), (1, 0), (.92, -.22), (.75, -.42), (.5, -.5), (.25, -.47), (.05, -.32), (0, -.17)]

    def at(t, u, d):
        return tuple(a + x * t + across[i] * u * width + n[i] * d for i, (a, x) in enumerate(zip(foot, axis)))
    m = len(shape)
    pts = [at(t, u, thick / 2) for t, u in shape] + [at(t, u, -thick / 2) for t, u in shape]
    k.add(color, pts, [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))], vary=.03)
    k.add('f4f2ea', pts, [(i, i + m, (i + 1) % m + m, (i + 1) % m) for i in range(m)], vary=.02)
    if stripe:
        for d in (thick / 2 + .006, -thick / 2 - .006):
            k.quad(stripe, [at(.04, -.05, d), at(.97, -.03, d), at(.97, .03, d), at(.04, .05, d)], vary=0)


def signs(k):
    """Yellow name letters, the heart seat and the surfboard bench, all facing the village."""
    y = level(0, -3) - .06
    block_letters(k, 'JUKDO', -1, y, -3, 1.75, .5, ('f3a51f',), .1)
    for x in (-3.8, -2.4, -1, .5, 1.9):
        k.box('8f8a7e', x, y - .7, -3, .45, .72, .6)
    # Red surfboard bench on a striped half round base.
    k.push(5.4, level(5.4, -2.4), -2.4, -.25)
    for i, (r, c) in enumerate(((.78, '1f8f96'), (.62, WHITE), (.46, '1f8f96'), (.3, WHITE), (.16, '1f8f96'))):
        d = .24 + .012 * i
        arc = [(r * cos(pi * j / 12), r * sin(pi * j / 12)) for j in range(13)]
        for s in (1, -1):
            k.add(c, [(u, v, s * d) for u, v in arc[::s]], [tuple(range(13))], vary=0)
        if not i:
            for (u, v), (p, q) in zip(arc, arc[1:]):
                k.quad(c, [(u, v, d), (u, v, -d), (p, q, -d), (p, q, d)], vary=0)
            k.box('8f8a7e', 0, -.6, 0, 1.5, .6, .44)
    board(k, 'd63a34', (-1.35, .84, 0), (1.35, .84, 0), (0, 0, 1), .62, .1)
    k.pop()
    # Heart shaped frame standing on a white bench.
    k.push(-12, level(-12, -2), -2, .12)
    heart = []
    for i in range(30):
        t = tau * i / 30
        heart.append((1.05 * sin(t) ** 3, 1.6 + (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 15.5))
    inner = [(u * .84, 1.6 + (v - 1.6) * .84) for u, v in heart]
    for i in range(30):
        j = (i + 1) % 30
        a, b, c, d = heart[i], heart[j], inner[j], inner[i]
        for s in (1, -1):
            q = [(*a, s * .17), (*b, s * .17), (*c, s * .17), (*d, s * .17)]
            k.quad('d8262c', q[::-1] if s > 0 else q, vary=0)
        k.quad('b81f27', [(*a, -.17), (*b, -.17), (*b, .17), (*a, .17)], vary=0)
        k.quad('b81f27', [(*d, .17), (*c, .17), (*c, -.17), (*d, -.17)], vary=0)
    k.box(WHITE, 0, .42, .1, 2.3, .12, .8, bottom=True)
    for s in (-1, 1):
        k.quad(WHITE, [(s * 1.15, .54, -.3), (s * 1.15, .54, .5), (s * 1.42, .2, .5), (s * 1.42, .2, -.3)])
        k.box(WHITE, s * 1.3, -.5, .1, .28, .74, .8)
    k.box(WHITE, 0, -.5, .1, .2, .94, .7)
    k.pop()


def upright(k):
    """White lesson boards stood on their tails in the sand."""
    for i in range(6):
        x, z = 21 + i * .95, -13 - .25 * i
        y = level(x, z)
        board(k, 'f2f3ee', (x, y - .25, z), (x + .05 * (i % 3 - 1), y + 2.55 + .1 * (i % 2), z - .12), (1, 0, 0), .58, .08, 'a9c9d6')


def rack(k, x, z, n, seed, yaw=0):
    """Boards standing in a two bar rack."""
    y = level(x, z)
    k.push(x, y, z, yaw)
    w = n * .62
    for s in (-1, 1):
        k.box(DARKWOOD, s * w / 2, -.7, 0, .12, 2.2, .12)
        k.beam(DARKWOOD, (s * w / 2, .1, -.6), (s * w / 2, 1.2, 0), .09, .09)
    for h, d in ((.35, .12), (1.35, .1)):
        k.beam(PALE, (-w / 2, h, d - .2), (w / 2, h, d - .2), .08, .1)
    for i in range(n):
        a, h = -w / 2 + .32 + i * .62, 2.35 + .32 * ((i * 5 + seed) % 4) / 2
        c = BOARDS[(i * 3 + seed) % 8]
        board(k, c, (a, -.05, .35), (a + .03 * ((i % 3) - 1), h, -.2), (1, 0, 0), .54, .06, BOARDS[(i * 3 + seed + 3) % 8] if i % 2 else None)
    k.pop()


def lesson(k):
    """Foam boards laid out in rows on the sand for a class."""
    for row in range(3):
        for i in range(7):
            x, z = -9 + i * 2.4 + row * .6, -11 - row * 4
            y = level(x, z) + .1
            a = .08 * ((i * 7 + row) % 3 - 1)
            board(k, ('eef1ee', 'cfe3ea', 'eef1ee')[row], (x, y, z), (x + 2.6 * sin(a), y + .03, z - 2.6 * cos(a)), (cos(a), 0, sin(a)), .6, .09, '6fb0c8')


def camp(k):
    """Dome tents on the upper beach."""
    for i, (x, z, a, c) in enumerate(((33, 5, .3, 'd9a441'), (39, 10, -.2, '6d8f5a'), (45, 4, .15, 'c9c3b0'), (36, 15, .1, '3f7f96'))):
        k.push(x, level(x, z), z, a)
        arc = [(1.7 * cos(pi * j / 8), 1.75 * sin(pi * j / 8) ** .8) for j in range(9)]
        for q, (za, zb, s1, s2) in enumerate(((-2.2, -1.0, .55, 1), (-1.0, 1.0, 1, 1), (1.0, 2.2, 1, .7))):
            for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
                k.quad(c, [(xa * s1, ya * s1 - .1, za), (xb * s1, yb * s1 - .1, za), (xb * s2, yb * s2 - .1, zb), (xa * s2, ya * s2 - .1, zb)], vary=.05)
        k.add('3a3c3c', [(xa * .7, ya * .7 - .1, 2.19) for xa, ya in arc], [tuple(range(9))])
        k.add(c, [(xa * .55, ya * .55 - .1, -2.2) for xa, ya in arc], [tuple(range(9))])
        k.beam('f4f2ea', (-.02, .2, 2.23), (-.02, 1.1, 2.23), .05, .03)
        k.pop()


def shore(k):
    for x, z, n, s, a in ((-20, 2, 8, 0, .12), (12, 5, 8, 3, -.15), (-30, -1, 7, 5, .3)):
        rack(k, x, z, n, s, a)
    guard(k, -14, level(-14, -26) - .1, -25)
    sunshades(k, [(-28, -20), (-22, -31), (-29, -34), (-23, -12), (22, 3), (28, 9)], level)
    # Surf warning flags.
    for i, (x, z) in enumerate(((-13, -36), (24, -7))):
        y = level(x, z)
        k.tube('e9ecea', [(x, y - .8, z), (x, y + 3.6, z)], .035, 5)
        k.quad(('e8b83c', 'd9493a')[i], [(x, y + 2.7, z), (x + 1.3, y + 2.75, z + .15), (x + 1.3, y + 3.5, z + .15), (x, y + 3.55, z)])


def build():
    k = Kit('beach-yangyang-jukdo', 41)
    for part in (signs, upright, lesson, camp, shore):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
