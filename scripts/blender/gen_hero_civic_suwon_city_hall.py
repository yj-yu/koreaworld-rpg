"""Suwon City Hall. Metres, +z faces the main road to the south-southeast.

A six storey main building with round stair drums at both ends and a front
block on the entrance side, and a ten storey annex behind it. The plan follows
the mapped outline. Roof levels, planted terraces, hall skylights, plant, the
glass court between both buildings, the long glazed porch and the low glass
roofs at the front corners follow a satellite picture. Storeys, stone, wall
glass, heights and lights are estimates.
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
    main_roof(k, top+.12)


def tiles(k, color, x0, x1, z0, z1, h):
    """Flat roof in small tiles, so the packer can drop only the covered ones."""
    n, m = round((x1-x0)/2.4), round((z1-z0)/2.4)
    for i in range(n):
        for j in range(m):
            a, b, c, d = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n, z0+(z1-z0)*j/m, z0+(z1-z0)*(j+1)/m
            k.s.face(color, [(a, -d, h), (b, -d, h), (b, -c, h), (a, -c, h)])


def panels(k, x0, x1, z0, z1, h, rows):
    """Tilted panel rows on a flat roof."""
    d = (z1-z0)/rows
    for i in range(rows):
        z = z1-i*d
        k.g.face('2e3946', [(x0, -z, h+.3), (x1, -z, h+.3), (x1, -z+d*.75, h+1.1), (x0, -z+d*.75, h+1.1)])
        k.s.face('8b9092', [(x1, -z+d*.75, h+.1), (x0, -z+d*.75, h+.1), (x0, -z+d*.75, h+1.1), (x1, -z+d*.75, h+1.1)])
        for j in range(1, int((x1-x0)/2)):
            k.g.face('55606b', [(x0+2*j, -z, h+.33), (x0+2*j+.08, -z, h+.33), (x0+2*j+.08, -z+d*.75, h+1.13), (x0+2*j, -z+d*.75, h+1.13)])


def cooler(k, x, z, h, w=2.4):
    k.box(k.s, 'c3c7c5', x-w/2, x+w/2, z-w/2, z+w/2, h, h+1.7)
    k.s.face('474f52', [(x+w*.38*cos(i*pi/4), -z+w*.38*sin(i*pi/4), h+1.74) for i in range(8)])


def bed(k, x0, x1, z0, z1, h, shrubs, ground='8f7a58'):
    """Planted terrace with a few low shrubs."""
    k.box(k.s, ground, x0, x1, z0, z1, h, h+.4)
    for _ in range(shrubs):
        t = k.rng.uniform(.5, 1.1)
        x, z = k.rng.uniform(x0+1.2, x1-1.2), k.rng.uniform(z0+1.2, z1-1.2)
        k.box(k.s, k.rng.choice(['6d7646', '7b7d4c', '8a6f42', '5f6d43']), x-t, x+t, z-t, z+t, h+.35, h+.5+t)


def main_roof(k, h):
    # Brown grey west part, pale terrace in the east, a tall machine core between.
    k.box(k.s, '8d877c', -52, -26.5, -7.6, 12, h, h+.25)
    k.box(k.s, 'c9c6bd', 1, 33, -7.6, 12.2, h, h+.2)
    for x, z in ((-50, -3), (-44, 1), (-38, -2), (-31, 1), (-49, 9), (-40, 9), (-32, 8)):
        k.box(k.s, 'dcdbd4', x-.5, x+.5, z-.5, z+.5, h, h+1)
    core = k.box(k.s, 'e2dfd6', -25.6, -.2, -5, 6.2, h, h+6)
    for bay in core[:4]:
        bay.ledge(k.s, LIGHT, -.1, bay.width+.2, h+5.4, h+6.9, .2)
        for q in range(3):
            bay.panel(k.s, '8c8f8a', 1, 5, h+1.4+q, h+1.9+q, .05)
    for x0, x1, c in ((-25, -17.4, '777a7c'), (-16.8, -11.4, 'b9b6ad'), (-10.8, -6, '74777a'), (-5.4, -.8, 'a9a69c')):
        k.box(k.s, c, x0, x1, -4.4, 5.6, h+6, h+6.35)
    for z in (-2.4, 1, 4):
        cooler(k, -3.2, z, h+6.35, 2)
    panels(k, -21.4, 2.4, 7, 12, h+.2, 3)
    panels(k, 17, 30.2, -4.6, -1.2, h+.2, 2)
    panels(k, 15.2, 29, 9, 12.4, h+.2, 2)
    bed(k, 6, 13.5, 1, 5.5, h+.2, 7, 'a7a294')
    bed(k, 22.6, 31, 3.6, 8, h+.2, 7, 'a7a294')
    for x in (4, 14.5):
        k.box(k.s, LIGHT, x, x+3, 9, 12, h, h+2.8)


def court(k):
    """Glass roof over the yard between the main building and the annex."""
    x0, x1, z0, z1, h = -40.5, 14, -21.6, -8.6, 18
    n = 20
    d = (x1-x0)/n
    mid = (z0+z1)/2
    for i in range(n):
        a, b = x0+i*d, x0+(i+1)*d
        for za, zb, ha, hb in ((z1, mid, h, h+2), (mid, z0, h+2, h)):
            lit = k.rng.random() < .25
            (k.l if lit else k.g).face(k.rng.choice(['7fa39c', '8fb0a8', '6f948e']), [(a, -za, ha), (b, -za, ha), (b, -zb, hb), (a, -zb, hb)])
            for t in (0, .5):
                z, y = za+(zb-za)*t, ha+(hb-ha)*t+.06
                k.s.face('dfe5e2', [(a, -z, y), (b, -z, y), (b, -z+.16, y), (a, -z+.16, y)])
        for za, zb, ha, hb in ((z1, mid, h, h+2), (mid, z0, h+2, h)):
            k.s.face('dfe5e2', [(a-.08, -za, ha+.08), (a+.08, -za, ha+.08), (a+.08, -zb, hb+.08), (a-.08, -zb, hb+.08)])
    for x, a, b in ((x0, z0, z1), (x1, z1, z0)):
        bay = k.edge((x, a), (x, b))
        w = bay.width
        k.glazing(bay, 0, w, .3, h, 5, 5, .4)
        k.g.face('6f948e', [bay.at(0, h), bay.at(w, h), bay.at(w/2, h+2)])
        k.box(k.s, 'dfe5e2', x-.3, x+.3, z0, z1, h-.3, h)


def front_block(k):
    top = F1+4*STEP
    x0, x1, z1 = -33.8, 21.4, 50.6
    k.box(k.g, '42545e', x0, x1, 17.9, z1, -5, top)
    k.box(k.s, STONE, -33.6, 21.2, 13, 17.9, -5, top-.1)
    tiles(k, 'a5a39b', -33.6, 21.2, 13.4, 17.9, top)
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
    # Long glazed porch with a low ridge, on slim white posts.
    c = x0+(a+b)/2
    za, zb, e = z1+.4, z1+12.4, 4.7
    for side in (-1, 1):
        m = 6
        for i in range(m):
            p, q = za+(zb-za)*i/m, za+(zb-za)*(i+1)/m
            f = [(c+side*3.5, -q, e), (c+side*3.5, -p, e), (c, -p, e+1.3), (c, -q, e+1.3)]
            k.g.face(k.rng.choice(['86a6a0', '96b3ab', '789a95']), f if side > 0 else f[::-1])
            f = [(c+side*3.5, -p-.14, e+.06), (c+side*3.5, -p, e+.06), (c, -p, e+1.36), (c, -p-.14, e+1.36)]
            k.s.face(LIGHT, f if side > 0 else f[::-1])
            k.box(k.l, 'f0e2c0', c+side*2.2-.2, c+side*2.2+.2, p+.8, p+1.2, e-.1, e-.02)
        k.box(k.s, LIGHT, c+side*3.5-.2, c+side*3.5+.2, za, zb, e-.3, e+.12)
        for i in range(4):
            z = za+.8+(zb-za-1.6)*i/3
            k.box(k.s, LIGHT, c+side*3.5-.16, c+side*3.5+.16, z-.16, z+.16, -5, e-.3)
    k.s.face('d8d5ca', [(c-3.5, -zb, e), (c+3.5, -zb, e), (c, -zb, e+1.3)])
    for i in range(3):
        k.box(k.s, 'bdb8ad' if i % 2 else 'aca79b', c-3.9, c+3.9, z1, z1+2.6+.36*(2-i), -5, .02+.13*i)
    for i in range(4):
        u = c-x0-3.7+i*1.9
        s.panel(k.l, '8a8f86', u, 1.7, .55, 3, .12)
        s.ledge(k.s, 'b9bcb8', u+.8, .08, 1, 2, .2)
    for a0, b0, n in (((x1, z1), (x1, 17.9), 7), ((x0, 17.9), (x0, z1), 7), ((x1, 17.9), (10.6, 17.9), 2)):
        bay = k.edge(a0, b0)
        ground(k, bay, 0, bay.width, n)
        office(k, bay, 0, bay.width, F1, 4, n)
    tiles(k, 'a5a39b', x0+.1, x1-.1, 18.1, z1-.2, top+.12)
    # Planted terrace around a raised hall roof with four glass bands.
    bed(k, x0+.6, x1-.8, 44, z1-.6, top, 16)
    bed(k, x0+.6, -23.6, 27, 44, top, 9)
    k.box(k.s, 'c2c5c1', 7.2, x1-.6, 19, 34, top, top+.3)
    bed(k, 7, x1-.6, 34, 44, top, 5)
    k.box(k.s, 'b9bcb8', x0+1, -24.6, 19, 26, top, top+2.6)
    h = top+3.6
    for bay in k.box(k.s, STONE, -23.4, 6.6, 19.6, 43.8, top, h):
        bay.ledge(k.s, LIGHT, -.2, bay.width+.4, h-.3, h+.7, .25)
        for i in range(1, 5):
            bay.panel(k.s, SHADE, i*bay.width/5, .1, top, h-.3, .04)
    for i in range(4):
        z = 41-i*3.1
        k.g.face(['3f5661', '3f5661', '7c97a0', '7c97a0'], [(-20.6, -z, h+.1), (-.2, -z, h+.1), (-.2, -z+2.3, h+1.4), (-20.6, -z+2.3, h+1.4)])
        k.s.face('c9ccc8', [(-.2, -z+2.3, h+.05), (-20.6, -z+2.3, h+.05), (-20.6, -z+2.3, h+1.4), (-.2, -z+2.3, h+1.4)])
        for x in (-20.6, -.2):
            f = [(x, -z, h+.05), (x, -z+2.3, h+.05), (x, -z+2.3, h+1.4)]
            k.s.face('c9ccc8', f if x > -1 else f[::-1])
        for j in range(1, 8):
            x = -20.6+j*2.55
            k.s.face('d8dbd7', [(x, -z, h+.14), (x+.1, -z, h+.14), (x+.1, -z+2.3, h+1.44), (x, -z+2.3, h+1.44)])
    k.box(k.s, 'e3e1d8', -13.2, -4, 20.2, 27.2, h, h+.4)
    for i in range(5):
        for j in range(4):
            lit = (i+j) % 3 == 0
            k.box(k.l if lit else k.g, '7d979d', -13+1.82*i, -11.5+1.82*i, 20.4+1.7*j, 21.8+1.7*j, h+.4, h+.6)
    for i in range(8):
        cooler(k, 4.6, 21.4+2.7*i, h, 2.1)
    for i in range(3):
        cooler(k, -19.6, 21.4+2.5*i, h, 1.9)
    corner_glass(k, x0, x1, z1)


def corner_glass(k, x0, x1, z1):
    """Low blue glass roofs that wrap both corners of the front block."""
    for plan, inner in (([(x0-4.6, 36), (x0-4.6, z1+6.6), (-22.6, z1+6.6)], [(x0-.4, 36), (x0-.4, z1+.4), (-22.6, z1+.4)]),
                        ([(7, z1+5.4), (x1+4, z1+5.4), (x1+4, 27)], [(7, z1+.4), (x1+.4, z1+.4), (x1+.4, 27)])):
        for (a, b), (p, q) in zip(zip(plan, plan[1:]), zip(inner, inner[1:])):
            n = max(3, round(((b[0]-a[0])**2+(b[1]-a[1])**2)**.5/1.9))
            wall = k.edge(a, b)
            k.glazing(wall, 0, wall.width, .1, 2.9, n, 1, .35, mull='d5dcda')
            wall.panel(k.s, SHADE, 0, wall.width, -5, .15, .05)
            wall.ledge(k.s, 'd5dcda', 0, wall.width, 2.8, 3.05, .15)

            def at(u, v):
                e, f = (a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u), (p[0]+(q[0]-p[0])*u, p[1]+(q[1]-p[1])*u)
                return (e[0]+(f[0]-e[0])*v, -e[1]-(f[1]-e[1])*v, 3+1.5*v)
            for i in range(n):
                for j in range(2):
                    k.g.face(k.rng.choice(['4f8ba0', '5b97a9', '457d93']), [at(i/n, j/2), at((i+1)/n, j/2), at((i+1)/n, (j+1)/2), at(i/n, (j+1)/2)])
                f = [at(i/n, 0), at((i+.07)/n, 0), at((i+.07)/n, 1), at(i/n, 1)]
                k.s.face('d5dcda', [(x, y, h+.05) for x, y, h in f])
            f = [at(0, .48), at(1, .48), at(1, .52), at(0, .52)]
            k.s.face('d5dcda', [(x, y, h+.05) for x, y, h in f])
        for o, i_, flip in ((plan[0], inner[0], 0), (plan[-1], inner[-1], 1)):
            f = [(o[0], -o[1], 0), (i_[0], -i_[1], 0), (i_[0], -i_[1], 4.5), (o[0], -o[1], 3)]
            k.g.face('5b7d8a', f if flip else f[::-1])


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
    annex_roof(k, plan, top)


def annex_roof(k, plan, h):
    tiles(k, 'a5a39b', -60.8, 39.4, -44.5, -31.4, h+.12)
    tiles(k, 'a5a39b', -53.5, -19.6, -31.4, -21.9, h+.12)
    tiles(k, 'a5a39b', -19.6, -6.5, -31.4, -27.6, h+.12)
    tiles(k, 'a5a39b', -6.5, 32.2, -31.4, -21.5, h+.12)
    # Pale metal roof one storey higher along the north, open at the machines.
    t = h+3.5
    for x0, x1 in ((-60, -26), (-12.4, 33)):
        for bay in k.box(k.s, 'd9d6cd', x0, x1, -44, -29.4, h, t):
            bay.ledge(k.s, LIGHT, -.15, bay.width+.3, t-.25, t+.25, .2)
            if bay.width > 20:
                k.glazing(bay, 1, bay.width-1, h+1.2, h+2.9, round(bay.width/2.6), 1, .2, depth=.03)
        n = round((x1-x0)/1.5)
        for i in range(1, n):
            x = x0+(x1-x0)*i/n
            k.s.face('bdbab0', [(x, 29.6, t+.03), (x+.09, 29.6, t+.03), (x+.09, 43.8, t+.03), (x, 43.8, t+.03)])
    for i in range(12):
        k.box(k.s, '474c4d', -51.6+1.7*i, -50.7+1.7*i, -40, -33, t, t+.35)
    for i in range(4):
        for j in range(4):
            cooler(k, -23.6+3*i, -42+3.3*j, h, 2.3)
    k.box(k.s, 'e6e4dc', -16, -12.6, -36, -30, h, h+4.6)
    # Planted troughs and the low glass between them on the south side.
    bed(k, -52.6, -26.4, -28, -22.8, h, 14)
    k.box(k.g, '7f9f97', -25, -9.4, -28.2, -27.6, h, h+2.4)
    for i in range(6):
        k.box(k.g, '8aa8a0', -18.8+2*i, -16.95+2*i, -30.5, -27.6, h, h+1.2)
    for x in (-3.6, 2.6):
        k.box(k.s, 'dedbd2', x-2.8, x+2.8, -28.2, -23, h, h+1.2)
        bed(k, x-2.3, x+2.3, -27.7, -23.5, h+1, 5)
    for i in range(13):
        k.box(k.s, '596062', 6.6+1.1*i, 7.2+1.1*i, -28, -22.8, h, h+.9)
    # Slanted white fins over the southeast corner and the brown end terrace.
    for i in range(9):
        z = -34.6+1.6*i
        k.box(k.s, 'efede6', 24.4+.45*max(0, i-3), 32, z, z+.4, h+2.2, h+2.7)
    for x, z in ((24.8, -34.4), (31.8, -34.4), (31.8, -21.8), (27, -21.8)):
        k.box(k.s, 'efede6', x-.2, x+.2, z-.2, z+.2, h, h+2.2)
    bed(k, 33.4, 39.2, -44, -31.4, h, 6, 'a08a68')


if __name__ == '__main__':
    k = Kit('Suwon City Hall', 1987)
    main_block(k)
    front_block(k)
    annex(k)
    court(k)
    k.save('civic-suwon-city-hall')
