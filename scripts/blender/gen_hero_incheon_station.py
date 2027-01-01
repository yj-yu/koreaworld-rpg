"""Incheon station house of 1960, the west end of line 1.

Metres in the frame of the house: +X north along the front, -Y east to the
square. The whole model is turned into the map frame at the end, so x is east
and y north in the file. Plan, wings and turn follow the map outline and a
satellite picture, the front and its present colours follow photographs.
Heights, the platform side and the south wing are partly estimates.
"""
from math import cos, pi, radians, sin

import bpy

from civic_block_kit import Bay, Block, bays, rect, shade, solid

TURN = radians(83.1)
WALL, FOOT, EDGE, GREY, FRAME = 'cdbfae', 'a89c8e', 'c2b2a1', '8b918f', 'd3d4cf'
F = .8                      # floor above the ground at the origin
DEEP = -2.2
SOUTH, NORTH, FRONT, BACK = -12.8, 14.75, -6.17, 4.85
TINT = ['5f8f84', '6b9a8d', '55857c', '78a598']      # greenish sun film of the upper lights
# Ground along the front, from the terrain grid of the game.
GROUND = [(-33, .35), (-28, .1), (-23, -.05), (-15, -.1), (-9, -.1), (-4, 0), (1, .15), (6, .45), (11, .85), (16, 1.35), (27, 2.6)]


def ground(x):
    for (a, p), (b, q) in zip(GROUND, GROUND[1:]):
        if x <= b:
            return p+(q-p)*max(0, x-a)/(b-a)
    return GROUND[-1][1]


def window(b, bay, x, w, lo, hi, d=.16, wall=WALL, frame=FRAME, cross=1, lit=.35, rail=.5):
    """Set back sash. The wall around it is drawn by the caller."""
    b.reveal(bay, x, w, lo, hi, d, wall)
    b.pane(bay, x, w, lo, hi, -d, lit, .3)
    for u in (x, x+w-.07):
        bay.panel(b.skin, frame, u, .07, lo, hi, -d+.04)
    for z in (lo, hi-.07, lo+(hi-lo)*rail):
        bay.panel(b.skin, frame, x, w, z, z+.07, -d+.04)
    for k in range(1, cross+1):
        bay.panel(b.skin, frame, x+w*k/(cross+1)-.03, .06, lo, hi, -d+.045)


def wall(b, bay, lo, hi, holes, color=WALL):
    """Plaster around a list of openings x, w, bottom, top, in order of x."""
    u = 0
    for x, w, z0, z1 in holes:
        bay.panel(b.skin, [shade(color, .9)]*2+[color]*2, u, x-u, lo, hi)
        bay.panel(b.skin, shade(color, .95), x, w, lo, z0)
        bay.panel(b.skin, color, x, w, z1, hi)
        u = x+w
    bay.panel(b.skin, [shade(color, .9)]*2+[color]*2, u, bay.width-u, lo, hi)


def pipe(b, bay, x, lo, hi):
    bay.ledge(b.skin, 'c3c6c4', x-.06, .12, lo, hi-.1, .16)
    bay.ledge(b.skin, 'd2d5d3', x-.16, .32, hi-.32, hi-.04, .3)
    for z in (lo+.4, (lo+hi)/2, hi-1):
        bay.ledge(b.skin, '8a8f8c', x-.09, .18, z, z+.06, .17)


def door(b, bay, x, w, lo, hi, d=.3):
    """Steel door pair with a transom and the low bars of the photographs."""
    b.reveal(bay, x, w, lo, hi, d, WALL)
    bay.panel(b.lamp, ['8d8a7c']*2+['b9b29a']*2, x, w, lo, hi, -d)
    for u in (x, x+w/2-.05, x+w-.1):
        bay.panel(b.skin, '8f9694', u, .1, lo, hi, -d+.05)
    for z, h in ((lo, .12), (lo+2.25, .1), (hi-.1, .1)):
        bay.panel(b.skin, '8f9694', x, w, z, z+h, -d+.05)
    for k in range(1, 12):
        if k != 6:
            bay.panel(b.skin, '55605f', x+w*k/12-.015, .03, lo+.1, lo+1.0, -d+.09)
    bay.panel(b.skin, '55605f', x, w, lo+1.0, lo+1.05, -d+.1)
    for s in (-1, 1):
        bay.ledge(b.skin, 'c9cdca', x+w/2+s*.17-.02, .04, lo+1.0, lo+1.6, -d+.12)
    # Threshold.
    bay.ledge(b.skin, 'a9a69c', x-.1, w+.2, lo-.12, lo+.03, .25)


def corrugated(b, x0, x1, y0, y1, ridge, eave, rise, color=GREY, step=.62):
    """Low gable of ribbed sheet, ridge along X at y = ridge."""
    sk = b.skin
    top = eave+rise
    n = round((x1-x0)/step)
    for i in range(n):
        a, c = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        m = a+(c-a)*.72
        for (u, v, up, lo, k) in ((a, m, 0, 0, 1), (m, c, .05, .05, 1.14)):
            col = shade(color, k*(.97+.06*b.rng.random()))
            sk.face(col, [(u, y0, eave+up), (v, y0, eave+up), (v, ridge, top+up), (u, ridge, top+up)])
            sk.face(col, [(u, ridge, top+up), (v, ridge, top+up), (v, y1, eave+up), (u, y1, eave+up)])
    for x, s in ((x0, -1), (x1, 1)):
        q = [(x, y0, eave-.4), (x, y1, eave-.4), (x, y1, eave), (x, ridge, top), (x, y0, eave)]
        sk.face(EDGE, q if s > 0 else q[::-1])
    solid(sk, shade(color, .85), rect((x0+x1)/2, ridge, x1-x0, .4), top, top+.1)


def fascia(b, plan, z, h, out, color=EDGE, soffit=True):
    """Deep painted edge of the roof, standing out from the wall."""
    e = bays(plan)
    n = len(plan)
    ring = []
    for i in range(n):
        p, q = e[i-1].out, e[i].out
        ring.append((plan[i][0]+(p.x+q.x)*out, plan[i][1]+(p.y+q.y)*out))
    for i in range(n):
        j = (i+1) % n
        bay = Bay(ring[i], ring[j])
        bay.panel(b.skin, [shade(color, .88)]*2+[color]*2, 0, bay.width, z, z+h-.1)
        bay.panel(b.skin, shade(color, 1.1), 0, bay.width, z+h-.1, z+h, .04)
        b.skin.face(shade(color, 1.1), [bay.at(0, z+h, .04), bay.at(bay.width, z+h, .04), (*plan[j], z+h), (*plan[i], z+h)])
        if soffit:
            b.skin.face(shade(color, .6), [(*ring[i], z), (*plan[i], z), (*plan[j], z), (*ring[j], z)])


def main_block(b):
    sk = b.skin
    plan = [(SOUTH, FRONT), (NORTH, FRONT), (NORTH, BACK), (SOUTH, BACK)]
    south, east = Bay(plan[3], plan[0]), Bay(plan[0], plan[1])
    north, west = Bay(plan[1], plan[2]), Bay(plan[2], plan[3])
    eave = F+6.65
    x0, m = 3.2, 2.806
    # Ground floor of the front: d door, w window, b blank wall.
    holes = []
    for k, kind in enumerate('dwwddbnn'):
        x = x0+k*m
        if kind == 'd':
            holes.append((x+.32, m-.62, F, F+3.05))
        elif kind == 'w':
            holes.append((x+.22, m-.44, F+1.35, F+3.0))
        elif kind == 'n':
            holes.append((x+.55, 1.7, F, F+2.95))
    wall(b, east, DEEP, F+3.55, holes)
    for (x, w, lo, hi), kind in zip(holes, 'dwwddnn'):
        if kind in 'dn':
            door(b, east, x, w, lo, hi)
            continue
        window(b, east, x, w, lo, hi, .2, frame='d3d4cf', rail=.68)
        east.ledge(sk, shade(WALL, 1.05), x-.08, w+.16, lo-.1, lo, .1)
        for i in range(1, 9):
            east.panel(sk, '707874', x+w*i/9-.012, .025, lo, hi, -.03)
    # One blue board over the street doors, left without lettering.
    x = x0+3*m
    east.ledge(sk, '3a4046', x+.02, 2*m-.04, F+2.5, F+3.14, .22)
    east.panel(b.lamp, '27508f', x+.08, 2*m-.16, F+2.56, F+3.08, .24)
    # The thin awning runs over all eight bays.
    a, w = x0-.75, 8*m+1.5
    east.ledge(sk, EDGE, a, w, F+3.3, F+3.44, 1.0)
    east.panel(sk, shade(EDGE, 1.12), a, w, F+3.38, F+3.45, 1.02)
    for k in range(9):
        east.ledge(sk, shade(EDGE, .75), x0+k*m-.05, .1, F+3.18, F+3.3, .85)
    # Upper strip: three narrow lights in each bay between projecting fins.
    z0, z1, s0, s1 = F+3.62, F+6.3, x0, x0+8*m
    wall(b, east, F+3.55, eave, [(s0, s1-s0, z0, z1)])
    b.reveal(east, s0, s1-s0, z0, z1, .3, WALL)
    for k in range(8):
        for i in range(3):
            x = s0+k*m+(m-.5)/3*i+.25
            w = (m-.5)/3
            east.panel(sk, shade(WALL, .93), x, w, z0, z0+.68, -.24)
            east.panel(b.lamp if b.rng.random() < .4 else b.glass, [b.rng.choice(TINT)]*2+['a3c4b8']*2, x, w, z0+.68, z1, -.24)
            for z in (z0+.66, z0+1.45, z1-.07):
                east.panel(sk, FRAME, x, w, z, z+.07, -.2)
            if i:
                east.ledge(sk, shade(WALL, 1.03), x-.075, .15, z0, z1, .1)
                east.panel(sk, shade(WALL, .8), x-.075, .15, z0, z1, -.23)
        for x in [s0+k*m]:
            east.panel(sk, WALL, max(s0, x-.25), .5 if k else .25, z0, z1, -.06)
            for u, t in ((x+.25, 1), (x-.25, -1)):
                if u > s0:
                    q = [east.at(u, z0, -.3), east.at(u, z0, .0), east.at(u, z1, .0), east.at(u, z1, -.3)]
                    sk.face(shade(WALL, .8), q[::-1] if t > 0 else q)
    east.panel(sk, WALL, s1-.25, .25, z0, z1, -.06)
    # Raised surround of the strip and the joint between the storeys.
    for z in (z0-.14, z1):
        east.ledge(sk, shade(WALL, 1.05), s0-.14, s1-s0+.28, z, z+.14, .14)
    for x in (s0-.14, s1):
        east.ledge(sk, shade(WALL, 1.05), x, .14, z0, z1, .14)
    east.panel(sk, shade(WALL, .72), 0, east.width, F+3.52, F+3.555, .012)
    for x in (.25, s0+m, s0+3*m, s0+5*m, s0+7*m, east.width-.22):
        pipe(b, east, x, F+.05, eave)
    # Side walls.
    wall(b, south, DEEP, eave, [(4.6, 1.5, F+4.1, F+5.5)])
    window(b, south, 4.6, 1.5, F+4.1, F+5.5)
    wall(b, north, DEEP, eave, [(4, 1.8, F+4.3, F+5.9), (7.4, 1.8, F+4.3, F+5.9)])
    for x in (4, 7.4):
        window(b, north, x, 1.8, F+4.3, F+5.9)
    # Platform side: gates to the trains under five tall lights.
    lows, tops = [], []
    for k in range(8):
        x = 1.4+k*3.15
        lows.append((x, 2.3, F, F+2.6) if k in (2, 3, 5) else (x, 2.0, F+1.1, F+2.5))
        for i in range(3):
            tops.append((x+i*.78, .56, F+4.2, F+6.1))
    wall(b, west, DEEP, F+3.5, lows)
    wall(b, west, F+3.5, eave, tops)
    for x, w, lo, hi in lows:
        if lo == F:
            door(b, west, x, w, lo, hi)
        else:
            window(b, west, x, w, lo, hi, cross=1)
    for x, w, lo, hi in tops:
        window(b, west, x, w, lo, hi, cross=0)
    west.ledge(sk, EDGE, .6, west.width-1.2, F+3.1, F+3.28, 1.7)
    for k in range(8):
        west.ledge(sk, shade(EDGE, .8), 1.05+k*3.6, .1, F+2.94, F+3.1, 1.5)
    for x in (4.2, 13, 22.5):
        pipe(b, west, x, F, eave)
        west.ledge(sk, 'd7d8d3', x+.5, .9, F+3.9, F+4.5, .4)
        west.panel(sk, '4d5455', x+.56, .5, F+3.96, F+4.44, .41)
    b.foot(plan, DEEP, F+.32, FOOT)
    fascia(b, plan, eave, .72, .3)
    corrugated(b, SOUTH-.1, NORTH+.1, FRONT-.1, BACK+.1, -2.4, eave+.7, .75)
    for x in (-8, 0, 8):
        sk.box('b7bcb9', x, .6, .5, .5, eave+1, eave+1.95)
        sk.box('9da3a0', x, .6, .8, .8, eave+1.95, eave+2.05)
    # Name board on its steel stand, no lettering.
    top = eave+1.0
    for x in (-15.9, -12.0):
        sk.box('55595a', x, -2.6, .16, .16, top-2.4, top+.5)
        sk.box('55595a', x, -1.3, .12, .12, top-2.4, top+1.5)
        sk.face('55595a', [(x-.05, -2.55, top+1.9), (x+.05, -2.55, top+1.9), (x+.05, -1.3, top-.2), (x-.05, -1.3, top-.2)][::-1])
    sk.box('43474a', -13.95, -2.6, 5.4, .42, top+.45, top+2.6)
    b.lamp.box('3f8fc4', -13.95, -2.84, 4.9, .1, top+1.0, top+3.05)
    b.skin.box('43474a', -13.95, -2.6, 5.0, .4, top+2.6, top+3.1)
    # Three flagpoles in front of the middle bays.
    for i in range(3):
        x = SOUTH+x0+(3.25+i*.95)*m
        y = FRONT-1.25
        sk.box('8f9492', x, y, .3, .3, F-.4, F+.5)
        sk.box('d2d6d5', x, y, .09, .09, F+.5, F+9.6-.3*abs(i-1))
        sk.box('c8b06a', x, y, .16, .16, F+9.6-.3*abs(i-1), F+9.76-.3*abs(i-1))
        sk.box('9a9f9d', x, FRONT-.6, .06, 1.3, F+3.5, F+3.58)


def south_wing(b):
    """Stair head of two floors, then the low wing with its shed roof."""
    sk = b.skin
    x1, y0, y1 = SOUTH, -2.98, BACK
    eave = F+5.55
    plan = [(x1-4.9, y0-.02), (x1, y0-.02), (x1, y1), (x1-4.9, y1)]
    front, back, side = Bay(plan[0], plan[1]), Bay(plan[2], plan[3]), Bay(plan[3], plan[0])
    wall(b, front, DEEP, eave, [(1.6, 1.9, F+3.75, F+5.15)])
    window(b, front, 1.6, 1.9, F+3.75, F+5.15, cross=2, rail=.62)
    front.ledge(sk, EDGE, 1.4, 2.3, F+5.2, F+5.28, .4)
    front.ledge(sk, '9a8f83', 2.6, 1.0, F, F+2.1, .05)
    for bay, hole in ((back, (1.4, 1.8, F+3.6, F+4.9)), (side, (3, 1.4, F+3.75, F+5.0))):
        wall(b, bay, DEEP, eave, [hole])
        window(b, bay, *hole)
    fascia(b, plan, eave, .5, .28)
    sk.face('8d918e', [(*p, eave+.46) for p in plan])
    x0 = -31.7
    low = F+2.75
    plan = [(x0, y0), (x1-4.9, y0), (x1-4.9, y1), (x0, y1)]
    front, back, side = Bay(plan[0], plan[1]), Bay(plan[2], plan[3]), Bay(plan[3], plan[0])
    holes = [(.7, 1.6, F+1.55, F+2.35), (3.0, 1.0, F, F+2.2), (6.3, 1.1, F, F+2.2), (8.6, 1.4, F+1.3, F+2.3), (11.4, 1.6, F+1.3, F+2.3)]
    wall(b, front, DEEP, low, holes)
    for x, w, lo, hi in holes:
        if lo > F:
            window(b, front, x, w, lo, hi)
        else:
            b.reveal(front, x, w, lo, hi, .25, WALL)
            front.panel(sk, '6d7a76', x, w, lo, hi, -.25)
            front.panel(b.glass, '4c5c62', x+.2, w-.4, lo+1.2, hi-.25, -.24)
        front.ledge(sk, '7d8a86', x-.15, w+.3, hi+.08, hi+.15, .5)
    front.panel(b.lamp, '5d9ac0', 4.25, 1.8, F+.7, F+2.1, .03)
    holes = [(1+k*2.6, 1.6, F+1.1, F+2.3) for k in range(5)]
    wall(b, back, DEEP, low, holes)
    for h in holes:
        window(b, back, *h)
    wall(b, side, DEEP, low, [(3, 1.8, F+1.1, F+2.3)])
    window(b, side, 3, 1.8, F+1.1, F+2.3)
    b.foot(plan, DEEP, F+.25, FOOT)
    fascia(b, plan, low, .5, .32)
    corrugated(b, x0-.1, x1-5.1, y0-.1, y1+.1, y0+3.2, low+.45, .62, '7f8785')
    for x in (x0+.3, x0+7.8, x1-5.2):
        pipe(b, front, x-x0, F, low)


def north_link(b):
    """Lower range toward the newer line."""
    sk = b.skin
    x0, x1, y0, y1 = NORTH, 25.6, -2.91, BACK
    plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    low = F+3.35
    front, side, back = Bay(plan[0], plan[1]), Bay(plan[1], plan[2]), Bay(plan[2], plan[3])
    holes = [(1+k*2.5, 1.7, F+1.9, F+2.9) for k in range(4)]
    for bay, h in ((front, holes), (back, holes), (side, [(3, 1.7, F+2.2, F+3.0)])):
        wall(b, bay, DEEP, low, h)
        for q in h:
            window(b, bay, *q)
    fascia(b, plan, low, .45, .28)
    sk.face('8d918e', [(*p, low+.4) for p in plan])
    for x in (18, 21.5):
        sk.box('b4b9b7', x, 1, 1.3, .8, low+.4, low+1.5)
        sk.box('525a5c', x, .56, .9, .06, low+.55, low+1.35)


def engine(b):
    """Granite memorial of the first railway, reduced to the masses of a small
    tank engine on a ballast bed, without inscription."""
    sk, x, y, z = b.skin, 7.1, -12.7, .85
    G = 'aeaaa4'

    def drum(px, py, r, a, c, axis, n=12, color=G):
        ring = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for i in range(n)]
        if axis == 'x':
            at = lambda t, u, v: (px+t, py+u, u*0+v)
        elif axis == 'y':
            at = lambda t, u, v: (px-u, py+t, v)
        else:
            at = lambda t, u, v: (px+u, py+v, t)
        h = 0 if axis == 'z' else zc
        pts = [[at(t, u, v+h) for u, v in ring] for t in (a, c)]
        for i in range(n):
            k = (i+1) % n
            sk.face(shade(color, 1 if i % 2 else .96), [pts[0][i], pts[0][k], pts[1][k], pts[1][i]])
        sk.face(color, pts[1])
        sk.face(color, pts[0][::-1])
    sk.box('8d857b', x, y, 9.2, 3.6, z-1.5, z+.12)
    for k in range(40):
        u, v = b.rng.uniform(-4.4, 4.4), b.rng.choice((-1, 1))*b.rng.uniform(1.15, 1.65)
        sk.box(shade('978d81', b.rng.uniform(.8, 1.15)), x+u, y+v, .34, .28, z, z+.12+b.rng.uniform(.06, .16))
    for v in (-.75, .75):
        sk.box('8c5a48', x, y+v, 9, .12, z+.1, z+.28)
    sk.box(G, x, y, 6.6, 1.9, z+.95, z+1.15)
    sk.box(shade(G, .8), x, y, 6.0, 1.1, z+.2, z+.95)
    sk.box(G, x+.25, y, 2.9, 1.8, z+1.15, z+2.3)
    sk.box(shade(G, 1.04), x-2.35, y, 1.7, 1.8, z+1.15, z+3.0)
    sk.box(G, x-2.35, y, 1.95, 2.0, z+3.0, z+3.12)
    for f in (-1, 1):
        sk.box(shade(G, .82), x-2.35, y+f*.9, .7, .06, z+1.95, z+2.75)
        zc = z+.6
        for u in (-1.9, .0, 1.35):
            drum(x+u, y+f*.95, .5, -.1, .1, 'y', 14)
            drum(x+u, y+f*1.07, .13, -.05, .05, 'y', 8, shade(G, .85))
        zc = z+.42
        drum(x+2.9, y+f*.95, .33, -.1, .1, 'y', 12)
        sk.box(shade(G, .9), x-.25, y+f*1.1, 3.6, .07, z+.52, z+.62)
        sk.box(G, x+2.2, y+f*.98, .75, .36, z+.62, z+1.08)
    zc = z+1.85
    drum(x+.4, y, .66, 0, 2.5, 'x', 14)
    for u, r, h in ((-.9, .22, 2.75), (-.2, .3, 2.85), (.75, .28, 2.8)):
        drum(x+u, y, r, z+2.2, z+h, 'z', 10)
    drum(x+2.2, y, .17, z+2.3, z+3.45, 'z', 10)
    drum(x+2.2, y, .23, z+3.45, z+3.62, 'z', 10)


def square(b):
    """Brick paving that rises from the street to the door sills."""
    xs = [-31.7, -26, -20, -12.8, -8, -4, 1, 6, 10.5, 14.75]
    y1 = -14.5
    planes = []
    for a, c in zip(xs, xs[1:]):
        y0 = FRONT
        near = [max(F, ground(x)+.03) for x in (a, c)]
        far = [ground(x)+.07 for x in (a, c)]
        n, k = 6, max(2, round((c-a)/1.6))
        for i in range(k):
            for j in range(n):
                q = []
                for u, v in ((i, j+1), (i+1, j+1), (i+1, j), (i, j)):
                    s, t = u/k, v/n
                    z = (near[0]*(1-s)+near[1]*s)*(1-t)+(far[0]*(1-s)+far[1]*s)*t
                    q.append((a+(c-a)*s, y0+(y1-y0)*t, z))
                b.skin.face(shade('8f6257', .95+.1*b.rng.random()), q)
        planes.append((a, c, y0, y1, near, far))
        if a < SOUTH:
            b.skin.face('8f6257', [(a, y0, near[0]), (c, y0, near[1]), (c, -2.98, near[1]), (a, -2.98, near[0])])
            planes.append((a, c, -2.98, y0, near, near))
        b.skin.face('8a867d', [(a, y1, far[0]-1.2), (c, y1, far[1]-1.2), (c, y1, far[1]), (a, y1, far[0])])
    for x, f in ((xs[0], -1), (xs[-1], 1)):
        p, q = (max(F, ground(x)+.03), ground(x)+.07)
        e = [(x, y1, q-1.2), (x, FRONT, p-2.2), (x, FRONT, p), (x, y1, q)]
        b.skin.face('8a867d', e if f > 0 else e[::-1])
    b.skin.face('8a867d', [(xs[0], -2.98, -1.4), (xs[0], FRONT, -1.4), (xs[0], FRONT, F), (xs[0], -2.98, F)])
    return planes


def main():
    b = Block('Incheon station', 1960, (.62, .52, .36))
    main_block(b)
    south_wing(b)
    north_link(b)
    engine(b)
    square(b)
    c, s = cos(TURN), sin(TURN)
    for mat in (b.skin, b.glass, b.lamp):
        mat.vertices = [(p[0]*c-p[1]*s, p[0]*s+p[1]*c, p[2]) for p in mat.vertices]
    b.save('incheon-station')


if __name__ == '__main__':
    main()
