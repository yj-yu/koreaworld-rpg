"""Bangtaesan recreation forest, Inje: the row houses rebuilt in 2025 beside the Jeokgari stream.

python3 scripts/blender/gen_hero_forest_inje_bangtaesan.py. Metres, +Y up, +Z south (towards the stream), +X east.
The seven flat roofs and the courts were read from a satellite picture. Facades and heights are estimates.
"""
from math import atan2, hypot
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import letters  # noqa: E402
from gen_hero_donghae_mukho_lighthouse import Kit  # noqa: E402

TIMBER, PLASTER, FASCIA, GRAVEL, GLASS, LIT = 'a67c52', 'd9d3c6', '3f4447', 'c9c8c1', '33474c', 'ffd9a0'
# Corners north west, north east, south east, south west; ground level; wall height; cladding; number of units.
HOUSES = [
    ([(-26.8, -7.3), (-23.6, -10.5), (-20.5, -7.7), (-23.6, -4.5)], -2.9, 4.4, TIMBER, 1),
    ([(-19.0, -11.8), (-13.2, -10.0), (-14.5, -5.0), (-20.0, -6.8)], -2.4, 5.0, PLASTER, 1),
    ([(-3.5, -6.5), (6.2, -3.9), (5.0, 1.0), (-4.7, -2.3)], .2, 5.4, TIMBER, 2),
    ([(-15.4, 4.1), (-9.5, 5.3), (-10.4, 9.1), (-16.1, 8.1)], -1.6, 4.4, PLASTER, 1),
    ([(-8.7, 3.9), (-3.8, 4.8), (-4.7, 9.6), (-9.7, 8.6)], -1.2, 4.9, TIMBER, 1),
    ([(12.1, 5.3), (16.6, 6.5), (14.2, 17.4), (9.2, 15.9)], 2.2, 5.6, TIMBER, 2),
    ([(17.6, 10.7), (26.5, 12.9), (25.5, 15.7), (16.7, 15.3)], 3.4, 4.5, PLASTER, 1)]


def wall(k, a, b, y, h, color, openings, n):
    """Boarded wall from a to b, outside on the right of the walk; openings are (u0, u1, v0, v1, lit)."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    k.push(a[0], y, a[1], -atan2(b[1] - a[1], b[0] - a[0]))
    k.quad('8b8881', [(0, -4, .04), (L, -4, .04), (L, .25, .04), (0, .25, .04)], vary=.03)
    step = .42 if color == TIMBER else 1.3
    m = max(1, round(L / step))
    us = sorted({0, L, *(L * i / m for i in range(m)), *(v for o in openings for v in o[:2])})
    for p, q in zip(us, us[1:]):
        if q - p < .02:
            continue
        hit = next((o for o in openings if o[0] - .01 < p and q < o[1] + .01), None)
        for v0, v1 in (((.25, hit[2]), (hit[3], h)) if hit else ((.25, h),)):
            if v1 - v0 > .03:
                k.quad(color, [(p, v0, 0), (q, v0, 0), (q, v1, 0), (p, v1, 0)], vary=.1 if color == TIMBER else .02)
    for u0, u1, v0, v1, lit in openings:
        d = -.22
        k.quad(LIT if lit else GLASS, [(u0, v0, d), (u1, v0, d), (u1, v1, d), (u0, v1, d)], glow=lit, vary=.08)
        for q in ([(u0, v0, 0), (u0, v0, d), (u0, v1, d), (u0, v1, 0)], [(u1, v0, d), (u1, v0, 0), (u1, v1, 0), (u1, v1, d)],
                  [(u0, v1, d), (u1, v1, d), (u1, v1, 0), (u0, v1, 0)], [(u0, v0, 0), (u1, v0, 0), (u1, v0, d), (u0, v0, d)]):
            k.quad(FASCIA, q, vary=0)
        parts = max(1, round((u1 - u0) / 1.1))
        for i in range(1, parts):
            k.box(FASCIA, u0 + (u1 - u0) * i / parts, v0, d + .04, .07, v1 - v0, .08)
        if v1 - v0 > 2.6:
            k.box(FASCIA, (u0 + u1) / 2, v0 + 2.2, d + .04, u1 - u0, .07, .08)
    k.pop()
    return L


def house(k, i):
    c, y, h, color, units = HOUSES[i]
    size = [hypot(c[j][0] - c[(j + 1) % 4][0], c[j][1] - c[(j + 1) % 4][1]) for j in range(4)]
    nw, ne, se, sw = c
    # Tall glass towards the stream, a door and small windows on the yard side.
    south, L = [], size[2]
    if L > 6:
        for j in range(units):
            a = L * j / units
            south += [(a + .6, a + L / units - .8, .3, 3.3, j % 2 == 0)]
    else:
        south = [(.7, L - .7, .3, 3.4, i % 2 == 0)]
    wall(k, sw, se, y, h, color, south, units)
    north, L = [(.7, 1.7, .25, 2.4, False), (size[0] - 1.7, size[0] - .8, 1.5, 2.5, i % 3 == 0)], size[0]
    wall(k, ne, nw, y, h, color, north, units)
    for a, b, L, s in ((se, ne, size[1], 1), (nw, sw, size[3], 0)):
        if L > 8:
            op = [(.9, 3.6, .3, 3.2, True), (L - 4.4, L - 1.2, .3, 3.2, False)] if not s else [(2, 3, .25, 2.4, False), (L - 3, L - 2, .25, 2.4, False), (4.6, 5.8, 1.6, 2.6, True)]
        else:
            op = [(L / 2 - .7, L / 2 + .7, 1.2, 2.7, (i + s) % 3 == 0)]
        wall(k, a, b, y, h, color, op, units)
    # Flat roof behind a dark metal edge, clerestory box where the ceiling is raised.
    k.quad(GRAVEL, [(x, y + h - .12, z) for x, z in (sw, se, ne, nw)], vary=.02)
    ring = [sw, se, ne, nw]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        k.beam(FASCIA, (a[0], y + h - .02, a[1]), (b[0], y + h - .02, b[1]), .34, .42, vary=.02)
    # Deck in front with a low rail.
    dx, dz = (se[0] - sw[0]) / size[2], (se[1] - sw[1]) / size[2]
    ox, oz = -dz * 1.7, dx * 1.7
    k.prism('8a6a4c', [sw, se, (se[0] + ox, se[1] + oz), (sw[0] + ox, sw[1] + oz)], y - 3, y + .26, vary=.03)
    k.rail('4a4e50', [(sw[0] + ox * .95, y + .26, sw[1] + oz * .95), (se[0] + ox * .95, y + .26, se[1] + oz * .95)], 1.0, 1.4, (1, .5), .05)
    # Step at the door.
    k.box('a7a297', ne[0] + (nw[0] - ne[0]) * .22, y - .6, ne[1] + (nw[1] - ne[1]) * .22 - .5, 1.6, .75, 1.0, yaw=-atan2(dz, dx))


def yard(k):
    # Pale paving between the houses and the clipped green courts, stepped with the ground.
    for color, y, plan in (
            ('bdb8aa', .1, [(-6.4, -8.2), (7.4, -4.6), (6.2, 3.0), (-7.4, -.6)]),
            ('bdb8aa', 2.1, [(8.2, 3.6), (18.0, 6.2), (15.6, 19.4), (7.6, 17.2)]),
            ('bdb8aa', -2.55, [(-28.4, -7.6), (-23.6, -12.4), (-11.6, -9.0), (-14.0, -2.6), (-23.6, -2.8)]),
            ('bdb8aa', -1.3, [(-13.4, -2.4), (-7.4, -.6), (-3.0, 3.6), (-9.0, 3.4)]),
            ('6d8a45', .16, [(-9.2, -9.4), (-5.2, -8.4), (-5.9, -2.0), (-9.4, -2.4)]),
            ('6d8a45', -1.4, [(-19.8, .0), (-14.8, .8), (-16.6, 8.4), (-21.4, 7.0)]),
            ('6d8a45', 1.2, [(-1.0, 4.6), (7.0, 6.6), (5.4, 13.6), (-2.0, 11.4)])):
        k.prism('8d877b', plan, y - 2.5, y, top=False, shade=lambda x, yy, z, y=y: .7 if yy < y - 1 else 1)
        k.prism(color, plan, y - .02, y, vary=.02)
    # Screen fences between neighbours, sign board and low lamps.
    for a, b, y in (((8.4, 4.0), (7.0, 11.0), 1.4), ((-20.2, -4.4), (-13.4, -2.6), -2.5)):
        for j in range(9):
            t = j / 8
            k.box('8a6646', a[0] + (b[0] - a[0]) * t, y - .3, a[1] + (b[1] - a[1]) * t, .5, 1.9, .06, yaw=-atan2(b[1] - a[1], b[0] - a[0]), vary=.1)
    for x in (-3.6, -.2):
        k.box('6a4a30', x, -.6, -9.3, .16, 2.6, .16)
    k.box('7b5434', -1.9, .9, -9.3, 3.2, .85, .1)
    k.push(-1.9, .0, -9.36, 3.14159)
    letters(k, '방태산', 0, 1.05, .02, .52, 'efe6d2', depth=.05, weight=.14)
    k.pop()
    for x, z, y in ((-7, -.4, .1), (7.4, .6, .1), (8.4, 17.4, 2.1), (-14.6, -2.6, -2.5), (17.4, 9.4, 2.1)):
        k.box('3f4447', x, y - .3, z, .14, 1.1, .14)
        k.box(LIT, x, y + .8, z, .18, .14, .18, glow=True)
    # Stream boulders and pines left between the houses.
    for i in range(16):
        x = -20 + 2.6 * i + k.rng.uniform(-.8, .8)
        z = 14.5 + .28 * (x + 20) + k.rng.uniform(-1.2, 1.2)
        if 6 < x < 28 and z < 21:
            z = 21.5
        r = k.rng.uniform(.5, 1.1)
        y = -1.6 + .14 * (x + 20)
        k.lathe(k.rng.choice(('8b8578', '777267', '9a9384')), x, z, [(y - 1.2, r), (y + r * .3, r * .95), (y + r * .75, r * .45)], 6, start=i, smooth=False, vary=.12)
    for x, z, y, h in ((1.5, 9.5, 1.2, 8), (4.5, 11.5, 1.2, 9.5), (-18.5, 4.6, -1.4, 8.5), (-7.4, -6.2, .1, 7)):
        k.pine(x, y, z, h, int(h), .06)


def build():
    k = Kit('forest-inje-bangtaesan', 241)
    for i in range(len(HOUSES)):
        house(k, i)
    yard(k)
    print(k.tris())
    return k


if __name__ == '__main__':
    build().export()
