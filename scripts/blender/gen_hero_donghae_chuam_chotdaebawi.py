"""Chuam candlestick rock, sea stacks, Neungpadae lookout deck and the suspension footbridge.

python3 scripts/blender/gen_hero_donghae_chuam_chotdaebawi.py
Local +X is east, +Z south and y = 0 the water level. Positions are metres from the origin on the
headland, laid out over the game's terrain.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit
from gen_hero_sky_donghae_dozzaebigol import FRAME, deck

ID = 'donghae-chuam-chotdaebawi'
ROCK, WARM = '777166', '877c6c'
CANDLE = (40, -13)
# x, z, height, radius, slenderness across z, turn, lean
STACKS = ((31, -23, 6.4, 2.0, .7, .4, .5), (27, -14, 3.8, 2.3, .8, 1.1, 0), (47, -19, 5.2, 1.9, .65, .2, -.4),
          (50, -10, 3.4, 2.4, .8, 2, 0), (35, 2, 4.8, 2.0, .6, .9, .6), (47, 4, 7.0, 1.7, .75, .5, -.5),
          (52, 4, 4.0, 2.6, .7, 1.4, .3), (31, 3, 3.6, 2.4, .8, .1, 0), (24, -23, 7.6, 2.4, .7, .7, -.5),
          (17, -31, 5.4, 2.7, .75, 1.8, .4), (8, -37, 6.8, 2.2, .6, .3, .3), (22, -36, 3.2, 2.9, .8, 1, 0),
          (-3, -45, 4.4, 2.8, .7, 2.2, 0), (47, 14, 5.6, 2.3, .7, .8, .3), (57, 13, 2.6, 2.8, .8, .3, 0),
          (43, 24, 4.4, 2.5, .8, 1.6, 0), (55, -22, 2.0, 2.5, .7, 1.2, 0), (62, -6, 1.6, 3.0, .7, .5, 0),
          (15, -44, 2.2, 2.4, .8, 0, 0), (36, -30, 2.4, 2.6, .8, .6, 0))


def rocks(k):
    x, z = CANDLE
    # The candlestick: a jointed shaft, barely tapered, on a broken pedestal.
    k.rock(ROCK, x, z, [(-5, 4.2), (-.5, 3.5), (.7, 2.9), (1.5, 2.1), (2.1, 1.5)], 12, seed=3, rough=.3, sz=.8, dark=.34)
    k.rock(WARM, x + .1, z, [(1.2, 1.5), (2.1, 1.08), (2.9, 1.04), (3.5, .86), (4.4, .94), (5.3, .8), (6.1, .87), (7.0, .74), (7.9, .8), (8.8, .66),
                              (9.6, .72), (10.5, .57), (11.3, .6), (12.1, .47), (12.7, .42), (13.2, .16)],
           12, seed=8, rough=.24, sz=.8, dark=.7, lean=(.4, -.12))
    for i, (x, z, h, r, sz, yaw, lean) in enumerate(STACKS):
        rings = [(-5, r * 1.5), (-.3, r * 1.3), (h * .12, r * .98), (h * .3, r * .9), (h * .44, r * .72), (h * .56, r * .8), (h * .7, r * .52), (h * .84, r * .44), (h * .94, r * .3), (h, r * .1)]
        k.rock(ROCK if i % 3 else WARM, x, z, rings if h > 3 else rings[:4] + rings[6:], 13, seed=20 + i, rough=.46, sz=sz, yaw=yaw, dark=.36, lean=(lean, lean * .6))
        # A second splinter gives the taller stacks their paired silhouettes.
        if h > 5:
            a = yaw + 1.3
            k.rock(ROCK, x + 1.9 * cos(a), z + 1.9 * sin(a), [(-5, r * .9), (0, r * .75), (h * .3, r * .55), (h * .5, r * .42), (h * .66, r * .3), (h * .78, r * .08)], 9, seed=60 + i, rough=.34, dark=.4)
    # Slabs round the head of the point.
    for i, (x, z, h, r) in enumerate(((13, -9, 4.4, 3.2), (20, 0, 3.4, 3.4), (26, 12, 4.0, 3.1), (4, -18, 5.4, 3.3), (-7, -27, 4.8, 3.3), (31, 21, 3.2, 3.2), (17, -17, 5.8, 2.0), (22, 7, 5.0, 1.6))):
        k.rock(WARM if i % 2 else ROCK, x, z, [(-5, r * 1.4), (0, r * 1.2), (h * .2, r * .92), (h * .45, r * .84), (h * .62, r * .58), (h * .8, r * .5), (h, r * .14)], 13, seed=90 + i, rough=.5, sz=.8, yaw=i, dark=.42)


def lookout(k):
    """Boarded viewing deck facing the candlestick, with steps from the shore path."""
    y = 7.3
    plan = [(-13, 14), (-2, 6), (9, 5), (13, 11), (8, 19), (-6, 23)]
    k.prism('6f5a45', plan, y - .32, y - .05, bottom=True)
    for i in range(24):
        z = 5.4 + i * .74
        cut = []
        for a, b in zip(plan, plan[1:] + plan[:1]):
            if (a[1] - z) * (b[1] - z) < 0:
                cut.append(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]))
        if len(cut) == 2 and abs(cut[1] - cut[0]) > .6:
            k.box('927556', sum(cut) / 2, y - .06, z, abs(cut[1] - cut[0]) - .1, .06, .68, vary=.14)
    for x, z in plan + [(3, 12), (-4, 15)]:
        k.box('6b5644', x * .95, .5, z * .97 + .3, .3, y - .8, .3)
    edge = [(x, y, z) for x, z in plan]
    k.rail('7d6148', edge[1:] + edge[:1], 1.15, 1.7, rows=(1, .7, .4, .15), t=.07, post='6b5140')
    k.steps('8d7053', (-20, 5.1, 6), (-7.3, y, 10), 2.4, 13, skirt=.9)
    # Plain granite marker stone, no copied inscription.
    k.box('a5a29a', -10, y, 15.5, 1.3, .25, .8)
    k.box('8c8a84', -10, y + .25, 15.5, .95, 1.5, .28, top=.94)


def bridge(k):
    """72 m suspension footbridge between the headland and the sculpture park bluff."""
    a, b, y = (-46, -48), (-84, -109), 9.2
    length = hypot(b[0] - a[0], b[1] - a[1])
    yaw = atan2(b[0] - a[0], b[1] - a[1])
    k.push(a[0], 0, a[1], yaw)
    L, w = length, 2.5

    def sag(t):
        return y - .55 * 4 * t * (1 - t)
    path = [(0, sag(i / 24), L * i / 24) for i in range(25)]
    left, right = deck(k, path, w, lambda i: '8fa9ad' if 9 < i < 14 else 'a8a59c', depth=.22, plank=1.0)
    for s in (left, right):
        for p, q in zip(s, s[1:]):
            for r in (1.15, .6, .1):
                k.beam(FRAME, (p[0], p[1] + r, p[2]), (q[0], q[1] + r, q[2]), .05, .05, ends=False)
            k.box(FRAME, p[0], p[1] - .3, p[2], .08, 1.5, .08)
    for p in path[1:-1]:
        k.beam('8c979b', (-w / 2 - .2, p[1] - .3, p[2]), (w / 2 + .2, p[1] - .3, p[2]), .14, .18)
    top = y + 8
    for s in (-1, 1):
        cable = [(s * (w / 2 + .15), top - (top - y - 1.7) * 4 * t * (1 - t), L * t) for t in [i / 24 for i in range(25)]]
        k.tube('dfe4e4', cable, .07, 5)
        for i in range(1, 24):
            c, p = cable[i], path[i]
            k.beam('a9b2b5', c, (s * (w / 2), p[1] - .1, p[2]), .03, .03, ends=False)
        for end, back in ((0, -9), (L, L + 9)):
            k.tube('dfe4e4', [(s * (w / 2 + .15), top, end), (s * 2.4, y - 1.5, back)], .07, 5)
            k.box('9b988f', s * 2.4, y - 8, back, 1.6, 7.2, 1.8)
            k.box(FRAME, s * (w / 2 + .3), y - 9, end, .5, top - y + 9.4, .5, top=.8)
            k.lathe('3a93b5', s * (w / 2 + .3), end, [(top + .4, .3), (top + .75, .12)], 8)
    for end, sgn in ((0, -1), (L, 1)):
        k.box('9b988f', 0, y - 11, end + sgn * 2.4, 4.6, 10.95, 5.6, shade=lambda x, yy, z: .7 if yy < y - 5 else 1)
        for h in (3.4, 7.6):
            k.box(FRAME, 0, y + h, end, 3.2, .4, .4, bottom=True)
        k.steps('a5a197', (0, y - 3.2, end + sgn * 11.5), (0, y - .05, end + sgn * 5.2), 2.4, 18, skirt=4.5)
        for s in (-1, 1):
            k.rail(FRAME, [(s * 1.25, y - 3.2, end + sgn * 11.5), (s * 1.25, y, end + sgn * 5.2), (s * 1.25, y, end + sgn * .3)], 1.1, 1.6, rows=(1, .55))
    k.pop()


def build():
    k = Kit(ID, 21)
    rocks(k)
    lookout(k)
    bridge(k)
    for i, (x, z, y) in enumerate(((-18, 2, 6), (-28, -4, 6))):
        k.pine(x, y, z, 6.5 + i % 3, i, .2)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
