"""Bucheon City Hall: office slab, council house to the west, public wing east.

Metres in the turned frame of the building, Blender -Y toward the lawn square.
The slab stands free on its plaza with grey end walls of small square windows,
a white finned south front and an open roof frame over plant and garden. The
council house carries an eight sided pyramid. The east wing has a green hipped
roof. A white pergola runs along the square. Plans and roofs follow the map
outlines and a satellite view. Storey heights, glazing, doors and lights are
estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/bucheon-city-hall.glb'
FOOT, F1, STEP = -8.5, 5.0, 3.75
CREAM, SAND, GREY, FRAME = 'dcdad2', 'b9b5aa', 'a5a8a6', '59656d'
WHITE, ROOF, GREEN = 'e8e7e1', '8b9294', '6f8f74'
rng = Random(1997)


def box_plan(x0, x1, y0, y1):
    return rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0)


def windows(bay, u0, u1, floors, z0, step, module, skip=lambda j, u: False):
    """Punched pairs of windows with real reveals between stone piers."""
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    for j in range(floors):
        z = z0+j*step
        for i in range(n):
            u = u0+i*w
            if skip(j, u+w/2):
                continue
            a, b, lo, hi = u+.38, u+w-.38, z+.95, z+step-.72
            q = [(a, lo), (b, lo), (b, hi), (a, hi)]
            for k in range(4):
                (p, r), (s, t) = q[k-1], q[k]
                stone.face('9d9484', [bay.at(p, r, .03), bay.at(s, t, .03), bay.at(s, t, -.3), bay.at(p, r, -.3)][::-1])
            lit = rng.random() < .2
            c = rng.choice(['50666f', '566d77', '4a5f69', '5d737b'])
            (glow if lit else trim).face(['8b8773' if lit else c]*2+['7b7a6c' if lit else '3a4b55']*2, [bay.at(p, r, -.26) for p, r in q])
            bay.panel(trim, 'aab1b2', (a+b)/2-.04, .08, lo, hi, -.22)
            bay.panel(trim, 'aab1b2', a, b-a, lo+(hi-lo)*.68, lo+(hi-lo)*.68+.07, -.21)


def pierced(bay, u0, u1, floors, z0, step, module, color, skip=lambda j, u: False):
    """Stone wall left around the window openings."""
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    for j in range(floors):
        z = z0+j*step
        bay.panel(stone, color, u0, u1-u0, z, z+.95)
        bay.panel(stone, color, u0, u1-u0, z+step-.72, z+step)
        bay.panel(stone, 'a89e8c', u0, u1-u0, z-.03, z+.05, .025)
        bay.panel(stone, color, u0, .38, z+.95, z+step-.72)
        bay.panel(stone, color, u1-.38, .38, z+.95, z+step-.72)
        for i in range(n):
            if skip(j, u0+(i+.5)*w):
                bay.panel(stone, color, u0+i*w+.38, w-.76, z+.95, z+step-.72)
            if i:
                bay.panel(stone, color, u0+i*w-.38, .76, z+.95, z+step-.72)
    windows(bay, u0, u1, floors, z0, step, module, skip)


def flat_roof(plan, z, parapet=1.0, deck='8b8b85', edge=CREAM):
    stone.face(deck, [(*p, z+.02) for p in plan])
    for b in bays(plan):
        b.panel(stone, edge, 0, b.width, z-.05, z+parapet, .06)
        f = Bay(b.at(b.width, 0, -.3)[:2], b.at(0, 0, -.3)[:2])
        f.panel(stone, 'a7a49b', .3, f.width-.6, z, z+parapet)
        stone.face('e3e1da', [b.at(0, z+parapet, .06), b.at(b.width, z+parapet, .06), b.at(b.width-.3, z+parapet, -.3), b.at(.3, z+parapet, -.3)])


def curtain(bay, u0, u1, z0, z1, step, module, depth=0, lit=.2):
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    m = max(1, round((z1-z0)/step))
    h = (z1-z0)/m
    for j in range(m):
        z = z0+j*h
        bay.panel(trim, '40525c', u0, u1-u0, z, z+.8, depth)
        for i in range(n):
            on = rng.random() < lit
            c = rng.choice(['62808e', '5b7886', '6b8996', '557280'])
            (glow if on else trim).face(['8d9284' if on else c]*2+['767c73' if on else '45606e']*2,
                                        [bay.at(u, v, depth) for u, v in ((u0+i*w, z+.8), (u0+(i+1)*w, z+.8), (u0+(i+1)*w, z+h), (u0+i*w, z+h))])
        bay.panel(trim, 'aeb6b8', u0, u1-u0, z+.74, z+.86, depth+.08)
    for i in range(n+1):
        bay.panel(trim, 'b8bfc0', u0+i*w-.05, .1, z0, z1, depth+.1)


def small_windows(bay, u0, u1, n, floors, z0, step, color, size=1.45):
    """Grey stone wall with one square window per bay, set back in its reveal."""
    w = (u1-u0)/n
    bay.panel(stone, color, 0, u0, z0, z0+floors*step)
    bay.panel(stone, color, u1, bay.width-u1, z0, z0+floors*step)
    for f in range(floors):
        z = z0+f*step
        lo = z+1.0
        bay.panel(stone, color, u0, u1-u0, z, lo)
        bay.panel(stone, color, u0, u1-u0, lo+size, z+step)
        bay.panel(stone, '83878a', 0, bay.width, z-.03, z+.04, .02)
        for i in range(n):
            a, b = u0+(i+.5)*w-size/2, u0+(i+.5)*w+size/2
            bay.panel(stone, color, u0+i*w, a-u0-i*w, lo, lo+size)
            bay.panel(stone, color, b, u0+(i+1)*w-b, lo, lo+size)
            stone.face('74787a', [bay.at(a, lo+size, -.35), bay.at(b, lo+size, -.35), bay.at(b, lo+size), bay.at(a, lo+size)])
            stone.face('8d9192', [bay.at(a, lo, -.35), bay.at(a, lo+size, -.35), bay.at(a, lo+size), bay.at(a, lo)][::-1])
            stone.face('8d9192', [bay.at(b, lo, -.35), bay.at(b, lo+size, -.35), bay.at(b, lo+size), bay.at(b, lo)])
            stone.face('b6b8b4', [bay.at(a, lo), bay.at(b, lo), bay.at(b, lo, -.35), bay.at(a, lo, -.35)])
            lit = rng.random() < .15
            c = 'a59f88' if lit else rng.choice(['44545c', '4d5f68', '3d4c54'])
            (glow if lit else trim).face([c]*2+['36434a']*2, [bay.at(p, h, -.33) for p, h in ((a, lo), (b, lo), (b, lo+size), (a, lo+size))])


def finned(bay, u0, u1, n, floors, z0, step, deep=.8, color=WHITE):
    """Office front: glazing behind storey bands and tall white fins."""
    w = (u1-u0)/n
    for f in range(floors):
        z = z0+f*step
        bay.panel(stone, 'c9c8c1', u0, u1-u0, z-.35, z+.85, .1)
        stone.face('8f8f89', [bay.at(u0, z-.35), bay.at(u1, z-.35), bay.at(u1, z-.35, .1), bay.at(u0, z-.35, .1)])
        for i in range(n):
            lit = rng.random() < .16
            c = 'a8a28c' if lit else rng.choice(['50666f', '566d77', '4a5f69', '5d737b'])
            (glow if lit else trim).face([c]*2+['394a54']*2, [bay.at(p, h, -.2) for p, h in ((u0+i*w, z+.85), (u0+(i+1)*w, z+.85), (u0+(i+1)*w, z+step-.35), (u0+i*w, z+step-.35))])
            bay.panel(trim, 'aab1b2', u0+(i+.5)*w-.04, .08, z+.85, z+step-.35, -.16)
    top = z0+floors*step
    for i in range(n+1):
        u = u0+i*w-.16
        stone.face(color, [bay.at(u, z0, deep), bay.at(u+.32, z0, deep), bay.at(u+.32, top, deep), bay.at(u, top, deep)])
        stone.face('d2d1ca', [bay.at(u, z0, -.2), bay.at(u, z0, deep), bay.at(u, top, deep), bay.at(u, top, -.2)])
        stone.face('d2d1ca', [bay.at(u+.32, z0, deep), bay.at(u+.32, z0, -.2), bay.at(u+.32, top, -.2), bay.at(u+.32, top, deep)])


TOWER = (-20, 36.4, -12.4, 14.2)
DECK = F1+9*STEP


def slab():
    """Ten storeys. Lobby floor glazed, nine office storeys above."""
    x0, x1, y0, y1 = TOWER
    plan = box_plan(*TOWER)
    solid(stone, SAND, plan, FOOT, .1)
    south, east, north, west = bays(plan)
    for b in (west, east):
        small_windows(b, 1.6, b.width-1.6, 8, 10, .6, 3.79, GREY)
        b.panel(stone, '8b8e8d', 0, b.width, .1, .6, .05)
    for b in (south, north):
        a, e = 1.5, b.width-1.5
        finned(b, a, e, 19, 9, F1, STEP)
        for u in (0, e):
            b.ledge(stone, GREY, u, 1.5, .1, DECK, .3)
        # Lobby: set back glass between stone piers under a deep white band.
        curtain(b, a, e, .1, F1-.6, 5, 1.8, -1.2, .3)
        b.ledge(stone, WHITE, a, e-a, F1-.6, F1-.1, .8)
        stone.face('96948c', [b.at(a, F1-.6, -1.2), b.at(e, F1-.6, -1.2), b.at(e, F1-.6), b.at(a, F1-.6)])
        for i in range(10):
            b.ledge(stone, SAND, a+(e-a-1)*i/9, 1, .1, F1-.6, .3)
    stone.face('5d7a63', [(*p, DECK) for p in plan])


def crown():
    """Parapet, open beams over the sunken deck, coolers and a roof garden."""
    x0, x1, y0, y1 = TOWER
    top = DECK+4.2
    for b in bays(box_plan(*TOWER)):
        b.panel(stone, WHITE if b.width > 40 else GREY, 0, b.width, DECK, top, .3 if b.width > 40 else 0)
        f = Bay(b.at(b.width, 0, -.6)[:2], b.at(0, 0, -.6)[:2])
        f.panel(stone, '9fa29f', .6, f.width-1.2, DECK, top)
        stone.face(WHITE, [b.at(0, top, .3), b.at(b.width, top, .3), b.at(b.width-.6, top, -.6), b.at(.6, top, -.6)])
        if b.width > 40:
            b.panel(glow, 'e4dcc2', 1, b.width-2, DECK-.12, DECK-.02, .32)
    # Beams: one along the slab, four across the south half, one near the east end.
    beam = lambda a, b, c, d: stone.box('d9d8d1', (a+b)/2, (c+d)/2, b-a, d-c, top-.9, top)
    ym = 2
    beam(x0+.5, x1-.5, ym-.35, ym+.35)
    beam(x0+5, x0+5.7, y0+.5, y1-.5)
    beam(x1-6, x1-5.3, y0+.5, y1-.5)
    for x in (-1, 9.5, 19.5):
        beam(x, x+.5, y0+.5, ym-.3)
    for x in (x0+.8, x0+5.3, 9.7, 20, x1-5.6, x1-.8):
        stone.box('c9c8c1', x, ym, .7, .7, DECK, top-.9)
    for y in range(8):                       # brackets of the east end bay
        stone.box('d9d8d1', x1-3, y0+2.4+y*3.1, 5, .4, top-.6, top-.1)
    for x in (-6.5, 3.8, 14, 24):            # fan coolers
        trim.box('b9c0c0', x, -5.2, 4.6, 4.6, DECK, DECK+2.6)
        ring = [(x+1.7*cos(2*pi*k/12), -5.2+1.7*sin(2*pi*k/12)) for k in range(12)]
        solid(trim, 'e3e6e4', ring, DECK+2.6, DECK+3.1)
        solid(trim, '3d464a', [(x+(p-x)*.7, -5.2+(q+5.2)*.7) for p, q in ring], DECK+3.1, DECK+3.14)
    solid(stone, '6d8354', box_plan(4, 28, 4.5, 13), DECK, DECK+.5)
    solid(stone, '9a8f74', [(9, 6), (22, 7), (21, 11), (10, 9.5)], DECK+.5, DECK+.62)
    stone.box('c4c5bf', -3, 8, 9, 9, DECK, DECK+3.4)
    for y in (6, 8.4, 11):
        trim.box('dadedd', 1.8, y, 1.7, 1.8, DECK, DECK+1.9)
    trim.box('b5bbbb', 30, 9, .2, .2, DECK, top+1.6)


def doors(bay, u, wide=13):
    """Canopy, glazed porch and four pairs of doors."""
    bay.ledge(stone, WHITE, u-wide/2, wide, 4.0, 4.55, 5.2)
    bay.ledge(glow, 'f0e6c8', u-wide/2+.6, wide-1.2, 3.95, 3.99, 4.6)
    for e in (-wide/2+.7, wide/2-1.2):
        x, y = bay.at(u+e+.25, 0, 4.6)[:2]
        stone.box(SAND, x, y, .55, .55, -.4, 4)
    for k in range(4):
        a = u-5.2+2.65*k
        bay.ledge(trim, FRAME, a, 2.45, .1, 3.0, -.9)
        for e in (.08, 1.27):
            bay.panel(trim, '7d98a3', a+e, 1.1, .2, 2.75, -.86)
            bay.panel(trim, 'd6d9d7', a+(1.05 if e < 1 else 1.35), .05, 1.0, 1.9, -.82)
        bay.panel(glow, 'e9ddba', a, 2.45, 3.02, 3.2, -.86)


def entrances():
    south, _, north, _ = bays(box_plan(*TOWER))
    doors(south, 28.2)
    doors(north, 28.2)
    solid(stone, 'aaa598', box_plan(-1, 17.4, -19, -12.4), FOOT, .1)
    solid(stone, 'aaa598', box_plan(-1, 17.4, 14.2, 21), FOOT, .1)
    for k in range(4):
        stone.box('b8b2a4', 8.2, -19.2-.4*k, 18.4, .42, FOOT, -.05-.17*k)
    for k in range(20):
        stone.box(('b8b2a4', 'aea899')[k % 2], 8.2, 21.2+.36*k, 18.4, .38, FOOT, .1-.17*(k+1))


def council():
    """West house: main body, porch, rear bay, sloped rear roof and pyramid."""
    top = 18
    x0, x1, y0, y1 = -86.5, -47.4, -26, 13.2
    plan = box_plan(x0, x1, y0, y1)
    solid(stone, SAND, plan, FOOT, .1)
    south, east, north, west = bays(plan)
    small_windows(west, 1.6, west.width-1.6, 10, 4, .6, 4.35, GREY, 1.6)
    small_windows(north, 1.6, north.width-1.6, 10, 4, .6, 4.35, GREY, 1.6)
    small_windows(east, 1.6, east.width-1.6, 10, 4, .6, 4.35, GREY, 1.6)
    finned(south, 1.5, south.width-1.5, 13, 4, .3, 4.35, .7)
    for b in (south, east, north, west):
        b.panel(stone, '8b8e8d', 0, b.width, .1, .6, .05)
    for u in (0, south.width-1.5):
        south.ledge(stone, GREY, u, 1.5, .1, top, .2)
    flat_roof(plan, top, 1.1, 'a9aeae', GREY)
    # Rear bay and porch bay seen in the outline.
    for q, h in ((box_plan(-77, -56, 13.2, 16.5), 14), (box_plan(-76.5, -57.2, -31.6, -26), 12)):
        solid(stone, SAND, q, FOOT, .1)
        for k, b in enumerate(bays(q)):
            curtain(b, 0, b.width, .1, h, 4.2, 2.4, 0, .2)
        flat_roof(q, h, .9, ROOF, WHITE)
    # Slate coloured rear roof in three pitched sheets.
    a, b, c = 13.8, 3.6, top+1
    x2 = -79
    stone.face('7f878a', [(x2, b, c+3), (x1-.4, b, c+3), (x1-.4, a, c), (x2, a, c)])
    stone.face('a4a8a6', [(x2, b, c-1), (x2, b, c+3), (x2, a, c)])
    stone.face('a4a8a6', [(x1-.4, a, c), (x1-.4, b, c+3), (x1-.4, b, c-1)])
    stone.face('b5b8b5', [(x2, b, c-1), (x1-.4, b, c-1), (x1-.4, b, c+3), (x2, b, c+3)])
    for k in range(1, 16):
        x = x2+(x1-x2)*k/16
        stone.face('6c7477', [(x, b, c+3.03), (x+.1, b, c+3.03), (x+.1, a, c+.03), (x, a, c+.03)])
    # Square drum with the eight sided pyramid over the chamber.
    cx, cy, r = -67, -7.2, 10.9
    solid(stone, 'c3c6c2', box_plan(cx-10.6, cx+10.6, cy-10.6, cy+10.2), top, top+2.2)
    ring = [(cx+r*cos(pi/8+k*pi/4), cy+r*sin(pi/8+k*pi/4)) for k in range(8)]
    solid(trim, '50626b', [(cx+(x-cx)*.95, cy+(y-cy)*.95) for x, y in ring], top+2.2, top+3.6)
    for k in range(8):
        (a, b), (c, d) = ring[k-1], ring[k]
        z = top+3.6
        for t0, t1 in ((0, .34), (.34, .68), (.68, 1)):
            m = lambda p, q, t: (p+(cx-p)*t, q+(cy-q)*t, z+5.4*t)
            q = [m(a, b, t0), m(c, d, t0), m(c, d, t1), m(a, b, t1)]
            trim.face(('5c604c', '656955', '595d4a')[(k+int(t0*3)) % 3], q if t1 < 1 else q[:3])
        stone.face('8b8c78', [(a, b, z-.35), (c, d, z-.35), (c, d, z), (a, b, z)])
        h = [(a, b, z+.05), (cx, cy, z+5.5)]
        n = (-(b-cy)/r*.12, (a-cx)/r*.12)
        trim.face('8a8d78', [(a-n[0], b-n[1], z+.08), (cx-n[0], cy-n[1], z+5.5), (cx+n[0], cy+n[1], z+5.5), (a+n[0], b+n[1], z+.08)][::-1])
    # White open frames behind the south parapet.
    for y in (-19.4, -24.6):
        stone.box(WHITE, -66.4, y, 25, .5, top+1.5, top+2.2)
    for k in range(9):
        stone.box(WHITE, -78.4+3*k, -22, .45, 5, top+1.5, top+2.1)
        for y in (-19.4, -24.6):
            if k % 2 == 0:
                stone.box(WHITE, -78.4+3*k, y, .4, .4, top, top+1.5)
    south.ledge(stone, WHITE, 6, 27, 3.5, 4.1, 7.6)
    for x in (-78, -71, -63, -56):
        stone.box(SAND, x, -33, .7, .7, -.4, 3.5)
        glow.box('f0e6c8', x+3, -30.5, .5, .5, 3.44, 3.5)
    # Low glazed passage along the plaza side.
    low = box_plan(-47.4, -39, -20, 12)
    solid(stone, SAND, low, FOOT, .1)
    for k, b in enumerate(bays(low)):
        if k != 3:
            curtain(b, 0, b.width, .1, 4.4, 4.4, 2, 0, .3)
    flat_roof(low, 4.4, .4, '6c8a88', WHITE)


def east_wing():
    plan = box_plan(42.3, 81.8, -18.9, 6.4)
    top = .1+4.2*3
    solid(stone, SAND, plan, FOOT, -3.4)
    for b in bays(plan):
        pierced(b, 0, b.width, 1, -3.6, 3.7, 3.4, SAND)
        pierced(b, 0, b.width, 3, .1, 4.2, 3.4, CREAM)
    flat_roof(plan, top, 1, 'b9bdbc', WHITE)
    # Green sheet metal hip, ridge along the wing.
    x0, x1, y0, y1, z = 47.5, 79, -15, 5, top+.7
    a, b, m, r = x0+9.5, x1-9.5, -5, z+3.4
    sheets = [([(x0, y0), (x1, y0), (b, m), (a, m)], '7f9f84'), ([(x1, y1), (x0, y1), (a, m), (b, m)], '6b8a70'),
              ([(x0, y1), (x0, y0), (a, m)], '8aa88e'), ([(x1, y0), (x1, y1), (b, m)], '6b8a70')]
    for q, c in sheets:
        stone.face(c, [(*p, z if i < 2 else r) for i, p in enumerate(q)])
    for k in range(1, 11):
        x = x0+(x1-x0)*k/11
        t = min(1, (x-x0)/9.5, (x1-x)/9.5)
        for y, s in ((y0, 1), (y1, -1)):
            q = [(x, y, z+.04), (x+.1, y, z+.04), (x+.1, y+(m-y)*t, z+3.4*t+.04), (x, y+(m-y)*t, z+3.4*t+.04)]
            stone.face('567059', q[::s])
    for b in bays(box_plan(x0, x1, y0, y1)):
        b.panel(stone, 'd9dad4', 0, b.width, top, z)
    # Porch with a white canopy at the south west corner, tail to the south east.
    solid(stone, WHITE, box_plan(43, 64, -24.6, -18.9), 4, 4.7, bottom=True)
    for x in (44.5, 50.5, 56.5, 62.5):
        stone.box(SAND, x, -23.8, .6, .6, FOOT, 4)
        glow.box('f0e6c8', x+1.6, -21.6, .5, .5, 3.94, 4)
    tail = box_plan(65.6, 75.7, -27.5, -18.9)
    solid(stone, SAND, tail, FOOT, .1)
    for b in bays(tail):
        curtain(b, 0, b.width, .1, 8.4, 4.2, 2.4, 0, .22)
    flat_roof(tail, 8.4, .9, ROOF, WHITE)
    # Glazed corridor joining the slab and the wing.
    link = box_plan(36.4, 42.3, -9, 10)
    solid(stone, SAND, link, FOOT, .1)
    for k, b in enumerate(bays(link)):
        if k % 2 == 0:
            curtain(b, 0, b.width, .1, 8.5, 4.2, 2, 0, .22)
    flat_roof(link, 8.5, .8, ROOF, WHITE)


def pergola():
    """White posts and beams between the plaza trees and the square, stepped with the ground."""
    for x0, x1, y in ((-36, 4, -31), (6, 42, -31.4)):
        n = round((x1-x0)/4)
        ground = lambda x: -4.2+2.6*(x+36)/44 if x < 8 else -1.6-3.8*(x-8)/34
        for k in range(n+1):
            x = x0+(x1-x0)*k/n
            z = ground(x)
            for d in (0, 2.6):
                stone.box(WHITE, x, y+d, .35, .35, z-1.2, z+3.1)
            stone.box(WHITE, x, y+1.3, .3, 3.8, z+3.35, z+3.65)
            if k == n:
                break
            w = (x1-x0)/n
            q = ground(x+w)
            for d in (0, 2.6):
                for a, b, e in ((-.15, -.15, 1), (.15, .15, -1)):
                    p = [(x, y+d+a, z+3.05), (x+w, y+d+b, q+3.05), (x+w, y+d+b, q+3.37), (x, y+d+a, z+3.37)]
                    stone.face('dddcd5', p[::e])
                stone.face(WHITE, [(x, y+d-.15, z+3.37), (x+w, y+d-.15, q+3.37), (x+w, y+d+.15, q+3.37), (x, y+d+.15, z+3.37)])
            for t in (.33, .67):
                stone.box('d5d4cd', x+w*t, y+1.3, .14, 3.4, z+(q-z)*t+3.6, z+(q-z)*t+3.78)


def settle(part, dz):
    """Build one house and lower it to its own ground level."""
    marks = [len(m.vertices) for m in (stone, trim, glow)]
    part()
    for m, k in zip((stone, trim, glow), marks):
        m.vertices[k:] = [(x, y, z+dz) for x, y, z in m.vertices[k:]]


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Pale stone', .8, 0)
    trim = Finish('Glass and aluminium', .34, .2)
    glow = Finish('Office and lobby glow', .4, .05, (.75, .62, .42))
    slab()
    crown()
    entrances()
    settle(council, -5.6)
    settle(east_wing, -3)
    pergola()
    for m in (stone, trim, glow):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
