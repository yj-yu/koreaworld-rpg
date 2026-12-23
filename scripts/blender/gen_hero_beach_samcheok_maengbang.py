"""Maengbang beach: dune boardwalk, parasol rows, lifeguard tower and shower house.

python3 scripts/blender/gen_hero_beach_samcheok_maengbang.py. +Z faces the sea.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise
from gen_hero_ferry_donghae_mukho import hangul
from gen_hero_sky_donghae_dozzaebigol import deck

WOOD, PALEWOOD = '9a7650', 'b8966a'


def ground(x, z):
    """Plane through the sampled sand, relative to the origin."""
    return .0095 * x - .046 * z


def boardwalk(k):
    line = [(-38 + 4 * i, .75 + .18 * sin(i * .8), -9 + 1.6 * sin(i * .42)) for i in range(20)]
    left, right = deck(k, line, 3.0, WOOD, depth=.22, side='7a5c3e', plank=.42, vary=.17)
    for s, gap in ((left, None), (right, (7, 8, 9, 10))):
        for i, (a, b) in enumerate(zip(s, s[1:])):
            if gap and i in gap:
                continue
            k.rail(PALEWOOD, [a, b], 1.05, 2, rows=(1, .6), t=.08, post='7f6040')
            k.tube('cbb98f', [(a[0], a[1] + .32, a[2]), ((a[0] + b[0]) / 2, a[1] + .22, (a[2] + b[2]) / 2), (b[0], b[1] + .32, b[2])], .035, 4)
    for i, (x, y, z) in enumerate(line):
        for d in (-1.2, 1.2):
            k.box('6f5439', x, -3, z + d, .2, y + 2.8, .2)
    # Landing and wide steps to the sand.
    k.box('7a5c3e', 0, .2, -5.4, 14, .5, 5.2, bottom=True)
    for i in range(33):
        k.quad(WOOD, [(-7 + i * .424, .74, -8), (-7 + i * .424, .74, -2.8), (-6.6 + i * .424, .74, -2.8), (-6.6 + i * .424, .74, -8)], vary=.18)
    k.steps(WOOD, (0, -.2, -1.1), (0, .72, -2.8), 9, 5, skirt=1.5)
    for s in (-1, 1):
        k.rail(PALEWOOD, [(s * 7, .72, -7.4), (s * 7, .72, -2.9), (s * 4.7, .72, -2.9)], 1.05, 1.6, rows=(1, .6), t=.08)
        for i in range(3):
            k.box('6f5439', s * 6, -3, -7 + i * 2, .25, 3.3, .25)


def parasol(k, x, z, colors, lean):
    y = -.15
    top = (x + lean, y + 2.45, z)
    k.tube('f1efe8', [(x, y - .4, z), top], .035, 6)
    n = 8
    rim = [(top[0] + 1.35 * cos(tau * i / n), top[1] - .38 - lean * .5 * cos(tau * i / n), top[2] + 1.35 * sin(tau * i / n)) for i in range(n)]
    drop = [(a, b - .16, c) for a, b, c in rim]
    for i in range(n):
        j = (i + 1) % n
        k.add(colors[i % 2], [rim[j], rim[i], (top[0], top[1] + .16, top[2])], [(0, 1, 2)], vary=.02)
        k.quad(colors[i % 2], [rim[i], rim[j], drop[j], drop[i]], vary=.02)


def lounger(k, x, z, color, yaw=0):
    k.push(x, -.12, z, yaw)
    for s in (-.32, .32):
        k.beam(PALEWOOD, (s, .3, -.4), (s, .3, 1.15), .06, .07)
        k.beam(PALEWOOD, (s, .3, -.4), (s, .85, -.98), .06, .07)
        for d in (-.3, 1.05):
            k.box(PALEWOOD, s, -.1, d, .06, .4, .06)
    k.box(color, 0, .33, .38, .62, .05, 1.5)
    k.beam(color, (0, .37, -.38), (0, .9, -.96), .62, .05)
    k.pop()


def beach_row(k):
    sets = (('e8843a', 'f4efe2'), ('f1c84b', 'f4efe2'), ('3f93b8', 'f4efe2'), ('d9574a', 'f4efe2'))
    for row, z in enumerate((6, 11.5)):
        for i in range(9):
            x = -30 + i * 7.4 + row * 2.6
            colors = sets[(i + row) % 4]
            parasol(k, x, z, colors, .12 * (1 if i % 2 else -1))
            for s in (-1, 1):
                lounger(k, x + s * .85, z + .3, colors[0] if s > 0 else 'ece7da', .05 * s)
    # Volleyball court further along the sand.
    for s in (-1, 1):
        k.tube('dfe4e4', [(26 + s * 4.6, -.6, 17), (26 + s * 4.6, 2.5, 17)], .06, 6)
    for i in range(10):
        k.beam('e9e5d6', (21.4, 1.5 + i * .1, 17), (30.6, 1.5 + i * .1, 17), .015, .015, ends=False)
    for i in range(24):
        k.beam('e9e5d6', (21.4 + i * .4, 1.45, 17), (21.4 + i * .4, 2.42, 17), .015, .015, ends=False)
    k.beam('2f7fa8', (21.4, 2.43, 17), (30.6, 2.43, 17), .04, .08)


def guard_tower(k):
    k.push(-18, ground(-18, 17), 17)
    legs = [(-1.5, -1.3), (1.5, -1.3), (1.5, 1.3), (-1.5, 1.3)]
    for x, z in legs:
        k.beam(PALEWOOD, (x * 1.25, -1.2, z * 1.25), (x, 3.1, z), .2, .2)
    for a, b in zip(legs, legs[1:] + legs[:1]):
        k.beam(WOOD, (a[0] * 1.2, .5, a[1] * 1.2), (b[0] * 1.04, 2.7, b[1] * 1.04), .1, .12)
        k.beam(WOOD, (b[0] * 1.2, .5, b[1] * 1.2), (a[0] * 1.04, 2.7, a[1] * 1.04), .1, .12)
    k.box(WOOD, 0, 3.0, 0, 4.4, .2, 3.8, bottom=True)
    k.box('d9493a', 0, 3.2, -.35, 2.8, .95, 2.4)
    k.box(GLASS, 0, 4.15, -.35, 2.7, 1.1, 2.3)
    for x in (-1.36, 0, 1.36):
        for z in (-1.52, .82):
            k.box('f2f2ec', x, 4.1, z, .1, 1.2, .1)
    k.box('f2f2ec', 0, 5.3, -.2, 3.9, .16, 3.5, bottom=True)
    k.box('d9493a', 0, 5.46, -.2, 3.3, .22, 2.9, top=.7)
    k.rail('f2f2ec', [(-2.1, 3.2, -1.8), (-2.1, 3.2, 1.8), (2.1, 3.2, 1.8), (2.1, 3.2, -1.8)], 1, 1.3, rows=(1, .55))
    k.steps(WOOD, (0, -.2, -6), (0, 3.2, -1.9), .9, 12, skirt=.08)
    k.tube('dfe4e4', [(1.7, 5.4, .9), (1.7, 7.6, .9)], .04, 5)
    k.add('e8b43a', [(1.7, 7.5, .9), (1.7, 6.8, .9), (2.8, 7.15, .95)], [(0, 1, 2)])
    k.box('ffe2ae', 0, 5.2, 1.4, .8, .08, .12, glow=True, bottom=True)
    k.pop()


def shower_house(k):
    """Low changing room behind the dune with a wave canopy and open showers."""
    k.push(-20, ground(-20, -18), -20)
    k.box('9b958a', 0, -3, 0, 17, 3.3, 8)
    k.box('ece8dc', -1.5, .3, -.4, 12, 3.1, 5.6)
    k.box('3f93b8', -1.5, .3, -.4, 12.05, .8, 5.65)
    for i in range(6):
        x = -6.4 + i * 1.95
        on = i % 2
        k.quad('ffdca0' if on else GLASS, [(x - .6, 2.1, 2.43), (x + .6, 2.1, 2.43), (x + .6, 2.95, 2.43), (x - .6, 2.95, 2.43)], glow=bool(on))
        k.box('dfe0d8', x, 2.0, 2.46, 1.4, .08, .14)
    for x in (-4.5, 1.2):
        k.box('4b6d78', x, .3, 2.44, 1.1, 2.1, .1)
    for i in range(20):
        a, b = -9 + i * .9, -9 + (i + 1) * .9
        ya, yb = 3.65 + .4 * sin(a * .7), 3.65 + .4 * sin(b * .7)
        k.add('e9ecea' if i % 2 else 'dfe4e2', [(a, ya, -4.1), (a, ya, 4.4), (b, yb, 4.4), (b, yb, -4.1), (a, ya - .18, -4.1), (a, ya - .18, 4.4), (b, yb - .18, 4.4), (b, yb - .18, -4.1)],
              [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (0, 3, 7, 4)])
    for x in (-8, -3, 2, 8):
        k.tube(STEEL, [(x, .3, 3.9), (x, 3.45, 3.9)], .07, 6)
    for i in range(3):
        x = 5.6 + i * 1.2
        k.tube(STEEL, [(x, .3, -1), (x, 2.4, -1), (x, 2.45, -.55)], .04, 5)
        k.lathe(STEEL, x, -.5, [(2.3, .11), (2.42, .04)], 7)
    k.pop()


def sign(k):
    """Standing letters on a low timber plinth, for a photo on the way to the sand."""
    k.push(14, ground(14, 1.5), 1.5, -.18)
    k.box('7a5c3e', 0, -1.5, 0, 7.4, 1.8, 1.2)
    k.box(PALEWOOD, 0, .3, 0, 7.6, .08, 1.35)
    hangul(k, '맹방해변', 0, .42, 0, 1.45, 'f6f4ec', depth=.34, weight=.13)
    k.pop()


def dune(k):
    for i in range(44):
        x = -36 + i * 1.7 + noise(i * 1.3)
        z = -13.5 + 2.2 * noise(i * .7, 4)
        for j in range(3):
            a = i + j * 2.1
            k.add('8a9a58' if j else 'a3a566', [(x - .12, -.3, z), (x + .12, -.3, z), (x + .5 * cos(a), .75 + .3 * noise(i, j), z + .5 * sin(a))], [(0, 1, 2)], vary=.2)
    for i, (x, z) in enumerate(((-34, -17), (-29, -25), (-6, -18), (1, -24), (9, -17.5), (17, -23), (25, -18), (33, -24), (-10, -27), (37, -16))):
        k.pine(x, 0, z, 7.5 + (i * 7 % 4), i, .1)


def build():
    k = Kit('beach-samcheok-maengbang', 61)
    for part in (boardwalk, beach_row, guard_tower, shower_house, sign, dune):
        first = [len(layer[0]) for layer in k.layers.values()]
        part(k)
        if part in (boardwalk, beach_row, dune):  # these lie on the sand; the others are levelled
            for n, layer in zip(first, k.layers.values()):
                layer[0][n:] = [(x, y + ground(x, z), z) for x, y, z in layer[0][n:]]
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
