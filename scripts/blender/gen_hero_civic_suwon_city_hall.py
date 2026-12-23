"""Suwon City Hall. Metres, +z faces the main road to the south-southeast.

A six storey main building with round stair drums at both ends and a front
block on the entrance side, and a ten storey annex behind it. The plan follows
the mapped outline. Storeys, stone, glass, portico and lights are estimates.
"""
from math import cos, pi, sin

from gen_hero_suwon_station import Kit

STONE, LIGHT, SHADE, DARK = 'cfc6b5', 'ddd7ca', 'a89f90', '3d464b'
F1, STEP = 5, 4.1


def office(k, bay, u0, u1, base, floors, bays, step=STEP, pier=.7, sill=1.25, lit=.24, stone=STONE):
    """Ribbon windows between real stone sills and piers."""
    du = (u1-u0)/bays
    top = base+floors*step
    for f in range(floors):
        z = base+f*step
        k.glazing(bay, u0, u1, z+sill, z+step-.45, bays*2, 1, lit, depth=.02, w=.09)
        bay.ledge(k.s, stone, u0, u1-u0, z-.45, z+sill, .34)
        bay.panel(k.s, SHADE, u0, u1-u0, z+sill-.12, z+sill-.04, .36)
    bay.ledge(k.s, stone, u0, u1-u0, top-.45, top+.5, .34)
    for i in range(bays+1):
        bay.ledge(k.s, LIGHT, min(max(u0+i*du-pier/2, u0), u1-pier), pier, base, top, .5)


def ground(k, bay, u0, u1, bays, lit=.4):
    du = (u1-u0)/bays
    bay.panel(k.s, SHADE, u0, u1-u0, -5, .5, .3)
    for i in range(bays):
        k.glazing(bay, u0+i*du+.5, u0+(i+1)*du-.5, .6, 4, 2, 1, lit, depth=.02)
        bay.ledge(k.s, LIGHT, u0+i*du-.4 if i else u0, .9, -5, F1, .5)
    bay.ledge(k.s, LIGHT, u1-.9, .9, -5, F1, .5)
    bay.ledge(k.s, STONE, u0, u1-u0, 4.1, F1-.4, .34)


def parapet(k, plan, h):
    p = [(x, z) for x, z in plan]
    for a, b in zip(p, p[1:]+p[:1]):
        bay = k.edge(a, b)
        bay.ledge(k.s, LIGHT, -.3, bay.width+.6, h-.2, h+1.1, .55)


def drum(k, x, z, r, h):
    """Round stair drum with a tall slot of glass."""
    n = 16
    pts = [(x+r*cos(2*pi*i/n), z+r*sin(2*pi*i/n)) for i in range(n)]
    faces = k.mass(k.s, LIGHT, pts, -5, h)
    for i, bay in enumerate(faces):
        if i % 4 == 0:
            for f in range(6):
                lit = f % 2 == i//4 % 2
                bay.panel(k.l if lit else k.g, '7b8583' if lit else '475b65', .12, bay.width-.24, 1.5+f*4.1, 4.6+f*4.1, .03)
    k.mass(k.s, STONE, [(x+(r+.3)*cos(2*pi*i/n), z+(r+.3)*sin(2*pi*i/n)) for i in range(n)], h-.9, h+.2)


def main_block(k):
    top = F1+5*STEP
    plan = [(-61, -7.4), (-39.7, -8.7), (21.5, -8.7), (42.7, -6.5), (42.9, 3.3), (33.8, 7.3), (33.8, 13.4), (-52.4, 13), (-52.4, 6), (-61, 1.7)]
    k.mass(k.g, '42545e', plan, -5, top)
    parapet(k, [(-52.4, 13), (33.8, 13.4), (33.8, 7.3), (42.9, 3.3), (42.7, -6.5), (21.5, -8.7), (-39.7, -8.7), (-61, -7.4), (-61, 1.7), (-52.4, 6)], top+.1)
    k.s.face('9a9890', [(x, -z, top+.12) for x, z in plan][::-1])
    # South face on both sides of the front block.
    s = k.edge((-52.4, 13), (33.8, 13.4))
    for u0, u1, n in ((0, 19.4, 4), (73.9, 86.2, 3)):
        ground(k, s, u0, u1, n)
        office(k, s, u0, u1, F1, 5, n)
    office(k, s, 19.4, 73.9, 22, 1, 12)
    # North face, ends.
    n = k.edge((21.5, -8.7), (-39.7, -8.7))
    ground(k, n, 0, 61.2, 11, .2)
    office(k, n, 0, 61.2, F1, 5, 11, lit=.16)
    for a, b, c in (((42.7, -6.5), (21.5, -8.7), 4), ((-39.7, -8.7), (-61, -7.4), 4), ((42.9, 3.3), (42.7, -6.5), 2), ((33.8, 7.3), (42.9, 3.3), 2),
                    ((33.8, 13.4), (33.8, 7.3), 1), ((-61, -7.4), (-61, 1.7), 2), ((-61, 1.7), (-52.4, 6), 2), ((-52.4, 6), (-52.4, 13), 1)):
        bay = k.edge(a, b)
        ground(k, bay, 0, bay.width, c, .2)
        office(k, bay, 0, bay.width, F1, 5, c)
    drum(k, -57.8, 6.9, 3, top+2)
    drum(k, 38.6, 7.4, 3, top+2)
    for x0, x1, z0, z1, h in ((-44, -30, -4, 7, 3.6), (-12, 6, -5, 6, 4.4), (16, 27, -4, 6, 3)):
        for bay in k.box(k.s, 'b9b5aa', x0, x1, z0, z1, top, top+h):
            for j in range(3):
                bay.panel(k.s, '858880', 1, bay.width-2, top+.8+j*.8, top+1.2+j*.8, .04)


def front_block(k):
    top = F1+4*STEP
    x0, x1, z1 = -33.8, 21.4, 50.6
    k.box(k.g, '42545e', x0, x1, 17.9, z1, -5, top)
    k.box(k.s, STONE, -30.6, 10.6, 13, 17.9, -5, top)
    k.s.face('9a9890', [(x0, -z1, top+.02), (x1, -z1, top+.02), (x1, -17.9, top+.02), (x0, -17.9, top+.02)])
    parapet(k, [(x0, z1), (x1, z1), (x1, 17.9), (x0, 17.9)], top+.05)
    s = k.edge((x0, z1), (x1, z1))
    w = s.width
    a, b = 17.6, 37.6                 # glazed centre bay
    for u0, u1 in ((0, a), (b, w)):
        ground(k, s, u0, u1, 4)
        office(k, s, u0, u1, F1, 4, 4)
    # Hall front: tall piers with glass behind them and a solid lintel.
    k.glazing(s, a, b, .4, 17.4, 10, 5, .45, depth=.02)
    s.ledge(k.s, LIGHT, a-.6, b-a+1.2, 17.4, top+2.4, 1.3)
    for i in range(6):
        u = a+i*(b-a)/5
        s.ledge(k.s, LIGHT, u-.5, 1, -5, 17.4, 1.3)
    s.panel(k.s, 'a89f90', a+5.5, 9, 18.6, 21.6, 1.36)
    for i in range(5):
        s.panel(k.l, 'e8dcc0', a+.9+i*4, 2.2, 16.9, 17.3, .06)
    # Drive-through portico on four stone columns, with steps under it.
    c = x0+(a+b)/2
    k.box(k.s, LIGHT, c-9, c+9, z1+1.3, z1+10, 5.2, 6.3)
    k.box(k.s, SHADE, c-8.6, c+8.6, z1+1.6, z1+9.6, 5.05, 5.2)
    for x in (c-7.6, c+7.6):
        k.box(k.s, LIGHT, x-.6, x+.6, z1+8, z1+9.2, -5, 5.2)
        k.box(k.s, SHADE, x-.75, x+.75, z1+7.85, z1+9.35, -5, .9)
    for i in range(4):
        for j in range(3):
            k.box(k.l, 'f0e2c0', c-6.3+i*3.9, c-5.4+i*3.9, z1+2.6+j*2.4, z1+3.1+j*2.4, 4.98, 5.05)
    for i in range(4):
        k.box(k.s, 'bdb8ad' if i % 2 else 'aca79b', c-8.5, c+8.5, z1, z1+3.8+.36*(3-i), -5, .02+.13*i)
    for i in range(4):
        u = c-x0-3.7+i*1.9
        s.panel(k.l, '8a8f86', u, 1.7, .55, 3, .12)
        s.ledge(k.s, 'b9bcb8', u+.8, .08, 1, 2, .2)
    for a0, b0, n in (((x1, z1), (x1, 17.9), 7), ((x0, 17.9), (x0, z1), 7), ((x1, 17.9), (10.6, 17.9), 2)):
        bay = k.edge(a0, b0)
        ground(k, bay, 0, bay.width, n)
        office(k, bay, 0, bay.width, F1, 4, n)
    # Roof lantern over the hall and planted roof terrace.
    k.box(k.s, LIGHT, c-9, c+9, 26, 41, top, top+1)
    for i in range(6):
        x = c-8.4+i*2.8
        k.mass(k.g, '5d747d', [(x, 26.5), (x+2.6, 26.5), (x+2.6, 40.5), (x, 40.5)], top+1, top+1.7)
    for x in (-29, 12):
        k.box(k.s, '69744f', x, x+6, 23, 45, top, top+.6)


def annex(k):
    base, floors, step = 5, 9, 4.1
    top = base+floors*step
    plan = [(-61.2, -31.2), (-61.1, -42.9), (-56.5, -42.9), (-56.4, -45.3), (39.9, -44.7), (39.8, -30.6), (32.4, -30.6), (32.4, -21.1), (-6.4, -21.2), (-6.7, -27.4), (-19.4, -27.4), (-19.4, -21.4), (-53.9, -21.6), (-53.8, -29.8), (-58.4, -31.2)]
    k.mass(k.g, '42545e', plan, -5, top)
    k.s.face('9a9890', [(x, -z, top+.03) for x, z in plan][::-1])
    # South face in two wings with a recessed glazed joint.
    for a, b, n in (((-53.9, -21.6), (-19.4, -21.4), 6), ((-6.4, -21.2), (32.4, -21.1), 7)):
        bay = k.edge(a, b)
        ground(k, bay, 0, bay.width, n)
        office(k, bay, 0, bay.width, base, floors, n, lit=.22, stone='d3cfc6')
    j = k.edge((-19.4, -27.4), (-6.7, -27.4))
    k.glazing(j, 0, 12.7, .4, top-1, 5, 11, .4, mull='c5cac9')
    j.ledge(k.s, LIGHT, 0, 12.7, 3.6, 4.2, 5.4)
    j.panel(k.l, 'f0e2c0', .6, 11.5, 3.2, 3.5, .1)
    north = k.edge((39.9, -44.7), (-56.4, -45.3))
    ground(k, north, 0, 96.3, 14, .2)
    office(k, north, 0, 96.3, base, floors, 14, lit=.15, stone='d3cfc6', pier=.6)
    # Stone end walls with one window strip each.
    for a, b in (((39.8, -30.6), (39.9, -44.7)), ((32.4, -21.1), (32.4, -30.6)), ((-61.1, -42.9), (-61.2, -31.2)), ((-53.8, -29.8), (-53.9, -21.6)),
                 ((32.4, -30.6), (39.8, -30.6)), ((-61.2, -31.2), (-58.4, -31.2)), ((-58.4, -31.2), (-53.8, -29.8)), ((-56.5, -42.9), (-61.1, -42.9)),
                 ((-6.7, -27.4), (-6.4, -21.2)), ((-19.4, -21.4), (-19.4, -27.4))):
        bay = k.edge(a, b)
        w = bay.width
        bay.panel(k.s, LIGHT, 0, w, -5, top+.4, .1)
        for f in range(1, floors+1):
            bay.panel(k.s, SHADE, 0, w, f*step+.9, f*step+.98, .12)
        if w > 8:
            k.glazing(bay, w/2-1.2, w/2+1.2, 6, top-1.5, 2, floors, .3, depth=.13)
    order = plan[::-1]
    for a, b in zip(order, order[1:]+order[:1]):
        bay = k.edge(a, b)
        bay.ledge(k.s, LIGHT, 0, bay.width, top-.1, top+1.2, .5)
    for x0, x1, h in ((-46, -26, 2.8), (-17, -5, 2.6), (6, 26, 2.8)):
        for bay in k.box(k.s, 'b9b5aa', x0, x1, -41, -31, top, top+h):
            for q in range(2):
                bay.panel(k.s, '858880', 1, bay.width-2, top+.8+q*.9, top+1.3+q*.9, .04)


if __name__ == '__main__':
    k = Kit('Suwon City Hall', 1987)
    main_block(k)
    front_block(k)
    annex(k)
    k.save('civic-suwon-city-hall')
