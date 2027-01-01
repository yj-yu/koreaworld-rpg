"""Gunpo City Hall: terraced four storey front, portico, hall and round wing.

Metres, turned by meta.ry, front with the portico to local south. The top
window band over a deep recess with round columns, stepped balcony bands,
blind left end, stone tile joints, roof house with a clock and the portico
follow a street photo. Plan, solar decks, green roofs, skylight strips, the
dark hall roof and the round ended wing follow map outlines and an aerial
view. Back walls, hall walls, levels and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gwangmyeong_city_hall import panes, rim, sides
from gen_hero_siheung_city_hall import circle, solar
from gen_hero_suwon_station import Kit, flat

STONE, TRIM, JOINT, ROOF, GREEN, GREY, FOOT = 'cfc8b8', 'ddd7c9', 'a59e8f', 'bdbbb2', '5f9a68', '9da2a2', 'a19a8b'
TINT = ('4a5d5c', '566a68', '435453', '61746f')
BASE, G, TOP = -4, 2.2, 23
SHIFT = (14.5, 15)      # local point that becomes the origin


def tiles(k, b, u0, u1, lo, hi, d=.012, step=1.35, cols=2.7):
    """Joint lines of the stone tiles."""
    for i in range(1, int((hi-lo)/step+.2)):
        b.panel(k.s, JOINT, u0, u1-u0, lo+i*step, lo+i*step+.03, d)
    n = max(1, round((u1-u0)/cols))
    for i in range(1, n):
        b.panel(k.s, JOINT, u0+i*(u1-u0)/n, .03, lo, hi, d)


def plain(k, b, levels, u0=0, u1=None, bay=6.3, h=1.7, lit=.18):
    """Window bands on a plain tiled wall."""
    u1 = b.width if u1 is None else u1
    n = max(1, round((u1-u0)/bay))
    du = (u1-u0)/n
    for lo in levels:
        for i in range(n):
            panes(k, b, u0+i*du+.6, u0+(i+1)*du-.6, lo, lo+h, 1.7, lit, .03, TINT)
        b.ledge(k.s, TRIM, u0+.3, u1-u0-.6, lo-.16, lo, .16)
        b.ledge(k.s, TRIM, u0+.3, u1-u0-.6, lo+h, lo+h+.12, .12)


def front(k):
    """Terraced front, u measured from the blind left end."""
    x0, x1 = -49.7, 27.3
    z = 14.5
    k.box(k.s, STONE, x0, -45.8, 10.5, z, BASE, TOP)                  # blind end
    k.box(k.s, STONE, x0, x1, 10.5, z-.25, 17.2, 18.45)
    k.box(k.s, STONE, -45.8, x1, 10.5, z-.25, 20.15, TOP)
    k.box(k.g, TINT[2], -45.8, x1, 10.5, z-.4, 18.45, 20.15)
    k.box(k.s, STONE, x1-1.9, x1, 10.5, z-.6, BASE, 17.2)
    f = k.edge((x0, z), (x1, z))
    top = k.edge((-45.8, z-.4), (x1, z-.4))
    panes(k, top, .1, top.width-.1, 18.45, 20.15, 1.5, .16, .02, TINT)
    f.panel(k.s, STONE, 3.9, 73.1, 20.15, TOP, -.02)
    f.ledge(k.s, TRIM, 3.9, 73.1, 17.05, 17.3, .12)
    f.ledge(k.s, TRIM, 3.9, 73.1, 18.3, 18.45, .1)
    tiles(k, f, .1, 3.9, G, TOP-.3, step=1.4, cols=1.9)
    for h in (20.95, 21.75, 22.4):
        f.panel(k.s, JOINT, 3.9, 73.1, h, h+.03, .02)
    for i in range(1, 27):
        f.panel(k.s, JOINT, 3.9+i*2.7, .03, 20.3, 22.9, .02)
        f.panel(k.s, JOINT, 3.9+i*2.7, .03, 17.3, 18.3, .012-.25)
    # Recessed walls and stepped balcony bands.
    wall = k.edge((-45.8, 11), (x1-1.9, 11))
    for a, c in ((-45.8, -45.75), (x1-1.95, x1-1.9)):
        k.box(k.s, STONE, a, c, 11, 13.6, BASE, 17.2)
    k.box(k.s, STONE, -45.8, x1-1.9, 10.5, 11, BASE, 17.2)
    cols = [-38.1+i*6.3 for i in range(10)]
    for lo, hi in ((14.4, 16), (10.3, 12.1), (5.9, 7.5)):
        for a, c in zip([-45.8]+cols, cols+[x1-1.9]):
            if lo > 6 or not (-22 < a < -6):
                panes(k, wall, a+45.8+.45, c+45.8-.45, lo, hi, 1.45, .2, .05, TINT)
                wall.panel(k.s, 'd9dbd9', a+45.8+.45, c-a-.9, hi-.5, hi-.44, .1)
    for a, c, lo, hi, d in ((-41.8, 23.4, 12.55, 14.15, 13.9), (-36.8, 19.6, 8.2, 10.1, 13.6)):
        k.box(k.s, STONE, a, c, 11, d, lo, hi)
        b = k.edge((a, d), (c, d))
        tiles(k, b, 0, c-a, lo, hi, step=.8, cols=3.15)
        b.ledge(k.s, TRIM, 0, c-a, hi-.12, hi+.02, .08)
        b.ledge(k.s, TRIM, 0, c-a, lo, lo+.12, .06)
    # Hand rail of the upper balcony.
    r = k.edge((-41.6, 13.8), (23.2, 13.8))
    for h in (14.5, 14.95):
        r.ledge(k.s, 'c9ccca', 0, r.width, h, h+.06, .05)
    for i in range(33):
        r.ledge(k.s, 'c9ccca', min(i*2.02, r.width-.06), .06, 14.15, 14.95, .05)
    for x in cols:
        k.mass(k.s, TRIM, circle(x, 13.5, .5, 14), BASE, 17.2, False)
    # Planted bank before the ground floor.
    for a, c in ((-45, -22.6), (-2.2, 24)):
        k.box(k.s, '8f8a74', a, c, 14.7, 17.2, BASE, G-.5)
        k.box(k.s, '66734c', a+.3, c-.3, 15, 16.9, G-.5, G+.35)
    k.box(k.s, FOOT, -45.8, x1-1.9, 11, 14.3, BASE, G-.06)


def body(k):
    """Slab behind the front with lower rooms and stair towers at the back."""
    k.box(k.s, STONE, -49.7, 27.3, -4, 10.6, BASE, TOP-.8)
    k.box(k.s, STONE, -49.6, 27.2, 10.6, 14.2, 21, TOP-.8)
    flat(k, GREEN, -49.6, 27.2, -3.9, 14.2, TOP-.76)
    for a, c in ((-41.3, 12.6),):
        k.box(k.s, STONE, a, c, -16.7, -4, BASE, 15.6)
        flat(k, '6c7a70', a, c, -16.7, -4, 15.62)
    k.mass(k.s, STONE, [(12.6, -4), (22.3, -4), (22.3, -11.8), (12.6, -16.7)], BASE, 11.6)
    k.box(k.s, STONE, -20, -6, -19.8, -16.7, BASE, 11.6)
    # Stair towers with green roofs.
    for x0, x1, z0, z1 in ((-49.9, -41.2, -10.5, -3), (20, 27.5, -8.6, -1.2)):
        k.box(k.s, STONE, x0, x1, z0, z1, BASE, TOP+1.6)
        flat(k, GREEN, x0+.3, x1-.3, z0+.3, z1-.3, TOP+1.62)
        for i, (a, b) in enumerate(sides(x0, x1, z0, z1)):
            e = k.edge(a, b)
            rim(k, e, TOP+1.6, .5, .12, TRIM)
            tiles(k, e, 0, e.width, G, TOP+1.2, step=2.8, cols=3.6)
            if i == 2:
                for lo in (5, 9.2, 13.4, 17.6):
                    panes(k, e, e.width/2-1, e.width/2+1, lo, lo+2.6, 1, .5, .03, TINT)
    for a, b, u0, u1, lv in (((12.6, -16.7), (-6, -16.7), 0, 18.6, (4, 8.2, 12.4)), ((-20, -16.7), (-41.3, -16.7), 0, 21.3, (4, 8.2, 12.4)),
                             ((-6, -19.8), (-20, -19.8), 0, 14, (4, 8.2)), ((22.3, -11.8), (12.6, -16.7), 0, 10.8, (4, 8.2)),
                             ((12.6, -4), (-41.3, -4), 0, 53.9, (18.4,))):
        plain(k, k.edge(a, b), lv, u0, u1)
    for a, b, h in (((12.6, -16.7), (-41.3, -16.7), 15.6), ((27.3, 14.2), (27.3, -1.2), TOP-.8), ((20, -4), (-41.3, -4), TOP-.8), ((-49.7, -3), (-49.7, 14.5), TOP-.8)):
        rim(k, k.edge(a, b), h, .8, .14, TRIM)
    for a, b in (((27.3, 11), (27.3, -1.2)), ((-49.7, -3), (-49.7, 14.5))):
        e = k.edge(a, b)
        e.panel(k.s, STONE, 0, e.width, 11.1, TOP-.8, .008)
        tiles(k, e, 0, e.width, G, TOP-1, .02, 1.4, 3)
        for lo in (6, 10.2, 14.4, 18.5):
            panes(k, e, e.width/2-1.6, e.width/2+1.6, lo, lo+1.6, 1.6, .3, .03, TINT)
    f = k.edge((-49.7, 14), (27.3, 14))
    k.box(k.s, TRIM, -49.7, 27.3, 12.6, 12.9, TOP-.8, TOP)
    # Long skylight strips over the lower rooms.
    for x0, x1 in ((-39.5, -23), (2, 17.5)):
        k.box(k.s, 'd7d8d2', x0, x1, -6.4, -4.2, TOP-.8 if x0 > 9 else 15.6, 16.6)
        a = [(x0, 7.4, 16.6), (x1, 7.4, 16.6), (x1, 4.1, 18), (x0, 4.1, 18)]
        k.s.face('e9e9e4', a[::-1])
        k.s.face('cfd0ca', [(x0, 4.1, 16.6), (x1, 4.1, 16.6), (x1, 7.4, 16.6), (x0, 7.4, 16.6)])


def roof(k):
    h = TOP+.4
    solar(k, -48.6, -33, -2, 11.4, h, 6, 5, .5)
    solar(k, -31.5, 9, 6.8, 11.6, h, 2, 13, .5)
    solar(k, 10.6, 26.4, -.4, 11.4, h, 5, 5, .5)
    # Roof house: front block with the clock, open yard, green roof behind.
    x0, x1, t = -18.8, -.4, 27.6
    k.box(k.s, STONE, x0, x1, 1.2, 5.4, TOP-.8, t)
    k.box(k.s, STONE, x0, x1, -13, -4.4, 15.6, t-.5)
    flat(k, GREEN, x0+.3, x1-.3, -12.7, -4.7, t-.48)
    for x in (x0, x1-.4):
        k.box(k.s, STONE, x, x+.4, -4.4, 1.2, TOP-.8, t-.5)
    f = k.edge((x0, 5.4), (x1, 5.4))
    tiles(k, f, 0, f.width, TOP, t, step=.9, cols=1.6)
    for a, b in sides(x0, x1, 1.2, 5.4):
        rim(k, k.edge(a, b), t, .35, .1, TRIM)
    for a, b in sides(x0, x1, -13, -4.4):
        rim(k, k.edge(a, b), t-.5, .4, .1, TRIM)
    # Plain clock: twelve marks and two hands.
    c, y = f.width/2, 25.55
    for i in range(12):
        a, s = i*pi/6, .16 if i % 3 else .24
        f.ledge(k.s, '55564f', c+1.45*sin(a)-s/2, s, y+1.45*cos(a)-s/2, y+1.45*cos(a)+s/2, .08)
    for a, r, w in ((-.9, .85, .1), (2.4, 1.2, .07)):
        dx, dy = sin(a), cos(a)
        k.s.face('3c3d39', [f.at(c+p*dx+q*dy, y+p*dy-q*dx, .1) for p, q in ((0, w), (0, -w), (r, -w), (r, w))][::-1])
        k.s.face('3c3d39', [f.at(c+p*dx+q*dy, y+p*dy-q*dx, .1) for p, q in ((0, w), (0, -w), (r, -w), (r, w))])
    for x, z, w, d, e in ((-28, -1, 3, 2, 1.8), (-23.6, 1, 2, 2.6, 1.4), (3, 0, 2.6, 2, 1.7), (6.6, 1.4, 1.8, 1.8, 1.3), (-12, -3, 5, 2.4, 2)):
        k.box(k.s, GREY, x, x+w, z, z+d, TOP-.8, TOP-.8+e)
    for x, z, e in ((-17.8, 2, 4.2), (-14.6, 3.4, 5.4), (-6.4, 2.4, 5.8), (-2, 3.8, 3.2)):
        k.mass(k.s, 'b9bcba', circle(x, z, .06, 5), t, t+e, False)
    for a in (-1, 1):
        k.box(k.s, 'b9bcba', -14.6-.9, -14.6+.9, 3.37, 3.43, t+4.4+a*.3, t+4.46+a*.3)


def portico(k):
    """Three bay portico with paired piers, glass roof bays and steps."""
    x0, x1, z0, z1 = -21.6, -3, 14.3, 23.6
    n = 3
    w = (x1-x0-1.2)/n
    for i in range(n+1):
        x = x0+i*w
        k.box(k.s, STONE, x, x+1.2, z0-.4, z1, 6.6, 8.05)
        for z in (z1-1.2, z1-3):
            k.box(k.s, TRIM, x+.1, x+1.1, z, z+1, BASE, 6.6)
            k.box(k.s, FOOT, x, x+1.2, z-.1, z+1.1, BASE, G+.5)
        k.box(k.s, TRIM, x-.1, x+1.3, z1-.1, z1+.1, 6.75, 7.9)
        if i < n:
            k.box(k.s, STONE, x+1.2, x+w, z1-1.1, z1-.2, 6.9, 7.9)
            k.box(k.s, 'e2ded2', x+1.2, x+w, z0-.4, z1-1.1, 7.05, 7.2)
            m = 5
            for j in range(m):
                a, b = j/m, (j+1)/m
                P = lambda t, z: (x+1.2+(w-1.2)*t, -z, 7.5+.9*sin(pi*t))
                k.g.face('6f9180' if j % 2 else '7b9c8a', [P(a, z1-1.1), P(b, z1-1.1), P(b, z0-.4), P(a, z0-.4)])
            for z in (z0+2, z0+5):
                k.box(k.s, 'd5d9d2', x+1.2, x+w, z-.08, z+.08, 7.3, 8.5)
            for z in (16.4, 20):
                k.box(k.l, 'efe3c8', x+w/2+.2, x+w/2+1, z, z+.8, 6.98, 7.06)
    k.box(k.s, 'b9b2a2', x0-.6, x1+.6, 11, z1+1.6, BASE, G)
    for i in range(3):
        k.box(k.s, 'c4beb0' if i % 2 else 'afa899', x0+2, x1-2, z1, z1+1.98+.38*i, BASE, G-.15*(i+1))
    for a in (x0-.7, x1-2):
        k.box(k.s, TRIM, a, a+2.7, z1+1.5, z1+2.9, BASE, G+.3)
    # Low curved stone wall of the basin in front.
    k.mass(k.s, TRIM, circle(-12.3, 30.4, 5.2, 22, 2.6), BASE, G+.15)
    k.mass(k.g, '5b7478', circle(-12.3, 30.4, 4.6, 22, 2.1), G+.15, G+.17)
    d = k.edge((x0+1.2, 11), (x1-1.2, 11))
    k.box(k.g, TINT[2], x0+1.2, x1-1.2, 10.9, 11.05, G, 6.9)
    m = 12
    u = d.width/m
    for i in range(m):
        door = 4 <= i < 8
        lo = G+(2.6 if door else .3)
        panes(k, d, i*u, (i+1)*u, lo, 6.7, u, .35, .08, TINT)
        if door:
            d.panel(k.l, '8f8a76', i*u+.05, u-.1, G+.04, G+2.5, .09)
            d.ledge(k.s, 'd3d6d4', i*u+(u-.22 if i % 2 == 0 else .16), .05, G+.8, G+1.7, .2)
        d.ledge(k.s, 'cfd2d0', i*u, .07, G, 6.7, .15)
    d.ledge(k.s, 'cfd2d0', 0, d.width, G+2.5, G+2.6, .16)


def hall(k):
    """Large hall with a dark low hipped roof, and the round ended wing."""
    x0, x1, z0, z1, t = 34, 79, -1, 27.2, 13.6
    k.box(k.s, STONE, x0, x1, z0, z1, BASE, t)
    k.box(k.s, STONE, 37.6, x1, -12.2, z0, BASE, 9)
    flat(k, '8a5f4c', 37.8, x1-.2, -12, z0, 9.03)
    k.box(k.s, STONE, 27.3, 34, 0, 9.4, BASE, 11)
    flat(k, '7c857f', 27.3, 34, 0, 9.4, 11.03)
    for a, b in sides(x0, x1, z0, z1):
        rim(k, k.edge(a, b), t, .7, .3, TRIM)
    e, r = t+.15, t+1.9
    p = [(x0+.6, -z1+3, e), (x1-.6, -z1+3, e), (x1-.6, -z0-.6, e), (x0+.6, -z0-.6, e)]
    m = [(x0+12, -(z0+z1-2.4)/2, r), (x1-12, -(z0+z1-2.4)/2, r)]
    for c, f in (('5c5149', [p[0], p[1], m[1], m[0]]), ('544a43', [p[1], p[2], m[1]]), ('4d443e', [p[2], p[3], m[0], m[1]]), ('5a4f47', [p[3], p[0], m[0]])):
        k.s.face(c, f)
    # Lattice over the light strip along the west edge of the roof.
    k.box(k.g, '46554f', x0+.6, x1-.6, z1-2.8, z1-.5, t, t+.05)
    for i in range(16):
        x = x0+1+i*2.86
        k.box(k.s, TRIM, x, x+.35, z1-2.9, z1-.3, t+.05, t+.45)
    w = k.edge((x0+16.7, z1), (x1, z1))
    s = k.edge((x1, z1), (x1, z0))
    b = k.edge((x1, z0), (37.6, z0))
    for f in (w, s):
        n = round(f.width/5.6)
        for i in range(n+1):
            f.ledge(k.s, TRIM, i*(f.width-.8)/n, .8, BASE, t-.3, .35)
            if i < n:
                a = i*(f.width-.8)/n+1.3
                panes(k, f, a, a+f.width/n-1.9, 8.6, 11.8, 1.8, .2, .04, TINT)
                f.ledge(k.s, TRIM, a-.1, f.width/n-1.7, 8.4, 8.6, .2)
                panes(k, f, a, a+f.width/n-1.9, 1.6, 4.4, 1.8, .3, .04, TINT)
        tiles(k, f, 0, f.width, 1, t-.4, step=2.6, cols=99)
    plain(k, b, (10.2,), h=1.8)
    low = k.edge((x1, -12.2), (37.6, -12.2))
    rim(k, low, 9, .7, .2, TRIM)
    rim(k, k.edge((x1, z0), (x1, -12.2)), 9, .7, .2, TRIM)
    plain(k, low, (1.8, 5.6))
    # Wing with the round end.
    cx, cz, r, h = 41.7, 46.4, 9, 8.8
    end = [(cx+r*cos(pi*i/16), cz+r*sin(pi*i/16)) for i in range(17)]
    plan = [(cx+r, z1), *end, (cx-r, z1)]
    k.mass(k.s, STONE, plan, BASE, h)
    k.mass(k.s, 'c9c4b6', [(cx+r-.3, z1), *[(cx+(r-.3)*cos(pi*i/16), cz+(r-.3)*sin(pi*i/16)) for i in range(17)], (cx-r+.3, z1)], h, h+.03)
    for i, (a, b) in enumerate(zip(plan, plan[1:])):
        f = k.edge(b, a)
        rim(k, f, h, .7, .15, TRIM)
        f.ledge(k.s, FOOT, 0, f.width, BASE, 1, .12)
        if 0 < i < 17:
            for lo, hi in ((1.6, 4), (5.4, 7.6)):
                panes(k, f, .1, f.width-.1, lo, hi, 2, .3, .03, TINT)
                f.ledge(k.s, TRIM, 0, f.width, lo-.2, lo, .2)
            f.ledge(k.s, TRIM, 0, .14, 1, 7.7, .16)
        else:
            plain(k, f, (1.9, 5.5), .4, f.width-.4, 4.8, 2)
    k.box(k.s, TRIM, 38.4, 46, 35, 43, h, h+.9)
    k.box(k.g, '4c5f5a', 39, 45.4, 35.6, 42.4, h+.9, h+1)
    P = [(39.8, -41.6, h+1), (44.6, -41.6, h+1), (44.6, -36.4, h+1), (39.8, -36.4, h+1)]
    for i in range(4):
        k.g.face('6d837c' if i % 2 else '61766f', [P[i], P[(i+1) % 4], (42.2, -39, h+3)])
    for x, z, w_, d in ((36, 30, 3, 2), (45, 29.4, 2.4, 2.4), (36, 46, 2, 3)):
        k.box(k.s, GREY, x, x+w_, z, z+d, h, h+1.5)
    k.box(k.s, STONE, 33, 34, 9.4, 26, BASE, 8)


if __name__ == '__main__':
    k = Kit('City hall', 1994, (.76, .6, .38))
    front(k)
    body(k)
    roof(k)
    portico(k)
    hall(k)
    for m in (k.s, k.g, k.l):
        m.vertices = [(x-SHIFT[0], y+SHIFT[1], h) for x, y, h in m.vertices]
    k.save('gunpo-city-hall')
