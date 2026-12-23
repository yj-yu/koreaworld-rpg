"""Hwanseongul: valley station, monorail up the slope and the natural limestone cave mouth.

python3 scripts/blender/gen_hero_cave_samcheok_hwanseongul.py
Local +X is east and +Z south. Track heights follow samples of the game's terrain.
The parts are shared with gen_hero_cave_samcheok_daegeumgul.py.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise

LIME, TIMBER, SLATE = 'a19d91', '7b5a3c', '4a5254'


def curve(points, step):
    """Even samples of a smooth line through (x, y, z) points."""
    dense = []
    for i in range(len(points) - 1):
        p = [points[max(0, min(len(points) - 1, i + j))] for j in (-1, 0, 1, 2)]
        for n in range(24):
            t = n / 24
            dense.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                               for a, b, c, d in zip(*p)))
    dense.append(points[-1])
    out, left = [dense[0]], step
    for a, b in zip(dense, dense[1:]):
        d = hypot(*(v - u for u, v in zip(a, b)))
        while d >= left:
            k = left / d
            a = tuple(u + (v - u) * k for u, v in zip(a, b))
            out.append(a)
            d, left = d - left, step
        left -= d
    return out


def track(k, points, side=1, leg=5.5):
    """Rack monorail on steel trestles, with a timber service stair beside it."""
    line = curve(points, 3.0)
    for i, (a, b) in enumerate(zip(line, line[1:])):
        k.beam('a9adae', a, b, .34, .46, ends=False)
        k.beam('5b4a40', (a[0], a[1] + .27, a[2]), (b[0], b[1] + .27, b[2]), .14, .1, ends=False)
        if i % 2 == 0:
            yaw = atan2(b[0] - a[0], b[2] - a[2])
            nx, nz = cos(yaw), -sin(yaw)
            k.box('6a6f70', a[0], a[1] - .42, a[2], 1.7, .16, .2, yaw=yaw, bottom=True)
            for s in (-.7, .7):
                k.beam('6a6f70', (a[0] + nx * s, a[1] - .3, a[2] + nz * s), (a[0] + nx * s * 1.5, a[1] - leg, a[2] + nz * s * 1.5), .15, .15, ends=False)
            k.beam('7b8182', (a[0] - nx * .8, a[1] - .5, a[2] - nz * .8), (a[0] + nx * .9, a[1] - 2.4, a[2] + nz * .9), .08, .08, ends=False)
        # Service walkway: treads and one handrail.
        yaw = atan2(b[0] - a[0], b[2] - a[2])
        ox, oz = cos(yaw) * 1.65 * side, -sin(yaw) * 1.65 * side
        for n in range(3):
            t = (n + .5) / 3
            p = [u + (v - u) * t for u, v in zip(a, b)]
            k.quad(TIMBER, [(p[0] + ox + cos(yaw) * u + sin(yaw) * v, p[1] - .15, p[2] + oz - sin(yaw) * u + cos(yaw) * v)
                            for u, v in ((-.5, -.46), (-.5, .46), (.5, .46), (.5, -.46))], vary=.16)
        hx, hz = ox * 1.3, oz * 1.3
        k.beam(STEEL, (a[0] + hx, a[1] + .85, a[2] + hz), (b[0] + hx, b[1] + .85, b[2] + hz), .05, .05, ends=False)
        k.box(STEEL, a[0] + hx, a[1] - .3, a[2] + hz, .06, 1.15, .06)
    return line


def train(k, line, at, color, cars=2, band='f1efe6'):
    """Level cabins stepped along the gradient, as rack monorail cars are."""
    for c in range(cars):
        a, b = line[at + c], line[at + c + 1]
        yaw = atan2(b[0] - a[0], b[2] - a[2])
        k.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .42, (a[2] + b[2]) / 2, yaw)
        k.box('3c4346', 0, -.12, 0, 1.0, .5, 2.5, bottom=True)
        k.box(color, 0, .32, 0, 1.75, .95, 2.7, bottom=True)
        k.box(band, 0, .86, 0, 1.77, .1, 2.72)
        k.box(GLASS, 0, 1.27, 0, 1.62, .85, 2.56)
        for x in (-.8, .8):
            for z in (-1.27, -.42, .42, 1.27):
                k.box(color, x, 1.25, z, .12, .9, .1)
        k.box(color, 0, 2.1, 0, 1.85, .2, 2.8, top=.88, bottom=True)
        for s in (-1, 1):
            k.box('ffe2ae', 0, .5, s * 1.36, .9, .16, .03, glow=True)
        k.pop()


def cave_mouth(k, w, h, depth, *, natural=True, seed=4, spread=1.0):
    """Fractured rock face round an arched opening that recedes into the dark. Opens toward +Z."""
    n = 26
    prof = []
    for i in range(n + 1):
        a = pi * i / n
        x, y = w / 2 * cos(a), h * max(0, sin(a)) ** (.75 if natural else .6)
        f = 1 + (.2 if natural else 0) * noise(i * .8, seed)
        prof.append((x * f, y * f))
    inside = [(0, 1, .5), (-.18, .95, .34), (-.42, .82, .2), (-.72, .7, .11), (-1, .5, .05)]
    outside = [(0, 1, .55), (.05, 1.14, .85), (.02, 1.42, 1), (-.1, 1.8, .95), (-.35, 2.3, 1), (-.8, 2.8, .9)]

    def ring(dz, s, rough):
        out = []
        for i, (x, y) in enumerate(prof):
            d = rough * (.9 * noise(i * .37 + seed, s * 1.9, dz * 3) + .45 * noise(i * 1.1, s * 4.7, seed)) * min(1.6, .4 + s * .6)
            grow = s if s <= 1 else 1 + (s - 1) * spread
            out.append((x * grow * (1 + d * .1), y * (grow if s <= 1 else 1 + (s - 1) * .8 * spread) + d * .55 - (4 if s > 1 and i in (0, n) else 0), dz * depth + d))
        return out
    # No radial movement on the shared lip, so the face and the throat meet.
    lip = ring(0, 1, 0)
    for table, sign in ((inside, 1), (outside, -1)):
        rings = [lip] + [ring(dz, s, 1.0 if natural or table is outside else .1) for dz, s, _ in table[1:]]
        for j in range(len(rings) - 1):
            s0, s1 = table[j][2], table[j + 1][2]
            for i in range(n):
                a, b, c, d = rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]
                for f, v in (((a, b, c), (s0, s0, s1)), ((a, c, d), (s0, s1, s1))):
                    tone = sum(v) / 3 * (1 + .2 * noise(f[0][0] * .6, f[0][1] * .5, j + seed))
                    k.add(LIME, f if sign < 0 else f[::-1], [(0, 1, 2)], vary=.1, shade=lambda *_, t=tone: t)
        if table is inside:
            k.add('0b0c0d', rings[-1], [tuple(range(n, -1, -1))])
    k.quad('4d4a44', [(-w * .5, .02, 0), (w * .5, .02, 0), (w * .25, .5, -depth), (-w * .25, .5, -depth)])
    # Hanging points along the lip.
    if natural:
        for i in range(3, n - 2, 2):
            x, y = prof[i]
            k.lathe('77736a', x * .93, -.5 - (i % 3) * .5, [(y * .96 - .7 - .6 * (i % 4), .02), (y * .97, .24)], 5, smooth=False, vary=.15, caps=(False, False))


def crag(k, spots, seed):
    for i, (x, y, z, h, r) in enumerate(spots):
        k.push(x, y, z)
        k.rock(LIME, 0, 0, [(-4, r * 1.3), (0, r * 1.1), (h * .3, r), (h * .6, r * .8), (h * .85, r * .6), (h, r * .25)], 9, seed=seed + i, rough=.4, dark=.5)
        k.pop()


def station(k, w, d, level, *, wall='d8d0bd', accent=TIMBER, roof_color=SLATE, height=4.2, skirt=7):
    """Boarding hall with stone base, timber screens, wide eaves and an open platform bay at +X."""
    k.box('8a857a', 0, level - skirt, 0, w, skirt, d, shade=lambda x, y, z: .72 if y < level - 2 else 1)
    for i in range(int(w / 1.6)):
        for s in (-1, 1):
            for row in range(2):
                k.box('958f83', -w / 2 + .8 + i * 1.6 + .4 * (row % 2), level - 1.25 + row * .6, s * d / 2, 1.5, .55, .16, vary=.13)
    hall = w * .62
    x0 = -w / 2 + hall / 2 + .4
    k.box(wall, x0, level, 0, hall, height, d - 1.6)
    bays = max(3, round(hall / 2.6))
    for i in range(bays):
        x = x0 - hall / 2 + hall * (i + .5) / bays
        for s in (-1, 1):
            z = s * (d / 2 - .78)
            lit = (i + (s > 0)) % 3 == 1
            k.quad('ffdca0' if lit else GLASS, [(x - s * .92, level + .5, z), (x + s * .92, level + .5, z), (x + s * .92, level + 2.9, z), (x - s * .92, level + 2.9, z)], glow=lit)
            for u in (-.95, 0, .95):
                k.box(accent, x + u, level + .4, z, .1, 2.6, .12)
            k.box(accent, x, level + 1.9, z, 2.0, .08, .12)
            k.box(accent, x + hall / bays / 2, level, z, .26, height, .3)
    # Platform bay: posts, gate rails and edge line.
    px = x0 + hall / 2
    for x in (px + .4, (px + w / 2) / 2, w / 2 - .4):
        for s in (-1, 1):
            k.box(accent, x, level, s * (d / 2 - .9), .28, height, .28)
    k.box('b6b1a5', (px + w / 2) / 2, level, 0, w / 2 - px, .12, d - .4)
    for s in (-1, 1):
        k.rail(STEEL, [(px + .3, level + .1, s * (d / 2 - .4)), (w / 2 - .3, level + .1, s * (d / 2 - .4))], 1.1, 1.6, infill=.4)
    # Two-pitch standing seam roof with a raised clerestory.
    e, r, over = level + height, level + height + d * .24, 1.3
    for s in (-1, 1):
        slab = [(-w / 2 - over, e, s * (d / 2 + over)), (w / 2 + over, e, s * (d / 2 + over)), (w / 2 + over, r, 0), (-w / 2 - over, r, 0)]
        k.add(roof_color, slab + [(x, y - .28, z) for x, y, z in slab], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], convex=True)
        m = int((w + 2 * over) / .9)
        for i in range(m + 1):
            x = -w / 2 - over + (w + 2 * over) * i / m
            k.beam(roof_color, (x, e + .05, s * (d / 2 + over)), (x, r + .05, 0), .07, .09, vary=.12, ends=False)
        for i in range(int(w / 1.5)):
            x = -w / 2 + .75 + i * 1.5
            k.beam(accent, (x, e - .16, s * (d / 2 + over - .1)), (x, e + (r - e) * .3, s * (d / 2 - .9 + 0) * .72), .12, .2, ends=False)
    for s in (-1, 1):
        tri = [(s * (w / 2 - (.4 if s > 0 else 0)), e - .1, -d / 2), (s * (w / 2 - (.4 if s > 0 else 0)), e - .1, d / 2), (s * (w / 2 - (.4 if s > 0 else 0)), r - .25, 0)]
        k.add(accent, tri, [(0, 1, 2) if s < 0 else (2, 1, 0)])
        for j in range(-4, 5):
            z = j * d / 10
            k.box('5f452f', tri[0][0] + s * .03, e - .1, z, .06, max(.1, (r - e - .3) * (1 - abs(z) / (d / 2))), .1)
    k.box(roof_color, -w * .12, r - .5, 0, w * .4, 1.3, 2.2)
    k.box(roof_color, -w * .12, r + .8, 0, w * .43, .18, 2.9, bottom=True)
    for s in (-1, 1):
        k.box(GLASS, -w * .12, r + .22, s * 1.11, w * .37, .45, .04)


def build():
    k = Kit('cave-samcheok-hwanseongul', 31)
    k.push(0, 0, 0, .12)
    station(k, 30, 14, 4.2)
    k.pop()
    k.steps('a09a8e', (-10, -.2, -14), (-10, 4.2, -7.4), 3.2, 25, skirt=3)
    k.rail(STEEL, [(-11.7, .1, -14), (-11.7, 4.3, -7.4)], 1, 1.5)
    k.rail(STEEL, [(-8.3, .1, -14), (-8.3, 4.3, -7.4)], 1, 1.5)
    pts = [(10, 5.2, 1), (11, 10.3, 15), (12, 18, 30), (15, 26, 45), (18, 42, 75), (20, 53, 105), (25, 60, 135), (30, 68.3, 165), (28, 87, 210), (26, 108, 235)]
    line = track(k, pts)
    train(k, line, 3, '3f7d58')
    train(k, line, len(line) // 2 + 6, 'd9803a')
    # Upper landing and the wide mouth of the cave above it.
    k.box('8d877a', 23, 92, 241.6, 15, 16.4, 11.6, shade=lambda x, y, z: .7 if y < 102 else 1)
    k.box('b0aa9d', 23, 108.35, 241.7, 14.6, .1, 11.5)
    for i in range(5):
        k.box(TIMBER, 23, 108.44, 238.2 + i * .52, 9, .05, .47, vary=.15)
    k.rail(STEEL, [(30.2, 108.4, 247), (30.2, 108.4, 236.2), (28.4, 108.4, 236.2)], 1.15, 1.6, rows=(1, .7, .4))
    k.rail(STEEL, [(24, 108.4, 236.2), (15.8, 108.4, 236.2), (15.8, 108.4, 247)], 1.15, 1.6, rows=(1, .7, .4))
    k.push(23, 108.35, 247, pi)
    cave_mouth(k, 16, 12, 12)
    for s in (-1, 1):
        k.rail(STEEL, [(s * 2.2, .1, 6), (s * 2.0, .15, 0), (s * 1.6, .35, -8)], 1.1, 1.8, rows=(1, .55))
        for z in (-1, -4, -7):
            k.box('ffc877', s * 2.3, .4, z, .16, .22, .16, glow=True)
    k.pop()
    crag(k, [(6, 97, 245, 13, 4.5), (41, 102, 246, 13, 5), (9, 104, 258, 17, 5.5), (38, 107, 259, 15, 5.5), (23, 110, 268, 17, 6.5), (46, 100, 238, 6, 3.5), (2, 95, 238, 6, 3.2)], 40)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
