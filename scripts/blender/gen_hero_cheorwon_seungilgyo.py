"""Seungilgyo, Cheorwon: a concrete arch bridge built in two different halves.

python3 scripts/blender/gen_hero_cheorwon_seungilgyo.py
+X follows the deck across the river. The west half has round headed spandrel
openings, the east half has square ones.
"""
from math import cos, pi, sin, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, arch, mix, noise, rect, tone  # noqa: E402

m = Sculpt('cheorwon-seungilgyo', 48)
DECK, W = 17.5, 4.0
OLD, NEW = '8c8678', 'a09a8d'


def paint(seed, base):
    def at(u, v):
        n = noise(u * .35 + seed, v * .5, seed)
        streak = noise(u * 1.3 + seed * 3, v * .12, 5)
        c = mix(tone(base, .82), tone(base, 1.12), n)
        c = mix(c, '3f3d37', max(0, streak - .5) * 1.8)
        c = mix(c, '5e6349', max(0, .5 - (v - 1) / 9) * noise(u * .8, v * .7, 8))
        return c
    return at


def soffit(x0, x1, spring, crown, power):
    """Intrados height. power 2 is a circle-like curve, lower is flatter at the crown."""
    c, r = (x0 + x1) / 2, (x1 - x0) / 2
    return lambda x: spring + (crown - spring) * max(0, 1 - (abs(x - c) / r) ** power) ** (.5 if power == 2 else 1)


def span(x0, x1, spring, crown, power, thick, openings, base, seed, n=26):
    low = soffit(x0, x1, spring, crown, power)
    xs = [x0 + (x1 - x0) * (.5 - .5 * cos(pi * i / n)) for i in range(n + 1)]
    top = lambda x: min(DECK - .75, low(x) + thick)
    color = paint(seed, base)
    # Barrel: visible intrados and the back of the ring between spandrels.
    for a, b in zip(xs, xs[1:]):
        ca, cb = tone(color(a, low(a)), .62), tone(color(b, low(b)), .62)
        for z0, z1 in ((-3.65, 0), (0, 3.65)):
            m.face([(a, low(a), z0), (b, low(b), z0), (b, low(b), z1), (a, low(a), z1)], [ca, cb, cb, ca], smooth=True)
        m.face([(a, top(a), 3), (b, top(b), 3), (b, top(b), -3), (a, top(a), -3)], tone(ca, 1.2))
        # A slightly proud voussoir ring on both faces.
        for s in (-1, 1):
            q = [(a, low(a), s * 3.78), (b, low(b), s * 3.78), (b, top(b), s * 3.78), (a, top(a), s * 3.78)]
            c = tone(color(a, low(a)), 1.12)
            m.face(q if s > 0 else q[::-1], [tone(c, .8), tone(c, .8), c, c])
            q = [(a, top(a), s * 3.78), (b, top(b), s * 3.78), (b, top(b), s * 3.6), (a, top(a), s * 3.6)]
            m.face(q if s > 0 else q[::-1], c)
            q = [(a, low(a), s * 3.6), (b, low(b), s * 3.6), (b, low(b), s * 3.78), (a, low(a), s * 3.78)]
            m.face(q if s > 0 else q[::-1], tone(c, .55))
    for s in (-1, 1):
        flip = (lambda x: x - x0) if s > 0 else (lambda x: x1 - x)
        outline = [(flip(x), low(x) + .3) for x in xs] + [(flip(x1), DECK - .55), (flip(x0), DECK - .55)]
        holes = [[(flip(x), y) for x, y in h] for h in openings(top)]
        a, b = ((x0, 3.6), (x1, 3.6)) if s > 0 else ((x1, -3.6), (x0, -3.6))
        m.wall(a, b, outline, holes, .75, lambda u, v: color(x0 + u if s > 0 else x1 - u, v), 1.9)


def round_bays(x0, x1):
    def make(top):
        out, w = [], 1.75
        for i in range(17):
            x = x0 + 2.35 + 2.52 * i
            foot = max(top(x - w / 2), top(x + w / 2)) + .28
            if x + 1.2 < x1 and DECK - 1.15 - foot > 1.15:
                out.append(arch(x, foot, DECK - 1.15, w, 7))
        return out
    return make


def square_bays(x0, x1):
    def make(top):
        out, w = [], 2.35
        for i in range(13):
            x = x0 + 2.6 + 3.3 * i
            foot = max(top(x - w / 2), top(x + w / 2)) + .3
            if x + 1.3 < x1 and DECK - 1.2 - foot > .9:
                out.append(rect(x - w / 2, x + w / 2, foot, DECK - 1.2))
        return out
    return make


def bridge():
    span(-45.5, -1.7, 3.6, 15.1, 2, .95, round_bays(-45.5, -1.7), OLD, 3)
    span(1.7, 45.5, 3.2, 15.5, 2.35, .8, square_bays(1.7, 45.5), NEW, 11)
    none = lambda top: []
    span(-60, -47.6, 8.2, 14.6, 2, .7, none, OLD, 5, 12)
    span(47.6, 60, 8.6, 14.8, 2.35, .7, none, NEW, 13, 12)
    # Piers. The middle one shows the joint between the two campaigns.
    for x, w, base, lo in ((-46.55, 2.3, OLD, -1), (46.55, 2.3, NEW, -1), (-.85, 1.7, OLD, -7), (.85, 1.7, NEW, -7)):
        for s in (-1, 1):
            m.box((x, (DECK - .7 + lo) / 2, s * 2.0), (w, DECK - .7 - lo, 4.0 - .1), base, vary=.03)
        m.box((x, DECK - 1.0, 0), (w + .2, .4, 8.1), tone(base, 1.08))
    rows = [(-7, 1.0), (4.6, .92), (5.4, .5)]
    for s in (-1, 1):
        # Pointed cutwaters around the river pier.
        for (y0, k), (y1, j) in zip(rows, rows[1:]):
            for q in (-1, 1):
                a = [(q * 2.6 * k, y0, s * 3.8), (0, y0, s * (3.8 + 3.4 * k)), (0, y1, s * (3.8 + 3.4 * j)), (q * 2.6 * j, y1, s * 3.8)]
                m.face(a if q * s < 0 else a[::-1], [tone('6d695e', .7), tone('6d695e', .7), '8f8a7d', '8f8a7d'])
        t = [(-1.3, 5.4, s * 3.8), (0, 5.4, s * 5.5), (1.3, 5.4, s * 3.8)]
        m.face(t if s > 0 else t[::-1], '979285')
    for q in (-1, 1):
        m.box((q * 2.1, -1.2, 0), (1.0, 11.6, 7.6), '7d786c')
    # Slab with brackets, kerbs, and a worn roadway now used by walkers.
    n = 40
    for i in range(n):
        a, b = -60 + 120 * i / n, -60 + 120 * (i + 1) / n
        base = OLD if a < 0 else NEW
        for z0, z1 in ((-3.4, -1.1), (-1.1, 1.1), (1.1, 3.4)):
            m.face([(a, DECK, z1), (b, DECK, z1), (b, DECK, z0), (a, DECK, z0)],
                   [mix('6d6b64', '8f8b80', noise(x * .3, z * .8, 4)) for x, z in ((a, z1), (b, z1), (b, z0), (a, z0))])
        for s in (-1, 1):
            m.box(((a + b) / 2, DECK - .3, s * 3.72), (b - a, .5, .7), base, vary=.1)
            m.box(((a + b) / 2, DECK + .1, s * 3.6), (b - a, .3, .42), tone(base, 1.1), bottom=False)
            m.box((a + .4, DECK - .78, s * 3.72), (.34, .5, .56), tone(base, .9))
        m.face([(a, DECK - .55, -3.4), (b, DECK - .55, -3.4), (b, DECK - .55, 3.4), (a, DECK - .55, 3.4)], '4e4b44')
    m.face([(-.12, DECK + .015, 3.3), (.12, DECK + .015, 3.3), (.12, DECK + .015, -3.3), (-.12, DECK + .015, -3.3)], 'c9c4b4')
    parapet(-60, 60)


def parapet(x0, x1):
    bay = 3.0
    count = round((x1 - x0) / bay)
    for s in (-1, 1):
        for i in range(count + 1):
            x = x0 + bay * i
            base = OLD if x < 0 else NEW
            m.box((x, DECK + .72, s * 3.72), (.34, 1.0, .36), tone(base, 1.08), bottom=False)
            m.box((x, DECK + 1.25, s * 3.72), (.42, .1, .44), tone(base, 1.18))
            if i == count:
                break
            base = OLD if x + 1 < 0 else NEW
            m.box((x + bay / 2, DECK + 1.08, s * 3.72), (bay - .3, .2, .26), base)
            bars = 4 if x + 1 < 0 else 2
            for j in range(bars):
                u = x + bay * (j + 1) / (bars + 1)
                if x + 1 < 0:
                    m.box((u, DECK + .62, s * 3.72), (.2, .74, .2), base, bottom=False)
                else:
                    m.box((u, DECK + .62, s * 3.72), (.5, .74, .16), base, bottom=False)


def approaches():
    """Walled causeways join the deck to the lower modelled banks."""
    for x0, x1, y1, base in ((-60, -100, 16.4, OLD), (60, 138, 8.3, NEW)):
        n, sgn = 18, 1 if x1 > x0 else -1
        grade = lambda t: DECK + (y1 - DECK) * (t * t * (3 - 2 * t) if sgn > 0 else t)
        for i in range(n):
            t, u = i / n, (i + 1) / n
            a, b = x0 + (x1 - x0) * t, x0 + (x1 - x0) * u
            ya, yb = grade(t), grade(u)
            q = [(a, ya, 3.5), (b, yb, 3.5), (b, yb, -3.5), (a, ya, -3.5)]
            m.face(q if sgn > 0 else q[::-1], mix('6d6b64', '8f8b80', noise(a * .2, 1)))
            for s in (-1, 1):
                q = [(a, 2, s * 4.35), (b, 2, s * 4.35), (b, yb + .1, s * 3.95), (a, ya + .1, s * 3.95)]
                c = tone('857f71', .85 + .3 * noise(a * .4, s))
                m.face(q if s * sgn > 0 else q[::-1], [tone(c, .7), tone(c, .7), c, c])
                m.beam((a, ya + .22, s * 3.75), (b, yb + .22, s * 3.75), .45, .3, tone(base, 1.05))
                if i % 2 == 0:
                    m.box((a + sgn * .4, ya + .75, s * 3.75), (.18, .9, .18), 'd8d5cb', bottom=False)
                    m.box((a + sgn * .4, ya + 1.0, s * 3.75), (.2, .14, .2), 'a5483a', bottom=False)
                    v = min(1, u + 1 / n)
                    m.beam((a + sgn * .4, ya + .85, s * 3.75), (x0 + (x1 - x0) * v + sgn * .4, grade(v) + .85, s * 3.75), .05, .05, 'd8d5cb')
    for s in (-1, 1):
        for x in (-59, 59):
            m.box((x, DECK + .95, s * 3.72), (.8, 1.5, .8), 'a7a192')
            m.box((x, DECK + 1.76, s * 3.72), (.94, .16, .94), 'b5afa0')
            m.box((x, DECK + 1.94, s * 3.72), (.26, .2, .26), 'ffe2ae', glow=True)
    for x in (-62, 62):
        for z in (-1.8, 0, 1.8):
            m.lathe(x, z, [(.13, DECK - .3), (.13, DECK + .75), (.09, DECK + .82)], '83413a', 8)
    # Basalt shelves where the arches meet the banks.
    for i in range(34):
        s = m.rng.choice([-1, 1])
        x = s * m.rng.uniform(14, 44)
        z = m.rng.choice([-1, 1]) * m.rng.uniform(4.8, 9)
        y = 8 * (abs(x) / 45) ** 1.6 - 1.6
        k = m.rng.uniform(1.2, 3.4)
        m.rock((x, y, z), (k * 1.3, k * .9, k), m.rng.choice(['4f4c46', '5f5b52', '6b675d']), 6, 3)


bridge()
approaches()
if __name__ == '__main__':
    m.save()
