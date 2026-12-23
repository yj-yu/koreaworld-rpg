"""Sokcho beach entrance: the paved plaza with its ring pattern, the walk to the compass disc,
and the beach fittings. python3 scripts/blender/gen_hero_beach_sokcho.py

x is east, z south. The origin is the centre of the paved rings; y = 0 is 5.75 m above the sea.
lamp, bench, sunshades, guard and photo_frame are shared by the Yangyang beach generators.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_samcheok_maengbang import ground, guard_tower, parasol
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit
from gen_hero_sokcho_jungang_market import flat_text

WHITE, STONE, SEA, CORAL = 'f1f2ee', 'c2beb3', '2f86b5', 'e2694f'
SETS = (('2f86b5', 'f4f2ea'), ('e2694f', 'f4f2ea'), ('eec04a', 'f4f2ea'))


def lamp(k, x, y, z, h=4.6, color='4a5358'):
    k.lathe(color, x, z, [(y - .6, .16), (y + .5, .13), (y + .55, .07), (y + h, .05)], 6, caps=(False, False))
    k.beam(color, (x, y + h, z), (x, y + h + .1, z - 1.1), .08, .1)
    k.box('ffe6b8', x, y + h - .02, z - .85, .2, .07, .5, glow=True, bottom=True)
    k.box(color, x, y + h + .05, z - .85, .28, .09, .6)


def bench(k, x, y, z, yaw=0, wood='9a7650'):
    k.push(x, y, z, yaw)
    for s in (-.75, .75):
        k.box('8d8f8c', s, 0, 0, .16, .4, .5)
    for i in range(3):
        k.box(wood, 0, .4, -.18 + i * .18, 2.1, .07, .15, vary=.1)
    k.pop()


def sunshades(k, spots, level, sets=SETS):
    """Sunshades with towels on the sand; level(x, z) is the sand height."""
    for i, (x, z) in enumerate(spots):
        k.push(x, level(x, z) + .15, z, i * 1.3)
        c = sets[i % len(sets)]
        parasol(k, 0, 0, c, .1 if i % 2 else -.14)
        for s in (-1, 1):
            k.quad(c[0] if s > 0 else 'efe9da', [(s * .75 - .38, -.02, -.9), (s * .75 - .38, -.02, .95), (s * .75 + .38, -.02, .95), (s * .75 + .38, -.02, -.9)], vary=.05)
        k.pop()


def guard(k, x, y, z, yaw=pi):
    """The timber lifeguard tower, moved so that its foot stands at x, y, z."""
    k.push(x, y, z, yaw)
    k.push(18, -ground(-18, 17), -17)
    guard_tower(k)
    k.pop()
    k.pop()


def photo_frame(k, x, y, z, text, yaw=0, w=5.4, h=3.9, color=WHITE, ink=SEA):
    """Big picture frame that holds the horizon."""
    k.push(x, y, z, yaw)
    t = .46
    k.box('a9a69c', 0, -.5, 0, w + 1.6, .72, 1.5)
    for s in (-1, 1):
        k.box(color, s * (w - t) / 2, .22, 0, t, h, .42)
        k.quad('d3d8d6', [(s * (w / 2 - t - .06), .9, .215), (s * (w / 2 - t), .9, .215), (s * (w / 2 - t), h - .3, .215), (s * (w / 2 - t - .06), h - .3, .215)])
    k.box(color, 0, .22, 0, w - 2 * t, .8, .42)
    k.box(color, 0, .22 + h - t, 0, w - 2 * t, t, .42, bottom=True)
    flat_text(k, text, 0, .36, .22, .54, ink, .14)
    k.pop()


Y = .2  # plaza surface
EDGE = [(-60, -8.5), (-.7, -13.5), (9.2, -10.9), (14, -3.3), (14, 5.5), (4.8, 9.8), (-34.5, 11.6), (-39.3, 17.5), (-46.5, 12.4)]
DISC = (46.7, .6)


# Game terrain east of the plaza in metres above the sea: rows z = -30 to 24, columns x = 12 to 66, 6 m apart.
SAND = ((3.7, 3.1, 2.6, 1.9, 1.5, 1.3, 1.6, 3.3, 3.2, 3.0), (3.9, 3.3, 2.8, 2.4, 2.0, 1.8, 1.9, 3.3, 3.3, 3.1),
        (4.1, 3.5, 3.0, 2.9, 2.6, 2.3, 2.3, 3.1, 3.1, 3.1), (4.4, 3.9, 3.5, 3.4, 3.2, 2.9, 2.5, 2.4, 2.7, 2.9),
        (4.7, 4.5, 4.2, 3.9, 3.6, 3.3, 2.9, 2.8, 2.9, 3.0), (5.0, 4.9, 4.7, 4.4, 4.0, 3.6, 3.3, 3.1, 3.0, 3.0),
        (5.3, 5.1, 4.9, 4.7, 4.4, 4.0, 3.7, 3.4, 3.2, 3.1), (5.5, 5.2, 5.0, 4.9, 4.8, 4.5, 4.1, 3.7, 3.4, 3.2),
        (5.7, 5.5, 5.3, 5.3, 5.1, 4.8, 4.5, 4.1, 3.7, 3.4), (5.8, 5.8, 5.7, 5.7, 5.5, 5.3, 4.9, 4.5, 4.1, 3.7))


def level(x, z):
    """Beach surface relative to y = 0."""
    u, v = min(8.999, max(0, (x - 12) / 6)), min(8.999, max(0, (z + 30) / 6))
    i, j = int(u), int(v)
    u, v = u - i, v - j
    return (SAND[j][i] * (1 - u) + SAND[j][i + 1] * u) * (1 - v) + (SAND[j + 1][i] * (1 - u) + SAND[j + 1][i + 1] * u) * v - 5.75


def inside(x, z):
    hit = False
    for (a, b), (c, d) in zip(EDGE, EDGE[1:] + EDGE[:1]):
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a:
            hit = not hit
    return hit


def disc(k, x, z, y, rings, n=32, a0=0, arc=tau):
    """Flat coloured rings (inner, outer, colours) laid in the paving."""
    for i, (r0, r1, cols) in enumerate(rings):
        for j in range(n):
            a, b = a0 + arc * j / n, a0 + arc * (j + 1) / n
            k.quad(cols[j % len(cols)], [(x + r * cos(t), y, z + r * sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))][::-1], vary=.04)


def plaza(k):
    k.prism('b7b1a3', EDGE[::-1], -4, Y)
    # Long paving bands with darker joints, laid along the plaza, and light cross strips.
    for i in range(12):
        x = -56 + i * 4.05
        z0, z1 = -8.7 - (x + 60) * .084 + .5, 11.2 if x > -36 else 12.0
        for j in range(5):
            a, b = z0 + (z1 - z0) * j / 5 + .14, z0 + (z1 - z0) * (j + 1) / 5 - .14
            if all(inside(u, v) for u in (x, x + 3.8) for v in (a, b)) and x < -9:
                k.quad(('c6bfaf', 'bab3a4', 'cdc7b8')[(i + 2 * j) % 3], [(x, Y + .02, a), (x, Y + .02, b), (x + 3.8, Y + .02, b), (x + 3.8, Y + .02, a)], vary=.05)
    # The great ring pattern at the beach end and the half ring at the road end.
    grey, pale = ('8d8f8d', '8d8f8d'), ('bdb9ae', 'b2aea3')
    disc(k, 0, 0, Y + .045, [(0, 1.1, ('d9d4c6',)), (1.1, 2.0, grey), (2.0, 3.6, pale), (3.6, 4.1, grey), (4.1, 5.8, pale), (5.8, 6.3, grey), (6.3, 8.0, pale), (8.0, 8.5, grey)], 28)
    disc(k, -45.4, 1.5, Y + .045, [(2.4, 2.9, grey), (2.9, 4.6, pale), (4.6, 5.1, grey)], 14, pi / 2, pi)
    for i in range(12):  # chequered dark and pale stones between the rings and the sand
        for j in range(3):
            a, b = -1.25 + i * .215, -1.25 + (i + 1) * .215
            r0, r1 = 8.7 + j * 1.75, 8.7 + (j + 1) * 1.75
            q = [(r * cos(t), Y + .045, r * sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))][::-1]
            if all(inside(u, v) for u, _, v in q):
                k.quad('5f7072' if (i + j) % 2 else 'd8d4c8', q, vary=.06)
    for a, b in zip(EDGE, EDGE[1:] + EDGE[:1]):
        k.beam('d5d0c3', (a[0], Y - .02, a[1]), (b[0], Y - .02, b[1]), .35, .16)
    # Three broad steps down to the sand on both sides of the walk.
    for i in range(4):
        for z0, z1 in ((-9.6, -3.4), (2.4, 5.4)):
            k.box('c2bcae', 14.3 + i * .42, -3.2, (z0 + z1) / 2, .42, 3.2 + Y - .22 * (i + 1), z1 - z0, vary=.05)


def walk(k):
    """Pale paved walk out to the round compass, falling gently with the beach."""
    n = 11
    x0, x1 = 13.8, DISC[0] - 5
    f = lambda x: Y - .02 - (Y - .02 - TOP) * max(0, min(1, (x - x0) / (x1 - x0)))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        c = ('d9d2c1', 'cbc4b3')[i % 2]
        k.quad(c, [(a, f(a), -3.1), (a, f(a), 2.0), (b, f(b), 2.0), (b, f(b), -3.1)], vary=.04)
        for z in (-3.1, 2.0):
            k.quad('a49d8d', [(a, f(a) - 2.6, z), (b, f(b) - 2.6, z), (b, f(b), z), (a, f(a), z)][::1 if z > 0 else -1])
            k.beam('b3ab9a', (a, f(a) + .02, z), (b, f(b) + .02, z), .28, .12, ends=False)


TOP = -1.85


def compass(k):
    """Round disc with the eight-point rose; true north is -z."""
    x, z = DISC
    k.lathe('cfc8b8', x, z, [(-5, 5.4), (TOP, 5.4)], 28, smooth=False)
    disc(k, x, z, TOP + .02, [(0, 3.3, ('f0dfb8',)), (3.3, 3.6, ('b98a45',)), (3.6, 4.6, ('ece6d8', 'dfd8c8')), (4.6, 5.0, ('9d9484',))], 28)
    for i in range(8):
        a = -pi / 2 + tau * i / 8
        r = 3.2 if i % 2 == 0 else 2.1
        for s, c in ((1, 'c77a2c'), (-1, 'f0a84a')):
            b = a + s * pi / 8
            k.add(c, [(x, TOP + .06, z), (x + .9 * cos(b), TOP + .05, z + .9 * sin(b)), (x + r * cos(a), TOP + .05, z + r * sin(a))], [(0, 1, 2)], vary=.03)
    for i in range(14):  # low kerb blocks round the disc, open to the walk
        a = pi + tau * (i + .5) / 14
        if abs((a % tau) - pi) > .5:
            k.box('b9b2a3', x + 5.1 * cos(a), TOP, z + 5.1 * sin(a), .5, .4, 1.1, yaw=-a)


def tent(k, x, y, z, yaw=0):
    """Green topped event tent."""
    k.push(x, y, z, yaw)
    for u in (-2.2, 2.2):
        for v in (-2.2, 2.2):
            k.box('dfe4e2', u, -1, v, .1, 3.3, .1)
    rim = [(-2.4, 2.3, -2.4), (2.4, 2.3, -2.4), (2.4, 2.3, 2.4), (-2.4, 2.3, 2.4)]
    for i in range(4):
        a, b = rim[i], rim[(i + 1) % 4]
        k.add('43b556', [a, b, (b[0] * .3, 3.1, b[2] * .3), (a[0] * .3, 3.1, a[2] * .3)], [(0, 1, 2, 3)], vary=.05)
        k.add('4fc263', [(a[0] * .3, 3.1, a[2] * .3), (b[0] * .3, 3.1, b[2] * .3), (0, 3.9, 0)], [(0, 1, 2)], vary=.05)
        k.quad('f4f6f2', [(a[0], 2.0, a[2]), (b[0], 2.0, b[2]), b, a])
    k.pop()


def fittings(k):
    for i, x in enumerate((-52, -40, -28, -16)):
        lamp(k, x, Y, -8.6 - (x + 60) * .084 + 1, 5)
        lamp(k, x + 4, Y, 10.4, 5)
    for x, z in ((-34, 9.6), (-26, 9.4), (-18, 9.2), (-10, 9)):
        bench(k, x, Y, z)
    for i in range(9):  # bollards along the road side
        t = i / 8
        k.lathe('8f9594', -59.4 + 12.9 * t, -8 + 20 * t, [(Y - .3, .13), (Y + .75, .11), (Y + .85, .05)], 7)
    # Tall mast lights on the sand, as in the photographs of the beach.
    for x, z in ((26, -26), (62, 14)):
        y = level(x, z)
        k.lathe('9aa1a2', x, z, [(y - 1.5, .2), (y + 12, .1)], 7)
        k.beam('9aa1a2', (x - 1.1, y + 12, z), (x + 1.1, y + 12, z), .12, .12)
        for u in (-.8, 0, .8):
            k.box('fff2cf', x + u, y + 11.6, z + .15, .5, .36, .16, glow=True)
    for x, z in ((36, 14.5), (41, 16.5), (38.5, 20), (43.5, 22)):
        tent(k, x, level(x, z), z, .45)
    photo_frame(k, 25, level(25, -9) + .35, -9.5, '속초해수욕장', -pi / 2)
    spots = [(30, -13), (36, -17), (42, -12), (49, -16), (54, -10), (55, -2), (58, 6), (35, -24), (44, -23), (52, -23)]
    sunshades(k, spots, level)
    guard(k, 59, level(59, -14) - .1, -15, -pi / 2)


def build():
    k = Kit('beach-sokcho', 23)
    for part in (plaza, walk, compass, fittings):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
