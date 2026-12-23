"""Hantan river Eunhasu footbridge: one white pylon, two unequal spans.

python3 scripts/blender/gen_hero_cheorwon_eunha_bridge.py
+X runs from the west rim to the hillside below the observatory. y = 0 is the
walking surface at both abutments.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('cheorwon-eunha-bridge', 12, rough=.62)
HALF, TOWER, TOP = 90.0, -56.0, 39.8
WHITE, STEEL = 'dfe2e0', '8d9599'


def deck(x):
    return 1.1 * (1 - (x / HALF) ** 2)


def cable(x):
    """Main cable height, hung between the pylon and the anchor at each end."""
    if x < TOWER:
        t = (x + HALF + 5) / (TOWER + HALF + 5)
        return .2 + (TOP - .2) * t - 2.0 * sin(pi * t)
    t = (x - TOWER) / (HALF + 3 - TOWER)
    return TOP * (1 - t) + 1.7 * t - 13.5 * 4 * t * (1 - t) * (.86 + .28 * t)


def pylon():
    # Slender legs bow around the walkway, meet, then open like raised wings.
    curve = [(-13.5, 3.95), (-7, 3.7), (-1.2, 3.45), (5, 3.1), (12, 2.5), (19, 1.8), (25.5, 1.4),
             (31.5, 1.6), (36.3, 2.3), (TOP + .7, 3.2)]
    for s in (-1, 1):
        rows = []
        for y, z in curve:
            w = 1.75 - .75 * (y + 13.5) / 54
            d = 1.15 - .5 * (y + 13.5) / 54
            c, k = s * z, .16
            rows.append([(TOWER + a * (w / 2 - (k if q else 0)), y, c + b * (d / 2 - (0 if q else k)))
                         for a, b, q in ((-1, 1, 1), (1, 1, 1), (1, 1, 0), (1, -1, 0),
                                         (1, -1, 1), (-1, -1, 1), (-1, -1, 0), (-1, 1, 0))])
        for i, (A, B) in enumerate(zip(rows, rows[1:])):
            for j in range(8):
                k = (j + 1) % 8
                shade = tone(WHITE, (1.05, .96, .9, .96, 1.0, .96, .9, .96)[j])
                m.face([A[j], A[k], B[k], B[j]], [tone(shade, .8 if i == 0 else .97)] * 2 + [shade] * 2, smooth=False)
        m.face(rows[-1], WHITE)
        m.box((TOWER, TOP + .55, s * 3.0), (1.5, .5, .8), 'b9bfc0')
        for y, z in curve[3:9]:
            m.box((TOWER, y, s * z), (1.8 - .75 * (y + 13.5) / 54, .07, 1.21 - .5 * (y + 13.5) / 54), 'aab2b4')
        # Battered foundation on the gorge side.
        m.box((TOWER, -16.4, s * 3.9), (3.2, 6.2, 3.0), '98948a')
        m.box((TOWER, -13.35, s * 3.9), (2.4, .5, 2.2), 'aaa69b')
    m.box((TOWER, -1.35, 0), (1.15, .85, 6.4), WHITE)
    m.box((TOWER, 23.4, 0), (.8, .8, 2.4), WHITE)
    m.box((TOWER, 27.6, 0), (.7, .5, 2.4), WHITE)
    for s in (-1, 1):
        m.box((TOWER, -.75, s * 3.05), (.5, .3, .3), 'ffe9c2', glow=True)
        m.box((TOWER, 22.85, s * .62), (.4, .22, .3), 'ffe9c2', glow=True)


def walkway():
    n = 60
    step = 2 * HALF / n
    for i in range(n):
        a, b = -HALF + i * step, -HALF + (i + 1) * step
        ya, yb = deck(a), deck(b)
        mid = (a + b) / 2
        glass = -45 < mid < 55
        strips = [(-1.5, -.5, '6e7678'), (-.5, .5, '7fa2a6' if glass else '777f80'), (.5, 1.5, '6e7678')]
        for z0, z1, c in strips:
            c = tone(c, .92 + .16 * noise(i * .9, z0))
            m.face([(a, ya, z1), (b, yb, z1), (b, yb, z0), (a, ya, z0)], c)
            m.face([(a, ya - .06, z0), (b, yb - .06, z0), (b, yb - .06, z1), (a, ya - .06, z1)], tone(c, .5))
        for z in (-.5, .5):
            m.face([(a, ya + .012, z + .035), (b, yb + .012, z + .035), (b, yb + .012, z - .035), (a, ya + .012, z - .035)], '4d5557')
        m.box((a, ya - .24, 0), (.18, .34, 3.7), tone(STEEL, .85))
        for s in (-1, 1):
            m.beam((a, ya - .3, s * 1.72), (b, yb - .3, s * 1.72), .16, .5, WHITE)
            m.beam((a, ya - .05, s * 1.6), (a, ya + 1.32, s * 1.66), .07, .07, WHITE)
            m.beam((a, ya + 1.32, s * 1.66), (b, yb + 1.32, s * 1.66), .11, .07, 'a98763')
            if i % 2 == 0 and i < n - 1:
                e = a + 2 * step
                for h in (.2, .5, .8, 1.08):
                    m.beam((a, ya + h, s * 1.61), (e, deck(e) + h, s * 1.61), .022, .022, 'aab0b1')
            # Pinpoint lamps under the handrail read as a line of stars.
            m.box((mid, (ya + yb) / 2 + 1.24, s * 1.62), (.34, .05, .05), 'fff0cc', glow=True)
        # Plan bracing below the floor.
        q = 1 if i % 2 else -1
        m.beam((a, ya - .42, -1.6 * q), (b, yb - .42, 1.6 * q), .07, .07, STEEL)


def suspension():
    n = 34
    for s in (-1, 1):
        def z(x):
            t = abs(x - TOWER) / ((HALF + 3 - TOWER) if x > TOWER else (HALF + 5 + TOWER))
            return s * (3.0 - 1.2 * min(1, t * 2.2))
        east = [TOWER + (HALF + 3 - TOWER) * i / n for i in range(n + 1)]
        m.cable([(x, max(cable(x), .5 if x > 80 else -9) + (.5 if x == TOWER else 0), z(x)) for x in east], .085, 'c9cecd', 6)
        west = [TOWER - (HALF + 5 + TOWER) * i / 9 for i in range(10)]
        m.cable([(x, cable(x) + (.5 if x == TOWER else 0), z(x)) for x in west], .085, 'c9cecd', 6)
        k = -HALF + 3
        while k < HALF - 5:
            y = cable(k)
            if abs(k - TOWER) > 1.4 and y > deck(k) + .35:
                m.cable([(k, deck(k) - .3, s * 1.8), (k, y, z(k))], .022, 'b4babb', 4)
                m.box((k, y, z(k)), (.24, .24, .24), 'a4abac')
                m.box((k, deck(k) - .12, s * 1.84), (.16, .36, .1), 'a4abac')
            k += 3
        # Side stays that steady the deck against wind in the gorge.
        side = []
        for i in range(17):
            t = i / 16
            x = -48 + 122 * t
            side.append((x, deck(x) - .6 - 5.2 * (2 * t - 1) ** 2, s * (2.0 + 13 * (2 * t - 1) ** 2)))
        m.cable(side, .045, '9aa1a3', 4)
        for i in range(2, 15):
            x, y, zz = side[i]
            m.cable([(x, deck(x) - .45, s * 1.7), (x, y, zz)], .016, '9aa1a3', 3)


def abutments():
    # West rim: concrete anchor block, paved landing and guard rails.
    m.box((-95.5, -4.05, 0), (11, 8, 7.6), '9c978b')
    for i in range(6):
        for j in range(4):
            m.box((-99.9 + 1.78 * i, -.02, -2.85 + 1.9 * j), (1.74, .1, 1.86), 'a49b89', vary=.12, bottom=False)
    for s in (-1, 1):
        m.box((-95, .55, s * 2.35), (2.4, 1.5, 1.3), 'aaa598')
        m.box((-95, 1.36, s * 2.35), (2.6, .16, 1.5), 'b8b3a6')
        for i in range(5):
            m.beam((-100.6 + 2.1 * i, 0, s * 3.6), (-100.6 + 2.1 * i, 1.2, s * 3.6), .09, .09, WHITE)
        for h in (.4, .8, 1.2):
            m.beam((-100.6, h, s * 3.6), (-92.2, h, s * 3.6), .06, .06, 'a98763' if h > 1 else WHITE)
        m.box((-91.2, .9, s * 2.05), (.5, 1.9, .5), 'aaa598')
        m.box((-91.2, 1.95, s * 2.05), (.34, .22, .34), 'ffe9c2', glow=True)
    m.beam((-99.5, 0, 4.6), (-99.5, 2.1, 4.6), .1, .1, '4b5051')
    m.beam((-97.7, 0, 4.6), (-97.7, 2.1, 4.6), .1, .1, '4b5051')
    m.box((-98.6, 1.5, 4.66), (2.1, 1.1, .08), '3e5a5e')
    m.box((-98.6, 1.5, 4.72), (1.9, .9, .03), 'cfd3c8')
    # Hillside: anchor block and a stair rising on posts toward the observatory.
    m.box((95, -3.9, 0), (10, 7.7, 7.4), '9c978b')
    for s in (-1, 1):
        m.box((93.2, 1.0, s * 2.1), (2.6, 2.1, 1.3), 'aaa598')
        m.box((91.2, .9, s * 2.05), (.5, 1.9, .5), 'aaa598')
        m.box((91.2, 1.95, s * 2.05), (.34, .22, .34), 'ffe9c2', glow=True)
    count = 84
    rise = lambda i: .1 + .21 * i
    for i in range(count):
        m.box((90.6 + .42 * i, rise(i), 0), (.44, .09, 2.5), '9a8161', vary=.1)
    end = (90.6 + .42 * count, rise(count))
    for s in (-1, 1):
        m.beam((90.2, -.15, s * 1.3), (end[0], end[1] - .2, s * 1.3), .12, .3, '5f6668')
        m.beam((90.2, 1.15, s * 1.3), (end[0], end[1] + 1.1, s * 1.3), .08, .08, 'a98763')
        m.beam((90.2, .65, s * 1.3), (end[0], end[1] + .6, s * 1.3), .04, .04, STEEL)
        for i in range(0, count + 1, 7):
            x, y = 90.5 + .42 * i, rise(i)
            m.beam((x, y - 3.2, s * 1.3), (x, y + 1.05, s * 1.3), .09, .09, '5f6668')
    m.box((end[0] + 1.6, end[1], 0), (3.4, .14, 3.4), '9a8161')
    m.box((end[0] + 1.6, end[1] - 1.9, 0), (3.0, 3.6, 3.0), '8d877a')


pylon()
walkway()
suspension()
abutments()
if __name__ == '__main__':
    m.save()
