"""Park Kyongni Literature Park, Wonju: the writer's old house and garden, the round
two storey book cafe and the five storey House of Literature by the car park.

python3 scripts/blender/gen_hero_lit_wonju_parkkyongni.py
node scripts/regional-landmarks/gangwon/finish.mjs lit-wonju-parkkyongni

+Z is south. Plans follow the regional footprints and satellite pictures. The fronts of the
House of Literature and the cafe follow photographs; the old house walls are estimates.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import JAMO, Kit, letters, tint  # noqa: E402

# Two compound vowels wrapped under the leading consonant.
JAMO.setdefault('ㅢ', [[(-1.45, -.03), (.35, -.03)], [(.8, 1), (.8, -.06)]])
JAMO.setdefault('ㅝ', [[(-1.5, -.02), (.25, -.02)], [(-.6, -.02), (-.6, -.17)], [(.8, 1), (.8, -.12)], [(.2, .3), (.8, .3)]])

# Terrain relative to the house yard, rows z -70..60 and columns x -60..80 every 10 m.
DEM = [[156.6, 156.3, 155.6, 155.0, 154.8, 155.1, 155.9, 156.4, 156.6, 156.6, 156.6, 156.5, 155.8, 154.7, 153.8],
       [156.9, 156.7, 155.9, 155.3, 155.0, 155.3, 156.0, 156.7, 157.1, 157.2, 157.2, 157.2, 156.5, 155.2, 153.9],
       [157.0, 157.0, 156.7, 156.0, 155.7, 156.1, 156.8, 157.0, 157.2, 157.8, 158.0, 157.8, 157.2, 155.9, 154.7],
       [157.5, 157.2, 156.7, 156.6, 156.9, 157.3, 157.5, 157.7, 158.3, 159.0, 159.3, 159.0, 158.3, 157.0, 155.9],
       [158.2, 157.7, 157.2, 157.4, 158.0, 158.3, 158.4, 159.0, 159.8, 160.2, 160.3, 160.2, 159.8, 158.6, 157.3],
       [158.9, 158.8, 158.8, 158.8, 158.8, 159.0, 159.7, 160.4, 160.9, 160.9, 160.9, 160.9, 160.9, 159.9, 158.4],
       [160.0, 160.2, 160.1, 160.2, 160.1, 160.0, 160.4, 161.1, 161.8, 162.1, 161.8, 161.5, 161.2, 160.2, 158.7],
       [161.3, 161.5, 161.4, 161.4, 161.5, 161.4, 161.4, 161.8, 162.5, 163.1, 162.8, 162.1, 161.1, 160.0, 158.6],
       [162.8, 162.7, 162.8, 162.8, 162.8, 162.8, 162.7, 162.8, 162.9, 163.0, 163.1, 162.6, 161.3, 160.0, 158.5],
       [164.1, 164.1, 164.2, 164.2, 164.0, 163.5, 163.2, 163.1, 163.0, 162.9, 163.2, 162.9, 161.5, 159.8, 158.0],
       [165.3, 165.3, 165.4, 165.2, 164.6, 163.8, 163.1, 162.9, 163.0, 163.0, 163.0, 162.6, 161.2, 159.4, 157.6],
       [165.9, 166.0, 165.8, 165.1, 164.5, 163.8, 163.1, 162.9, 163.0, 163.0, 162.7, 161.8, 160.5, 159.1, 157.6],
       [166.1, 165.8, 165.2, 164.6, 164.0, 163.3, 162.7, 162.7, 163.2, 163.1, 162.6, 161.6, 160.3, 158.9, 157.6],
       [165.8, 165.4, 164.7, 163.9, 163.1, 162.3, 161.9, 162.4, 163.0, 162.9, 162.5, 161.7, 160.3, 159.1, 157.8]]
BASE = 163.0
PLASTER, STONE, TILE, WOOD = 'e3dccb', '9a9083', '6d4a3c', '7a5539'
GLASS, WARM = '40525a', 'ffdca0'
CONCRETE, DARK, SLAT = 'bdbbb4', '4b4d4d', '8d6a4b'


def ground(x, z):
    u, v = min(13.99, max(0, (x + 60) / 10)), min(12.99, max(0, (z + 70) / 10))
    i, j = int(u), int(v)
    a, b = u - i, v - j
    top = DEM[j][i] * (1 - a) + DEM[j][i + 1] * a
    low = DEM[j + 1][i] * (1 - a) + DEM[j + 1][i + 1] * a
    return top * (1 - b) + low * b - BASE


def ribbon(k, path, width, color, lift=.14, slabs=False):
    """Walk draped over the terrain, with a kerb skirt on both sides."""
    pts = []
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        n = max(1, round(hypot(bx - ax, bz - az) / 3.2))
        pts += [(ax + (bx - ax) * i / n, az + (bz - az) * i / n) for i in range(n)]
    pts.append(path[-1])
    rows = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        d = hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = -(b[1] - a[1]) / d * width / 2, (b[0] - a[0]) / d * width / 2
        l, r = (x + nx, z + nz), (x - nx, z - nz)
        y = max(ground(*l), ground(*r), ground(x, z)) + lift
        rows.append(((l[0], y, l[1]), (r[0], y, r[1])))
    for (a, b), (c, d) in zip(rows, rows[1:]):
        k.face([a, b, d, c], color, (0, 1, 0), vary=.05)
        for p, q, s in ((a, c, 1), (b, d, -1)):
            out = ((a[0] - b[0]) * s, 0, (a[2] - b[2]) * s)
            k.face([(p[0], p[1] - .7, p[2]), (q[0], q[1] - .7, q[2]), q, p], tint(color, .72), out)


def window(k, x, y, w, h, mullions=1, lit=False, sill=True, frame='6b4a33', d=0):
    k.box(x - w / 2 - .09, x + w / 2 + .09, y - .09, y + h + .09, d, d + .07, frame, 'nb')
    g = ['c9a66c', 'c9a66c', 'efd39a', 'efd39a'] if lit else [tint(GLASS, .85)] * 2 + [tint(GLASS, 1.35)] * 2
    k.face([(x - w / 2, y, d + .085), (x + w / 2, y, d + .085), (x + w / 2, y + h, d + .085), (x - w / 2, y + h, d + .085)], g, glow=lit)
    for i in range(1, mullions + 1):
        a = x - w / 2 + w * i / (mullions + 1)
        k.box(a - .035, a + .035, y, y + h, d + .08, d + .12, frame, 'nbt')
    if h > 1.7:
        k.box(x - w / 2, x + w / 2, y + h * .7, y + h * .7 + .06, d + .08, d + .12, frame, 'n')
    if sill:
        k.box(x - w / 2 - .18, x + w / 2 + .18, y - .2, y - .09, d, d + .22, 'cfc7b8', 'n')


def hip(k, x0, x1, z0, z1, y, rise, over=.75, color=TILE, courses=7):
    """Hipped tile roof in stepped courses, with fascia, gutter and ridge caps."""
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
    half = (z1 - z0) / 2
    k.box(x0, x1, y - .24, y, z0, z1, 'd8d0c0', 't')
    k.box(x0 - .1, x1 + .1, y - .12, y + .05, z0 - .1, z1 + .1, tint(color, .6), 't')
    for i in range(courses):
        a, b = half * i / courses, half * (i + 1) / courses
        ya, yb = y + .05 + rise * i / courses, y + .05 + rise * (i + 1) / courses
        c = tint(color, k.rng.uniform(.9, 1.12))
        lo, hi = (x0 + a, x1 - a, z0 + a, z1 - a), (x0 + b, x1 - b, z0 + b, z1 - b)
        for s in range(4):
            n = 3 if s < 2 else 2
            for j in range(n):
                t, u = j / n, (j + 1) / n
                if s < 2:
                    za, zb = (lo[3], hi[3]) if s == 0 else (lo[2], hi[2])
                    q = [(lo[0] + (lo[1] - lo[0]) * t, ya, za), (lo[0] + (lo[1] - lo[0]) * u, ya, za),
                         (hi[0] + (hi[1] - hi[0]) * u, yb, zb), (hi[0] + (hi[1] - hi[0]) * t, yb, zb)]
                else:
                    xa, xb = (lo[1], hi[1]) if s == 2 else (lo[0], hi[0])
                    q = [(xa, ya, lo[2] + (lo[3] - lo[2]) * t), (xa, ya, lo[2] + (lo[3] - lo[2]) * u),
                         (xb, yb, hi[2] + (hi[3] - hi[2]) * u), (xb, yb, hi[2] + (hi[3] - hi[2]) * t)]
                k.face(q, [tint(c, .74)] * 2 + [tint(c, 1.1)] * 2, (0, 1, 0), vary=.05)
    top = y + rise + .04
    k.beam((x0 + half, top, (z0 + z1) / 2), (x1 - half, top, (z0 + z1) / 2), .34, .26, tint(color, .75))
    for sx, ex in ((x0, x0 + half), (x1, x1 - half)):
        for sz in (z0, z1):
            k.beam((sx, y + .1, sz), (ex, top, (z0 + z1) / 2), .26, .2, tint(color, .78), ends=False)


def house(k):
    """The two storey brick and plaster house where Toji was finished."""
    with k.at(-5.6, 10.3, .207):
        w, d = 8.6, 5.2
        k.box(-w - .2, w + .2, -1.8, .55, -d - .2, d + .2, STONE, 'b', foot=tint(STONE, .6))
        for i in range(18):
            a = -w - .2 + i * (2 * w + .4) / 18
            for r in range(2):
                off = .33 * (r % 2)
                k.box(max(-w - .2, a - off), a + .87 - off, .02 + .26 * r, .24 + .26 * r, d + .2, d + .25, STONE, 'nb', vary=.16)
        k.box(-w, w, .55, 3.5, -d, d, PLASTER, 'b', foot=tint(PLASTER, .85))
        # Brick dado and corner piers on the ground floor.
        for a, b in ((-w - .06, -w + .5), (w - .5, w + .06)):
            k.box(a, b, .55, 3.42, d - .5, d + .06, '8f5643', 'nbt')
        for i in range(9):
            y = .55 + .1 * i
            k.box(-w, w, y, y + .085, d, d + .05, '95594a', 'nb', vary=.12)
        # Upper storey is set back on the east side and leaves a roof terrace.
        u0, u1 = -w, 3.2
        k.box(u0, u1, 3.5, 6.3, -d, d - 1.3, PLASTER, 'b', foot=tint(PLASTER, .82))
        hip(k, u0, u1, -d, d - 1.3, 6.35, 1.15, color='c9d2d4', courses=3)
        k.box(-w - .5, w + .5, 3.38, 3.62, -d - .4, d + .75, 'cbc2b1', '')
        k.box(-w - .55, w + .55, 3.62, 3.72, -d - .45, d + .8, 'c9d0ca', '')
        # Balcony balustrade of turned posts.
        run = [(-w - .3, d + .55), (w + .3, d + .55), (w + .3, -d - .2), (u1 + .1, -d - .2)]
        for (ax, az), (bx, bz) in zip(run, run[1:]):
            k.beam((ax, 4.62, az), (bx, 4.62, bz), .2, .13, 'e9e3d6')
            n = round(hypot(bx - ax, bz - az) / .95)
            for i in range(n + 1):
                x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
                k.box(x - .07, x + .07, 3.72, 4.56, z - .07, z + .07, 'ded7c8', 'bt')
        with k.at(0, d):
            for x, ww, m, lit in ((-6.2, 2.6, 2, True), (-2.6, 1.8, 1, False), (5.6, 3.4, 3, True)):
                window(k, x, 1.25 if x < 5 else .85, ww, 1.75 if x < 5 else 2.15, m, lit)
            # Porch: steps, slab canopy on two posts, timber door.
            k.box(.2, 3.2, .55, .62, 0, 2.2, 'aaa194', 'n')
            k.steps(.5, 2.9, 2.2, 3.4, 0, .58, 4, 'b1a898', -1)
            k.box(.2, 3.2, -1, .55, 0, 2.2, STONE, 'nb')
            for x in (.45, 2.95):
                k.box(x - .13, x + .13, .62, 3.4, 1.75, 2.01, 'e5dece', 'bt')
            k.box(1.0, 2.4, .62, 2.85, .02, .1, WOOD, 'nb')
            for i in range(4):
                k.box(1.08 + .34 * i, 1.36 + .34 * i, .75, 2.7, .1, .13, tint(WOOD, 1.2), 'nb', vary=.1)
            k.box(1.9, 2.3, 2.95, 3.2, .05, .2, WARM, 'n', glow=True)
        with k.at(0, d - 1.3):
            for x, ww, lit in ((-6.3, 2.4, False), (-2.7, 2.4, True), (1.3, 1.5, False)):
                window(k, x, 4.0 if x < 0 else 3.85, ww, 1.75 if x < 0 else 2.1, 1, lit)
        with k.at(0, -d, pi):
            for y in (1.4, 4.1):
                for x in ((-5.6, -1.5, 2, 6) if y < 2 else (-1.2, 2, 6)):
                    window(k, x, y, 1.4, 1.3, 1, x == 2)
        for sx, a in ((-w, -pi / 2), (w, pi / 2)):
            with k.at(sx, 0, a):
                window(k, 1.5, 1.3, 1.8, 1.5, 1)
                if sx < 0:
                    window(k, -1.2, 4.1, 1.6, 1.5, 1)
        with k.at(u1, 0, pi / 2):
            window(k, 1.2, 3.75, 1.2, 2.1, 0, frame=WOOD, sill=False)
        k.box(-6.4, -5.6, 7.1, 9.0, -3.2, -2.4, '8f5643', 'b', vary=.05)
        k.box(-6.5, -5.5, 9.0, 9.15, -3.3, -2.3, 'b8b0a2', '')


def cafe(k):
    """Round two storey book cafe: shallow cone roof with a white drum, clay wall, window band and pale parapet."""
    with k.at(33.8, -19.6, 0, -2.35):
        r, n = 7.2, 36
        k.lathe([(r + .5, -2.6), (r + .5, .1), (r - 1.2, .12)], 'a7a298', 24)
        clay = lambda t: 1.78 * pi / 2 < t % tau < 2.42 * pi / 2 or t % tau < .9
        for i in range(n):
            a, b = tau * i / n, tau * (i + 1) / n
            m = (a + b) / 2

            def arc(rad, y0, y1, c, glow=False):
                q = [(sin(t) * rad, cos(t) * rad) for t in (a, b)]
                k.face([(q[0][0], y0, q[0][1]), (q[1][0], y0, q[1][1]), (q[1][0], y1, q[1][1]), (q[0][0], y1, q[0][1])], c, glow=glow)
            solid = clay(m)
            lit = i % 5 == 1
            if solid:
                for y0, y1 in ((.1, 2.9), (3.4, 5), (5, 6.6)):
                    arc(r - .3 if y1 < 3 else r, y0, y1, tint('a58063' if y1 > 3 else 'b9b3a6', k.rng.uniform(.93, 1.06)))
            else:
                arc(r - 1.2, .1, 2.9, ['c8a468'] * 2 + ['ecd19c'] * 2 if lit else ['2c373b'] * 2 + ['526269'] * 2, lit)
                arc(r, 3.0, 4.3, tint('cbc7bb', k.rng.uniform(.95, 1.04)))
                arc(r - .9, 4.3, 6.6, ['c8a468'] * 2 + ['ecd19c'] * 2 if (i + 2) % 5 == 1 else ['33424a'] * 2 + ['7a929b'] * 2, (i + 2) % 5 == 1)
                with k.at(0, 0, a):
                    k.box(-.07, .07, 4.3, 6.6, r - .95, r - .75, DARK, 'nbt')
                    if i % 4 == 0:
                        k.box(-.17, .17, .1, 3.1, r - .45, r - .1, 'd9d7d0', 'bt')
                        k.box(-.14, .14, 4.3, 6.6, r - .4, r - .12, DARK, 'bt')
        k.lathe([(r - 1.2, 2.85), (r + .05, 2.95, 'aaa69c'), (r + .05, 3.05), (r, 3.05)], 'cbc7bb', 24)
        k.lathe([(r - .95, 4.28), (r, 4.3)], '9a968c', 24)
        k.lathe([(r - 1.2, 6.5), (r + 1.3, 6.6, '77736b'), (r + 1.3, 6.85, '8b8f90'), (4.2, 7.65, '7f8587'), (0, 8.2)], '8b8f90', 28)
        k.lathe([(1.45, 7.4), (1.45, 9.3), (1.15, 9.35), (1.1, 9.0), (0, 9.0)], 'dcdedb', 16, 1.3, 0)
        # Flat roofed block at the back, toward the garden slope.
        k.box(-2.2, 5, -2.6, 6.2, 4, 9.2, 'b7ab99', 'b', top='d5d6d1', vary=.03)
        k.box(-2.35, 5.15, 6.0, 6.35, 3.9, 9.35, 'd8d5cc', 'b')
        with k.at(0, 0, pi / 2):
            window(k, -6.6, 1.2, 1.6, 1.5, 1, False, d=5)
        for i, ch in enumerate('박경리문학공원'):
            # Letters follow the curve of the clay wall on the north west side.
            with k.at(0, 0, -pi * .83 + (i - 3) * .083):
                letters(k, ch, 0, 5.1, r + .05, .5, '2c2a28', False, .09)
        with k.at(0, 0, -pi / 2):
            k.box(-2.6, 2.6, 2.55, 2.7, r - .2, r + 1.7, '34423d', 'n')


def literature_house(k):
    """Five storeys behind a black terrace wall: concrete stair tower, dark strip with the name, tall glass bays."""
    white, glass = 'dad9d3', ['3f6a72', '3f6a72', '7fa9ae', '7fa9ae']
    with k.at(18.8, -52, -.392, -5.35):
        w, d = 9, 10
        k.box(-w, w, -3, 4.2, -d, d, '34383a', 'bt')
        k.box(-w + .4, w, 4.2, 15.4, -d, d - .5, CONCRETE, 'b', foot=tint(CONCRETE, .88))
        # Stair tower with panel joints, higher than the roof.
        k.box(-w, -4.6, 4.2, 17, d - 7, d + .5, 'cfcdc6', 'b', top='9c9d9a')
        for f in range(7):
            for i in range(2):
                a, y = -w + .05 + i * 2.2, 4.3 + f * 1.8
                k.face([(a, y, d + .52), (a + 2.1, y, d + .52), (a + 2.1, y + 1.72, d + .52), (a, y + 1.72, d + .52)], 'cbc9c2', vary=.05)
        k.box(-4.6, -3.1, 4.2, 12, d - .5, d + .3, '262a2c', 'nb')
        for i, ch in enumerate('박경리문학의집'):
            letters(k, ch, -3.85, 10.7 - i * .82, d + .32, .55, 'e8e8e4', False, .08)
        with k.at(0, d - .5):
            def bay(x0, x1, y0, y1, n, rows, seed):
                for j in range(rows):
                    for i in range(n):
                        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
                        y, t = y0 + (y1 - y0) * j / rows, y0 + (y1 - y0) * (j + 1) / rows
                        lit = (i * 3 + j * 5 + seed) % 7 == 1
                        k.face([(a, y, .1), (b, y, .1), (b, t, .1), (a, t, .1)], ['b99a68'] * 2 + ['ecd19c'] * 2 if lit else glass, glow=lit)
                    k.box(x0, x1, y0 + (y1 - y0) * j / rows - .05, y0 + (y1 - y0) * j / rows + .05, .1, .2, white, 'nb')
                for i in range(n + 1):
                    a = x0 + (x1 - x0) * i / n
                    k.box(a - .05, a + .05, y0, y1, .1, .26, white, 'nbt')
            bay(-3, w - .1, 4.3, 8.4, 7, 3, 0)
            k.box(-3.1, w + .3, 8.4, 9, 0, .5, white, 'n')
            bay(-2.7, 6.9, 9, 11.4, 6, 2, 4)
            k.box(-4.6, w + 1, 11.6, 12.3, -5, 1.6, white, '')
            k.face([(-4.4, 12.3, .05), (w, 12.3, .05), (w, 15.4, .05), (-4.4, 15.4, .05)], '3c4a50')
            bay(-4.2, w - .4, 12.6, 15.1, 5, 2, 2)
            for x in (-4.4, -.6, 4.2, w):
                k.box(x - .2, x + .2, 12.3, 15.4, .3, 1.1, CONCRETE, 'bt')
        k.box(-w - .2, w + 1.1, 15.4, 16.1, -d - .3, d + 1.3, white, '')
        k.box(-w + .5, w, 16.1, 16.25, -d, d - 6, 'a9b6bd', 'b')
        for i in range(4):
            k.box(-6.5, -3.2, 16.2, 17, -d + 1 + i * 1.7, -d + 2 + i * 1.7, '8a9192', 'b')
        # Side and rear walls: panel joints and plain windows.
        for ox, oz, yaw, half in ((w, 0, pi / 2, d - .6), (-w + .4, 0, -pi / 2, d - .6), (0, -d, pi, w - .4)):
            with k.at(ox, oz, yaw):
                for f in range(4):
                    y = 4.4 + f * 2.85
                    k.box(-half, half, y - .06, y, 0, .04, 'a3a19a', 'nb')
                    for i, x in enumerate((-6, -2, 2, 6)):
                        if yaw < 0 and x > 2:
                            continue
                        window(k, x, y + .8, 1.7, 1.4, 1, (i + f * 3) % 5 == 0, False, DARK)
        # Black terrace wall that hides the ground floor, door level deck, stair and folded ramp.
        z0, z1 = d, d + 4.5
        k.box(-w + .6, 13, -3, 4.1, z0, z1, '2c3032', 'b', top='8f8c84')
        for x in range(7):
            k.box(-w + .6 + x * 3.06, -w + .64 + x * 3.06, -.2, 4.1, z1, z1 + .03, '4a4f51', 'nbt')
        k.box(-w + .6, -4.2, 4.1, 5.2, z1 - .25, z1, '2c3032', 'b')
        k.box(3, 13, 4.1, 5.2, z1 - .25, z1, '2c3032', 'b')
        letters(k, '박경리문학의집', -5.6, 3.9, z1 + .05, .42, 'e8e8e4', False, .07)
        k.box(-3.9, -1.4, 3.9, 4.12, z1, z1 + 1.7, '55585a', '')

        def ramp(x0, y0, x1, y1, za, zb):
            k.face([(x0, y0, zb), (x1, y1, zb), (x1, y1, za), (x0, y0, za)] if x1 > x0 else [(x1, y1, zb), (x0, y0, zb), (x0, y0, za), (x1, y1, za)], '77756f', (0, 1, 0))
            k.face([(x0, y0 - .35, za), (x1, y1 - .35, za), (x1, y1 - .35, zb), (x0, y0 - .35, zb)], '4a4d4f', (0, -1, 0))
            for z, o in ((za, -1), (zb, 1)):
                k.face([(x0, y0 - .35, z), (x1, y1 - .35, z), (x1, y1 + .05, z), (x0, y0 + .05, z)], 'cfcdc6', (0, 0, o))
                for h in (.45, .75, 1.05):
                    k.beam((x0, y0 + h, z), (x1, y1 + h, z), .05, .05, '2f3436', ends=False)
                for i in range(8):
                    x, y = x0 + (x1 - x0) * i / 7, y0 + (y1 - y0) * i / 7
                    k.box(x - .03, x + .03, y, y + 1.05, z - .03, z + .03, '2f3436', 'bt')
        ramp(-1.4, 4.1, 14, 2.3, z1 + .1, z1 + 1.7)
        ramp(15.4, 2.3, .5, .15, z1 + 1.9, z1 + 3.5)
        k.box(14, 15.6, 1.95, 2.3, z1 + .1, z1 + 3.5, '77756f', '')
        for x, y in ((14.8, 1.95), (9, 1.05)):
            k.box(x - .3, x + .3, -3, y, z1 + 1.6, z1 + 2.2, 'b9b7b0', 'bt')
        for i in range(14):
            x, y = -3.9 - i * .32, 3.95 - i * .28
            k.box(x - .34, x, y - .3, y, z1 + .1, z1 + 1.6, '5d6062', '')
        for z in (z1 + .1, z1 + 1.6):
            k.beam((-3.9, 5, z), (-8.4, 1.1, z), .05, .05, '2f3436', ends=False)


def garden(k):
    # Flat lawn of the yard, with a bank down to the natural slope.
    lawn = [(-13, 17.8), (5.6, 14), (9, 3), (27, 1), (37, 8), (38, 26), (34, 42), (20, 51), (-2, 50), (-12, 42)]
    y = .3
    cx, cz = 13, 27
    for i, (a, b) in enumerate(zip(lawn, lawn[1:] + lawn[:1])):
        rings = [(1.05, y - 2.2), (1, y), (.6, y + .04), (0, y + .06)]
        for (ka, ya), (kb, yb) in zip(rings, rings[1:]):
            pts = [(cx + (p[0] - cx) * s, yy, cz + (p[1] - cz) * s) for p, s, yy in ((a, ka, ya), (b, ka, ya), (b, kb, yb), (a, kb, yb))]
            if kb == 0:
                pts = pts[:3]
            g = k.rng.choice(['6f8848', '78904e', '688044'])
            k.face(pts, tint(g, .7) if ya < 0 else g, (0, 1, 0), vary=.07)
        n = max(2, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.9))
        for j in range(n):
            # Low field-stone kerb around the yard.
            t = (j + .5) / n
            x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            if i in (0, 1) or (i == 2 and .15 < t < .4):
                continue
            s = k.rng.uniform(.42, .72)
            stone(k, x, y + .02, z, s * 1.15, s * .8, k.rng.choice(['8d867a', 'a29a8c', '7b766d']), 5)
    # Stepping stones from the park walk to the porch and round to the pond.
    for i in range(15):
        t = i / 14
        x, z = 26 - 28.4 * t, 5 + 14 * sin(t * pi * .62) + 2.2 * t
        k.lathe([(.5, y - .05), (.46, y + .13), (0, y + .15)], 'b5ada0', 6, x, z, a0=t * 4, a1=t * 4 + tau, vary=.1)
    # Pond with a rock rim, lily pads and a small spill.
    px, pz = 21, 32
    rim = [(px + 4.6 * cos(a) * (1 + .13 * sin(3 * a)), pz + 3.1 * sin(a) * (1 + .1 * cos(2 * a))) for a in (tau * i / 18 for i in range(18))]
    k.face([(x, y + .15, z) for x, z in rim], ['3d5a57', '48675f'] * 9, (0, 1, 0))
    for x, z in rim:
        s = k.rng.uniform(.48, .8)
        stone(k, x, y - .05, z, s, s * .9, k.rng.choice(['938c80', '7d786e', 'aaa295', '6f6b62']), 7)
    for i in range(9):
        a, r = i * 2.4, .55 + .28 * i
        k.lathe([(.32, y + .18), (0, y + .2)], k.rng.choice(['5c8a45', '6d9a4e']), 7, px + r * cos(a) * 1.1, pz + r * sin(a) * .75)
    # The broad pale rock of the front garden and a hoe laid beside it.
    stone(k, 5, y - .1, 24.5, 1.9, .85, 'd6d1c4', 11)
    stone(k, 6.6, y - .1, 25.3, .9, .5, 'cbc5b8', 8)
    k.beam((3.3, y + .13, 26.6), (3.9, y + .13, 27.1), .05, .05, '8a6237')
    k.face([(3.9, y + .15, 27.0), (4.16, y + .15, 27.08), (4.02, y + .15, 27.34)], '4a4c4e', (0, 1, 0))
    # Vegetable plot: hoed ridges with rows of greens.
    k.box(-9.8, 1.8, y - .3, y + .1, 33.4, 44.6, '6b5440', 'b')
    for r in range(8):
        z = 34.4 + r * 1.35
        a, b, c = (-9.5, z - .45), (-9.5, z + .45), y + .42
        for z0, z1, s in ((a[1], z, -1), (b[1], z, 1)):
            k.face([(-9.5, y + .1, z0), (1.5, y + .1, z0), (1.5, c, z1), (-9.5, c, z1)], '7c6149', (0, .6, s), vary=.06)
        for i in range(9):
            x = -8.9 + i * 1.22 + .2 * (r % 2)
            tall = (.26, .4, .22, .5)[r % 4] * k.rng.uniform(.8, 1.2)
            g = ('5f8a3c', '4d7a37', '86a34b', '557f3f')[r % 4]
            a0 = k.rng.uniform(0, 1.5)
            for j in range(4):
                # Four drooping leaves around the stalk.
                t = a0 + j * tau / 4
                k.face([(x, c - .02, z), (x + .34 * sin(t + .5), c + tall, z + .34 * cos(t + .5)), (x + .2 * sin(t - .3), c + tall * .9, z + .2 * cos(t - .3))],
                       [tint(g, .6), tint(g, 1.15), g], (0, 1, 0), vary=.14)
    # Earthenware jars on a low stone stand behind the kitchen side.
    k.box(-19.4, -15.4, -.9, .45, 9.6, 13, STONE, 'b', vary=.05)
    for i in range(9):
        s = (.42, .34, .5)[i % 3]
        x, z = -18.8 + 1.3 * (i % 3) + .1 * (i // 3), 10.3 + 1.0 * (i // 3)
        k.lathe([(s * .6, .45), (s, .45 + s * 1.1), (s * .72, .45 + s * 2), (s * .8, .45 + s * 2.05), (s * .74, .45 + s * 2.2), (0, .45 + s * 2.4)],
                '5a3b2b', 7, x, z, vary=.12)
    walk = 'b9ab95'
    ribbon(k, [(6, -40), (11, -31), (17.5, -24.5), (21.5, -14), (17, -6), (11, 1), (8.6, 5)], 2.8, walk)
    ribbon(k, [(19, -21), (25.6, -20.4)], 2.4, walk)
    ribbon(k, [(35, -10.6), (31, -7), (25, -2), (24.4, 4)], 2.4, walk)
    # Benches and garden lamps along the walk.
    for x, z, a in ((25.8, -12, -1.4), (13, -8.2, .8), (31, 20, -1.57), (10.5, 41, 3.0)):
        g = max(ground(x, z), .33 if z > 2 else -9)
        with k.at(x, z, a, g):
            for sx in (-.7, .7):
                k.box(sx - .09, sx + .09, -.4, .42, -.22, .22, '8d877c', 'b')
            for i in range(4):
                k.box(-.95, .95, .42, .48, -.25 + .13 * i, -.15 + .13 * i, WOOD, '', vary=.1)
    for x, z in ((13.5, -26), (17.2, -18), (13.4, -5.4), (30, -4.2), (9.4, 18.5), (15.4, 40.5), (30.5, 28)):
        g = max(ground(x, z), .33 if z > 2 else -9)
        k.box(x - .07, x + .07, g - .4, g + 2.5, z - .07, z + .07, DARK, 'b')
        k.box(x - .13, x + .13, g + 2.5, g + 2.85, z - .13, z + .13, WARM, '', glow=True)
        k.box(x - .2, x + .2, g + 2.85, g + 2.93, z - .2, z + .2, DARK, '')
    # Round white lamp in front of the terrace wall.
    k.lathe([(.12, -5.6), (.12, -3.6)], DARK, 6, 7, -32)
    k.lathe([(0, -3.6), (.35, -3.45), (.45, -3.1), (.35, -2.75), (0, -2.6)], 'e9e6dc', 8, 7, -32)
    for x, z, h, s in ((13.5, 9.5, 8.2, 3), (31, 13, 9, 5), (-8, 27.5, 7.4, 8)):
        k.pine(x, z, h, (.5 - s * .1, .4), 1, s, y=.25)


def stone(k, x, y, z, r, h, color, n):
    """Weathered boulder: an uneven waist and a crowned top."""
    p = k.rng.uniform(0, 1)
    ring = [[(x + r * m * k.rng.uniform(.8, 1.15) * cos(tau * (i + p) / n), y + h * u * k.rng.uniform(.85, 1.12),
              z + r * .8 * m * k.rng.uniform(.8, 1.15) * sin(tau * (i + p) / n)) for i in range(n)] for m, u in ((1, .12), (.74, .82))]
    for i in range(n):
        j = (i + 1) % n
        out = (ring[0][i][0] - x, .3, ring[0][i][2] - z)
        k.face([ring[0][i], ring[0][j], ring[1][j], ring[1][i]], [tint(color, .66)] * 2 + [color] * 2, out, vary=.08)
        k.face([ring[1][i], ring[1][j], (x, y + h, z)], [color, color, tint(color, 1.1)], (0, 1, 0), vary=.05)


if __name__ == '__main__':
    kit = Kit('Wonju Literature Park', (.95, .74, .46), .82, .02, 23)
    garden(kit)
    house(kit)
    cafe(kit)
    literature_house(kit)
    kit.save('lit-wonju-parkkyongni')
