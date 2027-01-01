"""Yongin City Hall: a long five storey base, a drum, a tower and a glass slope.

Metres, turned by meta.ry. Local x runs along the front, z toward the sports
field. The plan of every roof, the round roof beside the tower, the helipad,
the row of plant shafts, the glazed slope, the roof garden, the slanted end
walls and the long beam in front follow an aerial view. Heights come from the
storey count and the shadows in it. The facades between them are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

STONE = ['d8d1c2', 'd3ccbd', 'dcd6c8', 'cec7b8']
BODY, TRIM, JOINT, PALE, METAL, GREEN, DECK, PAVE = 'd5cebf', 'e3ded2', 'a9a294', 'dfe0dc', 'a9b0b1', '6d9a80', 'a98458', 'b9b3a7'
GLASS, LIT = ['4a626c', '54707a', '43585f', '5f7a82'], ['8f8f80', '9b9a88', '868877']
BASE, FLOOR, ROOF, FL = -14, -5.4, 20, 4
TOWER, CROWN = 68, 71.6


def pane(k, b, u, w, lo, hi, d, lit=.22):
    on = k.rng.random() < lit
    b.panel(k.l if on else k.g, k.rng.choice(LIT if on else GLASS), u, w, lo, hi, d)


def stone(k, b, u0, u1, lo, hi, w=4, h=4):
    """Stone slabs with open joints."""
    n, m = max(1, round((u1-u0)/w)), max(1, round((hi-lo)/h))
    du, dh = (u1-u0)/n, (hi-lo)/m
    for r in range(m):
        for i in range(n):
            b.panel(k.s, k.rng.choice(STONE), u0+i*du+.03, du-.06, lo+r*dh+.03, lo+(r+1)*dh-.03, .03)


def ribbon(k, b, u0, u1, lo, module=2.4, lit=.22, sill=1.05, head=3.2, fin=True):
    """One storey: spandrel, panes and slim fins between them."""
    n = max(1, round((u1-u0)/module))
    du = (u1-u0)/n
    for i in range(n):
        pane(k, b, u0+i*du, du, lo+sill, lo+head, .04, lit)
        if fin:
            b.panel(k.s, 'bcc2c2', max(u0, u0+i*du-.05), .1, lo+sill, lo+head, .12)
    b.ledge(k.s, TRIM, u0, u1-u0, lo+sill-.14, lo+sill, .18)


def coping(k, b, h, up=.7, out=.2):
    b.ledge(k.s, TRIM, 0, b.width, h, h+up, out)
    b.panel(k.s, TRIM, 0, b.width, h-.35, h, out)
    k.s.face(TRIM, [b.at(0, h-.35), b.at(b.width, h-.35), b.at(b.width, h-.35, out), b.at(0, h-.35, out)])


def ring(x, z, r, n, a0=0, a1=2*pi):
    return [(x+r*cos(a0+(a1-a0)*i/n), z+r*sin(a0+(a1-a0)*i/n)) for i in range(n+(a1-a0 < 6))]


def wedge(k, color, lower, upper, lo, hi):
    """Block with a different plan at the top, for the slanted end walls."""
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(lower, lower[1:]+lower[:1])) < 0:
        lower, upper = lower[::-1], upper[::-1]
    n = len(lower)
    for i in range(n):
        j = (i+1) % n
        k.s.face(color, [(lower[j][0], -lower[j][1], lo), (lower[i][0], -lower[i][1], lo),
                         (upper[i][0], -upper[i][1], hi), (upper[j][0], -upper[j][1], hi)])
    k.s.face(TRIM, [(x, -z, hi) for x, z in upper][::-1])


def base(k):
    # Bodies behind the open front gallery.
    k.box(k.s, PALE, -91, -55, -19.3, 14.4, BASE, ROOF)
    k.box(k.s, 'c3c1b8', -55, 42.5, -14, 14.4, BASE, ROOF)
    k.box(k.s, 'c3c1b8', 3, 42.5, -20.6, -14, BASE, ROOF)
    k.box(k.s, 'c9cdc9', 42.5, 86.4, -22.4, 3.6, BASE, 24)
    for a, b in ((42.5, 53), (53, 71), (71, 83.6)):
        k.box(k.s, PALE, a, b, 3.6, 14.4, BASE, 18)
    front = k.edge((-91, 14.4), (83.6, 14.4))
    for f in range(-2, 5):
        lo = f*FL
        u0 = 0 if f >= 0 else 90 if f == -1 else 120
        for a, b in ((u0, 143), (162.5, front.width)):
            if b > a and (f < 4 or a < 100):
                ribbon(k, front, a, min(b, 133 if f == 4 else b), lo, 3.05 if f >= 0 else 5, .25, .9, 3.35)
    for i in range(29):
        u = i*6.1
        if not 143 < u < 160:
            front.ledge(k.s, TRIM, u, .7, BASE if u > 80 else -3, 18 if u > 133 else ROOF, .5)
    # North side.
    for a, b, z, u1 in ((-59, -91, -19.3, ROOF), (3, -55, -14, ROOF), (42.5, 3, -20.6, ROOF), (86.4, 42.5, -22.4, 24)):
        w = k.edge((a, z), (b, z))
        for f in range(0 if a > 0 else 1, 5):
            ribbon(k, w, 1.2, w.width-1.2, f*FL, 3.6, .2)
        coping(k, w, u1)
    for a, b, h in (((42.5, 3.6), (42.5, -22.4), 24), ((86.4, 3.6), (42.5, 3.6), 24)):
        coping(k, k.edge(a, b), h, .4)
    # Slanted walls close both ends, leaning the same way.
    wedge(k, BODY, [(-91, -19.8), (-92.2, -19.8), (-92.2, 17), (-91, 17)], [(-90.6, -19.8), (-94.2, -19.8), (-94.2, 17), (-90.6, 17)], 0, ROOF+1.4)
    k.box(k.s, BODY, -92.2, -91, -19.8, 17, BASE, 0)
    wedge(k, 'dacfbb', [(86, -23.8), (92, -23.8), (92, 4.4), (86, 4.4)], [(85.8, -22.6), (86.8, -22.6), (86.8, 3.8), (85.8, 3.8)], BASE, 24.6)
    lean = lambda z, h: (92.02-(h+14)*5.2/38.6, -z, h)
    for h in range(-10, 24, 4):
        k.s.face(JOINT, [lean(4.2, h), lean(-23.4, h), lean(-23.4, h+.07), lean(4.2, h+.07)])
        if -6 < h < 20:
            for i in range(7):
                z = 1.5-i*3.6
                (k.l if k.rng.random() < .2 else k.g).face(k.rng.choice(GLASS), [lean(z, h+1.2), lean(z-1.5, h+1.2), lean(z-1.5, h+3), lean(z, h+3)])
    for f in (2, 3, 4):
        x = -92.24-(f*FL+1.3)/10.7
        for i in range(8):
            z = -17+i*4.3
            (k.l if k.rng.random() < .2 else k.g).face(k.rng.choice(GLASS), [(x-.05, -z, f*FL+1.2), (x-.05, -z-1.6, f*FL+1.2), (x-.25, -z-1.6, f*FL+3.1), (x-.25, -z, f*FL+3.1)])
    k.box(k.s, 'c9c3b4', 83.6, 86.6, 3.6, 19.6, BASE, 21.6)
    # Upper wall strips that stay in sight beside the lower roofs.
    k.box(k.s, 'c9cdc9', 42.3, 42.5, -22.4, 3.6, 19.9, 24)
    k.box(k.s, BODY, 83.4, 83.6, 3.7, 17.2, 18, 21.6)
    k.box(k.s, BODY, 85.5, 85.9, 3.5, 3.95, 21.5, 24.4)
    k.box(k.s, BODY, -91.2, -90.5, -19.85, -19.2, 17.9, 21.45)
    k.box(k.s, BODY, 83.4, 83.6, 14.4, 17.2, FLOOR, 18)
    k.box(k.s, PALE, 83.3, 86.4, 3.6, 3.7, 17.9, 24)
    # Floor and long beam of the front gallery.
    k.box(k.s, PAVE, -91, 0, 14.4, 19.5, BASE, .1)
    k.box(k.s, PAVE, 0, 40, 14.4, 19.5, BASE, -2.4)
    k.box(k.s, PAVE, 40, 86.6, 14.4, 19.5, BASE, FLOOR)
    for a, b in ((-93.5, 52.4), (71.6, 83.6)):
        k.box(k.s, 'c8ccca', a, b, 17.2, 19.4, 19, 21.6)
        b_ = k.edge((a, 19.4), (b, 19.4))
        b_.panel(k.s, METAL, 0, b-a, 19.7, 19.85, .03)
        for i in range(int((b-a)/12.2)+1):
            x = a+1+i*12.2
            if x > b-1:
                break
            lo = .1 if x < 0 else -2.4 if x < 40 else FLOOR
            k.mass(k.s, TRIM, ring(x, 18.3, .48, 10), lo, 19)
            k.box(k.s, 'c8ccca', x-.25, x+.25, 14.4, 17.2, 19.4, 20.4)


def portal(k):
    """Entrance under a high rounded slab at the car park end."""
    z0, z1 = 15.4, 19.7
    plan = [(52.4, z0), (71.4, z0)]+ring(69.6, 17.9, 1.8, 6, 0, pi/2)+[(52.4, z1)]
    for b in k.mass(k.s, TRIM, plan, 21.2, 25.6):
        if b.width > 4:
            for i in range(1, 8):
                b.panel(k.s, JOINT, i*b.width/8, .05, 21.2, 25.6, .02)
    for x0, x1 in ((52.4, 54.2), (69.6, 71.4)):
        k.box(k.s, BODY, x0, x1, 14.4, z1, BASE, 21.2)
        for h in range(-2, 21, 3):
            k.box(k.s, JOINT, x0-.02, x1+.02, z1, z1+.02, h, h+.06)
    k.box(k.s, 'c9cdc9', 54.2, 69.6, 14.4, 15.6, -1.4, -.9)
    k.box(k.s, PALE, 54.2, 69.6, 14, 14.4, 17.9, 21.2)
    w = k.edge((54.2, 14.4), (69.6, 14.4))
    k.glazing(w, 0, 15.4, -.8, 21, 8, 7, .42, 'c8cecd', .06, .14)
    k.glazing(w, 0, 15.4, FLOOR+2.7, -1.4, 8, 1, .6, 'c8cecd', .06)
    for u in (0, 13.65):
        w.panel(k.s, PALE, u, 1.75, FLOOR, FLOOR+2.7, .05)
    for i in range(6):
        u = 1.7+i*2
        w.panel(k.l if i % 2 else k.g, 'a59c84', u+.08, 1.84, FLOOR+.08, FLOOR+2.6, .08)
        w.ledge(k.s, 'c8cecd', u, .1, FLOOR, FLOOR+2.7, .16)
        w.panel(k.s, 'e0dfd8', u+1.6, .06, FLOOR+.8, FLOOR+1.8, .16)
    for i in range(5):
        k.box(k.l, 'efe3c8', 55.8+i*3, 56.6+i*3, 16.6, 17.4, 21.1, 21.18)
    k.box(k.s, 'c9c3b4', 53.5, 70.5, 19.6, 23, BASE, FLOOR)
    for i in range(12):
        k.box(k.s, 'c9c3b4' if i % 2 else 'bdb7a9', 53.5, 70.5, 23+i*.36, 23.36+i*.36, BASE if i == 11 else FLOOR-.5-.17*(i+1), FLOOR-.17*(i+1))
    for x in (53.6, 59.2, 64.8, 70.4):
        k.box(k.s, METAL, x-.03, x+.03, 23, 27.4, FLOOR-1.1, FLOOR-1.04)
        for i in range(4):
            k.box(k.s, METAL, x-.03, x+.03, 23+i*1.4, 23.06+i*1.4, FLOOR-.2-i*.62, FLOOR-1.04)


def drum(k):
    """Round hall on the west block."""
    n, cx, cz, r = 48, -70, .6, 14.7
    pts = ring(cx, cz, r-.5, n)
    k.mass(k.s, BODY, pts, ROOF, 29)
    k.mass(k.s, PALE, ring(cx, cz, r, n), 29, 30.2)
    k.mass(k.s, 'cfd2cd', ring(cx, cz, r-.5, n), 30.2, 30.28, False)
    for i in range(n):
        a, b = pts[(i+1) % n], pts[i]
        e = k.edge(a, b)
        if i % 2 == 0:
            pane(k, e, .35, e.width-.5, 21.4, 28, .05, .3)
        e.ledge(k.s, TRIM, 0, .22, ROOF, 29, .28)
    k.box(k.s, TRIM, -59.4, -55.4, -19.3, -13.6, ROOF, 23)
    k.box(k.s, TRIM, -91, -87, -19.3, -18, ROOF, 21.4)


def storeys(k, b, u0, u1, f0, f1, du=1.8, lit=.2, lo0=ROOF):
    """Curtain wall with a light spandrel on each floor."""
    n = max(1, round((u1-u0)/du))
    w = (u1-u0)/n
    for f in range(f0, f1):
        lo = lo0+f*FL
        for i in range(n):
            pane(k, b, u0+i*w, w, lo+.75, lo+FL, .05, lit)
        b.ledge(k.s, 'bfc6c5', u0, u1-u0, lo+.55, lo+.75, .22)
        b.panel(k.s, '8c989b', u0, u1-u0, lo, lo+.55, .05)
    for i in range(n+1):
        b.panel(k.s, 'aab3b4', min(max(u0+i*w-.05, u0), u1-.1), .1, lo0+f0*FL, lo0+f1*FL, .13)


def tower(k):
    x0, x1, z0, z1 = -55, -12, -12.4, 12.8
    k.box(k.s, BODY, x0, x1, z0, z1, ROOF-1, TOWER)
    south, east, north, west = (k.edge(a, b) for a, b in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))))
    # Stone frame, glass bays between the piers.
    storeys(k, south, 3, 24.6, 0, 12)
    storeys(k, south, 29.4, 42, 0, 12)
    storeys(k, north, 2.6, 40.4, 0, 12, 3.15, .16)
    storeys(k, east, 1, 25.2, 9, 12, 2.4)
    for f in range(3, 12):
        for u in (4, 8, 12, 16, 20):
            pane(k, west, u, 1.7, ROOF+f*FL+1, ROOF+f*FL+3.1, .05)
    for b, spans in ((south, ((0, 3), (24.6, 29.4), (42, 43))), (west, ((0, 3), (22.4, 25.2)))):
        for u0, u1 in spans:
            b.ledge(k.s, BODY, u0, u1-u0, ROOF, TOWER, .7)
            for f in range(12):
                b.panel(k.s, JOINT, u0, u1-u0, ROOF+f*FL, ROOF+f*FL+.07, .72)
    for b in (south, east, north, west):
        coping(k, b, TOWER, 1.1, .7)
    # Higher part with the plant shafts and the helipad.
    k.box(k.s, BODY, x0, -26, z0, 10, TOWER, CROWN)
    for b in (k.edge((x0, 10), (-26, 10)), k.edge((-26, 10), (-26, z0)), k.edge((-26, z0), (x0, z0))):
        coping(k, b, CROWN, .8, .15)
        n = int(b.width/2.4)
        for i in range(n):
            for j in range(4):
                b.panel(k.s, '8a9494', .5+i*b.width/n, b.width/n-.5, TOWER+1.3+j*.5, TOWER+1.6+j*.5, .04)
    k.box(k.s, TRIM, -30, -26, z0, 10, CROWN, CROWN+1.4)
    k.box(k.s, GREEN, x0+.2, -30, z0+.3, -.6, CROWN, CROWN+.06)
    k.box(k.s, 'cfcabd', -48.6, -39.4, -11.6, -1.4, CROWN, CROWN+.9)
    k.mass(k.s, GREEN, ring(-44, -6.4, 4.1, 28), CROWN+.9, CROWN+.96)
    for r0, r1 in ((3.75, 4.1),):
        a, b = ring(-44, -6.4, r0, 28), ring(-44, -6.4, r1, 28)
        for i in range(28):
            j = (i+1) % 28
            k.s.face('eceae2', [(x, -z, CROWN+1) for x, z in (a[i], a[j], b[j], b[i])])
    for u0, u1, v0, v1 in ((-45.5, -44.8, -8.6, -4.2), (-43.2, -42.5, -8.6, -4.2), (-44.8, -43.2, -6.75, -6.05)):
        k.s.face('eceae2', [(x, -z, CROWN+1) for x, z in ((u0, v1), (u1, v1), (u1, v0), (u0, v0))])
    for i in range(7):
        x = -55+i*3.95
        k.box(k.s, '2c3335', x+.4, x+2.9, .9, 5.6, CROWN, CROWN+.05)
        for a, b, c, d in ((x, x+.4, .6, 6), (x+2.9, x+3.3, .6, 6), (x+.4, x+2.9, .6, .9), (x+.4, x+2.9, 5.6, 6)):
            k.box(k.s, TRIM, a, b, c, d, CROWN, CROWN+1.1)
        for j in range(3):
            k.box(k.s, '59646a', x+.4, x+2.9, 1.8+j*1.3, 1.95+j*1.3, CROWN+.5, CROWN+.6)
    # Rounded lookout and white roof terrace on the lower part.
    arc = ring(-26, 4.6, 5.2, 14, -pi/2, pi/2)
    k.mass(k.s, 'b9c4c0', arc, TOWER, CROWN-.4)
    k.mass(k.s, GREEN, ring(-26, 4.6, 4.7, 14, -pi/2, pi/2), CROWN-.4, CROWN-.3, False)
    for a, b in zip(arc, arc[1:]):
        k.edge(b, a).panel(k.g, k.rng.choice(GLASS), .1, .95, TOWER+.9, CROWN-1, .04)
    k.box(k.s, 'eceae4', -20.5, -13, -8.4, 3, TOWER, TOWER+1.2)
    k.box(k.s, METAL, -18, -15, 5, 8.4, TOWER, TOWER+2)
    k.box(k.s, GREY2, -28.05, -27.95, -8, -7.9, CROWN+1.4, CROWN+6)


GREY2 = 'b4b9b8'


def slope(k):
    """Glass hall that leans on the tower and comes down on the roof garden."""
    top, bot, hi = [(-12, 12.4), (-12, -10.4)], [(4.6, 12.4), (4.6, -17.6)], 62
    p = lambda s, t: tuple((1-s)*((1-t)*a+t*b)+s*((1-t)*c+t*d) for a, b, c, d in
                           ((top[0][0], top[1][0], bot[0][0], bot[1][0]), (-top[0][1], -top[1][1], -bot[0][1], -bot[1][1]), (hi, hi, ROOF, ROOF)))
    n, m = 12, 9
    q = lambda s, t, d=0: tuple(a+b for a, b in zip(p(s, t), (.93*d, 0, .37*d)))
    for i in range(n):
        for j in range(m):
            on = k.rng.random() < .12
            (k.l if on else k.g).face(k.rng.choice(LIT if on else ['647c7f', '6d8688', '5a7276', '758d8d']), [q(i/n, (j+1)/m), q(i/n, j/m), q((i+1)/n, j/m), q((i+1)/n, (j+1)/m)])
        k.s.face('b7c2bf', [q(i/n, 1, .1), q(i/n, 0, .1), q(i/n+.008, 0, .1), q(i/n+.008, 1, .1)])
    for j in range(4*m+1):
        t, e = min(j/m/4, .996), .004 if j % 4 else .009
        k.s.face('aab7b3' if j % 4 else 'd3d9d5', [q(0, t+e, .12), q(0, t, .12), q(1, t, .12), q(1, t+e, .12)])
    # Side walls, one band per storey.
    for t, w0, w1, flip in ((0, 12.4, 12.4, 0), (1, -10.4, -17.6, 1)):
        rows = 10
        for r in range(rows):
            lo, up = ROOF+r*4.2, ROOF+(r+1)*4.2
            f = lambda h: (4.6-(h-ROOF)*16.6/42, -(w1+(w0-w1)*(h-ROOF)/42))
            back = -w0
            a, b = f(lo), f(up)
            zl = lambda x, h: back+(f(h)[1]-back)*(x+12)/max(.01, f(h)[0]+12)
            cols = max(1, round((a[0]+12)/2.8))
            for c in range(cols):
                xs = [-12+(a[0]+12)*c/cols, -12+(a[0]+12)*(c+1)/cols, -12+(b[0]+12)*(c+1)/cols, -12+(b[0]+12)*c/cols]
                pts = [(xs[0], zl(xs[0], lo), lo), (xs[1], zl(xs[1], lo), lo), (xs[2], zl(xs[2], up) if r < rows-1 else back, up), (xs[3], zl(xs[3], up) if r < rows-1 else back, up)]
                on = k.rng.random() < .2
                (k.l if on else k.g).face(k.rng.choice(LIT if on else GLASS), pts[::-1] if flip else pts)
            o = .08 if flip else -.08
            bar = [(-12, back+o, lo), (a[0], a[1]+o, lo), (a[0]-.1, a[1]+o, lo+.25), (-12, back+o, lo+.25)]
            k.s.face('b7c2bf', bar[::-1] if flip else bar)
    k.box(k.s, TRIM, 4.4, 5.2, -17.8, 12.6, ROOF, ROOF+.7)


def garden(k):
    """Roof garden, meeting block and the terrace of the east hall."""
    k.box(k.s, DECK, 11.5, 20.4, -7.6, 8, ROOF, ROOF+.3)
    for i in range(14):
        k.box(k.s, '94714a', 11.5, 20.4, -7+i*1.08, -6.95+i*1.08, ROOF+.3, ROOF+.31)
    k.box(k.s, TRIM, 10.4, 11.5, -7.8, 8.2, ROOF, ROOF+.8)
    k.box(k.s, '5f7348', 5.6, 10, -20, -9.5, ROOF, ROOF+.6)
    for i in range(6):
        k.box(k.s, 'eceae4', 12.4+i*1.1, 12.6+i*1.1, -16.4, -11.6, ROOF+2.6, ROOF+2.75)
    for x in (12.5, 18):
        for z in (-16.3, -11.8):
            k.box(k.s, 'eceae4', x-.08, x+.08, z-.08, z+.08, ROOF, ROOF+2.6)
    x0, x1, z0, z1 = 22.6, 39.8, -15.6, 9.8
    k.box(k.s, BODY, x0, x1, z0, z1, ROOF, 24.4)
    k.box(k.s, '9ba5a3', x0, x1, z0, z1, 24.4, 24.5)
    for a, b in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))):
        e = k.edge(a, b)
        ribbon(k, e, 0, e.width, ROOF-.2, 2.6, .25, .6, 4.26)
        e.panel(k.s, BODY, 0, e.width, ROOF, ROOF+.3, .05)
        coping(k, e, 24.4, .6)
    k.box(k.s, '87908f', 31.1, 31.25, z0+.7, z1-.7, 24.5, 24.6)
    for i in range(9):
        x = 9+i*3.8
        k.box(k.s, 'c9c3b4', x, x+2.4, 11.4, 13.4, ROOF, ROOF+.7)
        k.box(k.s, ['5f7348', '6b7d50', '56693f'][i % 3], x+.2, x+2.2, 11.6, 13.2, ROOF+.7, ROOF+1.5+.3*(i % 3))
    k.rail(k.edge((5, 14.3), (42.4, 14.3)), 0, 37.4, ROOF, 3)
    k.rail(k.edge((42.6, 14.3), (83.5, 14.3)), 0, 40.9, 18, 3.4)
    for x, z, w, d, h in ((68, 5, 5, 2.4, 1.6), (74.5, 5, 3, 2, 1.1), (45, 5, 2, 2, 1.2)):
        k.box(k.s, GREY2, x, x+w, z, z+d, 18, 18+h)
    hall = k.edge((42.5, 3.6), (86.4, 3.6))
    ribbon(k, hall, 1.5, 41, 18.6, 2.8, .3, .5, 3.9)
    # Standing seams of the metal roof.
    for i in range(1, 15):
        k.box(k.s, 'b9bfbb', 42.5+i*2.9, 42.6+i*2.9, -22, 3.2, 24, 24.1)


if __name__ == '__main__':
    k = Kit('City hall', 2005, (.76, .6, .38))
    for part in (base, portal, drum, tower, slope, garden):
        part(k)
    k.save('yongin-city-hall')
