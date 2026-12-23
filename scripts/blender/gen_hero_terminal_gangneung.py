"""Gangneung bus terminals: intercity hall, express hall and the blue crescent roof between them.

python3 scripts/blender/gen_hero_terminal_gangneung.py
+Z is the city road (north), -Z the bus yard. Plan, crescent and roof colours follow a
satellite picture. Facades and heights are estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_fport_gangneung_jumunjin import panes, text

WALL, PANEL, BLUE, TEAL, DARK = 'e4e2da', 'c5c9c8', '2a659b', '4d8794', '35424b'
FLOOR = .6


def block(k, x0, x1, z0, z1, top, name, sign, bay, seed, deck='a5a8a4'):
    """A two and a half storey hall; z1 is the road front, z0 the platform side."""
    mx, mz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    k.box('8f8d86', mx, -6, mz, w + 1.2, 6 + FLOOR, d + 1.2)
    k.box(WALL, mx, FLOOR, mz, w, top - FLOOR, d)
    k.box(PANEL, mx, top, mz, w + .9, .5, d + .9, bottom=True)
    k.box(deck, mx, top + .5, mz, w - .4, .16, d - .4)
    for s in (-1, 1):
        k.box(WALL, mx, top + .5, mz + s * (d / 2 + .2), w + .5, .6, .3)
        k.box(WALL, mx + s * (w / 2 + .1), top + .5, mz, .3, .6, d)
    n = round(w / bay)
    b = w / n
    for front in (1, -1):
        k.push(mx, 0, z1 if front > 0 else z0, 0 if front > 0 else pi)
        for i in range(n):
            a = -w / 2 + b * i
            panes(k, a + .5, a + b - .5, FLOOR + .15, 4.0, .06, (b - 1) / 3, lit=3, seed=seed + i, sill=False)
            panes(k, a + .5, a + b - .5, 6.2, 8.4, .06, (b - 1) / (3 if front > 0 else 2), lit=5, seed=seed + i + 2, sill=front > 0)
            if top > 12.5 and front > 0:
                panes(k, a + .5, a + b - .5, 9.5, 11.3, .06, (b - 1) / 3, lit=6, seed=seed + i + 4)
            k.box(PANEL, a, FLOOR, .22, .7, top - FLOOR, .5)
        k.box(PANEL, w / 2, FLOOR, .22, .7, top - FLOOR, .5)
        k.box(TEAL, 0, 5.0, .12, w, .9, .3, bottom=True)
        k.box(BLUE, 0, 4.4, 2.0, w - 1, .3, 3.8, bottom=True)
        k.quad('aeb4b4', [(-w / 2 + .7, 4.38, .2), (w / 2 - .7, 4.38, .2), (w / 2 - .7, 4.38, 3.8), (-w / 2 + .7, 4.38, 3.8)], shade=lambda *_: .6)
        for i in range(0, n + 1, 2):
            x = -w / 2 + b * i
            k.tube(STEEL, [(x + .6, 5.9, .4), (x + .6, 4.7, 3.6)], .06, 4)
        if front > 0:
            k.box(DARK, 0, top + .4, .3, sign * len(name) * 1.14 + 2, sign + 1.1, .3)
            text(k, name, 0, top + .95, .5, sign, 'eaf4ff', glow=True, weight=.14)
            for s in (-.4, .4):
                k.beam(STEEL, (s * w * .5, top + .6, -2.2), (s * w * .5, top + 2.2, .1), .14, .14)
        k.pop()
    for s in (-1, 1):
        k.push(mx + s * w / 2, 0, mz, s * pi / 2)
        panes(k, -d / 2 + 2, d / 2 - 2, 6.2, 8.4, .06, 2.6, lit=4, seed=seed)
        k.box(TEAL, 0, 5.0, .1, d, .9, .24, bottom=True)
        k.pop()
    for i in range(3):
        x = x0 + w * (i + .7) / 3.4
        k.box('9aa3a4', x, top + .5, mz + (i % 2) * 5 - 3, 4.2, 1.7, 2.6)
        for e in (-1, 1):
            k.box('707b7d', x + e, top + 2.2, mz + (i % 2) * 5 - 3, 1.3, .2, 1.3)


def crescent(k):
    """Open court between the halls: glazed lobby at the back, sickle shaped blue roof above."""
    x0, x1 = -9, 7.6
    k.box('8f8d86', (x0 + x1) / 2, -6, 12, x1 - x0, 6 + FLOOR, 20)
    k.box(WALL, (x0 + x1) / 2, FLOOR, 4.6, x1 - x0, 10.6, 4)
    for z, yaw in ((6.65, 0), (2.55, pi)):
        k.push((x0 + x1) / 2, 0, z, yaw)
        w = (x1 - x0) / 2 - .3
        for y0, y1, seed in ((FLOOR + .1, 3.6, 0), (4.4, 7.2, 1), (7.8, 10.6, 2)):
            panes(k, -w, w, y0, y1, .05, 2.1, lit=3, seed=seed, sill=False)
        k.box(BLUE, 0, 3.7, 1.2, 2 * w, .35, 2.6, bottom=True)
        k.pop()
    cx, cz, n = -1, 26, 28

    def edge(i, y):
        """Outer rim, inner rim and the raised spine at step i."""
        t = -1.42 + 2.84 * i / n
        r = 21.5
        d = 7.6 * max(0, cos(t * 1.1)) ** .8 + .15
        s, c = sin(t), -cos(t)
        return ((cx + r * s, y, cz + r * c), (cx + (r - d) * s, y + .1, cz + (r - d) * c), (cx + (r - d * .5) * s, y + 1.1 * d / 7.6, cz + (r - d * .5) * c))
    y = 14.4
    for i in range(n):
        (a, b, m), (c, d, q) = edge(i, y), edge(i + 1, y)
        def low(p, h=1.0):
            return p[0], p[1] - h, p[2]
        tone = ('2d5c8f', '336596')[i % 2]
        k.quad(tone, [a, m, q, c][::-1])
        k.quad(tone, [m, b, d, q][::-1])
        k.quad('27507e', [low(a), a, c, low(c)][::-1])
        k.quad('3a6fa3', [low(b), low(d), d, b][::-1])
        k.quad('dfe5e6', [low(a), low(c), low(d), low(b)][::-1], shade=lambda *_: .8)
        if i in (3, 8, 13, 15, 20, 25):
            k.tube('dfe3e2', [(q[0], FLOOR if 10 < i < 18 else 11, q[2]), (q[0], y - .7, q[2])], .28, 8)
        if 8 < i < 19 and i % 2:
            k.box('fff0cc', q[0], y - 1.12, q[2], 1.2, .1, .3, glow=True, bottom=True)


def forecourt(k):
    """Paved terrace along the road, with wide steps at the lobby and planters."""
    k.box('8f8d86', 40, -6, 32.4, 110, 6.35, 11)
    k.box('8f8d86', -38, -6, 34.4, 44, 6.35, 11)
    for i in range(3, 41):
        e = 2 if i < 14 else 0
        for j in range(2):
            k.quad(('b9b5ab', 'aaa69c', 'c3b8a4')[(i + j) % 3], [(-69 + i * 4, .38, 27 + e + j * 5.4), (-69 + i * 4, .38, 32.4 + e + j * 5.4), (-65 + i * 4, .38, 32.4 + e + j * 5.4), (-65 + i * 4, .38, 27 + e + j * 5.4)], vary=.05)
    k.box('8f8d86', -.6, -6, 24.5, 16, 6.35, 6)
    k.steps('b3afa5', (-.6, -2.4, 42.4), (-.6, .36, 37.9), 22, 8, skirt=2)
    for s in (-1, 1):
        e = 2 if s < 0 else 0
        k.rail(STEEL, [(-.6 + s * 11, .36, 37.8 + e), (-.6 + s * 60, .36, 37.8 + e)], 1.0, 4, rows=(1, .5))
        for i in range(5):
            x = -.6 + s * (15 + i * 10.5)
            k.box('8b867b', x, .36, 34.9 + e, 3.4, .55, 1.3)
            for d in (-.8, .8):
                k.box('4c6f40', x + d, .85, 34.9 + e, 1.5, .75, 1.1, top=.72, vary=.15)
    for x, e in ((-46, 2), (-20, 2), (20, 0), (52, 0)):
        k.tube('55626a', [(x, .3, 36.6 + e), (x, 6.3, 36.6 + e)], .09, 6)
        k.box('fff0cc', x, 6.3, 36.6 + e, .9, .14, .9, glow=True, bottom=True)


def bus(k, x, z, yaw, y, color):
    k.push(x, y, z, yaw)
    k.box('eef0ec', 0, .35, 0, 2.5, 3.0, 11.6)
    k.box(color, 0, .4, 0, 2.54, .85, 11.64)
    k.box(DARK, 0, 1.75, .1, 2.56, 1.05, 10.8)
    k.box(GLASS, 0, 1.45, 5.0, 2.4, 1.55, 1.7)
    k.box('d5d9d8', 0, 3.35, -1, 1.8, .22, 5)
    for s in (-1, 1):
        for d in (-3.4, 3.7):
            k.push(s * 1.26, .5, d, s * pi / 2)
            pts = [(.5 * cos(tau * i / 8), .5 * sin(tau * i / 8), .03) for i in range(8)]
            k.add('1f2326', pts, [tuple(range(8))])
            k.pop()
        k.quad('fff0cc', [(s * .85 - .25, .7, 5.86), (s * .85 + .25, .7, 5.86), (s * .85 + .25, 1.0, 5.86), (s * .85 - .25, 1.0, 5.86)], glow=True)
    k.pop()


def yard(k):
    """Bay line behind the west hall and the small green office in the yard."""
    k.box('9b9a93', 49, -5, -1.6, 82, 5.4, 5.6)
    for i in range(18):
        k.box('e6e4d6', 10 + i * 4.6, .4, -4.2, .16, .06, 2.4)
    k.box(WALL, -7.8, -6, -18.5, 16.5, 10.6, 25)
    k.box('63b49a', -7.8, 4.6, -18.5, 17, .5, 25.5, bottom=True)
    for s, z in ((1, -5.95), (-1, -31.05)):
        k.push(-7.8, 0, z, 0 if s > 0 else pi)
        panes(k, -6.5, 6.5, 1, 3.4, .06, 2.2, lit=3, seed=s + 2)
        k.pop()
    # White entrance canopy beside the express hall.
    k.box('eceeea', -66, 4.2, 26, 15, .5, 6.4, bottom=True)
    for x in (-60.5, -72):
        for z in (23.4, 28.6):
            k.tube(STEEL, [(x, -5, z), (x, 4.2, z)], .14, 6)


def build():
    k = Kit('terminal-gangneung', 15)
    block(k, 7.6, 92, 2.2, 28, 11.8, '강릉시외버스터미널', 2.0, 9.4, 0, '8f8475')
    for x, w in ((71, 18), (50, 9)):  # Two framed roof lights
        k.box('c9cdca', x, 12.3, 14, w, 1, 7.4)
        k.box('5f7f86', x, 13.3, 14, w - 1, .06, 6.4)
    block(k, -58.5, -9, 0, 29, 11.2, '강릉고속버스터미널', 1.9, 10, 3, '5fb39b')
    k.box('d7dad7', -49, 11.7, 9, 14, 2, 13)
    k.box('4a5b60', -49, 13.7, 9, 12.6, .06, 11.6)
    k.box('63b49a', -49, 13.72, 9, 7, .5, 6)
    for part in (crescent, forecourt, yard):
        part(k)
        print(part.__name__, k.tris())
    for i, c in enumerate((BLUE, 'c4502f', 'd8a23a', BLUE, '3f7f62', 'c4502f')):
        bus(k, 88 - i * (9.2 if i < 3 else 12.4), -11.5, .5 + pi, .2, c)
    return k


if __name__ == '__main__':
    build().export()
