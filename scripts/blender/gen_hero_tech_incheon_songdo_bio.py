"""Biotechnology pilot production centre, the public core of the Songdo bio cluster.

Run node scripts/regional-landmarks/build-bespoke.mjs tech-incheon-songdo-bio.
Metres. Local +X runs southeast along the main bar, Blender -Y is the
southwest front. The mapped plan is a 127 m bar with a 41 m front wing. A
satellite picture shows a white windowed block of 75 m in the middle of the
bar, as high as the wing, open plant decks on much lower ends, plain cream and
white roofs with parapets, small square windows in rows and a low framed
entrance at the southeast. Heights of the ends, window sizes, ground floor,
doors, plant details and lights are estimates.
"""
from math import cos, pi, sin
from random import Random

from incheon_coast_kit import (Bay, Finish, beam, export, post, rail, rect, shade, solid, start, turned)

BASE, FLOOR, ROOF, TOP = -2.5, 4.9, 24.3, 25.5
WHITE, PALE, GREY, DARK = 'eceeed', 'd9dddd', '9ea8ab', '46535a'
CREAM, STEEL = 'd8d2c3', 'c2cacc'
TINTS = ['4d6f7e', '587d8b', '42636f', '648795']
XW, X0, X1, XE, YF, YB = -63.3, -41.3, 33.7, 63.3, -15.7, 15.1
MAIN = [(X0, YF), (X1, YF), (X1, YB), (X0, YB)]
WING = [(-8.6, -46.3), (32.2, -46.3), (32.2, YF), (-8.6, YF)]


def panels(bay, u0, u1, lo, hi, step=4.1):
    """White sheet with fine joints, upright and at every floor."""
    n = max(1, round((u1-u0)/step))
    for i in range(n):
        bay.panel(wall, shade(WHITE, 1-.018*((i*5) % 3)), u0+(u1-u0)*i/n, (u1-u0)/n, lo, hi)
        if i:
            bay.panel(wall, 'cdd2d2', u0+(u1-u0)*i/n-.025, .05, lo, hi, .012)
    z = FLOOR
    while z < hi:
        if z > lo:
            bay.panel(wall, 'cdd2d2', u0, u1-u0, z-.03, z+.03, .014)
        z += FLOOR


def squares(bay, u0, u1, floors, step=3.3, size=1.5, lit=.22, skip=()):
    """Small square windows in deep reveals, one row a floor."""
    n = max(1, round((u1-u0)/step))
    for f in floors:
        z = f*FLOOR+1.5
        for i in range(n):
            if (f, i) in skip:
                continue
            u = u0+(u1-u0)*(i+.5)/n-size/2
            on = rng.random() < lit
            c = rng.choice(TINTS)
            bay.panel(wall, '8b9597', u-.12, size+.24, z-.12, z+size+.12, .02)
            bay.panel(glow if on else metal, [shade(c, 1.15)]*2+[shade(c, .7)]*2, u, size, z, z+size, .03)
            bay.panel(metal, 'dfe4e4', u+size/2-.03, .06, z, z+size, .045)
            bay.ledge(wall, 'f4f5f4', u-.15, size+.3, z-.2, z-.1, .12)


def parapet(plan, lo, hi, t=.45):
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        w = bay.width
        bay.panel(wall, 'f5f6f4', 0, w, lo, hi, .05)
        wall.face('f5f6f4', [bay.at(0, hi, .05), bay.at(w, hi, .05), bay.at(w-t, hi, -t), bay.at(t, hi, -t)])
        wall.face('c9cdcb', [bay.at(w-t, lo-.6, -t), bay.at(t, lo-.6, -t), bay.at(t, hi, -t), bay.at(w-t, hi, -t)])


def middle():
    """White block of five storeys with the wing set against its front."""
    solid(wall, 'a7adad', MAIN, BASE, .5)
    front, east, back, west = [Bay(MAIN[i], MAIN[(i+1) % 4]) for i in range(4)]
    for bay in (front, east, back, west):
        panels(bay, 0, bay.width, .5, ROOF)
        bay.ledge(wall, DARK, 0, bay.width, .5, .66, .05)
    squares(front, 2, 31, range(1, 5))
    squares(west, 2, 29, range(2, 5))
    squares(east, 2, 29, range(2, 5))
    squares(back, 3, 33, range(1, 5))
    squares(back, 41, 73, range(1, 5))
    # Stair turret at the west corner and a stair bay on the rear.
    solid(wall, WHITE, [(X0-.05, YF-.05), (X0+5.5, YF-.05), (X0+5.5, YF+4.6), (X0-.05, YF+4.6)], ROOF-.4, TOP+1.1)
    wall.box('b9bebc', X0+2.7, YF+2.3, 4.6, 3.8, TOP+1.1, TOP+1.14)
    solid(wall, PALE, [(7.4, YB), (13.4, YB), (13.4, YB+.3), (7.4, YB+.3)][::1], BASE, TOP+.4)
    stair = Bay((13.4, YB+.3), (7.4, YB+.3))
    for f in range(5):
        stair.panel(glow if f % 2 else metal, '7fa0aa', 2.2, 1.6, f*FLOOR+.9, f*FLOOR+4.3, .03)
    # Goods doors at ground level on the rear and front.
    for bay, us in ((back, (8, 15, 22, 52, 59, 66)), (front, (5, 13, 21))):
        for u in us:
            bay.panel(metal, 'b2babc', u, 4, .55, 4.2, .04)
            for i in range(7):
                bay.panel(metal, '929da0', u, 4, .8+i*.48, .85+i*.48, .05)
            bay.ledge(wall, DARK, u-.2, 4.4, 4.2, 4.4, .9)
            bay.panel(glow, 'ffe7b8', u+1.4, 1.2, 4.5, 4.65, .06)
    # Roof: tan terrace strip in the west, then the wide cream deck.
    wall.face('b3a98f', [(X0+.4, YF+.4, ROOF-.3), (X0+8.6, YF+.4, ROOF-.3), (X0+8.6, YB-.4, ROOF-.3), (X0+.4, YB-.4, ROOF-.3)])
    deck = [(X0+8.6, YF+.3), (X1-.3, YF+.3), (X1-.3, YB-.3), (X0+8.6, YB-.3)]
    solid(wall, CREAM, deck, ROOF-.3, ROOF+.75)
    parapet(MAIN, ROOF, TOP)
    x = X0+8.6
    for i in range(1, 9):
        u = x+(X1-x)*i/9
        wall.face('c3bcaa', [(u-.05, YF+.6, ROOF+.765), (u+.05, YF+.6, ROOF+.765), (u+.05, YB-.6, ROOF+.765), (u-.05, YB-.6, ROOF+.765)])
    for k in range(14):
        # Joints of the ballast edge and vent hoods along the ridge.
        if k % 3 == 1:
            wall.box('b4b8b4', x+3+k*4.6, 1.5, .8, .8, ROOF+.75, ROOF+1.5)
    # Roof hatch in the west and the grey repaired corner in the east.
    wall.box('8c8f8a', X0+18, 8.6, 5.2, 3.2, ROOF+.75, ROOF+1.7)
    wall.box('f3f4f2', X0+18, 10.4, 5.8, .4, ROOF+.75, ROOF+2.4)
    wall.face('a7aaa4', [(X1-9, YF+1, ROOF+.78), (X1-.8, YF+1, ROOF+.78), (X1-.8, YF+12, ROOF+.78), (X1-9, YF+12, ROOF+.78)])


def wing():
    solid(wall, 'a7adad', WING, BASE, .3)
    front, east, _, west = [Bay(WING[i], WING[(i+1) % 4]) for i in range(4)]
    for bay in (front, east, west):
        panels(bay, 0, bay.width, .3, ROOF)
        bay.ledge(wall, DARK, 0, bay.width, .3, .46, .05)
    # The west part of the front stays blank, pairs of windows fill the rest.
    squares(front, 12.5, 39.5, range(0, 5), 2.45, 1.3, .25, {(f, i) for f in range(5) for i in (2, 5, 8)})
    squares(west, 9, 29, range(1, 5), 2.6, 1.3, .25)
    squares(east, 2, 29, range(1, 5), 3, 1.3)
    # Blank bay with a tall slot of glass beside the inner corner.
    for f in range(5):
        west.panel(metal, ['5e8592']*2+['3f626e']*2, 2.2, 1.8, f*FLOOR+.6, f*FLOOR+4.6, .03)
    west.panel(wall, 'f6f7f6', 0, west.width, ROOF-.9, ROOF, .06)
    front.ledge(wall, 'f6f7f6', 0, front.width, ROOF-.9, ROOF, .12)
    front.panel(metal, '596b72', 4, 2.2, .3, 2.7, .04)
    front.ledge(wall, PALE, 3.4, 3.4, 2.9, 3.05, 1.2)
    front.panel(glow, 'f0dfb0', 4.2, 1.8, 2.72, 2.84, .06)
    wall.face('e4e5e1', [(*p, ROOF+.4) for p in WING])
    parapet(WING, ROOF, TOP+.2)
    for i in range(1, 6):
        x = -8.6+40.8*i/6
        wall.face('cfd1cc', [(x-.05, -45.6, ROOF+.42), (x+.05, -45.6, ROOF+.42), (x+.05, -16.4, ROOF+.42), (x-.05, -16.4, ROOF+.42)])
    # One grouped air unit near the east corner, a small one by the inner corner.
    for x, y, w, d, h in ((24, -33.5, 4.6, 3.6, 2.4), (27.6, -30.8, 2.6, 2.6, 1.8), (-4.8, -20, 2.4, 1.4, 1.5)):
        wall.box('8d979a', x, y, w, d, ROOF+.6, ROOF+.4+h)
        wall.box('525d62', x, y, w*.7, d*.6, ROOF+.4+h, ROOF+.45+h)
    wall.box('9aa3a4', -6, -17.6, 4.4, 2.6, ROOF+.3, ROOF+2.6)


def duct(points, r=.55, color='c0c7c7'):
    for a, b in zip(points, points[1:]):
        beam(metal, color, a, b, 2*r, 2*r, True)


def low_end(x0, x1, top, side):
    """Plain two-storey end with an open plant deck behind a parapet."""
    plan = [(x0, YF), (x1, YF), (x1, YB), (x0, YB)]
    solid(wall, 'a7adad', plan, BASE, .5)
    f, e, b, w = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    for bay in (f, b, w if side < 0 else e):
        panels(bay, 0, bay.width, .5, top)
        squares(bay, 1.5, bay.width-1.5, (1,), 3.3, 1.4)
        for u in (3.5, bay.width-8):
            bay.panel(metal, 'a9b2b4', u, 3.2, .55, 3.7, .04)
            for i in range(6):
                bay.panel(metal, '87929a', u, 3.2, .8+i*.48, .85+i*.48, .05)
    wall.face('a5a59c', [(*p, top) for p in plan])
    parapet(plan, top, top+1.4)
    cx = (x0+x1)/2
    if side < 0:
        # Three open steel bays with coils and fans.
        for i in range(3):
            y = -9+9*i
            metal.box('6f7b80', cx-1, y, 13, 5.4, top+.5, top+3)
            for k in range(3):
                turned(metal, '39444a', cx-5.2+4.2*k, y, [(1.6, top+3), (1.6, top+3.4), (1.3, top+3.4), (0, top+3.1)], 12)
            for u in (-8.4, 6.4):
                for v in (-3.4, 3.4):
                    metal.box('8d989b', cx+u, y+v, .18, .18, top, top+4.4)
            for v in (-3.4, 3.4):
                metal.box('8d989b', cx-1, y+v, 15, .18, top+4.25, top+4.43)
    else:
        # Air handling plant: fat ducts bending between units.
        for x, y, u, v, h in ((cx-9, 8, 7, 5, 3), (cx+1, 9, 8, 4, 2.6), (cx-7, -1, 6, 4.5, 2.8), (cx+8, 2, 5, 8, 3.2), (cx-2, -9, 9, 4, 2.4)):
            wall.box('b3baba', x, y, u, v, top+.4, top+h)
            for k in range(3):
                wall.box('5c676b', x-u/2+u*(k+.5)/3, y, u/4.2, v*.7, top+h, top+h+.06)
        z = top+3.6
        duct([(cx-11, 4.5, z), (cx+4, 4.5, z), (cx+4, -5.5, z), (cx+11, -5.5, z)])
        duct([(cx-10, -4.5, z+.9), (cx+1, -4.5, z+.9), (cx+1, 11.5, z+.9)], .5, 'd2d7d5')
        duct([(cx+8, 11.5, z), (cx+8, -11, z), (cx-9, -11, z)], .45, 'aab3b3')
        for x, y in ((cx-11, 4.5), (cx+11, -5.5), (cx+1, 11.5), (cx-9, -11), (cx-10, -4.5), (cx+8, 11.5)):
            metal.box('c0c7c7', x, y, 1.1, 1.1, top+.3, z+.4)


def entrance():
    """Low lobby with a white framed roof in front of the southeast end."""
    plan = [(36, -23.5), (61, -23.5), (61, YF), (36, YF)]
    solid(wall, 'a7adad', plan, BASE, .15)
    solid(wall, PALE, plan, .15, 4.3)
    wall.face('8f9a72', [(*p, 4.75) for p in rect(48.5, -19.6, 23.4, 6.2)])
    parapet(plan, 4.3, 5.1)
    front, east = Bay(plan[0], plan[1]), Bay(plan[1], plan[2])
    west = Bay(plan[3], plan[0])
    for bay, n in ((front, 12), (east, 4), (west, 4)):
        w = (bay.width-1.2)/n
        for i in range(n):
            on = rng.random() < .55
            c = rng.choice(TINTS)
            bay.panel(glow if on else metal, [shade(c, 1.2)]*2+[shade(c, .75)]*2, .6+w*i, w, .3, 3.5, .03)
            bay.ledge(metal, 'dfe4e4', .6+w*i-.04, .08, .3, 3.5, .1)
        bay.ledge(wall, 'f5f6f4', 0, bay.width, 3.5, 3.72, .5)
    # Open frame that carries the roof edge on over the steps.
    for x in (36.3, 44.5, 52.5, 60.7):
        wall.box('f5f6f4', x, -29.2, .5, .5, BASE, 4.6)
        beam(wall, 'f5f6f4', (x, -29.4, 5.1), (x, -23.5, 5.1), .5, .5)
    wall.box('f5f6f4', 48.5, -29.2, 25, .5, 4.6, 5.1)
    for x in (44, 53):
        glow.box('fff0cf', x, -25.4, 2.2, .25, 5.02, 5.08)
        beam(wall, 'dfe2e0', (x, -29.2, 5.35), (x, -23.5, 5.35), 3.4, .24)
    for k in range(3):
        solid(wall, 'b4b5b0', [(38, -29.6-.36*k), (59, -29.6-.36*k), (59, -23.5), (38, -23.5)], BASE, .14-.13*k)
    for k in range(4):
        front.panel(glow if k % 2 else metal, '9bb0ad', 10.6+k*1.05, 1, .16, 2.7, .05)


if __name__ == '__main__':
    start()
    rng = Random(2005)
    wall = Finish('Metal panel and roof', .72, .02)
    metal = Finish('Steel plant, glass and frames', .36, .35)
    glow = Finish('Laboratory light glow', .4, .05, (.75, .62, .4))
    middle()
    wing()
    low_end(XW, X0, 11.6, -1)
    low_end(X1, XE, 9.4, 1)
    entrance()
    for m in (wall, metal, glow):
        m.build()
    export('tech-incheon-songdo-bio.glb')
