"""Jumunjin harbour: the V-shaped fish hall with its roof car park and round ramp.

python3 scripts/blender/gen_hero_fport_gangneung_jumunjin.py
+X is east (the water), +Z south. The plan follows satellite pictures, set into the game's map frame;
the elevations are estimates.
The lettering and window helpers are shared with the other Gangneung town generators.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_ferry_donghae_mukho import JAMO

STROKES = dict(JAMO)
STROKES.update({
    'ㅇ': [(.5 + .4 * cos(tau * i / 8), .5 + .4 * sin(tau * i / 8), .5 + .4 * cos(tau * (i + 1) / 8), .5 + .4 * sin(tau * (i + 1) / 8)) for i in range(8)],
    'ㅈ': [(.08, .12, .92, .12), (.5, .12, .08, .9), (.5, .4, .92, .9)],
    'ㄷ': [(.12, .12, .9, .12), (.12, .12, .12, .88), (.12, .88, .92, .88)],
    'ㅍ': [(.08, .12, .92, .12), (.32, .12, .32, .86), (.68, .12, .68, .86), (.05, .86, .95, .86)],
    'ㅡ': [(0, .5, 1, .5)],
    'ㅚ': [(.35, .1, .35, .75), (0, .78, .7, .78), (.96, -1.0, .96, 1)],
    'ㅔ': [(.35, 0, .35, 1), (-.05, .5, .35, .5), (.85, 0, .85, 1)],
    'ㅘ': [(.35, .1, .35, .75), (0, .78, .7, .78), (.92, -1.0, .92, 1), (.92, 0, 1.2, 0)],
})


def text(k, words, x, y, z, size, color, *, glow=False, weight=.13):
    """Flat Korean letters facing +Z, centred on x with their feet at y."""
    lead, vowel, tail = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
    x -= (len(words) * 1.14 - .14) * size / 2
    for ch in words:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = lead[n // 588], vowel[n % 588 // 28], tail[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅓㅔㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .58, 1, h * .42)]
            if t != ' ':
                cells.append((t, .15, .66, .75, .34))
            for j, cx, cy, cw, chh in cells:
                for x0, y0, x1, y1 in STROKES[j]:
                    p, q = [(x + (cx + u * cw) * size, y + (1 - cy - w * chh) * size) for u, w in ((x0, y0), (x1, y1))]
                    dx, dy = q[0] - p[0], q[1] - p[1]
                    m = weight * size / 2 / (dx * dx + dy * dy) ** .5
                    ex, ey, sx, sy = dx * m * .9, dy * m * .9, -dy * m, dx * m
                    k.quad(color, [(p[0] - ex - sx, p[1] - ey - sy, z), (q[0] + ex - sx, q[1] + ey - sy, z),
                                   (q[0] + ex + sx, q[1] + ey + sy, z), (p[0] - ex + sx, p[1] - ey + sy, z)], glow=glow, vary=0)
        x += size * 1.14


def panes(k, x0, x1, y0, y1, z, step, *, lit=4, seed=0, frame='dfe3e2', sill=True):
    """A run of framed panes facing +Z."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        on = lit and (i * 5 + seed) % lit == 0
        k.quad('ffdca0' if on else GLASS, [(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], glow=bool(on), vary=.12)
    for i in range(n + 1):
        a = x0 + (x1 - x0) * i / n
        k.quad(frame, [(a - .06, y0, z + .05), (a + .06, y0, z + .05), (a + .06, y1, z + .05), (a - .06, y1, z + .05)])
    k.box(frame, (x0 + x1) / 2, y1, z + .04, x1 - x0 + .14, .1, .14)
    if sill:
        k.box(frame, (x0 + x1) / 2, y0 - .1, z + .08, x1 - x0 + .2, .1, .24)


DECK, WHITE, CONC, DARK, GREEN = 7.0, 'e3e4de', 'a3a29b', '36424a', '4ea77c'
AWNING = (('c8432f', 'efeadf'), ('2a6f9f', 'efeadf'), ('d8962c', 'efeadf'), ('37805a', 'efeadf'))
# The deck in three convex parts with their floor levels, clockwise seen from above.
NORTH = [(-31.8, -35.9), (-21.2, -48.5), (40.2, -5.9), (23.4, 4.2)]
EAST = [(23.4, 4.2), (40.2, -5.9), (40, 17.6), (23.4, 17.2)]
SOUTH = [(-51, 14.3), (23.4, 17.2), (40, 17.6), (40, 40.3), (-59.1, 37.4), (-59.1, 22)]
RAMP = (-60, 12, 7.4, 13.6)
CARS = ('e9eaea', 'dfe1e2', '2b2e33', 'f1f2f1', '8a9096', '3c4148', 'c9cccd', '8f2f2c', '4a5b78')


def front(k, a, b):
    """Move to the middle of a wall from a to b, looking outwards. Returns its length."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    n = hypot(dx, dz)
    k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, atan2(dz / n, -dx / n))
    return n


def wall(k, a, b, floor, market, seed=0):
    """One side of the hall in bays, under the parapet of the roof car park."""
    n = front(k, a, b)
    bays = max(1, round(n / 7))
    w = n / bays
    k.box('c9cbc5', 0, DECK - .9, .1, n, 1.9, .3, bottom=True)
    k.box('8c9290', 0, DECK + 1.0, .1, n, .1, .36)
    for i in range(bays):
        x = -n / 2 + w * (i + .5)
        k.box('c2c3bd', x - w / 2, floor, .1, .5, DECK - .9 - floor, .4)
        if not market:
            if (i + seed) % 3 == 1:  # Raised shutter: lit hall behind
                k.quad('ffe2ad', [(x - w / 2 + .5, floor + .1, .03), (x + w / 2 - .5, floor + .1, .03), (x + w / 2 - .5, 4.6, .03), (x - w / 2 + .5, 4.6, .03)], glow=True, shade=lambda u, v, t: .35 + .1 * v)
                k.box('9dadb2', x, 4.6, .1, w - .7, .7, .22)
            else:
                k.quad('9dadb2', [(x - w / 2 + .4, floor + .1, .04), (x + w / 2 - .4, floor + .1, .04), (x + w / 2 - .4, 5.0, .04), (x - w / 2 + .4, 5.0, .04)])
                for y in (2.6, 4.0):
                    k.quad('74848a', [(x - w / 2 + .4, y, .06), (x + w / 2 - .4, y, .06), (x + w / 2 - .4, y + .1, .06), (x - w / 2 + .4, y + .1, .06)], vary=0)
            continue
        # Market side: a striped awning over tanks, tubs and crates.
        k.quad(DARK, [(x - w / 2 + .3, floor, .03), (x + w / 2 - .3, floor, .03), (x + w / 2 - .3, 4.9, .03), (x - w / 2 + .3, 4.9, .03)])
        colors = AWNING[(i + seed) % 4]
        for j in range(4):
            u, v = x - w / 2 + .2 + (w - .4) * j / 4, x - w / 2 + .2 + (w - .4) * (j + 1) / 4
            k.quad(colors[j % 2], [(u, 4.2, 2.1), (v, 4.2, 2.1), (v, 4.95, .1), (u, 4.95, .1)])
        k.quad(colors[0], [(x - w / 2 + .2, 3.92, 2.12), (x + w / 2 - .2, 3.92, 2.12), (x + w / 2 - .2, 4.2, 2.1), (x - w / 2 + .2, 4.2, 2.1)], shade=lambda *_: .85)
        k.box('f2efe4', x, 5.0, .12, w - .7, .95, .16)
        if i % 3 == seed % 3:
            text(k, ('활어', '오징어', '건어물', '대게')[(i + seed) % 4], x, 5.14, .22, .64, ('b8372a', '1f5b86', '2c6a4a')[(i + seed) % 3], weight=.15)
        k.box('5c6d73', x, floor - .8, .75, w - 1.6, 1.3, 1.1)
        k.quad(('64c2cf', '54afc4')[i % 2], [(x - w / 2 + .85, floor + .5, 1.2), (x + w / 2 - .85, floor + .5, 1.2), (x + w / 2 - .85, floor + 1.15, 1.2), (x - w / 2 + .85, floor + 1.15, 1.2)], glow=True)
        k.box('8fa3a8', x, floor + 1.15, .75, w - 1.6, .08, 1.12)
        k.box(('c4502f', '2f77a8', 'd8a43a', 'e8ebea')[(i + seed) % 4], x - 1.2, floor - .8, 1.75, 1.1, 1.25, .7, vary=.08)
    k.pop()


def hall(k):
    for plan, floor in ((NORTH, 1.6), (EAST, .9), (SOUTH, .8)):
        k.prism(CONC, plan, -7, floor, top=False, shade=lambda x, y, z: .62 if y < -1 else 1)
        k.prism(WHITE, plan, floor, DECK, top=False)
        k.prism('96968f', plan, DECK - .2, DECK, vary=.02)
    wall(k, NORTH[0], NORTH[1], 1.6, False)
    wall(k, NORTH[1], NORTH[2], 1.6, False, 1)
    wall(k, EAST[1], EAST[2], .9, False, 2)
    wall(k, SOUTH[2], SOUTH[3], .8, False)
    wall(k, SOUTH[3], SOUTH[4], .8, False, 1)
    wall(k, (-59.1, 37.4), (-59.1, 26), .8, False)
    wall(k, NORTH[3], NORTH[0], 1.6, True)
    wall(k, EAST[3], EAST[0], .9, True, 1)
    wall(k, (-46, 14.5), SOUTH[1], .8, True, 2)
    # Harbour name towards the basin and the yard.
    for a, b, size in ((EAST[1], SOUTH[3], 1.7), (SOUTH[3], SOUTH[4], 1.7), (EAST[3], EAST[0], 1.3)):
        front(k, a, b)
        k.box(DARK, 0, DECK - .8, .3, size * 5.4, size + .5, .16, bottom=True)
        text(k, '주문진항', 0, DECK - .55, .4, size, 'fff2cc', glow=True, weight=.14)
        k.pop()


def cars(k):
    """Roof car park as seen from above: rows along the parapets with an aisle between them."""
    rows = (((-45, 17.6), (17, 20), 0), ((-56, 34.6), (36, 37.4), 0), ((26.4, 5), (26.4, 14.6), 1), ((37, -2), (37, 32), 1),
            ((-27.5, -36.4), (21, -1), 0), ((-18.5, -43.4), (33.5, -7.5), 0))
    seed = 0
    for a, b, _ in rows:
        dx, dz = b[0] - a[0], b[1] - a[1]
        n = hypot(dx, dz)
        k.push(a[0], DECK, a[1], atan2(-dz, dx))
        count = int(n / 2.7)
        for i in range(count + 1):
            x = n * i / count
            if i % 2 == 0:
                k.quad('d9d9d2', [(x - 1.4, .02, 2.3), (x - 1.3, .02, 2.3), (x - 1.3, .02, -2.3), (x - 1.4, .02, -2.3)], vary=0)
            seed += 1
            if seed * 7 % 11 < 2:
                continue
            c = CARS[seed * 5 % len(CARS)]
            flip = 1 if seed % 3 else -1
            k.box(c, x, .28, 0, 1.75, .62, 4.2, top=.97)
            k.box('2b3a44', x, .9, -.25 * flip, 1.6, .52, 2.3, top=.82)
        k.pop()
    for x, z in ((-40, 27), (-5, 28), (30, 25)):
        k.tube('8a9498', [(x, DECK, z), (x, DECK + 4.6, z)], .09, 5)
        k.box('ffeecb', x, DECK + 4.6, z, 1.5, .14, .4, glow=True, bottom=True)


def ramp(k):
    """Round drive that climbs three quarters of a turn from the street to the car park."""
    cx, cz, r0, r1 = RAMP
    n, a0, a1 = 26, 1.75, tau + .32

    def ring(i):
        t = i / n
        a = a0 + (a1 - a0) * t
        return cos(a), sin(a), .05 + (DECK - .05) * t
    for i in range(n):
        (c, s, y), (d, e, v) = ring(i), ring(i + 1)
        P = [(cx + r * u, cz + r * w) for u, w in ((c, s), (d, e)) for r in (r0, r1)]
        k.quad('8f8f89', [(P[1][0], y, P[1][1]), (P[0][0], y, P[0][1]), (P[2][0], v, P[2][1]), (P[3][0], v, P[3][1])], vary=.02)
        for q, r in ((P[0], P[2]), (P[1], P[3])):
            low = (-3, -3) if y < 2.4 else (y - .6, v - .6)
            k.quad('cfd0ca', [(q[0], low[0], q[1]), (r[0], low[1], r[1]), (r[0], v + 1, r[1]), (q[0], y + 1, q[1])], vary=.03)
        if y >= 2.4:
            k.quad('8a8a84', [(P[0][0], y - .6, P[0][1]), (P[1][0], y - .6, P[1][1]), (P[3][0], v - .6, P[3][1]), (P[2][0], v - .6, P[2][1])], shade=lambda *_: .6)
            if i % 3 == 0:
                for q in (P[0], P[1]):
                    k.box('b5b5ae', cx + (q[0] - cx) * .98, -3, cz + (q[1] - cz) * .98, .6, y + 2.5, .6)


def offices(k):
    """Two storey block with green roofs at the landward end, and the stair block beside the hall."""
    big, small, stair = ([(-58.8, -53), (-48.2, -66.9), (-28.5, -53.9), (-39.5, -41.3)], [(-67.8, -66.9), (-61.3, -76.8), (-49, -66.9), (-55.9, -59.3)],
                         [(-39.5, -41.3), (-28.5, -53.9), (-21.2, -48.5), (-31.8, -35.9)])
    for plan, top, roof in ((big, 9.8, GREEN), (small, 8.6, GREEN), (stair, 10.6, 'd5d8d6')):
        k.prism(WHITE, plan, -5, top, top=False)
        k.prism(roof, plan, top - .3, top, vary=.02)
        for a, b in zip(plan, plan[1:] + plan[:1]):
            n = front(k, a, b)
            k.box('d2d5d0', 0, top - .1, 0, n + .2, .7, .24)
            if n > 8 and plan is not stair:
                k.box('5b9f85', 0, 5.5, .02, n, .3, .1, bottom=True)
                panes(k, -n / 2 + .9, n / 2 - .9, 6.2, 7.8, .05, 2.6, lit=4, seed=int(n))
                panes(k, -n / 2 + .9, n / 2 - .9, 2.7, 4.7, .05, 2.6, lit=3, seed=int(n) + 1)
            k.pop()


def quay(k):
    """Concrete strip along the basin with bollards, crates and nets."""
    k.box(CONC, 43.4, -8, 17.4, 6.6, 8.1, 47, shade=lambda x, y, z: .6 if y < -4 else 1)
    for i in range(6):
        z = -3 + i * 8
        k.box('d1a336' if i % 2 else 'd9d7cc', 46.4, .1, z, .4, .25, 7.4)
        k.lathe('3b4348', 45.6, z, [(.1, .28), (.6, .2), (.65, .38), (.85, .34)], 6, smooth=False)
        for j in range(1 + i % 3):
            k.box(('3b77a6', 'e4e8e8', 'c9642f')[(i + j) % 3], 42.2, .1 + j * .4, z + 3, 1.2, .38, .8, vary=.05)
        if i % 3 == 1:
            k.lathe(('2f6d5e', '3a5f86')[i % 2], 42.4, z - 2, [(.1, 1.3), (.6, 1.0), (1.0, .4)], 7, smooth=False, vary=.2)


def build():
    k = Kit('fport-gangneung-jumunjin', 83)
    for part in (hall, cars, ramp, offices, quay):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris(), 'triangles')
    kit.export()
