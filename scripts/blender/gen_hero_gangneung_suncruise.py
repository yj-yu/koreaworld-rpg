"""Cliff-top hotel at Jeongdongjin in the shape of a cruise ship, about 155 m long.

python3 scripts/blender/gen_hero_gangneung_suncruise.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-suncruise

The bow points to +Z (north-east over the sea) and +X is the port side. The plan follows a
satellite picture, decks and the round lounge follow photographs. Heights are estimates.
"""
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

WHITE, SHADE, NAVY, GREEN, STEEL = 'eeefec', 'c3cacd', '262f58', '4c8f68', '8d999f'
TOP, HALF, STERN = 14.2, 11.6, -78
DARK, LIT = ['2c3f4a', '2c3f4a', '6d8a94', '6d8a94'], ['8d8a78', '8d8a78', 'bdb79d', 'bdb79d']


def half(z, y):
    """Half breadth of the hull: raked flaring bow, round stern."""
    u = max(0, min(1, y / TOP))
    tip = 57 + 19.5 * u ** 1.25
    if z > 22:
        t = min(1, (z - 22) / (tip - 22))
        return HALF * (1 - t ** (1.7 + .8 * u))
    if z < -60:
        t = min(1, (-60 - z) / 18)
        return HALF * (sqrt(max(0, 1 - t * t)) * .82 + .18)
    return HALF


def zspan(u, y):
    v = max(0, min(1, y / TOP))
    return STERN + u * (57 + 19.5 * v ** 1.25 - STERN)


def hull(k):
    rows = [(-1, NAVY), (1.5, NAVY), (1.5, 'd5d9d8'), (7, 'e8eae7'), (12.7, 'f0f1ee'), (12.7, NAVY), (TOP, NAVY)]
    us = [0, .02, .05, .085, .125] + [.125 + .53 * i / 4 for i in range(1, 5)] + [.7, .745, .79, .835, .88, .92, .96, .985, 1]
    for s in (1, -1):
        for (y0, c0), (y1, c1) in zip(rows, rows[1:]):
            if y0 == y1:
                continue
            for a, b in zip(us, us[1:]):
                P = [(zspan(a, y0), y0), (zspan(b, y0), y0), (zspan(b, y1), y1), (zspan(a, y1), y1)]
                k.face([(s * half(z, y), y, z) for z, y in P], [c0, c0, c1, c1], (s, 0, .01))
        for a, b in zip(us, us[1:]):
            za, zb = zspan(a, TOP), zspan(b, TOP)
            k.face([(0, TOP, za), (0, TOP, zb), (s * half(zb, TOP), TOP, zb), (s * half(za, TOP), TOP, za)], '9a8f82' if za > 36 else 'c6c8c2', (0, 1, 0))
            k.beam((s * (half(za, TOP) + .02), TOP + .1, za), (s * (half(zb, TOP) + .02), TOP + .1, zb), .3, .24, 'f4f5f3', ends=False)
    for (y0, c0), (y1, c1) in zip(rows, rows[1:]):
        if y0 != y1:
            a, b = half(STERN, y0), half(STERN, y1)
            k.face([(a, y0, STERN), (-a, y0, STERN), (-b, y1, STERN), (b, y1, STERN)], c0, (0, 0, -1))
    for s in (1, -1):
        # Recessed cabin balconies amidships in three storeys.
        for y in (2, 5.6, 9.2):
            n = 22
            z0, z1 = -36, 26
            p = (z1 - z0) / n
            for i in range(n):
                z = z0 + i * p
                lit = k.rng.random() < .4
                x = s * (HALF + .04)
                k.face([(x, y, z + .3), (x, y, z + p - .3), (x, y + 2.7, z + p - .3), (x, y + 2.7, z + .3)], 'a9b2b4', (s, 0, 0))
                x += s * .03
                k.face([(x, y + .1, z + .55), (x, y + .1, z + p - .55), (x, y + 2.4, z + p - .55), (x, y + 2.4, z + .55)], LIT if lit else DARK, (s, 0, 0), lit)
                k.face([(x + s * .25, y, z + .3), (x + s * .25, y, z + p - .3), (x + s * .25, y + 1, z + p - .3), (x + s * .25, y + 1, z + .3)], ['a9c3c8', 'a9c3c8', 'c4d7da', 'c4d7da'], (s, 0, 0))
            k.box(min(s * HALF, s * (HALF + .4)), max(s * HALF, s * (HALF + .4)), y - .3, y, z0, z1, 'f4f5f3', 'ns')
        for i in range(12):
            z = -36 + i * 62 / 11
            k.box(min(s * HALF, s * (HALF + .36)), max(s * HALF, s * (HALF + .36)), 1.8, 12.4, z - .14, z + .14, 'f4f5f3', 'bt')
        # Small hung balconies at the stern, square windows and portholes toward the bow.
        for y in (2.4, 5.8, 9.4):
            for i in range(8):
                z = -72 + i * 4.6
                a, b = half(z, y), half(z + 1.7, y)
                lit = (i * 3 + int(y)) % 5 < 2
                k.face([(s * (a + .06), y, z), (s * (b + .06), y, z + 1.7), (s * (b + .06), y + 2.2, z + 1.7), (s * (a + .06), y + 2.2, z)], LIT if lit else DARK, (s, 0, 0), lit)
                if y > 3:
                    w = (a + b) / 2
                    k.box(min(s * w, s * (w + .8)), max(s * w, s * (w + .8)), y - .25, y - .1, z - .3, z + 2, 'dfe3e2', '')
                    k.box(min(s * (w + .72), s * (w + .8)), max(s * (w + .72), s * (w + .8)), y - .1, y + .85, z - .3, z + 2, 'b9c2c4', 'bns')
            for i in range(9):
                z = 27.5 + i * (3.4 if y > 3 else 2.7)
                a, b = half(z, y), half(z + 1.5, y)
                if a < 1:
                    continue
                k.face([(s * (a + .07), y + .3, z), (s * (b + .07), y + .3, z + 1.5), (s * (half(z + 1.5, y + 1.7) + .07), y + 1.7, z + 1.5), (s * (half(z, y + 1.7) + .07), y + 1.7, z)],
                       LIT if i % 3 == 0 else DARK, (s, 0, 0), i % 3 == 0)


def pedestal(k):
    """Stone and concrete base. The ground falls steeply under the bow."""
    zs, deep = [-79, -60, -20, 10, 30, 42, 50, 57], [-9, -9, -9, -12, -20, -27, -31, -34]
    for s in (1, -1):
        for (a, da), (b, db) in zip(zip(zs, deep), zip(zs[1:], deep[1:])):
            wa, wb = half(a, 0) + .5, half(b, 0) + .5
            for j in range(4):
                def at(z, w, d, t):
                    return s * (w + 5.5 * t + .5 * sin(z * 1.7 + 9 * t)), -.95 + (d + .95) * t, z + (4 * t if z > 50 else 0)
                t, u = j / 4, (j + 1) / 4
                k.face([at(a, wa, da, t), at(b, wb, db, t), at(b, wb, db, u), at(a, wa, da, u)],
                       ['7d7b6a', '6f705f', '88836f', '74745f'][(j + int(a)) % 4], (s, .3, 0), vary=.08)
            k.face([(s * (wa - .5), -.95, a), (s * (wb - .5), -.95, b), (s * (wb + .1), -.95, b), (s * (wa + .1), -.95, a)], 'a5a094', (0, 1, 0))
    k.face([(-.6, -.95, 57), (.6, -.95, 57), (6, -34, 61), (-6, -34, 61)], '6f705f', (0, 0, 1))


def capsule(z0, z1, w, e0, e1, n=9):
    """Deck plan with rounded ends: e0 aft and e1 forward are the lengths of the curves."""
    out = []
    for i in range(n + 1):
        a = -pi / 2 + pi * i / n
        out.append((w * sin(a), z1 - e1 + e1 * cos(a)))
    for i in range(n + 1):
        a = pi / 2 - pi * i / n
        out.append((w * sin(a), z0 + e0 - e0 * cos(a)))
    return out


def ring(k, plan, y0, y1, color):
    """Side faces only, with an outward normal taken from each edge."""
    for a, b in zip(plan, plan[1:] + plan[:1]):
        k.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], color, outward(*a, *b))


def outward(ax, az, bx, bz):
    # The plans run clockwise seen from above with +Z up the page.
    return -(bz - az), 0, bx - ax


DECKS = [(TOP, 4.0, -74, 50, 11.3), (18.2, 3, -69, 45, 11), (21.2, 3, -63.5, 41, 10.8), (24.2, 3, -57, 37.5, 10.6)]


def decks(k):
    for d, (y, h, z0, z1, w) in enumerate(DECKS):
        wall = capsule(z0 + 2.6, z1 - 2, w - .3, 12, 11)
        lip = capsule(z0, z1, w + .25, 14, 12)
        ring(k, wall, y, y + h - .5, ['d7dbd9', 'e9ebe8'][d % 2])
        # Broad white brim: sloping fascia, soffit and deck surface.
        inner = capsule(z0 + 1.2, z1 - 1, w - .1, 13, 11.5)
        for a, b, c, e in zip(lip, lip[1:] + lip[:1], inner, inner[1:] + inner[:1]):
            o = outward(*a, *b)
            k.face([(c[0], y + h - .55, c[1]), (e[0], y + h - .55, e[1]), (b[0], y + h - .1, b[1]), (a[0], y + h - .1, a[1])], 'bcc3c4', (o[0], -9, o[2]))
            k.face([(a[0], y + h - .1, a[1]), (b[0], y + h - .1, b[1]), (b[0], y + h + .45, b[1]), (a[0], y + h + .45, a[1])], 'f6f7f4', o)
        k.face([(x, y + h, z) for x, z in lip], 'cfd0ca' if d < 3 else GREEN, (0, 1, 0))
        # Rounded end glazing.
        for q, (a, b) in enumerate(zip(wall, wall[1:] + wall[:1])):
            if abs(a[0] - b[0]) < .3 and abs(a[1] - b[1]) > 20 or q in (9,):
                continue
            o = outward(*a, *b)
            m = sqrt(o[0] ** 2 + o[2] ** 2) or 1
            f = [(p[0] + o[0] / m * .05, p[1] + o[2] / m * .05) for p in (a, b)]
            f = [(f[0][0] + (f[1][0] - f[0][0]) * t, f[0][1] + (f[1][1] - f[0][1]) * t) for t in (.07, .93)]
            lit = q % 3 == 0
            k.face([(f[0][0], y + .4, f[0][1]), (f[1][0], y + .4, f[1][1]), (f[1][0], y + h - .8, f[1][1]), (f[0][0], y + h - .8, f[0][1])], LIT if lit else DARK, o, lit)
        # Sides.
        a0, a1 = z0 + 15, z1 - 13.5
        for s in (1, -1):
            x = s * (w - .3)
            if d == 0:
                k.face([(s * (w + .1), y, a0), (s * (w + .1), y, a1), (s * (w + .1), y + h - .4, a1), (s * (w + .1), y + h - .4, a0)], WHITE, (s, 0, 0))
                n = round((a1 - a0) / 1.95)
                for i in range(n):
                    z = a0 + (i + .5) * (a1 - a0) / n
                    pts = []
                    for sy, sg in ((1, 1), (-1, -1)):
                        for t in (0, pi / 3, 2 * pi / 3, pi):
                            pts.append((s * (w + .15), y + 1.85 + sy * (.85 + .45 * sin(t)), z + sg * .45 * cos(t)))
                    k.face(pts, LIT[0] if i % 4 == 1 else '4d6872', (s, 0, 0), i % 4 == 1)
                continue
            n = round((a1 - a0) / 3.3)
            p = (a1 - a0) / n
            for i in range(n + 1):
                z = a0 + i * p
                k.face([(x, y, z), (s * (w + .1), y, z), (s * w, y + h - .5, z), (x, y + h - .5, z)], 'dfe3e1')
                k.face([(s * (w + .1), y, z - .22), (s * (w + .1), y, z + .22), (s * (w + .1), y + h - .5, z + .1), (s * (w + .1), y + h - .5, z - .1)], WHITE, (s, 0, 0))
                if i == n:
                    break
                lit = k.rng.random() < .4
                xx = x + s * .04
                k.face([(xx, y + .1, z + .4), (xx, y + .1, z + p - .4), (xx, y + 2.3, z + p - .4), (xx, y + 2.3, z + .4)], LIT if lit else DARK, (s, 0, 0), lit)
                k.face([(s * (w + .05), y + .4, z + .2), (s * (w + .05), y + .4, z + p - .2), (s * (w + .05), y + 1.2, z + p - .2), (s * (w + .05), y + 1.2, z + .2)],
                       ['a9c3c8', 'a9c3c8', 'c4d7da', 'c4d7da'], (s, 0, 0))
        # Deck rails on the curved ends.
        above = y + h + .45
        for part in (lip[:10], lip[10:]):
            for a, b in zip(part, part[1:]):
                k.beam((a[0], above + .95, a[1]), (b[0], above + .95, b[1]), .07, .07, 'f4f5f3', ends=False)
                k.box(a[0] - .03, a[0] + .03, above, above + .95, a[1] - .03, a[1] + .03, 'f4f5f3', 'bt')


def disc(k, z, y, r, n=28):
    """Round glazed lounge: shallow bowl, leaning glass, thick brim."""
    k.lathe([(r * .38, y), (r * .8, y + 1.6), (r * .93, y + 3.1), (r * .95, y + 4)], WHITE, n, 0, z)
    k.lathe([(r * .38, y + .02), (r * .8, y + 1.55)], 'c9cfcf', n, 0, z)
    for i in range(n):
        a, b = tau * (i + .04) / n, tau * (i + .96) / n
        k.face([(r * .93 * sin(a), y + 4, z + r * .93 * cos(a)), (r * .93 * sin(b), y + 4, z + r * .93 * cos(b)),
                (r * .985 * sin(b), y + 6.1, z + r * .985 * cos(b)), (r * .985 * sin(a), y + 6.1, z + r * .985 * cos(a))],
               ['4a5f66', '4a5f66', '8ba4a8', '8ba4a8'], glow=i % 3 != 1)
    k.lathe([(r * .92, y + 4), (r * .97, y + 6.1)], 'e6e9e7', n, 0, z)
    k.lathe([(r * .97, y + 6.1), (r, y + 6.2), (r, y + 7.5), (r * .94, y + 7.7)], 'f6f7f4', n, 0, z)
    k.lathe([(r * .94, y + 7.7), (r * .42, y + 8.1), (r * .36, y + 9.2), (0, y + 9.2)], '8c9a74', n, 0, z)


def topside(k):
    y = 27.2
    # Bridge deck forward: raised block with a dark window band and the green terrace.
    k.prism(capsule(4, 34, 9.6, 1, 9), y, y + 3.2, WHITE, top=GREEN)
    band = capsule(5, 34.15, 9.7, 1, 9)
    for a, b in zip(band[:10], band[1:10]):
        k.face([(a[0], y + 1.1, a[1]), (b[0], y + 1.1, b[1]), (b[0], y + 2.5, b[1]), (a[0], y + 2.5, a[1])], DARK, outward(*a, *b), True)
    for s in (1, -1):
        for i in range(7):
            k.box(s * 9.6 - .05, s * 9.6 + .05, y + .8, y + 2.4, 6 + i * 2.7, 8.2 + i * 2.7, '4d6872', 'bt', glow=i % 2 == 0)
    k.rail([(-9, y + 3.2, 6), (-9, y + 3.2, 25), (-5, y + 3.2, 32.5), (5, y + 3.2, 32.5), (9, y + 3.2, 25), (9, y + 3.2, 6)], 'f4f5f3', 1, 3.2, 2, .07)
    k.box(-2.4, 2.4, y + 3.2, y + 5.6, 15, 20, 'e9ebe8', 'b')
    k.box(-6, -3.4, y + 3.2, y + 5, 14.4, 18.4, 'd9b98a', 'b')
    # Leaning mast.
    for s in (1, -1):
        k.beam((s * 1.6, y + 5.4, 19), (s * .4, y + 16.5, 11.5), .5, .8, 'e8ebe9')
    for t, w in ((.35, 2.6), (.6, 3.2), (.85, 2.2)):
        yy, z = y + 5.4 + 11.1 * t, 19 - 7.5 * t
        k.box(-w, w, yy, yy + .25, z - .4, z + .4, 'dde2e1', '')
    k.beam((0, y + 16.3, 11.6), (0, y + 19, 10), .14, .14, STEEL)
    # Stem of the tall lounge with navy lines and a stair window toward the sides.
    k.prism([(-5.6, -11), (5.6, -11), (5.6, 5), (-5.6, 5)], y, 34.4, WHITE)
    k.box(-9, 9, y, y + 3.1, -18, 3, 'e9ebe8', 'b', top='c9cbc6')
    for s in (1, -1):
        for yy in (30.9, 32.3, 33.5):
            k.box(s * 5.6 - .06, s * 5.6 + .06, yy, yy + .45, -9.5, 2.5, NAVY, 'bt')
        k.box(s * 5.6 - .1, s * 5.6 + .1, 30.6, 34, -6, -.6, '5d7f8c', 'bt', glow=True)
        for j in range(4):
            k.box(s * 5.6 - .14, s * 5.6 + .14, 30.6, 34, -6 + j * 1.75, -5.86 + j * 1.75, WHITE, 'bt')
        for i in range(5):
            k.box(s * 9 - .05, s * 9 + .05, y + .7, y + 2.5, -17 + i * 3.9, -14.2 + i * 3.9, '4d6872', 'bt', glow=i % 2 == 0)
    disc(k, -2.6, 34, 12.6)
    # Wing plate, mast and pipe above the brim.
    k.box(-1, 1, 43.1, 45.4, -4.8, -2.4, WHITE, 'b')
    k.box(-6.5, 6.5, 45.4, 45.75, -5, -1.6, 'f4f5f3', '')
    k.lathe([(.55, 43), (.55, 47.2), (0, 47.2)], STEEL, 8, 2.4, -1)
    k.beam((0, 45.7, -3), (0, 49, -3), .16, .16, 'e8ebe9')
    # Lower green helideck-like disc over the aft terraces.
    k.lathe([(6.4, y), (6.4, y + 2.6)], 'dfe3e1', 20, 0, -37.9)
    k.lathe([(6.5, y + 2.4), (10.8, y + 2.9), (11, y + 3.1), (11, y + 3.7), (10.6, y + 3.7)], 'f4f5f3', 28, 0, -37.9)
    k.lathe([(10.6, y + 3.7), (0, y + 3.72)], '3f9a68', 28, 0, -37.9)
    for i in range(20):
        a = tau * i / 20
        k.box(6.45 * sin(a) - .5, 6.45 * sin(a) + .5, y + .6, y + 2.2, -37.9 + 6.45 * cos(a) - .5, -37.9 + 6.45 * cos(a) + .5, '5d7f8c', 'bt', glow=i % 3 == 0)
    k.box(-4.5, 4.5, y + 3.7, y + 5.7, -42, -35, 'e9ebe8', 'b')
    k.box(-2.5, 3.5, y + 5.7, y + 6.6, -40.5, -37, 'd3d8d7', 'b')
    k.rail([(8.9 * sin(tau * i / 14), y + 3.7, -37.9 + 8.9 * cos(tau * i / 14)) for i in range(15)], 'f4f5f3', 1, 4, 2, .07)


def bow(k):
    """Pool terrace: a long slab carries the pool out over the stem."""
    k.box(-4.9, 4.9, TOP - .7, TOP + .3, 57, 78, 'e9ebe8', '', top='d9dcd8')
    k.box(-3.6, 3.6, TOP + .3, TOP + .34, 59, 76.4, '3fa3cf', 'b')
    for x0, x1, z0, z1 in ((-4.9, -3.7, 57, 78), (3.7, 4.9, 57, 78), (-3.7, 3.7, 76.5, 78)):
        k.box(x0, x1, TOP + .3, TOP + .75, z0, z1, 'f6f7f4', 'b')
    for i in range(6):
        for s in (1, -1):
            k.box(s * 4.3 - .12, s * 4.3 + .12, TOP + .75, TOP + .95, 60 + i * 2.8, 60.24 + i * 2.8, 'fff0cf', 'b', glow=True)
    for x, z in ((-6, 53.5), (6.2, 51.5), (4.5, 55)):
        k.lathe([(1.9, TOP), (1.9, TOP + .5), (1.5, TOP + .5), (1.5, TOP + .3), (0, TOP + .3)], 'e3e6e4', 12, x, z)
    for s in (1, -1):
        for i in range(5):
            k.box(s * 5.6 - .35, s * 5.6 + .35, TOP + .2, TOP + .5, 41 + i * 2, 42.6 + i * 2, 'dcd6c6', 'b')
        k.rail([(s * (half(z, TOP) - .1), TOP + .2, z) for z in (40, 48, 56)], 'f4f5f3', 1, 4, 2, .07)
        # Slender flood light arms reach out from the rail.
        for z in (18, 52):
            a = half(z, TOP)
            k.beam((s * a, TOP - .2, z), (s * (a + 13), TOP + .4, z), .22, .22, 'e3e6e4')


def gangway(k):
    """Covered bridge over the pond from the garden, landing amidships on the starboard side."""
    z = -10
    k.prism([(-11.4, z - 6), (-11.4, z + 6), (-27, z + 1.8), (-27, z - 1.8)], 3.2, 3.8, 'f4f5f3', bottom='c3cacd')
    k.prism([(-11.6, z - 3.6), (-11.6, z + 3.6), (-18, z + 2.4), (-18, z - 2.4)], -.3, 3.2, WHITE, top='')
    for s in (1, -1):
        k.face([(-11.7, .3, z + s * 3.63), (-17.9, .3, z + s * 2.45), (-17.9, 2.8, z + s * 2.45), (-11.7, 2.8, z + s * 3.63)], LIT, (0, 0, s), True)
        k.rail([(-18, .2, z + s * 1.9), (-46, .2, z + s * 1.9)], 'e3e6e4', 1.05, 4, 2, .07)
        for x in (-22, -26.6):
            k.post(x, z + s * 1.6, .16, .1, 3.2, 'e3e6e4', 6, False)
        for x in (-24, -34, -44):
            k.box(x - .5, x + .5, -9, -.3, z + s * 1.2 - .4, z + s * 1.2 + .4, '8f8a7f', 'bt')
    k.box(-46, -11, -.3, .2, z - 2, z + 2, 'cfcac0', '', top='bdb6aa')
    k.face([(-18.05, .2, z - 1.6), (-18.05, .2, z + 1.6), (-18.05, 2.8, z + 1.6), (-18.05, 2.8, z - 1.6)], ['7d8b90', '7d8b90', 'b9c6c6', 'b9c6c6'], (-1, 0, 0), True)


if __name__ == '__main__':
    kit = Kit('Cliff ship hotel', (.95, .74, .46), .55, .05, 21)
    # The keel stands 14.2 m up in the file, so the cliff base fits the skirt limit. yOff brings it down.
    with kit.at(0, 0, 0, 14.2):
        hull(kit)
        pedestal(kit)
        decks(kit)
        topside(kit)
        bow(kit)
        gangway(kit)
    kit.save('gangneung-suncruise')
