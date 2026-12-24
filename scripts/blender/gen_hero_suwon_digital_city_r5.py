"""Twin research towers in Maetan-dong, Suwon. Metres, +z faces the campus road.

Two slabs of 27 storeys, each with fritted pale glass on its outer side and
clear green glass toward the court between them. A low spine along the main
road joins them and ends in a glass cube. Plans follow the mapped outlines,
roofs a satellite picture, the south west side tourism photographs. The other
sides, storey heights and the court are estimates.
"""
from math import cos, pi, sin

from gen_hero_suwon_station import Kit

O = 24                      # The origin lies this far south of the spine middle.
X0, X1, W0, W1 = -47, 24, 24, 49
TOP, LOW, BASE = 135, 28, -5
PALE = ['b0c1c8', 'b5c5cb', 'abbdc5', 'b2c3c9', 'b8c7cc']
CLEAR = ['517c81', '568286', '4b767b', '5a8689', '537f85']
LINE, LOUVRE, METAL, ROOF = 'd9dfe0', '6a5f58', 'dcdedb', '3b4447'


def curtain(k, bay, u0, u1, floors, tones, seg=6.1, lit=.2, fine=2.05, line=LINE):
    """Glass skin: storeys with shaded panes, thin floor lines and mullions."""
    n = max(1, round((u1-u0)/seg))
    w = (u1-u0)/n
    for lo, hi in floors:
        for i in range(n):
            on = k.rng.random() < lit
            c = k.rng.choice(tones)
            bay.panel(k.l if on else k.g, c, u0+i*w, w, lo, hi, .02)
        bay.panel(k.s, line, u0, u1-u0, lo-.09, lo+.09, .1)
    m = max(1, round((u1-u0)/fine))
    for i in range(m+1):
        bay.panel(k.s, line if i % 3 == 0 else '9eb0b5', min(max(u0+i*(u1-u0)/m-.05, u0), u1-.1), .1, floors[0][0], floors[-1][1], .08)


def louvres(k, bay, u0, u1, lo, hi):
    bay.panel(k.s, LOUVRE, u0, u1-u0, lo, hi, .06)
    n = max(1, round((u1-u0)/6.1))
    for i in range(1, n):
        bay.panel(k.s, '8f857d', u0+i*(u1-u0)/n-.07, .14, lo, hi, .12)
    for q in (1/3, 2/3):
        h = lo+(hi-lo)*q
        bay.panel(k.s, '8f857d', u0, u1-u0, h-.06, h+.06, .11)


LOWER = [(8+i*28/6, 8+(i+1)*28/6) for i in range(6)]
UPPER = [(41+i*4.4, 41+(i+1)*4.4) for i in range(20)]


def skin(k, bay, tones, lit, free=(0, None), low=0):
    """One wall of a tower. The part next to the low spine starts above it."""
    u0, u1 = free[0], free[1] or bay.width
    if low:
        curtain(k, bay, u0, u1, [f for f in LOWER if f[0] > low-2], tones, lit=lit)
    else:
        bay.panel(k.s, 'b9bbb7', u0, u1-u0, BASE, .3, .1)
        k.glazing(bay, u0, u1, .3, 7.6, max(2, round((u1-u0)/3)), 2, .5, depth=.02, w=.12)
        bay.ledge(k.s, METAL, u0, u1-u0, 7.5, 8, .4)
        curtain(k, bay, u0, u1, LOWER, tones, lit=lit)
    louvres(k, bay, u0, u1, 36, 41)
    curtain(k, bay, u0, u1, UPPER, tones, lit=lit)
    louvres(k, bay, u0, u1, 129, TOP-1.2)
    bay.panel(k.s, METAL, u0, u1-u0, TOP-1.2, TOP, .12)


def tower(k, z0, z1, outer):
    """outer is the side of the pale glass, -1 north or 1 south."""
    z0, z1 = z0-O, z1-O
    cut = z0+(z1-z0)*.67 if outer < 0 else z1-(z1-z0)*.67
    pale, clear = ((z0, cut), (cut, z1)) if outer < 0 else ((cut, z1), (z0, cut))
    d = 1
    k.box(k.s, ROOF, X0, X1, *pale, BASE, TOP-3.4, False)
    k.box(k.s, ROOF, X0+d, X1-d, *clear, BASE, TOP-3.4, False)
    # Long walls.
    n, s = k.edge((X1, z0), (X0, z0)), k.edge((X0, z1), (X1, z1))
    a, b = (n, s) if outer < 0 else (s, n)
    skin(k, a, PALE, .16)
    b = k.edge((X1-d, z0), (X0+d, z0)) if outer > 0 else k.edge((X0+d, z1), (X1-d, z1))
    skin(k, b, CLEAR, .24)
    # End walls: pale part, a white fin and the clear part a step behind.
    for x, sign in ((X0, -1), (X1, 1)):
        p = k.edge((x, pale[1]), (x, pale[0])) if sign > 0 else k.edge((x, pale[0]), (x, pale[1]))
        xc = x-sign*d
        c = k.edge((xc, clear[1]), (xc, clear[0])) if sign > 0 else k.edge((xc, clear[0]), (xc, clear[1]))
        low = LOW if sign > 0 else 0
        skin(k, p, PALE, .12, low=low)
        skin(k, c, CLEAR, .24, low=low)
        k.box(k.s, 'eceeeb', min(x-sign*d, x+sign*.5), max(x-sign*d, x+sign*.5), cut-.55, cut+.55, BASE if sign < 0 else LOW, TOP+.6)
    # Inner sides of the glass parapet and its top rail.
    for u, v, e, f in ((X0, X1, z0, z0+.5), (X0, X1, z1-.5, z1), (X0, X0+.5, z0, z1), (X1-.5, X1, z0, z1)):
        k.box(k.s, 'c3c8c7', u, v, e, f, TOP-3.4, TOP)
    tower_roof(k, z0, z1)


def tower_roof(k, z0, z1):
    h, m = TOP-3.4, (z0+z1)/2
    x0, x1, a, b = X0+15, X0+60, m-9.5, m+9.5
    k.box(k.s, 'd9dad6', x0, x0+10, a, b, h, h+5)
    k.box(k.s, 'd9dad6', x1-13, x1, a, b, h, h+5)
    k.box(k.s, 'cfd1cc', x0+10, x1-13, a, b-6, h, h+4.8)
    k.box(k.s, '434c4f', x0+10, x1-13, b-6, b-.6, h, h+2.4)
    k.box(k.s, 'd9dad6', x0+10, x1-13, b-.6, b, h, h+5)
    # Landing circle on the core.
    cx, cz, top, n = x0+22, m-2.4, h+4.84, 24
    ring = lambda r, up: [(cx+r*cos(2*pi*i/n), -cz+r*sin(2*pi*i/n), top+up) for i in range(n)]
    k.s.face('eceee9', ring(4.4, .04))
    k.s.face('4f8157', ring(3.7, .08))
    for x, w, c, d in ((-1.4, .5, -1.6, 1.6), (.9, .5, -1.6, 1.6), (-1.4, 2.8, -.25, .25)):
        k.s.face('eceee9', [(cx+x, -cz+c, top+.12), (cx+x+w, -cz+c, top+.12), (cx+x+w, -cz+d, top+.12), (cx+x, -cz+d, top+.12)])
    # Rows of coolers between the core and the parapet.
    for i in range(7):
        x = x0+i*6.3
        k.box(k.s, 'bfc6c7', x, x+5.4, b+2.2, b+5.4, h, h+2.6)
        k.s.face('566166', [(x+2.7+1.4*cos(j*pi/4), -b-3.8+1.4*sin(j*pi/4), h+2.64) for j in range(8)])
    for i in range(3):
        z = m-10+i*7
        k.box(k.s, 'bfc6c7', x0-9, x0-5, z, z+6, h, h+2.6)
        k.box(k.s, 'c9cecd', x1+4, x1+7, z, z+6, h, h+2.2)
    for x in (X0+.8, X1-3.6):
        k.box(k.s, 'd3d6d3', x, x+2.8, m+1, m+4, h, TOP+.7)


def spine(k):
    z0, z1 = -74.5-O, 64-O
    k.box(k.s, '9a9b96', W0, W1, z0, z1, BASE, LOW-1.2, False)
    e = k.edge((W1, z1), (W1, z0))       # main road side
    w = e.width
    e.panel(k.s, 'b9bbb7', 0, w, BASE, .4, .1)
    k.glazing(e, 1, w-1, .4, 5.2, 36, 1, .4, w=.14)
    e.ledge(k.s, METAL, 0, w, 5.2, 6.2, .6)
    # White metal wall with ribbon windows.
    for j in range(4):
        lo = 6.2+j*5.2
        for i in range(12):
            e.panel(k.s, k.rng.choice(['e2e4e1', 'dcdedb', 'e6e7e4']), i*w/12, w/12-.08, lo+2.4, lo+5.12, .14)
        k.glazing(e, 0, w, lo, lo+2.4, 34, 1, .28, mull='a7b0b2', w=.1)
    e.ledge(k.s, METAL, 0, w, LOW-1.2, LOW, .3)
    n = k.edge((W1, z0), (W0, z0))
    k.glazing(n, 0, 25, .4, LOW-1.2, 9, 6, .25)
    n.ledge(k.s, METAL, 0, 25, LOW-1.2, LOW, .3)
    # Glass front to the court between the towers.
    c = k.edge((W0, -30-O), (W0, 14.6-O))
    k.glazing(c, 0, c.width, .4, LOW-1.2, 14, 6, .3)
    c.ledge(k.s, METAL, 0, c.width, LOW-1.2, LOW, .3)
    g = k.edge((W0, z1), (W1, z1))
    g.panel(k.s, 'd3d6d3', 0, 25, BASE, LOW, .05)
    for a, b, p, q in ((W0, W0+.5, z0, z1), (W1-.5, W1, z0, z1), (W0, W1, z0, z0+.5), (W0, W1, z1-.5, z1)):
        k.box(k.s, 'e6e8e5', a, b, p, q, LOW-1.2, LOW)
    h = LOW-1.18
    k.box(k.s, 'd7d9d5', W0+1, W1-8, z0+1, z0+15, h, LOW+1.4)
    # Open steel frames above the plant, coolers below them.
    a, b = z0+17, z0+100
    for i in range(16):
        z = a+i*(b-a)/15
        k.box(k.s, 'cfd4d3', W0+.6, W1-3, z-.12, z+.12, LOW+.4, LOW+.7)
    for x in (W0+1, W0+8, W0+17, W1-3.4):
        k.box(k.s, 'cfd4d3', x, x+.25, a, b, LOW+.4, LOW+.7)
    for i in range(18):
        z = a+1+i*(b-a-3)/18
        k.box(k.s, k.rng.choice(['c4cac9', 'd6d9d6', 'b2babb']), W0+9, W0+9+k.rng.uniform(4, 7), z, z+3.4, h, h+k.rng.uniform(.8, 1.4))
    k.box(k.s, '4b5153', W0+1, W1-4, a, b, h, h+.15)
    # Timber deck with pale strips at the south end.
    k.box(k.s, '7b6350', W0+1, W1-6, b+1, z1-1, h, h+.4)
    for i in range(12):
        z = b+3+i*2.9
        k.box(k.s, 'c9bfb2', W0+6, W1-6.5, z, z+.3, h+.4, h+.55)
    # Low glass roofs over the sunken strips along the road.
    for p, q in ((-76-O, -37-O), (-4-O, 20-O)):
        k.box(k.s, METAL, W1+1.5, W1+10.5, p, q, -2, 1.1)
        m = W1+6
        n = round((q-p)/3)
        for i in range(n):
            c, d = p+.4+i*(q-p-.8)/n, p+.4+(i+1)*(q-p-.8)/n-.12
            for x, y in ((W1+2, m), (m, W1+10)):
                hs = (1.1, 2.2) if x < m else (2.2, 1.1)
                k.g.face(k.rng.choice(['88a79f', '93b0a8', '7f9e98']), [(x, -d, hs[0]), (y, -d, hs[1]), (y, -c, hs[1]), (x, -c, hs[0])])
        for z, f in ((p+.4, 1), (q-.4, -1)):
            t = [(W1+2, -z, 1.1), (W1+10, -z, 1.1), (m, -z, 2.2)]
            k.g.face('7f9e98', t[::-1] if f > 0 else t)


def court(k):
    """Low hall between the towers, roofed with a timber deck."""
    x0, x1, z0, z1, h = 2, W0, -24-O, 14.6-O, 9
    k.box(k.s, '7b6350', x0, x1, z0, z1, BASE, h)
    w = k.edge((x0, z0), (x0, z1))
    k.glazing(w, .6, w.width-.6, .3, 8, 11, 2, .5)
    w.ledge(k.s, METAL, 0, w.width, 8, 9.4, .5)
    n = k.edge((x1, z0), (x0, z0))
    k.glazing(n, .6, n.width-.6, .3, 8, 7, 2, .5)
    n.ledge(k.s, METAL, 0, n.width, 8, 9.4, .5)
    for i in range(11):
        z = z0+2+i*3.4
        k.box(k.s, 'c9bfb2', x0+1, x1-2, z, z+.3, h, h+.15)


def cube(k):
    """Glass cube with clear panes over a dark set back ground floor."""
    x0, x1, z0, z1, lo, hi = -3, 50, 71-O, 123-O, 6, 32
    k.box(k.s, '3a4347', x0+3, x1-3, z0+1, z1-3, BASE, lo)
    k.box(k.s, '55605f', x0, x1, z0, z1, lo, hi-3.6)
    walls = [(k.edge((x0, z0), (x0, z1)), 1), (k.edge((x0, z1), (x1, z1)), 1), (k.edge((x1, z1), (x1, z0)), 1), (k.edge((x1, z0), (x0, z0)), 0)]
    for bay, front in walls:
        w, n = bay.width, 17
        du, dh = w/n, (hi-lo)/6
        for j in range(6):
            for i in range(n):
                on = k.rng.random() < .2
                # Pale blinds hang behind neighbouring panes.
                tone = k.rng.choice(['9dbab4', 'a5c0ba'] if (i//3+j//2) % 3 == 0 else ['739b96', '7aa19b', '6c948f', '80a6a0'])
                bay.panel(k.l if on else k.g, tone, i*du+.05, du-.1, lo+j*dh+.08, lo+(j+1)*dh-.08, .12)
        bay.panel(k.s, '3f5a5b', 0, w, lo, hi, .05)
        bay.ledge(k.s, 'c5d0ce', 0, w, hi-.2, hi+.1, .16)
        bay.ledge(k.s, '6c7a7a', 0, w, lo-.5, lo+.1, .2)
        k.edge((bay.at(w, 0)[0], -bay.at(w, 0)[1]), (bay.at(0, 0)[0], -bay.at(0, 0)[1])).panel(k.g, '86a39f', 0, w, hi-3.6, hi, -.1)
        if front:
            for i in range(8):
                u = 1+i*(w-2.4)/7
                bay.ledge(k.s, '5a6568', u, .5, BASE, lo, -.6)
    # Ground floor glass and the entrance on the west with a flat canopy.
    w = k.edge((x0+3, z0+1), (x0+3, z1-3))
    k.glazing(w, 0, 48, .2, 5.4, 18, 2, .45, w=.1)
    s = k.edge((x0+3, z1-3), (x1-3, z1-3))
    k.glazing(s, 0, 47, .2, 5.4, 18, 2, .4, w=.1)
    e = k.edge((x1-3, z1-3), (x1-3, z0+1))
    k.glazing(e, 0, 48, .2, 5.4, 16, 2, .3, w=.1)
    a, b = z0+24, z0+36
    k.box(k.s, 'dfe3e2', x0-4.5, x0+3, a, b, 3.7, 4.05)
    for z in (a+.5, b-.8):
        k.box(k.s, 'cdd3d2', x0-4, x0-3.7, z, z+.3, BASE, 3.7)
    for z in (a+2, (a+b)/2, b-2):
        k.box(k.l, 'f0e7cf', x0-2.4, x0+.6, z-.12, z+.12, 3.6, 3.69)
    w.ledge(k.s, 'aeb8b8', 24.6, .2, .2, 3.6, .3)
    w.ledge(k.s, 'aeb8b8', 32.6, .2, .2, 3.6, .3)
    # Roof: terrace in the west, long glass roof strips in the east.
    h = hi-3.58
    k.box(k.s, '8a5d48', x0+12, x0+30, z0+2, z1-13, h, h+.2)
    k.box(k.s, 'c9ccc8', x0+1, x0+12, z0+2, z1-13, h, h+.3)
    k.box(k.s, '4d5a45', x0+1, x1-13, z1-11, z1-1, h, h+.5)
    for i in range(6):
        x = x0+3+i*5.6
        k.box(k.s, k.rng.choice(['5d6b48', '7a6c48', '69764f']), x, x+2.4, z1-9, z1-5, h+.4, h+1.5)
    for i in range(4):
        x = x0+31.5+i*4.6
        k.box(k.s, 'b9c0c0', x, x+4, z0+6, z1-8, h, h+1.4)
        for a, b, p, q in ((x, x+2, 1.45, 2.4), (x+2, x+4, 2.4, 1.45)):
            for j in range(6):
                c, d = z0+6.2+j*6.2, z0+6.2+(j+1)*6.2-.15
                k.g.face('55676f' if (i+j) % 2 else '62757c', [(a, -d, h+p), (b, -d, h+q), (b, -c, h+q), (a, -c, h+p)])
    k.box(k.s, 'd9dbd7', x0+31, x1-4, z0+1.5, z0+5, h, hi-.6)


def main():
    k = Kit('Suwon research towers', 527)
    tower(k, -74.5, -29.8, -1)
    tower(k, 14.6, 60, 1)
    spine(k)
    court(k)
    cube(k)
    k.save('suwon-digital-city-r5')


main()
