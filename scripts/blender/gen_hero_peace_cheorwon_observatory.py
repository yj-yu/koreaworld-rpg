"""Cheorwon peace observatory: hilltop viewing hall and its slope monorail.

python3 scripts/blender/gen_hero_peace_cheorwon_observatory.py
+Z looks north over the plain. The track leaves behind the hall for the reservoir.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('peace-cheorwon-observatory', 53, rough=.8)
WALL, TRIM, GLASS, FRAME = 'cfcbbf', 'a9a69c', '2c3f48', '4a5052'
A, B = (12, -17), (132.3, -125.5)
# Surveyed ground along the track, relative to the terrace.
GROUND = [
    -1.6, -2.2, -3.0, -4.0, -5.4, -6.7, -7.9, -9.3, -10.8, -12.2, -14.3, -16.5, -18.6,
    -20.8, -23.1, -25.2, -27.0, -28.8, -30.6, -32.3, -33.6, -34.5, -35.5,
]


def facade(a, b, y0, y1, bays, mullions=2, sill=.7, lit=0, wall=WALL, proud=.0, transom=True):
    """Framed window band from plan point a to b, seen with b on the right."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, nz = -uz, ux
    yaw = atan2(nx, nz)

    def at(u, y, d):
        return a[0] + ux * u + nx * (d + proud), y, a[1] + uz * u + nz * (d + proud)

    def quad(u0, u1, v0, v1, d, c, glow=False):
        m.face([at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d)], c, glow)
    w = L / bays
    top = y1 - .55
    shade = [tone(wall, .86)] * 2 + [wall] * 2
    if sill > 0:
        quad(0, L, y0, y0 + sill, 0, shade)
    quad(0, L, top, y1, 0, wall)
    m.face([at(0, y0 + sill, 0), at(L, y0 + sill, 0), at(L, y0 + sill, -.3), at(0, y0 + sill, -.3)], tone(wall, 1.05))
    m.face([at(0, top, -.3), at(L, top, -.3), at(L, top, 0), at(0, top, 0)], tone(wall, .5))
    for i in range(bays):
        u0, u1 = i * w + .17, (i + 1) * w - .17
        c = tone(GLASS, .8 + .5 * noise(i * 1.7, y0))
        quad(u0, u1, y0 + sill, top, -.3, [tone(c, .8)] * 2 + [tone(c, 1.5)] * 2)
        if lit and (i * 7 + int(y0)) % lit != 0:
            quad(u0 + .12, u1 - .12, top - .75, top - .12, -.26, 'ffe0ad', True)
        for k in range(mullions + 1):
            u = u0 + (u1 - u0) * k / mullions
            m.box(at(u, (y0 + sill + top) / 2, -.22), (.07, top - y0 - sill, .12), FRAME, yaw, bottom=False)
        if transom:
            m.box(at((u0 + u1) / 2, y0 + sill + (top - y0 - sill) * .68, -.23), (u1 - u0, .06, .1), FRAME, yaw)
        m.box(at((u0 + u1) / 2, y0 + sill + .03, .03), (u1 - u0 + .1, .08, .2), TRIM, yaw)
    for i in range(bays + 1):
        u = min(L - .17, max(.17, i * w))
        m.box(at(u, (y0 + y1) / 2, -.13), (.34, y1 - y0, .36), wall, yaw, vary=.03, bottom=False)


def ring(x0, x1, z0, z1, y0, y1, bays_x, bays_z, **kw):
    facade((x0, z1), (x1, z1), y0, y1, bays_x, **kw)
    facade((x1, z1), (x1, z0), y0, y1, bays_z, **kw)
    facade((x1, z0), (x0, z0), y0, y1, bays_x, **kw)
    facade((x0, z0), (x0, z1), y0, y1, bays_z, **kw)


def slab(x0, x1, z0, z1, y, t, color=TRIM):
    m.box(((x0 + x1) / 2, y - t / 2, (z0 + z1) / 2), (x1 - x0, t, z1 - z0), color, vary=.02)


def rail(points, y, color='8d9394', h=1.15, glass=False):
    for a, b in zip(points, points[1:]):
        L = hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(L / 1.5))
        for i in range(n + 1):
            t = i / n
            m.box((a[0] + (b[0] - a[0]) * t, y + h / 2, a[1] + (b[1] - a[1]) * t), (.07, h, .07), color, bottom=False)
        for v in ((h, .8, .5, .2) if not glass else (h,)):
            m.beam((a[0], y + v, a[1]), (b[0], y + v, b[1]), .06 if v == h else .03, .06 if v == h else .03, color)


def hall():
    # Terrace podium with a buried skirt.
    m.box((0, -2.55, 1.5), (44, 5.2, 31), '8f8a7d', vary=0, bottom=False)
    for i in range(22):
        for j in range(4):
            x, z = -21 + 2 * i, (11.0 + 1.75 * j)
            m.box((x, .06, z), (1.96, .08, 1.71), mix('a39c8d', 'b9b2a2', noise(i * .7, j)), vary=.08, bottom=False)
    # Exhibition floor, observation floor, set back upper floor.
    ring(-17, 17, -6.5, 6, .02, 4.2, 10, 4, sill=.9, lit=3)
    slab(-18.2, 18.2, -7.2, 9.2, 4.65, .5)
    facade((-17.6, 8.6), (17.6, 8.6), 4.65, 9.0, 12, mullions=1, sill=.45, lit=5, transom=False)
    facade((17.6, 8.6), (17.6, -6.6), 4.65, 9.0, 5, sill=.45, lit=4, transom=False)
    facade((17.6, -6.6), (-17.6, -6.6), 4.65, 9.0, 11, sill=1.1, lit=3)
    facade((-17.6, -6.6), (-17.6, 8.6), 4.65, 9.0, 5, sill=.45, lit=4, transom=False)
    slab(-19.4, 19.4, -8, 10.6, 9.5, .55, 'b9b6ab')
    slab(-19.5, 19.5, -8.1, 10.7, 9.62, .16, '6d7374')
    for i in range(9):
        x = -16.8 + 4.2 * i
        m.lathe(x, 8.1, [(.3, 0), (.27, .25), (.25, 4.15)], 'b4b0a4', 10, cap=False)
        m.beam((x, 9.05, 10.4), (x, 9.05, 6), .18, .22, '7f8485')
    ring(-10.5, 10.5, -5.4, 3.4, 9.62, 13.0, 7, 3, sill=1.0, lit=4)
    slab(-11.6, 11.6, -6.4, 4.4, 13.45, .5, 'b9b6ab')
    rail([(-19, -7.6), (-19, 10.2), (19, 10.2), (19, -7.6)], 9.62)
    # Roof plant, mast and stair head.
    m.box((-6.5, 14.4, -2.5), (4.2, 1.9, 3.2), 'b7b3a7')
    m.box((-6.5, 15.4, -2.5), (4.6, .16, 3.6), TRIM)
    m.beam((7, 13.4, -2), (7, 19.6, -2), .14, .14, '9ba0a1')
    for y in (15, 16.6, 18.2):
        m.beam((6.3, y, -2), (7.7, y, -2), .05, .05, '9ba0a1')
    for k in range(3):
        m.beam((7, 17.5, -2), (7 + 2.2 * cos(k * 2.1), 13.45, -2 + 2.2 * sin(k * 2.1)), .02, .02, '9ba0a1')
    # Entrance on the south side with a canopy and broad steps.
    m.box((0, 2.0, -6.62), (6.4, 3.6, .2), '26353c')
    for i in range(5):
        m.box((-3.2 + 1.6 * i, 2.0, -6.75), (.1, 3.5, .12), FRAME)
    m.face([(-3, 3.0, -6.74), (-3, 3.6, -6.74), (3, 3.6, -6.74), (3, 3.0, -6.74)], 'ffe0ad', True)
    slab(-4.6, 4.6, -11, -6.4, 4.1, .36, '8b9091')
    for x in (-4.1, 4.1):
        m.lathe(x, -10.4, [(.2, 0), (.16, .15), (.16, 3.75)], '8b9091', 10, cap=False)
    for i in range(5):
        m.box((0, -.02 - .15 * i, -14.0 - .38 * i), (9, .3, .42), 'a49e90', bottom=False)
    # North terrace: glass free railing, binocular stands and flag poles.
    rail([(-21.8, -13.6), (-21.8, 16.6), (21.8, 16.6), (21.8, -13.6)], .08)
    for i in range(8):
        x = -15.75 + 4.5 * i
        m.lathe(x, 15.4, [(.24, .1), (.08, .18), (.07, 1.12)], '5d6466', 8, cap=False)
        m.beam((x - .13, 1.28, 15.15), (x - .13, 1.4, 15.85), .17, .2, '3f5f78')
        m.beam((x + .13, 1.28, 15.15), (x + .13, 1.4, 15.85), .17, .2, '3f5f78')
        m.box((x, .16, 14.9), (.7, .16, .5), '8b867a')
    for i in range(3):
        m.lathe(-20.4 + 1.5 * i, -11.5, [(.09, .1), (.05, 9.2), (.09, 9.25), (.0, 9.4)], 'c9cccc', 6)
    # Relief model table and benches used for the briefing outdoors.
    m.box((0, .6, 12.8), (4.4, .9, 1.5), '8a8274')
    m.box((0, 1.08, 12.8), (4.6, .1, 1.7), '5e6f49')
    for x in (-11, -6, 6, 11):
        m.box((x, .52, 12.6), (2.2, .1, .55), '8e6f4e')
        for q in (-.8, .8):
            m.box((x + q, .28, 12.6), (.12, .42, .45), '62676a')
    for x in (-21, -7, 7, 21):
        m.lathe(x, 16.2, [(.07, .1), (.05, 3.3)], '5c6264', 6, cap=False)
        m.box((x, 3.4, 16.2), (.34, .2, .34), 'ffe2ae', glow=True)


def at(t):
    k = min(len(GROUND) - 2, int(t * (len(GROUND) - 1)))
    f = t * (len(GROUND) - 1) - k
    g = GROUND[k] + (GROUND[k + 1] - GROUND[k]) * f
    return A[0] + (B[0] - A[0]) * t, g, A[1] + (B[1] - A[1]) * t


def monorail():
    # Smooth the ground profile, then carry a twin rail beam on trestles.
    n = 44
    prof = []
    for i in range(n + 1):
        samples = [at(min(1, max(0, (i + d) / n))) for d in range(-4, 5)]
        x, _, z = at(i / n)
        prof.append((x, sum(p[1] for p in samples) / 9 + 1.7, z))
    d = hypot(B[0] - A[0], B[1] - A[1])
    ux, uz = (B[0] - A[0]) / d, (B[1] - A[1]) / d
    sx, sz = -uz, ux
    off = lambda p, s, y=0: (p[0] + sx * s, p[1] + y, p[2] + sz * s)
    for a, b in zip(prof, prof[1:]):
        m.beam(a, b, .42, .62, 'b0b4b2')
        for s in (-.52, .52):
            m.beam(off(a, s, .1), off(b, s, .1), .1, .12, '71787a')
        m.beam(off(a, 1.55, .12), off(b, 1.55, .12), .7, .06, '8a8f8e')
        m.beam(off(a, 1.9, 1.1), off(b, 1.9, 1.1), .05, .05, 'c2a13e')
    for i in range(0, n + 1, 2):
        p = prof[i]
        g = at(i / n)[1]
        m.beam(off(p, -.6, -.28), off(p, 1.9, -.28), .16, .2, '7b8183')
        m.beam((p[0], g - 1.6, p[2]), (p[0], p[1] - .3, p[2]), .3, .3, '8f9494')
        m.beam(off(p, 1.9, .1), off(p, 1.9, 1.1), .05, .05, 'c2a13e')
        m.box((p[0], g - .1, p[2]), (.95, .7, .95), '98948a')
    # Two coupled cabins, one on the climb and one waiting at the lower stop.
    for where in (.36, .955):
        for c in (-1, 1):
            t = where + c * 3.25 / d
            i = min(n - 1, int(t * n))
            f = t * n - i
            p = tuple(prof[i][k] + (prof[i + 1][k] - prof[i][k]) * f for k in range(3))
            car(p, atan2(ux, uz))
    for t in (.985, .012):
        x, g, z = at(t)
        y = prof[round(t * n)][1]
        c, s = cos(atan2(ux, uz)), sin(atan2(ux, uz))
        for lz in (-4.2, 0, 4.2):
            px, pz = x + 3.4 * c + lz * s, z - 3.4 * s + lz * c
            m.beam((px, g - 2, pz), (px, y + 3.3, pz), .18, .18, '8b9091')
        cx, cz = x + 2.4 * c, z - 2.4 * s
        m.box((cx, y + 3.4, cz), (5.4, .2, 10.4), '6b8a96', atan2(ux, uz))
        m.box((cx + 1.0 * c, y - .05, cz - 1.0 * s), (2.6, .3, 10), '9d988b', atan2(ux, uz))
        m.box((cx + 1.0 * c, y - 2.2, cz - 1.0 * s), (2.3, 4.2, 9.6), '8b867a', atan2(ux, uz))
        m.box((cx, y + 3.26, cz), (.2, .08, 8), 'ffe2ae', atan2(ux, uz), True)


def car(p, yaw):
    c, s = cos(yaw), sin(yaw)

    def q(x, y, z):
        return p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c
    m.box(q(0, .72, 0), (1.9, .5, 5.7), 'd9a52e', yaw)
    m.box(q(0, 1.02, 0), (1.96, .12, 5.8), 'e9e6da', yaw)
    m.box(q(0, 1.7, 0), (1.76, 1.3, 5.5), '26363e', yaw)
    for z in (-2.72, -1.36, 0, 1.36, 2.72):
        for x in (-.89, .89):
            m.box(q(x, 1.7, z), (.1, 1.3, .13), 'e9e6da', yaw)
    m.box(q(0, 2.43, 0), (1.98, .2, 5.9), 'e9e6da', yaw)
    m.box(q(0, 2.57, 0), (1.3, .12, 4.4), 'b9bdbb', yaw)
    m.box(q(0, 2.29, 0), (1.5, .06, 5), 'ffe2ae', yaw, True)


hall()
monorail()
if __name__ == '__main__':
    # The track ends 35 m below the terrace, so the file sits 26 m higher and
    # the catalogue lowers it again with yOff.
    m.save(lift=26)
