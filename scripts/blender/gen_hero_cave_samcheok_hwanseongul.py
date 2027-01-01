"""Hwanseongul: valley station, monorail up the slope and the natural limestone cave mouth.

python3 scripts/blender/gen_hero_cave_samcheok_hwanseongul.py
Local +X is east and +Z south. The double track follows the line seen from above; heights follow
samples of the game's terrain. The parts are shared with the other cave generators.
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


def cave_mouth(k, w, h, depth, *, natural=True, seed=4, spread=1.0, rough=1.0, smooth=0.0, color=LIME):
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

    def ring(dz, s, wild):
        out = []
        for i, (x, y) in enumerate(prof):
            if s > 1 and smooth:
                # The face above calms down to one broad rounded brow.
                m, a = min(1, (s - 1) * 1.6) * smooth, pi * i / n
                x, y = x + (w / 2 * cos(a) - x) * m, y + (h * max(0, sin(a)) ** .6 - y) * m
            d = wild * (.9 * noise(i * .37 + seed, s * 1.9, dz * 3) + .45 * noise(i * 1.1, s * 4.7, seed)) * min(1.6, .4 + s * .6)
            grow = s if s <= 1 else 1 + (s - 1) * spread
            out.append((x * grow * (1 + d * .1), y * (grow if s <= 1 else 1 + (s - 1) * .8 * spread) + d * .55 - (4 if s > 1 and i in (0, n) else 0), dz * depth + d))
        return out
    # No radial movement on the shared lip, so the face and the throat meet.
    lip = ring(0, 1, 0)
    for table, sign in ((inside, 1), (outside, -1)):
        rings = [lip] + [ring(dz, s, rough if natural or table is outside else .1) for dz, s, _ in table[1:]]
        for j in range(len(rings) - 1):
            s0, s1 = table[j][2], table[j + 1][2]
            for i in range(n):
                a, b, c, d = rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]
                for f, v in (((a, b, c), (s0, s0, s1)), ((a, c, d), (s0, s1, s1))):
                    tone = sum(v) / 3 * (1 + .2 * noise(f[0][0] * .6, f[0][1] * .5, j + seed))
                    k.add(color, f if sign < 0 else f[::-1], [(0, 1, 2)], vary=.1, shade=lambda *_, t=tone: t)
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
    for i in range(int(w / 3.2)):
        for s in (-1, 1):
            for row in range(2):
                k.box('958f83', -w / 2 + 1.6 + i * 3.2 + .4 * (row % 2), level - 1.25 + row * .6, s * d / 2, 3.0, .55, .16, vary=.13)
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
            for u in (0, .95):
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
        m = int((w + 2 * over) / 1.3)
        for i in range(m + 1):
            x = -w / 2 - over + (w + 2 * over) * i / m
            k.beam(roof_color, (x, e + .05, s * (d / 2 + over)), (x, r + .05, 0), .07, .09, vary=.12, ends=False)
        for i in range(int(w / 2.4)):
            x = -w / 2 + 1.2 + i * 2.4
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


def viaduct(k, points, *, tracks=(0,), step=5, sink=3.2, walk=None):
    """Rack monorail beams on steel trestles. points carry (x, rail level, z, ground level)."""
    line = curve([(x, y, z) for x, y, z, _ in points], step)

    def ground(p):
        best = min(range(len(points) - 1), key=lambda i: abs(points[i][0] - p[0]) + abs(points[i][2] - p[2]) + abs(points[i + 1][0] - p[0]) + abs(points[i + 1][2] - p[2]))
        a, b = points[best], points[best + 1]
        t = max(0, min(1, hypot(p[0] - a[0], p[2] - a[2]) / hypot(b[0] - a[0], b[2] - a[2])))
        return a[3] + (b[3] - a[3]) * t
    norm = []
    for i in range(len(line)):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        m = hypot(b[0] - a[0], b[2] - a[2]) or 1
        norm.append((-(b[2] - a[2]) / m, (b[0] - a[0]) / m))

    def off(i, d, dy=0):
        return line[i][0] + norm[i][0] * d, line[i][1] + dy, line[i][2] + norm[i][1] * d
    half = max(abs(t) for t in tracks) + .75
    for i in range(len(line)):
        k.beam('6a6f70', off(i, -half, -.4), off(i, half, -.4), .22, .26)
        g = min(line[i][1] - 2, ground(line[i])) - sink
        for d in (-half + .3, half - .3):
            top = off(i, d, -.5)
            k.beam('6a6f70', top, (top[0] + norm[i][0] * d * .18, g, top[2] + norm[i][1] * d * .18), .2, .2, ends=False)
        if i + 1 == len(line):
            break
        for t in tracks:
            k.beam('a9adae', off(i, t), off(i + 1, t), .5, .42, ends=False)
            k.quad('4b3f38', [off(i, t - .1, .23), off(i + 1, t - .1, .23), off(i + 1, t + .1, .23), off(i, t + .1, .23)])
        if walk is not None:
            for n in range(4):
                p, q = n / 4, (n + .8) / 4
                k.quad(TIMBER, [tuple(u + (v - u) * w for u, v in zip(off(i, walk + e, -.2), off(i + 1, walk + e, -.2))) for w, e in ((p, -.5), (q, -.5), (q, .5), (p, .5))], vary=.16)
            k.beam(STEEL, off(i, walk + .58, .85), off(i + 1, walk + .58, .85), .05, .05, ends=False)
            k.beam(STEEL, off(i, walk + .58, -.3), off(i, walk + .58, .85), .06, .06, ends=False)
    return line, off


# Block strokes on a 10 by 10 grid, drawn for the hanging letters of the entrance.
LETTERS = {
    '환': [(3, 0, 5.4, 0), (1.4, 1.5, 6.8, 1.5), (4.1, 2.3, 2.8, 3.5), (2.8, 3.5, 4.1, 4.7), (4.1, 4.7, 5.4, 3.5), (5.4, 3.5, 4.1, 2.3), (4.1, 5, 4.1, 6.4), (.8, 6.6, 7.2, 6.2), (8.4, 0, 8.4, 7.2), (8.4, 3.4, 10, 3.4), (2.2, 7.4, 2.2, 9.7), (2.2, 9.7, 9.2, 9.7)],
    '선': [(3.4, .5, .6, 5.6), (3, 2.6, 5.8, 5.4), (8.2, 0, 8.2, 7), (5.8, 3, 8.2, 3), (2, 6.8, 2, 9.6), (2, 9.6, 9.2, 9.6)],
    '굴': [(2, .4, 8, .4), (8, .4, 7.6, 3), (.4, 4, 9.6, 4), (5, 4, 5, 5.6), (2, 6, 8, 6), (8, 6, 8, 7.8), (8, 7.8, 2, 7.8), (2, 7.8, 2, 9.8), (2, 9.8, 8.6, 9.8)],
    '幻': [(4, 0, 1, 4), (1, 4, 4.4, 3.4), (4.4, 3.4, 1, 8.6), (1, 8.6, 5.4, 7.6), (6, 1.5, 9.4, 1.5), (9.4, 1.5, 8.4, 9.6)],
    '仙': [(2.8, 0, .4, 4.6), (1.9, 3, 1.9, 10), (7, .6, 7, 9), (4.4, 4, 4.4, 9), (4.4, 9, 9.6, 9), (9.6, 4, 9.6, 9)],
    '窟': [(5, 0, 5, 1.3), (.6, 1.4, 9.4, 1.4), (.6, 1.4, .6, 3), (9.4, 1.4, 9.4, 3), (3.6, 1.8, 2, 3.4), (6.2, 1.8, 8, 3.4), (2, 4, 8.6, 4), (8.6, 4, 8.6, 5.4), (2, 5.4, 8.6, 5.4), (2, 4, 1, 10), (5.4, 5.8, 5.4, 9.8), (3.4, 6.4, 3.4, 7.6), (3.4, 7.6, 7.6, 7.6), (7.6, 6.4, 7.6, 7.6), (2.8, 8.2, 2.8, 9.8), (2.8, 9.8, 8.6, 9.8), (8.6, 8.2, 8.6, 9.8)],
}


def letters(k, text, y, z, size, gap):
    for i, ch in enumerate(text):
        cx = (i - (len(text) - 1) / 2) * gap
        for n, (a, b, c, d) in enumerate(LETTERS[ch]):
            m = hypot(c - a, d - b)
            u, v = -(d - b) / m * .62, (c - a) / m * .62
            k.quad('d9c06a', [(cx + (px / 10 - .5) * size, y + (.5 - py / 10) * size, z + n * .002) for px, py in ((a + u, b + v), (c + u, d + v), (c - u, d - v), (a - u, b - v))], vary=.04)
        for d in (-.25, .25):
            k.beam('8a8d8a', (cx + d * size, y + size / 2, z), (cx + d * size, y + size * 1.25, z), .02, .02, ends=False)


def booth(k):
    """Ticket booth under the arch: two cabins with thatch-like domed caps and a gate between them."""
    for s in (-1, 1):
        x = s * 1.55
        k.box('5f2f2a', x, 0, 0, 2.1, 2.45, 1.9)
        k.quad('e8efe9', [(x - .72, .5, .97), (x + .72, .5, .97), (x + .72, 1.1, .97), (x - .72, 1.1, .97)])
        k.quad('ffe2ae', [(x - .72, 1.2, .97), (x + .72, 1.2, .97), (x + .72, 2.05, .97), (x - .72, 2.05, .97)], glow=True)
        k.lathe('b9b4a2', x, 0, [(2.4, 1.75), (2.62, 1.66), (2.95, 1.1), (3.1, .3)], 14, smooth=False, vary=.08)
    k.box('5f2f2a', 0, 2.1, .3, 1.1, .5, .3, bottom=True)
    k.lathe('8d8a80', 0, .2, [(2.6, .5), (3.2, .42), (3.4, .1)], 7, smooth=False)


def build():
    k = Kit('cave-samcheok-hwanseongul', 31)
    k.push(3, 0, -5, pi + .5)
    station(k, 28, 12.5, 4.2, roof_color='7f8b88')
    k.pop()
    k.steps('a09a8e', (16, -1.4, 4), (11.5, 4.1, -2.5), 3.2, 14, skirt=3)
    # x, rail level, z, ground level.
    pts = [(-6, 4.8, 1, 1.6), (-20, 5.2, 5, 3), (-36, 7.2, 7, 5), (-60, 11, 10.8, 8.4), (-84, 14, 14.5, 11), (-112, 19, 17.6, 16.5), (-140, 25.6, 17.2, 23), (-175, 37, 11, 34),
           (-192, 45, 4, 42.7), (-207, 54, -5.5, 51.6), (-225, 66, -20, 63.5), (-243, 79, -37, 76.4), (-263, 93, -56, 89.2), (-283, 108, -75, 105), (-300, 120, -90, 116.8), (-315, 132, -101, 127.5), (-322, 137.4, -104, 132)]
    line, off = viaduct(k, pts, tracks=(-2.9, 2.9), walk=0, step=7.6)
    half = len(line) // 2
    for side, color in ((-2.9, 'c4552f'), (2.9, '3f7d58')):
        lane = [off(i, side) for i in range(half - 1, half + 4)]
        fine = [tuple(u + (v - u) * t for u, v in zip(a, b)) for a, b in zip(lane, lane[1:]) for t in (0, 1 / 3, 2 / 3)]
        train(k, fine, 1 if side < 0 else 6, color, 3)
    # Upper station on its trestle, seen as a square grey roof.
    k.push(-327.5, 0, -105, -.26)
    k.box('8a857a', 0, 124, 0, 11.4, 13.2, 10.6, shade=lambda x, y, z: .65 if y < 130 else .95)
    k.box('d2cbb9', -2.4, 137.2, 0, 6, 3.6, 9.4)
    for x in (.9, 3.2, 5.4):
        for z in (-4.9, 4.9):
            k.box('6d7476', x, 137.2, z, .26, 3.6, .26)
    for s in (-1, 1):
        for i in range(3):
            k.quad('ffdca0' if i == 1 else GLASS, [(-4.6 + i * 1.7, 138.2, s * 4.72), (-3.2 + i * 1.7, 138.2, s * 4.72), (-3.2 + i * 1.7, 139.9, s * 4.72), (-4.6 + i * 1.7, 139.9, s * 4.72)], glow=i == 1)
        slab = [(-6.6, 140.8, s * 6.2), (6.6, 140.8, s * 6.2), (6.6, 142.4, 0), (-6.6, 142.4, 0)]
        k.add('8f9a96', slab + [(x, y - .25, z) for x, y, z in slab], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], convex=True)
        for i in range(12):
            k.beam('7f8a86', (-6.3 + i * 1.14, 140.86, s * 6.2), (-6.3 + i * 1.14, 142.46, 0), .07, .08, ends=False)
    k.pop()
    # Boarded forecourt, the wide mouth, its hanging letters and the booth.
    fx, fz, fy = -326, -121, 142.6
    k.box('8d877a', fx, fy - 14, fz + 5.2, 21, 13.9, 11, shade=lambda x, y, z: .65 if y < fy - 6 else .95)
    for i in range(15):
        k.box('8b8479', fx, fy - .1, fz + .1 + i * .71, 20.6, .1, .66, vary=.13)
    k.steps('a09a8e', (fx - 4, 137.2, fz + 14.6), (fx - 4, fy, fz + 10.4), 2.6, 18, skirt=4)
    for a, b in (((-10.3, 10.5), (-5.6, 10.5)), ((-2.4, 10.5), (10.3, 10.5)), ((10.3, 10.5), (10.3, 2)), ((-10.3, 10.5), (-10.3, 2))):
        k.rail('6b3a26', [(fx + a[0], fy, fz + a[1]), (fx + b[0], fy, fz + b[1])], 1.05, 1.5, rows=(1, .62, .24), t=.09)
    k.push(fx, fy, fz)
    cave_mouth(k, 17, 12, 14, rough=.6, spread=.62, smooth=1)
    k.push(-1.5, 0, 1.2)
    booth(k)
    k.pop()
    letters(k, '환선굴', 8.7, 1.4, 1.55, 2.7)
    letters(k, '幻仙窟', 6.1, 1.4, 1.75, 2.7)
    k.box('6b3a26', 6, .35, 2.2, 4.2, .12, .5)
    k.rail('6b3a26', [(3.2, 0, 1.6), (8.4, 0, 1.6)], 1.2, 1.3, rows=(1, .6), t=.1)
    for x in (-5, 5.4):
        k.box('ffc877', x, .5, -3, .2, .25, .2, glow=True)
    k.pop()
    crag(k, [(fx - 14, 138, fz + 1, 14, 5), (fx + 15, 132, fz + 2, 17, 5), (fx - 13, 142, fz - 9, 19, 6.5), (fx + 14, 140, fz - 9, 20, 6.5), (fx + 20, 130, fz + 8, 10, 4)], 40)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
