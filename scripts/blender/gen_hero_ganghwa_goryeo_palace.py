"""Goryeo palace site in Ganghwa: gate, office wing, archive, bell and hall.

World frame: blender x east, y north, origin on the slope above the gate.
Places, turns and roof sizes of the gate, the walled office, the bell, the
archive and the hall follow a satellite picture. Bays and roof forms follow
the records. Heights, joinery and colours are estimates.
The hall helpers also serve Bomunsa.
"""
from math import cos, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import (
    JADE, OXIDE, PLASTER, TILE, Bay, Ground, Site, Vector, flight, frame, masonry, post, prism, rect, save, shade, start)
from gen_hero_ganghwa_anglican_church import Tiled, cap, leaf, rafter, ribs

FLAT, RED, WOOD = (0, 0, 0), '7a3528', '6a4632'
r = Random(1638)
GROUND = Ground(-70, -60, 10, 41.5, '''
52.8 52.8 53.3 54.2 54.9 55.5 56.3 57.4 59.2 61.4 63.2 65.5 68.0 70.1 72.0
51.9 52.0 52.9 54.0 54.8 55.4 56.1 56.8 58.0 59.5 60.8 62.9 65.4 67.4 69.0
50.3 50.8 51.8 53.0 54.0 54.8 55.4 55.7 56.7 57.9 58.8 60.6 62.7 64.3 66.0
48.7 49.3 50.4 51.8 53.0 53.8 54.1 54.4 55.2 56.3 57.1 58.6 60.3 61.6 63.1
47.3 48.0 49.1 50.4 51.6 52.0 52.3 52.8 53.5 54.4 55.6 56.9 58.3 59.6 60.7
46.0 46.6 47.5 48.4 49.3 49.6 49.8 50.4 51.3 52.5 53.8 55.0 56.2 57.2 58.3
44.9 45.3 45.8 46.4 47.0 47.3 47.4 48.0 49.1 50.5 51.8 53.1 54.2 55.0 55.9
44.0 44.2 44.3 44.5 45.1 45.3 45.5 46.1 47.2 48.5 49.9 51.1 52.2 52.9 53.6
43.0 43.3 43.4 43.5 43.7 43.9 44.0 44.6 45.7 47.0 48.4 49.2 49.8 50.4 51.3
41.7 42.5 42.9 43.0 43.0 43.0 43.2 43.6 44.7 45.9 46.9 47.3 47.4 48.0 49.1
40.5 41.7 42.5 42.9 43.0 43.0 42.9 43.0 43.9 44.9 45.2 45.3 45.4 46.0 47.1
38.8 40.4 41.6 42.5 42.9 42.7 42.5 42.4 42.8 43.2 43.3 43.3 43.5 44.4 45.4
37.1 39.0 40.5 41.5 42.2 42.1 41.8 41.6 41.4 41.3 41.3 41.4 41.9 43.0 44.0''')


class Spot:
    """A turned and shifted frame for both the drawing and the collision."""
    def __init__(self, site, spin, shift, *mats, land=None):
        self.land = land
        self.site, self.spin, self.shift, self.mats = site, spin, shift, mats
        frame(spin, shift, *mats)

    def out(self, points):
        c, s = cos(self.spin), sin(self.spin)
        return [(p[0]*c-p[1]*s+self.shift[0], p[0]*s+p[1]*c+self.shift[1]) for p in points]

    def block(self, points, h, low=None):
        self.site.block(self.out(points), h+self.shift[2], None if low is None else low+self.shift[2])

    def floor(self, points, h):
        self.site.floor(self.out(points), h+self.shift[2])

    def plane(self, points, f):
        c, s = cos(self.spin), sin(self.spin)
        e, n = f[1]*c-f[2]*s, f[1]*s+f[2]*c
        self.site.plane(self.out(points), (f[0]+self.shift[2]-e*self.shift[0]-n*self.shift[1], e, n))

    def ground(self, x, y, flat):
        """Terrain height in this frame, or the given level without terrain."""
        return self.land(*self.out([(x, y)])[0])-self.shift[2] if self.land else flat

    def close(self):
        frame(0, FLAT, *self.mats)


class Gabled(Tiled):
    """Plain gable roof with wind boards on both ends."""
    def __init__(self, hw, hd, eave, ridge, lift=.18, curve=1.3):
        super().__init__(hw, hd, hw, .5, eave, ridge, 0, 0, curve)
        self.rise = lift

    def z(self, s, t):
        return self.eave+(self.ridge-self.eave)*(1-t)**self.curve+self.rise*abs(s)**3

    def build(self, mat, wall, spacing=.6, rafters=.9, gable=OXIDE, ridge_h=.35):
        ts, S = [0, .45, 1], [-1, -.6, 0, .6, 1]
        at = lambda s, t, m: (s*self.hw, m*t*self.hd, self.z(s, t))
        up = lambda p, h: (p[0], p[1], p[2]+h)
        for m in (-1, 1):
            for s, q in zip(S, S[1:]):
                for a, b in zip(ts, ts[1:]):
                    mat.toward(shade(TILE, .74), [at(s, a, m), at(q, a, m), at(q, b, m), at(s, b, m)], (0, 0, 99))
                e, g = at(s, 1, m), at(q, 1, m)
                mat.toward(['5a3226', '5a3226', '7a766c', '7a766c'], [up(e, -.22), up(g, -.22), g, e], (0, m*99, 0))
                mat.toward(['6a3a2c', '6a3a2c', '3c261f', '3c261f'], [up(e, -.22), up(g, -.22), (q*self.hw, m*wall[1], wall[2]), (s*self.hw, m*wall[1], wall[2])], (0, 0, -99))
            n = round(2*self.hw/spacing)
            for k in range(n+1):
                s = (-1+2*k/n)*.99
                ribs(mat, [Vector(at(s, t, m)) for t in ts], Vector((.09, 0, 0)))
            n = round(2*self.hw/rafters)
            for k in range(n+1):
                s = (-1+2*k/n)*.98
                a, e = Vector((s*self.hw, m*wall[1], wall[2]-.08)), Vector(up(at(s, 1, m), -.36))
                rafter(mat, '8c4a37' if k % 2 else JADE, a, a.lerp(e, .96))
        for s in (-1, 1):
            for m in (-1, 1):
                line = [Vector(at(s*.985, t, m)) for t in ts]
                cap(mat, line, .26, .16)
                for p, q in zip(line, line[1:]):
                    x = s*(self.hw-.06)
                    lo = min(q.z-.1, self.eave+.15)
                    mat.toward(shade(gable, r.uniform(.85, 1.1)), [(x, p.y, p.z), (x, q.y, q.z), (x, q.y, lo), (x, p.y, self.eave+.15)], (s*99, 0, 2))
                    mat.toward(shade(gable, .6), [(x-s*.05, p.y, p.z), (x-s*.05, q.y, q.z), (x-s*.05, q.y, lo), (x-s*.05, p.y, self.eave+.15)], (0, 0, 2))
        cap(mat, [Vector((s*self.hw*.985, 0, self.ridge-.05+self.rise*abs(s)**3)) for s in S], .32, ridge_h*.7, .12)
        for s in (-1, 1):
            mat.box('565a5b', s*self.hw*.985, 0, .26, .44, self.ridge+self.rise, self.ridge+self.rise+.3+ridge_h)


def screen(wood, lamps, bay, x, w, lo, hi, leaves=2, lit=True):
    """Paper doors behind slender glazing bars."""
    foot = lo+.5
    bay.panel(wood, shade(WOOD, .9), x, w, lo, foot, .03)
    bay.panel(lamps if lit else wood, 'cdbd98' if lit else 'b9ab8c', x, w, foot, hi, .02)
    for k in range(leaves):
        a, b = x+w*k/leaves, w/leaves
        for u in (a, a+b-.07):
            bay.panel(wood, WOOD, u, .07, lo, hi, .055)
        for j in (1, 2):
            bay.panel(wood, WOOD, a+b*j/3-.015, .03, foot, hi, .045)
        for h in (lo, foot-.04, foot+(hi-foot)*.48, hi-.07):
            bay.panel(wood, WOOD, a, b, h, h+.07, .05)


def hall(stone, wood, lamps, spot, X, Y, base, head, sides, over=1.15, high=2.5, color=RED, gabled=False,
         plinth=.6, deep=4., round_=False, steps=((0, 2.2),), spacing=.62, rafters=1.1, brick=False, brackets=0):
    """Timber hall on a stone base. sides holds one letter per bay for each
    side from the front counterclockwise: d door, w wall, o open, b brick."""
    w, d = X[-1]-X[0], Y[-1]-Y[0]
    cx, cy = (X[0]+X[-1])/2, (Y[0]+Y[-1])/2
    plan = rect(cx, cy, w+1.7, d+1.7)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        masonry(stone, Bay(a, b), FLAT, base-plinth-deep, base-.16, course=1.3, stone=3.6)
        Bay(a, b).panel(stone, 'b3ab9b', 0, Bay(a, b).width, base-.16, base)
    stone.face('a39b8b', [(*p, base) for p in plan])
    spot.floor(plan, base)
    spot.block(plan, base)
    for x, wide in steps:
        low = base-plinth
        for _ in range(3):
            low = min(base-.3, spot.ground(x, plan[0][1]-(base-low)*1.7, low))
        flight(stone, spot, (x, plan[0][1]), (0, -1), wide, base, low)
    z = base+.12
    ring = [(X[0], Y[0]), (X[-1], Y[0]), (X[-1], Y[-1]), (X[0], Y[-1])]
    cuts = [[x-X[0] for x in X], [y-Y[0] for y in Y], [X[-1]-x for x in X[::-1]], [Y[-1]-y for y in Y[::-1]]]
    hollow = any('o' in k for k in sides)
    for side, (a, b) in enumerate(zip(ring, ring[1:]+ring[:1])):
        bay = Bay(a, b)
        inside = Bay(b, a)
        bay.ledge(wood, color, 0, bay.width, head-.3, head-.05, .1)
        inside.panel(wood, color, 0, bay.width, head-.3, head-.05)
        for k, kind in zip(range(len(cuts[side])-1), sides[side]):
            p, q = cuts[side][k]+.13, cuts[side][k+1]-.13
            if kind == 'o':
                continue
            back = '3b2720'
            bay.panel(wood, back, p-.13, q-p+.26, z, head-.3)
            if hollow:
                inside.panel(wood, shade(PLASTER, .8), bay.width-q-.13, q-p+.26, z, head-.3)
            if kind == 'd':
                screen(wood, lamps, bay, p, q-p, z+.2, head-.52, 4 if q-p > 2.6 else 2, r.random() < .7)
                bay.panel(wood, color, p, q-p, z, z+.2, .06)
                bay.panel(wood, color, p, q-p, head-.52, head-.3, .06)
            elif kind == 'p':
                n = max(2, round((q-p)/.9))
                for j in range(n):
                    leaf(wood, bay, p+(q-p)*j/n, (q-p)/n-.02, z+.1, head-.4)
            else:
                mid = z+(1.35 if kind == 'w' else 0)
                if kind == 'b':
                    mid = head-.75
                bay.panel(wood, PLASTER, p, q-p, mid, head-.3, .03)
                tones = ['86705c', '7b6754', '917a65'] if kind == 'b' else ['a39b8b', '958d7e', 'b0a796']
                e, f = bay.at(p, 0, .05), bay.at(q, 0, .05)
                masonry(stone, Bay(e[:2], f[:2]), FLAT, z, mid, course=.45, stone=1.2, tones=tones)
                bay.ledge(wood, color, p, q-p, mid, mid+.12, .09)
                bay.panel(wood, color, (p+q)/2-.06, .12, mid, head-.3, .06)
    for i, x in enumerate(X):
        for j, y in enumerate(Y):
            if 0 < i < len(X)-1 and 0 < j < len(Y)-1:
                continue
            if hollow or j == 0:
                stone.box('8f8979', x, y, .5, .5, base, z+.02)
            if round_:
                post(wood, color, x, y, [(z, .17), (head, .15)], 6)
            else:
                wood.box(color, x, y, .25, .25, z, head)
            if hollow:
                spot.block(rect(x, y, .3, .3), head)
    # A ceiling, so that the roof is closed from below.
    wood.box(shade(WOOD, .8), cx, cy, w-.1, d-.1, head-.05, head+.02)
    # Solid only behind the closed bays.
    f, e, k, l = sides
    x0 = X[len(f)-len(f.lstrip('o'))]
    x1 = X[len(f.rstrip('o'))]
    y0 = Y[1] if f.strip('o') == '' and len(Y) > 2 else Y[0]
    if x1 <= x0:
        x0, x1 = X[0], X[-1]
    if ''.join(sides).strip('o'):
        spot.block([(x0, y0), (x1, y0), (x1, Y[-1]), (x0, Y[-1])], head)
    plate = head
    if brackets:
        plate = head+.8
        for side, (a, b) in enumerate(zip(ring, ring[1:]+ring[:1])):
            bay = Bay(a, b)
            bay.panel(wood, 'b59a78', 0, bay.width, head-.05, plate, .02)
            n = round(bay.width/brackets)
            for i in range(n+1):
                u = min(max(bay.width*i/n, .02), bay.width-.02)
                for out, h, half, tone in ((.3, 0, .16, '4d7264'), (.55, .26, .3, JADE), (.8, .52, .38, '8c4a37')):
                    p, q = bay.at(u, head+h-.02), bay.at(u, head+h-.02, out)
                    rafter(wood, tone, p, q, .16, .24)
                    g, t = bay.at(u-half, head+h+.1, out-.08), bay.at(u+half, head+h+.1, out-.08)
                    rafter(wood, shade(tone, 1.15), g, t, .12, .16)
    hw, hd = w/2+over, d/2+over
    keep = spot.shift
    s = Vector(spot.out([(cx, cy)])[0])
    frame(spot.spin, (s.x, s.y, keep[2]), wood)
    if gabled:
        Gabled(w/2+.85, hd, plate+.1, plate+high).build(wood, (w/2, d/2, plate), spacing, rafters)
    else:
        Tiled(hw, hd, w/2-.15*d, .52, plate+.1, plate+high, .45 if over > 1.3 else .3, .28, 1.35).build(
            wood, (w/2, d/2, plate), spacing, rafters)
    frame(spot.spin, keep, wood)





def wing(wood, stone, spot, lamps):
    """The office: a long rear range and two arms around a yard."""
    over = dict(over=1., high=1.85, color=WOOD, plinth=.45, deep=3.6, spacing=2.7, rafters=6)
    X = [-12.4+24.8*k/9 for k in range(10)]
    hall(stone, wood, lamps, spot, X, [-2.7, 2.7], .5, 3.15, ('wwdoooodw', 'w', 'wdwdwdwdw', 'w'), steps=((0, 2.),), **over)
    for m in (-1, 1):
        Yb = [-13., -10.2, -7.4, -4.6]
        x0 = m*10.6
        hall(stone, wood, lamps, spot, [x0-1.9, x0+1.9], Yb, .5, 3.05,
             ('w', 'dwd' if m < 0 else 'wdw', 'w', 'wdw' if m < 0 else 'dwd'), steps=(), **over)


def bell(stone, wood, lamps, spot):
    """Open pavilion around a large bronze bell."""
    X = [-1.9, 1.9]
    hall(stone, wood, lamps, spot, X, X, .5, 3.5, ('o', 'o', 'o', 'o'), over=1.25, high=2.1, round_=True, plinth=.5, deep=2., spacing=1.3, rafters=2.6)
    for h in (1.05, 1.5):
        for a, b in zip(rect(0, 0, 3.8, 3.8), rect(0, 0, 3.8, 3.8)[1:]+rect(0, 0, 3.8, 3.8)[:1]):
            prism(wood, RED, (*a, h), (*b, h), .09, .1)
    prism(wood, RED, (-1.9, 0, 3.2), (1.9, 0, 3.2), .26, .3)
    post(wood, '46564c', 0, 0, [(1., .66), (1.1, .69), (1.2, .67), (1.9, .62), (2.4, .53), (2.75, .36), (2.85, .1)], 14)
    post(wood, '3a4038', 0, 0, [(2.82, .07), (3.25, .07)], 6)
    prism(wood, WOOD, (.95, -.5, 1.55), (2.6, -1.35, 1.6), .2, .2)
    spot.block(rect(0, 0, 3.9, 3.9), 3.2)


def gatehouse(stone, wood, lamps, spot):
    """Three doors in a row, the middle one under a raised roof."""
    lamps.box('ffdca0', 0, -.5, .3, .3, 2.9, 3.3)
    for x, w, h in ((-2.9, 2.6, 2.95), (0, 3.1, 3.75), (2.9, 2.6, 2.95)):
        wood.box(shade(WOOD, .8), x, 0, w, 2.7, h-.05, h+.02)
    for x, half, head, high in ((-2.9, 1.25, 2.95, 1.35), (2.9, 1.25, 2.95, 1.35), (0, 1.6, 3.75, 1.65)):
        keep = spot.shift
        s = Vector(spot.out([(x, 0)])[0])
        for u in (-half, half):
            for v in (-1.3, 1.3):
                stone.box('8f8979', x+u, v, .46, .46, 0, .16)
                post(wood, RED, x+u, v, [(.16, .16), (head, .14)], 6)
            prism(wood, JADE, (x+u, -1.6, head-.2), (x+u, 1.6, head-.2), .16, .2)
            spot.block(rect(x+u, 0, .36, 2.9), head)
            side = Bay((x+u, 1.3), (x+u, -1.3)) if u < 0 else Bay((x+u, -1.3), (x+u, 1.3))
            if abs(x+u) > 3:
                side.panel(wood, PLASTER, 0, 2.6, .1, head)
                side.panel(wood, RED, 1.2, .16, .1, head, .04)
        for v in (-1.3, 1.3):
            prism(wood, JADE, (x-half, v, head-.24), (x+half, v, head-.24), .18, .24)
        for a, b in (((x-half, 0), (x+half, 0)), ((x+half, 0), (x-half, 0))):
            bay = Bay(a, b)
            bay.panel(wood, RED, 0, 2*half, 2.45, head)
            if x:
                for k in range(2):
                    leaf(wood, bay, .16+k*(half-.16), half-.18, .2, 2.45, True)
        if x:
            spot.block(rect(x, 0, 2*half, .3), head)
        else:
            for m in (-1, 1):
                for a, b in (((m*1.42, 0), (m*1.42, 1.35)), ((m*1.36, 1.35), (m*1.36, 0))):
                    d = Bay(a, b)
                    leaf(wood, d, 0, d.width, .2, 2.45, True)
        frame(spot.spin, (s.x, s.y, keep[2]), wood)
        Gabled(half+(.75 if not x else .55), 2.35 if x else 2.55, head+.05, head+high, .1).build(wood, (half, 1.3, head), .8, 1.3, ridge_h=.3)
        frame(spot.spin, keep, wood)


def fence(stone, wood, site, path, hi=1.75, step=11):
    """Courtyard wall stepping down the slope."""
    from gen_hero_ganghwa_anglican_church import capped_wall
    for a, b in zip(path, path[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, round((b-a).length/step))
        for k in range(n):
            p, q = a.lerp(b, k/n), a.lerp(b, (k+1)/n)
            g = [GROUND(*v) for v in (p, (p+q)/2, q)]
            capped_wall(stone, wood, site, p, q, min(g)-.5, max(g)+hi-.35, stone_=9)


def ledge(stone, site, path, hi=.55):
    """Low stone edge that holds one of the old palace terraces."""
    for a, b in zip(path, path[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, round((b-a).length/9))
        for k in range(n):
            p, q = a.lerp(b, k/n), a.lerp(b, (k+1)/n)
            g = [GROUND(*v) for v in (p, (p+q)/2, q)]
            side = Vector((-(q-p).y, (q-p).x)).normalized()*.35
            lo, top = min(g)-.6, max(g)+hi
            masonry(stone, Bay(p-side, q-side), FLAT, lo, top, course=.8, stone=4.5)
            masonry(stone, Bay(q+side, p+side), FLAT, lo, top, course=2, stone=9)
            stone.face('aaa292', [(*(p-side), top), (*(q-side), top), (*(q+side), top), (*(p+side), top)])
            site.block([p-side, q-side, q+side, p+side], top)


def main():
    stone, wood, lamps = start((.5, .33, .15))
    site, mats = Site(0), (stone, wood, lamps)
    at = lambda x, y, up: (x, y, round(GROUND(x, y)+up, 2))
    SLOPE = -.42
    # Seungpyeongmun on its landing, broad stone steps to the south.
    g = Spot(site, -.2, at(4, -50.3, .75), *mats)
    pad = rect(0, 0, 12.5, 5.4)
    for a, b in zip(pad, pad[1:]+pad[:1]):
        masonry(stone, Bay(a, b), FLAT, -3.2, 0, course=.65, stone=2.2)
    stone.face('a39b8b', [(*p, 0) for p in pad])
    g.floor(pad, 0)
    flight(stone, g, (0, -2.7), (0, -1), 8.8, 0, -1.6, .55, .16)
    gatehouse(stone, wood, lamps, g)
    g.close()
    # Myeongwiheon, eight by three bays, an open floor at one end.
    s = Spot(site, SLOPE, at(33.1, 7.8, .8), *mats, land=GROUND)
    hall(stone, wood, lamps, s, [-9.2+2.3*k for k in range(9)], [-4.2, -1.4, 1.4, 4.2], .75, 3.95,
         ('dddddddd', 'www', 'wdwdwdww', 'wdw'), over=1.65, high=3.6, plinth=.75, deep=3.6, steps=((-1.15, 3.),),
         spacing=1.7, rafters=4.6)
    s.close()
    # Oegyujanggak: three bays, upturned corners, brick rear walls.
    s = Spot(site, SLOPE, at(5.2, 42.9, .9), *mats, land=GROUND)
    hall(stone, wood, lamps, s, [-4.8, -1.65, 1.65, 4.8], [-3.6, 0, 3.6], .9, 4.1, ('ddd', 'bb', 'bbb', 'bb'), over=1.75, high=3.3,
         round_=True, plinth=.9, deep=3.2, spacing=1.5, rafters=3)
    s.close()
    s = Spot(site, SLOPE, at(-44.5, 13.1, .4), *mats, land=GROUND)
    bell(stone, wood, lamps, s)
    s.close()
    s = Spot(site, -.272, at(-26.1, -29.7, .5), *mats, land=GROUND)
    wing(wood, stone, s, lamps)
    s.close()
    # Yard wall of the office, with a small gate in the south side.
    NW_, NE_, SE_, SW_ = (-39.1, -10.5), (-7.1, -20.5), (-13.8, -52.7), (-46.9, -43.9)
    fence(stone, wood, site, [(-29.6, -48.4), SE_, NE_, NW_, SW_, (-33.6, -47.4)])
    s = Spot(site, -.27, at(-31.6, -47.9, .1), *mats)
    for x in (-1.5, 1.5):
        wood.box(WOOD, x, 0, .24, .24, -.8, 2.6)
        s.block(rect(x, 0, .3, .3), 2.6)
    wood.box(WOOD, 0, 0, 3.3, .26, 2.35, 2.6)
    s.close()
    c = GROUND(-31.6, -47.9)+2.7
    frame(-.27, (-31.6, -47.9, c), wood)
    Gabled(2.4, 1.4, .05, 1.1, .1).build(wood, (1.6, .3, 0), 1.2, 2, ridge_h=.25)
    frame(0, FLAT, *mats)
    # Outer wall: beside the gate, up the east side and along the west side.
    fence(stone, wood, site, [(-2.3, -49), (-7, -46.5), (-12.4, -45.8)], step=20)
    fence(stone, wood, site, [(10.4, -51.6), (23.2, -53), (30, -39), (35.5, -23.2), (45.8, -1.5), (52, 17), (59.5, 34)], step=17)
    fence(stone, wood, site, [(-39.6, -10.4), (-58, -3), (-54, 26), (-48, 55.6)], step=17)
    ledge(stone, site, [(-27.8, 59.5), (-3.5, 51.5)])
    ledge(stone, site, [(13.9, 47.6), (35, 41), (57, 34)])
    save('ganghwa-goryeo-palace', site, *mats)


if __name__ == '__main__':
    main()
