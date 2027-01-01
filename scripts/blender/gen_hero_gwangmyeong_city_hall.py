"""Gwangmyeong City Hall and the city council block north of it.

Metres, turned by meta.ry, front to the south. The wide low block, its sunk
roof yard with round corners, green glass roof, two oval shafts, three solar
decks, front porch and the brown roof deck of the council follow map outlines
and an aerial view. No street photo was found, so walls, storeys, windows and
doors are plain estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_siheung_city_hall import circle, ring, solar
from gen_hero_suwon_station import Kit, flat

WALL, TRIM, JOINT, ROOF, GREY, BASE_C = 'd3d0c6', 'e4e2da', 'aaa79d', 'dcdedb', '9da2a2', '9b978d'
GLASS, LIT, POST = ('46585f', '50646b', '3f5057', '5a6f75'), ('8a8778', '94907f'), 'd9dbd9'
GREEN = ('5d9583', '6aa18e', '558b7a', '73a897')
BASE, FL, G = -4, 4, .45
X0, X1, Z0, Z1, TOP, YARD = -33.4, 33.4, -18.8, 18.8, 12.6, 8.9


def panes(k, b, u0, u1, lo, hi, step=1.7, lit=.2, d=.04, tint=GLASS):
    n = max(1, round((u1-u0)/step))
    du = (u1-u0)/n
    for i in range(n):
        on = k.rng.random() < lit
        b.panel(k.l if on else k.g, k.rng.choice(LIT if on else tint), u0+i*du, du, lo, hi, d)
        if i:
            b.panel(k.s, POST, u0+i*du-.035, .07, lo, hi, d+.04)


def wall(k, b, floors, bay, top, base=G, skip=()):
    """Window bands between thin floor ledges and paired piers."""
    n = max(1, round((b.width-.9)/bay))
    du = (b.width-.9)/n
    b.ledge(k.s, BASE_C, 0, b.width, BASE, base+.12, .34)
    for f in range(floors):
        lo = base+f*FL
        for i in range(n):
            if f == 0 and i in skip:
                continue
            panes(k, b, i*du+.9, (i+1)*du, lo+1, lo+3)
            b.panel(k.s, POST, i*du+.9, du-.9, lo+2.38, lo+2.45, .09)
            b.ledge(k.s, WALL, i*du+.9, du-.9, lo+.1, lo+1, .22)
        up = lo+FL+.1 if f+1 < floors else top
        b.ledge(k.s, WALL, 0, b.width, lo+3, up, .3)
        b.ledge(k.s, TRIM, 0, b.width, lo+3, lo+3.16, .48)
    for f in range(floors):
        b.panel(k.s, JOINT, 0, b.width, base+f*FL+3.56, base+f*FL+3.59, .312)
    for i in range(n+1):
        for h in range(1, int((top-1-base)/1.33)):
            b.panel(k.s, JOINT, i*du, .9, base+h*1.33, base+h*1.33+.025, .372)
        b.ledge(k.s, WALL, i*du, .9, base+.1, top-.9, .36)
        b.panel(k.s, JOINT, i*du+.43, .04, base+.1, top-.95, .372)
    rim(k, b, top)


def rim(k, b, h, up=.9, out=.42, color=TRIM):
    p = [b.at(0, 0, out), b.at(b.width, 0, out), b.at(b.width, 0, -.25), b.at(0, 0, -.25)]
    k.mass(k.s, color, [(q[0], -q[1]) for q in p], h-.3, h+up)


def posts(k, x0, x1, z0, z1, top, out=.43, w=.5):
    for x in (x0-out, x1-w):
        for z in (z0-out, z1-w):
            k.box(k.s, WALL, x, x+w+out, z, z+w+out, BASE, top+.92, False)


def sides(x0, x1, z0, z1):
    return ((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))


def yard(x0, x1, z0, z1, r=4.2, n=5):
    """Outline with round corners, clockwise as seen on a north-up map."""
    p = []
    for x, z, a in ((x1-r, z1-r, 0), (x0+r, z1-r, pi/2), (x0+r, z0+r, pi), (x1-r, z0+r, 3*pi/2)):
        p += [(x+r*cos(a+pi/2*i/n), z+r*sin(a+pi/2*i/n)) for i in range(n+1)]
    return p


def main_block(k):
    hole = (-16.6, 15.6, -13.6, 8)
    k.box(k.g, GLASS[2], X0, X1, Z0, Z1, BASE, YARD)
    for q in ((X0, hole[0], Z0, Z1), (hole[1], X1, Z0, Z1), (hole[0], hole[1], Z0, hole[2]), (hole[0], hole[1], hole[3], Z1)):
        k.box(k.g, GLASS[2], *q, YARD, TOP-.02)
        flat(k, ROOF, *q, TOP)
    # Sunk yard. The corner pieces make its outline round.
    p = yard(*hole)
    flat(k, 'a9aea9', *hole, YARD+.02)
    for a, b in zip(p, p[1:]+p[:1]):
        w = k.edge(a, b)
        w.panel(k.s, WALL, 0, w.width, YARD, TOP+.45, .04)
        if w.width > 5:
            m = round(w.width/3)
            for i in range(m):
                panes(k, w, (i+.12)*w.width/m, (i+.88)*w.width/m, YARD+.9, YARD+2.7, 1.2, d=.07)
        for i in range(max(1, round(w.width/2))):
            w.ledge(k.s, 'c9cdcb', i*w.width/max(1, round(w.width/2)), .05, TOP+.45, TOP+1.15, -.05)
        w.ledge(k.s, 'c9cdcb', 0, w.width, TOP+1.15, TOP+1.2, -.05)
        k.edge(b, a).panel(k.s, TRIM, 0, w.width, TOP, TOP+.45, .3)
        o = [w.at(0, TOP+.45), w.at(w.width, TOP+.45), w.at(w.width, TOP+.45, -.3), w.at(0, TOP+.45, -.3)]
        k.s.face(TRIM, o)
    x0, x1, z0, z1 = hole
    for i, (cx, cz) in enumerate(((x1, z1), (x0, z1), (x0, z0), (x1, z0))):
        arc = p[i*6:i*6+6]
        for a, b in zip(arc, arc[1:]):
            k.s.face(ROOF, [(cx, -cz, TOP), (b[0], -b[1], TOP), (a[0], -a[1], TOP)])
    south, east, north, west = (k.edge(a, b) for a, b in sides(X0, X1, Z0, Z1))
    wall(k, south, 3, 6, TOP, skip=(5,))
    wall(k, north, 3, 6, TOP)
    wall(k, east, 3, 6.2, TOP)
    wall(k, west, 3, 6.2, TOP)
    posts(k, X0, X1, Z0, Z1, TOP)


def atrium(k):
    """Green glass roof over the hall, oval shafts and small plant."""
    x0, x1, z0, z1, lo, hi = -2.7, 9.4, -8.2, 7.4, TOP+.3, TOP+1.7
    k.box(k.s, WALL, x0, x1, z0, z1, YARD, lo)
    mid = (x0+x1)/2
    nz, nx = 8, 3
    for side in (-1, 1):
        e = x0 if side < 0 else x1
        for i in range(nz):
            for j in range(nx):
                a, b = z0+(z1-z0)*i/nz, z0+(z1-z0)*(i+1)/nz
                s, t = j/nx, (j+1)/nx
                P = lambda t, z: (e+(mid-e)*t, -z, lo+(hi-lo)*t)
                f = [P(s, b), P(t, b), P(t, a), P(s, a)]
                k.g.face(k.rng.choice(GREEN), f if side < 0 else f[::-1])
        for i in range(nz+1):
            z = min(z0+(z1-z0)*i/nz, z1-.09)
            f = [(e, -z-.09, lo+.05), (mid, -z-.09, hi+.05), (mid, -z, hi+.05), (e, -z, lo+.05)]
            k.s.face('c3d2ca', f if side < 0 else f[::-1])
        for j in range(1, nx):
            x, h = e+(mid-e)*j/nx, lo+(hi-lo)*j/nx
            f = [(x-.05, -z1, h+.05), (x+.05, -z1, h+.05), (x+.05, -z0, h+.05), (x-.05, -z0, h+.05)]
            k.s.face('c3d2ca', f)
    k.box(k.s, 'c3d2ca', mid-.08, mid+.08, z0, z1, hi, hi+.12, False)
    for z, s in ((z1, 1), (z0, -1)):
        f = [(x0, -z, lo), (x1, -z, lo), (mid, -z, hi)]
        k.g.face(GREEN[2], f if s > 0 else f[::-1])
    k.box(k.s, TRIM, x0-.3, x1+.3, z0-.3, z0, lo-.35, lo+.12)
    k.box(k.s, TRIM, x0-.3, x1+.3, z1, z1+.3, lo-.35, lo+.12)
    k.box(k.s, TRIM, x0-.3, x0, z0, z1, lo-.35, lo+.12)
    k.box(k.s, TRIM, x1, x1+.3, z0, z1, lo-.35, lo+.12)
    # Core west of the glass roof, between two oval shafts.
    k.box(k.s, '8f9a93', -9.8, -3.6, -3.6, 2.8, YARD, TOP+.9)
    k.box(k.g, GREEN[2], -9.4, -4, -3.2, 2.4, TOP+.9, TOP+1)
    for z in (-5.9, 5.3):
        ring(k, circle(-7.4, z, 3.5, 24, 1.75), circle(-7.4, z, 3.05, 24, 1.35), YARD, TOP+2.4, 'e8e9e4', '6f7776', TOP+1.2)
        for x in (-8.8, -6):
            k.mass(k.s, GREY, circle(x, z, .7, 10), TOP+1.2, TOP+1.9)
    # Two green roofed stair heads east of the glass roof.
    for z0, z1 in ((-7.6, -3.4), (3.4, 7.4)):
        k.box(k.s, WALL, 10.4, 15, z0, z1, YARD, TOP+1.2)
        q = [(10.1, -z1-.3, TOP+1.2), (15.3, -z1-.3, TOP+1.2), (15.3, -z0+.3, TOP+1.2), (10.1, -z0+.3, TOP+1.2)]
        m = [(10.1, -(z0+z1)/2, TOP+2.3), (15.3, -(z0+z1)/2, TOP+2.3)]
        k.s.face('7e9f74', [q[0], q[1], m[1], m[0]])
        k.s.face('6f9066', [q[2], q[3], m[0], m[1]])
        k.s.face(WALL, [q[1], q[2], m[1]])
        k.s.face(WALL, [q[3], q[0], m[0]])


def roof(k):
    solar(k, -30.4, -13.6, 6, 17.6, TOP+1.5, 4, 6, .7)
    solar(k, 15.6, 32.4, -17.8, -10.6, TOP+1.5, 4, 6, .7)
    solar(k, 17, 32.6, 6, 17.4, TOP+1.5, 4, 6, .7)
    solar(k, -8.6, 1.6, -17.8, -14, TOP+1.3, 2, 4, .5)
    # Raised pale roof pads, plant and a white wing wall.
    for x0, x1, z0, z1, h in ((2.6, 13.4, -17.8, -14.4, .5), (-22.6, -14.4, -17.6, -14.6, .35), (24.6, 31.6, -9.4, -6.2, 1.5), (26, 31.4, -5.2, -.6, 1.1), (-4.6, 7.4, 9.4, 16.4, .25), (-24, -18.4, -5, 3.4, .3)):
        k.box(k.s, 'cfd1cd', x0, x1, z0, z1, TOP, TOP+h)
    k.box(k.s, TRIM, 12.4, 20.4, 1, 1.4, TOP, TOP+2)
    for x, z, w, d, h in ((17, -7.6, 2.6, 1.6, 1.5), (20.4, -6, 1.8, 2.6, 1.8), (17.6, -3.6, 3, 1.4, 1.2), (22, -1.6, 2, 2, 1.4), (14.6, 10.4, 1.4, .8, 1), (17.4-3, 12.6, 1.4, .8, 1)):
        k.box(k.s, GREY, x, x+w, z, z+d, TOP+.15, TOP+h)
        k.box(k.g, '3a4245', x+.2, x+w-.2, z+.2, z+d-.2, TOP+h, TOP+h+.04)
    for x, z in ((-24.6, -8), (-12, 13), (24, 3)):
        k.mass(k.s, 'c9ccc9', circle(x, z, .45, 8), TOP, TOP+1.1)
    k.mass(k.s, 'dfe1de', circle(-23, -7, .09, 6), TOP, TOP+7, False)


def porch(k):
    """Flat porch in the middle of the front, with steps."""
    x0, x1, z1 = -2.4, 6, 25
    k.box(k.s, TRIM, x0, x1, Z1, z1, 3.55, 4.35)
    k.box(k.s, 'c9ccc8', x0+.4, x1-.4, Z1+.4, z1-.4, 4.35, 4.37)
    k.box(k.s, '9aa5a3', .2, 3.6, 20.6, 23.6, 4.36, 4.75)
    k.box(k.g, '6b8580', .4, 3.4, 20.8, 23.4, 4.75, 4.8)
    for x in (x0+.7, x1-.7):
        for z in (20.6, z1-.7):
            k.box(k.s, WALL, x-.35, x+.35, z-.35, z+.35, BASE, 3.55)
            k.box(k.s, BASE_C, x-.43, x+.43, z-.43, z+.43, BASE, 1)
    for i in range(3):
        k.box(k.s, 'c0bcb1' if i % 2 else 'b1ada2', x0-.2-.35*i, x1+.2+.35*i, Z1, z1+.35*i, BASE, G-.15*i)
    for x in (.2, 1.8, 3.4):
        for z in (20.8, 23.2):
            k.box(k.l, 'efe3c8', x-.35, x+.35, z-.35, z+.35, 3.48, 3.55)
    b = k.edge((-.65, Z1), (4.9, Z1))
    b.panel(k.g, GLASS[2], 0, b.width, G, 3.55, .05)
    for i in range(4):
        u = i*b.width/4
        b.panel(k.l, '8f8a76', u+.08, b.width/4-.16, G+.05, 2.6, .08)
        b.ledge(k.s, 'd3d6d4', u+(1.1 if i % 2 == 0 else .18), .05, 1.1, 2, .2)
        b.ledge(k.s, POST, u, .08, G, 3.5, .14)
    b.ledge(k.s, POST, 0, b.width, 2.6, 2.7, .16)


def council(k):
    x0, x1, z0, z1, top = -33, -9.1, -55.5, -32.3, 14.9
    global FL
    keep, FL = FL, 3.6
    k.box(k.g, GLASS[1], x0, x1, z0, z1, BASE, top-.02)
    flat(k, 'c9cbc7', x0, x1, z0, z1, top)
    for i, (a, b) in enumerate(sides(x0, x1, z0, z1)):
        wall(k, k.edge(a, b), 4, 5.8, top, skip=(1,) if i == 0 else ())
    posts(k, x0, x1, z0, z1, top)
    FL = keep
    # Brown deck on the roof, plant in the strip beside it.
    k.box(k.s, 'a5744f', -27.4, x1+.5, z0+1.6, z1-1.6, top, top+.25)
    for i in range(1, 12):
        x = -27.4+i*1.56
        flat(k, '94674a', x-.04, x+.04, z0+1.6, z1-1.6, top+.27)
    for i in range(5):
        z = z0+2.6+i*3.9
        k.box(k.s, GREY, -31.8, -30, z, z+2.2, top+.1, top+1.5)
        k.box(k.g, '3a4245', -31.6, -30.2, z+.2, z+2, top+1.5, top+1.54)
    k.box(k.s, WALL, -13.6, -9.6, z0+.3, z0+4.4, top, top+2.6)
    b = k.edge((-26.6, z1), (-22, z1))
    b.panel(k.l, '8f8a76', .1, b.width-.2, G, 2.6, .08)
    for i in range(4):
        b.ledge(k.s, POST, i*b.width/3-.03 if i else 0, .07, G, 3, .14)
    k.box(k.s, TRIM, -27.6, -21, z1, z1+2.6, 3.1, 3.5)
    k.box(k.s, 'b1ada2', -27.6, -21, z1, z1+2.6, BASE, .3)


if __name__ == '__main__':
    k = Kit('City hall', 1996, (.76, .6, .38))
    main_block(k)
    atrium(k)
    roof(k)
    porch(k)
    council(k)
    k.save('gwangmyeong-city-hall')
