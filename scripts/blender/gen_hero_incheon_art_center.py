"""Art Center Incheon concert hall: a folded rock of ochre concrete with glass clefts.

Metres, plan points are (east, south). The ground line follows the map outline.
Roof edge, sloped corners, plant wells, foyer skylight, louvres and roof
terrace follow satellite pictures. The north and east fronts are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy  # noqa: F401  loads mathutils
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

ROOF, FOOT = 42.4, -2
ROCK = ['b08f69', 'ae8d67', 'b3936d', 'ab8b66', 'b1916b']
SEAM, REVEAL, ROOFING, EDGE = '8a6e50', '8f7355', 'a3b1b3', 'c3cbca'
STEEL, FRAME, DARK = 'd3d6d4', '4b5557', '2b3336'
GLASS = ['6f8f97', '5c7d87', '7c9ca3', '658790']
# Ground line and roof line. The south west corner is one point on the ground
# and a long cut at the roof.
G = dict(nw=(-24.6, -54.9), w=(-45, -14.5), sw=(-31, 31.5), sm=(1, 31), se=(15, 31), e=(30.3, -5.7), ne=(25.2, -47.4))
R = dict(nw=(-21, -54.3), w=(-41, -13.6), sa=(-34.4, 20.5), sb=(-18.4, 35.4), sm=(-5.5, 35.5), se=(15.7, 32),
         e=(29.2, -9), ne=(25.4, -48.2))
WELL = [(-28, -27.5), (-15, -26.3), (-5.2, -23), (-5.2, -3.8), (-26.8, -3.8), (-28.2, -6)]
STRIP = [(11.2, -34.5), (12.8, -35.6), (17, -34.9), (18, -31.5), (19.7, -10), (11.5, 15.5), (10.4, 17.2), (6, 17), (4.8, 14.5), (7.5, -7.5)]
LIGHT = [(9.8, -25.5), (18.4, -25), (19.7, -10), (14.6, 7), (6, 6), (7.5, -7.5)]
SMALL = [(-39, -11.5), (-33, -11.3), (-33, 1.5), (-35, 1.5), (-37.5, -2.5)]
LOUVRE = [(-29.6, 12.6), (-5.6, 13.6), (-5.8, 19.3), (-29.8, 18.3)]
NOTCH = [(-2, 23.5), (5.7, 23.7), (5.5, 34), (-5.5, 35.5)]


def b3(p, h):
    return Vector((p[0], -p[1], h))


def flat(mat, color, pts, h):
    q = [(x, -z, h) for x, z in pts]
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(q, q[1:]+q[:1]))
    mat.face(color, q if area > 0 else q[::-1])


def line(a, b, w, h, color=EDGE, mat=None):
    beam(mat or stone, color, b3(a, h), b3(b, h), w, .22, ends=False)


def cut(cell, hole):
    """Parts of a convex cell outside a convex counterclockwise hole."""
    out, rest = [], cell
    for i in range(4 if hole else 0):
        (ax, ay), (bx, by) = hole[i], hole[(i+1) % 4]
        side = lambda p: (bx-ax)*(p[1]-ay)-(by-ay)*(p[0]-ax)
        inner, outer = [], []
        for p, q in zip(rest, rest[1:]+rest[:1]):
            d, e = side(p), side(q)
            (inner if d >= 0 else outer).append(p)
            if d*e < 0:
                t = d/(d-e)
                m = (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
                inner.append(m)
                outer.append(m)
        if len(outer) > 2:
            out.append(outer)
        rest = inner
        if len(rest) < 3:
            return out
    return out if hole else [cell]


class Wall:
    """Ruled wall between a ground edge and a roof edge, seen from outside, left to right."""
    def __init__(self, a, b, c, d, lo=FOOT, hi=ROOF):
        self.c = b3(a, lo), b3(b, lo), b3(c, hi), b3(d, hi)
        self.lo, self.hi = lo, hi
        n = (self.c[1]-self.c[0]).cross(self.c[3]-self.c[0])
        self.n = n.normalized()
        self.w = max((self.c[1]-self.c[0]).length, (self.c[2]-self.c[3]).length)

    def at(self, u, h, deep=0):
        a, b, c, d = self.c
        v = (h-self.lo)/(self.hi-self.lo)
        return (a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v+self.n*deep

    def quad(self, mat, color, q, deep=0):
        mat.face(color, [self.at(u, h, deep) for u, h in q])

    def rock(self, u0, u1, rng, hole=None):
        """Concrete in level pours with thin seams, cut around one convex hole."""
        cols, rows = max(1, round((u1-u0)*self.w/8)), 12
        for r in range(rows):
            for k in range(cols):
                a, b = [u0+(u1-u0)*(k+t)/cols for t in (0, 1)]
                lo, hi = [FOOT+(ROOF-FOOT)*(r+t)/rows for t in (0, 1)]
                tone = rng.choice(ROCK)
                gap = .07 if r else 0
                for color, y0, y1 in ((SEAM, lo, lo+gap), (tone, lo+gap, hi)):
                    if y1 > y0:
                        for piece in cut([(a, y0), (b, y0), (b, y1), (a, y1)], hole):
                            self.quad(stone, color, piece)

    def opening(self, u0, u1, q, rng, deep=1.3, bay=2.2, floor=4.4, lit=.16):
        """Concrete strip u0..u1 with one glazed hole q (four corners, from bottom left)."""
        self.rock(u0, u1, rng, q)
        for i in range(4):
            a, b = q[i], q[(i+1) % 4]
            stone.face(REVEAL, [self.at(*b), self.at(*a), self.at(*a, -deep), self.at(*b, -deep)][::-1])
        p = lambda s, t: ((q[0][0]*(1-s)+q[1][0]*s)*(1-t)+(q[3][0]*(1-s)+q[2][0]*s)*t,
                          (q[0][1]*(1-s)+q[1][1]*s)*(1-t)+(q[3][1]*(1-s)+q[2][1]*s)*t)
        wide = max(q[1][0]-q[0][0], q[2][0]-q[3][0])*self.w
        tall = max(q[3][1]-q[0][1], q[2][1]-q[1][1])
        n, m = max(1, round(wide/bay)), max(1, round(tall/floor))
        for r in range(m):
            for k in range(n):
                pane = [p(k/n, r/m), p((k+1)/n, r/m), p((k+1)/n, (r+1)/m), p(k/n, (r+1)/m)]
                on = rng.random() < lit
                tint = rng.choice(['b9a987', 'a99c80'] if on else GLASS)
                (glow if on else glass).face([tint]*2+['37474d' if not on else '8a7c62']*2, [self.at(*c, -deep) for c in pane])
        for k in range(1, n):
            a, b = p(k/n, 0), p(k/n, 1)
            e = .09/self.w
            self.quad(glass, STEEL, [(a[0]-e, a[1]), (a[0]+e, a[1]), (b[0]+e, b[1]), (b[0]-e, b[1])], .22-deep)
        for r in range(1, m):
            a, b = p(0, r/m), p(1, r/m)
            self.quad(glass, FRAME, [a, b, (b[0], b[1]+.5), (a[0], a[1]+.5)], .12-deep)


def walls(rng):
    # North west: blank rock with one tall crooked cleft.
    w = Wall(G['nw'], G['w'], R['w'], R['nw'])
    w.opening(0, .45, [(.24, .2), (.31, .2), (.36, 36), (.32, 38)], rng)
    w.rock(.45, .955, rng)
    # Deep dark cleft beside the west corner.
    w.opening(.955, 1, [(.962, .2), (.992, .2), (.988, 29), (.966, 30)], rng, 2.6, lit=0)
    # West: long slot above the lake path, a second small one below it.
    w = Wall(G['w'], G['sw'], R['sa'], R['w'])
    w.opening(0, .82, [(.2, 15.6), (.78, 17.2), (.78, 19), (.2, 18)], rng, 1.6, 2.6, 5, .3)
    w.rock(.82, 1, rng)
    # South west corner, cut to a point.
    a, b, c = b3(G['sw'], FOOT), b3(R['sb'], ROOF), b3(R['sa'], ROOF)
    k = lambda s, t: a+(c-a)*t*(1-s)+(b-a)*t*s
    for i in range(8):
        for j in range(1+i//3):
            m = 1+i//3
            stone.face(rng.choice(ROCK), [k(j/m, i/8), k((j+1)/m, i/8), k((j+1)/m, (i+1)/8), k(j/m, (i+1)/8)] if i else [a, k(1, 1/8), k(0, 1/8)])
    n = (b-a).cross(c-a).normalized()
    glass.face('3a464a', [k(s, t)+n*.06 for s, t in ((.35, .32), (.75, .32), (.75, .6), (.45, .6))])
    for s in (.35, .75):
        stone.face(REVEAL, [k(s, .31)+n*.1, k(s+.04, .31)+n*.1, k(s+(.04 if s > .5 else .12), .61)+n*.1, k(s+(0 if s > .5 else .08), .61)+n*.1])
    # South: the front below the roof terrace leans out over the lake entrance.
    w = Wall(G['sw'], G['sm'], R['sm'], R['sb'])
    w.opening(0, .72, [(.3, 6.5), (.6, 5.5), (.62, 14), (.4, 12.5)], rng)
    w.opening(.72, 1, [(.76, .1), (.99, .1), (.97, 5.2), (.78, 5.2)], rng, 3, lit=.7)
    w = Wall(G['sm'], G['se'], R['se'], R['sm'])
    w.opening(0, .5, [(.02, .1), (.44, .1), (.44, 5.2), (.05, 5.2)], rng, 3, lit=.7)
    w.opening(.5, 1, [(.64, 8), (.84, 8.8), (.86, 31), (.72, 27)], rng)
    # South east: rock.
    w = Wall(G['se'], G['e'], R['e'], R['se'])
    w.opening(0, .5, [(.18, 9.5), (.4, 8.5), (.42, 13.5), (.16, 13)], rng)
    w.opening(.5, 1, [(.62, .2), (.98, .2), (.96, 27), (.74, 22)], rng, lit=.2)
    # East: the glazed foyer under the long skylight.
    w = Wall(G['e'], G['ne'], R['ne'], R['e'])
    w.opening(0, 1, [(.05, .1), (.93, .1), (.86, 34), (.08, 28)], rng, 1.8, 2.6, 4.25, .2)
    for i in range(4):
        u = .4+i*.05
        p = [w.at(u, .1, -1.55), w.at(u+.045, .1, -1.55), w.at(u+.045, 3, -1.55), w.at(u, 3, -1.55)]
        glow.face('d8c49a', p)
    canopy = [w.at(u, 4.1, d) for u, d in ((.36, -1), (.64, -1), (.62, 5.5), (.38, 5.5))]
    solid(stone, EDGE, [(p.x, p.y) for p in canopy][::-1], 3.7, 4.15, bottom=True)
    q = [w.at(u, 3.68, d) for u, d in ((.4, .5), (.6, .5), (.59, 4.6), (.41, 4.6))]
    glow.face('e8dcc0', q)
    for u in (.4, .6):
        p = w.at(u, 1, 4.7)
        solid(stone, STEEL, rect(p.x, p.y, .3, .3), FOOT, 3.7)
    # North: rock with the glazed corner toward the plaza.
    w = Wall(G['ne'], G['nw'], R['nw'], R['ne'])
    w.opening(0, .5, [(.05, .1), (.44, .1), (.36, 19), (.07, 25)], rng, 1.5, 2.6, 4.25, .2)
    w.opening(.5, 1, [(.7, 9), (.82, 8), (.79, 33), (.73, 31)], rng)


def pit(plan, deep, floor=DARK, side='7d8a8c'):
    """Sunken plant area with a raised kerb."""
    n = len(plan)
    for i in range(n):
        a, b = plan[i], plan[(i+1) % n]
        stone.face(side, [b3(a, ROOF-deep), b3(b, ROOF-deep), b3(b, ROOF), b3(a, ROOF)])
        line(a, b, .45, ROOF+.16, '8f9da0')
    flat(stone, floor, plan, ROOF-deep)


def roof(rng):
    edge = [R[k] for k in ('nw', 'w', 'sa', 'sb', 'sm')]+[NOTCH[0], NOTCH[1], NOTCH[2]]+[R[k] for k in ('se', 'e', 'ne')]
    loops = [edge, WELL, STRIP, SMALL]
    pts = [b3(p, ROOF) for loop in loops for p in loop]
    for t in tessellate_polygon([[b3(p, 0) for p in loop] for loop in loops]):
        q = [pts[i] for i in t]
        up = (q[1]-q[0]).cross(q[2]-q[0]).z
        stone.face(ROOFING, q if up > 0 else q[::-1])
    for i, a in enumerate(edge):
        line(a, edge[(i+1) % len(edge)], .7, ROOF+.4)
    # Standing joints of the roof sheets.
    for a, b in (((-41, -13.4), (-28.2, -12.6)), ((-5.2, -11.2), (7.8, -10.5)), ((19.7, -9.7), (29, -9)),
                 ((-5.6, 14.3), (4.8, 14.6)), ((-26.8, -3.8), (-26.8, 12.6)), ((-5.2, -23), (-5.2, -48)),
                 ((12.8, -35.6), (12.8, -49.8)), ((-21, -54), (-28, -27.5)), ((5.7, 23.7), (6, 17))):
        line(a, b, .3, ROOF+.1, 'b4c0c1')
    pit(WELL, 4.6)
    h = ROOF-4.6
    for x in (-21.5, -12.8):
        beam(stone, 'c9c8bd', b3((x, -26.8 if x < -20 else -25.4), ROOF), b3((x, -3.8), ROOF), .35, .4)
    for z in (-23.2, -11.5):
        beam(stone, 'c9c8bd', b3((-28, z), ROOF), b3((-5.2, z), ROOF), .35, .4)
    for x, z, w, d, t in ((-25.5, -21, 3.2, 3.6, 2.6), (-18.5, -21, 5, 3, 2), (-9.5, -20.5, 4.6, 3.2, 2.4), (-25, -16, 3.6, 3, 3),
                          (-19.4, -15.6, 3, 4, 2.2), (-14, -15.4, 3, 4, 2.2), (-9, -15.6, 2.8, 4, 2.6)):
        solid(stone, rng.choice(['c9c6b6', 'd6d4c8', 'b5b6ae']), rect(x, -z, w, d), h, h+t)
        solid(stone, '6f7674', rect(x, -z, w*.5, d*.5), h+t, h+t+.25)
    pit(SMALL, 3)
    for z in (-9, -5, -1):
        line((-38.4 if z < -3 else -35, z), (-33, z), .25, ROOF+.1, 'c9c8bd')
    line((-34.6, -11.3), (-34.6, 1.5), .25, ROOF+.1, 'c9c8bd')
    # Foyer skylight between two short plant pits.
    pit(STRIP, 2.2)
    a, b, c, d, e, f = LIGHT
    left, right = [a, f, e], [b, c, d]
    rows = 14
    span = lambda s, t: s[0] if t <= 0 else tuple(p+(q-p)*(t*2 % 1 if t < 1 else 1) for p, q in zip(*(s[:2] if t < .5 else s[1:])))
    for i in range(rows):
        p, q, r, s = span(left, i/rows), span(right, i/rows), span(right, (i+1)/rows), span(left, (i+1)/rows)
        for k in range(4):
            m = lambda g, h, t: tuple(x+(y-x)*t for x, y in zip(g, h))
            flat(glow if rng.random() < .3 else glass, rng.choice(['5f8a97', '547c89', '6b95a1']),
                 [m(p, q, k/4), m(p, q, (k+1)/4), m(s, r, (k+1)/4), m(s, r, k/4)], ROOF-.5)
        line(p, q, .16, ROOF-.3, STEEL)
    for k in range(5):
        for s in (0, .5):
            p, q = [tuple(x+(y-x)*k/4 for x, y in zip(span(left, t), span(right, t))) for t in (s, s+.5)]
            line(p, q, .3, ROOF-.15, STEEL)
    for x, z, w in ((14.5, -31.5, 4), (14.3, -28.3, 4.4), (8.4, 9.5, 3.4), (7.6, 12.8, 3)):
        solid(stone, 'b9bcb4', rect(x, -z, w*.7, 1.8), ROOF-2.2, ROOF-.7)
        line((x-w/2-1, z+1.5), (x+w/2+1, z+1.5), .22, ROOF, 'c9c8bd')
    # Three long white louvre hoods.
    flat(stone, '7b898b', LOUVRE, ROOF+.02)
    for k in range(3):
        t = .2+.3*k
        a, b = [tuple(p+(q-p)*t for p, q in zip(LOUVRE[i], LOUVRE[j])) for i, j in ((0, 3), (1, 2))]
        beam(stone, 'e4e2dc', b3(a, ROOF+1.1), b3(b, ROOF+1.1), 1.05, .95)
        beam(stone, '59605f', b3((a[0], a[1]+.8), ROOF+.6), b3((b[0], b[1]+.8), ROOF+.6), .5, .5)
    for x in (-12, -9, -6.4):
        solid(stone, 'dcdcd6', rect(x, 29.4, 2.3, 1.7), ROOF, ROOF+1.5)
    beam(stone, 'c5cac8', b3((-24, -28.6), ROOF+.5), b3((-13, -29.2), ROOF+.5), .3, .3)
    solid(stone, 'c9cfcc', rect(20.8, -5.2, 1.4, 1.6), ROOF, ROOF+.9)
    # Terrace cut into the south edge, floored in rust brown timber.
    h = ROOF-6
    flat(stone, '9c5c36', [NOTCH[0], NOTCH[1], NOTCH[2], R['sm']], h)
    for i in range(1, 6):
        t = i/6
        line(*[(p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t) for p, q in ((NOTCH[0], R['sm']), (NOTCH[1], NOTCH[2]))], .06, h+.03, '7f492b')
    for a, b in ((R['sm'], NOTCH[0]), (NOTCH[1], NOTCH[2])):
        stone.face(ROCK[2], [b3(a, h), b3(b, h), b3(b, ROOF), b3(a, ROOF)])
    a, b = NOTCH[0], NOTCH[1]
    glass.face(['b9a987', 'b9a987', '37474d', '37474d'], [b3(b, h), b3(a, h), b3(a, h+3.6), b3(b, h+3.6)][::-1])
    stone.face(ROCK[0], [b3(b, h+3.6), b3(a, h+3.6), b3(a, ROOF), b3(b, ROOF)][::-1])


def around():
    # Paved apron and low lights along the lake path.
    flat(stone, 'a79f92', [(-38, 31), (18, 31.5), (17, 35.6), (-20, 37), (-33, 35)], .1)
    for k in range(7):
        x = -26+k*6.6
        stone.box('55595a', x, -35, .16, .16, -.3, .75)
        glow.box('eadfc4', x, -35, .2, .2, .75, .9)


if __name__ == '__main__':
    start()
    mats = stone, glass, glow = kit.finishes('Ochre exposed concrete')
    rng = Random(2018)
    walls(rng)
    roof(rng)
    around()
    export('incheon-art-center', mats)
