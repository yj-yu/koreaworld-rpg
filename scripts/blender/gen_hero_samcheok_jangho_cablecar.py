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

SILVER, SLATE, WHITE, DARK, GREEN = 'aeb3b6', '7a7f81', 'e9ebe8', '333d42', '2b5752'
SPAN = 885.0
LOW, TOP, PODIUM, DOCK = 12.6, 29.0, 8.2, 17.2
ROPE, TRACK = DOCK + 5.6, 4.4


def lean(x, y):
    """The whole box leans toward the bay."""
    return x + .19 * (y - LOW)


def side_glass(k, length, depth):
    """Slanted band of dark glazing across the panelled flank."""
    lines = [((-.38, .08), (-.24, .62)), ((.42, .3), (.42, .84))]
    at = lambda u, t: (lean(u * length, LOW + t * (TOP - LOW)), LOW + t * (TOP - LOW))
    n, m = 16, 5

    def spot(i, j):
        (a, b), (c, d) = lines
        u, v = i / n, j / m
        lo, hi = (a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u), (b[0] + (d[0] - b[0]) * u, b[1] + (d[1] - b[1]) * u)
        return at(lo[0] + (hi[0] - lo[0]) * v, lo[1] + (hi[1] - lo[1]) * v)
    for s in (-1, 1):
        z = s * (depth / 2 + .05)
        for i in range(n):
            for j in range(m):
                q = [(*spot(a, b), z) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                lit = (i * 5 + j * 3) % 11 == 0
                k.quad('ffdca0' if lit else GLASS, q[::s], glow=lit, vary=.1)
        for i in range(0, n + 1, 2):
            k.beam(SLATE, (*spot(i, 0), z), (*spot(i, m), z), .12, .16, ends=False)
        for j in range(m + 1):
            k.beam(SLATE, (*spot(0, j), z), (*spot(n, j), z), .1 if 0 < j < m else .28, .14, ends=False)


def box(k, length, depth):
    """Leaning metal-clad volume with the deep glazed mouth where the cabins dock."""
    h, d = length / 2, depth / 2
    rows, cols = 6, round(length / 3.6)
    ys = [LOW + (TOP - LOW) * j / rows for j in range(rows + 1)]
    for s in (-1, 1):
        for i in range(cols):
            a, b = -h + length * i / cols, -h + length * (i + 1) / cols
            for y0, y1 in zip(ys, ys[1:]):
                k.quad(SILVER, [(lean(a, y0), y0, s * d), (lean(b, y0), y0, s * d), (lean(b, y1), y1, s * d), (lean(a, y1), y1, s * d)][::s], vary=.06)
    side_glass(k, length, depth)
    for i in range(6):
        a, b = -d + depth * i / 6, -d + depth * (i + 1) / 6
        for y0, y1 in zip(ys, ys[1:]):
            k.quad(SILVER, [(lean(-h, y0), y0, a), (lean(-h, y0), y0, b), (lean(-h, y1), y1, b), (lean(-h, y1), y1, a)], vary=.06)
    k.quad('6d7273', [(-h, LOW, -d), (h, LOW, -d), (h, LOW, d), (-h, LOW, d)])
    k.quad('8d8b84', [(lean(-h, TOP), TOP, d), (lean(h, TOP), TOP, d), (lean(h, TOP), TOP, -d), (lean(-h, TOP), TOP, -d)])
    # Front frame round the mouth.
    sill, brow, edge = DOCK, 25.8, d - 1.3
    face = lambda y, z, out=0: (lean(h, y) + out, y, z)
    for y0, y1, z0, z1, n in ((LOW, sill, -d, d, 7), (brow, TOP, -d, d, 7), (sill, brow, -d, -edge, 1), (sill, brow, edge, d, 1)):
        for i in range(n):
            a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
            k.quad(SLATE, [face(y0, b), face(y0, a), face(y1, a), face(y1, b)], vary=.05)
    # Mouth lining and platform floor.
    deep = 9
    back = lambda y: lean(h, y) - deep
    k.quad('9b9d99', [(back(sill), sill, -edge), (back(sill), sill, edge), face(sill, edge), face(sill, -edge)])
    k.quad('5d6364', [face(brow, -edge), face(brow, edge), (back(brow), brow, edge), (back(brow), brow, -edge)])
    for s in (-1, 1):
        k.quad('6d7475', [face(sill, s * edge), (back(sill), sill, s * edge), (back(brow), brow, s * edge), face(brow, s * edge)][::-s])
    k.quad('46605c', [(back(sill), sill, edge), (back(sill), sill, -edge), (back(brow), brow, -edge), (back(brow), brow, edge)])
    k.quad('ffe2ae', [(back(brow) + 2, brow - .05, -edge + 1), (back(brow) + 2.5, brow - .05, -edge + 1), (back(brow) + 2.5, brow - .05, edge - 1), (back(brow) + 2, brow - .05, edge - 1)], glow=True)
    # Green glazing between the two docks and beside them.
    bay = 2.5
    for z0, z1 in ((-edge, -TRACK - bay), (-TRACK + bay, TRACK - bay), (TRACK + bay, edge)):
        n = max(1, round((z1 - z0) / 1.3))
        for i in range(n):
            for j in range(5):
                a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
                y0, y1 = sill + (brow - sill) * j / 5, sill + (brow - sill) * (j + 1) / 5
                k.quad(GREEN, [face(y0, b, -.35), face(y0, a, -.35), face(y1, a, -.35), face(y1, b, -.35)], vary=.16)
        for i in range(n + 1):
            z = z0 + (z1 - z0) * i / n
            k.beam('8fa3a0', face(sill, z, -.3), face(brow, z, -.3), .14, .14, ends=False)
        for j in range(1, 5):
            y = sill + (brow - sill) * j / 5
            k.beam('8fa3a0', face(y, z0, -.3), face(y, z1, -.3), .1, .1, ends=False)
    for s in (-1, 1):
        for u in (-bay, bay):
            z = s * TRACK + u
            k.beam('5f9488', face(sill, z, -.5), face(brow, z, -.5), .45, .5, ends=False)
            k.beam(DARK, (lean(h, 24) - 8, 24, z * .98), (lean(h, 24) - .4, 24, z * .98), .3, .4, ends=False)


def v_pillars(k, length, depth, rear):
    """White splayed pillars between the podium roof and the box."""
    for x in [length / 2 - 4 - i * 9 for i in range(int((length - 6) / 9) + 1)]:
        for z in (-depth * .33, 0, depth * .33):
            for s in (-1, 1):
                k.beam(WHITE, (x, PODIUM - .2, z + s * .3), (x + .6, LOW + .1, z + s * 2.1), 1.0, .75, ends=False)
    k.box('8c9092', -length * .28, PODIUM - .1, 0, length * .3, LOW - PODIUM + .1, depth * .6)


def podium(k, rear, front, depth, skirt, base):
    """White podium: glazed storey under a deep roof terrace band."""
    mid, w, d = (rear + front) / 2, front - rear, depth / 2
    k.box('a9a69d', mid, -skirt, 0, w - 3, skirt + base, depth - 3, shade=lambda x, y, z: .62 if y < -2 else 1)
    k.box('cfd3d1', mid, base, 0, w - 3.4, 5.4 - base, depth - 3.4)
    k.box(WHITE, mid, 5.3, 0, w, PODIUM - 5.3, depth, bottom=True)
    k.box('b3aea3', mid, PODIUM, 0, w - .9, .05, depth - .9)
    n = round(w / 2.3)
    for s in (-1, 1):
        z = s * (d - 1.62)
        for i in range(n):
            x0, x1 = rear + 2.2 + (w - 4.4) * i / n, rear + 2.2 + (w - 4.4) * (i + 1) / n
            lit = (i * 3 + (s > 0)) % 5 == 0
            k.quad('ffdca0' if lit else GLASS, [(x0, base + .9, z), (x1, base + .9, z), (x1, 5.3, z), (x0, 5.3, z)][::s], glow=lit, vary=.08)
            k.box(WHITE, x0, base, z, .18, 5.3 - base, .2)
        for i in range(1, round(w / 4)):
            x = rear + w * i / round(w / 4)
            k.box('bfc4c4', x, 5.35, s * d, .06, PODIUM - 5.4, .05)
    m = round((depth - 4.4) / 2.3)
    for x, s in ((rear + 1.62, -1), (front - 1.62, 1)):
        for i in range(m):
            a, b = -d + 2.2 + (depth - 4.4) * i / m, -d + 2.2 + (depth - 4.4) * (i + 1) / m
            lit = i % 4 == 1
            k.quad('ffdca0' if lit else GLASS, [(x, base + .9, a), (x, base + .9, b), (x, 5.3, b), (x, 5.3, a)][::-s], glow=lit, vary=.08)
    c = [(rear + .3, PODIUM, -d + .3), (front - .3, PODIUM, -d + .3), (front - .3, PODIUM, d - .3), (rear + .3, PODIUM, d - .3)]
    k.rail(STEEL, c + c[:1], 1.15, 2.4, rows=(1, .55))


def cabin(k, x, y, z, color):
    """Red cabin hanging from a tall steel frame with a service basket. y is the floor."""
    k.push(x, y, z)
    k.box(DARK, 0, -.15, 0, 3.6, .3, 2.3, bottom=True)
    k.box(color, 0, .15, 0, 4.0, 2.35, 2.6)
    k.box(color, 0, 2.5, 0, 4.0, .28, 2.6, top=.9)
    for s in (-1, 1):
        for u, w, tone in ((-1.45, .7, GLASS), (-.45, 1.0, 'c9ced0'), (.55, 1.0, 'c9ced0'), (1.5, .6, GLASS)):
            k.box(tone, u, .4 if tone != GLASS else .9, s * 1.3, w, 1.9 if tone != GLASS else 1.3, .06)
            if tone != GLASS:
                k.box(GLASS, u, 1.1, s * 1.33, .4, .95, .06)
        k.box('9fc0d2', s * 2.0, .55, 0, .08, 1.75, 1.7)
        k.beam('a7b0b3', (s * .75, 2.7, 0), (s * .75, 5.0, 0), .26, .3)
        k.beam('a7b0b3', (s * 1.6, 2.9, 0), (-s * .1, 3.0, 0), .18, .24)
    k.rail('a7b0b3', [(-1.6, 2.78, -1.0), (1.6, 2.78, -1.0), (1.6, 2.78, 1.0), (-1.6, 2.78, 1.0), (-1.6, 2.78, -1.0)], .6, 1.7, rows=(1,))
    k.box('5c6568', 0, 4.95, 0, 3.4, .4, .9, bottom=True)
    for u in (-1.3, -.45, .45, 1.3):
        k.box('3d474b', u, 5.3, 0, .5, .32, .95)
    k.box('a7b0b3', 0, 4.3, -1.0, 1.4, .08, .8, bottom=True)
    k.rail('a7b0b3', [(-.7, 4.38, -1.4), (.7, 4.38, -1.4)], .8, 1.4, rows=(1, .5))
    k.pop()


def ropes(k, start, drop, cars):
    """Two track ropes and a haul rope a side out to mid span."""
    half = SPAN / 2

    def level(x, base):
        t = min(1, max(0, (x - start) / (half - start)))
        return base - drop * (1 - (1 - t) ** 2)
    for z in (-TRACK, TRACK):
        for dz, base, r in ((-.4, ROPE, .05), (.4, ROPE, .05), (0, ROPE - .55, .03)):
            k.tube(DARK, [(x, level(x, base), z + dz) for x in [start - 8, start] + [start + (half - start) * i / 24 for i in range(1, 25)]], r, 4)
        k.box('5f9488', start - 4, ROPE - .5, z, 7, .4, 1.2, bottom=True)
        for x in (start - 7, start - 2):
            k.beam('5f9488', (x, ROPE - .4, z), (x, 25.8, z), .3, .3, ends=False)
    for x, z, color in cars:
        cabin(k, x, level(x, ROPE) - 5.5, z, color)


def deck_roof(k, a, b, depth, color):
    """Walkable timber roof with a parapet rail, between a and b along the box."""
    x0, x1, d = lean(a, TOP), lean(b, TOP), depth / 2
    k.box(color, (x0 + x1) / 2, TOP, 0, x1 - x0, .12, depth - 1.6)
    c = [(x0 + .3, TOP, -d + .5), (x1 - .3, TOP, -d + .5), (x1 - .3, TOP, d - .5), (x0 + .3, TOP, d - .5)]
    k.rail('c9cecf', c + c[:1], 1.2, 2.6, rows=(1, .5), t=.07)


def parapet(k, length, depth):
    h, d = length / 2, depth / 2
    for s in (-1, 1):
        k.box(WHITE, lean(0, TOP), TOP - .05, s * (d - .2), length, .5, .4)
        k.box(WHITE, lean(s * (h - .3), TOP), TOP - .05, 0, .6, .5, depth)


def jangho():
    k = Kit('samcheok-jangho-cablecar', 41)
    length, depth = 48, 18
    box(k, length, depth)
    v_pillars(k, length, depth, -24)
    podium(k, -54, 28, 24.5, 20, 0)
    parapet(k, length, depth)
    deck_roof(k, 0, 19, depth, '7a5b50')
    # Red and white parasols on the roof deck.
    for x, z in ((8, -2.5), (8, 1.5), (12, -2.5), (12, 1.5)):
        k.push(lean(x, TOP), TOP, z)
        k.tube(STEEL, [(0, .1, 0), (0, 2.4, 0)], .04, 5)
        for i in range(8):
            a, b = ((1.4 * cos(tau * n / 8), 2.15, 1.4 * sin(tau * n / 8)) for n in (i, i + 1))
            k.add('d8432f' if i % 2 else 'f4f1ea', [b, a, (0, 2.65, 0)], [(0, 1, 2), (2, 1, 0)], vary=.02)
        k.pop()
    # Glazed rear roof in a green frame.
    x0, x1 = lean(-22, TOP), lean(-1.5, TOP)
    k.box('4f9a78', (x0 + x1) / 2, TOP, -1, x1 - x0, .7, 13)
    k.box('24343a', (x0 + x1) / 2, TOP + .7, -1, x1 - x0 - 2, .08, 10.4)
    for i in range(1, 9):
        k.box('4f9a78', x0 + 1 + (x1 - x0 - 2) * i / 9, TOP + .74, -1, .12, .1, 10.4)
    # Rear terrace: stair head with a pale sloping roof, and the entrance toward the road.
    k.box(WHITE, -40, PODIUM, -6, 20, 2.6, 5.4)
    k.quad('9a7f6c', [(-49, PODIUM + 2.66, -4), (-31, PODIUM + 2.66, -4), (-31, PODIUM + 2.66, -8), (-49, PODIUM + 2.66, -8)])
    k.box(WHITE, -46, PODIUM, 8, 10, 3, 5)
    k.box(GLASS, -46, PODIUM + .5, 5.45, 8.6, 2.1, .1)
    k.box(WHITE, -54.6, 4.4, -4, 6, .3, 8, bottom=True)
    for z in (-7.4, -.6):
        k.box(STEEL, -57, -1, z, .3, 5.4, .3)
    k.box('ffdca0', -52.6, 0, -4, .3, 3.2, 5, glow=True)
    ropes(k, lean(24, ROPE), 27, ((30, TRACK, 'c22a33'), (250, -TRACK, 'c22a33')))
    return k


if __name__ == '__main__':
    kit = jangho()
    print(kit.tris())
    kit.export()
