"""Siheung City Hall: long four storey block with ring drums and two annexes.

Metres, turned by meta.ry, long front to the south. Beige stone frame, wide
windows in three parts with glass strips above and below, slots in the
parapet, the raised solar roof, drums, mast, curved glazed bay over the porch
and the council porch follow street photos. Plan, sunk roof strip, wavy porch
roof, hollow stair drums and roofs of the annexes follow map outlines and an
aerial view. Exact heights, north and east walls and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit, flat

WALL, TRIM, JOINT, ROOF, GREY, DARK, BASE_C = 'cbc2b0', 'ddd6c8', '9f988a', 'b0b0a9', '9da2a2', '2c3536', 'a79f8f'
GLASS, LIT = ('5c7a7e', '678588', '547075', '718c8c'), ('8b8b78', '949280')
STRIP = ('48605f', '4d6765', '435a5a')
SOLAR = ('2f3d4d', '34434f', '2a3746', '3b4a57')
BASE, GROUND, FL = -10, 1.2, 4.2


def circle(x, z, r, n=28, rz=None, a0=0, a1=2*pi):
    m = n if a1-a0 >= 2*pi-1e-6 else n+1
    return [(x+r*cos(a0+(a1-a0)*i/n), z+(rz or r)*sin(a0+(a1-a0)*i/n)) for i in range(m)]


def ribbon(k, b, u0, u1, lo, hi, step=1.8, lit=.2, d=.04, mull='c9cccb', glass=GLASS):
    """Row of panes with slim posts."""
    n = max(1, round((u1-u0)/step))
    du = (u1-u0)/n
    for i in range(n):
        on = k.rng.random() < lit
        b.panel(k.l if on else k.g, k.rng.choice(LIT if on else glass), u0+i*du, du, lo, hi, d)
        if i:
            b.panel(k.s, mull, u0+i*du-.035, .07, lo, hi, d+.04)


def window(k, b, u0, u1, lo, hi, lit=.2, fine=True):
    """Wide pane, narrow casement, wide pane, between two glass strips."""
    w, c, d = u1-u0, k.rng.choice(STRIP), .03
    if not fine:
        b.panel(k.g, c, u0, w, lo, hi, d)
        on = k.rng.random() < lit
        b.panel(k.l if on else k.g, k.rng.choice(LIT if on else GLASS), u0, w, lo+.62, hi-.62, d+.02)
        b.panel(k.s, '3a4a4b', u0+w*.44, .7, lo+.62, hi-.62, d+.04)
        return
    b.panel(k.g, c, u0, w, lo, lo+.62, d)
    b.panel(k.g, c, u0, w, hi-.62, hi, d)
    on = k.rng.random() < lit
    a, m = u0+w*.44, .8
    for p, q in ((u0, a), (a, a+m), (a+m, u1)):
        b.panel(k.l if on else k.g, k.rng.choice(LIT if on else GLASS), p, q-p, lo+.62, hi-.62, d)
    for x in (a, a+m):
        b.panel(k.s, '3a4a4b', x-.05, .1, lo+.62, hi-.62, d+.04)
    for h in (lo+.62, hi-.62):
        b.panel(k.s, '3a4a4b', u0, w, h-.03, h+.03, d+.04)


def frame(k, b, floors, bay=6, ground=GROUND, porch=True, slots=4, top=None, out=.5, pier=1, fine=False):
    """Stone grid of piers and beams with real depth, slots along the parapet."""
    n = max(1, round((b.width-pier)/bay))
    du = (b.width-pier)/n
    top = top or ground+(max(floors)+1)*FL
    for f in floors:
        lo = ground+f*FL
        low = f == min(floors) and porch
        for i in range(n):
            u0, u1 = i*du+pier, (i+1)*du
            if low:
                ribbon(k, b, u0, u1, lo+.1, lo+FL-.9, 2.6, .25, .03, '3a4a4b', STRIP)
            else:
                window(k, b, u0, u1, lo+.35, lo+3.55, fine=fine)
        b.ledge(k.s, WALL, 0, b.width, lo+(FL-.9 if low else 3.55), lo+FL+.35 if lo+FL < top else top+.45, out)
        b.panel(k.s, JOINT, 0, b.width, lo+3.93, lo+3.96, out+.012)
    lo = ground+min(floors)*FL
    b.ledge(k.s, BASE_C, 0, b.width, BASE, lo+.1, out-.02)
    for i in range(n+1):
        u = i*du
        b.ledge(k.s, WALL, u, pier, lo, top+.4, out+.07)
        for j in range(int((top-lo)/2.8) if fine else 0):
            b.panel(k.s, JOINT, u, pier, lo+j*2.8+.68, lo+j*2.8+.71, out+.082)
    parapet(k, b, top, slots, out)


def corners(k, x0, x1, z0, z1, top, out=.6, w=.4):
    for x in (x0-out, x1-w):
        for z in (z0-out, z1-w):
            k.box(k.s, WALL, x, x+w+out, z, z+w+out, BASE, top+1.92, False)


def parapet(k, b, top, slots, out=.5):
    """Low wall, short posts and a top beam with open slots between them."""
    def bar(u0, u1, lo, hi, d0=-.05, d1=.57):
        p = [b.at(u0, 0, d1), b.at(u1, 0, d1), b.at(u1, 0, d0), b.at(u0, 0, d0)]
        k.mass(k.s, WALL, [(q[0], -q[1]) for q in p], lo, hi)
    bar(0, b.width, top+1.3, top+1.9)
    n = max(1, round(b.width/slots))
    for i in range(n+1):
        u = min(max(i*b.width/n-.6, 0), b.width-1.2)
        bar(u, u+1.2, top+.3, top+1.3, 0, .44)


def ring(k, outer, inner, lo, hi, color=TRIM, floor=None, z=None):
    """Open drum wall between two outlines of equal length."""
    n = len(outer)
    for i in range(n):
        j = (i+1) % n
        (a, b), (c, d), (e, f), (g, h) = outer[i], outer[j], inner[i], inner[j]
        k.s.face(color, [(c, -d, lo), (a, -b, lo), (a, -b, hi), (c, -d, hi)])
        k.s.face(JOINT, [(e, -f, z or lo), (g, -h, z or lo), (g, -h, hi), (e, -f, hi)])
        k.s.face(color, [(a, -b, hi), (e, -f, hi), (g, -h, hi), (c, -d, hi)])
    if floor:
        k.s.face(floor, [(x, -y, z) for x, y in reversed(inner)])


def solar(k, x0, x1, z0, z1, h, rows, cols, rise=.55, legs=True):
    """Rows of panels tilted to the south on a light frame."""
    dz, dx = (z1-z0)/rows, (x1-x0)/cols
    for r in range(rows):
        a, b = z0+r*dz+dz*.1, z0+(r+1)*dz
        for c in range(cols):
            p, q = x0+c*dx+.05, x0+(c+1)*dx-.05
            f = [(p, -b, h), (q, -b, h), (q, -a, h+rise), (p, -a, h+rise)]
            k.g.face(k.rng.choice(SOLAR), f)
        k.s.face('8d9496', [(x0, -a, h+rise-.03), (x1, -a, h+rise-.03), (x1, -b, h-.03), (x0, -b, h-.03)])
        k.box(k.s, 'c3c7c7', x0, x1, b-.06, b+.02, h-.12, h+.02)
        if legs:
            for i in range(max(2, round((x1-x0)/9))+1):
                x = x0+.2+(x1-x0-.4)*i/max(2, round((x1-x0)/9))
                k.box(k.s, GREY, x-.05, x+.05, a, a+.1, h-1.2, h+rise-.05, False)


def sheet(k, x0, x1, za, zb, lo, hi, rows, cols):
    """One large sloping solar roof on posts, low edge at za."""
    at = lambda x, t, d=0: (x, -(za+(zb-za)*t), lo+(hi-lo)*t+d)
    for c in range(cols):
        for r in range(rows):
            a, b = x0+(x1-x0)*c/cols, x0+(x1-x0)*(c+1)/cols
            k.g.face(k.rng.choice(SOLAR), [at(a, r/rows), at(b, r/rows), at(b, (r+1)/rows), at(a, (r+1)/rows)])
    for c in range(2*cols+1):
        x = min(x0+(x1-x0)*c/2/cols, x1-.07)
        k.s.face('a7afb2', [at(x, 0, .03), at(x+.07, 0, .03), at(x+.07, 1, .03), at(x, 1, .03)])
    for r in range(2*rows+1):
        t = min(r/2/rows, .993)
        k.s.face('a7afb2', [at(x0, t, .03), at(x1, t, .03), at(x1, t+.007, .03), at(x0, t+.007, .03)])
    k.s.face('7d8587', [at(x0, 1, -.12), at(x1, 1, -.12), at(x1, 0, -.12), at(x0, 0, -.12)])
    n = max(2, round((x1-x0)/12))
    for i in range(n+1):
        x = x0+.1+(x1-x0-.4)*i/n
        for t in (.45, .97):
            z = za+(zb-za)*t
            k.box(k.s, GREY, x, x+.14, z-.07, z+.07, TOP, lo+(hi-lo)*t-.1, False)
        k.s.face('8d9496', [at(x, 0, -.12), at(x, 0), at(x, 1), at(x, 1, -.12)])


def drum(k, x, z, r, lo, hi, n=18, cap=None):
    """Closed round shaft in stone panels."""
    k.mass(k.s, WALL, circle(x, z, r, n), lo, hi)
    for h in (lo+(hi-lo)*t for t in (.36, .68)):
        for a, b in zip(circle(x, z, r+.015, n), circle(x, z, r+.015, n)[1:]+circle(x, z, r+.015, n)[:1]):
            k.s.face(JOINT, [(b[0], -b[1], h), (a[0], -a[1], h), (a[0], -a[1], h+.05), (b[0], -b[1], h+.05)])
    k.mass(k.s, TRIM, circle(x, z, r+.15, n), hi, hi+.25)
    k.mass(k.s, cap or GREY, circle(x, z, r*.45, 12), hi+.25, hi+.8)


def mast(k, x, z, lo, hi, w=.9):
    """Lattice mast in red and white sections."""
    m = 5
    for i in range(m):
        c, a, b = ('b9584a' if i % 2 else 'e6e4df'), lo+(hi-lo)*i/m, lo+(hi-lo)*(i+1)/m
        s = w*(1-.12*i)
        p = [(x-s, z-s), (x+s, z-s), (x+s, z+s), (x-s, z+s)]
        for q in p:
            k.box(k.s, c, q[0]-.06, q[0]+.06, q[1]-.06, q[1]+.06, a, b, False)
        k.box(k.s, c, x-s, x+s, z-s, z+s, b-.08, b)
        for (ax, az), (bx, bz) in zip(p, p[1:]+p[:1]):
            for t, u in ((a, b),):
                f = [(ax, -az, t), (bx, -bz, u), (bx, -bz, u+.12), (ax, -az, t+.12)]
                k.s.face(c, f)
                k.s.face(c, f[::-1])
    k.box(k.s, 'e6e4df', x-.05, x+.05, z-.05, z+.05, hi, hi+3)


X0, X1, Z0, Z1, TOP, YARD = -63.2, 63.2, -16.9, 13.6, 18, 14.4
A0, A1 = 10.4, 29.6     # glazed bay over the main porch


def main_block(k):
    for q in ((X0, A0, Z0, Z1), (A1, X1, Z0, Z1), (A0, A1, Z0, 11)):
        k.box(k.g, STRIP[2], *q, BASE, YARD)
    for q in ((X0, A0, 4, Z1), (A1, X1, 4, Z1), (A0, A1, 4, 11), (X0, X1, Z0, -5.4), (30, X1, -5.4, 4)):
        k.box(k.s, WALL, q[0], q[1], q[2], q[3], YARD, TOP)
        k.box(k.s, ROOF, q[0], q[1], q[2], q[3], TOP-.05, TOP+.03)
    k.box(k.s, ROOF, X0+.1, 30, -5.4, 4, YARD-.1, YARD+.03)
    e = k.edge
    frame(k, e((X0, Z1), (A0, Z1)), range(0, 4), fine=True)
    frame(k, e((A1, Z1), (X1, Z1)), range(-1, 4), fine=True)
    frame(k, e((X1, Z1), (X1, Z0)), range(-1, 4), porch=False)
    frame(k, e((X1, Z0), (X0, Z0)), range(-1, 4), porch=False, bay=9, slots=9)
    frame(k, e((X0, Z0), (X0, Z1)), range(-1, 4), porch=False)
    corners(k, X0, X1, Z0, Z1, TOP)
    # Bowed glass bay with sun bands between the two parts of the front.
    n = 10
    arc = [(A0+(A1-A0)*i/n, 11+2*sin(pi*i/n)) for i in range(n+1)]
    k.mass(k.g, STRIP[1], [(A0, 10.9), *arc, (A1, 10.9)], BASE, TOP+.3)
    for a, b in zip(arc, arc[1:]):
        f = e(a, b)
        for i in range(1, 4):
            lo = GROUND+i*FL
            ribbon(k, f, .06, f.width-.06, lo+.3, lo+3.3, 1.7, .3, mull='c9c4b6')
            f.ledge(k.s, TRIM, 0, f.width, lo+3.3, lo+4.3 if i < 3 else TOP+1.9, .22)
            f.ledge(k.s, 'bdb7a8', 0, f.width, lo+1.75, lo+1.87, .3)
        f.ledge(k.s, TRIM, 0, .3, GROUND+FL, TOP, .26)
    for x in (A0, A1):
        k.box(k.s, WALL, x-.5, x+.5, 10.6, 14.2, BASE, TOP+1.9)
    k.edge((30, 4), (X0, 4)).panel(k.s, 'bdb5a5', 0, 93.2, YARD, TOP, .02)


def lobby(k):
    """Ground floor glass, wavy porch roof on flared piers, steps."""
    x0, x1 = -38, 36
    rim = [(x0, 15.6), (x0+5, 16.6), (-10, 16.8), (4, 16.8), (10, 17.3), (15, 18.7), (20, 19.7), (25, 19.9), (30, 19.3), (34, 17.9), (x1, 16.2)]
    plan = [(x0, Z1+.4), *rim, (x1, Z1+.4)]
    for b in k.mass(k.s, '9db5a6', plan, 4.7, 5.2):
        if b.out.y < .9:
            b.ledge(k.s, 'dcdcd6', 0, b.width, 4.5, 5.35, .22)
    k.mass(k.s, '9db5a6', [(A0+.5, 11), (A0+.5, 14.1), (A1-.5, 14.1), (A1-.5, 11)], 4.7, 5.2)
    floor = [(x0, Z1), (x0, 17.6), (8, 17.6), (14, 20.4), (32, 20.4), (x1, 17.6), (x1, Z1)]
    k.mass(k.s, 'b0a999', floor, -6, GROUND)
    k.box(k.s, 'b0a999', A0+.5, A1-.5, 11, Z1, -6, GROUND)
    for i in range(6):
        k.box(k.s, 'bdb6a8' if i % 2 else 'aaa393', 14.5, 31.5, 20, 20.76+i*.36, -6, GROUND-.17*(i+1))
    for x in (14.1, 31.6):
        k.box(k.s, 'bfb8a9', x-.1, x+.4, 20.4, 22.9, -6, GROUND+.35)
    # Flared white supports of the porch.
    for x in (12.2, 17.4, 22.6, 27.8):
        for d in (-1, 1):
            q = [(x+d*.25, GROUND), (x+d*.6, 3), (x+d*1.7, 4.55), (x+d*.9, 4.55), (x, 3), (x, GROUND)]
            if d < 0:
                q.reverse()
            f = [[(a, -z, h) for a, h in q] for z in (17.65, 17.2)]
            k.s.face('e3e0d6', f[0])
            k.s.face('e3e0d6', f[1][::-1])
            for i in range(6):
                j = (i+1) % 6
                k.s.face('cfccc2', [f[0][j], f[0][i], f[1][i], f[1][j]])
    for x in range(-34, 10, 6):
        k.mass(k.s, 'd9d4c7', circle(x, 16, .22, 8), GROUND, 4.7, False)
    for x in range(-31, 35, 6):
        k.box(k.l, 'efe3c8', x-.4, x+.4, 15, 15.5, 4.62, 4.7)
    s = k.edge((A0+.5, 13), (A1-.5, 13))
    k.box(k.s, '4a5150', A0+.5, A1-.5, 11, 13, GROUND, 4.7)
    w = s.width/9
    for i in range(9):
        door = 3 <= i <= 5
        ribbon(k, s, i*w+.08, (i+1)*w-.08, GROUND+(2.6 if door else .2), 4.4, 1, .5, .08)
        if door:
            for j in range(2):
                s.panel(k.l, '8f8a76', i*w+.12+j*w*.47, w*.43, GROUND+.05, GROUND+2.5, .08)
                s.ledge(k.s, 'd3d6d4', i*w+w*.44+j*.18, .05, GROUND+.7, GROUND+1.7, .16)
        s.ledge(k.s, 'c9c4b6', max(i*w-.05, 0), .1, GROUND, 4.5, .14)


def roof(k):
    sheet(k, X0+1, 9, 12.8, 4.4, TOP+1.7, TOP+5.6, 4, 10)
    sheet(k, X0+1, -37, -6, -16, TOP+1.2, TOP+5.4, 4, 5)
    sheet(k, -20, 9, -10.4, -16.2, TOP+1.2, TOP+3.6, 2, 6)
    sheet(k, 31, 46, -10.4, -16, TOP+1, TOP+3.2, 2, 3)
    sheet(k, 31, 44.5, 12.4, 5, TOP+1.4, TOP+4, 3, 3)
    sheet(k, 46, 52.5, 12.4, 4.4, TOP+1.4, TOP+4, 3, 1)
    # Large drum with a glass roof over the hall.
    x, z = 19, -3
    k.mass(k.s, WALL, circle(x, z, 10.2, 28), YARD-1, TOP+4.4)
    ring(k, circle(x, z, 10.4, 28), circle(x+.7, z, 9, 28), TOP+4.2, TOP+6.4, TRIM, '8a9290', TOP+5)
    for h in (TOP+1.4, TOP+2.9):
        c = circle(x, z, 10.22, 28)
        for a, b in zip(c, c[1:]+c[:1]):
            k.s.face(JOINT, [(b[0], -b[1], h), (a[0], -a[1], h), (a[0], -a[1], h+.06), (b[0], -b[1], h+.06)])
    k.mass(k.g, '3f5f5c', circle(x+.9, z, 8.3, 28), TOP+5, TOP+5.6)
    for i in range(-5, 6):
        w = (8.2**2-(i*1.48)**2)**.5
        flat(k, '8fa39f', x+.9-w, x+.9+w, z+i*1.48-.08, z+i*1.48+.08, TOP+5.64)
    # Hollow stair drums at both ends, two closed shafts and the mast.
    for x, c in ((-58.4, -1), (45.8, -3.2)):
        lo = YARD if x < 0 else TOP
        ring(k, circle(x, c, 4.4, 20), circle(x+.45, c+.15, 3.6, 20), lo, TOP+5.6, WALL, '5b6464', lo+.4)
        ring(k, circle(x, c, 4.55, 20), circle(x, c, 4.35, 20), TOP+5.3, TOP+5.7, TRIM)
    for x in (-26.6, -14.4):
        drum(k, x, -1, 3.9, YARD, TOP+5)
        ring(k, circle(x-1.6, -11, 3.3, 18), circle(x-1.6, -11, 2.8, 18), TOP, TOP+1.1, 'c9cbc8', '6e7776', TOP+.2)
        k.mass(k.s, 'c7cac8', circle(x-1.6, -11, 1.2, 12), TOP, TOP+1.8)
    mast(k, 2, -2, YARD, 30)
    k.box(k.s, TRIM, -29, -13.6, 2.6, 3.2, TOP+2.4, TOP+3)
    k.box(k.s, TRIM, 29.6, 30.3, -10.6, 4.6, TOP, TOP+2.2)
    k.box(k.s, TRIM, 46.6, 47, Z0, -8.4, TOP, TOP+1.6)
    # East plant room with a white roof.
    k.box(k.s, WALL, 53, 62, -13, 5, TOP, TOP+3.2)
    k.box(k.s, 'eceeeb', 52.7, 62.3, -13.3, 5.3, TOP+3.2, TOP+3.55)
    for i in range(5):
        k.box(k.s, '8d8878', 10+i*3.2, 12.4+i*3.2, 7, 9.8, TOP, TOP+.5)
        k.box(k.s, '62784a', 10.2+i*3.2, 12.2+i*3.2, 7.2, 9.6, TOP+.5, TOP+.9)
    for x, z, w, d, h in ((-48, -3, 3, 2, 1.7), (-42, 0, 2.2, 3, 1.4), (-5, -2.5, 4, 3, 2.2), (50, -16, 5, 3, 1.4)):
        y = YARD if x < 30 else TOP
        k.box(k.s, GREY, x, x+w, z, z+d, y, y+h)


def annex(k, x0, x1, z0, z1, floors, base, fine=()):
    """Square block in the same stone grid."""
    h = base+floors*FL
    k.box(k.g, STRIP[2], x0, x1, z0, z1, BASE, h)
    k.box(k.s, ROOF, x0, x1, z0, z1, h-.05, h+.03)
    for side, a, b in (('s', (x0, z1), (x1, z1)), ('e', (x1, z1), (x1, z0)), ('n', (x1, z0), (x0, z0)), ('w', (x0, z0), (x0, z1))):
        frame(k, k.edge(a, b), range(floors), ground=base, fine=side in fine, slots=4.6 if side in fine else 7.7, bay=6 if side in fine else 7.7)
    corners(k, x0, x1, z0, z1, h)
    return h


def annexes(k):
    # Council annex. Its porch faces the forecourt in the east.
    h = annex(k, -61.6, -38.2, 25.4, 48.6, 4, -2.8, 'se')
    x, z = -47.4, 38.6
    ring(k, circle(x, z, 9.4, 28), circle(x, z+.2, 8.5, 28), h, h+3.6, WALL, 'a9b0aa', h+.5)
    ring(k, circle(x+.8, z+1.7, 5.3, 24), circle(x+.8, z+1.7, 4.8, 24), h+.4, h+4.4, TRIM)
    k.mass(k.s, '5f8074', circle(x+.8, z+1.7, 4.85, 24), h+.4, h+3.8)
    n, x, lo = 10, -37.6, 1
    bow = [(x+3.6*sin(pi*i/n)**.6, 29+15*i/n) for i in range(n+1)]
    k.mass(k.s, '6f9384', [(x, 29), *bow[1:-1], (x, 44)], lo, lo+.35)
    for a, b in zip(bow, bow[1:]):
        f = k.edge(b, a)
        f.ledge(k.s, 'd5d6d2', 0, f.width, lo-.1, lo+.45, .3)
    k.box(k.s, 'a9a292', x, x+3, 31, 42, BASE, -2.65)
    f = k.edge((x, 39.4), (x, 33.6))
    f.panel(k.l, '8f8a76', .3, 5.2, -2.6, .1, .22)
    for i in range(5):
        f.ledge(k.s, 'd3d6d4', .3+i*1.29, .06, -2.6, .1, .28)
    # Covered links at the west end.
    for x0, x1, z0, z1, top in ((-52, -39.4, Z1, 25.4, 6.4), (-61.5, -52.5, -33.4, Z0, 9.6)):
        k.box(k.g, STRIP[0], x0, x1, z0, z1, BASE, top)
        for b in (k.edge((x0, z0), (x0, z1)), k.edge((x1, z1), (x1, z0))):
            b.ledge(k.s, BASE_C, 0, b.width, BASE, -4, .2)
            for lo in ((-3.4, 1.4) if z0 > 0 else (-3.4, .4, 4.6)):
                ribbon(k, b, .1, b.width-.1, lo+.6, lo+3.4, 1.9)
                b.ledge(k.s, WALL, 0, b.width, lo+3.4, lo+4.4, .2)
            b.ledge(k.s, WALL, 0, b.width, top-.5, top+.35, .3)
        k.box(k.s, 'a9b3ae', x0, x1, z0, z1, top, top+.1)
        for i in range(5):
            x = x0+(x1-x0-.3)*i/4
            k.box(k.s, TRIM, x, x+.3, z0, z1, top+.1, top+.5)
    # North annex with stair towers on two sides.
    h = annex(k, -61.4, -39.1, -57.5, -33.5, 5, -8)
    for x0, x1, z0, z1 in ((-56, -52.6, -59.6, -55), (-49, -44.2, -59.6, -55), (-54.8, -43, -36, -31.8)):
        k.box(k.s, WALL, x0, x1, z0, z1, BASE, h+3)
        k.box(k.s, TRIM, x0-.15, x1+.15, z0-.15, z1+.15, h+3, h+3.3)
    solar(k, -60, -40.4, -46.5, -40, h+1.6, 4, 4)
    ring(k, circle(-46.4, -48.8, 2.7, 20), circle(-46.4, -48.8, 2.2, 20), h, h+2.8, 'eceeec', '6e7776', h+2)
    for x, z in ((-58, -50), (-52, -51), (-41.5, -44)):
        k.box(k.s, GREY, x, x+2.4, z, z+1.8, h, h+1.5)


if __name__ == '__main__':
    k = Kit('City hall', 1989, (.76, .6, .38))
    main_block(k)
    lobby(k)
    roof(k)
    annexes(k)
    k.save('siheung-city-hall')
