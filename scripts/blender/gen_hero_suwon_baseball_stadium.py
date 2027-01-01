"""Suwon ballpark in Jowon-dong. Metres, +z runs from home plate to centre field.

The field edge and outfield rim follow the mapped outlines. The infield stand,
its roof, seats, dugouts, field markings and west terrace follow a satellite
picture and a photo. Heights, wall finishes and lights are estimates.
"""
from math import cos, hypot, pi, radians, sin

from gen_hero_suwon_station import Kit

OUTER = [(34, -107), (19, -112.5), (4, -114.5), (-11, -112.5), (-25, -107), (-40, -98.5), (-55, -83), (-68, -60), (-77, -43), (-84, -8), (-85, 8.4), (-82.8, 20.8), (-79.4, 30.5), (-74.5, 41.5), (-63.4, 55.4), (-49.1, 68.1), (-33.7, 75.7), (-14.2, 80.4), (5.6, 80.9), (25.3, 77.2), (43.1, 69.3), (56.1, 59.4), (70.4, 42.7), (80.4, 24), (87.6, -2.2), (84, -28), (79, -43), (72, -60), (60, -83), (48, -97)]
INNER = [(21.8, -61.8), (17.1, -69.2), (11.1, -73.1), (5.4, -74.7), (-5.1, -74.8), (-14.1, -68.6), (-18.7, -62.4), (-65.7, 11.6), (-60.3, 29), (-53.6, 40.7), (-39.9, 54.5), (-23.7, 62.1), (-2.4, 65.6), (15.1, 63.4), (31.1, 58.4), (46.2, 49.2), (56, 37.7), (64.3, 22.1), (68.6, 11.5), (32.9, -44.5)]
HOME = (3.4, -53)
F = 6.6                      # Field above the street level at the origin.
STEP = 5
POLE = 95                    # The tall stand reaches this angle from home.
CONC, PALE, DARK = 'aba89f', 'd8d6cf', '3b4246'
RED, TABLE = ['a23a3d', '9a3437', 'ab4346'], ['7b828a', '6d747c']
COVER = 60                   # The roof reaches this angle from home.


def hit(poly, a):
    """Point of an outline seen from the origin at angle a from home plate."""
    dx, dz = sin(radians(a)), -cos(radians(a))
    for (x0, z0), (x1, z1) in zip(poly, poly[1:]+poly[:1]):
        d = dx*(z1-z0)-dz*(x1-x0)
        if abs(d) < 1e-9:
            continue
        t = (x0*(z1-z0)-z0*(x1-x0))/d
        u = (x0*dz-z0*dx)/d
        if t > 0 and -1e-9 <= u <= 1+1e-9:
            return x0+u*(x1-x0), z0+u*(z1-z0)


def ring(a, t):
    (x0, z0), (x1, z1) = hit(INNER, a), hit(OUTER, a)
    return x0+(x1-x0)*t, z0+(z1-z0)*t


def tall(a):
    return abs((a+180) % 360-180) < POLE


def lay(mat, color, pts, down=False):
    """Face from (x, z, height) points, turned up or toward the field."""
    q = [(x, -z, h) for x, z, h in pts]
    (ax, ay, az), (bx, by, bz) = [tuple(q[i+2][m]-q[i][m] for m in range(3)) for i in (0, 1 if len(q) > 3 else 0)]
    if len(q) == 3:
        (ax, ay, az), (bx, by, bz) = [tuple(q[i][m]-q[0][m] for m in range(3)) for i in (1, 2)]
    nx, ny, nz = ay*bz-az*by, az*bx-ax*bz, ax*by-ay*bx
    flat = abs(nz) > .05*hypot(nx, ny, nz)
    good = nz > 0 if flat else nx*q[0][0]+ny*q[0][1] < 0
    mat.face(color, q if good != down else q[::-1])


def strip(mat, color, a, b, t0, h0, t1, h1, flip=False):
    """One slab between two angles, facing up or toward the field."""
    lay(mat, color, [(*ring(b, t0), h0), (*ring(a, t0), h0), (*ring(a, t1), h1), (*ring(b, t1), h1)], flip)


def rows(k, a, b, t0, h0, t1, h1, n, seats=RED):
    for i in range(n):
        ta, tb = t0+(t1-t0)*i/n, t0+(t1-t0)*(i+1)/n
        h, g = h0+(h1-h0)*i/n, h0+(h1-h0)*(i+1)/n
        strip(k.s, k.rng.choice(seats), a, b, ta, h, tb, h)
        strip(k.s, 'b7b4ab', a, b, tb, h, tb, g)


def end_wall(k, a, profile, flip):
    q = [(ring(a, t)[0], -ring(a, t)[1], h) for t, h in profile]
    k.s.face(CONC, q[::-1] if flip else q)


def infield(k, a, b):
    i = int(a//STEP)
    m = abs(a+STEP/2)
    covered = m < COVER
    # One long rake of seats, split by a cross aisle. Stairs between blocks.
    t = .24 if 70 < m < 90 else 0
    c = a+.45
    strip(k.s, '31403a' if t else '7d3233', a, b, 0, F, 0, F+(.2 if t else 1.2))
    if t:       # Fenced bullpen in front of the last blocks.
        strip(k.s, '3c6a4b', a, b, 0, F+.2, t, F+.2)
        strip(k.s, CONC, a, b, t, F+.2, t, F+3.2)
    low = F+(3.2 if t else 1.2)
    grey = 10 < m < 40
    rows(k, c, b, t, low, .16+t*.5, F+4, 2 if t else 3)
    rows(k, c, b, .16+t*.5, F+4, .34, F+7.4, 4, TABLE if grey else RED)
    strip(k.s, 'cfcbc0', a, c, t, low+.1, .34, F+7.7)
    strip(k.s, 'c9c5ba', a, b, .34, F+7.4, .38, F+7.4)
    strip(k.s, '5a3a38' if m < 14 else 'b7b4ab', a, b, .38, F+7.4, .38, F+8.6)
    back, high, n = (.7, F+15.6, 6) if covered else (.94, F+19, 9)
    rows(k, c, b, .38, F+8.6, back, high, n)
    strip(k.s, 'cfcbc0', a, c, .38, F+8.7, back, high+.25)
    if covered:
        # Glazed box level below the roof, set behind a dark ledge.
        strip(k.s, DARK, a, b, back, high, back, high+1.1)
        strip(k.s, CONC, a, b, back, high+1.1, back+.07, high+1.1)
        lit = k.rng.random() < .55
        strip(k.l if lit else k.g, '7b8583' if lit else '3f525b', a, b, back+.07, high+1.1, back+.07, high+4.4)
        strip(k.s, 'd8d6cf', a, b, back+.07, high+4.4, back+.07, F+21)
        strip(k.s, CONC, a, b, back+.07, F+21, 1, F+21)
    else:
        strip(k.s, CONC, a, b, back, high, 1, high)
        lay(k.s, PALE, [(*ring(b, 1), high), (*ring(a, 1), high), (*ring(a, 1), F+21), (*ring(b, 1), F+21)])
    # Street front: shops, a clad band and open concourses behind piers.
    p, q = ring(b, 1), ring(a, 1)
    bay = k.edge(p, q)
    w = bay.width
    bay.panel(k.s, CONC, 0, w, -7, F)
    # Wall only where it shows, between the openings.
    for lo, hi in ((F+3.6, F+6.2), (F+9.9, F+11.1), (F+14.9, F+16.1), (F+19.9, F+21)):
        bay.panel(k.s, 'b3b0a7', 0, w, lo, hi)
    bay.panel(k.s, 'b3b0a7', w-.75, .75, F, F+21)
    for h in (.6, F-1.6):
        bay.ledge(k.s, PALE, 0, w, h, h+.5, .35)
    k.glazing(bay, .7, w-.7, F+.3, F+3.8, 4, 1, .5, depth=.05)
    bay.ledge(k.s, DARK, 0, w, F+4, F+4.6, 1.6)
    bay.panel(k.l, 'd9d2bd', .8, w-1.6, F+4.7, F+5.2, .1)
    for h in (F+6, F+11, F+16):
        bay.panel(k.g, '2f373b', .5, w-1, h+1.3, h+4, .04)
        bay.panel(k.l, 'd9d2bd', w*.3, w*.4, h+3.6, h+3.8, .06)
        bay.ledge(k.s, PALE, 0, w, h, h+1.3, .5)
    bay.ledge(k.s, PALE, 0, w, F+20.6, F+22.2, .5)
    bay.ledge(k.s, 'c4c2ba', 0, .6, -7, F+21, .8)
    if i % 4 == 0:      # Perforated panels on the stair bays.
        for j in range(6):
            bay.ledge(k.s, '8c3a39' if j % 2 else PALE, w*.12+j*w*.13, w*.07, F+5.6, F+20.4, .95)


def outfield(k, a, b):
    strip(k.s, '1f3b30', a, b, 0, F, 0, F+4)
    if 168 < a % 360 < 190:          # Dark batter's eye behind centre field.
        strip(k.s, '2f3f37', a, b, 0, F+4, .8, F+8)
    elif 125 < a % 360 < 150:       # Grass bank with picnic seats.
        strip(k.s, '66794b', a, b, 0, F+4, .75, F+7.4)
        strip(k.s, CONC, a, b, .75, F+7.4, .8, F+8)
    else:
        rows(k, a, b, 0, F+4, .8, F+8, 4, ['8f8a7c', '9a9486', '7f7b70'])
    strip(k.s, CONC, a, b, .8, F+8, 1, F+8)
    bay = k.edge(ring(b, 1), ring(a, 1))
    w = bay.width
    bay.panel(k.s, CONC, 0, w, -7, F+8)
    bay.ledge(k.s, PALE, 0, w, F+7.4, F+9, .3)
    bay.panel(k.g, '39444a', .8, w-1.6, F+2, F+5.4, .04)
    bay.ledge(k.s, 'c4c2ba', 0, .5, -7, F+8, .5)
    bay.panel(k.l, 'd9d2bd', w*.35, w*.3, F+5.8, F+6.05, .06)


def canopy(k):
    """Smooth white roof on steel ribs over the back of the infield stand."""
    P = lambda x, t, h: (ring(x, t)[0], -ring(x, t)[1], h)
    sect = [(.56, F+26.3), (.62, F+27.1), (.86, F+26.4), (1.03, F+24.4), (1.03, F+22.4)]
    for a in range(-COVER, COVER, STEP):
        b = a+STEP
        for (t0, h0), (t1, h1) in zip(sect, sect[1:]):
            q = [P(b, t0, h0), P(a, t0, h0), P(a, t1, h1), P(b, t1, h1)]
            k.s.face('e9ecec' if t1 != t0 else 'd5d9da', q)
        q = [P(b, .56, F+26.3), P(a, .56, F+26.3), P(a, 1.03, F+22.4), P(b, 1.03, F+22.4)]
        k.s.face('9da2a4', q[::-1])
        x0, z0 = ring(a, .99)
        x1, z1 = ring(a, .6)
        d = hypot(x1-x0, z1-z0)
        nx, nz = -(z1-z0)/d*.14, (x1-x0)/d*.14
        for s in (1, -1):
            q = [(x0+s*nx, -(z0+s*nz), F+21), (x1+s*nx, -(z1+s*nz), F+25.4), (x1+s*nx, -(z1+s*nz), F+26), (x0+s*nx, -(z0+s*nz), F+22.8)]
            k.s.face('dfe0dd', q if s > 0 else q[::-1])
        x, z = ring(a+STEP/2, .66)
        k.box(k.l, 'f1ead6', x-.6, x+.6, z-.25, z+.25, F+24.9, F+25.1)
    for a, flip in ((-COVER, False), (COVER, True)):
        q = [P(a, t, h) for t, h in sect]
        k.s.face('d5d9da', q[::-1] if flip else q)


def slab(k, color, pts, h):
    lay(k.s, color, [(x, z, h) for x, z in pts])


def clip(poly, x0, x1):
    """Part of a plan between two north-south lines."""
    for lim, sg in ((x0, 1), (x1, -1)):
        out = []
        for a, b in zip(poly, poly[1:]+poly[:1]):
            ia, ib = (a[0]-lim)*sg >= 0, (b[0]-lim)*sg >= 0
            if ia:
                out.append(a)
            if ia != ib:
                t = (lim-a[0])/(b[0]-a[0])
                out.append((lim, a[1]+(b[1]-a[1])*t))
        poly = out
    return poly


def disc(x, z, r, n=14):
    return [(x+r*cos(t*2*pi/n), z+r*sin(t*2*pi/n)) for t in range(n)]


def field(k):
    pts = [hit(INNER, a) for a in range(0, 360, STEP)]
    edge = [(x*.925, z*.95) for x, z in pts]
    n = len(pts)
    # Red warning track, then grass mown in stripes toward centre field.
    for i in range(n):
        j = (i+1) % n
        slab(k, 'a8492f', [pts[i], pts[j], edge[j], edge[i]], F)
    x = -66
    i = 0
    while x < 66:
        band = clip(edge, x, x+6)
        if len(band) > 2:
            band = [p for q, p in enumerate(band) if hypot(p[0]-band[q-1][0], p[1]-band[q-1][1]) > .02]
            k.s.face(['4f7638', '5b8442'][i % 2], sorted_up(band, F))
        x += 6
        i += 1
    hx, hz = HOME
    s = 27.43/2**.5
    arc = []
    for i in range(17):          # 95 ft arc round the pitcher's plate.
        t = radians(90-(-1+2*i/16)*78)
        arc.append((hx+28.96*cos(t), hz+18.4+28.96*sin(t)))
    for a, b in zip(arc, arc[1:]):
        lay(k.s, 'ad6a42', [(hx, hz+2, F+.04), (*a, F+.04), (*b, F+.04)])
    c = (hx, hz+s)
    base = [(hx, hz), (hx+s, hz+s), (hx, hz+2*s), (hx-s, hz+s)]
    slab(k, '4f7a3c', [(c[0]+(x-c[0])*.84, c[1]+(z-c[1])*.84) for x, z in base], F+.08)
    slab(k, 'c39a72', disc(hx, hz+18.4, 2.9), F+.12)
    slab(k, 'ad6a42', disc(hx, hz, 4.2), F+.1)
    for sd in (1, -1):           # Clay lanes along the first runs of the foul lines.
        e, w = (hx+sd*21, hz+21), .9
        slab(k, 'ad6a42', [(hx+w, hz-w*sd), (e[0]+w, e[1]-w*sd), (e[0]-w, e[1]+w*sd), (hx-w, hz+w*sd)], F+.06)
        w = 64.6 if sd > 0 else 66
        e = (hx+sd*w, hz+w)
        q = [(hx+sd*1.4, hz+1.55), (hx+sd*1.55, hz+1.4), (e[0]+.08*sd, e[1]-.08), (e[0]-.08*sd, e[1]+.08)]
        slab(k, 'efeee8', q, F+.14)
        k.box(k.s, 'e0b52c', e[0]-.2, e[0]+.2, e[1]-.2, e[1]+.2, F, F+18)
    for x, z in base:
        slab(k, 'efeee8', [(x-.25, z-.25), (x+.25, z-.25), (x+.25, z+.25), (x-.25, z+.25)], F+.16)


def sorted_up(pts, h):
    q = [(x, -z, h) for x, z in pts]
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(q, q[1:]+q[:1]))
    return q if area > 0 else q[::-1]


def dugouts(k):
    """White roofed dugouts and box rows along the red track."""
    for quad in ([(-29.5, -47), (-19.5, -62.5), (-23.5, -65), (-33.5, -49.5)],
                 [(34.5, -47), (23.5, -63.5), (27.5, -66), (38.5, -49.5)]):
        k.mass(k.s, 'ebebe7', quad, F+2.5, F+2.9)
        k.mass(k.s, '4b5358', [(x+(quad[3][0]-quad[0][0])*.3, z+(quad[3][1]-quad[0][1])*.3) for x, z in quad[:2]]+quad[2:], F, F+2.5, False)
    # Small white service huts among the seats.
    for a, t in ((-63, .55), (-74, .62), (-33, .45), (39, .45), (68, .5), (56, .5), (-53, .5), (82, .62)):
        x, z = ring(a, t)
        h = F+8.6+(t-.38)*(21.9 if abs(a) < COVER else 18.6)
        k.box(k.s, 'e9e8e3', x-1.2, x+1.2, z-1.3, z+1.3, h-1, h+2.5)


def west(k):
    """Concourse with parasols and a raised seat terrace beside right field."""
    deck = [(-85.6, -8), (-79, -36), (-83.5, -37.5), (-94, -12), (-96, 6), (-92.5, 31), (-83.5, 27), (-86, 9)]
    for bay in k.mass(k.s, 'c9c6bd', deck, -7, F+5.4):
        k.glazing(bay, .4, bay.width-.4, F+.6, F+4.2, max(1, round(bay.width/3.4)), 1, .3)
        bay.ledge(k.s, 'eceae4', 0, bay.width, F+5.2, F+6.4, .3)
    slab(k, 'dedbd2', deck, F+5.44)
    for i in range(9):
        t = i/8
        x, z = -87+(-90.5+87)*(1-abs(1-2*t))-abs(1-2*t)*(-2 if t < .5 else 1), -25+t*48
        k.box(k.s, 'a9acac', x-.06, x+.06, z-.06, z+.06, F+5.4, F+7.6)
        top = (x, -z, F+8.3)
        c = [(x+dx, -z-dz, F+7.6) for dx, dz in ((-1.4, -1.4), (1.4, -1.4), (1.4, 1.4), (-1.4, 1.4))]
        for a, b in zip(c, c[1:]+c[:1]):
            k.s.face('f1efe9', [b, a, top])
            k.s.face('c9c7c0', [a, b, (x, -z, F+7.6)])
    a, b, c, d = (-80.5, 32), (-64.5, 55.5), (-73.5, 63), (-91, 37.5)
    k.mass(k.s, 'bcb9b0', [a, b, c, d], -7, F+9)
    for p, q in ((c, d), (d, a), (b, c)):
        bay = max((k.edge(p, q), k.edge(q, p)), key=lambda e: e.at(0, 0, 1)[0]*-.8-e.at(0, 0, 1)[1]*.6)
        n = max(2, round(bay.width/5))
        for i in range(n+1):
            bay.ledge(k.s, 'd2cfc6', min(i*bay.width/n, bay.width-.6), .6, -7, F+9, .5)
        for h in (0, F+.6, F+5):
            for i in range(n):
                bay.panel(k.g, '39444a', i*bay.width/n+.9, bay.width/n-1.2, h+.3, h+3, .05)
    front = k.edge(b, a)
    front.panel(k.s, DARK, 0, front.width, F+7.4, F+9.4, .3)
    mix = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
    n = 7
    for i in range(n):
        h, g = F+9+i*.8, F+9.8+i*.8
        p, q = mix(a, d, i/n), mix(b, c, i/n)
        u, v = mix(a, d, (i+1)/n), mix(b, c, (i+1)/n)
        for j in range(5):
            e = [mix(p, q, (j+.05)/5), mix(p, q, (j+.95)/5), mix(u, v, (j+.95)/5), mix(u, v, (j+.05)/5)]
            slab(k, k.rng.choice(['7e2f31', '88383a']), e, h+.45)
        slab(k, 'c6c2b7', [p, q, v, u], h)
        lay(k.s, 'b0ada4', [(*u, h), (*v, h), (*v, g), (*u, g)])
    for p, q in ((c, d), (d, a), (b, c)):
        bay = k.edge(p, q)
        for sd in (bay, k.edge(q, p)):
            sd.panel(k.s, 'bcb9b0', 0, sd.width, F+9, F+15.6 if p == c else F+10.4)


def towers(k):
    """Six masts with lamp panels aimed at the infield."""
    for a in (-128, -50, -33, 33, 50, 128):
        x, z = ring(a, 1.0 if tall(a) else .9)
        dx, dz = -x, -20-z
        d = hypot(dx, dz)
        dx, dz = dx/d, dz/d
        x, z = x-dx*1.6, z-dz*1.6
        top = 39
        k.mass(k.s, '8b9194', disc(x, z, .75, 8), -6, F+18)
        k.mass(k.s, '8b9194', disc(x, z, .5, 8), F+18, F+top)
        px, pz = -dz, dx
        c = (x+dx*1.3, z+dz*1.3)
        for r in range(4):
            h = F+top-6.2+r*1.6
            k.mass(k.s, '6d7478', [(c[0]+px*u+dx*v, c[1]+pz*u+dz*v) for u, v in ((-4, 0), (4, 0), (4, -.9), (-4, -.9))], h-.2, h)
        a0, a1 = (c[0]-px*4, c[1]-pz*4), (c[0]+px*4, c[1]+pz*4)
        bay = k.edge(a1, a0)
        if (bay.out.x*dx-bay.out.y*dz) < 0:
            bay = k.edge(a0, a1)
        for r in range(4):
            for q in range(7):
                u, h = .15+q*1.12, F+top-6.2+r*1.6
                bay.panel(k.l, 'f4f1e4', u, .92, h, h+1, .1)
                p0, p1 = bay.at(u, h, .05), bay.at(u+.92, h, .05)
                k.s.face('565d61', [p1, p0, (*p0[:2], h+1), (*p1[:2], h+1)])


def scoreboard(k):
    # Plain dark block beside the board, behind centre field.
    k.box(k.s, '3a4247', -10, 13, 68, 79.5, F, F+9.4)
    k.box(k.s, 'e6e5e0', -9, -1, 70, 76, F+9.4, F+10.2)
    a, b = (-41, 66.6), (-14, 76.2)
    bay = k.edge(b, a)        # faces home plate
    back = [(x-bay.out.x*3, z+bay.out.y*3) for x, z in (a, b)]
    k.mass(k.s, DARK, [a, b, back[1], back[0]], F+10.5, F+24)
    for t in (.12, .5, .88):
        x, z = back[0][0]+(back[1][0]-back[0][0])*t, back[0][1]+(back[1][1]-back[0][1])*t
        x, z = x+bay.out.x*1.5, z-bay.out.y*1.5
        k.box(k.s, 'a9acac', x-.6, x+.6, z-.6, z+.6, 0, F+10.6)
    w = bay.width
    bay.panel(k.g, '1d2529', .5, w-1, F+11.2, F+23.4, .08)
    bay.panel(k.l, '8fa7a4', 8, w-9, F+13.2, F+23, .12)
    for i in range(9):
        bay.panel(k.l, 'c9b98e', 1.2, 5.6, F+13.4+i*1.05, F+13.9+i*1.05, .12)
    for i in range(12):
        bay.panel(k.l, 'c9b98e', 1.4+i*2.2, 1.2, F+11.6, F+12.5, .12)


def entrance(k):
    """Gate steps behind home plate, from the street up to the concourse."""
    z0 = -114.2
    for i in range(16):
        top = F-(i+1)*F/17
        k.box(k.s, 'c2c0b8' if i % 2 else 'b0aea6', -12, 13, z0-3.6-i*.42, z0-3.2-i*.42+.02, -7, top)
    k.box(k.s, 'b9b7ae', -12, 13, z0-3.2, z0+1, -7, F)
    k.box(k.s, PALE, -13, 14, z0-6.2, z0+1, F+5.2, F+6.1)
    for x in (-12, -4, 5, 13):
        k.box(k.s, 'e2e1dc', x-.45, x+.45, z0-5, z0-4.1, -5, F+5.2)
    for i in range(6):
        k.box(k.l, 'f0e2c0', -10+i*4.1, -8+i*4.1, z0-3.4, z0-3.1, F+5.05, F+5.2)
    front = k.edge((14, z0-6.2), (-13, z0-6.2))
    front.panel(k.l, 'efe6cf', 7, 13, F+5.35, F+5.95, .05)
    door = k.edge((13, z0-.6), (-12, z0-.6))
    k.glazing(door, 0, 25, F+.1, F+4.2, 12, 1, .7, depth=1.7)


if __name__ == '__main__':
    k = Kit('Suwon Ballpark', 1989)
    for a in range(-POLE, POLE, STEP):
        infield(k, a, a+STEP)
    for a in range(POLE, 360-POLE, STEP):
        outfield(k, a, a+STEP)
    prof = [(0, F), (0, F+1.2), (.34, F+7.4), (.38, F+8.6), (.94, F+19), (1, F+21), (1, F)]
    end_wall(k, POLE, prof, False)
    end_wall(k, -POLE, prof, True)
    field(k)
    canopy(k)
    dugouts(k)
    west(k)
    towers(k)
    scoreboard(k)
    entrance(k)
    k.save('suwon-baseball-stadium')
