"""Park Soo-keun museum, Yanggu: the first memorial hall, a rubble drum and board marked concrete walls round a lawn.

python3 scripts/blender/gen_hero_art_yanggu_parksugeun.py
Metres, +Y up, +Z south, +X east. The plan was read from a satellite picture, the court from photographs.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit  # noqa: E402
from gen_hero_peace_cheorwon_observatory import clad  # noqa: E402

RUBBLE, MORTAR, CONCRETE, CORTEN, TURF, GLASS, LIT = 'c4b8a4', '7f7467', '8d8d87', '5a2b22', '8b8450', '2b3a3f', 'ffe2ac'
DEEP = -3
DRUM = (-5.5, -17.1, 5.7)


def rubble(k, a, b, y0, y1, holes=()):
    clad(k, a, b, y0, y1, .85, .62, RUBBLE, holes, vary=.17)


def drum(k):
    x, z, r = DRUM
    n, rows, top = 40, 8, 5.0
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        mid = ((a + b) / 2 + pi) % tau - pi
        for j in range(-1, rows):
            u, v = top * j / rows, top * (j + 1) / rows
            glass = -1.9 < mid < -.25 and j in (1, 2, 3)
            # Wall leans in a little; the ribbon window faces the lawn.
            q = lambda y: r - .05 * y - (.35 if glass else 0)
            p = [(x + q(y) * sin(t), y, z + q(y) * cos(t)) for t, y in ((a, u), (b, u), (b, v), (a, v))]
            if glass:
                k.quad(GLASS, p, vary=.08)
            else:
                k.quad(RUBBLE, p, vary=.17, shade=lambda px, y, pz, u=u: .86 if y < u + .01 else 1.04)
        if -1.9 < mid < -.25:
            c, d = top / rows, top * 4 / rows
            for y, s in ((c, 1), (d, -1)):
                w = [(x + e * sin(t), y, z + e * cos(t)) for t, e in ((a, r - .05 * y), (b, r - .05 * y), (b, r - .5), (a, r - .5))]
                k.quad(MORTAR if s < 0 else 'c5b8a4', w if s > 0 else w[::-1], vary=.02)
            if i % 2:
                e = r - .22
                k.box('4d5557', x + e * sin(a), c, z + e * cos(a), .08, d - c, .1, yaw=a)
    k.lathe('6f6a5c', x, z, [(top - .5, r - .7), (top - .48, .1)], n, caps=(False, False), smooth=False)
    k.lathe('c6b8a4', x, z, [(top, r - .25), (top, r - .8), (top - .5, r - .8)], n, caps=(False, False), smooth=False, vary=.03)
    # Glass lantern: steel frame with diagonals, open to the sky.
    k.push(-4.7, top - .5, -19.0, .46)
    w, d, h = 2.8, 2.4, 4.3
    for s in (-1, 1):
        for i in range(5):
            u = -w + 2 * w * i / 4
            k.box('9fb3b0', u, 0, s * d, .1, h, .1)
            v = -d + 2 * d * i / 4
            if 0 < i < 4:
                k.box('9fb3b0', s * w, 0, v, .1, h, .1)
        for y in (.5, h / 2, h):
            k.box('9fb3b0', 0, y - .06, s * d, 2 * w, .12, .12, bottom=True)
            k.box('9fb3b0', s * w, y - .06, 0, .12, .12, 2 * d, bottom=True)
        for i in range(4):
            a, b = -w + w * i / 2, -w + w * (i + 1) / 2
            k.quad('7fa3a2', [(a, 0, s * (d - .04)), (b, 0, s * (d - .04)), (b, h, s * (d - .04)), (a, h, s * (d - .04))][::s], vary=.1)
            a, b = -d + d * i / 2, -d + d * (i + 1) / 2
            k.quad('7fa3a2', [(s * (w - .04), 0, b), (s * (w - .04), 0, a), (s * (w - .04), h, a), (s * (w - .04), h, b)][::s], vary=.1)
        k.beam('83a09c', (s * w * .5, .3, -d), (-s * w * .5, h - .2, -d + .2), .08, .08)
    k.quad('8fb0ae', [(-w, h - .05, d), (w, h - .05, d), (w, h - .05, -d), (-w, h - .05, -d)], vary=.02)
    k.box(LIT, 0, .6, 0, 1.2, .12, 1.2, glow=True)
    k.pop()


def north_hall(k):
    """Two rubble volumes that step up behind the concrete wall."""
    for plan, y1 in (([(-1.6, -23.4), (6.4, -22), (11.8, -15.2), (8.9, -9.2), (4.0, -10.7), (-.1, -19.2)], 6.7),):
        run = plan[::-1]
        for a, b in zip(run, run[1:] + run[:1]):
            rubble(k, a, b, DEEP * .5, y1)
        k.prism('8a8168', [(x, z) for x, z in plan], y1 - .4, y1 - .3)
        for a, b in zip(run, run[1:] + run[:1]):
            k.beam('c6b8a4', (a[0], y1, a[1]), (b[0], y1, b[1]), .5, .16, vary=.03)
    k.box('24282a', 2.6, 5.3, -13.6, 2.6, .5, .2, yaw=-1.1)


def concrete(k, a, b, h0, h1, holes=(), thick=.45):
    """Board marked wall with a sloping head, outside on the right of the walk."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    k.push(a[0], 0, a[1], -atan2(b[1] - a[1], b[0] - a[0]))
    us = sorted({0, L, *(L * i / round(L / 3) for i in range(round(L / 3))), *(v for h in holes for v in h[:2])})
    n = 13
    for p, q in zip(us, us[1:]):
        vs = sorted({DEEP, *(i * .42 for i in range(n)), *(v for h in holes for v in h[2:])})
        for r, s in zip(vs, vs[1:] + [None]):
            tp, tq = [h0 + (h1 - h0) * u / L for u in (p, q)]
            if s is not None and s <= min(tp, tq):
                up = (s, s)
            else:
                up = (tp, tq)
            if r >= min(tp, tq) - .02:
                break
            if not any(h[0] - .01 < p and q < h[1] + .01 and h[2] - .01 < r and (9 if s is None else s) < h[3] + .01 for h in holes):
                k.quad(CONCRETE, [(p, r, 0), (q, r, 0), (q, up[1], 0), (p, up[0], 0)], vary=.06,
                       shade=lambda x, y, z, r=r: .88 if y < r + .01 else 1.03)
            if up == (tp, tq):
                break
    k.quad('a3a39c', [(0, h0, 0), (L, h1, 0), (L, h1, -thick), (0, h0, -thick)], vary=.02)
    k.quad(tone(CONCRETE), [(L, DEEP, -thick), (0, DEEP, -thick), (0, h0, -thick), (L, h1, -thick)], vary=.02)
    for x, h, s in ((0, h0, 1), (L, h1, -1)):
        k.quad(CONCRETE, [(x, DEEP, -thick), (x, DEEP, 0), (x, h, 0), (x, h, -thick)][::s])
    return L


def tone(c):
    return '82827c'


CORNER = (10.2, 2.9)
END = (-6.2, 18.0)


def court_walls(k):
    # Wall from the drum to the corner, with the glass door beside the canopy and a small slot.
    a, b = (-.4, -18.3), CORNER
    # Walked from north to south, so that the court lies on the right hand.
    door, slot = (7.4, 10.4, 0, 2.9), (17.6, 19.2, 1.0, 1.5)
    L = concrete(k, a, b, 4.7, 5.0, (door, slot))
    k.quad(LIT, [(7.4, 0, -.3), (10.4, 0, -.3), (10.4, 2.9, -.3), (7.4, 2.9, -.3)], glow=True)
    for i in range(4):
        k.box('8a9294', 7.4 + i, 0, -.2, .1, 2.9, .1)
    k.box('8a9294', 8.9, 2.3, -.2, 3, .1, .1)
    k.quad('1e2224', [(17.6, 1, -.3), (19.2, 1, -.3), (19.2, 1.5, -.3), (17.6, 1.5, -.3)])
    k.pop()
    # Wing whose ribbon window bridges the stream on a corten sill.
    win = (1.6, 10.2, 1.15, 3.3)
    gate = (1.6, 10.2, DEEP, -.02)
    L = concrete(k, CORNER, END, 5.0, 5.9, (win, gate))
    x0, x1 = win[:2]
    n = 8
    for i in range(n):
        p, q = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        lit = i in (4, 5, 6)
        k.quad(LIT if lit else '55686c', [(p, 1.15, -.3), (q, 1.15, -.3), (q, 3.3, -.3), (p, 3.3, -.3)], glow=lit, vary=.1)
    for i in range(n + 1):
        k.box('c7ccca', x0 + (x1 - x0) * i / n, 1.15, -.15, .12, 2.15, .16)
    for y in (1.15, 3.2):
        k.box('c7ccca', (x0 + x1) / 2, y, -.12, x1 - x0, .1, .3, bottom=True)
    k.box(CORTEN, (x0 + x1) / 2, 0, .02, x1 - x0 + .3, 1.12, .12, bottom=True)
    k.quad('17191a', [(x0, DEEP, -.8), (x1, DEEP, -.8), (x1, 0, -.8), (x0, 0, -.8)], vary=0)
    k.quad('5f5f5a', [(x0, 0, -.8), (x1, 0, -.8), (x1, 0, 0), (x0, 0, 0)], vary=0)
    k.pop()


OUTER = [(11.7, -10.5), (13.6, -7), (15.2, .7), (14.6, 10.8), (10.6, 21.6), (4.4, 30), (-3, 36)]


def south_hall(k):
    """Gallery below a planted roof, held on the east by the curved rubble wall with its broad pale head."""
    inner = [(8.9, -9.2), CORNER, END, (-7.4, 30)]
    roof = [(8.9, -9.2), *OUTER[1:], (-7.4, 30), END, CORNER]
    head = lambda x, z: 4.9 if z < 18 else 4.9 - (z - 18) * .13
    k.quad(TURF, [(x, head(x, z) - .35, z) for x, z in roof[::-1]], vary=.03)
    walk = OUTER[::-1]
    fine = []
    for (a, b), (c, d) in zip(walk, walk[1:]):
        m = max(1, round(hypot(c - a, d - b) / 3.4))
        fine += [(a + (c - a) * i / m, b + (d - b) * i / m) for i in range(m)]
    fine.append(walk[-1])
    for a, b in zip(fine, fine[1:]):
        # Outside of the curve is on the right when walked from south to north.
        y = (head(*a) + head(*b)) / 2
        rubble(k, a, b, DEEP, y)
        dx, dz = b[0] - a[0], b[1] - a[1]
        L = hypot(dx, dz)
        s, t = dz / L * 2.9, -dx / L * 2.9
        q = [(a[0], head(*a), a[1]), (b[0], head(*b), b[1]), (b[0] + s, head(*b), b[1] + t), (a[0] + s, head(*a), a[1] + t)]
        k.quad('cfc6b4', q, vary=.05)
        k.quad(MORTAR, [q[3], q[2], (q[2][0], q[2][1] - .5, q[2][2]), (q[3][0], q[3][1] - .5, q[3][2])], vary=.05)
    rubble(k, (-7.4, 30), (-3, 36), DEEP, 3)
    concrete(k, END, (-7.4, 30), 5.9, 3.4)
    k.pop()


def canopy(k):
    # Corten plate on a cluster of white columns, running from the lawn to the glass door.
    k.push(-4.4, 0, -8.2, .24)
    k.box(CORTEN, 0, 3.25, 0, 12.6, .5, 4.4, bottom=True, vary=.02)
    k.box('6b3528', 0, 3.72, 0, 12.8, .1, 4.6)
    for x in (-4.6, -4.0, 1.4, 2.0):
        for z in (-.35, .35):
            k.lathe('e6e6e0', x, z, [(0, .13), (3.25, .13)], 8, caps=(False, False))
    for x in (-5, -1.6, 1.8, 5):
        k.box(LIT, x, 3.21, .9, .34, .05, .34, glow=True, bottom=True)
    k.box('9b8f84', 0, 0, 0, 13.4, .07, 5.2)
    k.pop()


def garden(k):
    # Lawn mound with a boulder bank above the stream, corten screen wall and the grating bridge.
    c = (-3.4, .6)
    ring = [(c[0] + 7.2 * cos(a) * (1.0 if cos(a) < 0 else 1.25), c[1] + 6.2 * sin(a)) for a in [tau * i / 22 for i in range(22)]]
    top = [(c[0] + (x - c[0]) * .8, .75, c[1] + (z - c[1]) * .8) for x, z in ring]
    pts = [(x, -.3, z) for x, z in ring] + top + [(c[0], .95, c[1])]
    n = 22
    k.add('869049', pts, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [(n + i, 2 * n, n + (i + 1) % n) for i in range(n)], smooth=True, vary=.02)
    for i in range(44):
        a = .15 + 2.7 * i / 44
        e = 1.0 + (.13 if i % 2 else 0)
        x, z = c[0] + 7.4 * cos(a) * (1.0 if cos(a) < 0 else 1.2) * e, c[1] + 6.4 * sin(a) * e
        r = k.rng.uniform(.4, .75)
        k.lathe(k.rng.choice(['9a9184', '847d72', 'aba292', '716b61']), x, z, [(-.5, r), (.05 + (.3 if e == 1 else 0), r * .95), (.35 + (.4 if e == 1 else 0), r * .45)], 5, start=k.rng.random() * 6, smooth=False, vary=.1)
    # Stream bed curving round the foot of the bank.
    bed = [(9.5, 5.2), (5.5, 8.6), (-1, 9.6), (-7.5, 8.2), (-12, 4.6), (-15.5, -.5)]
    for (a, b), (d, e) in zip(bed, bed[1:]):
        L = hypot(d - a, e - b)
        s, t = -(e - b) / L * .9, (d - a) / L * .9
        k.quad('4d5a3a', [(a + s, .06, b + t), (d + s, .06, e + t), (d - s, .06, e - t), (a - s, .06, b - t)], vary=.08)
        k.quad('5d7274', [(a + s * .35, .1, b + t * .35), (d + s * .35, .1, e + t * .35), (d - s * .35, .1, e - t * .35), (a - s * .35, .1, b - t * .35)], vary=.05)
    k.push(-19.8, 0, 1.2, .5)
    k.box(CORTEN, 0, -1, .95, 9.6, 3.0, .28, vary=.02)
    k.box('6f7576', 0, .35, 0, 9.6, .1, 1.5)
    k.rail('c9cecd', [(-4.8, .45, -.7), (4.8, .45, -.7)], 1.1, 2.4, (1, .66, .33), .05)
    k.pop()
    # Stepping stones on the visitors' side and low lamps.
    for i in range(40):
        t = i / 40
        x, z = -21 + 17 * t + k.rng.uniform(-.15, .15), 6.8 + 7.4 * t + (i % 4 - 1.5) * .8
        k.box('8b8578', x, .02, z, .95, .07, .66, yaw=-.4 + k.rng.uniform(-.1, .1), vary=.12)
    for x, z in ((-13, 9.6), (-6, 12), (-1, -3.8), (3.6, 1.2)):
        y = .7 if z < 2 else 0
        k.lathe('2f3335', x, z, [(y, .11), (y + .6, .11)], 6, caps=(False, False))
        k.lathe(LIT, x, z, [(y + .6, .1), (y + .72, .1)], 6, glow=True)
    # Outer rubble wall round the drum on the hill side.
    arc = [(-8.7, -28), (-13, -25.4), (-15.6, -20.4), (-16.6, -13.8), (-17, -6.9)]
    for a, b in zip(arc, arc[1:]):
        rubble(k, a, b, -1.5, 2.3)
        rubble(k, (b[0] + .6, b[1]), (a[0] + .6, a[1] + .3), -.5, 2.3)
        k.quad('cfc6b4', [(a[0], 2.3, a[1]), (b[0], 2.3, b[1]), (b[0] + .6, 2.3, b[1]), (a[0] + .6, 2.3, a[1] + .3)], vary=.05)


if __name__ == '__main__':
    kit = Kit('art-yanggu-parksugeun', 19)
    for part in (drum, north_hall, court_walls, south_hall, canopy, garden):
        before = kit.tris()
        part(kit)
        print(part.__name__, kit.tris() - before)
    kit.export()
