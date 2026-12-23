"""Jangho station of the Samcheok marine cable car. python3 scripts/blender/gen_hero_samcheok_jangho_cablecar.py

Local +X looks along the ropes to the other station. Half of the span belongs to each station,
so the ropes of this model and of gen_hero_samcheok_yonghwa_cablecar.py meet over the bay.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

SHELL, SHADE, DARK = 'eceeeb', 'c3cacb', '3a464c'
SPAN = 911.0
DOCK = 12.4


def smooth(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def hull(k, accent):
    """Swept white shell: a low tail, a swelling body and an open mouth over the platform."""
    n, m = 30, 22

    def section(i):
        t = i / n
        x = -21.5 + 46.5 * t
        half = 5.2 + 7.6 * smooth(t / .42) - 3.6 * smooth((t - .72) / .28)
        top = 13.5 + 9.5 * smooth(t / .62) + 3.2 * smooth((t - .6) / .4)
        base = 5.4 + 13.2 * smooth((t - .72) / .26)
        ring = []
        for j in range(m + 1):
            a = pi * j / m
            c, s = cos(a), sin(a)
            z = half * (abs(c) ** .72) * (1 if c > 0 else -1)
            y = base + (top - base) * abs(s) ** .62
            ring.append((x + 1.6 * abs(s) * smooth((t - .7) / .3), y, z))
        return ring
    rings = [section(i) for i in range(n + 1)]
    for i in range(n):
        for j in range(m):
            q = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]]
            y = sum(p[1] for p in q) / 4
            glazed = 8.6 < y < 11.6 and 2 < i < 24 or 14.4 < y < 18.4 and 9 < i < 25 and j in (3, 4, m - 4, m - 5, 2, m - 3)
            lit = glazed and (i * 7 + j) % 5 == 0
            color = 'ffdca0' if lit else GLASS if glazed else (SHELL if (i // 2) % 2 else 'e2e6e4')
            k.quad(color, q, glow=lit, vary=.02 if not glazed else .08)
            if glazed:
                k.beam(SHELL, q[0], q[1], .12, .16, ends=False)
    # Raised ribs every fourth station and an accent keel line from tail to brow.
    for i in range(0, n + 1, 3):
        k.tube(SHADE, rings[i][1:-1], .16, 4)
    for j in (0, m):
        k.tube(accent, [r[j] for r in rings], .34, 6)
    for s in (5, m - 5):
        k.tube(accent, [(r[s][0], r[s][1] + .05, r[s][2]) for r in rings[8:]], .14, 4)
    # Crest plates growing toward the brow.
    for i in range(6, n - 1):
        x, y, z = rings[i][m // 2]
        h = .5 + 1.5 * smooth((i - 5) / 20)
        k.add(accent, [(x - .7, y - .1, -.12), (x - .7, y - .1, .12), (x + .8, y - .1, .12), (x + .8, y - .1, -.12), (x + .95, y + h, 0)],
              [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], convex=True)
    # Round windows either side of the mouth.
    r = rings[22]
    for j in (6, m - 6):
        x, y, z = r[j]
        s = 1 if z > 0 else -1
        z += s * .22
        disc = [(x + 1.15 * cos(tau * a / 16), y + 1.15 * sin(tau * a / 16), z) for a in range(17)]
        k.tube(DARK, disc, .2, 6)
        k.quad('ffdca0', disc[:-1][::-s], glow=True)
    # Lining under the open brow and the tail bulkhead.
    k.add('8b9496', rings[0], [tuple(range(m, -1, -1))])
    for i in range(21, n):
        for j in range(m):
            q = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]]
            k.quad('8f8370', [(x, y - .35 if 2 < j < m - 2 else y, z * .97) for x, y, z in q][::-1], shade=lambda *_: .7)
    k.tube(SHELL, rings[n], .32, 6)
    return rings


def lower_floors(k, accent, skirt, front):
    """Stone podium, glazed ticket hall, terrace and stairs under the shell."""
    plan = [(-23, -8), (-17, -12.6), (17, -12.6), (22, -8), (22, 8), (17, 12.6), (-17, 12.6), (-23, 8)]
    k.prism('8d897f', plan, -skirt, .5, shade=lambda x, y, z: .7 if y < -2 else 1)
    k.prism('b5b1a6', [(x * .985, z * .98) for x, z in plan], .5, .56)
    body = [(-19, -6), (-14, -10.6), (13, -10.6), (18, -7), (18, 7), (13, 10.6), (-14, 10.6), (-19, 6)]
    k.prism('d6d9d6', body, .5, 5.6)
    for a, b in zip(body, body[1:] + body[:1]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        length = (dx * dx + dz * dz) ** .5
        ux, uz = dx / length, dz / length
        nx, nz = uz, -ux
        n = max(1, round(length / 2.2))
        for i in range(n):
            t0, t1 = length * i / n + .12, length * (i + 1) / n - .12
            lit = (i * 3 + int(abs(dx))) % 4 == 0
            pts = [(a[0] + ux * t + nx * .04, y, a[1] + uz * t + nz * .04) for t, y in ((t0, 1.0), (t0, 4.6), (t1, 4.6), (t1, 1.0))]
            k.quad('ffdca0' if lit else GLASS, pts, glow=lit)
            k.beam(SHELL, (a[0] + ux * (t0 - .12) + nx * .1, .5, a[1] + uz * (t0 - .12) + nz * .1), (a[0] + ux * (t0 - .12) + nx * .1, 5.6, a[1] + uz * (t0 - .12) + nz * .1), .2, .2, ends=False)
            k.beam(SHADE, (pts[0][0], 2.8, pts[0][2]), (pts[3][0], 2.8, pts[3][2]), .08, .08, ends=False)
    k.prism(SHELL, [(x * 1.12, z * 1.12) for x, z in body], 5.4, 5.8, bottom=True)
    # Entrance canopy on the approach side (front = 1 or -1), with a broad stair.
    k.push(0 if front > 0 else -6, 0, 0, 0 if front > 0 else pi)
    k.box(accent, -3, 4.1, 13.2, 8, .28, 5, bottom=True)
    for x in (-6.4, .4):
        k.tube(STEEL, [(x, .5, 15.2), (x, 4.1, 15.2)], .11, 8)
    k.box(DARK, -3, .5, 10.7, 4.4, 2.9, .14)
    for x in (-4.6, -3.55, -2.45, -1.4):
        k.box('ffdca0', x, .7, 10.79, .9, 2.4, .03, glow=True)
    k.steps('a7a297', (-3, -2.6, 18.6), (-3, .5, 12.8), 8, 16, skirt=3)
    for x in (-7, 1):
        k.rail(STEEL, [(x, -2.6, 18.6), (x, .5, 12.8)], 1.05, 1.5)
    k.pop()
    rim = [(x * .97, .55, z * .97 * front) for x, z in plan]
    k.rail(STEEL, rim[:6], 1.15, 2, rows=(1, .66, .33))
    k.rail(STEEL, [rim[5], (2.2, .55, 12.2 * front)], 1.15, 2, rows=(1, .66, .33))
    k.rail(STEEL, [(-8.2, .55, 12.2 * front), rim[6], rim[7], rim[0]], 1.15, 2, rows=(1, .66, .33))
    # Lower jaw: cantilevered departure deck.
    jaw = [(8, -9), (20, -8), (25, -5), (25, 5), (20, 8), (8, 9)]
    k.prism(SHELL, jaw, DOCK - .9, DOCK, bottom=True)
    k.prism('a9a59b', [(x - .2, z * .96) for x, z in jaw], DOCK, DOCK + .04)
    for z in (-6, 6):
        k.beam(SHADE, (17.5, 5.4, z), (23.4, DOCK - .9, z * .75), .7, .9)
        k.beam(SHADE, (13, 5.4, z), (14, DOCK - .9, z), .8, .8)
    k.rail(STEEL, [(20, DOCK, -7.8), (24.7, DOCK, -4.9), (24.7, DOCK, -4.3)], 1.15, 1.4, infill=.35)
    k.rail(STEEL, [(24.7, DOCK, 4.3), (24.7, DOCK, 4.9), (20, DOCK, 7.8)], 1.15, 1.4, infill=.35)
    k.rail(STEEL, [(24.7, DOCK, -.9), (24.7, DOCK, .9)], 1.15, 1.4, infill=.35)
    k.box('77807f', 11, DOCK, 0, .4, 6, 13)


def cabin(k, x, y, z, color):
    """32 seat class cabin hanging y metres up from its floor, with a long hanger arm."""
    k.push(x, y, z)
    k.box(DARK, 0, -.12, 0, 4.0, .3, 2.2, bottom=True)
    k.box(color, 0, .18, 0, 4.3, .85, 2.5, top=1.02)
    k.box(GLASS, 0, 1.03, 0, 4.2, 1.1, 2.4)
    for u in (-2.1, -.75, .75, 2.1):
        for v in (-1.2, 1.2):
            k.box(color, u, 1.0, v, .12, 1.2, .1)
    k.box(color, 0, 2.13, 0, 4.35, .3, 2.55, top=.86, bottom=True)
    k.box('f2f2ec', 0, .5, 0, 4.36, .12, 2.56)
    for s in (-1, 1):
        k.box('ffe2ae', s * 2.17, .55, 0, .03, .16, 1.2, glow=True)
    k.beam(DARK, (0, 2.4, 0), (.35, 4.1, 0), .18, .22)
    k.beam(DARK, (.35, 4.1, 0), (0, 5.3, 0), .18, .22)
    k.box(DARK, 0, 5.2, 0, 3.0, .28, .34, bottom=True)
    for u in (-1.2, -.4, .4, 1.2):
        k.lathe('7c8587', u, 0, [(5.3, .1), (5.5, .1)], 6)
    k.pop()


def ropes(k, drop, cars):
    """Two track ropes and a haul rope a side out to mid span. drop is dock level minus mid level."""
    half = SPAN / 2

    def level(x, base):
        t = min(1, max(0, (x - 14) / (half - 14)))
        return base - drop * (1 - (1 - t) ** 2)
    for z in (-2.6, 2.6):
        for dz, base, r in ((-.35, DOCK + 5.6, .05), (.35, DOCK + 5.6, .05), (0, DOCK + 5.05, .03)):
            k.tube(DARK, [(x, level(x, base), z + dz) for x in [13, 24] + [24 + (half - 24) * i / 26 for i in range(1, 27)]], r, 4)
        # Rope saddles and sheaves under the brow.
        k.box('6f7a7c', 15, DOCK + 5.2, z, 6, .35, 1.1, bottom=True)
        for x in (12.5, 17.5):
            k.beam('6f7a7c', (x, DOCK + 5.3, z), (x, DOCK + 8.6, z), .25, .25)
    k.push(9.4, DOCK + 4.8, 0)
    k.lathe('d3a53a', 0, 0, [(0, 2.6), (.12, 2.75), (.3, 2.75), (.42, 2.6)], 20, caps=(True, True), smooth=False)
    k.pop()
    for x, z, color in cars:
        k.push(0, 0, 0)
        cabin(k, x, level(x, DOCK + 5.6) - 5.5, z, color)
        k.pop()


def cablecar(asset, accent, skirt, drop, cars, seed, front=1):
    k = Kit(asset, seed)
    hull(k, accent)
    lower_floors(k, accent, skirt, front)
    ropes(k, drop, cars)
    return k


if __name__ == '__main__':
    kit = cablecar('samcheok-jangho-cablecar', '2f7fa8', 14, 26, ((19, 2.6, 'd8543c'), (250, -2.6, 'e6b43c')), 41, front=-1)
    print(kit.tris())
    kit.export()
