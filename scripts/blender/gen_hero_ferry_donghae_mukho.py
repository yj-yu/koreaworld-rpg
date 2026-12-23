"""Mukho port passenger terminal with its quay and a berthed ferry. python3 scripts/blender/gen_hero_ferry_donghae_mukho.py

+Z faces the harbour, -Z the road and the bus bays, -X the ferry berth. WATER is the harbour level
below the forecourt.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

WHITE, BLUE, GREY, DARK = 'eceeec', '2b6e9e', 'b4b8b6', '37434a'
PANE, ROOF, OCHRE = ('23827d', '298b84', '1f7877', '2f948b'), '43a374', 'bba04a'
WATER = -6.7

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


def curtain(k, x0, x1, y0, y1, step, lit=5, seed=0):
    """Green curtain wall in the local plane z = 0, facing +Z."""
    n = round((x1 - x0) / step)
    rows = [y0 + (y1 - y0) * i / 3 for i in range(4)]
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        for j in range(3):
            on = j == 1 and (i + seed) % lit == 1
            k.quad('ffdca0' if on else PANE[(i * 7 + j * 3 + seed) % 4], [(a, rows[j], 0), (b, rows[j], 0), (b, rows[j + 1], 0), (a, rows[j + 1], 0)], glow=on, vary=.1)
        k.beam('8fbdb6', (a, y0, .05), (a, y1, .05), .1, .14, ends=False)
    for y in rows[1:3]:
        k.beam('8fbdb6', (x0, y, .05), (x1, y, .05), .07, .1, ends=False)


L, W, H = 32, 22, 9.6


def terminal(k):
    k.box('8f8c85', 0, -4, 0, L + 5, 4.08, W + 7)
    for i in range(18):
        for s in (-1, 1):
            k.quad('b0ada4' if i % 2 else 'a19e96', [(-18.4 + i * 2.05, .1, s * 12.7 + 1.6), (-16.4 + i * 2.05, .1, s * 12.7 + 1.6), (-16.4 + i * 2.05, .1, s * 12.7 - 1.6), (-18.4 + i * 2.05, .1, s * 12.7 - 1.6)])
    k.prism(ROOF, [(-L / 2 + .2, -W / 2 + .2), (L / 2 - .2, -W / 2 + .2), (L / 2 - .2, W / 2 - .2), (-L / 2 + .2, W / 2 - .2)], H - .5, H - .1, vary=.02)
    for turn, half, off, door in ((0, L / 2, W / 2, True), (pi, L / 2, W / 2, True), (pi / 2, W / 2, L / 2, False), (-pi / 2, W / 2, L / 2, True)):
        k.push(0, 0, 0, turn)
        k.push(0, 0, off)
        k.quad('6f7672', [(-half, 0, 0), (half, 0, 0), (half, .5, 0), (-half, .5, 0)])
        curtain(k, -half, half, .5, 4.3, 2, 4, int(turn + 4))
        curtain(k, -half, half, 5.1, H - .3, 2, 5, int(turn * 2 + 9))
        k.beam('24595a', (-half, 4.7, .02), (half, 4.7, .02), .1, .8, ends=False)
        k.beam(WHITE, (-half - .1, H, -.1), (half + .1, H, -.1), .4, .7)
        for x in (-half, half):
            k.box('c9d2cf', x, 0, -.12, .3, H, .3)
        if door:
            for x in (-2.1, 2.1):
                k.box(DARK, x, .1, .1, 3.6, 2.9, .25)
                for d in (-.85, .85):
                    k.quad('ffe2ae', [(x + d - .72, .3, .24), (x + d + .72, .3, .24), (x + d + .72, 2.75, .24), (x + d - .72, 2.75, .24)], glow=True)
            k.box(WHITE, 0, 3.2, 1.5, 10, .28, 3, bottom=True)
            for x in (-4.6, 4.6):
                k.tube('d6dad8', [(x, .05, 2.7), (x, 3.2, 2.7)], .1, 6)
        k.pop()
        k.pop()
    # White balcony band on the harbour face, wrapped round the berth end and run past the corner.
    k.box(WHITE, -7.5, 4.25, W / 2 + .75, 21, 1.15, 1.5, bottom=True)
    k.box(WHITE, -L / 2 - .8, 4.25, W / 2 - 5, 1.6, 1.15, 13, bottom=True)
    k.rail(STEEL, [(3, 5.4, W / 2 + 1.4), (-L / 2 - 1.5, 5.4, W / 2 + 1.4), (-L / 2 - 1.5, 5.4, -.4)], .6, 2.4, rows=(1,))
    # Ochre stair tower and plant on the green roof.
    k.box(OCHRE, -12.7, H - .1, -3.3, 4.6, 3.1, 13, shade=lambda x, y, z: .8 if y < H + .5 else 1)
    k.box('7fa060', -12.7, H + 3, -3.3, 4.9, .16, 13.3)
    for z in (-7, -3, 1):
        k.quad(DARK, [(-10.38, H + 1, z + .7), (-10.38, H + 1, z - .7), (-10.38, H + 2.2, z - .7), (-10.38, H + 2.2, z + .7)])
    for x, z in ((-4, 6), (-1, 6), (9, -5)):
        k.box('c4cac7', x, H - .1, z, 1.8, 1.3, 1.1)
        k.box('59625f', x, H + 1.2, z, 1.4, .06, .8)
    k.push(0, 0, 0, pi)
    k.box(DARK, 0, 5.75, W / 2 + .12, 15.4, 1.7, .14)
    hangul(k, '묵호항 여객선터미널', 0, 6.05, W / 2 + .24, 1.1, 'eaf6ff', glow=True, depth=.12, weight=.13)
    k.pop()
    for i in range(9):
        k.lathe(STEEL, -16 + i * 4, 14, [(0, .11), (.85, .11), (.95, .04)], 6)
    for x in (-17, 17):
        k.tube(GREY, [(x, 0, -13.6), (x, 6, -13.6)], .08, 6)
        k.box('ffe6b4', x, 6, -13.9, .3, .12, .9, glow=True, bottom=True)


def rim(x):
    """Quay line, which runs slightly off the building axis."""
    return 30.2 - .119 * (x + 7)


def top(x):
    """Quay edge level, following the ground from the berth to the finger pier."""
    line = [(-96, -1.55), (-75, -1.6), (-60, -2.1), (-45, -2.6), (-20, -2.6), (0, -1.5), (15, -.75), (30, -.9)]
    for (a, u), (b, v) in zip(line, line[1:]):
        if x <= b:
            return u + (v - u) * max(0, x - a) / (b - a)
    return line[-1][1]


def quay(k):
    """Sloping concrete apron, quay wall with bollards and tyre fenders, and the finger pier."""
    xs = [-96, -84, -72, -60, -48, -36, -26, -18.5, -9, 0, 9, 18.5, 26]
    for x0, x1 in zip(xs, xs[1:]):
        (ax, az), (bx, bz) = (x0, rim(x0)), (x1, rim(x1))
        a, b = (ax, top(ax), az), (bx, top(bx), bz)
        d, c = ((x, -.02, 14.4) if abs(x) < 19 else (x, top(x) - .3, rim(x) - 11) for x in (x0, x1))
        k.quad('a5a298' if xs.index(x0) % 2 else '9b988f', [a, b, c, d], vary=.05)
        k.quad('807d75', [d, c, (c[0], c[1] - 3, c[2]), (d[0], d[1] - 3, d[2])])
        for lo, hi, tone in ((None, .45, '5f625a'), (.45, 1, '8b8880')):
            p, q = ([(u[0], (WATER - 2 if lo is None and w == 0 else WATER + (u[1] - WATER) * w), u[2]) for u in (a, b)] for w in (lo or 0, hi))
            k.quad(tone, [p[0], p[1], q[1], q[0]], vary=.06)
        k.beam('c9a53a', (a[0], a[1] + .1, a[2] - .2), (b[0], b[1] + .1, b[2] - .2), .3, .22, ends=False)
    for i in range(19):
        x = -93 + i * 6.2
        k.box('2f3437', x, WATER + .5, rim(x) + .15, .9, 1.8, .4, yaw=.119)
        if i % 2:
            k.lathe('d1a336', x, rim(x) - .9, [(top(x), .26), (top(x) + .45, .2), (top(x) + .5, .36), (top(x) + .66, .32)], 7, smooth=False)
    # Finger pier with its blue fence, reached by a short ramp.
    a, b = (24.8, 26), (45.6, 101.9)
    n = 78.7
    ux, uz = (b[0] - a[0]) / n, (b[1] - a[1]) / n

    def level(d):
        return max(WATER + 2.3, -.95 - d * .24)
    for d0, d1 in ((0, 14.6), (14.6, 40), (40, n)):
        plan = [(a[0] + ux * d - uz * s, a[1] + uz * d + ux * s) for d, s in ((d0, -3), (d1, -3), (d1, 3), (d0, 3))]
        k.prism('aaa598', plan, WATER - 2, lambda x, z: level((x - a[0]) * ux + (z - a[1]) * uz), shade=lambda x, y, z: .6 if y < WATER + 1 else .95)
    for s in (-2.7, 2.7):
        k.rail('3f63b0', [(a[0] + ux * d - uz * s, level(d), a[1] + uz * d + ux * s) for d in (0, 14.6, n - .3)], 1.1, 3, rows=(1, .5))


def ferry(k):
    """High-speed catamaran, unbranded, moored bow toward +X."""
    k.push(-68.8, WATER, 44.4, pi + .119)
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
                k.quad('2c4a86' if j in (0, 4) else 'f0f2f1', q, vary=.02)
        k.add('f0f2f1', sec[0], [(0, 4, 3, 2, 1)])
    k.box('e4e7e6', -1, 2.0, 0, 38, 1.0, 9.2, bottom=True)
    k.box('27457f', -1, 3.0, 0, 38.2, .22, 10.2)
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
    # Boarding stair down from the quay, and mooring lines.
    foot, head = (-60, WATER + 3.2, rim(-60) + 3), (-60, top(-60) + .1, rim(-60) - .6)
    k.beam('b9bdb9', head, foot, 1.5, .16)
    for s in (-.7, .7):
        k.rail(STEEL, [(p[0] + s, p[1], p[2]) for p in (head, foot)], 1, 1.5)
    for a, b in ((-91, -86), (-44, -50)):
        a, b = (a, top(a) + .4, rim(a) - .9), (b, WATER + 2.9, rim(b) + 2.4)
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
