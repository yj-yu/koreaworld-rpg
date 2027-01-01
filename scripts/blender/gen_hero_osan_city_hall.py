"""Osan City Hall: long office slab, east wing and the glass nature hall.

Metres, local x along the front to the east and z to the south, turned by the
placement. The plan, the white ribs of the glass vault that wraps the west end
of the slab, the open crown of the roof with its ring, the row of beams on the
south edge and the fins of the east wing follow the satellite picture,
corrected for the lean of its roofs. Heights follow shadow lengths and are
estimates, as are storeys, windows, materials and lamps.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WALL, PALE, TRIM, JOINT, ROOF, STONE, METAL, DARK = 'd3d0c6', 'dfddd5', 'ebeae4', 'a5a39b', 'bdb8a8', '9f9b91', '737b80', '3b454a'
GLASS = ['49606c', '54707d', '3f5661', '5d7986']
BASE, FL = -5, 4
W, E, N, S, TOP = -48.7, 53.5, -15.7, 12, 9*FL


def ribbon(k, b, u0, u1, floors, first=0, bay=8.2, lit=.2):
    """Strip windows between stone piers."""
    n = max(1, round((u1-u0)/bay))
    du = (u1-u0)/n
    for f in range(first, floors):
        lo = f*FL
        for i in range(n):
            a, w = u0+i*du+.45, du-.9
            j, on = k.rng.randrange(3), k.rng.random() < lit
            for p in range(3):
                l = on and p == j
                b.panel(k.l if l else k.g, '8f8c7c' if l else k.rng.choice(GLASS), a+p*w/3, w/3, lo+1, lo+3.1, .03)
            for c in (1/3, 2/3):
                b.panel(k.s, 'bfc5c6', a+c*w-.04, .08, lo+1, lo+3.1, .06)
        b.ledge(k.s, TRIM, u0, u1-u0, lo+.82, lo+1, .15)
        b.panel(k.s, JOINT, u0, u1-u0, lo+3.1, lo+3.2, .05)


def coping(k, b, top, h=1):
    b.ledge(k.s, TRIM, 0, b.width, top-.3, top+h, .15)


def sides(k, x0, x1, z0, z1):
    return (k.edge((x0, z1), (x1, z1)), k.edge((x1, z1), (x1, z0)), k.edge((x1, z0), (x0, z0)), k.edge((x0, z0), (x0, z1)))


def slab(k):
    k.box(k.s, WALL, W, E, N, S, BASE, TOP)
    south, east, north, west = walls = sides(k, W, E, N, S)
    for b in walls:
        coping(k, b, TOP, 1.2)
        b.panel(k.s, STONE, 0, b.width, BASE, .8, .04)
    ribbon(k, north, 5.6, 97, 9)
    for u in (1.2, 98):
        for f in range(9):
            north.panel(k.g, GLASS[f % 4], u, 2.6, f*FL+1.2, f*FL+3, .03)
    ribbon(k, west, 2, 25.7, 9, 5, 7.9)
    ribbon(k, east, 1.5, 11, 9, 4, 7.9)
    ribbon(k, east, 15, 26.4, 9, 4, 7.9)
    # Front: stone at both ends, a tall framed curtain wall in the middle.
    u0, u1 = 21.7, 71.2
    ribbon(k, south, 1, u0-1.2, 9, 5)
    ribbon(k, south, u1+1.2, 101.2, 9)
    n, h0, h1 = 20, 5.4, TOP-1.4
    du = (u1-u0)/n
    for f in range(8):
        lo, hi = h0+f*(h1-h0)/8, h0+(f+1)*(h1-h0)/8
        for i in range(0, n, 2):
            on = k.rng.random() < .22
            j = k.rng.randrange(2)
            for q in (0, 1):
                l = on and q == j
                south.panel(k.l if l else k.g, '8f8c7c' if l else k.rng.choice(GLASS), u0+(i+q)*du, du, lo+.75, hi, .04)
        south.panel(k.s, '7c8b92', u0, u1-u0, lo, lo+.75, .05)
        south.ledge(k.s, 'c9cfcf', u0, u1-u0, lo+.7, lo+.82, .14)
    for i in range(n+1):
        south.ledge(k.s, 'd5d9d8' if i % 4 else TRIM, min(u0+i*du, u1-.14)-(0 if i % 4 else .18), .14 if i % 4 else .5, h0, h1, .22 if i % 4 else .55)
    south.ledge(k.s, TRIM, u0-.6, u1-u0+1.2, h1, TOP+1.2, .9)
    for u in (u0-1, u1):
        south.ledge(k.s, TRIM, u, 1, .3, TOP+1.2, .9)
    # Lobby and canopy.
    for i in range(10):
        a = u0+.4+i*4.9
        south.panel(k.l if i % 3 else k.g, '9a9584' if i % 3 else GLASS[1], a, 4.6, .3, 4.4, .05)
        south.panel(k.s, 'c9cfcf', a+2.25, .1, .3, 4.4, .08)
        south.ledge(k.s, PALE, a-.3, .5, .1, 5.2, .7)
    south.ledge(k.s, TRIM, u0, u1-u0, 4.6, 5.4, 1.4)
    x0, x1 = -14, 6
    k.box(k.s, 'c5c0b4', x0-1, x1+1, S, S+9, BASE, .3)
    for i in range(2):
        k.box(k.s, 'b0aba0', x0-1.4-.4*i, x1+1.4+.4*i, S, S+9.4+.4*i, BASE, .16-.14*i)
    k.box(k.s, PALE, x0, x1, S, S+8, 4.7, 5.5)
    k.box(k.l, 'efe3c6', x0+1.5, x1-1.5, S+2.6, S+3, 4.62, 4.72)
    k.box(k.l, 'efe3c6', x0+1.5, x1-1.5, S+5.6, S+6, 4.62, 4.72)
    for x in (x0+1, (x0+x1)/2, x1-1):
        k.mass(k.s, 'cfd2d0', [(x+.35*cos(2*pi*i/12), S+7+.35*sin(2*pi*i/12)) for i in range(12)], BASE, 4.7)


def crown(k):
    """Roof: beams on the south edge, light court, plant rooms and the ring."""
    k.box(k.s, '8d8f8a', W+.1, E-.1, N+.1, S-.1, TOP-.1, TOP+.03)
    # White beam on short posts along the front.
    k.box(k.s, TRIM, -27, 22.5, 9.4, 12, TOP+2.7, TOP+3.2)
    for i in range(25):
        x = -26.6+i*2.03
        k.box(k.s, PALE, x, x+.5, 9.7, 11.8, TOP, TOP+2.7)
        k.box(k.s, '9b9d98', x+.05, x+.6, 10.3, 11, TOP+3.18, TOP+3.24)
    # Square lattice over the terrace in the west.
    x0, x1, z0, z1 = W+.8, -31, -6.3, 8.4
    for x in (x0, x1-1.2):
        k.box(k.s, TRIM, x, x+1.2, z0, z1, TOP+2.8, TOP+3.5)
    for i in range(7):
        z = z0+i*(z1-z0-.7)/6
        k.box(k.s, TRIM, x0, x1, z, z+.7, TOP+2.8, TOP+3.4)
    for i in range(1, 6):
        x = x0+i*(x1-x0)/6
        k.box(k.s, TRIM, x-.3, x+.3, z0, z1, TOP+2.8, TOP+3.35)
    for x in (x0, x1-.6):
        for z in (z0, z1-.6):
            k.box(k.s, PALE, x, x+.6, z, z+.6, TOP, TOP+2.8)
    k.box(k.s, WALL, W+1, -30, -13.4, -8, TOP, TOP+2.6)
    # Plant room and metal roofs with standing seams.
    for a, b, c, d, h, col in ((-25, -11, -5.6, 8.6, 4.2, 'aeb0a4'), (-10.8, -5, -1, 8.6, 3.2, 'c4c1b3'), (-25, -8.5, -14.6, -6.2, 1.8, '5a6064')):
        k.box(k.s, WALL, a, b, c, d, TOP, TOP+h)
        k.box(k.s, col, a+.2, b-.2, c+.2, d-.2, TOP+h-.05, TOP+h+.03)
    for a, b, c, d in ((5.5, 20.4, -14.8, -7.8), (11.8, 34.6, 3.2, 10.6)):
        k.box(k.s, PALE, a, b, c, d, TOP, TOP+2)
        k.box(k.s, METAL, a+.3, b-.3, c+.3, d-.3, TOP+1.9, TOP+2.05)
        for i in range(1, 6):
            z = c+i*(d-c)/6
            k.box(k.s, '889095', a+.3, b-.3, z-.06, z+.06, TOP+2, TOP+2.2)
    k.box(k.s, 'b5a58c', 20.4, 33, -14.4, -8, TOP, TOP+.5)
    # Light court: white frame, glass fins below.
    a, b, c, d = -2, 20.2, -6.6, 3.2
    for q in ((a, b, c, c+.9), (a, b, d-.9, d), (a, a+.9, c, d), (b-.9, b, c, d)):
        k.box(k.s, TRIM, *q, TOP, TOP+4)
    k.box(k.g, '2f3d44', a+.9, b-.9, c+.9, d-.9, TOP, TOP+1)
    for i in range(8):
        x = a+2.2+i*2.45
        k.box(k.g, '7f97a0', x, x+.5, c+.9, d-2.6, TOP+1, TOP+3)
    # Ring with a spiral stair head and the bridge to it.
    cx, cz = 43.4, -2.1
    circle = lambda r, m=28: [(cx+r*cos(2*pi*i/m), cz+r*sin(2*pi*i/m)) for i in range(m)]
    for r0, r1, h, c0, c1 in ((8.9, 9.9, 5, TRIM, PALE), (5.1, 5.8, 3.8, 'b59a88', 'a98d7b')):
        o, n = circle(r1), circle(r0)
        for i in range(28):
            j = (i+1) % 28
            k.edge(o[j], o[i]).panel(k.s, c1, 0, k.edge(o[j], o[i]).width, TOP, TOP+h)
            k.edge(n[i], n[j]).panel(k.s, 'b9bab4', 0, k.edge(n[i], n[j]).width, TOP, TOP+h)
            k.s.face(c0, [(n[i][0], -n[i][1], TOP+h), (n[j][0], -n[j][1], TOP+h), (o[j][0], -o[j][1], TOP+h), (o[i][0], -o[i][1], TOP+h)][::-1])
    k.mass(k.s, 'c3a795', circle(3.2, 16), TOP, TOP+3)
    k.box(k.s, TRIM, cx, cx+9.6, cz-.6, cz+.6, TOP+4.2, TOP+4.9)
    k.box(k.s, PALE, 48.4, 52.8, -8.4, 10.6, TOP, TOP+2.4)


def vault(k):
    """Four storey glass hall with white ribs round the west end of the slab."""
    x0, x1, z0, z1 = -66.2, -35, -29.4, 54
    prof = [(0, BASE), (0, 6), (.4, 10.5), (1.8, 14.4), (4.6, 17.1), (8.6, 18), (15.6, 18.1), (22.6, 18), (26.4, 16.7), (29.2, 13.6), (30.8, 9), (31.2, 4.5), (31.2, BASE)]
    n = 10
    dz = (z1-z0)/n
    cut = [z0+i*dz for i in range(n+1)]
    for i in range(n):
        for a, b in ([(cut[i], cut[i+1])] if not (cut[i] < N < cut[i+1] or cut[i] < S < cut[i+1]) else
                     [(cut[i], N if cut[i] < N < cut[i+1] else S), (N if cut[i] < N < cut[i+1] else S, cut[i+1])]):
            behind = N-.1 < (a+b)/2 < S+.1
            for j, (p, q) in enumerate(zip(prof, prof[1:])):
                if behind and p[0] > 14:
                    continue
                m = 1 if j == 0 else 2
                for c in range(m):
                    u, v = a+(b-a)*c/m, a+(b-a)*(c+1)/m
                    lit = 0 < j < 4 and k.rng.random() < .16
                    col = '8d9a93' if lit else k.rng.choice(['7f9aa3', '89a3aa', '7690a0', '93a9ae'] if 3 < j < 9 else GLASS)
                    px, qx = x0+p[0], x0+q[0]
                    if behind and q[0] > 14:
                        qx = W
                    (k.l if lit else k.g).face(col, [(px, -u, p[1]), (px, -v, p[1]), (qx, -v, q[1]), (qx, -u, q[1])])
        for j in (1, 3, 5, 7, 9, 10):       # purlins
            x, h = x0+prof[j][0], prof[j][1]
            for a, b in ((cut[i], min(cut[i+1], N)), (max(cut[i], S), cut[i+1]), (max(cut[i], N), min(cut[i+1], S))):
                if b-a < .5 or (a > N-.1 and b < S+.1 and prof[j][0] > 14):
                    continue
                d = .1 if j > 6 else -.1 if j < 4 else 0
                k.box(k.s, 'cfd5d6', x+d-.09, x+d+.09, a, b, h-.02, h+.16)
    for z in cut:
        behind = N < z < S
        out = [(x0+x+(-.45 if x < 9 else .45 if x > 22 else 0), h+(.45 if h > 12 else 0)) for x, h in prof]
        inn = [(x0+x, h) for x, h in prof]
        for (p, q), (r, s) in zip(zip(out, out[1:]), zip(inn, inn[1:])):
            if behind and p[0] > W-2:
                continue
            a, b = z-.32, z+.32
            f = lambda pt, y: (pt[0], -y, pt[1])
            k.s.face(TRIM, [f(p, a), f(p, b), f(q, b), f(q, a)])
            k.s.face(PALE, [f(p, b), f(r, b), f(s, b), f(q, b)])
            k.s.face(PALE, [f(p, a), f(q, a), f(s, a), f(r, a)])
    # Glazed ends with floor lines and doors.
    for z, front in ((z1, True), (z0, False)):
        k.g.face('5b7682', [(x0+x, -z, h) for x, h in (prof[::-1] if front else prof)][::1 if front else 1])
        e = k.edge((x0, z), (x1, z)) if front else k.edge((x1, z), (x0, z))
        for i in range(1, 12):
            u = i*31.2/12
            top = next(p[1]+(q[1]-p[1])*(u-p[0])/(q[0]-p[0]) for p, q in zip(prof, prof[1:]) if p[0] <= u <= q[0] and q[0] > p[0]) if front else 0
            if not front:
                top = next(p[1]+(q[1]-p[1])*(31.2-u-p[0])/(q[0]-p[0]) for p, q in zip(prof, prof[1:]) if p[0] <= 31.2-u <= q[0] and q[0] > p[0])
            e.ledge(k.s, 'd5dadb', u-.07, .14, 0, top, .16)
        for h, a in ((4.5, 0), (9, .5), (13.4, 2.4)):
            e.ledge(k.s, 'c4cbcc', a, 31.2-2*a, h, h+.3, .12)
        for i in range(12):
            for h0, h1 in ((4.8, 9), (9.3, 13.4)):
                if k.rng.random() < .3 and 0 < i < 11:
                    e.panel(k.l, '8d9a93', i*2.6+.1, 2.4, h0, h1, .05)
        e.panel(k.s, STONE, 0, 31.2, BASE, .4, .05)
        if front:
            e.ledge(k.s, TRIM, 10.6, 10, 3.4, 3.9, 2.4)
            for i in range(4):
                e.panel(k.l, 'a7a28f', 11+i*2.35, 2.1, .4, 3.2, .1)


def wing(k):
    """Hall in the east with a plain roof and slanting fins toward the road."""
    x0, x1, z0, top = 53.5, 70, -36.7, 15
    k.box(k.s, WALL, x0, x1, z0, S, BASE, top)
    k.box(k.s, ROOF, x0+.1, x1-.1, z0+.1, S-.1, top-.1, top+.03)
    for i, b in enumerate(sides(k, x0, x1, z0, S)):
        coping(k, b, top, .8)
        b.panel(k.s, STONE, 0, b.width, BASE, .8, .04)
        if i in (0, 2):
            ribbon(k, b, 1.2, b.width-1.2, 3, bay=7)
        elif i == 1:
            ribbon(k, b, 1.2, 36, 3)
        else:
            ribbon(k, b, .8, 20.4, 3)
    for a, n in ((-26, 5), (4, 2)):
        for j in range(n):
            z = a+j*4.2
            k.s.face(TRIM, [(x1, -z, top+.8), (x1+4.4, -z, -1), (x1, -z, -1)])
            k.s.face(TRIM, [(x1, -z+.6, top+.8), (x1, -z+.6, -1), (x1+4.4, -z+.6, -1)])
            k.s.face(PALE, [(x1+4.4, -z, -1), (x1+4.4, -z+.6, -1), (x1, -z+.6, top+.8), (x1, -z, top+.8)][::-1])
    b = k.box(k.s, PALE, 70, 84, -36.9, -25.4, BASE, 8)
    for q in b:
        coping(k, q, 8, .7)
        ribbon(k, q, 1, q.width-1, 2, bay=6)
    k.box(k.g, '4f6068', 72.6, 75.8, -36, -27, 8, 8.5)
    k.box(k.g, '4f6068', 78.6, 81.6, -36, -30, 8, 8.5)
    k.box(k.s, 'b9bdbb', 63, 66, 5, 8.6, top, top+1.4)


if __name__ == '__main__':
    k = Kit('City hall', 2001, (.76, .66, .46))
    slab(k)
    crown(k)
    vault(k)
    wing(k)
    k.save('osan-city-hall')
