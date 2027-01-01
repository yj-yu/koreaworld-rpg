"""Eurwangni Beach waterfront: the round lookout and the curved walk on the sea wall.

Run node scripts/regional-landmarks/build-bespoke.mjs beach-incheon-eurwangni.
Metres in true orientation, plans listed as (x east, z south), the sea at -X.
The round lookout, the walk that follows the sand in a curve and the planted
strip with pines north of it follow a look at a satellite picture. Walls,
rails, paving, lamps, benches and the stair between the two levels are
estimates, the game ground is higher at the lookout than on the south part.
"""
from math import cos, hypot, pi, sin
from random import Random

from incheon_coast_kit import (Bay, Finish, bench, export, lamp, post, rail, rect, shade, solid, start, turned)

DECK, LOW = .14, -4.35
STONE, COPING, WOOD, WHITE = 'b5afa1', 'd3cdbf', '9b7a58', 'ebe9e2'
LOOKOUT = [(1.8, -16.5), (-1.3, -16.5), (-3, -15.4), (-4.6, -13.5), (-5.8, -11.2), (-6.4, -8.6), (-6.3, -6.2), (-5.5, -4), (-4.1, -2.3), (-2.2, -1), (0, 0), (1.8, 1)]
UPPER = [((1.8, 1), (3.4, 1)), ((.4, 4), (3.6, 4)), ((-1.2, 7), (4, 7)), ((-2.3, 10), (4.5, 10)), ((-2.5, 12.5), (5, 12.5)), ((-2.1, 15), (5.6, 15))]
STAIR = ((-2.1, 15), (5.6, 15)), ((.2, 24.2), (8.4, 24.2))
LOWER = [STAIR[1], ((1.8, 28), (10, 28.2)), ((4, 32.6), (12.3, 32.2)), ((6.7, 37), (15, 36)), ((9.6, 41.2), (17.8, 39.8)), ((12.8, 45.4), (20.4, 43)), ((16, 49), (22.6, 45.6))]
STRIP = [(-10, -37), (-6, -37), (-4.4, -31), (-3, -25), (-3, -20), (-7, -20), (-8.6, -27)]


def flip(p):
    return p[0], -p[1]


def parapet(line, z, foot):
    """Sea wall under a thick coping with a steel rail, along a line that keeps the sea on its left."""
    for a, b in zip(line, line[1:]):
        bay = Bay(flip(a), flip(b))
        if bay.out.x > 0 and abs(bay.out.x) > .2:
            bay = Bay(flip(b), flip(a))
        w = bay.width
        rows = 5
        for r in range(rows):
            lo, hi = z-.1-(r+1)*1.1, z-.1-r*1.1
            n = max(1, round(w/1.5))
            for i in range(n):
                paint.face(shade(STONE, rng.uniform(.9, 1.06)*(1-.03*r)), [bay.at(w*i/n, lo, 0), bay.at(w*(i+1)/n, lo, 0), bay.at(w*(i+1)/n, hi, 0), bay.at(w*i/n, hi, 0)])
        bay.panel(paint, shade(STONE, .82), 0, w, foot, z-5.6, 0)
        solid(paint, COPING, [bay.at(-.05, 0, .12)[:2], bay.at(w+.05, 0, .12)[:2], bay.at(w+.05, 0, -.38)[:2], bay.at(-.05, 0, -.38)[:2]], z-.12, z+.42)
        rail(steel, 'c3cccb', [bay.at(0, 0, -.13)[:2], bay.at(w, 0, -.13)[:2]], z+.42, .7, 1.6)


def lookout():
    plan = [flip(p) for p in LOOKOUT]
    cx, cy = 1.6, 8
    n = len(plan)
    # Paving in rings round the centre of the straight side.
    ring = lambda k: [(cx+(x-cx)*k, cy+(y-cy)*k) for x, y in plan]
    for j, (k0, k1) in enumerate(((0, .3), (.3, .55), (.55, .78), (.78, 1))):
        a, b = ring(k0), ring(k1)
        for i in range(n-1):
            q = [(*b[i], DECK), (*b[i+1], DECK), (*a[i+1], DECK), (*a[i], DECK)]
            paint.face(shade(['c9b9a0', 'b3a48f', 'c4b8a4', 'b9ad99'][j], rng.uniform(.96, 1.04)), (q if j else q[:3]))
    parapet(LOOKOUT[1:], DECK, -19)
    # Curved timber bench that follows the wall.
    a, b = ring(.86), ring(.78)
    for i in range(3, 8):
        solid(paint, shade(WOOD, rng.uniform(.9, 1.08)), [a[i], a[i+1], b[i+1], b[i]], DECK+.36, DECK+.46)
        m = [(a[i][k]+b[i][k])/2 for k in (0, 1)]
        paint.box('8f8a7e', m[0], m[1], .3, .3, DECK, DECK+.36)
    solid(paint, 'a39c8d', rect(-2.4, 7, 1.7, 1.7, .4), DECK, DECK+.45)
    turned(paint, ['4d5f3a', '5d7046', '6b7f50', '6b7f50'], -2.4, 7, [(.7, DECK+.4), (.85, DECK+.75), (.55, DECK+1.05), (0, DECK+1.2)], 8)


def walk(pairs, z, foot):
    """Paved strip between the sea wall and the road, edge to edge."""
    lerp = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
    for (a, b), (c, d) in zip(pairs, pairs[1:]):
        n = 4
        for i in range(n):
            s, t = i/n, (i+1)/n
            l0, r0, l1, r1 = lerp(a, c, s), lerp(b, d, s), lerp(a, c, t), lerp(b, d, t)
            for u, v, tone in ((0, .12, 'c9c3b4'), (.12, .5, 'a8a698'), (.5, .88, 'afac9e'), (.88, 1, 'c9c3b4')):
                q = [flip(lerp(l0, r0, u)), flip(lerp(l0, r0, v)), flip(lerp(l1, r1, v)), flip(lerp(l1, r1, u))]
                paint.face(shade(tone, rng.uniform(.96, 1.04)), [(*p, z) for p in q][::-1])
        # Kerb toward the road.
        bay = Bay(flip(d), flip(b))
        solid(paint, COPING, [bay.at(0, 0, 0)[:2], bay.at(bay.width, 0, 0)[:2], bay.at(bay.width, 0, -.25)[:2], bay.at(0, 0, -.25)[:2]], z-1.2, z+.06)
    parapet([p[0] for p in pairs], z, foot)


def stair():
    (a, b), (c, d) = STAIR
    n = 26
    lerp = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
    for i in range(n):
        s, t = i/n, (i+1)/n
        q = [flip(lerp(a, c, s)), flip(lerp(b, d, s)), flip(lerp(b, d, t)), flip(lerp(a, c, t))]
        solid(paint, shade('c2bbab', rng.uniform(.95, 1.04)), q[::-1], LOW-3, DECK+(LOW-DECK)*(i+1)/n)
    # Stepped cheek walls carry the rails.
    for p, q in ((a, c), (b, d)):
        for k in range(6):
            u, v = lerp(p, q, k/6), lerp(p, q, (k+1)/6)
            top = DECK+(LOW-DECK)*k/6+.35
            x, y = flip(((u[0]+v[0])/2, (u[1]+v[1])/2))
            paint.box(STONE, x, y, .5, abs(v[1]-u[1]), LOW-3, top)
            steel.box('c3cccb', x, y, .07, .07, top, top+.75)
            steel.box('c3cccb', x, y, .07, abs(v[1]-u[1]), top+.7, top+.77)


def strip():
    """Raised bed with leaning pines and a small white shade roof."""
    plan = [flip(p) for p in STRIP]
    top = .95
    for a, b in zip(plan, plan[1:]+plan[:1]):
        Bay(b, a).panel(paint, STONE, 0, Bay(b, a).width, -6, top)
    solid(paint, STONE, plan[::-1], -6, top)
    paint.face('6b6a4a', [(*p, top+.02) for p in plan][::-1])
    for x, y, h, lean in ((-7.6, 34.6, 7.2, -.9), (-6.4, 30.6, 6.2, -1.1), (-5.6, 27.2, 7.8, -1.3), (-5, 22, 5.4, -.6)):
        pine(x, y, h, lean)
    x, y = -5.4, 24
    for dx in (-1.5, 1.5):
        for dy in (-1.5, 1.5):
            post(steel, 'd5dad8', x+dx, y+dy, .06, top, top+2.6, 6)
    c = [(x-2, y-2), (x+2, y-2), (x+2, y+2), (x-2, y+2)]
    for a, b in zip(c, c[1:]+c[:1]):
        paint.face(WHITE, [(*a, top+2.5), (*b, top+2.5), (x, y, top+3.7)])
        paint.face('c9c6bc', [(*b, top+2.5), (*a, top+2.5), (x, y, top+3.6)])


def pine(x, y, h, lean):
    # Leaning shore pine with flat layered crowns.
    z, px, py, r = .7, x, y, .2
    for k in range(5):
        t = (k+1)/5
        nx, ny, nz = x+lean*t*t, y+.3*sin(t*4+x), DECK+h*.8*t
        for i in range(6):
            a, b = 2*pi*i/6, 2*pi*(i+1)/6
            r1 = .2-.13*t
            paint.face(['5b4636', '5b4636', '6b523e', '6b523e'], [(px+r*cos(a), py+r*sin(a), z), (px+r*cos(b), py+r*sin(b), z), (nx+r1*cos(b), ny+r1*sin(b), nz), (nx+r1*cos(a), ny+r1*sin(a), nz)])
        px, py, z, r = nx, ny, nz, r1
    for k in range(6):
        t = .55+.09*k
        a = k*2.4+x
        s = (1.55-.7*abs(t-.7))*(h/7)
        cx, cy, cz = x+lean*t*t+cos(a)*.85*(1.1-t)*2, y+sin(a)*.85*(1.1-t)*2, DECK+h*(t+.02)
        c = rng.choice(['4d6340', '566e47', '445a3a'])
        turned(paint, [shade(c, .75), c, shade(c, 1.15), shade(c, 1.2)], cx, cy, [(.1, cz-.25), (s*.95, cz), (s, cz+.25), (s*.55, cz+.6), (0, cz+.75)], 8, k)


if __name__ == '__main__':
    start()
    rng = Random(1986)
    paint = Finish('Stone, timber and paint', .8, 0)
    steel = Finish('Rails and lamp posts', .42, .22)
    glow = Finish('Path lamp glow', .4, .05, (.8, .6, .35))
    lookout()
    walk(UPPER, DECK, -9)
    stair()
    walk(LOWER, LOW, -9)
    strip()
    for x, z, base in ((1.2, -15.4, DECK), (1.1, 6, DECK), (4.6, 28, LOW), (9.4, 37, LOW), (15, 44.4, LOW)):
        lamp(steel, glow, x, -z, base+4.8, turn=0, base=base-.3)
    for x, z, base in ((2.6, 10.6, DECK), (9.4, 33, LOW), (14.6, 40.4, LOW)):
        bench(paint, x, -z, .5, 1.8, base, WOOD)
    for m in (paint, steel, glow):
        m.build()
    export('beach-incheon-eurwangni.glb')
