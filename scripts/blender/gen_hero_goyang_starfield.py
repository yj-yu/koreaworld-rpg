"""Large shopping mall in Samsong, Goyang. Metres, +z faces the park to the south.

Brick prow in the west, tan stone volumes, a tall white glass entrance box, a
long glass roof over the mall street and a car park deck on the north side.
The plan follows the mapped outline, the roofs a satellite picture and the
south and east fronts tourism photographs. Storey heights and the north side
are estimates.
"""
from math import cos, pi, sin

from gen_hero_suwon_station import Kit

TAN = ['c9b498', 'c6b094', 'ccb89d', 'c8b296']
BRICK = ['6b4a40', '664539', '704e43', '624338']
EDGE, STONE, DARK, WHITE = 'd9c7ae', 'b7b2a6', '2f383d', 'e6e7e2'
S, TOP = 69, 36


def dark_window(k, bay, u0, u1, lo, hi, cols):
    """Long dark window. Few rooms behind it are lit."""
    w, h = (u1-u0)/cols, (hi-lo)/3
    for j in range(3):
        for i in range(cols):
            on = k.rng.random() < .1
            tone = '56656b' if j == 2 else '3b474d'
            bay.panel(k.l if on else k.g, '4c585c' if on else k.rng.choice([tone, tone, '414e54']), u0+i*w+.06, w-.12, lo+j*h+.05, lo+(j+1)*h-.05, .32)
    bay.panel(k.s, '262d31', u0, u1-u0, lo, hi, .26)


def stone(k, bay, u0, u1, lo, hi, du=14, dh=4.6, tones=TAN, depth=.05):
    """Stone cladding in large fields with thin open joints."""
    n, m = max(1, round((u1-u0)/du)), max(1, round((hi-lo)/dh))
    w, h = (u1-u0)/n, (hi-lo)/m
    for j in range(m):
        for i in range(n):
            bay.panel(k.s, k.rng.choice(tones), u0+i*w, w-.07, lo+j*h, lo+(j+1)*h-.07, depth)


def block(k, x0, x1, z0, z1, h, sides, lo=-3, roof=STONE, cap=True):
    """Volume with clad walls on the sides that are named: n e s w."""
    b = k.box(k.s, 'b39c80', x0, x1, z0, z1, lo, h-.9, False)
    k.s.face(roof, [(x0, -z1, h-.88), (x1, -z1, h-.88), (x1, -z0, h-.88), (x0, -z0, h-.88)])
    walls = {'s': k.edge((x0, z1), (x1, z1)), 'e': k.edge((x1, z1), (x1, z0)), 'n': k.edge((x1, z0), (x0, z0)), 'w': k.edge((x0, z0), (x0, z1))}
    for s, bay in walls.items():
        if s in sides:
            stone(k, bay, 0, bay.width, max(lo, -1), h-.9)
    if cap:
        t = .7
        for a, b, c, d in ((x0-.1, x1+.1, z1-t, z1+.1), (x0-.1, x1+.1, z0-.1, z0+t), (x0-.1, x0+t, z0, z1), (x1-t, x1+.1, z0, z1)):
            k.box(k.s, EDGE, a, b, c, d, h-.95, h)
    return walls


def flat(k, color, x0, x1, z0, z1, h):
    k.s.face(color, [(x0, -z1, h), (x1, -z1, h), (x1, -z0, h), (x0, -z0, h)])


def disc(k, mat, color, x, z, r, h, n=20, rz=None):
    mat.face(color, [(x+r*cos(2*pi*i/n), -z+(rz or r)*sin(2*pi*i/n), h) for i in range(n)])


def curve(points, n):
    """Smooth line through the points."""
    out = []
    p = [points[0]]+points+[points[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n):
            t = i/n
            out.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in (0, 1)))
    return out+[points[-1]]


PROW = [(-228, -18), (-236, 6), (-244, 31), (-243.5, 47), (-237.5, 60.5), (-226, 68.5), (-208, 71.6), (-180, 71.4), (-155, 71)]


def inset(line, d):
    out = []
    for i, p in enumerate(line):
        a, b = line[max(0, i-1)], line[min(len(line)-1, i+1)]
        dx, dz = b[0]-a[0], b[1]-a[1]
        n = (dx*dx+dz*dz)**.5
        out.append((p[0]+dz/n*d, p[1]-dx/n*d))
    return out


def prow(k):
    line = curve(PROW, 4)
    back, terrace, glass = inset(line, 1.2), inset(line, -.6), inset(line, 3.4)
    k.mass(k.s, STONE, [(-228, -54), (-155, -54), (-155, 70)]+[p for p in back[::-1]], 8.4, TOP-1.6)
    bands = [(8.4, 12.6), (12.6, 16.7), (17.1, 21.4), (21.4, 25.7), (26.1, 30.8), (30.8, TOP)]
    for a, b in zip(line, line[1:]):
        bay = k.edge(a, b)
        for lo, hi in bands:
            bay.panel(k.s, k.rng.choice(BRICK), 0, bay.width, lo, hi)
        for h in (16.7, 25.7):
            bay.panel(k.s, 'a9b0ae', 0, bay.width, h, h+.4, -.02)
        back_bay = k.edge(b, a)
        back_bay.panel(k.s, '57403a', 0, bay.width, TOP-1.6, TOP, -.9)
    for a, b, c, d in zip(line, line[1:], back[1:], back):
        k.s.face('8a6c60', [(a[0], -a[1], TOP), (b[0], -b[1], TOP), (c[0], -c[1], TOP), (d[0], -d[1], TOP)])
    for a, b, c, d in zip(line, line[1:], glass[1:], glass):
        k.s.face('c9c3b8', [(d[0], -d[1], 8.4), (c[0], -c[1], 8.4), (b[0], -b[1], 8.4), (a[0], -a[1], 8.4)])
    # Two glazed storeys under the brick, with a walkway slab between them.
    for i, (a, b) in enumerate(zip(glass, glass[1:])):
        bay = k.edge(a, b)
        w, n = bay.width, 2 if bay.width < 6 else 3
        bay.panel(k.s, 'a6a198', 0, w, -3, .35)
        k.glazing(bay, 0, w, 4.9, 8.4, n, 1, .45, w=.1)
        k.glazing(bay, 0, w, .35, 4.1, n, 1, .6, w=.14)
        bay.panel(k.s, '6b3a33' if i % 5 in (1, 2) else '4a4f50', 0, w, 3.3, 4.1, .12)
    for a, b, c, d in zip(terrace, terrace[1:], glass[1:], glass):
        for color, h, flip in (('cfcac0', 4.75, 1), ('b9b2a6', 4.15, 0)):
            q = [(a[0], -a[1], h), (b[0], -b[1], h), (c[0], -c[1], h), (d[0], -d[1], h)]
            k.s.face(color, q if flip else q[::-1])
        bay = k.edge(a, b)
        bay.panel(k.s, 'dcd8ce', 0, bay.width, 4.15, 4.75)
        bay.panel(k.g, '8aa0a8', 0, bay.width, 4.75, 5.8)
    for i in range(2, len(line), 3):
        x, z = inset(line, .9)[i]
        k.box(k.s, 'd2cdc2', x-.35, x+.35, z-.35, z+.35, -3, 8.4, False)
    # Plain north part of the west wing.
    k.box(k.s, 'b39c80', -227.5, -155, -53.5, -18, -3, 8.4)
    for bay, u in ((k.edge((-228, -54), (-228, -18)), 36), (k.edge((-155, -54), (-228, -54)), 73)):
        bay.panel(k.s, 'b39c80', 0, u, -3, TOP-.6)
        stone(k, bay, 0, u, -1, TOP-.6)
        bay.ledge(k.s, EDGE, 0, u, TOP-.6, TOP, .1)
        k.edge(bay.at(u, 0)[:1]+(-bay.at(u, 0)[1],), bay.at(0, 0)[:1]+(-bay.at(0, 0)[1],)).panel(k.s, 'b09a7f', 0, u, TOP-1.6, TOP, -.8)
    n = k.edge((-155, -54), (-228, -54))
    for h in (13, 20):
        k.glazing(n, 8, 66, h, h+1.7, 20, 1, .2, depth=.1)
    n.panel(k.s, DARK, 24, 14, .2, 5, .1)
    k.box(k.s, EDGE, -156, -155, -54, 71, TOP-1.6, TOP)


def south(k):
    """Park side from the brick to the white box and on to the east corner."""
    # Tall stone volume next to the brick.
    b = block(k, -155, -56, 34, S+2, 35, 'se')['s']
    b.panel(k.s, DARK, .2, .5, 0, 35, .1)
    k.glazing(b, 72, 98.6, 8.6, 14.4, 14, 2, .3, depth=.12)
    k.glazing(b, 16, 44, .3, 5.2, 12, 1, .6, depth=.12, w=.16)
    b.ledge(k.s, 'd8d4c9', 15, 30, 5.4, 6, 2.2)
    for i in range(16):
        if i % 5 != 3:
            b.panel(k.s, k.rng.choice(['8a4a40', '55606b', 'e1ddd2', '9a8a55', '45524f']), 37+i*3.6, 2.6, 25.2, 26, .1)
    b.panel(k.s, 'd9d6cc', 8, 9, 13, 27, .15)
    # Lower front with the upper storeys set back behind it.
    block(k, -56, 30, 44, 61, 28, 's', roof='a9a497')
    b = block(k, -56, 30, 61, S, 16, 's')['s']
    k.glazing(b, 6, 38, .3, 4.6, 14, 1, .55, depth=.12, w=.16)
    b.ledge(k.s, 'd8d4c9', 5, 34, 4.8, 5.3, 2)
    k.edge((-56, 61), (30, 61)).panel(k.g, '465a64', 14, 48, 17, 20.5, .12)
    # East of the box: long dark window with a deep head and a sloping base.
    b = block(k, 59, 88, 34, S-1, 29.5, 's')['s']
    t = block(k, 88, 142, 34, S-1, TOP, 'sw')['s']
    t.ledge(k.s, 'bda58a', 0, 144, 12.2, 12.8, .5)
    dark_window(k, b, 0, 14.6, 14, 23.4, 6)
    dark_window(k, b, 14.6, 29, 14, 23.4, 6)
    dark_window(k, t, 0, 62, 14, 23.4, 26)
    for bay, w in ((b, 29), (t, 62)):
        bay.ledge(k.s, '555d60', 0, w, 23.4, 23.8, .6)
        bay.ledge(k.s, '555d60', 0, w, 13.6, 14, .6)
    k.glazing(b, 0, 29, 7.4, 13.6, 16, 2, .25, mull='5d676c', depth=.15)
    b.panel(k.s, 'e8e6de', 9, 5, .2, 4.4, .15)
    k.glazing(b, 9.5, 13.5, .3, 3.8, 3, 1, .8, depth=.2)
    # Low glass wall with a chequer of clear and pale panes.
    n, w = 42, 105/42
    t.panel(k.s, 'a6a198', 39, 105, -3, .5, .1)
    for i in range(n):
        for j in range(4):
            pale = (i+j) % 2 and k.rng.random() < .75
            lit = k.rng.random() < .22
            t.panel(k.l if lit else k.g, '8e9a98' if lit else 'a9b6b6' if pale else k.rng.choice(['4f626b', '5b6e76', '465a64']),
                    39+i*w, w-.1, .5+j*1.45, .5+(j+1)*1.45-.08, .16)
    t.ledge(k.s, 'cdb79b', 38.6, 105.4, 6.3, 7, .5)
    # Projecting stone field with a dark glazed band below it.
    k.box(k.s, 'b39c80', 166, 203, S-1.5, S+.4, 16.4, 35.4)
    stone(k, k.edge((166, S+.4), (203, S+.4)), 0, 37, 16.4, 35.4)
    for bay in (k.edge((203, S+.4), (203, S-1)), k.edge((166, S-1), (166, S+.4))):
        bay.panel(k.s, 'd8c3a7', 0, 1.4, 16.4, 35.4, .03)
    k.glazing(t, 79, 144, 12.8, 16.2, 30, 1, .3, mull='4d565a', depth=.12)
    t.panel(k.s, DARK, 115, .5, 12.8, TOP-1, .1)


def white_box(k):
    x0, x1, z0, z1, lo, hi = 30, 59, 44, 74, 5.8, 36.5
    k.box(k.g, 'b9c6c3', x0, x1, z0, z1, lo, hi)
    for a, b, n in (((x0, z1), (x1, z1), 10), ((x1, z1), (x1, z0), 10), ((x0, z0), (x0, z1), 10)):
        bay = k.edge(a, b)
        w, h = bay.width/n, (hi-lo)/9
        for i in range(n):
            for j in range(9):
                on = j < 2
                bay.panel(k.l if on else k.g, k.rng.choice(['cfdad6', 'c5d2cf', 'd7e0dc', 'cbd7d4']), i*w+.05, w-.1, lo+j*h+.05, lo+(j+1)*h-.05, .08)
        bay.ledge(k.s, 'eef0ec', 0, bay.width, hi-.3, hi+.5, .15)
    flat(k, 'cfcabd', x0, x1, z0, z1, hi+.1)
    k.s.face('d8d4c8', [(x0, -z0, lo-.02), (x1, -z0, lo-.02), (x1, -z1, lo-.02), (x0, -z1, lo-.02)])
    # Recessed entrance hall with doors and downlights.
    k.box(k.s, 'b0a898', x0, x1, z0, 66, -3, .1)
    f = k.edge((x0, 66), (x1, 66))
    k.glazing(f, 0, 29, .1, 5.8, 12, 2, .65, depth=.05, w=.16)
    for i in range(4):
        f.ledge(k.s, 'c9ccca', 7.4+i*3.6, .2, .1, 3.1, .5)
    f.ledge(k.s, 'c9ccca', 7, 15, 3.1, 3.4, 1.4)
    for x in (31, 40, 49, 58):
        k.box(k.s, 'dfe2df', x-.45, x+.45, 72.6, 73.5, -3, lo, False)
    for x in range(33, 59, 4):
        for z in (68.5, 71.5):
            k.box(k.l, 'f3e6c8', x-.25, x+.25, z-.25, z+.25, lo-.1, lo-.02)


def east(k):
    w = block(k, 142, 232, -49, S-1, TOP, 'news', roof='b5b0a3')
    e = w['e']      # u runs from the south corner to the north
    # Glazed corner of the upper hall with terraces behind the stone return.
    e.ledge(k.s, 'bda58a', 0, 117, 12.2, 12.8, .5)
    k.glazing(e, 26, 74, 14, 27.6, 20, 4, .3, mull='5d676c', depth=.35)
    for h in (17.4, 20.8, 24.2):
        e.ledge(k.s, '8b8f8d', 26, 48, h-.15, h+.15, .7)
    e.ledge(k.s, EDGE, 25.4, 49.2, 27.6, 28.2, .9)
    k.glazing(e, 1.5, 22, .5, 6.2, 12, 3, .35, depth=.12)
    e.panel(k.s, 'cdb79b', 27, 13, 0, 7.4, 1.2)
    k.box(k.s, 'cdb79b', 232, 235, 28, 41, -3, 7.4)
    stone(k, k.edge((235, 41), (235, 28)), 0, 13, 0, 7.4, 4.3, 3.6)
    k.glazing(e, 42, 66, .3, 6.4, 10, 2, .7, depth=.1, w=.16)
    k.box(k.s, 'd8d4c9', 232, 238.5, 3, 25, 6.5, 7.2)
    k.box(k.s, 'cfcac0', 237, 237.6, 4, 4.6, -3, 6.5, False)
    k.box(k.s, 'cfcac0', 237, 237.6, 23.4, 24, -3, 6.5, False)
    for z in (6, 10, 14, 18, 22):
        k.box(k.l, 'f3e6c8', 234.8, 235.4, z-.3, z+.3, 6.4, 6.49)
    k.glazing(e, 84, 112, 15.5, 17.5, 10, 1, .2, depth=.1)
    n = w['n']
    k.glazing(n, 10, 80, 15.5, 17.4, 24, 1, .2, depth=.1)
    n.panel(k.s, DARK, 30, 16, .2, 5, .1)
    n.panel(k.s, '6d706d', 56, 10, .2, 5, .1)


def ring(k, x, z, r, r0, h):
    """Low white drum with a round roof light."""
    n = 28
    pts = lambda q: [(x+q*cos(2*pi*i/n), z+q*sin(2*pi*i/n)) for i in range(n)]
    k.mass(k.g, '6b7f86', pts(r-1.5), h, h+3.4, False)
    k.mass(k.s, 'efefea', pts(r), h+3.4, h+4.4)
    k.mass(k.g, '6f8a8a', pts(r0), h+4.4, h+4.9, False)
    for i in range(6):
        a = pi*i/6
        for s in (0, pi):
            p, q = (x+r0*cos(a+s), z+r0*sin(a+s)), (cos(a+s+pi/2)*.09, sin(a+s+pi/2)*.09)
            k.s.face('dfe3e0', [(x+q[0], -z-q[1], h+4.93), (x-q[0], -z+q[1], h+4.93), (p[0]-q[0], -p[1]+q[1], h+4.93), (p[0]+q[0], -p[1]-q[1], h+4.93)])


def skylight(k):
    """Long glass roof that widens in the middle."""
    north = curve([(-155, 20), (-114, 26), (-79, 30), (-59, 34), (21, 33), (34, 27), (48, 24), (81, 24), (142, 15)], 3)
    southern = curve([(-155, 35), (-114, 42), (-94, 47), (-64, 49), (21, 46), (45, 44), (56, 38), (81, 35), (142, 26)], 3)
    h = 30.6
    for i in range(len(north)-1):
        a, b, c, d = southern[i], southern[i+1], north[i+1], north[i]
        m0, m1 = tuple((p+q)/2 for p, q in zip(a, d)), tuple((p+q)/2 for p, q in zip(b, c))
        n = max(1, round((b[0]-a[0])/5.5))
        mix = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
        for j in range(n):
            s, e = j/n, (j+1)/n
            tint = k.rng.choice(['3d4f55', '455a60', '4c6166', '40555b'])
            lit = k.rng.random() < .3
            p = [mix(a, b, s), mix(a, b, e), mix(m0, m1, e), mix(m0, m1, s)]
            q = [mix(m0, m1, s), mix(m0, m1, e), mix(d, c, e), mix(d, c, s)]
            for quad, hh in ((p, (0, 0, 1.6, 1.6)), (q, (1.6, 1.6, 0, 0))):
                (k.l if lit else k.g).face(tint, [(x, -z, h+t) for (x, z), t in zip(quad, hh)])
                x, z = quad[0]
                u, v = quad[3]
                k.s.face('8f9a9c', [(x-.1, -z, h+hh[0]+.04), (x+.1, -z, h+hh[0]+.04), (u+.1, -v, h+hh[3]+.04), (u-.1, -v, h+hh[3]+.04)])
        # White rims, broad where the roof swells.
        for (p, q), side in (((a, b), 1), ((d, c), -1)):
            w = 1.5+(1.6 if -20 < p[0] < 60 else 0)
            bay = [(p[0], -p[1]), (q[0], -q[1]), (q[0], -q[1]-side*w), (p[0], -p[1]-side*w)]
            if side > 0:
                bay.reverse()
            k.s.face(WHITE, [(x, y, h+1) for x, y in bay])
            r = k.edge(q, p) if side > 0 else k.edge(p, q)
            r.panel(k.s, 'd4d4ce', 0, r.width, h-.6, h+1)


def mall_roof(k):
    # Plant strip above the shops along the north edge, then the lower street roof.
    block(k, -155, 142, -7, 17, 34, 'n', roof='8f8f87')
    k.box(k.s, 'a39d90', -155, 142, 17, 45, 20, 30)
    k.box(k.s, '8a7a66', -44, 26, 17.4, 29, 30, 30.5)
    k.box(k.s, '76705c', -40, 14, 24, 26, 30.5, 31)
    skylight(k)


def deck(k):
    """Open car park storeys with parking on the roof."""
    x0, x1, z0, z1, h = -155, 94, -54, -7, 26
    k.box(k.s, '4b4d4b', x0, x1, z0+1.4, z1, -3, h-.4, False)
    flat(k, 'c3bcaf', x0, x1, z0, z1, h-.38)
    n = k.edge((x1, z0), (x0, z0))
    stone(k, n, 0, 249, -1, 7.6, 12, 4.3)
    n.panel(k.s, 'b39c80', 0, 249, -3, 7.6)
    for lo in (11, 14.6, 18.2, 21.8):
        k.box(k.s, 'c4ae92', x0, x1, z0, z0+1.6, lo-.6, lo+1.1)
    k.box(k.s, 'cbb396', x0, x1, z0, z0+.8, h-.6, h+1)
    k.box(k.s, '9a958a', x0, x1, z0+.9, z0+1.6, 7.6, 7.8)
    for i in range(20):
        n.ledge(k.s, 'cbb396', min(i*13, 248), 1, 0, h-.4, .15)
    for u in (52, 150, 214):
        n.panel(k.s, DARK, u, 13, .1, 4.8, .12)
        n.ledge(k.s, 'd8d4c9', u-.6, 14.2, 4.8, 5.4, 1.8)
    # Bays, lanes, movement joints and low plant beds as in the aerial view.
    for a, b in ((-51.5, -46.5), (-41.5, -36.5), (-34.5, -29.5), (-22, -17)):
        for i in range(24):
            x = -118+i*7.8
            if x < 68:
                flat(k, 'e4e0d6', x, x+.16, a, b, h-.33)
    for a, b in ((-45.6, -42.4), (-28.6, -23)):
        flat(k, 'a8a499', -122, 72, a, b, h-.35)
    k.box(k.s, '7d7a70', -118, 70, -36, -35.2, h-.4, h+.5)
    for x in (-76, 13):
        k.box(k.s, '8d7f72', x-.7, x+.7, -51, -8, h-.4, h+.3)
    k.box(k.s, 'd6d3ca', -44, -39, -40, -34, h-.4, h+3)
    for x, z, s in ((-140, -29, 1), (80, -34, -1)):
        m = 20
        p = lambda r, q, i: (x+r*cos(2*pi*i/m), -z+q*sin(2*pi*i/m))
        for i in range(m):
            a, b, c, d = p(9.5, 13, i), p(9.5, 13, i+1), p(5, 8.5, i+1), p(5, 8.5, i)
            g = -1.2*(i/m)
            k.s.face('8d8a83', [(*a, h+.1), (*b, h+.1), (*c, h+.1), (*d, h+.1)])
            k.s.face('d8d2c6', [(*a, h-.3), (*b, h-.3), (*b, h+1.3), (*a, h+1.3)])
            k.s.face('b9b3a7', [(*b, h+.1), (*a, h+.1), (*a, h+1.3), (*b, h+1.3)])
            k.s.face('b9b3a7', [(*d, h+.1), (*c, h+.1), (*c, h+1.1), (*d, h+1.1)][::-1])
            k.s.face('c9c3b8', [(*d, h+.1), (*c, h+.1), (*c, h+1.1), (*d, h+1.1)])
        disc(k, k.s, '34393a', x, z, 5, h+.13, m, 8.5)
    # Low planted roof between the car park and the east wing.
    w = block(k, 94, 142, -52, -7, 12, 'n', roof='4f5a48')['n']
    k.glazing(w, 6, 42, 1, 5.4, 12, 1, .3, depth=.1)
    for i in range(7):
        x = 98+i*6
        k.box(k.s, k.rng.choice(['58664a', '66705a', '4d5b45']), x, x+3.4, -47, -14, 11.1, 12.1)
    e = k.edge((94, -7), (94, -54))
    for lo in (12, 16.8, 21.4):
        e.panel(k.s, 'c4ae92', 0, 47, lo, lo+2.6, .1)


def ducts(k, x0, x1, z0, z1, h, n):
    """Pale ducts, coolers and plant cabins on a roof."""
    w = (x1-x0)/n
    for i in range(n):
        x = x0+i*w
        kind = k.rng.random()
        if kind < .55:
            z = k.rng.uniform(z0+2, z1-3)
            c = k.rng.choice(['dcdac6', 'd3d1bf', 'e2e0cf'])
            k.box(k.s, c, x+.5, x+w+1.2, z, z+1.3, h+.5, h+1.7)
            k.box(k.s, c, x+.5, x+1.8, min(z+1.3, z1-2), z1-1, h+.5, h+1.7)
        elif kind < .8:
            z = k.rng.uniform(z0+1, max(z0+1.2, z1-7))
            k.box(k.s, 'c9ccc9', x+.8, x+w-.8, z, z+5, h, h+2.4)
            for q in (.3, .7):
                disc(k, k.s, '4a5255', x+w*q, z+2.5, 1.2, h+2.44, 8)
        else:
            k.box(k.s, 'c9c8c0', x+.6, x+w-.6, z0+1.2, z1-1.2, h, h+3)
        if kind < .8:
            k.box(k.s, '787c78', x+.6, x+w-1, z0+.6, z0+1.9, h, h+.9)


def plant(k):
    h = 33.1
    for z0, z1 in ((-6, 5), (6, 16)):
        ducts(k, -152, 140, z0, z1, h, 21)
    ducts(k, -152, -60, 53, 69, 34.1, 9)
    ducts(k, -52, 26, 46, 59, 27.1, 7)
    ducts(k, 92, 230, 41, 66, 35.1, 13)
    ducts(k, 62, 86, 40, 64, 28.6, 3)
    # West wing: round roof light, terrace, green court, white sheds.
    h = TOP-1.58
    flat(k, '8f8375', -209, -184, -28, 30, h+.02)
    ring(k, -191, 11, 14.5, 7.2, h)
    k.box(k.s, '4f7a4c', -207, -180, 30, 55, h, h+.12)
    k.box(k.s, 'a5614c', -207, -180, 28, 30, h, h+.2)
    for x in (-207, -193.6, -180.2):
        k.box(k.s, 'dfe2dc', x, x+.2, 30, 55, h+.12, h+.2)
    for i in range(6):
        k.box(k.s, 'e6e7e2', -226, -208, 31+i*4, 34.7+i*4, h, h+2.6)
    ducts(k, -224, -158, -52, -30, h, 9)
    ducts(k, -222, -210, -26, 26, h, 2)
    ducts(k, -178, -157, -28, 66, h, 3)
    ducts(k, -232, -160, 58, 68, h, 9)
    k.box(k.s, 'cfd2d0', -172, -158, -40, -26, h, h+4)
    # East wing: pool terrace, pale roof, second round light, landing circle.
    h = 35.12
    flat(k, 'd9c09a', 177, 207, -25, 38, h+.05)
    ring(k, 187, 15, 12, 5.6, h+.05)
    k.box(k.s, 'e8e8e2', 208, 222, -4, 39, h, h+.6)
    flat(k, '77a9c4', 209, 221, -3, 26, h+.64)
    flat(k, '4a7da6', 209, 221, 27, 38, h+.64)
    k.box(k.s, 'b9c7bd', 171, 208, -45, -26, h, h+3.2)
    for i in range(1, 8):
        flat(k, 'a3b2a9', 171+i*4.6, 171.2+i*4.6, -45, -26, h+3.24)
    k.box(k.s, 'bcbab2', 146, 170, -44, -6, h, h+2.6)
    k.box(k.s, 'bcbab2', 211, 229, -46, -8, h, h+2.2)
    ducts(k, 147, 169, -42, -20, h+2.6, 3)
    ducts(k, 212, 228, -44, -20, h+2.2, 2)
    flat(k, '8f7a66', 145, 170, 30, 39, h+.05)
    flat(k, '8d8b80', 145, 170, 8, 30, h+.05)
    n = 24
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        k.s.face('ecebe4', [(156+r*cos(t), -20+r*sin(t), h+.1) for r, t in ((4.7, a), (4.7, b), (4.3, b), (4.3, a))][::-1][::-1])
    for x, w, z0, z1 in ((154, .5, 18, 22), (157.5, .5, 18, 22), (154, 4, 19.8, 20.3)):
        flat(k, 'ecebe4', x, x+w, z0, z1, h+.1)
    for x in range(182, 204, 6):
        k.box(k.s, 'c8b48e', x, x+.4, -22, -4, h, h+1)


def main():
    k = Kit('Goyang mall', 1717)
    prow(k)
    south(k)
    white_box(k)
    east(k)
    mall_roof(k)
    deck(k)
    plant(k)
    k.save('goyang-starfield')


main()
