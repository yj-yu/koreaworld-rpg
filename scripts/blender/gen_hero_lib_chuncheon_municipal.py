"""Chuncheon Municipal Library, Useok-ro 100. Run node scripts/gen-lib-chuncheon-municipal.mjs.

Car-park elevation, 24 columns of slots, staggered light openings, lifted
west corner and the overlapping fascia at the east end:
https://tong.visitkorea.or.kr/cms/resource/99/2745899_image2_1.jpg (KTO).
The timber frames and blinds are suggested by KTO image 2745911.
Inherited survey: 51.2 x 50.4 m footprint, east court, PV field and blue
roof from the Esri comparison recorded in contributions/assets. Heights,
returns, undercroft, sign scale, rear bays, skylights and plant remain
estimates. No third-party texture or model. Local -Z faces the car park.
"""
from copy import copy
from math import atan2, hypot, pi
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, tint  # noqa: E402


ID = 'lib-chuncheon-municipal'
X, Z = 25.6, 25.2
CX, C0, C1 = -7.2, -5.7, 9.0
XS = sorted(set([-X, -23, -14.6, CX, 25.6] + [i * 2 for i in range(-12, 13)]))
ZS = [-Z, -22.6, -18.5, -14.2, C0, 0, C1, 14.5, 20, 22.6, Z]
PANEL, CAP, SEAM = 'a6a5a3', 'c4c3bf', '737370'
FRAME, BLACK, CHROME = '424b52', '25313b', 'b0b9bb'
OAK, STONE = 'ac6b3e', 'b3afa5'
UP, DOWN, FRONT = (0, 1, 0), (0, -1, 0), (0, 0, 1)
K = Kit(ID, glow=(.91, .73, .48), rough=.65, seed=2017)


def detail_layer(base):
    # Both work in the same moving frame. Store small trim separately so
    # each material can be drawn from one contiguous index range at distance.
    fine = copy(base)
    for name in ('matte', 'lamp'):
        part = copy(getattr(base, name))
        part.vertices, part.faces, part.colors = [], [], []
        setattr(fine, name, part)
    return fine


D = detail_layer(K)


def wall(k, a, b, lo, hi, depth, color, glow=False):
    k.face([(a, lo, depth), (b, lo, depth), (b, hi, depth), (a, hi, depth)], color, FRONT, glow)


def edge(k, a, b, lo, hi, deep, front, color, outward):
    k.face([(a, lo, deep), (b, hi, deep), (b, hi, front), (a, lo, front)], color, outward)


def band(k, a, b, lows, highs, depth, color):
    k.face([(a, lows[0], depth), (b, lows[1], depth), (b, highs[1], depth),
            (a, highs[0], depth)], color, FRONT)


def pair(fn, a, b):
    return fn(a), fn(b)


def roof(x, z):
    t = (X - x) / (2 * X)
    n = 14.7 + 3.4 * (max(0, t - .3) / .7) ** 1.55 + max(0, .3 - t) * .25
    s = 15.4 + 1.9 * (max(0, t - .55) / .45) ** 1.6 + 2.6 * (max(0, .55 - t) / .55) ** 1.5
    return n + (s - n) * (z + Z) / (2 * Z)


def soffit(x, z):
    rise = 1.35 * (max(0, -x - 12.5) / (X - 12.5)) ** 1.65 * max(0, -z / Z)
    # Keep the whole open corner above its 5 m collision underside.
    u = min(1, max(0, (-x - 10) / 4.6))
    v = min(1, max(0, (z + Z) / 2.6), max(0, (C0 - z) / 8.5))
    return 3.9 + max(rise, 1.1 * u * v)


def facade(p, q):
    """Orient positive local Z outwards. Align all roof and soffit edges."""
    x, z = p
    dx, dz = q[0] - x, q[1] - z
    length = hypot(dx, dz)
    grid = XS if dx else ZS
    start = x if dx else z
    end = q[0] if dx else q[1]
    cuts = sorted(abs(v - start) for v in grid if min(start, end) <= v <= max(start, end))
    def cap(u):
        return roof(x + u * dx / length, z + u * dz / length)

    def base(u):
        return soffit(x + u * dx / length, z + u * dz / length)

    return K.at(x, z, atan2(-dz, dx)), length, cuts, cap, base


def coping(cuts, cap):
    for a, b in zip(cuts, cuts[1:]):
        rims = pair(cap, a, b)
        lip = tuple(y + .20 for y in rims)
        band(K, a, b, rims, lip, 0, '999995')
        edge(K, a, b, *lip, -.29, 0, 'dddcd6', UP)
        K.face([(a, lip[0], -.29), (b, lip[1], -.29),
                (b, rims[1] - .61, -.29), (a, rims[0] - .61, -.29)], '858e93', (0, 0, -1))
        band(D, a, b, tuple(y - .055 for y in lip), lip, .022, CAP)


# Rows are counted up from the lowest occupied slot on the car-park side.
NORTH = [(0, 18), (0, 22)] + [(0, 24)] * 6 + [(9, 24), (13, 24), (17, 24), (21, 24)]
SLOT_HEIGHT = (.31, .41, .54, .62, .66, .62, .55, .46, .40, .36, .34, .31)


def slot_row(width, count, margin, row, first, stop, omit, side, start_at):
    """A continuous dark glazing rebate, interrupted by flush concrete piers.

    The sill, head and back stay in the standard range, even when the
    individual jamb returns are too small to see.
    """
    pitch = (width - 2 * margin) / count
    inset = pitch * .089
    lo = 5.34 + row * .94
    hi = lo + SLOT_HEIGHT[row]
    depth = .21 if side == 'front' else .15
    left, right = margin + pitch * first + inset, margin + pitch * stop - inset
    edge(K, left, right, lo, lo, -depth, 0, ['60676b'] * 2 + ['c3c2b9'] * 2, UP)
    edge(K, left, right, hi, hi, -depth, 0, ['191d23'] * 2 + ['44474b'] * 2, DOWN)
    wall(K, start_at, left, lo, hi, 0, PANEL)
    wall(K, right, width, lo, hi, 0, PANEL)
    wall(D, left, right, hi - .072, hi, -depth + .014, '141d26')
    wall(D, left, right, lo, lo + .042, -depth + .014, FRAME)

    # A reading bay spans three slots. Share its pane behind the piers.
    for i in range(first, stop, 3):
        block = i // 3
        lit = (block * 7 + row // 2 * 5 + len(side)) % 13 < 2
        glass = ('47535f', '35414d', '273442', '40505e', '303946')[(block + row // 3) % 5]
        base = tint('625f54' if lit else glass, K.rng.uniform(.89, 1.06))
        colors = [tint(base, 1.25)] * 2 + [tint(base, .63)] * 2
        wall(K, margin + i * pitch, margin + min(i + 3, stop) * pitch, lo, hi, -depth, colors, lit)
    for i in range(first, stop):
        u = margin + i * pitch
        if i < stop - 1:
            wall(K, u + pitch - inset, u + pitch + inset, lo, hi, 0, tint(PANEL, 1.015))
        if i in omit:
            wall(K, u + inset, u + pitch - inset, lo, hi, 0, PANEL)
            continue
        a, b = u + inset, u + pitch - inset
        for x, normal in ((a, 1), (b, -1)):
            edge(D, x, x, lo, hi, -depth, 0, ['353a40'] * 2 + ['878885'] * 2, (normal, 0, 0))
        if side == 'front' and 2 <= row <= 7:
            wall(D, a + .06, b - .06, lo + .075, lo + .097, -depth + .014, '697781')


def screen(p, q, count, rows, side, omit=()):
    frame, width, cuts, cap, floor = facade(p, q)
    with frame:
        margin = 1.95 if side == 'front' else 1.32
        start = min(rows)
        low = 5.34 + start * .94
        for a, b in zip(cuts, cuts[1:]):
            bottom = pair(floor, a, b)
            band(K, a, b, bottom, (low, low), 0, ['888789'] * 2 + [PANEL] * 2)
            band(D, a, b, bottom, tuple(y + .053 for y in bottom), .013, '777576')
        # The last steps rise above the lowest part of the roof. Close the
        # solid portion to the coping before drawing each narrower ribbon.
        end = 0
        for r, (first, stop) in rows.items():
            lo = 5.34 + r * .94
            first_slot = margin + first * (width - 2 * margin) / count
            while end < len(cuts) - 1 and cuts[end + 1] < first_slot:
                a, b = cuts[end:end + 2]
                band(K, a, b, (low, low), pair(cap, a, b), 0, [PANEL] * 2 + ['9b9b9a'] * 2)
                end += 1
            if r > start:
                wall(K, cuts[end], width, low, lo, 0, ['b6b6b2', 'b6b6b2', PANEL, PANEL])
            slot_row(width, count, margin, r, first, stop, omit, side, cuts[end])
            low = lo + SLOT_HEIGHT[r]
        for a, b in zip(cuts[end:], cuts[end + 1:]):
            band(K, a, b, (low, low), pair(cap, a, b), 0, [PANEL] * 2 + ['9b9b9a'] * 2)
        coping(cuts, cap)

        # Regular panel joints continue across the solid portions above and
        # below the window steps. No raised bars across the glass.
        for i in range(-1, count + 2):
            u = margin + i * (width - 2 * margin) / count
            if .2 < u < width - .2:
                wall(D, u - .012, u + .012, floor(u) + .08, cap(u), .013, SEAM)
        for r in range(start, max(rows) + 2):
            y = 5.34 + .94 * r - .17
            if r == 0:
                wall(D, 0, width - 1.5, y - .009, y + .009, .015, '828281')
                continue
            left = 0
            while left < len(cuts) - 1 and min(cap(cuts[left]), cap(cuts[left + 1])) < y:
                left += 1
            right = len(cuts) - 1
            while right > left and min(cap(cuts[right]), cap(cuts[right - 1])) < y:
                right -= 1
            if right > left:
                wall(D, cuts[left], cuts[right], y - .009, y + .009, .015, '828281')


def elevations():
    screen((X, -Z), (-X, -Z), 24, dict(enumerate(NORTH)), 'front')
    screen((-X, -Z), (-X, Z), 20, {r: (0, 20) for r in range(1, 11)}, 'west', (9, 10))
    screen((-X, Z), (X, Z), 20, {r: (0, 20) for r in range(1, 9)}, 'rear')
    screen((X, Z), (X, C1), 6, {r: (2, 6) for r in range(2, 9)}, 'east')
    screen((X, C0), (X, -Z), 8, {r: (0, 6) for r in range(2, 8)}, 'east')


def court():
    for p, q, count in (((CX, C1), (X, C1), 14), ((CX, C0), (CX, C1), 6), ((X, C0), (CX, C0), 14)):
        # The inner face of each wing looks into the court.
        frame, width, cuts, cap, _ = facade(q, p)
        with frame:
            pitch = width / count
            for r in range(3):
                y = 4.4 + r * 3.3
                for i in range(count):
                    a, b = pitch * i, pitch * (i + 1)
                    lit = (i // 2 + 3 * r) % 5 == 1
                    tone = '8c8063' if lit else K.rng.choice(['415462', '4a5a61', '475c68'])
                    wall(K, a, b, y, y + 2.75, 0, [tone] * 2 + [tint(tone, .5)] * 2, lit)
                    if i % 4 == r:
                        wall(D, a, b, y + 2.06, y + 2.75, .02, '8b8477')
                        wall(D, a, b, y + 2.04, y + 2.09, .035, CAP)
                wall(K, 0, width, y + 2.75, y + 3.3, 0, ['b3b1ac'] * 2 + [CAP] * 2)
                D.box(0, width, y + .84, y + .9, 0, .083, OAK, 'new')
                D.box(0, width, y + 2.73, y + 2.81, 0, .20, FRAME, 'new')
            for i in range(count + 1):
                a = i * pitch
                wall(K, max(0, a - .09), min(width, a + .09), 4.4, 14.3, .16, OAK)
                if i not in (0, count):
                    D.box(a - .09, a + .09, 4.4, 14.3, 0, .16, '784e35', 'bns')
            for a, b in zip(cuts, cuts[1:]):
                band(K, a, b, (14.3, 14.3), pair(cap, a, b), 0, PANEL)
            coping(cuts, cap)
    K.box(CX, X, -6, 4.4, C0, C1, PANEL, 'bnsw', top='817268')
    K.box(X - .28, X, 4.4, 4.64, C0, C1, CAP)
    for i in range(3):
        x = CX + 3 + 5.2 * i
        K.box(x, x + 4.4, 4.4, 4.92, .2, 4.6, CAP, 'b')
        for z in (.33, 4.47):
            K.face([(x + .12, 4.94, z), (x + 4.28, 4.94, z),
                    (x + 4.28, 5.27, 2.4), (x + .12, 5.27, 2.4)], '688090', UP, True)
            for u in (x + .13, x + 1.51, x + 2.89, x + 4.27):
                D.beam((u, 4.96, z), (u, 5.29, 2.4), .082, .07, CHROME, ends=False)
        for x0, outward in ((x + .12, -1), (x + 4.28, 1)):
            K.face([(x0, 4.94, .33), (x0, 5.27, 2.4), (x0, 4.94, 4.47)], FRAME, (outward, 0, 0))
        D.box(x + .06, x + 4.34, 5.25, 5.34, 2.35, 2.45, CAP)


def rooftop():
    # The roof height is linear along Z. Only the courtyard and long
    # spans require intermediate columns of vertices on the membrane.
    grid = [-Z, -14.2, C0, C1, 14.5, Z]
    for a, b in zip(XS, XS[1:]):
        for n, s in zip(grid, grid[1:]):
            if a >= CX and C0 <= n < C1:
                continue
            K.face([(x, roof(x, z) - .32, z) for x, z in ((a, n), (b, n), (b, s), (a, s))],
                   '5488a0', UP, vary=.018)
    # The second rim above the east end is visible from the car park.
    K.prism([(8, -24.6), (23.9, -24.6), (23.9, -21.7), (8, -21.7)],
            14.2, 14.63, '55616a')
    for z in (-24.6, -21.7):
        K.face([(8, 14.63, z), (23.9, 14.63, z), (23.9, 16.4, z), (8, 14.94, z)],
               ['737e86'] * 2 + ['b4b4b1'] * 2, (0, 0, -1 if z < -23 else 1))
    K.face([(8, 14.94, -24.6), (23.9, 16.4, -24.6), (23.9, 16.4, -21.7),
            (8, 14.94, -21.7)], '7195a9', UP)
    for x, y, normal in ((8, 14.94, -1), (23.9, 16.4, 1)):
        K.face([(x, 14.63, -24.6), (x, y, -24.6), (x, y, -21.7), (x, 14.63, -21.7)],
               PANEL, (normal, 0, 0))
    D.beam((8, 14.94, -24.6), (23.9, 16.4, -24.6), .11, .11, CHROME, ends=False)
    for i in range(7):
        x = -15.5 + 4.6 * i
        for j in range(5):
            z = 11.6 + 2.35 * j
            a, b = roof(x, z) - .05, roof(x + 4.2, z) - .05
            K.face([(x, a, z + 1.6), (x + 4.2, b, z + 1.6),
                    (x + 4.2, b + .75, z), (x, a + .75, z)], '26374c', UP, vary=.06)
            K.face([(x, a - .28, z), (x + 4.2, b - .28, z), (x + 4.2, b + .75, z),
                    (x, a + .75, z)], '81898b', (0, 0, -1))
            for off in (0, 1.4, 2.8, 4.2):
                u, y = x + off, a + (b - a) * off / 4.2
                D.face([(u - .023, y + .02, z + 1.6), (u + .023, y + .02, z + 1.6),
                        (u + .023, y + .77, z), (u - .023, y + .77, z)], '929ba1', UP)
    K.box(18.4, 23.6, 15.2, 18.61, 12, 23, 'c3c8c6', top='d1d3cc')
    for z in (15, 19):
        K.post(20, z, 1.1, 18.61, 19.21, 'a1a8a8', 12, cap=False)
        K.lathe([(1.1, 19.21), (.92, 19.21), (.88, 19.09), (0, 19.09, '161f2a')], FRAME, 12, 20, z)
        D.post(20, z, .22, 19.09, 19.19, CHROME, 8)
        for i in range(-2, 3):
            d = (.90 ** 2 - (.34 * i) ** 2) ** .5
            D.box(20 - d, 20 + d, 19.155, 19.19, z + i * .34 - .019, z + i * .34 + .019, FRAME)
    y = roof(-9, 2)
    K.box(-10.4, -7.8, y - .6, y + 2.2, 0, 3.6, 'c9cbc8')
    for j in range(6):
        wall(D, -10.15, -8.02, y + .7 + .19 * j, y + .79 + .19 * j, 3.62, FRAME)


def portico():
    # Continuous timber ceiling over the returns, including the open corner.
    for a, b in zip(XS, XS[1:]):
        for n, s in zip(ZS, ZS[1:]):
            if b <= -23 or s <= -22.6 or n >= 22.6 or (b <= -14.6 and s <= -14.2):
                K.face([(x, soffit(x, z), z) for x, z in ((a, n), (b, n), (b, s), (a, s))],
                       OAK, DOWN, vary=.055)
                if s <= -22.6 or n >= 22.6:
                    for i in range(1, 6):
                        z = n + i * (s - n) / 6
                        def h(x):
                            return soffit(x, n) + (soffit(x, s) - soffit(x, n)) * i / 6 - .019
                        D.face([(a, h(a), z), (b, h(b), z), (b, h(b), z + .024),
                                (a, h(a), z + .024)], '744427', DOWN)
    posts = [(-24, -23.6), (-19.5, -23.6), (-24, -18.6), (-19.5, -18.6), (-15, -23.6),
             (-24, -9), (-24, 0), (-24, 9), (-24, 18), (-24, 24), (-14, 24), (-4, 24),
             (6, 24), (16, 24), (24, 24), (24, -23.6), (15, -23.6)]
    for x, z in posts:
        K.lathe([(.38, -.15, '94948f'), (.38, 5.4, 'c8c6bb')], CAP, 10, x, z)
        D.post(x, z, .393, .1, .31, FRAME, 10)
    for z in (-21.1, -18.7, -16.3):
        for x in (-21.8, -17.3):
            D.box(x - .16, x + .16, 4.982, 5, z - .16, z + .16, BLACK, 'tnsew')
            D.box(x - .12, x + .12, 4.973, 4.99, z - .12, z + .12, 'ddcda4', 'tnsew', True)
    for i in range(-2, 6):
        x = 4 * i
        D.box(x - .31, x + .31, 3.885, 3.898, -24, -23.82, 'e4d4ae', 'tnsew', True)


def ground_bays(p, q):
    frame, width, _, _, _ = facade(p, q)
    with frame:
        count = round(width / 1.67)
        pitch = width / count
        K.box(0, width, -6, .38, -.12, .1, '67696b', 'nb')
        for i in range(count):
            a, b = i * pitch, (i + 1) * pitch
            lit = (i // 3 + count) % 4 == 1
            c = tint('837a67' if lit else '435763', K.rng.uniform(.86, 1.13))
            wall(K, a, b, .38, 2.91, 0, [tint(c, .54)] * 2 + [tint(c, 1.10)] * 2, lit)
            wall(K, a, b, 2.91, 5.4, 0, ['263847'] * 2 + ['182028'] * 2)
            if i % 4 in (1, 2):
                h = 1.03 if i < count // 2 else 1.89
                wall(D, a, b, h, 2.91, .02, ['9b9989'] * 2 + ['636761'] * 2)
                wall(D, a, b, h, h + .038, .035, 'b5b7ab')
        for i in range(count + 1):
            a = i * pitch
            wall(K, a - .047, a + .047, .34, 5.4, .123, BLACK)
            D.box(a - .047, a + .047, .34, 5.4, 0, .123, FRAME, 'nstb')
            wall(D, a - .041, a - .022, .34, 5.4, .136, '7a8587')
        K.box(0, width, 2.87, 2.98, .012, .134, BLACK, 'nwe')
        wall(D, 0, width, .39, .47, .046, FRAME)


def entrance():
    # Door leaves sit at the existing collision edge. The brow stays
    # underneath the overhang, keeping the apron clear across its width.
    with K.at(-2.5, -22.6, pi):
        K.box(-4.8, 4.8, -6, .1, -.5, .03, '797875', 'bn')
        K.box(-4.8, 4.8, 2.56, 5.3, -.12, .12, '364652', 'btn')
        for i in range(6):
            a = -4.8 + i * 1.6
            c = '796c52' if i in (1, 4) else '455964'
            wall(K, a, a + 1.6, .1, 2.56, 0, [tint(c, .55)] * 2 + [c] * 2, i in (1, 4))
            wall(D, a + .042, a + 1.56, 1.04, 1.15, .023, 'c5c6ba')
            wall(D, a + .042, a + 1.56, 1.19, 1.22, .023, 'ad8752')
            wall(D, a, a + 1.6, .1, .21, .039, FRAME)
        for i in range(7):
            a = -4.8 + 1.6 * i
            K.box(a - .045, a + .045, .1, 2.57, -.02, .09, BLACK, 'nbt')
            wall(D, a - .016, a + .017, .15, 2.57, .102, CHROME)
            wall(D, a - .045, a + .045, 3.24, 3.94, .145, BLACK)
        K.box(-5, 5, 2.56, 3.25, -.06, 1.12, '303b43', 'n', top='60717b')
        D.box(-5.03, 5.03, 3.25, 3.305, -.06, 1.16, CHROME, 'n')
        D.box(-2.84, 2.84, 2.52, 2.56, .49, .62, 'd4cba4', 't', True)
        for a in (-3.15, -.21, .21, 3.15):
            D.box(a - .025, a + .025, .71, 1.59, .1, .15, CHROME, '')
            for y in (.74, 1.52):
                D.box(a - .023, a + .023, y, y + .032, .017, .13, CHROME, 'ns')
        # Existing library name. The shared stroke set lacks compound ㅘ.
        letters(D, '춘천시립도서', -.255, 2.68, 1.14, .45, 'ece9de', weight=.076, gap=1.14)
        for a, b, lo, hi in ((.04, .46, .86, .93), (.39, .46, .67, .90),
                             (.04, .54, .44, .51), (.22, .29, .46, .65),
                             (.66, .735, .40, .97), (.69, .96, .64, .71),
                             (.21, .28, .04, .30), (.21, .85, .04, .11)):
            x = 3 * .45 * 1.14 - .225
            wall(D, x + a * .45, x + b * .45, 2.68 + lo * .45, 2.68 + hi * .45, 1.14, 'ece9de', True)


def ground():
    for p, q in (((X, -22.6), (2.3, -22.6)), ((-7.3, -22.6), (-14.6, -22.6)),
                 ((-14.6, -22.6), (-14.6, -14.2)), ((-14.6, -14.2), (-23, -14.2)),
                 ((-23, -14.2), (-23, 22.6)), ((-23, 22.6), (X, 22.6))):
        ground_bays(p, q)
    for z0, z1 in ((-22.6, C0), (C1, 22.6)):
        K.box(X - .39, X, -6, 3.9, z0, z1, PANEL, 'bwt')
    entrance()
    portico()
    K.box(-26.6, 26.6, -6, .1, -28.6, -22.5, STONE, foot='666461')
    K.box(-26.6, -22.8, -6, .08, -22.5, 26.2, STONE, 'bn', foot='686765')
    K.box(-22.8, 26.5, -6, .08, 22.5, 26.2, STONE, 'bw', foot='686765')
    K.box(-22.8, -14.54, -6, .08, -22.5, -14.15, STONE, 'bnwe')
    for i in range(-19, 20):
        a = 1.35 * i
        D.box(a - .009, a + .009, .1, .108, -28.6, -22.6, '8f8d86', 'bnsew')
    for z in (-28.22, -26.85, -25.48, -24.11):
        D.box(-26.6, 26.6, .1, .111, z, z + .019, '85837b', 'bnsew')
    D.box(-26.6, 26.6, .1, .114, -28.5, -28.36, '5b5e5e', 'bnsew')
    D.box(-5.66, .66, .1, .121, -23.58, -22.61, '525654', 'bnsew')
    for x in (-5.41, -4.06, -2.71, -1.36, -.01):
        D.box(x, x + .038, .1, .133, -23.57, -22.61, '838482', 'bnsew')


def export(target):
    for base, trim in ((K.matte, D.matte), (K.lamp, D.lamp)):
        count = sum(len(face) - 2 for face in base.faces)
        offset = len(base.vertices)
        base.vertices.extend(trim.vertices)
        base.colors.extend(trim.colors)
        base.faces.extend(tuple(i + offset for i in face) for face in trim.faces)
        base.build()
        obj = bpy.data.objects[base.name]
        obj['standardCount'] = 3 * count
        obj['detailWithin'] = 280
        obj['everyDevice'] = True
        print(base.name, count, 'triangles from 280 m')
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_texcoords=False, export_extras=True, export_animations=False)


if __name__ == '__main__':
    destination = Path(__file__).resolve().parents[2] / 'public/models/heroes' / (ID + '.glb')
    if '--' in sys.argv:
        destination = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
    elevations()
    court()
    rooftop()
    ground()
    export(destination)
