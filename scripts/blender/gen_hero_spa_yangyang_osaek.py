"""Osaek hot spring hotel, Yangyang: a long hall with timber and glass gables facing the
court, half timbered wings with white stair towers, a rubble stone tower and a vaulted glasshouse.

python3 scripts/blender/gen_hero_spa_yangyang_osaek.py
Game frame: metres, +Y up, +Z towards the valley (east), +X north, y = 0 on the
slope behind the hall front. The ground rises behind and drops in front.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import Ruin, noise, tone  # noqa: E402
from gen_hero_sokcho_jungang_market import flat_text  # noqa: E402

m = Ruin('spa-yangyang-osaek', 9, .85)
m.gain = .85
GREEN, WHITE, TIMBER, PALE = '4a6b52', 'e9e7e0', '4d2f24', 'd3cfc8'
RAIL, STONE, PANE = '6b3f2e', '9a948a', ('39464c', '465860', '2f3c42', '54646a')
FLOOR = 3.0


def out(points, color, n, glow=False):
    """Face turned towards the direction n."""
    a, b, c = points[0], points[1], points[2]
    u, v = [b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]
    w = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    if sum(p * q for p, q in zip(w, n)) < 0:
        points = points[::-1]
        if isinstance(color, list):
            color = color[::-1]
    m.face(points, color, glow)


class Side:
    """Drawing plane on a wall: u along it, y up, o outwards."""

    def __init__(self, a, b, n):
        self.a, self.n = a, (n[0], 0, n[1])
        self.L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        self.d = ((b[0] - a[0]) / self.L, (b[1] - a[1]) / self.L)

    def p(self, u, y, o=0):
        return (self.a[0] + self.d[0] * u + self.n[0] * o, y, self.a[1] + self.d[1] * u + self.n[2] * o)

    def rect(self, u0, u1, y0, y1, o, color, glow=False):
        out([self.p(u0, y0, o), self.p(u1, y0, o), self.p(u1, y1, o), self.p(u0, y1, o)], color, self.n, glow)

    def wall(self, y0, y1, color=WHITE, low=.8):
        n = max(1, round(self.L / 9))
        for i in range(n):
            u, v = self.L * i / n, self.L * (i + 1) / n
            c = tone(color, .95 + .08 * noise(u * .3, y1, self.a[0]))
            out([self.p(u, y0), self.p(v, y0), self.p(v, y1), self.p(u, y1)], [tone(c, low)] * 2 + [c] * 2, self.n)

    def stroke(self, u0, y0, u1, y1, o=.05, w=.13, color=TIMBER):
        L = ((u1 - u0) ** 2 + (y1 - y0) ** 2) ** .5
        a, b = -(y1 - y0) / L * w, (u1 - u0) / L * w
        out([self.p(u0 - a, y0 - b, o), self.p(u1 - a, y1 - b, o), self.p(u1 + a, y1 + b, o), self.p(u0 + a, y0 + b, o)], color, self.n)


def glass(lit):
    if m.rng.random() < lit:
        c = m.rng.choice(['9a8258', '8d8068', 'a48a5c'])
        return [tone(c, .8)] * 2 + [c] * 2, True
    g = m.pick(PANE, .1)
    return [tone(g, 1.3)] * 2 + [tone(g, .65)] * 2, False


def balconies(s, y0, floors, step=4.1):
    """Dark timber bays with a balcony on every floor between white piers."""
    n = max(1, round(s.L / step))
    w = s.L / n
    top = y0 + floors * FLOOR
    s.rect(0, s.L, y0, top, .02, TIMBER)
    for i in range(n + 1):
        u = min(max(w * i, .22), s.L - .22)
        s.rect(u - .22, u + .22, y0, top, 1.12, WHITE)
        for d in (-.22, .22):
            out([s.p(u + d, y0, 0), s.p(u + d, y0, 1.12), s.p(u + d, top, 1.12), s.p(u + d, top, 0)], tone(WHITE, .8), (s.d[0] * d, 0, s.d[1] * d))
    for f in range(floors):
        y = y0 + f * FLOOR
        for i in range(n):
            a, b = w * i + .22, w * (i + 1) - .22
            c, lit = glass(.22)
            s.rect(a + .35, b - .35, y + .1, y + 2.35, .06, c, lit)
            s.rect((a + b) / 2 - .04, (a + b) / 2 + .04, y + .1, y + 2.35, .08, WHITE)
            c = m.pick([RAIL, '74462f'], .06)
            s.rect(a, b, y - .1, y + .95, 1.0, [tone(c, .8)] * 2 + [c] * 2)
            out([s.p(a, y + .95, 1.0), s.p(b, y + .95, 1.0), s.p(b, y + .95, .85), s.p(a, y + .95, .85)], tone(c, 1.2), (0, 1, 0))


def windows(s, y0, floors, step=4.4, timber=True):
    n = max(1, round(s.L / step))
    w = s.L / n
    for f in range(floors):
        y = y0 + f * FLOOR
        for i in range(n):
            c, lit = glass(.18)
            s.rect(w * (i + .5) - .85, w * (i + .5) + .85, y + .9, y + 2.3, .04, c, lit)
        if timber:
            s.rect(0, s.L, y + 2.72, y + 2.92, .05, TIMBER)
    if timber:
        for i in range(n + 1):
            u = min(max(w * i, .1), s.L - .1)
            s.rect(u - .1, u + .1, y0, y0 + floors * FLOOR, .05, TIMBER)


def gable_end(s, y0, y1, rise, floors):
    """White end wall under a gable, braced with dark timbers."""
    s.wall(y0, y1)
    h = s.L / 2
    out([s.p(0, y1), s.p(s.L, y1), s.p(h, y1 + rise)], WHITE, s.n)
    for f in range(floors + 1):
        s.stroke(0, y1 - f * FLOOR, s.L, y1 - f * FLOOR)
    for u in (.12, h * .5, h, h * 1.5, s.L - .12):
        s.stroke(u, y1 - floors * FLOOR, u, y1 + rise * (1 - abs(u - h) / h) * .97)
    for f in range(floors):
        for i in range(4):
            if (i + f) % 2:
                continue
            a, b = h * .5 * i, h * .5 * (i + 1)
            if i > 1:
                a, b = b, a
            s.stroke(a, y1 - (f + 1) * FLOOR, b, y1 - f * FLOOR, w=.1)


def wing(axis, lo, hi, mid, half, y0, floors, low, rise):
    """Wing with its long sides along x or z; returns the four wall planes."""
    y1 = y0 + floors * FLOOR
    q = (lambda u, v: (u, v)) if axis == 'x' else (lambda u, v: (v, u))
    n = (lambda u, v: (u, v)) if axis == 'x' else (lambda u, v: (v, u))
    sides = {}
    for key, a, b, d in (('+', (lo, mid + half), (hi, mid + half), (0, 1)), ('-', (lo, mid - half), (hi, mid - half), (0, -1)),
                         ('hi', (hi, mid - half), (hi, mid + half), (1, 0)), ('lo', (lo, mid - half), (lo, mid + half), (-1, 0))):
        sides[key] = Side(q(*a), q(*b), n(*d))
        sides[key].rect(0, sides[key].L, low, y0, .12, [tone(STONE, .6)] * 2 + [STONE] * 2)
    return sides, y1


def stair_tower(x0, x1, z0, z1, low, y, slit=None):
    """White windowless tower with a small green hipped cap."""
    for a, b, n in (((x0, z1), (x1, z1), (0, 1)), ((x0, z0), (x1, z0), (0, -1)), ((x1, z0), (x1, z1), (1, 0)), ((x0, z0), (x0, z1), (-1, 0))):
        s = Side(a, b, n)
        s.wall(low, y, 'f0efea', .84)
        if slit == n:
            s.rect(s.L / 2 - .45, s.L / 2 + .45, y - 14, y - 3.5, .04, PANE[0])
        s.rect(-.05, s.L + .05, y - .9, y, .06, tone(GREEN, .8))
    cap(x0, x1, z0, z1, y, 2.2)


def cap(x0, x1, z0, z1, y, rise, over=.45):
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    ps = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    for i, (a, b) in enumerate(zip(ps, ps[1:] + ps[:1])):
        n = ((a[0] + b[0]) / 2 - cx, 1, (a[1] + b[1]) / 2 - cz)
        out([(a[0], y, a[1]), (b[0], y, b[1]), (cx, y + rise, cz)], tone(GREEN, 1 + .08 * (i % 2)), n)
        out([(a[0], y - .3, a[1]), (b[0], y - .3, b[1]), (b[0], y, b[1]), (a[0], y, a[1])], tone(GREEN, .7), (n[0], 0, n[2]))


def roof(axis, lo, hi, mid, half, y, rise, hip0=True, hip1=True, over=1.0):
    """Hipped roof of green metal sheet along x or z, laid in standing seam strips."""
    P = (lambda u, v, h: (u, h, v)) if axis == 'x' else (lambda u, v, h: (v, h, u))
    a, b, w = lo - (over if hip0 else 0), hi + (over if hip1 else 0), half + over
    top = y + rise
    r0, r1 = a + (w if hip0 else 0), b - (w if hip1 else 0)
    n = round((b - a) / 1.15)

    def height(u):
        t = 1
        if hip0:
            t = min(t, (u - a) / w)
        if hip1:
            t = min(t, (b - u) / w)
        return max(0, t)
    for s in (-1, 1):
        cuts = sorted({a + (b - a) * i / n for i in range(n + 1)} | {r0, r1})
        for i, (u, v) in enumerate(zip(cuts, cuts[1:])):
            if v - u < .02:
                continue
            tu, tv = height(u), height(v)
            c = tone(GREEN, (.9 if i % 2 else 1.08) * (.94 + .16 * noise(u * .2, s * 3)))
            q = [P(u, mid + s * w, y), P(v, mid + s * w, y), P(v, mid + s * w * (1 - tv), y + rise * tv), P(u, mid + s * w * (1 - tu), y + rise * tu)]
            m.face(q, [tone(c, .88), tone(c, .88), tone(c, 1.1), tone(c, 1.1)])
        # Fascia, gutter line and dark soffit.
        for h0, h1, c in ((-.42, 0, 'd8d2c0'), (-.12, .03, '2f4d3b')):
            o = w + (.03 if h1 > 0 else 0)
            m.face([P(a, mid + s * o, y + h0), P(b, mid + s * o, y + h0), P(b, mid + s * o, y + h1), P(a, mid + s * o, y + h1)], c)
        m.face([P(a, mid + s * w, y - .42), P(b, mid + s * w, y - .42), P(b, mid + s * half, y - .42), P(a, mid + s * half, y - .42)], '7d7767')
    for e, hip, d in ((a, hip0, 1), (b, hip1, -1)):
        if not hip:
            continue
        k = round(2 * w / 1.15)
        for i in range(k):
            v0, v1 = -w + 2 * w * i / k, -w + 2 * w * (i + 1) / k
            f = lambda v: P(e + d * w * (1 - abs(v) / w), mid + v, y + rise * (1 - abs(v) / w))
            c = tone(GREEN, .9 if i % 2 else 1.05)
            m.face([P(e, mid + v0, y), P(e, mid + v1, y), f(v1), f(v0)], [tone(c, .88)] * 2 + [tone(c, 1.08)] * 2)
        m.face([P(e, mid - w, y - .42), P(e, mid + w, y - .42), P(e, mid + w, y), P(e, mid - w, y)], 'd8d2c0')
        m.face([P(e, mid - w, y - .42), P(e, mid + w, y - .42), P(e + d * over, mid + w, y - .42), P(e + d * over, mid - w, y - .42)], '7d7767')
        for s in (-1, 1):
            m.tube([P(e, mid + s * w, y + .05), P(e + d * w, mid, top + .06)], [.13, .13], '35563f', 4)
    m.beam(P(r0, mid, top + .06), P(r1, mid, top + .06), .34, .22, '35563f')


def glazed_gable(x, w, z, eave, apex, foot, back, cols, over=.9):
    """Steep green gable towards the court over a timber and glass front."""
    a, b = x - w / 2, x + w / 2
    s = Side((a, z), (b, z), (0, 1))
    line = lambda u: eave + (apex - eave) * (1 - abs(u - w / 2) / (w / 2))
    for i in range(cols):
        u, v = w * i / cols, w * (i + 1) / cols
        lo = foot + .5
        while lo < max(line(u), line(v)) - .05:
            hi = lo + 2.9
            shape = [(u, lo), (v, lo), (v, hi), (u, hi)]
            pane = []
            for p, q in zip(shape, shape[1:] + shape[:1]):
                e, g = line(p[0]) - p[1], line(q[0]) - q[1]
                if e >= 0:
                    pane.append(p)
                if e * g < 0:
                    pane.append((p[0] + (q[0] - p[0]) * e / (e - g), p[1] + (q[1] - p[1]) * e / (e - g)))
            c, lit = glass(.45 if lo < foot + 4 else .15)
            if len(pane) > 2:
                out([s.p(*p, .02) for p in pane], c[1] if len(pane) != 4 else c, s.n, lit)
            if min(line(u), line(v)) > lo + .1:
                s.rect(u, v, lo - .09, lo + .09, .07, TIMBER)
            lo = hi
    s.rect(0, w, foot - 3, foot + .5, .05, STONE)
    for i in range(cols + 1):
        u = w * i / cols
        s.rect(max(0, u - .1), min(w, u + .1), foot, line(u), .09, TIMBER)
    for d in (-1, 1):
        o = w / 2 + over
        ey = eave - (apex - eave) * over / (w / 2)
        n = 6
        for i in range(n):
            z0, z1 = back + (z + 1.3 - back) * i / n, back + (z + 1.3 - back) * (i + 1) / n
            c = tone(GREEN, .93 if i % 2 else 1.07)
            out([(x + d * o, ey, z0), (x + d * o, ey, z1), (x, apex + .25, z1), (x, apex + .25, z0)], [tone(c, .88)] * 2 + [tone(c, 1.1)] * 2, (d, 1, 0))
        out([(x + d * o, ey - .55, z + 1.32), (x, apex - .35, z + 1.32), (x, apex + .27, z + 1.32), (x + d * o, ey, z + 1.32)], TIMBER, (0, 0, 1))
        out([(x + d * o, ey - .05, back), (x + d * o, ey - .05, z + 1.3), (x, apex + .18, z + 1.3), (x, apex + .18, back)], '6a5444', (-d, -1, 0))
        t = Side((x + d * w / 2, back), (x + d * w / 2, z), (d, 0))
        t.rect(0, t.L, foot - 2, eave, 0, TIMBER)


def hall():
    """Main hall: long roof with a clerestory, three small gables, porch and one great gable."""
    f, wall, top = -3.0, 2.0, 10.4
    s = Side((-29, wall), (29, wall), (0, 1))
    s.wall(-4.5, top, TIMBER)
    for i in range(16):
        c, lit = glass(.3)
        s.rect(.5 + i * 3.6, 3.7 + i * 3.6, 7.6, 9.7, .05, c, lit)
    for x, n in ((-29, -1), (29, 1)):
        e = Side((x, -21), (x, wall), (n, 0))
        e.wall(-3, top, WHITE)
        out([e.p(0, top), e.p(e.L, top), e.p(e.L / 2, top + 5.8)], TIMBER, e.n)
    b = Side((-29, -21), (29, -21), (0, -1))
    b.wall(-2, top, WHITE)
    windows(b, 4.4, 2, 4.8, False)
    roof('x', -30, 30, -9.5, 11.5, top, 5.8, False, False, 1.3)
    # Lower roof between the gables and the clerestory.
    for i in range(18):
        x0, x1 = -13 + i * 41 / 18, -13 + (i + 1) * 41 / 18
        c = tone(GREEN, .93 if i % 2 else 1.07)
        out([(x0, 3.4, 10.4), (x1, 3.4, 10.4), (x1, 7.3, wall), (x0, 7.3, wall)], [tone(c, .88)] * 2 + [c] * 2, (0, 1, 1))
    m.block(-13, 28, 3.0, 3.42, 10.1, 10.42, 'b9b5a8', 's')
    for i, x in enumerate((21.6, 13.6, 5.6)):
        glazed_gable(x, 7.2, 11.6 + .5 * i, 3.6, 8.0, f, wall, 4)
    glazed_gable(-19.6, 14.6, 16.5, 2.0, 11.2, f, -2, 6, 1.2)
    # Entrance under the lower roof.
    s = Side((-11.5, 9.6), (1.8, 9.6), (0, 1))
    s.rect(0, s.L, f - 2, f + .1, .1, STONE)
    for i in range(6):
        u = s.L * i / 6
        s.rect(u + .08, u + s.L / 6 - .08, f + .1, f + 5.9, .02, ['a98d5c'] * 2 + ['8a7450'] * 2, True)
        s.rect(u - .1, u + .1, f, f + 6.2, .06, TIMBER)
    s.rect(0, s.L, f + 2.9, f + 3.15, .08, TIMBER)
    # Slatted white canopy over the kerb.
    m.block(-10.5, .8, f - 3, f + .04, 9.6, 18.4, 'a8a296', 'sewt')
    for x in (-10, .3):
        for z in (12.2, 17.6):
            m.block(x - .16, x + .16, f, f + 3.5, z - .16, z + .16, WHITE, 'snew')
        m.block(x - .12, x + .12, f + 3.4, f + 3.75, 9.8, 18.6, WHITE, 'snewt')
    for i in range(15):
        z = 10.2 + i * .58
        m.block(-10.4, .7, f + 3.75, f + 3.95, z, z + .2, 'f0eee8', 'snt')
    # Stone clad box on the roof with the sign.
    m.block(-19, 0, 11.5, 18.4, -17, -5, 'a59e93', 'snewt', .85)
    grid('a59e93', Side((-19, -5), (0, -5), (0, 1)), 11.8, 18.2, 9, 4)
    grid('a59e93', Side((0, -17), (0, -5), (1, 0)), 11.8, 18.2, 6, 4)

    class Paint:
        @staticmethod
        def quad(color, pts, glow=False, vary=0):
            out(list(pts), color, (0, 0, 1), glow)
    flat_text(Paint, '오색온천', -9.5, 14.4, -4.8, 2.9, '2f9d7c', .15, glow=True)


def grid(color, s, y0, y1, n, rows):
    """Uneven stone facing, one shade a stone."""
    for i in range(n):
        for j in range(rows):
            u, v = s.L * i / n, s.L * (i + 1) / n
            d = .1 if (i + j) % 2 else -.1
            y, h = y0 + (y1 - y0) * j / rows, (y1 - y0) / rows
            s.rect(max(0, u + d) + .03, min(s.L, v + d) - .03, y + .03, y + h - .03, .04, m.pick([color, tone(color, 1.12), tone(color, .86), 'a08f7c'], .06))


def north_house():
    """Pale stone block and the rubble tower between the hall and the north wing."""
    s = Side((26.2, 12.6), (37.5, 12.6), (0, 1))
    for q in (s, Side((26.2, -4), (26.2, 12.6), (-1, 0)), Side((37.5, -4), (37.5, 12.6), (1, 0))):
        q.wall(-6.5, 6.6, PALE)
        for y in range(-5, 7, 2):
            q.rect(0, q.L, y, y + .05, .02, tone(PALE, .8))
    m.face([(26.2, 6.6, 12.6), (37.5, 6.6, 12.6), (37.5, 6.6, -4), (26.2, 6.6, -4)], '8f8b82')
    for h in (.45, .9):
        m.tube([(26.4, 6.6 + h, 1), (26.4, 6.6 + h, 12.4), (37.3, 6.6 + h, 12.4), (37.3, 6.6 + h, -3)], [.05] * 4, '4a3a30', 4)
    for u in (6.2, 8.8):
        for y in (-.6, 2.4):
            s.rect(u, u + 1.1, y, y + 1.4, .04, PANE[0])
    s.rect(3.0, 10.4, -3.2, -1.3, .5, TIMBER)
    s.rect(4, 9.6, -5, -3.2, .05, PANE[2])
    x0, x1, z0, z1, y = 30, 36, -11, -5, 19.5
    for a, b, n in (((x0, z1), (x1, z1), (0, 1)), ((x0, z0), (x1, z0), (0, -1)), ((x1, z0), (x1, z1), (1, 0)), ((x0, z0), (x0, z1), (-1, 0))):
        q = Side(a, b, n)
        q.wall(-2, y, '857d72')
        grid('958c80', q, 5, y - 3.4, 5, 9)
        q.rect(-.2, q.L + .2, y - 3.4, y - 3.0, .2, PALE)
        q.rect(0, q.L, y - 3.0, y, .06, PALE)
        for u in (.9, 3.4):
            q.rect(u, u + 1.6, y - 2.6, y - .5, .1, PANE[1])
    cap(x0, x1, z0, z1, y, 2.6, .7)


def wings():
    # North wing, balconies towards the court.
    s, y = wing('z', -22, 54, 52, 7.6, -5, 5, -13, 4)
    s['-'].wall(-5, y)
    balconies(Side((44.4, 4), (44.4, 54), (-1, 0)), -5, 5)
    # One more storey where the court drops away.
    balconies(Side((44.4, 29), (44.4, 54), (-1, 0)), -8, 1)
    s['+'].wall(-5, y)
    windows(s['+'], -2, 4)
    s['hi'].rect(0, s['hi'].L, -13, -8, .16, [tone(STONE, .6)] * 2 + [STONE] * 2)
    gable_end(Side((44.4, 54.18), (59.6, 54.18), (0, 1)), -8, y, 4.2, 6)
    s['lo'].wall(-5, y)
    roof('z', -22, 54.8, 52, 7.6, y, 4.8, True, False, 1.3)
    stair_tower(56.5, 62, 31, 37.5, -10, 15.4)
    stair_tower(56.5, 62, -12, -6, 0, 15.4)
    # Wing south of the hall, facing the court.
    s, y = wing('x', -60, -29, -4.6, 6.6, 0, 4, -4, 4)
    s['+'].wall(0, y)
    balconies(s['+'], 0, 4)
    s['-'].wall(0, y)
    windows(s['-'], 3, 3)
    roof('x', -66, -28, -4.6, 6.6, y, 4.4, True, False, 1.2)
    stair_tower(-34.5, -29.5, -12, -6, 0, 17.5)
    # Link along the south side and its tower.
    s, y = wing('z', -8, 30, -67, 7, -3.4, 5, -9, 4)
    for k in '+-':
        s[k].wall(-3.4, y)
        windows(s[k], -.4, 4)
    roof('z', -8, 31, -67, 7, y, 4.4, True, False, 1.2)
    stair_tower(-62.5, -56.8, 9, 15.5, -7, 18.5)
    # End block: balconies to the valley, braced gable to the court.
    s, y = wing('x', -73.5, -56.5, 36.6, 6.4, -6.4, 5, -13, 4)
    s['+'].wall(-6.4, y)
    balconies(s['+'], -6.4, 5)
    s['-'].wall(-6.4, y)
    gable_end(s['hi'], -6.4, y, 4, 5)
    s['lo'].wall(-6.4, y)
    roof('x', -73.5, -55.7, 36.6, 6.4, y, 4.6, False, False, 1.2)
    stair_tower(-80.5, -73.6, 35, 43.5, -14, 17, (0, 1))


def glasshouse():
    """Vaulted pool hall in the court, white lattice over glass, on a rubble base."""
    x0, x1, zc, r, h, y = -19, 18, 42.5, 7.6, 7.2, -8.6
    n, k = 15, 8
    arc = [(zc + r * cos(pi * .82 * j / k), y + h * sin(pi * .82 * j / k)) for j in range(k + 1)]
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        for (z, q), (w, p) in zip(arc, arc[1:]):
            c = m.pick(['b9c6c6', 'c8d1cf', 'a9b9bb'], .06)
            out([(a, q, z), (b, q, z), (b, p, w), (a, p, w)], c, (0, (q + p) / 2 - y, (z + w) / 2 - zc))
    for i in range(n + 1):
        a = x0 + (x1 - x0) * i / n
        for (z, q), (w, p) in zip(arc, arc[1:]):
            dz, dy = z - zc, q - y
            out([(a - .07, q + .05, z + .04), (a + .07, q + .05, z + .04), (a + .07, p + .05, w), (a - .07, p + .05, w)], 'f4f4f0', (0, dy + .1, dz))
    for z, q in arc[1:]:
        out([(x0, q + .06, z + .07), (x1, q + .06, z + .07), (x1, q + .08, z - .07), (x0, q + .08, z - .07)], 'f4f4f0', (0, 1, 0))
    # Long pale roof light behind the vault.
    (z, q) = arc[-1]
    for i in range(12):
        a, b = x0 + (x1 - x0) * i / 12, x0 + (x1 - x0) * (i + 1) / 12
        out([(a, q + .9, z + .2), (b, q + .9, z + .2), (b, q + .1, z - 4.6), (a, q + .1, z - 4.6)], m.pick(['b4bfcc', 'c3ccd6'], .05), (0, 1, 0))
    for x, d in ((x0, -1), (x1, 1)):
        out([(x, y, zc - r)] + [(x, q, z) for z, q in arc[::-1]], '9fb0b2', (d, 0, 0))
        for j in range(1, 5):
            z = zc - r + 2 * r * j / 5
            t = max(0, 1 - ((z - zc) / r) ** 2) ** .5
            out([(x + d * .05, y, z - .08), (x + d * .05, y, z + .08), (x + d * .05, y + h * t, z + .08), (x + d * .05, y + h * t, z - .08)], 'f4f4f0', (d, 0, 0))
        Side((x, z0 := zc - r - 4.2), (x, zc - r + .4), (d, 0)).rect(0, 4.6, y - 3, q, 0, PALE)
    Side((x0, zc - r - 4.2), (x1, zc - r - 4.2), (0, -1)).rect(0, x1 - x0, y - 2, q, 0, PALE)
    for a, b in (((x0 - .4, zc + r + .4), (x1 + .4, zc + r + .4)), ((x1 + .4, zc + r + .4), (x1 + .4, zc - r)), ((x0 - .4, zc - r), (x0 - .4, zc + r + .4))):
        m.rubble(a, b, y - 3.2, y + .1, 1.3, depth=.14)


if __name__ == '__main__':
    for part in (hall, north_house, wings, glasshouse):
        part()
    m.save()
