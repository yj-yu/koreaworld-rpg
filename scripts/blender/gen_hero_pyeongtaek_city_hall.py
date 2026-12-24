"""Pyeongtaek City Hall in Bijeon-dong: long front block, two halls, east wings.

Metres, local x along the front to the east and z to the south, turned by the
placement. Plan, roof steps, the slatted frame over the front terrace, the
porch with its roof lights, the round stair head and the rounded west end
follow the satellite picture. Storeys, heights, windows, materials and lamps
are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WALL, PALE, TRIM, JOINT, ROOF, STONE, GREY, DARK = 'd8d5cb', 'e3e1d9', 'eceae3', 'aaa8a0', 'c9c9c2', 'a9a498', '9ba1a3', '343f45'
GLASS = ['4c626d', '566d78', '435863', '5f7681']
BASE, FL = -6, 3.9


def band(k, b, floors, u0=.6, u1=None, bay=7.2, first=0, base=0, lit=.2):
    """Strip windows between piers, with sills, heads and thin mullions."""
    u1 = b.width-.6 if u1 is None else u1
    n = max(1, round((u1-u0)/bay))
    du = (u1-u0)/n
    for f in range(first, floors):
        lo = base+f*FL
        for i in range(n):
            m = max(2, round((du-.7)/1.6))
            w = (du-.7)/m
            a = u0+i*du+.35
            on = k.rng.random() < lit
            j = k.rng.randrange(m)
            for p, q, light in ((0, j, False), (j, j+1, on), (j+1, m, False)):
                if q > p:
                    b.panel(k.l if light else k.g, '8d8a78' if light else k.rng.choice(GLASS), a+p*w, (q-p)*w, lo+1, lo+2.95, .03)
            for c in range(1, m):
                b.panel(k.s, 'c3c8c8', a+c*w-.035, .07, lo+1, lo+2.95, .06)
            b.panel(k.s, 'c3c8c8', a, du-.7, lo+2.3, lo+2.36, .06)
        b.ledge(k.s, TRIM, u0, u1-u0, lo+.84, lo+1, .16)
        b.panel(k.s, JOINT, u0, u1-u0, lo+2.95, lo+3.05, .05)
        if f > first:
            b.panel(k.s, JOINT, 0, b.width, lo-.03, lo+.03, .015)


def coping(k, b, top, h=.7):
    b.ledge(k.s, TRIM, 0, b.width, top-.35, top+h, .14)


def block(k, x0, x1, z0, z1, top, floors=0, sides='', wall=WALL, roof=ROOF, bay=7.2, first=0, lip=.7):
    """Box with strip windows on the named sides: s, e, n, w."""
    k.box(k.s, wall, x0, x1, z0, z1, BASE, top)
    k.box(k.s, roof, x0+.05, x1-.05, z0+.05, z1-.05, top-.1, top+.03)
    walls = {'s': k.edge((x0, z1), (x1, z1)), 'e': k.edge((x1, z1), (x1, z0)),
             'n': k.edge((x1, z0), (x0, z0)), 'w': k.edge((x0, z0), (x0, z1))}
    for s, b in walls.items():
        coping(k, b, top, lip)
        b.panel(k.s, STONE, 0, b.width, BASE, .45, .05)
        if s in sides:
            band(k, b, floors, bay=bay, first=first)
    return walls


def main_block(k):
    top, deck = 4*FL, 3*FL
    west = block(k, -44, -31, 0, 23, top, 4, 'nw', bay=6)
    band(k, west['s'], 4, bay=6)
    east = block(k, 28, 35, 1.5, 23, top, 4, 'ne', bay=6)
    band(k, east['s'], 4, bay=6)
    # Middle: rooms behind, a terrace one storey lower along the front.
    k.box(k.s, WALL, -31, 28, 2.2, 13, BASE, top)
    k.box(k.s, ROOF, -31, 28, 2.2, 13, top-.1, top+.03)
    k.box(k.s, WALL, -31, 28, 13, 23, BASE, deck)
    k.box(k.s, '9c9d97', -31, 28, 13, 23, deck-.1, deck+.03)
    for x0, x1, z0 in ((-31, -20, 0), (5, 21.5, -.6), (21.5, 28, 1.6)):
        block(k, x0, x1, z0, 3, top, 4, 'n', bay=5.5)
    rear = k.edge((5, 2.2), (-20, 2.2))
    band(k, rear, 4, bay=6)
    k.rail(k.edge((-31, 23), (28, 23)), 0, 59, deck, 4)
    inner = k.edge((-31, 13), (28, 13))
    for i in range(18):
        u = .4+i*3.24
        on = i % 4 == 1
        inner.panel(k.l if on else k.g, '8d8a78' if on else GLASS[i % 4], u, 3, deck+.1, top-.7, .03)
        inner.ledge(k.s, 'c3c8c8', u+3, .24, deck, top-.6, .12)
    coping(k, inner, top, .5)
    front = k.edge((-31, 23), (28, 23))
    band(k, front, 3, 0, 12.2)
    band(k, front, 3, 30, 59)
    # Glass hall above the porch.
    for i in range(10):
        for f in range(3):
            lo = f*FL+(.1 if f else .3)
            on = f == 0 or k.rng.random() < .3
            front.panel(k.l if on else k.g, '9a9583' if on else GLASS[(i+f) % 4], 12.4+i*1.74, 1.66, lo, (f+1)*FL-.35, .04)
        front.ledge(k.s, 'cfd3d2', 12.3+i*1.74, .1, .3, deck-.3, .2)
    for x in (11.9, 29.7):
        front.ledge(k.s, PALE, x, .5, .3, deck, .5)
    for f in (1, 2):
        front.ledge(k.s, 'd9dad5', 12.2, 17.6, f*FL-.3, f*FL+.1, .24)
    # Slatted frame at roof height over the front half of the terrace.
    for z in (18.2, 22.6):
        k.box(k.s, PALE, -31, 28, z, z+.4, top-.15, top+.4)
    for i in range(54):
        x = -30.6+i*59/54
        k.box(k.s, 'dcdcd6' if i % 2 else 'e6e5df', x, x+.42, 18.4, 22.8, top, top+.3)
    for i in range(9):
        x = -30.6+i*7.25
        k.box(k.s, PALE, x, x+.4, 22.5, 22.9, deck, top)
    # Plant, roof lights and the blue lift head.
    k.box(k.s, '8aa4b4', -23.5, -17, 10.8, 15, deck, top+1.7)
    k.box(k.s, 'd3d3cc', -14, -5, 6, 7.3, top, top+1)
    k.box(k.s, 'bfc2bf', -13, -8.5, 3.2, 4.8, top, top+1.5)
    for i in range(11):
        k.box(k.g, '4a5c64', -16.5+i*1.95, -14.9+i*1.95, 10.4, 11.9, top, top+.35)
    for x, z, w, d, h in ((-38.5, 3.8, 1.2, 1.2, .9), (-37.6, 12, 1.3, 1.5, 1), (12, 5, 2.4, 1.6, 1.2), (24, 8, 1.4, 1.4, .8)):
        k.box(k.s, 'b9bdbb', x, x+w, z, z+d, top, top+h)
    # Round stair at the back.
    ring = [(-7+4.3*cos(2*pi*i/20), -1+4.3*sin(2*pi*i/20)) for i in range(20)]
    for i, b in enumerate(k.mass(k.s, PALE, ring, BASE, top+2.4)):
        b.ledge(k.s, TRIM, 0, b.width, top+2.1, top+2.6, .12)
        if i % 3 == 0:
            for f in range(4):
                b.panel(k.g, GLASS[f], .2, b.width-.4, f*FL+1.6, f*FL+3.4, .03)


def porch(k):
    x0, x1, z1 = -19.4, -1, 35
    k.box(k.s, 'b8b2a5', x0-1, x1+1, 23, z1+1, BASE, .28)
    for i in range(5):
        k.box(k.s, 'c9c4b8' if i % 2 else 'b1ab9f', x0-1, x1+1, z1+1+.4*i, z1+1.4+.4*i, BASE, .08-.2*i)
    k.box(k.s, PALE, x0, x1, 23, z1, 5, 6.1)
    k.box(k.s, 'cfcec7', x0+.4, x1-.4, 23, z1-.4, 6.05, 6.14)
    for b in (k.edge((x0, z1), (x1, z1)), k.edge((x0, 23), (x0, z1)), k.edge((x1, z1), (x1, 23))):
        b.ledge(k.s, TRIM, 0, b.width, 5.8, 6.5, .15)
        b.panel(k.s, GREY, 0, b.width, 5.0, 5.12, .03)
    for i in range(5):
        for j in range(5):
            x, z = -13.3+i*1.16, 24+j*1.2
            k.box(k.l if (i*2+j) % 5 == 0 else k.g, '61747c', x, x+.96, z, z+1, 6.1, 6.42)
    for x in (x0+1.2, -13.3, -7.1, x1-1.2):
        for z in (z1-1.3, 27.6):
            if z < 30 and -14 < x < -6:
                continue
            k.box(k.s, 'd2cfc5', x-.45, x+.45, z-.45, z+.45, BASE, 5)
            k.box(k.s, STONE, x-.55, x+.55, z-.55, z+.55, .2, .95)
    for i in range(4):
        for z in (26, 31.5):
            k.box(k.l, 'efe4c8', -17+i*4.6, -15.8+i*4.6, z, z+1.2, 4.93, 5.02)
    # Doors.
    b = k.edge((-14.6, 23), (-5.8, 23))
    b.ledge(k.s, 'd3d6d4', 0, b.width, .28, 3.5, .5)
    for i in range(4):
        b.panel(k.l, '9f9a86', .2+i*2.15, 1.95, .35, 2.7, .53)
        b.panel(k.s, '7d8588', 1.13+i*2.15, .08, .35, 2.7, .56)
        b.panel(k.g, '566d78', .2+i*2.15, 1.95, 2.85, 3.4, .53)


def halls(k):
    """West side: auditorium, link and the low front with a rounded end."""
    top = 10.6
    k.box(k.s, WALL, -73, -54.4, -15, 9, BASE, top)
    k.box(k.s, 'd2d3ce', -73, -54.4, -15, 9, top-.05, top+.03)
    for a, b in (((-73, 9), (-54.4, 9)), ((-54.4, 9), (-54.4, -15)), ((-54.4, -15), (-73, -15)), ((-73, -15), (-73, 9))):
        e = k.edge(a, b)
        coping(k, e, top, .6)
        n = round(e.width/4)
        for i in range(1, n):
            e.panel(k.s, JOINT, i*e.width/n-.02, .04, .4, top-.4, .015)
        for h in (3.2, 6.4):
            e.panel(k.s, JOINT, 0, e.width, h-.02, h+.02, .015)
        e.panel(k.s, STONE, 0, e.width, BASE, .8, .05)
        if e.width > 20:
            for i in range(5):
                e.panel(k.g, GLASS[i % 4], 2+i*4.5, 1.5, 7, 9.2, .03)
    block(k, -54.4, -42.6, -15, -5, 7, 2, 'ne', roof='b06f52', bay=5)
    block(k, -54, -44, -5, 3, 7.8, 2, 'n')
    link = block(k, -53, -44, 2.4, 21.6, 11.7, 3, 'nw', bay=5)
    band(k, link['s'], 3, bay=4)
    for i in range(3):
        k.box(k.g, '4f6068', -49.3+i*1.5, -48.3+i*1.5, 15, 20, 11.7, 12.1)
    # Rounded end toward the street in the west.
    r = 3.7
    pts = [(-52, 10), (-52, 17.4)]+[(-74+r*cos(pi/2+pi*i/12), 13.7+r*sin(pi/2+pi*i/12)) for i in range(13)]
    for b in k.mass(k.s, WALL, pts, BASE, 7.8):
        coping(k, b, 7.8, .6)
        b.panel(k.s, STONE, 0, b.width, BASE, .45, .05)
        if b.width < 2:
            for f in (0, 1):
                b.panel(k.l if f == 0 else k.g, '8d8a78' if f == 0 else GLASS[1], .04, b.width-.08, f*FL+.8, f*FL+3.2, .03)
        elif abs(b.out.x) < .5 and b.out.y < 0:
            band(k, b, 2)
    k.box(k.s, ROOF, -74, -52, 10.1, 17.3, 7.7, 7.84)
    k.box(k.s, 'b9bdbb', -67, -62.6, 10.3, 11.4, 7.8, 8.8)


def east(k):
    """Link, council wing and the block along the main road."""
    b = block(k, 35, 44.6, 8.2, 21, 7.8, 2, 'n', bay=5)
    band(k, b['s'], 2, bay=4.8)
    k.box(k.s, '9a8d90', 34.8, 43, 9.5, 12, 7.8, 9.3)
    b = block(k, 44.6, 74.4, 9, 22, 11.7, 3, 'sw')
    k.box(k.s, 'b9bfc0', 45.6, 73.4, 10, 21, 11.7, 12.0)
    block(k, 53.8, 59.6, 5, 9, 11.7, 3, 'n', bay=5)
    block(k, 59.6, 77, 0, 8.6, 10.9, 3, 'w', bay=6)
    b = block(k, 75.4, 88, -21.6, 18.6, 11.7, 3, 'n', bay=6)
    band(k, b['e'], 3)
    band(k, b['s'], 3, bay=5)
    b = block(k, 62.6, 75.4, -21.6, 0, 10.9, 3, 'nw', bay=6)
    block(k, 69.8, 83.8, -25.2, -21.6, 7.8, 2, 'n', bay=5)
    for x in (66.4, 68.3):
        k.box(k.g, '4f6068', x, x+1.2, -16.4, -3, 10.9, 11.5)
    k.box(k.g, '8fa1ab', 73.6, 75.2, -20.8, -6, 10.95, 11.2)
    for x, z in ((84.5, -8), (81.6, 15.4), (78, 16.6)):
        k.box(k.s, 'b4b9b8', x, x+1.8, z, z+1.6, 11.7, 12.8)
    # Small porches toward the car park and the road.
    k.box(k.s, PALE, 75.4, 84.4, 18.6, 23.4, 3.6, 4.1)
    for x in (76, 83.4):
        k.box(k.s, 'c9c8c1', x, x+.5, 22.4, 22.9, BASE, 3.6)
    k.box(k.l, '9a9583', 76.8, 83, 18.6, 18.75, .3, 3.2)
    k.box(k.g, '56646b', 88, 92.4, .4, 7.8, 3.5, 3.75)
    for z in (1, 6.8):
        k.box(k.s, 'c9c8c1', 91.6, 91.9, z, z+.3, BASE, 3.5)
    k.box(k.l, '9a9583', 88, 88.12, 1.6, 6.8, .3, 3.1)


if __name__ == '__main__':
    k = Kit('City hall', 1994, (.78, .64, .42))
    main_block(k)
    porch(k)
    halls(k)
    east(k)
    k.save('pyeongtaek-city-hall')
