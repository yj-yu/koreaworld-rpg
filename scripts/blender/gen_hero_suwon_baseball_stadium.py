"""Suwon ballpark in Jowon-dong. Metres, +z runs from home plate to centre field.

The rim and the field edge follow the mapped outlines. A tall infield stand
of two decks wraps home plate, low bleachers close the outfield. Tier heights,
canopy, light towers, scoreboard and wall finishes are estimates.
"""
from math import atan2, cos, degrees, hypot, pi, radians, sin

from gen_hero_suwon_station import Kit

OUTER = [(21.2, -106.7), (10.5, -109.5), (-.1, -110.1), (-14.1, -107.7), (-24.3, -101.9), (-32.8, -94.5), (-84.5, -.3), (-85, 8.4), (-82.8, 20.8), (-79.4, 30.5), (-74.5, 41.5), (-63.4, 55.4), (-49.1, 68.1), (-33.7, 75.7), (-14.2, 80.4), (5.6, 80.9), (25.3, 77.2), (43.1, 69.3), (56.1, 59.4), (70.4, 42.7), (80.4, 24), (87.6, -2.2), (53, -72.3), (40.5, -95), (31.3, -102)]
INNER = [(21.8, -61.8), (17.1, -69.2), (11.1, -73.1), (5.4, -74.7), (-5.1, -74.8), (-14.1, -68.6), (-18.7, -62.4), (-65.7, 11.6), (-60.3, 29), (-53.6, 40.7), (-39.9, 54.5), (-23.7, 62.1), (-2.4, 65.6), (15.1, 63.4), (31.1, 58.4), (46.2, 49.2), (56, 37.7), (64.3, 22.1), (68.6, 11.5), (32.9, -44.5)]
HOME = (1.5, -61.5)
F = 6.6                      # Field above the street level at the origin.
STEP = 5
POLE = 95                    # The tall stand reaches this angle from home.
CONC, PALE, DARK = 'aba89f', 'd8d6cf', '3b4246'
SEATS = ['3f4347', '474b4f', '7a2f30', '6f2b2c']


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


def strip(mat, color, a, b, t0, h0, t1, h1, flip=False):
    """One slab between two angles, facing up or toward the field."""
    p = [(*ring(b, t0), h0), (*ring(a, t0), h0), (*ring(a, t1), h1), (*ring(b, t1), h1)]
    q = [(x, -z, h) for x, z, h in p]
    mat.face(color, q[::-1] if flip else q)


def rows(k, a, b, t0, h0, t1, h1, n, seats=True):
    for i in range(n):
        ta, tb = t0+(t1-t0)*i/n, t0+(t1-t0)*(i+1)/n
        h, g = h0+(h1-h0)*i/n, h0+(h1-h0)*(i+1)/n
        strip(k.s, k.rng.choice(SEATS) if seats else CONC, a, b, ta, h, tb, h)
        strip(k.s, 'b7b4ab' if seats else '9c998f', a, b, tb, h, tb, g)


def end_wall(k, a, profile, flip):
    q = [(ring(a, t)[0], -ring(a, t)[1], h) for t, h in profile]
    k.s.face(CONC, q[::-1] if flip else q)


def infield(k, a, b):
    i = int(a//STEP)
    # Lower deck, a glazed box level, then the steep upper deck.
    strip(k.s, '35506a', a, b, 0, F, 0, F+1.3)
    rows(k, a, b, 0, F+1.3, .42, F+8.4, 8)
    strip(k.s, CONC, a, b, .42, F+8.4, .5, F+8.4)
    strip(k.s, PALE, a, b, .5, F+8.4, .5, F+9)
    lit = k.rng.random() < .55
    strip(k.l if lit else k.g, '7b8583' if lit else '4d636d', a, b, .5, F+9, .5, F+11.4)
    strip(k.s, PALE, a, b, .46, F+11.4, .46, F+12.6)
    strip(k.s, CONC, a, b, .46, F+11.4, .5, F+11.4, True)
    rows(k, a, b, .46, F+12.4, .9, F+21, 9)
    strip(k.s, CONC, a, b, .9, F+21, 1, F+21)
    # Street front: shops, a clad band and open concourses behind piers.
    p, q = ring(b, 1), ring(a, 1)
    bay = k.edge(p, q)
    w = bay.width
    bay.panel(k.s, CONC, 0, w, -7, F)
    bay.panel(k.s, 'b3b0a7', 0, w, F, F+21)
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
    strip(k.s, '2f4a3c', a, b, 0, F, 0, F+4)
    if 158 < a % 360 < 200:          # Dark batter's eye behind centre field.
        strip(k.s, '2f3f37', a, b, 0, F+4, .8, F+8)
    elif 125 < a % 360 < 150:       # Grass bank with picnic seats.
        strip(k.s, '66794b', a, b, 0, F+4, .75, F+7.4)
        strip(k.s, CONC, a, b, .75, F+7.4, .8, F+8)
    else:
        rows(k, a, b, 0, F+4, .8, F+8, 5)
    strip(k.s, CONC, a, b, .8, F+8, 1, F+8)
    bay = k.edge(ring(b, 1), ring(a, 1))
    w = bay.width
    bay.panel(k.s, CONC, 0, w, -7, F+8)
    bay.ledge(k.s, PALE, 0, w, F+7.4, F+9, .3)
    bay.panel(k.g, '39444a', .8, w-1.6, F+2, F+5.4, .04)
    bay.ledge(k.s, 'c4c2ba', 0, .5, -7, F+8, .5)
    bay.panel(k.l, 'd9d2bd', w*.35, w*.3, F+5.8, F+6.05, .06)


def canopy(k):
    """White membrane roof on raking steel ribs over the upper deck."""
    lim = 75
    for a in range(-lim, lim, STEP):
        b = a+STEP
        m = a+STEP/2
        for u, v in ((a, m), (m, b)):
            hu, hv = (1.1 if x == m else 0 for x in (u, v))
            P = lambda x, t, h: (ring(x, t)[0], -ring(x, t)[1], h)
            up = [P(v, .58, F+28.6+hv), P(u, .58, F+28.6+hu), P(u, 1.03, F+25.6+hu), P(v, 1.03, F+25.6+hv)]
            k.s.face(['ecece8', 'ecece8', 'd9dad7', 'd9dad7'], up)
            k.s.face('c3c6c5', [(x, y, h-.16) for x, y, h in up[::-1]])
        for t in (.98,):
            x, z = ring(a, t)
            k.box(k.s, 'dfe0dd', x-.25, x+.25, z-.25, z+.25, F+21, F+25.6)
        x0, z0 = ring(a, .985)
        x1, z1 = ring(a, .62)
        d = hypot(x1-x0, z1-z0)
        nx, nz = -(z1-z0)/d*.14, (x1-x0)/d*.14
        for s in (1, -1):
            q = [(x0+s*nx, -(z0+s*nz), F+23), (x1+s*nx, -(z1+s*nz), F+27.7), (x1+s*nx, -(z1+s*nz), F+28.2), (x0+s*nx, -(z0+s*nz), F+25.4)]
            k.s.face('dfe0dd', q if s > 0 else q[::-1])
        x, z = ring(m, .7)
        k.box(k.l, 'f1ead6', x-.6, x+.6, z-.25, z+.25, F+27.2, F+27.4)


def field(k):
    pts = [hit(INNER, a) for a in range(0, 360, STEP)]
    flat = lambda c, p, h: k.s.face(c, [(x, -z, h) for x, z in p][::-1])
    # Wedges of grass in mown bands, all on one level.
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i+1) % n]
        for t0, t1, c in ((0, .33, '587a3e'), (.33, .66, '628546'), (.66, .93, '587a3e'), (.93, 1, '93684a')):
            q = [(a[0]*t0, a[1]*t0), (b[0]*t0, b[1]*t0), (b[0]*t1, b[1]*t1), (a[0]*t1, a[1]*t1)]
            flat(c, q[1:] if t0 == 0 else q, F)
    hx, hz = HOME
    arc = []
    for i in range(13):          # 95 ft arc round the pitcher's plate, kept in fair ground.
        t = radians(90-(-1+2*i/12)*47)
        arc.append((hx+39.5*cos(t), hz+39.5*sin(t)))
    for a, b in zip(arc, arc[1:]):
        flat('93684a', [HOME, b, a], F+.03)
    s = 27.43/2**.5
    base = [(hx, hz), (hx+s, hz+s), (hx, hz+2*s), (hx-s, hz+s)]
    c = (hx, hz+s)
    flat('5d8042', [(c[0]+(x-c[0])*.82, c[1]+(z-c[1])*.82) for x, z in base], F+.06)
    flat('93684a', [(hx+2.7*cos(t*pi/6), hz+18.4+2.7*sin(t*pi/6)) for t in range(12)], F+.09)
    flat('93684a', [(hx+3.9*cos(t*pi/6), hz+3.9*sin(t*pi/6)) for t in range(12)], F+.09)
    for x, z in base:
        flat('efeee8', [(x-.25, z-.25), (x+.25, z-.25), (x+.25, z+.25), (x-.25, z+.25)], F+.12)
    for sd in (1, -1):
        e = (hx+sd*69.3*.96, hz+69.3*.96)
        q = [(hx+sd*1.4, hz+1.55), (hx+sd*1.55, hz+1.4), (e[0]+.08*sd, e[1]-.08), (e[0]-.08*sd, e[1]+.08)]
        flat('efeee8', q if sd < 0 else q[::-1], F+.13)
        k.box(k.s, 'd9b23c', e[0]-.12, e[0]+.12, e[1]-.12, e[1]+.12, F, F+15)


def towers(k):
    """Six lattice masts with lamp panels aimed at the infield."""
    for a in (-128, -78, -38, 38, 78, 128):
        x, z = ring(a, 1.0 if tall(a) else .9)
        dx, dz = -x, -20-z
        d = hypot(dx, dz)
        dx, dz = dx/d, dz/d
        x, z = x-dx*1.6, z-dz*1.6
        top = 39
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            k.box(k.s, 'cfd2d2', x+sx-.16, x+sx+.16, z+sz-.16, z+sz+.16, -6, F+top)
        for j in range(9):
            h = 2+j*4.7
            k.box(k.s, 'cfd2d2', x-1, x+1, z-1, z+1, h, h+.16)
        px, pz = -dz, dx
        c = (x+dx*1.3, z+dz*1.3)
        a0, a1 = (c[0]-px*5, c[1]-pz*5), (c[0]+px*5, c[1]+pz*5)
        k.mass(k.s, '6d7478', [a0, a1, (a1[0]-dx*.5, a1[1]-dz*.5), (a0[0]-dx*.5, a0[1]-dz*.5)], F+top-6.6, F+top)
        bay = k.edge(a1, a0)
        if (bay.out.x*dx-bay.out.y*dz) < 0:
            bay = k.edge(a0, a1)
        for r in range(5):
            for q in range(8):
                bay.panel(k.l, 'f4f1e4', .2+q*1.22, 1, F+top-6.3+r*1.25, F+top-5.3+r*1.25, .12)


def scoreboard(k):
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
    z0 = -109.6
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
    prof = [(0, F), (0, F+1.3), (.42, F+8.4), (.5, F+8.4), (.5, F+12.6), (.9, F+21), (1, F+21), (1, F)]
    end_wall(k, POLE, prof, False)
    end_wall(k, -POLE, prof, True)
    field(k)
    canopy(k)
    towers(k)
    scoreboard(k)
    entrance(k)
    k.save('suwon-baseball-stadium')
