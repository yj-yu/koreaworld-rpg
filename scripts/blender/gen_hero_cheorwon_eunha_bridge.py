"""Hantan river Eunhasu footbridge with its single forked pylon, and the torch tower on the hill behind.

python3 scripts/blender/gen_hero_cheorwon_eunha_bridge.py
Metres, +Y up. +X runs along the deck from the west rim to the pylon on the east bank. y = 0 is the west landing.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit  # noqa: E402
from gen_hero_astro_yanggu_center import letters  # noqa: E402
import gen_hero_peace_cheorwon_observatory  # noqa: E402,F401  extra letter strokes

WEST, PYLON, EAST = -86.0, 86.0, 6.9
WHITE, STEEL, GRATE = 'e3e6e4', 'a9b1b4', '8b9396'
TOP = EAST + 44


def deck(x):
    t = (x - WEST) / (PYLON - WEST)
    return EAST * t + 1.3 * 4 * t * (1 - t)


def cable(x):
    return 4.0 + (.00178 if x > -62 else .0021) * (x + 62) ** 2


def pylon(k):
    """Two flat legs straddle the deck, join above a tall pointed arch and end in a leaning blade."""
    X, B = PYLON, EAST
    # (height, inner z, outer z, half depth along the bridge)
    leg = [(B - 9, 2.55, 4.55, 1.35), (B, 2.2, 4.0, 1.3), (B + 9, 1.55, 3.3, 1.2), (B + 17, .85, 2.75, 1.12), (B + 20.5, .35, 2.52, 1.08), (B + 21.6, .0, 2.45, 1.06)]
    for s in (-1, 1):
        for (y0, a0, b0, d0), (y1, a1, b1, d1) in zip(leg, leg[1:]):
            pts = [(X + e * d, y, s * z) for y, a, b, d in ((y0, a0, b0, d0), (y1, a1, b1, d1)) for z, e in ((a, -1), (b, -1), (b, 1), (a, 1))]
            k.add(WHITE, pts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], convex=True, vary=.015)
        k.box('aeaaa0', X, B - 13, s * 3.6, 4.2, 5.6, 3.6)
    shaft = [(B + 21.6, 2.45, 1.06), (B + 29, 1.75, .95), (B + 35.4, 1.12, .85)]
    for (y0, w0, d0), (y1, w1, d1) in zip(shaft, shaft[1:]):
        pts = [(X + e * d, y, z * w) for y, w, d in ((y0, w0, d0), (y1, w1, d1)) for z, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        k.add(WHITE, pts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], convex=True, vary=.015)
    k.lathe('c3c9ca', X, 0, [(B + 35.2, 1.25), (B + 35.5, 1.45), (B + 37.0, 1.45), (B + 37.4, .95)], 12, smooth=False)
    pts = [(X - .7, B + 37.2, -.8), (X + .8, B + 37.2, -.8), (X + .8, B + 37.2, .8), (X - .7, B + 37.2, .8), (X - .75, TOP, -.1), (X - .5, TOP, -.1), (X - .5, TOP, .1), (X - .75, TOP, .1)]
    k.add(WHITE, pts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], convex=True)
    k.tube('8d9599', [(X + .5, B + 37, 0), (X + .5, B + 42, 0)], .05, 4)
    k.box(WHITE, X, B - 1.6, 0, 1.6, .9, 7.2, bottom=True)
    for s in (-1, 1):
        k.box('ffe6bd', X - 1.8, B + .1, s * 1.9, .3, .2, .3, glow=True)
        k.box('ffe6bd', X, B + 36, s * 1.46, .5, .3, .08, glow=True)


def walkway(k):
    n = 47
    step = (PYLON - WEST) / n
    for i in range(n):
        a, b = WEST + step * i, WEST + step * (i + 1)
        ya, yb, mid = deck(a), deck(b), (a + b) / 2
        glass = 9 < i < 37
        for z0, z1, c in ((-1.5, -.5, GRATE), (-.5, .5, 'a9c4c4' if glass else '9aa1a2'), (.5, 1.5, GRATE)):
            k.quad(c, [(a, ya, z1), (b, yb, z1), (b, yb, z0), (a, ya, z0)], vary=.05)
        k.quad('4d5558', [(a, ya - .12, -1.5), (b, yb - .12, -1.5), (b, yb - .12, 1.5), (a, ya - .12, 1.5)], vary=.04)
        # Cross beams reach past the deck; every other one is an outrigger for the wind cable.
        w = 3.1 if i % 2 else 2.1
        pts = [(a + e, ya + y, z) for e in (-.09, .09) for y, z in ((-.14, -w), (-.62, -1.2), (-.62, 1.2), (-.14, w))]
        k.add(WHITE, pts, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 3, 7, 4), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], convex=True)
        for s in (-1, 1):
            k.quad(WHITE, [(a, ya - .43, s * 1.66), (b, yb - .43, s * 1.66), (b, yb + .03, s * 1.6), (a, ya + .03, s * 1.6)], vary=.02)
            # Railing: outward leaning posts in pairs under a thick tube.
            for u, v in ((a + .25, a - .35), (a + .25 + step / 2, a + .85 + step / 2)):
                y = deck(u)
                k.quad('cdd3d4', [(u - .08, y - .05, s * 1.58), (u + .08, y - .05, s * 1.58), (v + .08, y + 1.25, s * 1.92), (v - .08, y + 1.25, s * 1.92)])
            k.beam('c3c9cb', (a, ya + 1.3, s * 1.93), (b, yb + 1.3, s * 1.93), .13, .13, ends=False)
            for h in (.35, .65, .95):
                k.quad('aeb6b9', [(a, ya + h, s * (1.6 + .26 * h)), (b, yb + h, s * (1.6 + .26 * h)), (b, yb + h + .035, s * (1.6 + .26 * h)), (a, ya + h + .035, s * (1.6 + .26 * h))])
            if i % 2 == 0:
                y = (ya + yb) / 2 + 1.16
                k.quad('ffe9c6', [(mid - .3, y, s * 1.84), (mid + .3, y, s * 1.84), (mid + .3, y + .09, s * 1.86), (mid - .3, y + .09, s * 1.86)], glow=True)
    # Slim cables tie the outriggers together below the deck.
    for s in (-1, 1):
        k.tube('8c9497', [(x, deck(x) - .3 - 1.6 * (1 - abs(x) / 86) ** .5, s * (3.1 + .5 * abs(x) / 86)) for x in range(-84, 85, 14)], .04, 3)


def suspension(k):
    for s in (-1, 1):
        off = lambda x: s * (2.25 - 1.35 * max(0, (x - 30) / 56) ** 2)
        xs = [-88 + 174 * (i / 20) for i in range(21)]
        k.tube('3f4548', [(x, cable(x), off(x)) for x in xs], .1, 5)
        x = -82
        while x < 80:
            if cable(x) > deck(x) + 1.7:
                k.beam('9aa2a5', (x, deck(x) - .2, s * 2.1), (x, cable(x), off(x)), .035, .035, ends=False)
                k.box('d5dadb', x, cable(x) - .28, off(x), .2, .42, .24)
            x += 6.05
        # Back stays spread down to anchor blocks on the hillside.
        k.tube('3f4548', [(PYLON, cable(86), s * .9), (106, 27.5, s * 6), (118, 19.4, s * 9)], .1, 5)
        k.box('9f9a8e', 118.5, 14.5, s * 9.2, 3.4, 5, 2.4)


def landings(k):
    # Plaza on the west rim: paving, retaining wall, timber fence, two white cable towers.
    k.box('8c867a', -99, -7, 0, 25, 6.98, 20)
    for i in range(10):
        for j in range(8):
            k.quad(('b3aca0', 'a59d91', 'bdb5a6', '9a8e84')[(i * 3 + j * 5) % 4], [(-111.5 + 2.5 * i, .02, -10 + 2.5 * (j + 1)), (-109 + 2.5 * i, .02, -10 + 2.5 * (j + 1)), (-109 + 2.5 * i, .02, -10 + 2.5 * j), (-111.5 + 2.5 * i, .02, -10 + 2.5 * j)], vary=.07)
    for s in (-1, 1):
        k.box('dcdedb', -88, -3, s * 2.75, 2.4, 8.5, 1.5, top=.8)
        k.box('c5c9c8', -88, 5.4, s * 2.6, 1.7, .35, 1.2)
        k.box('ffe6bd', -89.3, 3.3, s * 2.75, .08, .3, .5, glow=True)
        path = [(-86.7, 0, s * 3.7), (-86.7, 0, s * 9.8), (-111, 0, s * 9.8)]
        for a, b in zip(path, path[1:]):
            for h in (.4, .75, 1.12):
                k.beam('7a4a33', (a[0], h, a[2]), (b[0], h, b[2]), .09, .11, ends=False)
            m = max(2, round((abs(a[0] - b[0]) + abs(a[2] - b[2])) / 2.4))
            for i in range(m + 1):
                k.box('6b3f2c', a[0] + (b[0] - a[0]) * i / m, 0, a[2] + (b[2] - a[2]) * i / m, .16, 1.25, .16)
    # Coloured name letters face the visitors on the plaza.
    k.push(-92, .1, 6.2, -pi / 2)
    k.box('eeeeea', 0, 0, 0, 7.2, .36, .7)
    inks = ('58b8c4', '58b8c4', '86c7a2', '86c7a2', '2f7fc0', 'e8edea', 'f0b83c', '86c7a2', '3d8fd0')
    for i, (ch, ink) in enumerate(zip('철원한탄강은하수교', inks)):
        letters(k, ch, -3.0 + .75 * i, .38, 0, .7, ink, depth=.02, weight=.17)
    k.pop()
    for x, z in ((-104, -6), (-104, 0), (-98, -6)):
        k.box('7a5a42', x, .38, z, 2.2, .1, .6)
        k.box('6a6d6e', x, 0, z, 1.7, .38, .1)
    # East: a small platform by the pylon and the deck stair that climbs the slope.
    k.box('8f8a80', 90.2, -4, 0, 6.6, 10.9, 7.4)
    k.quad('b9b3a6', [(87, 6.93, 3.7), (93.5, 6.93, 3.7), (93.5, 6.93, -3.7), (87, 6.93, -3.7)])
    run = [(93.5, 6.9), (110, 15.4), (130, 21.2)]
    for (x0, y0), (x1, y1) in zip(run, run[1:]):
        n = 20
        for i in range(n):
            k.box('8a6b4e', x0 + (x1 - x0) * (i + .5) / n, y0 + (y1 - y0) * i / n, 0, (x1 - x0) / n + .02, .12, 2.6, vary=.1)
        for s in (-1, 1):
            for h in (-.15, .55, 1.1):
                k.beam('6b3f2c', (x0, y0 + h, s * 1.35), (x1, y1 + h, s * 1.35), .08, .3 if h < 0 else .09, ends=False)
            for i in range(6):
                t = i / 5
                k.box('6b3f2c', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 1.8, s * 1.35, .12, 2.9, .12)


def torch(k):
    """The 53 m torch tower: leaning white tubes, a spiral stair in rings and a red flame on the crown."""
    k.push(171.3, 38.2, 67.5, .35)
    k.lathe('77746c', 0, 0, [(-7, 11), (1.2, 10.6)], 18, smooth=False, vary=.03)
    k.lathe('a9a69d', 0, 0, [(1.2, 10.6), (1.25, 0.1)], 18, smooth=False, caps=(False, False))
    n = 10
    H = 41.0
    waist = lambda t: 4.6 - 1.2 * sin(pi * min(1, t * 1.25)) + 2.4 * max(0, t - .55) ** 1.3 * 2
    for d in (-1, 1):
        for i in range(n):
            path = []
            seg = 6 if d > 0 else 4
            for j in range(seg + 1):
                t = j / seg
                a = tau * i / n + d * t * 1.25
                path.append((waist(t) * cos(a), 1.2 + (H - 1.2) * t, waist(t) * sin(a)))
            k.tube('dfe3e2' if d > 0 else 'c3cacb', path, .16 if d > 0 else .09, 4 if d > 0 else 3)
    k.lathe('6f8f8c', 0, 0, [(1.2, 1.7), (H, 1.7)], 10, smooth=False, caps=(False, False), vary=.08)
    # Spiral stair seen as a continuous ribbon.
    turns, m = 4.5, 60
    for i in range(m):
        t0, t1 = i / m, (i + 1) / m
        q = []
        for t, r in ((t0, 1.8), (t0, 1.25), (t1, 1.25), (t1, 1.8)):
            a = tau * turns * t
            R = (waist(t) - .3) if r > 1.5 else waist(t) - 1.9
            q.append((R * cos(a), 1.3 + (H - 1.5) * t, R * sin(a)))
        k.quad('8f999b', q, vary=.05)
        o = [q[0], q[3]]
        k.quad('d6dbdb', [o[0], o[1], (o[1][0], o[1][1] + 1.1, o[1][2]), (o[0][0], o[0][1] + 1.1, o[0][2])], vary=.05)
    for t in (.2, .42, .64, .84):
        r, y = waist(t) + .9, 1.2 + (H - 1.2) * t
        k.lathe('cfd5d5', 0, 0, [(y, r - 1.0), (y, r), (y + .35, r), (y + .35, r - .3)], 20, smooth=False, caps=(False, False))
        k.lathe('ffe6bd', 0, 0, [(y - .06, r - .5), (y - .06, r - .3)], 20, smooth=False, caps=(False, False), glow=True)
    # Crown deck with ribs below, glass floor ring, railing and flame.
    k.lathe('5d6669', 0, 0, [(H - 4.5, 4.4), (H, 8.0)], 20, smooth=False, caps=(False, False))
    for i in range(14):
        a = tau * i / 14
        k.beam('dfe3e2', (4.3 * cos(a), H - 4.6, 4.3 * sin(a)), (8.2 * cos(a), H - .1, 8.2 * sin(a)), .12, .3, ends=False)
    k.lathe('e3e6e5', 0, 0, [(H, 8.0), (H, 8.6), (H + .6, 8.6), (H + .6, 7.6), (H + .3, 3)], 24, smooth=False, caps=(False, True))
    k.rail('dfe3e2', [(8.4 * cos(tau * i / 16), H + .6, 8.4 * sin(tau * i / 16)) for i in range(17)], 1.3, 3.4, (1, .55), .07)
    k.lathe('ffe6bd', 0, 0, [(H - .08, 7.2), (H - .08, 7.7)], 24, smooth=False, caps=(False, False), glow=True)
    k.lathe('c9cfcf', 0, 0, [(H + .4, 2.6), (H + 3.4, 2.6)], 12, smooth=False)
    for i in range(9):
        a, b = tau * i / 9, tau * (i + .5) / 9
        q = [(2.7 * cos(a), H + 2.6, 2.7 * sin(a)), (2.7 * cos(2 * b - a), H + 2.6, 2.7 * sin(2 * b - a)), (1.0 * cos(b), H + 9.0 + (i % 3), 1.0 * sin(b))]
        k.quad(('d4433a', 'e0675a', 'b8352f')[i % 3], q, vary=.05)
    k.tube('d4433a', [(0, H + 3, 0), (0, H + 12, 0)], .12, 5)
    k.pop()


if __name__ == '__main__':
    kit = Kit('cheorwon-eunha-bridge', 12)
    for part in (pylon, walkway, suspension, landings, torch):
        part(kit)
        print(part.__name__, kit.tris())
    kit.export()
