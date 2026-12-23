"""Dojjaebigol Sky Valley skywalk with its four platforms. python3 scripts/blender/gen_hero_sky_donghae_dozzaebigol.py

Map directions: +X east, +Z south, Y above the terrain at the origin. Evidence and estimates are in
contributions/assets/sky-donghae-dozzaebigol.json. edges() and deck() also serve the other Donghae coast generators.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

FRAME = 'e4e8e8'


def edges(path, w):
    """Mitred left and right edges of a walkway given as (x, y, z) points."""
    left, right = [], []
    closed = path[0] == path[-1]
    for i, p in enumerate(path):
        a = path[i - 1] if i else (path[-2] if closed else p)
        b = path[i + 1] if i < len(path) - 1 else (path[1] if closed else p)
        ux, uz = b[0] - a[0], b[2] - a[2]
        n = hypot(ux, uz)
        nx, nz = -uz / n, ux / n
        ww = w(i) if callable(w) else w
        left.append((p[0] - nx * ww / 2, p[1], p[2] - nz * ww / 2))
        right.append((p[0] + nx * ww / 2, p[1], p[2] + nz * ww / 2))
    return left, right


def deck(k, path, w, surface, *, depth=.35, side=FRAME, plank=1.0, under=True, vary=.12):
    left, right = edges(path, w)
    for i in range(len(path) - 1):
        n = max(1, round(hypot(path[i + 1][0] - path[i][0], path[i + 1][2] - path[i][2]) / plank))
        color = surface(i) if callable(surface) else surface

        def at(s, t):
            return tuple(a + (b - a) * t for a, b in zip(s[i], s[i + 1]))
        for j in range(n):
            a, b = j / n, (j + 1) / n
            k.quad(color, [at(left, a), at(right, a), at(right, b), at(left, b)][::-1], vary=vary)
        for s, turn in ((left, 1), (right, -1)):
            p, q = s[i], s[i + 1]
            k.quad(side, [p, q, (q[0], q[1] - depth, q[2]), (p[0], p[1] - depth, p[2])][::turn])
        if under:
            k.quad(side, [(x, y - depth, z) for x, y, z in (left[i], right[i], right[i + 1], left[i + 1])], shade=lambda *_: .7)
    return left, right


def heights():
    """Terrain in decimetres, rows of z and columns of x from -60 to 60, 10 m apart."""
    rows = '''81 60 54 55 62 69 76 82 77 63 45 13 -33/73 48 38 37 43 49 55 58 53 42 23 -8 -51/67 39 24 20 25 31 35 37 34 24 6 -26 -72
67 36 16 9 12 15 17 21 19 10 -8 -44 -93/77 44 22 9 7 6 6 5 1 -9 -30 -69 -121/97 62 37 19 8 3 1 -7 -16 -30 -57 -99 -153
128 91 61 37 18 8 0 -12 -28 -51 -86 -133 -185/161 126 94 66 42 23 4 -16 -40 -71 -115 -168 -222
187 158 126 96 68 40 12 -17 -51 -91 -143 -200 -256/201 175 148 119 88 56 23 -14 -59 -110 -167 -226 -281'''
    return [[int(v) / 10 for v in row.split()] for row in rows.replace('\n', '/').split('/')]


LAND, H = heights(), 15.2
PINK, BLUE, PLANK, RAIL = 'dd9a92', '3f8fc0', ('8d5a44', '96624a'), '33383a'
HUB, TREE, END = (-18.5, -20.7, 7.6), (-2, 15, 5.6), (33.5, 16.5, 5.6)
WEST = [(-55, 16.1, 16), (-51.6, 15.5, 8.6), (-47.4, H, -1.2)]
LEGS = [WEST, [(-46, H, -3.4), (-25, H, -17.2)], [(-16.2, H, -14), (-4.8, H, 10.6)], [(3, H, 15.2), (28.4, H, 14.9)], [(-12.4, H, -25), (3.4, H, -42.6)]]
KNEE = (-47, -2.4, 3.7)


def land(x, z):
    a, b = min(11.999, max(0, (x + 60) / 10)), min(8.999, max(0, (z + 60) / 10))
    i, j, s, t = int(a), int(b), a % 1, b % 1
    return ((LAND[j][i] * (1 - s) + LAND[j][i + 1] * s) * (1 - t) +
            (LAND[j + 1][i] * (1 - s) + LAND[j + 1][i + 1] * s) * t)


LIP = ((.02, .12), (.3, .1), (.46, -.22), (.4, -.6), (.12, -.92), (-.5, -1.05))  # rounded white edge girder: outward, up


def lip(k, side, out):
    """Sweep the edge girder along a deck edge; out is +1 when outward is to the right of travel."""
    pts = []
    for i, p in enumerate(side):
        a, b = side[max(0, i - 1)], side[min(len(side) - 1, i + 1)]
        ux, uz = b[0] - a[0], b[2] - a[2]
        n = hypot(ux, uz)
        nx, nz = -uz / n * out, ux / n * out
        pts += [(p[0] + nx * o, p[1] + u, p[2] + nz * o) for o, u in LIP]
    m = len(LIP)
    faces = [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(len(side) - 1) for j in range(m - 1)]
    k.add('eef1f1', pts, [f if out < 0 else f[::-1] for f in faces], smooth=True, vary=.02, shade=lambda x, y, z: 1)


def fence(k, path, gap=2.4):
    """Black rail on flat posts that lean out a little, with a bottom rail."""
    for a, b in zip(path, path[1:]):
        for r in (1.15, .62, .16):
            k.beam(RAIL, (a[0], a[1] + r, a[2]), (b[0], b[1] + r, b[2]), .05, .05 if r < 1 else .07, ends=False)
        n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / gap))
        for i in range(n):
            p = [u + (v - u) * i / n for u, v in zip(a, b)]
            k.beam(RAIL, (p[0], p[1] - .1, p[2]), (p[0], p[1] + 1.18, p[2]), .05, .13, ends=False)


def planks(k, left, right, pitch=1.1):
    for i in range(len(left) - 1):
        n = max(1, round(hypot(left[i + 1][0] - left[i][0], left[i + 1][2] - left[i][2]) / pitch))
        at = lambda s, t: tuple(a + (b - a) * t for a, b in zip(s[i], s[i + 1]))
        for j in range(n):
            a, b = j / n, (j + 1) / n
            k.quad(PLANK[j % 2], [at(left, b), at(right, b), at(right, a), at(left, a)], vary=.06)
        k.quad('c9cfd0', [(x, y - 1.04, z) for x, y, z in (left[i], right[i], right[i + 1], left[i + 1])], shade=lambda *_: .75)


def walks(k):
    for leg in LEGS:
        left, right = edges(leg, 3.5)
        planks(k, left, right)
        for s, out in ((left, -1), (right, 1)):
            lip(k, s, out)
            fence(k, s)
    k.quad('b9ad9b', [(x, land(x, z) + .22, z) for x, z in ((-58.4, 23), (-54.4, 23), (-53.2, 15.4), (-56.8, 16.6))])


def gaps(x, z, r, tip=False):
    """Angles where a walkway meets a round platform."""
    out = []
    for leg in LEGS:
        for p, q in ((leg[0], leg[1]), (leg[-1], leg[-2])):
            if hypot(p[0] - x, p[2] - z) < r + 1.2:
                out.append(atan2(q[2] - z, q[0] - x))
    return [(a, 1.85 / r) for a in out] + ([(-.02, .72)] if tip else [])


def platform(k, x, z, r, n=36, tip=False):
    closed = gaps(x, z, r, tip)
    open_ = lambda a: all(abs((a - b + pi) % tau - pi) > w for b, w in closed)
    ang = [tau * i / n for i in range(n + 1)]
    at = lambda t, q, y=H: (x + q * cos(t), y, z + q * sin(t))
    for i in range(n):
        a, b = ang[i], ang[i + 1]
        k.quad(PLANK[i % 2], [at(a, .1), at(b, .1), at(b, r), at(a, r)], vary=.06)
        if open_((a + b) / 2):
            lip(k, [at(a, r), at(b, r)], -1)
            fence(k, [at(a, r - .05), at(b, r - .05)])
    k.lathe('b9c1c3', x, z, [(H - 1.7, r * .45), (H - 1.04, r - .5)], 24, caps=(True, False), smooth=False, shade=lambda *_: .75)


def column(k, x, z, r, head=H - 1.1):
    foot = land(x, z)
    k.lathe('b5b3ac', x, z, [(foot - 2, r + .9), (foot + .35, r + .9)], 16, smooth=False)
    k.lathe('eceff0', x, z, [(foot, r), (head - 1.2, r), (head - 1.15, r * 1.12), (head - .8, r * 1.12), (head, r * 1.5)], 16, caps=(False, False))


def lift(k):
    """Glazed lift tower through the hub, its blue disc roof and the tube slide winding down it."""
    x, z = HUB[0] + 1.8, HUB[1] - .6
    foot = land(x, z)
    k.box('b5b3ac', x, foot - 2.5, z, 6, 2.9, 6)
    k.box('c3cbce', x, foot, z, 4, H - 1 - foot, 4, vary=.02)
    for s in (-1, 1):
        k.box('8fb0ba', x + s * 2.0, foot + .4, z, .12, H - 1.6 - foot, 1.5)
        k.box('8fb0ba', x, foot + .4, z + s * 2.0, 1.5, H - 1.6 - foot, .12)
    for i in range(1, 6):
        k.box('eceff0', x, foot + (H - foot) * i / 6 - .5, z, 4.2, .22, 4.2, bottom=True)
    k.box('eceff0', x, H, z, 4, 3.1, 4)
    for s in (-1, 1):
        k.quad('ffdca0', [(x + s * 2.03, H + .3, z + s * 1.4), (x + s * 2.03, H + .3, z - s * 1.4), (x + s * 2.03, H + 2.5, z - s * 1.4), (x + s * 2.03, H + 2.5, z + s * 1.4)], glow=True)
        k.quad(GLASS, [(x - s * 1.4, H + .3, z + s * 2.03), (x + s * 1.4, H + .3, z + s * 2.03), (x + s * 1.4, H + 2.5, z + s * 2.03), (x - s * 1.4, H + 2.5, z + s * 2.03)])
    k.lathe('58a5cf', x, z, [(H + 3.05, 3.9), (H + 3.2, 4.3), (H + 3.5, 4.3), (H + 3.75, 3.6), (H + 3.9, 1.2)], 32, caps=(True, True))
    k.lathe('eceff0', x, z, [(H + 3.88, 1.2), (H + 4.3, 1.1)], 16)
    top, low, n = H - 2, land(x + 6, z + 4) + 1, 36
    path = [(x + 4.4 * cos(2.6 * tau * i / n), top - (top - low) * i / n, z + 4.4 * sin(2.6 * tau * i / n)) for i in range(n + 1)]
    k.tube('9aa4a8', path + [(path[-1][0] - 1.6, low - .3, path[-1][2] + 2.2)], .52, 7, vary=.02)
    for i in range(5, n, 8):
        p = path[i]
        k.beam(STEEL, p, (x + (p[0] - x) * .45, p[1] - .5, z + (p[2] - z) * .45), .14, .14, ends=False)


def wire_tree(k):
    """Funnel of crossing steel tubes over a bundle of upright bars."""
    x, z, _ = TREE
    y = H
    for i in range(14):
        a = tau * i / 14
        k.beam('8e999d', (x + .62 * cos(a), y, z + .62 * sin(a)), (x + .62 * cos(a), y + 2.2, z + .62 * sin(a)), .09, .09, ends=False)
    for turn in (-1, 1):
        for i in range(13):
            pts = []
            for q, r, h in ((0, .62, 2.1), (.25, .8, 3), (.55, 1.55, 3.9), (.85, 2.45, 4.6), (1.1, 2.75, 5.2), (1.35, 2.3, 5.55)):
                a = tau * i / 13 + turn * q * .85
                pts.append((x + r * cos(a), y + h, z + r * sin(a)))
            for a, b in zip(pts, pts[1:]):
                k.beam('9aa5a9', a, b, .06, .06, ends=False)
    k.tube('9aa5a9', [(x + 2.3 * cos(tau * i / 20), y + 5.55, z + 2.3 * sin(tau * i / 20)) for i in range(21)], .05, 4)
    k.lathe('ffe0a8', x, z, [(y + .02, .95), (y + .09, .9)], 16, glow=True)


def horn(k, spine):
    """Flat tapering blade: (along z, up, breadth)."""
    pts = []
    for i, (u, v, w) in enumerate(spine):
        a, b = spine[max(0, i - 1)], spine[min(len(spine) - 1, i + 1)]
        n = hypot(b[0] - a[0], b[1] - a[1])
        nu, nv = (b[1] - a[1]) / n * w / 2, -(b[0] - a[0]) / n * w / 2
        pts += [(-.17, v + nv, u + nu), (.17, v + nv, u + nu), (.17, v - nv, u - nu), (-.17, v - nv, u - nu)]
    for i in range(len(spine) - 1):
        k.add(BLUE, pts[4 * i:4 * i + 8], [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], convex=True, vary=.03)


def lookout(k):
    """Pink arches, glass tip and the blue gate over the drop to the sea."""
    x, z, r = END
    k.push(x, H, z, -.06)
    edge = [(3.6, 0, -4.3), (9.6, 0, -2.6), (11.9, 0, -.9), (11.9, 0, 1.7), (9.6, 0, 3.4), (3.6, 0, 4.3)]
    glass = [(3.7, .03, -4.2), (4.9, .03, -2.7), (5.6, .03, 0), (4.9, .03, 2.7), (3.7, .03, 4.2)] + [(a, .03, b) for a, _, b in edge[::-1][1:-1]]
    k.add('6fb3bd', glass, [tuple(range(len(glass)))], vary=0)
    k.quad('c9cfd0', [(a, -1.04, b) for a, _, b in edge], shade=lambda *_: .75)
    for a in (6.6, 8.6, 10.6):
        b = 3.75 - (a - 3.6) * .2
        k.beam('e6eaea', (a, .04, -b), (a, .04, b), .09, .05, ends=False)
    for s in (-1.1, 1.1):
        k.beam('e6eaea', (5.4, .04, s), (11.8, .04, s * .9), .09, .05, ends=False)
    lip(k, edge, 1)
    fence(k, edge)
    k.push(9.2, 0, .3)
    horn(k, [(2.2, 0, .95), (2.45, 1.2, .85), (2.3, 2.6, .62), (1.75, 3.7, .42), (1.25, 4.2, .16)])
    horn(k, [(-2.2, 0, 1), (-2.45, 1.4, .92), (-2.35, 3, .74), (-1.75, 4.6, .56), (-.95, 5.7, .34), (-.45, 6.4, .06)])
    k.box('d9c08a', 0, 4, -.05, .14, .3, 3.5, bottom=True)
    k.box('ffe3b0', 0, 3.95, -.05, .2, .06, 3.4, bottom=True, glow=True)
    k.pop()
    for a, b, q, t in ((-.9, .35, 2.5, .2), (-.35, .05, 2.5, .2), (1.1, 0, 1.45, .15)):
        k.tube(PINK, [(a + b * (1 - sin(pi * i / 12)), q * 1.12 * sin(pi * i / 12) - .1, q * cos(pi * i / 12)) for i in range(13)], t, 7, vary=.02)
    for a in range(6):
        t = tau * a / 6
        k.lathe('ffe2b0', 3.1 * cos(t) - .4, 3.1 * sin(t), [(.02, .13), (.06, .11)], 6, glow=True)
    k.pop()


def hillside(k):
    """Timber frame and stair at the inland end, the brown deck on the slope and two coloured play bridges."""
    x, z = 3.6, -45.6
    foot, top = land(x, z), H + 2.8
    for a in (-2.4, 0, 2.4):
        for b in (-2.4, 2.4):
            k.box('6d4636', x + a, foot - 1.2, z + b, .26, top - foot + 1.2, .26)
    for i in range(5):
        y = foot + 2.4 + (top - foot - 2.4) * i / 4
        for b in (-2.4, 2.4):
            k.beam('6d4636', (x - 2.6, y, z + b), (x + 2.6, y, z + b), .2, .24)
            k.beam('6d4636', (x + b, y, z - 2.6), (x + b, y, z + 2.6), .2, .24)
    k.box(PLANK[0], x, H - .22, z, 5, .22, 5.2, bottom=True)
    a, b, n = (x + 2.5, H, z + .6), (20, land(20, -37) + .5, -37), 38
    ux, uz = b[0] - a[0], b[2] - a[2]
    d = hypot(ux, uz)
    px, pz = -uz / d * .85, ux / d * .85
    for i in range(n):
        s, t = i / n, (i + 1) / n
        y0, y1 = a[1] + (b[1] - a[1]) * s, a[1] + (b[1] - a[1]) * t
        p, q = (a[0] + ux * s, a[2] + uz * s), (a[0] + ux * t, a[2] + uz * t)
        k.quad(PLANK[i % 2], [(p[0] - px, y1, p[1] - pz), (p[0] + px, y1, p[1] + pz), (q[0] + px, y1, q[1] + pz), (q[0] - px, y1, q[1] - pz)])
        k.quad('6d4636', [(p[0] - px, y0, p[1] - pz), (p[0] + px, y0, p[1] + pz), (p[0] + px, y1, p[1] + pz), (p[0] - px, y1, p[1] - pz)])
    for s in (-1, 1):
        p, q = (a[0] + px * s, a[1] - .2, a[2] + pz * s), (b[0] + px * s, b[1] - .2, b[2] + pz * s)
        k.beam('6d4636', p, q, .12, .4)
        fence(k, [(p[0], p[1] + .2, p[2]), (q[0], q[1] + .2, q[2])], 2.6)
    for t in (.35, .68):
        cx, cz, y = a[0] + ux * t, a[2] + uz * t, a[1] + (b[1] - a[1]) * t
        for s in (-1, 1):
            k.box('6d4636', cx + px * s, land(cx, cz) - 1, cz + pz * s, .2, y - land(cx, cz) + .7, .2)
    path = [(20, -41), (21.5, -35), (24.5, -31), (31, -28.8), (40, -28.4), (50, -28.6)]
    path = [(u, max(land(u, v), land(u, v - 2.5), land(u, v + 2.5)) + .3, v) for u, v in path]
    left, right = edges(path, 4.6)
    for i in range(len(path) - 1):
        for j in range(4):
            at = lambda s, t: tuple(p + (q - p) * t for p, q in zip(s[i], s[i + 1]))
            k.quad(PLANK[j % 2], [at(left, j / 4 + .25), at(right, j / 4 + .25), at(right, j / 4), at(left, j / 4)])
        for s, turn in ((left, 1), (right, -1)):
            p, q = s[i], s[i + 1]
            k.quad('6d4636', [p, q, (q[0], q[1] - 1.6, q[2]), (p[0], p[1] - 1.6, p[2])][::turn])
    fence(k, right)
    for a, b, c, up in (((9, -22.6), (25, -22.6), 'c5432f', 3.2), ((4.6, -19), (14.5, -15.8), 'd9a92c', 1.9)):
        ya = yb = max(land(*a), land(*b)) + up
        k.beam(c, (a[0], ya, a[1]), (b[0], yb, b[1]), 1.5, .3)
        for s in (-.7, .7):
            fence(k, [(a[0], ya + .1, a[1] + s), (b[0], yb + .1, b[1] + s)], 3)
        for t in (.06, .94):
            u, v = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            for s in (-.6, .6):
                k.box(c, u, land(u, v) - 1, v + s, .22, ya - land(u, v) + 1, .22)


def build():
    k = Kit('sky-donghae-dozzaebigol', 5)
    walks(k)
    platform(k, *KNEE, 14)
    platform(k, *HUB, 26)
    platform(k, *TREE, 20)
    platform(k, *END, 20, True)
    for x, z, r in ((-47, -2.4, .55), (-2.6, 17.6, .85), (1, 18.6, .5), (32.8, 18.6, .85), (3.4, -39.6, .5)):
        column(k, x, z, r)
    for part in (lift, wire_tree, lookout, hillside):
        part(k)
    return k


if __name__ == '__main__':
    build().export()
