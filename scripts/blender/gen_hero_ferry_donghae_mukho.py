"""Mukho port passenger terminal with its quay and a berthed ferry. python3 scripts/blender/gen_hero_ferry_donghae_mukho.py

+Z faces the coast road, -Z the harbour. WATER is the harbour level below the forecourt.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

WHITE, BLUE, GREY, DARK = 'eceeec', '2b6e9e', 'b4b8b6', '37434a'
WATER = -4.0

# Letter strokes on a unit square, x right and y down.
JAMO = {
    'ㄱ': [(.1, .15, .85, .15), (.85, .15, .75, .9)], 'ㄴ': [(.15, .1, .15, .85), (.15, .85, .9, .85)],
    'ㄹ': [(.1, .1, .88, .1), (.88, .1, .88, .48), (.88, .48, .12, .48), (.12, .48, .12, .9), (.12, .9, .92, .9)],
    'ㅁ': [(.12, .12, .88, .12), (.88, .12, .88, .88), (.88, .88, .12, .88), (.12, .88, .12, .12)],
    'ㅂ': [(.12, .1, .12, .9), (.88, .1, .88, .9), (.12, .5, .88, .5), (.12, .9, .88, .9)],
    'ㅅ': [(.5, .1, .08, .9), (.5, .35, .92, .9)],
    'ㅇ': [(.5 + .42 * cos(tau * i / 10), .5 + .42 * sin(tau * i / 10), .5 + .42 * cos(tau * (i + 1) / 10), .5 + .42 * sin(tau * (i + 1) / 10)) for i in range(10)],
    'ㅌ': [(.12, .1, .9, .1), (.12, .5, .85, .5), (.12, .9, .92, .9), (.12, .1, .12, .9)],
    'ㅎ': [(.35, .02, .65, .02), (.08, .24, .92, .24)] + [(.5 + .28 * cos(tau * i / 8), .68 + .28 * sin(tau * i / 8), .5 + .28 * cos(tau * (i + 1) / 8), .68 + .28 * sin(tau * (i + 1) / 8)) for i in range(8)],
    'ㅏ': [(.4, 0, .4, 1), (.4, .5, .95, .5)], 'ㅐ': [(.2, 0, .2, 1), (.8, 0, .8, 1), (.2, .5, .8, .5)],
    'ㅓ': [(.7, 0, .7, 1), (.1, .5, .7, .5)], 'ㅕ': [(.7, 0, .7, 1), (.1, .33, .7, .33), (.1, .67, .7, .67)], 'ㅣ': [(.5, 0, .5, 1)],
    'ㅗ': [(.5, .1, .5, .8), (0, .8, 1, .8)], 'ㅜ': [(0, .2, 1, .2), (.5, .2, .5, .95)],
}


def hangul(k, text, x, y, z, size, color, *, glow=False, depth=.12, weight=.1):
    """Built-up letters facing +Z, centred on x with their feet at y."""
    lead, vowel, tail = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
    x -= len(text) * size * 1.12 / 2
    for ch in text:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = lead[n // 588], vowel[n % 588 // 28], tail[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅓㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .55, 1, h * .45)]
            if t != ' ':
                cells.append((t, .15, .64, .75, .36))
            for j, cx, cy, cw, chh in cells:
                for x0, y0, x1, y1 in JAMO[j]:
                    k.beam(color, (x + (cx + x0 * cw) * size, y + (1 - cy - y0 * chh) * size, z), (x + (cx + x1 * cw) * size, y + (1 - cy - y1 * chh) * size, z),
                           depth, weight * size, glow=glow, vary=0)
        x += size * 1.12


def glazing(k, x0, x1, y0, y1, z, step, face=1, lit=3):
    n = round((x1 - x0) / step)
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        on = i % lit == 1
        k.quad('ffdca0' if on else GLASS, [(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)][::face], glow=on, vary=.08)
        k.box(WHITE, a, y0, z + .06 * face, .1, y1 - y0, .16)
        k.box(WHITE, (a + b) / 2, (y0 + y1) / 2 - .04, z + .06 * face, b - a, .07, .1)
    k.box(WHITE, x1, y0, z + .06 * face, .1, y1 - y0, .16)


def terminal(k):
    k.box('9b9890', 0, -4, 0, 44, 4.05, 24)
    for i in range(22):
        for j in range(4):
            k.quad('b0ada4' if (i + j) % 2 else 'a7a49b', [(-22 + i * 2, .06, 8 + j), (-22 + i * 2, .06, 9 + j), (-20 + i * 2, .06, 9 + j), (-20 + i * 2, .06, 8 + j)])
    k.box(WHITE, 0, .05, 0, 36, 8.4, 13, shade=lambda x, y, z: .86 if y < .5 else 1)
    k.box(BLUE, 0, 4.2, 0, 36.2, .5, 13.2)
    for face in (1, -1):
        glazing(k, -17, -5.4, .7, 3.7, 6.52 * face, 1.9, face)
        glazing(k, 5.4, 17, .7, 3.7, 6.52 * face, 1.9, face, 4)
        glazing(k, -17, 17, 5.2, 7.6, 6.52 * face, 2, face, 5)
    for s in (-1, 1):
        for z in (-4, 0, 4):
            k.quad(GLASS, [(s * 18.03, 5.2, z + s * 1.3), (s * 18.03, 5.2, z - s * 1.3), (s * 18.03, 7.4, z - s * 1.3), (s * 18.03, 7.4, z + s * 1.3)])
            k.box(GREY, s * 18.06, 5.0, z, .16, .16, 2.9)
    # Glazed entrance bay pushed forward under a deep canopy.
    k.box(DARK, 0, .05, 7.0, 10.4, 7.6, 1.6)
    glazing(k, -5, 5, .3, 3.6, 7.84, 1.25, 1, 2)
    glazing(k, -5, 5, 4.6, 7.4, 7.84, 1.25, 1, 3)
    k.box(BLUE, 0, 3.8, 10, 14, .4, 5.4, bottom=True)
    k.box(WHITE, 0, 4.2, 10, 13.6, .1, 5.2)
    for x in (-6, -2.2, 2.2, 6):
        k.tube(WHITE, [(x, .05, 12), (x, 3.8, 12)], .14, 8)
    # Wave roof: a rolling sheet with seams, deep verge and soffit fins.
    n = 36

    def lift(x):
        return 9.3 + 1.15 * sin((x + 6) * .21) + .035 * (x + 20)
    for i in range(n):
        a, b = -20 + 40 * i / n, -20 + 40 * (i + 1) / n
        ya, yb = lift(a), lift(b)
        k.add('dfe5e6' if i % 2 else 'd3dadc', [(a, ya, -8.4), (a, ya, 8.4), (b, yb, 8.4), (b, yb, -8.4), (a, ya - .5, -8.4), (a, ya - .5, 8.4), (b, yb - .5, 8.4), (b, yb - .5, -8.4)],
              [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0) if i == 0 else (3, 2, 6, 7)] if i in (0, n - 1) else [(0, 1, 2, 3), (7, 6, 5, 4)])
        for s in (-1, 1):
            k.beam(BLUE, (a, ya - .25, s * 8.42), (b, yb - .25, s * 8.42), .12, .56, ends=False)
        k.beam(GREY, (a, ya + .03, -8.3), (a, ya + .03, 8.3), .08, .08, ends=False)
        if i % 3 == 1 and abs(a) < 18:
            k.box(WHITE, a, 8.4, 0, .24, lift(a) - 8.85, 13)
    for s in (-1, 1):
        k.beam(BLUE, (s * 20, lift(s * 20) - .25, -8.4), (s * 20, lift(s * 20) - .25, 8.4), .12, .56)
    hangul(k, '묵호항 여객선터미널', 0, 8.02 - .2, 8.75, 1.05, 'eaf6ff', glow=True, depth=.14, weight=.13)
    k.box(DARK, 0, 7.62, 8.6, 13.2, 1.5, .12)
    # Forecourt: planters, bollards, lamp posts and luggage trolleys.
    for x in (-18, -12, 12, 18):
        k.box('8e8a80', x, .05, 10.6, 3, .55, 1.1)
        for d in (-.9, 0, .9):
            k.lathe('4c6f40', x + d, 10.6, [(.55, .4), (.95, .6), (1.3, .25)], 6, smooth=False, vary=.15)
    for i in range(11):
        k.lathe(STEEL, -20 + i * 4, 12, [(0, .11), (.85, .11), (.95, .04)], 8)
    for x in (-20.5, 20.5):
        k.tube(GREY, [(x, 0, 11), (x, 6, 11)], .08, 6)
        k.box('ffe6b4', x, 6, 10.7, .3, .12, .9, glow=True, bottom=True)


def quay(k):
    """Boarding gallery to the berth on the harbour side."""
    k.box('97948b', 48, WATER - 3, -20, 60, 3 - WATER, 9, shade=lambda x, y, z: .62 if y < -1.5 else .95)
    k.box('8f8c84', 24, -4, -13, 10, 4, 8)
    for i in range(12):
        x = 21 + i * 5
        k.lathe('2f3437', x, -24.62, [(WATER - .2, .55), (-.6, .55)], 8, sz=.35)
        if i % 2:
            k.lathe('d1a336', x, -23.6, [(0, .26), (.45, .2), (.5, .36), (.66, .32)], 8, smooth=False)
    k.rail('d9dedd', [(19, 0, -15.8), (77, 0, -15.8)], 1.1, 2.4, rows=(1, .55))
    # Covered walkway on slim portals.
    path = [(16, -7), (24, -10), (32, -17.6), (54, -17.6)]
    for (x0, z0), (x1, z1) in zip(path, path[1:]):
        n = max(1, round(((x1 - x0) ** 2 + (z1 - z0) ** 2) ** .5 / 3))
        k.beam(BLUE, (x0, 3.15, z0), (x1, 3.15, z1), 3.2, .18)
        for i in range(n + 1):
            t = i / n
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            for s in (-1.25, 1.25):
                k.box(WHITE, x, 0, z + s, .12, 3.1, .12)


def ferry(k):
    """High-speed catamaran, unbranded, moored bow toward +X."""
    k.push(58, WATER, -32.5)
    L = 21
    for s in (-1, 1):
        sec = []
        for i in range(13):
            t = i / 12
            x = -L + 2 * L * t
            w = 1.55 * (1 - max(0, (t - .62) / .38) ** 2 * .96)
            y = 3.0 + .9 * max(0, t - .5) ** 1.4
            sec.append([(x + (.0 if i < 12 else -1.0), -1.4, s * 3.6), (x, .3, s * 3.6 - w), (x + max(0, t - .7) * 5, y, s * 3.6 - w * 1.15), (x + max(0, t - .7) * 5, y, s * 3.6 + w * 1.15), (x, .3, s * 3.6 + w)])
        for a, b in zip(sec, sec[1:]):
            for j in range(5):
                q = [a[j], a[(j + 1) % 5], b[(j + 1) % 5], b[j]]
                k.quad(BLUE if j in (0, 4) else 'f0f2f1', q, vary=.02)
        k.add('f0f2f1', sec[0], [(0, 4, 3, 2, 1)])
    k.box('e4e7e6', -1, 2.0, 0, 38, 1.0, 9.2, bottom=True)
    k.box('c94f3a', -1, 3.0, 0, 38.2, .22, 10.2)
    for y, x0, x1, w in ((3.22, -18, 13.5, 9.4), (5.9, -14, 9.5, 8.6)):
        plan = [(x0, -w / 2), (x1 - 2, -w / 2), (x1 + 2.4, -w * .28), (x1 + 2.4, w * .28), (x1 - 2, w / 2), (x0, w / 2)]
        k.prism('f3f4f2', plan, y, y + 2.55)
        k.prism('d5dadb', [(x * 1.01, z * 1.04) for x, z in plan], y + 2.55, y + 2.68, bottom=True)
        n = round((x1 - 2 - x0) / 1.5)
        for i in range(n):
            a, b = x0 + .3 + i * 1.5, x0 + 1.5 + i * 1.5
            for s in (-1, 1):
                on = (i + (s > 0)) % 4 == 0
                k.quad('ffdca0' if on else GLASS, [(a, y + .95, s * (w / 2 + .02)), (b, y + .95, s * (w / 2 + .02)), (b, y + 1.95, s * (w / 2 + .02)), (a, y + 1.95, s * (w / 2 + .02))][::s], glow=on)
        k.quad(GLASS, [(x1 + 2.42, y + .95, w * .26), (x1 + 2.42, y + .95, -w * .26), (x1 + 2.42, y + 2.1, -w * .26), (x1 + 2.42, y + 2.1, w * .26)])
    k.prism('f3f4f2', [(1, -3), (6, -3), (8.4, -1.6), (8.4, 1.6), (6, 3), (1, 3)], 8.58, 10.7)
    for i in range(5):
        k.quad(GLASS, [(8.42, 9.5, 1.5 - i * .6), (8.42, 9.5, 1.0 - i * .6), (8.42, 10.35, 1.0 - i * .6), (8.42, 10.35, 1.5 - i * .6)])
    k.rail(STEEL, [(-14, 8.6, -4), (-.5, 8.6, -4), (-.5, 8.6, 4), (-14, 8.6, 4), (-14, 8.6, -4)], 1.05, 1.8)
    k.tube(WHITE, [(3.4, 10.7, 0), (2.6, 14.2, 0)], .16, 6)
    k.box(WHITE, 2.9, 12.6, 0, .3, .12, 2.4, bottom=True)
    for s in (-1, 1):
        k.box(BLUE, -11.5, 8.58, s * 2.6, 2.6, 1.9, 1.3, top=.8)
        k.lathe('d8542f', -7 + s, 3.6 * s, [(8.7, .32), (9.5, .32)], 8)
    k.rail(STEEL, [(16, 3.2, -4.4), (19.2, 3.3, -2.6), (19.2, 3.3, 2.6), (16, 3.2, 4.4)], 1.05, 1.5)
    k.pop()
    # Gangway and mooring lines.
    k.beam('b9bdb9', (47, .1, -23.6), (47, -1.9, -28), 1.5, .16)
    for s in (-.7, .7):
        k.rail(STEEL, [(47 + s, .1, -23.6), (47 + s, -1.8, -28)], 1, 1.5)
    for a, b in (((76, .4, -23.6), (74, -1.8, -29.5)), ((36, .4, -23.6), (38, -1.9, -28.2))):
        k.tube('d9d2bc', [a, tuple((p + q) / 2 - (.5 if i == 1 else 0) for i, (p, q) in enumerate(zip(a, b))), b], .05, 4)


def build():
    k = Kit('ferry-donghae-mukho', 51)
    for part in (terminal, quay, ferry):
        part(k)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
