"""Cliff-top hotel at Jeongdongjin in the shape of a cruise ship, 165 m long and 45 m high.

python3 scripts/blender/gen_hero_gangneung_suncruise.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-suncruise

The bow points to +Z and +X is the port side. Deck count, windows and fittings are estimates.
"""
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, mix, tint  # noqa: E402

WHITE, SHADE, NAVY, TEAK, STEEL = 'eceeec', 'c3cacd', '27477a', 'a57f58', '8d999f'
MAIN = 14.0     # hull top
HALF = 10.4


def half(z, y):
    """Half breadth of the hull. The stem rakes forward and the bow flares with height."""
    u = max(0, min(1, y / MAIN))
    tip = 71 + 11.5 * u ** 1.3
    full = 30 + 4 * u
    if z > full:
        t = min(1, (z - full) / (tip - full))
        return HALF * max(0, 1 - t ** (1.55 + .75 * u)) ** (1.12 - .3 * u)
    if z < -62:
        t = min(1, (-62 - z) / 20)
        return HALF * (1 - (.22 + .16 * (1 - u)) * t * t)
    return HALF


def zspan(u, y):
    """Map u in 0..1 to z, so rows meet at the raked stem."""
    v = max(0, min(1, y / MAIN))
    return -81 - 1.2 * v + u * (152 + 1.2 * v + 11.5 * v ** 1.3)


def hull(k):
    rows = [(-1, 'b6bcbd'), (.8, 'c9cfd0'), (3.2, 'dfe3e2'), (3.9, NAVY), (4.5, 'e4e7e6'), (8, WHITE), (11.4, WHITE), (MAIN, 'f4f5f3'), (15.1, 'f6f7f5')]
    us = [0, .04, .08, .13] + [.13 + .565 * i / 9 for i in range(1, 10)] + [.73, .765, .8, .835, .87, .9, .93, .955, .98, 1]
    for s in (1, -1):
        for (y0, c0), (y1, c1) in zip(rows, rows[1:]):
            if y1 == 15.1:
                c0 = 'dfe3e2'
            for a, b in zip(us, us[1:]):
                if y1 == 15.1 and b < .72:
                    continue
                p = [(zspan(a, y0), y0), (zspan(b, y0), y0), (zspan(b, y1), y1), (zspan(a, y1), y1)]
                pts = [(s * half(z, y), y, z) for z, y in p]
                band = NAVY if c0 == NAVY else None
                k.face(pts, [band or c0, band or c0, band or c1, band or c1] if c1 != NAVY else [c0] * 4, (s, 0, .01))
    # Transom, stern galleries and the inside of the bulwark.
    for (y0, c0), (y1, c1) in zip(rows[:-1], rows[1:-1]):
        z0, z1 = zspan(0, y0), zspan(0, y1)
        a, b = half(z0, y0), half(z1, y1)
        k.face([(a, y0, z0), (-a, y0, z0), (-b, y1, z1), (b, y1, z1)], NAVY if c0 == NAVY else c0, (0, 0, -1))
    for s in (1, -1):
        for a, b in zip(us, us[1:]):
            if b < .72:
                continue
            za, zb = zspan(a, 14.5), zspan(b, 14.5)
            k.face([(s * (half(za, 14) - .25), MAIN, za - .1), (s * (half(zb, 14) - .25), MAIN, zb - .1),
                    (s * (half(zb, 14) - .25), 15.1, zb - .1), (s * (half(za, 14) - .25), 15.1, za - .1)], SHADE, (-s, 0, 0))
            k.beam((s * (half(za, 14) - .1), 15.16, za), (s * (half(zb, 14) - .1), 15.16, zb), .4, .14, TEAK, ends=False)
    # Weather deck in strips.
    zs = [zspan(u, MAIN) for u in us]
    for a, b in zip(zs, zs[1:]):
        w, v = half(a, MAIN), half(b, MAIN)
        k.face([(-w, MAIN, a), (w, MAIN, a), (v, MAIN, b), (-v, MAIN, b)], 'a88a66' if b > 32 else 'aab0b0', (0, 1, 0), vary=.05)

    # Three rows of cabin windows, real reveals on the lower public deck.
    for s in (1, -1):
        for row, (y, h, w, pitch, start, end) in enumerate(((1.0, 1.9, 2.5, 3.9, -72, 36), (5.6, 1.35, 1.5, 2.95, -76, 52), (8.9, 1.35, 1.5, 2.95, -76, 56),
                                                            (11.7, 1.2, 1.5, 2.95, -76, 60))):
            n = int((end - start) / pitch)
            for i in range(n):
                z = start + i * pitch
                p, q = half(z, y + h / 2), half(z + w, y + h / 2)
                off = .07
                fr = [(s * (p + off), y - .12, z - .12), (s * (q + off), y - .12, z + w + .12), (s * (q + off), y + h + .12, z + w + .12), (s * (p + off), y + h + .12, z - .12)]
                gl = [(s * (p + off + .03), y, z), (s * (q + off + .03), y, z + w), (s * (q + off + .03), y + h, z + w), (s * (p + off + .03), y + h, z)]
                k.face(fr, 'aeb8bc' if row else '8a969b', (s, 0, 0))
                lit = k.rng.random() < (.85 if row == 0 else .42)
                k.face(gl, ['27394a', '27394a', '5b7a90', '5b7a90'] if not lit else ['7d8b90', '7d8b90', 'a9b6b6', 'a9b6b6'], (s, 0, 0), lit)
        # Rubbing strakes and the anchor pocket.
        for y in (4.7, 8.15):
            for a, b in zip(us[2:-3], us[3:-2]):
                za, zb = zspan(a, y), zspan(b, y)
                k.beam((s * (half(za, y) + .04), y, za), (s * (half(zb, y) + .04), y, zb), .16, .14, SHADE, ends=False)
        z = 65.5
        w = half(z, 9.4)
        with k.at(s * w, z, s * (pi / 2 - .52), 0):
            k.box(-.95, .95, 8.4, 10.3, -.4, .12, '3a4650', '')
            k.box(-.12, .12, 8.5, 10.1, .12, .3, '20262b', '')
            k.box(-.7, .7, 8.5, 8.75, .12, .32, '20262b', '')
        for i in range(5):
            z = -69 + i * 26
            k.box(s * HALF - .06, s * HALF + .06, .2, 3, z - .06, z + .06, SHADE, 'b')


def pedestal(k):
    """Stone and concrete base. The ground falls about 35 m under the bow."""
    zs = [-83, -60, -20, 10, 30, 44, 56, 66, 74]
    deep = [-9, -9, -11, -14, -20, -26, -30, -33, -34]
    for s in (1, -1):
        for (a, da), (b, db) in zip(zip(zs, deep), zip(zs[1:], deep[1:])):
            wa, wb = half(a, 0) + .5, half(b, 0) + .5
            n = 5
            for j in range(n):
                def at(z, w, d, t):
                    y = -.95 + (d + .95) * t
                    return s * (w + 5.5 * t + .5 * sin(z * 1.7 + 9 * t)), y, z + (3 * t if z > 60 else 0)
                t, u = j / n, (j + 1) / n
                k.face([at(a, wa, da, t), at(b, wb, db, t), at(b, wb, db, u), at(a, wa, da, u)],
                       ['8f8a7f', '7e7a70', '99948a', '868075'][(j + int(a)) % 4], (s, .3, 0), vary=.08)
        for a, b in zip(zs, zs[1:]):
            wa, wb = half(a, 0), half(b, 0)
            k.face([(s * (wa - .5), -.95, a), (s * (wb - .5), -.95, b), (s * (wb + 1.2), -.95, b), (s * (wa + 1.2), -.95, a)], 'a5a094', (0, 1, 0))
    k.face([(-3, -.95, 74), (3, -.95, 74), (8.5, -34, 77), (-8.5, -34, 77)], '7e7a70', (0, 0, 1))
    k.face([(-10, -.95, -83), (10, -.95, -83), (14, -9, -83), (-14, -9, -83)], '8f8a7f', (0, 0, -1))


def cabins(k):
    """Six balcony decks. Each is a slab, dividers, railing, door and room light."""
    decks = [(14.0, -70, 40), (17.0, -67, 38.5), (20.0, -64, 36), (23.0, -60, 33), (26.0, -56, 30), (29.0, -50, 27)]
    for level, (y, z0, z1) in enumerate(decks):
        w = 9.3 - .12 * level
        inner = w - 1.45
        h = 3.0
        n = round((z1 - z0 - 6) / 4.6)
        a0, step = z0 + 3, (z1 - z0 - 6) / n
        k.box(-w - .12, w + .12, y + h - .26, y + h, z0 - .5, z1 + .5, 'f3f4f2', '', top='b8bdba')
        for s in (1, -1):
            k.face([(s * inner, y, a0), (s * inner, y, z1 - 3), (s * inner, y + h - .26, z1 - 3), (s * inner, y + h - .26, a0)],
                   ['9aa3a6', '9aa3a6', '7e888c', '7e888c'], (s, 0, 0))
            k.face([(s * inner, y + .02, a0), (s * inner, y + .02, z1 - 3), (s * w, y + .02, z1 - 3), (s * w, y + .02, a0)], '8c8f8a', (0, 1, 0))
            for i in range(n + 1):
                z = a0 + i * step
                k.face([(s * inner, y, z - .07), (s * w, y, z - .07), (s * w, y + h - .26, z - .07), (s * inner, y + h - .26, z - .07)], 'd3d8d7', (0, 0, -1))
                k.face([(s * inner, y, z + .07), (s * w, y, z + .07), (s * w, y + h - .26, z + .07), (s * inner, y + h - .26, z + .07)], 'dfe3e1', (0, 0, 1))
                k.face([(s * w, y, z - .07), (s * w, y, z + .07), (s * w, y + h - .26, z + .07), (s * w, y + h - .26, z - .07)], WHITE, (s, 0, 0))
                if i == n:
                    break
                lit = k.rng.random() < .45
                d = z + .5
                k.face([(s * (inner + .05), y + .06, d), (s * (inner + .05), y + .06, d + 2.7), (s * (inner + .05), y + 2.4, d + 2.7), (s * (inner + .05), y + 2.4, d)],
                       ['86908f', '86908f', 'aeb6b2', 'aeb6b2'] if lit else ['2a3a47', '2a3a47', '516a7c', '516a7c'], (s, 0, 0), lit)
                k.face([(s * (w + .02), y + .1, z + .07), (s * (w + .02), y + .1, z + step - .07), (s * (w + .02), y + .98, z + step - .07), (s * (w + .02), y + .98, z + .07)],
                       ['7f9cac', '7f9cac', 'a9c0ca', 'a9c0ca'], (s, 0, 0))
                k.beam((s * w, y + 1.04, z), (s * w, y + 1.04, z + step), .12, .09, 'f4f5f3', ends=False)
            # Solid ends of each deck with portholes.
            for a, b in ((z0, a0), (z1 - 3, z1)):
                k.box(min(s * w, s * (w - 3)), max(s * w, s * (w - 3)), y, y + h - .26, a, b, WHITE, 'bt')
                k.box(s * w - .05, s * w + .05, y + .9, y + 1.9, (a + b) / 2 - .6, (a + b) / 2 + .6, '3f5669', 'bt')
        # Front and stern faces with raking glass.
        for z, s in ((z1, 1), (z0, -1)):
            k.face([(-w, y, z), (w, y, z), (w, y + h - .26, z), (-w, y + h - .26, z)], WHITE, (0, 0, s))
            m = 8
            for i in range(m):
                a = -w + .5 + i * (2 * w - 1) / m
                b = a + (2 * w - 1) / m - .3
                k.face([(a, y + .75, z + s * .05), (b, y + .75, z + s * .05), (b, y + 2.35, z + s * .05), (a, y + 2.35, z + s * .05)],
                       ['3b5263', '3b5263', '6f8ea1', '6f8ea1'], (0, 0, s), (i + level) % 3 == 0)
        if level:
            pz0, pz1 = decks[level - 1][1], decks[level - 1][2]
            for a, b in ((z1 + .5, pz1 + .3), (pz0 - .3, z0 - .5)):
                if b - a > .8:
                    e = b if a > 0 else a
                    k.rail([(-w, y, e), (w, y, e)], 'eef0ee', 1.05, 2.2, 3, .07)
    return decks


def bridge(k):
    # Wheelhouse with wings and a continuous dark window band.
    y, z = 32.0, 24
    plan = [(-11.6, z - 4), (-11.6, z), (-8, z + 1.5), (-4, z + 3.6), (4, z + 3.6), (8, z + 1.5), (11.6, z), (11.6, z - 4)]
    k.prism(plan, y, y + 3.1, WHITE, top='b8bdba', bottom=SHADE)
    band = [(a * 1.006, b + .06) for a, b in plan]
    for (ax, az), (bx, bz) in zip(band[1:-1], band[2:-1]):
        m = max(2, round(sqrt((ax - bx) ** 2 + (az - bz) ** 2) / 1.5))
        for i in range(m):
            t, u = (i + .06) / m, (i + .94) / m
            p, q = (ax + (bx - ax) * t, az + (bz - az) * t), (ax + (bx - ax) * u, az + (bz - az) * u)
            k.face([(p[0], y + 1.2, p[1]), (q[0], y + 1.2, q[1]), (q[0], y + 2.6, q[1]), (p[0], y + 2.6, p[1])],
                   ['20303d', '20303d', '4b667a', '4b667a'], (0, 0, 1), i % 2 == 0)
    k.prism([(a * 1.03, b + .35 if b > z - 4 else b) for a, b in plan], y + 3.1, y + 3.35, 'f4f5f3', bottom=SHADE)
    # Sun deck block behind it, pool and glazed wind screens.
    k.box(-7.6, 7.6, 32, 35, -38, 20, WHITE, 'b', top='a88a66')
    for s in (1, -1):
        for i in range(17):
            a = -36.5 + i * 3.3
            k.box(s * 7.6 - .05, s * 7.6 + .05, 32.8, 34.3, a, a + 2.5, '5b7688', 'bt', glow=i % 3 == 0)
        k.rail([(s * 7.5, 35, -24), (s * 7.5, 35, 20)], 'eef0ee', 1.15, 2.6, 3, .07)
        k.rail([(s * 8.7, 32, -49), (s * 8.7, 32, 20)], 'eef0ee', 1.1, 3, 3, .07)
    k.box(-4, 4, 35, 35.6, 2, 13, 'e4e4dc', 'b')
    k.box(-3.4, 3.4, 35.6, 35.64, 2.6, 12.4, '4ba3bd', 'b')
    for i in range(6):
        for s in (1, -1):
            k.box(s * 5.8 - .35, s * 5.8 + .35, 35.25, 35.38, 1.5 + i * 2.1, 3.1 + i * 2.1, 'dfe6ea', '')
    # Radar mast.
    k.prism([(-1.1, 17), (1.1, 17), (1.1, 19.4), (-1.1, 19.4)], 35, 37.4, WHITE)
    for s in (1, -1):
        k.beam((s * 1.0, 37.3, 18.2), (s * .35, 43.6, 17.3), .3, .4, 'e2e6e5')
    for y, w in ((39.2, 2.6), (41.2, 2), (43.2, 1.4)):
        k.box(-w, w, y, y + .16, 17.4, 18.2, 'e2e6e5', '')
        k.box(-w * .8, w * .8, y + .4, y + .62, 18, 18.25, 'cfd5d6', '')
    k.beam((0, 43.3, 17.6), (0, 45.5, 17.6), .1, .1, STEEL)
    k.lathe([(0, 37.4), (.8, 37.6), (1, 38.3), (.8, 39), (0, 39.2)], 'f2f3f1', 10, 0, 20.6)


def funnel(k):
    """Raked funnel with the revolving sky lounge wrapped around it."""
    zc = -30
    def sec(y, w, l, shift):
        return [(w * cos(a) * (1 if abs(cos(a)) < .6 else .95), y, zc + shift + l * sin(a)) for a in [tau * i / 16 for i in range(16)]]
    prof = [(35, 3.6, 7.6, 0), (37.2, 3.4, 7.2, -.6), (41.6, 3.1, 6.2, -1.9), (42.2, 3.1, 6.1, -2.1), (43.2, 3.0, 5.9, -2.4), (44.6, 2.8, 5.5, -2.8)]
    cols = [WHITE, WHITE, WHITE, NAVY, NAVY]
    for p, q, c in zip(prof, prof[1:], cols):
        a, b = sec(*p), sec(*q)
        for i in range(16):
            j = (i + 1) % 16
            k.face([a[i], a[j], b[j], b[i]], c, (a[i][0] + a[j][0], 0, a[i][2] + a[j][2] - 2 * zc - 2 * p[3]))
    k.face(sec(44.55, 2.7, 5.3, -2.8), '2b3136', (0, 1, 0))
    for z in (-36, -33.5, -31):
        k.post(0, z, .55, 44.4, 45, '3a4146', 8)
    # Lounge: soffit cone, tilted glass ring, roof brim.
    n = 32
    zc2 = zc - 1
    k.lathe([(4.2, 36.4), (8.3, 38.1), (8.5, 38.5)], 'd5dada', n, 0, zc2)
    for i in range(n):
        a, b = tau * (i + .04) / n, tau * (i + .96) / n
        k.face([(8.35 * sin(a), 38.5, zc2 + 8.35 * cos(a)), (8.35 * sin(b), 38.5, zc2 + 8.35 * cos(b)),
                (8.85 * sin(b), 40.6, zc2 + 8.85 * cos(b)), (8.85 * sin(a), 40.6, zc2 + 8.85 * cos(a))],
               ['4a6376', '4a6376', '88a5b4', '88a5b4'], glow=i % 4 != 1)
    k.lathe([(8.2, 38.5), (8.7, 40.6)], 'e6e9e7', n, 0, zc2)
    k.lathe([(8.7, 40.6), (9.5, 40.75), (9.5, 41.05), (3, 41.7)], 'f4f5f3', n, 0, zc2)
    for i in range(8):
        a = tau * i / 8 + .2
        k.beam((3.4 * sin(a), 35.1, zc2 + 5 * cos(a)), (7.4 * sin(a), 37.9, zc2 + 7.4 * cos(a)), .25, .3, SHADE)


def fittings(k):
    # Boats under davits along the promenade.
    for s in (1, -1):
        for i in range(6):
            z, x, y = -48 + i * 13.5, s * 11.1, 15.6
            prof = [(-3.6, .1), (-2.9, .85), (-1.2, 1.12), (1.2, 1.12), (2.9, .85), (3.6, .1)]
            for (a, r), (b, q) in zip(prof, prof[1:]):
                for t0, t1, c in ((-pi / 2, -pi / 6, 'e0e3e0'), (-pi / 6, pi / 6, 'e9ebe8'), (pi / 6, pi / 2, 'd9692c'), (pi / 2, 5 * pi / 6, 'd9692c'),
                                  (5 * pi / 6, 7 * pi / 6, 'e9ebe8'), (7 * pi / 6, 3 * pi / 2, 'e0e3e0')):
                    pts = [(x + r * cos(t0), y + r * sin(t0), z + a), (x + r * cos(t1), y + r * sin(t1), z + a),
                           (x + q * cos(t1), y + q * sin(t1), z + b), (x + q * cos(t0), y + q * sin(t0), z + b)]
                    k.face(pts, c, (cos((t0 + t1) / 2), sin((t0 + t1) / 2), 0))
            for dz in (-2.2, 2.2):
                k.beam((s * 9.3, 17.5, z + dz), (x, 17.7, z + dz), .2, .26, STEEL)
                k.beam((x, 17.7, z + dz), (x, 16.6, z + dz), .08, .08, STEEL)
    # Bow deck: garden beds, winches, flagstaff and bow rail.
    k.lathe([(4.6, 14.04), (4.6, 14.2), (0, 14.2)], '557a42', 24, 0, 51)
    k.lathe([(4.9, 14.02), (4.9, 14.3), (4.6, 14.3), (4.6, 14.1)], 'd9d5ca', 24, 0, 51)
    for i in range(6):
        a = tau * i / 6
        k.lathe([(0, 14.2), (.55, 14.4), (.5, 14.9), (0, 15.2)], '3f6334', 7, 3.3 * sin(a), 51 + 3.3 * cos(a))
    for s in (1, -1):
        k.lathe([(.5, 14), (.5, 14.8), (.75, 14.85), (.75, 15), (0, 15)], '5d686e', 10, s * 2.2, 63)
        k.box(s * 5.6 - .9, s * 5.6 + .9, 14, 14.45, 42, 46.5, 'dcd8cd', 'b')
        k.box(s * 5.6 - .75, s * 5.6 + .75, 14.45, 14.75, 42.2, 46.3, '4d7040', 'b')
    k.beam((0, 14, 77), (0, 19.5, 78.6), .14, .14, 'e9ebe8')
    k.post(0, 71, .5, 14, 15.3, 'e3e6e3', 8)
    # String lights from the bow staff to the mast, seen after dark.
    pts = [(0, 19.4 + (45 - 19.4) * t - 4.6 * sin(pi * t), 78.4 - 60.8 * t) for t in [i / 26 for i in range(27)]]
    for a, b in zip(pts, pts[1:]):
        k.beam(a, b, .05, .05, '6f787c', ends=False)
        k.box(b[0] - .1, b[0] + .1, b[1] - .25, b[1] - .05, b[2] - .1, b[2] + .1, 'fff0cf', '', glow=True)
    # Stern terrace.
    k.rail([(-8.6, 14, -71), (-7.8, 14, -80.5), (7.8, 14, -80.5), (8.6, 14, -71)], 'eef0ee', 1.1, 2, 3, .07)
    for x in (-4.5, 0, 4.5):
        k.post(x, -76, .05, 14, 16.4, STEEL, 6, False)
        k.lathe([(1.7, 16.1), (0, 16.9)], ['d8dfe2', '3f6b93', 'd8dfe2'][round(x / 4.5) + 1], 8, x, -76)
        k.lathe([(0, 14.75), (.7, 14.75), (.7, 14.82), (0, 14.82)], 'e8e8e2', 8, x, -76)


def lobby(k):
    """Arrival hall on the starboard side, with a porte cochere at plaza level."""
    k.prism([(-10, -18), (-23, -12), (-25, -2), (-23, 8), (-10, 13)], -6, 5.2, 'dfe2df', top='a9aeac', foot='a59f94')
    face = [(-23.03, -12), (-25.05, -2), (-23.03, 8)]
    for (ax, az), (bx, bz) in zip(face, face[1:]):
        for i in range(6):
            t, u = (i + .05) / 6, (i + .95) / 6
            p, q = (ax + (bx - ax) * t, az + (bz - az) * t), (ax + (bx - ax) * u, az + (bz - az) * u)
            k.face([(p[0] - .06, .5, p[1]), (q[0] - .06, .5, q[1]), (q[0] - .06, 3.6, q[1]), (p[0] - .06, 3.6, p[1])],
                   ['4b6170', '4b6170', '8fa9b4', '8fa9b4'], (-1, 0, 0), i % 3 != 2)
            k.beam((p[0] - .1, .3, p[1]), (p[0] - .1, 3.9, p[1]), .1, .1, 'f0f2f0', ends=False)
    k.prism([(-24.4, -9), (-31.5, -8), (-33, -2), (-31.5, 4), (-24.4, 5)], 4.1, 4.6, 'f1f3f1', bottom='c9cecc')
    for z in (-7, 3):
        k.post(-31, z, .28, -6, 4.1, 'e8eae8', 10, False)
        k.lathe([(.5, 0), (.5, .35), (.28, .5)], '8f9a9e', 10, -31, z)
    for z in (-5, -2, 1):
        k.box(-29, -28, 4.05, 4.1, z - .3, z + .3, 'fff0cf', 't', glow=True)
    k.box(-32, -24, -6, .12, -9, 5, 'a39c90', 'b', vary=.03)


if __name__ == '__main__':
    kit = Kit('Cliff ship hotel', (.95, .74, .46), .55, .05, 21)
    # The keel stands 14.2 m up in the file, so the cliff base fits the skirt limit. yOff brings it down.
    with kit.at(0, 0, 0, 14.2):
        hull(kit)
        pedestal(kit)
        cabins(kit)
        bridge(kit)
        funnel(kit)
        fittings(kit)
        lobby(kit)
    kit.save('gangneung-suncruise')
