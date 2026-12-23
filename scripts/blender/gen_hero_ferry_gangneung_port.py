"""Gangneung port passenger terminal on its small quay platform with the Ulleung ferry alongside.

python3 scripts/blender/gen_hero_ferry_gangneung_port.py
+Z faces the harbour basin (south). Plan of platform, terminal and ship measured on satellite pictures.
The group stands SHIFT metres south of its real place, because the game's shore lies that much further out.
Elevations are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit
from gen_hero_ferry_donghae_mukho import ferry
from gen_hero_fport_gangneung_jumunjin import panes, text

WHITE, NAVY, DARK, GREEN = 'ebeeec', '23598a', '35424b', '4f9c86'
SHIFT = 24.2
QUAY = 17 + SHIFT  # South edge of the platform
WEST, EAST = -31, 19.6


def terminal(k):
    k.push(-9.6, .22, SHIFT + 9.4)
    w, d = 22.2, 7.2
    k.box(WHITE, 0, 0, 0, w, 7.0, d)
    k.box('f6f7f5', 0, 7.0, 0, w + .7, .42, d + .7, bottom=True)
    k.box('d9dedd', 0, 7.42, 0, w - .5, .06, d - .5)
    k.box(NAVY, 0, 3.5, 0, w + .1, .3, d + .1, bottom=True)
    panes(k, -10.6, -2.4, .35, 3.0, d / 2 + .02, 1.6, lit=3, sill=False)
    panes(k, 2.4, 10.6, .35, 3.0, d / 2 + .02, 1.6, lit=3, seed=1, sill=False)
    panes(k, -10.6, 10.6, 4.5, 6.3, d / 2 + .02, 1.75, lit=5, seed=2)
    k.box(DARK, 0, 0, d / 2, 4.2, 3.1, .5)
    panes(k, -1.8, 1.8, .15, 2.7, d / 2 + .28, .9, lit=2, sill=False)
    k.box(WHITE, 0, 3.15, d / 2 + .9, w - .6, .22, 1.8, bottom=True)
    k.box('fff0cc', 0, 3.08, d / 2 + .9, w - 3, .06, .22, glow=True, bottom=True)
    for i in range(5):
        k.tube(STEEL, [(-10 + i * 5, 0, d / 2 + 1.6), (-10 + i * 5, 3.15, d / 2 + 1.6)], .07, 6)
    k.push(0, 0, 0, pi)  # Road side
    panes(k, -10, 10, 4.5, 6.3, d / 2 + .02, 2.2, lit=4)
    panes(k, -10, -2.6, 1.0, 2.9, d / 2 + .02, 2.2, lit=5, seed=2)
    panes(k, 2.6, 10, 1.0, 2.9, d / 2 + .02, 2.2, lit=5, seed=3)
    k.box(DARK, 0, 0, d / 2 + .04, 3.4, 2.9, .3)
    panes(k, -1.5, 1.5, .15, 2.6, d / 2 + .21, 1.0, lit=2, sill=False)
    k.box(NAVY, 0, 3.0, d / 2 + 1.0, 6, .22, 2.0, bottom=True)
    k.box(WHITE, 0, 3.22, d / 2 + 1.8, 9.2, 1.15, .16)
    text(k, '강릉항 여객터미널', 0, 3.4, d / 2 + 1.92, .82, NAVY, weight=.16)
    k.pop()
    for s in (-1, 1):
        k.push(s * w / 2, 0, 0, s * pi / 2)
        panes(k, -2.8, 2.8, 4.5, 6.3, .02, 1.9, lit=2)
        k.pop()
    k.pop()
    # Two round waiting pavilions at the east end and the green store behind them.
    for x, r in ((4.4, 2.5), (9.0, 2.9)):
        z = SHIFT + 9.6
        k.lathe('dbe6ea', x, z, [(.22, r - .25), (2.9, r - .25)], 14, smooth=False)
        k.lathe(WHITE, x, z, [(2.85, r), (3.1, r), (3.9, r * .55), (4.2, .05)], 14)
        for i in range(7):
            a = 2 * pi * i / 7
            k.box('f7f8f6', x + cos(a) * (r - .25), .22, z + sin(a) * (r - .25), .16, 2.7, .16)
    k.box(GREEN, 13.6, .2, SHIFT + 4.6, 4.8, 2.9, 5.0)
    k.box('5fb49b', 13.6, 3.1, SHIFT + 4.6, 5.2, .22, 5.4, bottom=True)
    k.box(DARK, 13.6, .22, SHIFT + 7.12, 1.7, 2.2, .06)


def quay(k):
    """The platform that juts out of the breakwater road."""
    x, w, z0 = (WEST + EAST) / 2, EAST - WEST, SHIFT + 1.5
    k.box('97948b', x, -7, (z0 + QUAY) / 2, w, 7.2, QUAY - z0, shade=lambda x, y, z: .62 if y < -1.5 else .96)
    n = 9
    for i in range(n):
        a, b = WEST + w * i / n + .06, WEST + w * (i + 1) / n - .06
        for j in range(3):
            c, e = z0 + (QUAY - .7 - z0) * j / 3 + .06, z0 + (QUAY - .7 - z0) * (j + 1) / 3 - .06
            k.quad('a9a69d', [(a, .22, c), (a, .22, e), (b, .22, e), (b, .22, c)], vary=.08)
        m = (a + b) / 2
        k.box('d1a336' if i % 2 else 'd9d7cc', m, .2, QUAY - .3, b - a, .26, .4)
        if i % 2 == 0:
            k.lathe('2f3437', m, QUAY + .35, [(-4.4, .5), (-.3, .5)], 8, sz=.5)
        if i % 3 == 1:
            k.lathe('3b4348', m, QUAY - 1.2, [(.2, .28), (.7, .2), (.75, .38), (.95, .34)], 8, smooth=False)
    for s, x in ((-1, WEST + .15), (1, EAST - .15)):
        k.rail(STEEL, [(x, .2, z0 + .4), (x, .2, QUAY - 1)], 1.05, 1.8)
    for x in (WEST + 2, EAST - 2):
        k.tube('55626a', [(x, .2, SHIFT + 5), (x, 6.4, SHIFT + 5), (x, 6.9, SHIFT + 6.2)], .1, 6)
        k.box('fff0cc', x, 6.82, SHIFT + 6.5, .4, .12, 1.0, glow=True, bottom=True)


def berth(k):
    """The shared catamaran brought parallel to the platform at the 50 m length of the real ship."""
    base, size, c, s = k.world, 1.12, cos(.119), sin(.119)

    def place(p):
        x, y, z = base(p)
        t = min(1, max(0, (39 - z) / 3.1))  # The shore end of stair and ropes reaches this quay's level
        x, z = x + 68.8, z - 44.4
        x, z = -5.7 + 1.24 * (x * c - z * s), x * s + z * c
        if t:
            x = max(WEST + .5, min(EAST - .5, x))
        return x, y + 1 + 1.4 * t, QUAY + 7.1 + size * z
    k.world = place
    ferry(k)
    del k.world


def build():
    k = Kit('ferry-gangneung-port', 39)
    for part in (terminal, quay, berth):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
