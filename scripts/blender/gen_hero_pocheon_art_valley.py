"""Pocheon Art Valley astronomy museum: metal screen wall and geodesic dome.

Metres, x east and z south, the entrance faces west and its floor is 0.
The screen wall with its long opening, the planet discs, the blue portals and
the pale dome follow a public tourism photo. The plan follows an aerial view.
The hill rises to the east, so the two rear wings sit higher. Storey heights,
the rear walls and the lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

METAL = ['b3bbc2', 'b9c1c7', 'adb5bc', 'bdc4c9']
JOINT, EDGE, BLUE, INK, STEP, ROOF = '6b7378', 'b9bec1', '2c3f8c', '2b3036', 'a8a49b', 'b4b3ab'
BASE, TOP = -7, 12.3
X0, X1, Z0, Z1 = -17.7, -16.5, -22.8, 17.5
AXIS = -2.8
HALL = [(-14.4, -17), (-.5, -20.3), (.3, -15), (2.3, -10.3), (4, -3.7), (3.3, 2.3), (.5, 12.9), (-14.4, 12.2)]


def panels(k, bay, u0, u1, lo, hi, w=1.0, rise=1.72):
    """Metal panels with dark open joints."""
    n, m = max(1, round((u1-u0)/w)), max(1, round((hi-lo)/rise))
    du, dh = (u1-u0)/n, (hi-lo)/m
    for r in range(m):
        for c in range(n):
            bay.panel(k.s, k.rng.choice(METAL), u0+c*du, du, lo+r*dh, lo+(r+1)*dh, .01)
    for r in range(1, m):
        bay.panel(k.s, JOINT, u0, u1-u0, lo+r*dh-.022, lo+r*dh+.022, .018)
    for c in range(1, n):
        bay.panel(k.s, JOINT, u0+c*du-.022, .044, lo, hi, .018)


def disc(k, bay, u, h, r, n, teeth):
    """Planet disc held off the wall, with square teeth around the rim."""
    pts = [(u+r*cos(2*pi*i/n), h+r*sin(2*pi*i/n)) for i in range(n)]
    k.s.face('b6bbbd', [bay.at(a, b, .62) for a, b in pts])
    for (a, b), (c, d) in zip(pts, pts[1:]+pts[:1]):
        k.s.face('858d92', [bay.at(a, b, .05), bay.at(c, d, .05), bay.at(c, d, .62), bay.at(a, b, .62)])
    for a, b, w, t in ((u-r+.05, h-.02, 2*r-.1, .04), (u-.02, h-r+.05, .04, 2*r-.1)):
        bay.panel(k.s, JOINT, a, w, b, b+t, .63)
    for i in range(teeth):
        q = 2*pi*i/teeth
        a, b, s = u+(r+.09)*cos(q), h+(r+.09)*sin(q), .1
        bay.ledge(k.s, EDGE, a-s, 2*s, b-s, b+s, .5)


def ball(k, x, y, h, r, color, n=10, m=6):
    """Small steel sphere."""
    ring = [[(x+r*sin(pi*j/m)*cos(2*pi*i/n), y+r*sin(pi*j/m)*sin(2*pi*i/n), h-r*cos(pi*j/m)) for i in range(n)] for j in range(m+1)]
    for j in range(m):
        for i in range(n):
            a, b, c, d = ring[j][i-1], ring[j][i], ring[j+1][i], ring[j+1][i-1]
            k.s.face(color, [a, c, d] if j == 0 else [a, b, c] if j == m-1 else [a, b, c, d])


def rod(k, bay, pts):
    for (a, b), (c, d) in zip(pts, pts[1:]):
        t = .035
        k.s.face(JOINT, [bay.at(a, b-t, .16), bay.at(c, d-t, .16), bay.at(c, d+t, .16), bay.at(a, b+t, .16)])
        k.s.face(JOINT, [bay.at(a, b+t, .16), bay.at(c, d+t, .16), bay.at(c, d+t, .1), bay.at(a, b+t, .1)])
        for u, h in ((a, b), (c, d)):
            bay.ledge(k.s, EDGE, u-.06, .12, h-.06, h+.06, .2)


def doors(k, bay, u, w, lo, leaves):
    bay.panel(k.g, INK, u-w/2, w, lo, lo+3.2, .05)
    du = w/leaves
    for i in range(leaves):
        a = u-w/2+i*du
        bay.panel(k.l, '8a8f86', a+.09, du-.18, lo+.12, lo+2.35, .08)
        bay.panel(k.g, '40525a', a+.09, du-.18, lo+2.5, lo+3.1, .08)
        for h, t in ((lo, .12), (lo+2.35, .15), (lo+3.1, .1)):
            bay.ledge(k.s, 'c3c7c9', a, du, h, h+t, .13)
        for b in (a, a+du-.09):
            bay.ledge(k.s, 'c3c7c9', b, .09, lo, lo+3.2, .13)
        bay.ledge(k.s, 'dfe2e3', a+(du-.2 if i % 2 == 0 else .14), .05, lo+.9, lo+1.5, .2)


def screen(k):
    """Freestanding entrance wall. The sky and the dome show through the slot."""
    c = AXIS-Z0
    slot0, slot1, low, high = c-6.2, c+6.2, 9.65, 11.15
    n = Z1-Z0
    west, east = k.edge((X0, Z0), (X0, Z1)), k.edge((X1, Z1), (X1, Z0))
    for z0, z1, lo, hi in ((Z0, Z1, BASE, low), (Z0, Z0+slot0, low, high), (Z0+slot1, Z1, low, high), (Z0, Z1, high, TOP)):
        k.box(k.s, JOINT, X0, X1, z0, z1, lo, hi)
    rows = 5.62
    for bay, flip in ((west, False), (east, True)):
        a, b = (n-slot1, n-slot0) if flip else (slot0, slot1)
        lo = 9.45 if flip else .05
        panels(k, bay, 0, n, lo, low, 1.0, 1.6)
        panels(k, bay, 0, a, low, TOP, 1.0, 1.35)
        panels(k, bay, b, n, low, TOP, 1.0, 1.35)
        panels(k, bay, a, b, high, TOP, 1.0, 1.2)
    k.box(k.s, EDGE, X0-.12, X1+.12, Z0-.12, Z1+.12, TOP, TOP+.16)
    for a, h, r, teeth in ((0, 7.25, 2.05, 30), (-5.2, 8.1, .98, 22), (-9.3, 8.1, 1.05, 22)):
        disc(k, west, c+a, h, r, 28 if r > 2 else 18, teeth)
    for a, h in ((-9.4, 6.15), (-5.3, 6.15), (4.2, 8), (4.45, 6.3), (5.8, 8), (6.2, 6.3), (7.4, 8), (7.9, 6.3), (9, 8), (9.5, 6.3)):
        ball(k, X0-.36, -(Z0+c+a), h, .31, '9da2a5')
    rod(k, west, [(c-10.4, 8.9), (c-9.1, 9), (c-8.7, 9.9), (c-7.3, 10.3)])
    rod(k, west, [(c+7.2, 10.1), (c+8.3, 10.6), (c+9.5, 9.7), (c+10.8, 9.9)])
    for a in (-9.4, -5.3, 4.2, 5.8, 7.4, 9):
        west.ledge(k.s, JOINT, c+a-.02, .04, 6.3, 7.8, .1)
    for i in range(3):
        west.panel(k.s, 'e6d8b4', c-14.6+13.9*i+.5, .4, 5.2, 5.6, .06)
    # Blue portal, dark blank fascia, doors and steps.
    k.box(k.s, STEP, X0-2.6, X0, AXIS-3.4, AXIS+3.4, BASE, .6)
    for i in range(3):
        k.box(k.s, STEP, X0-2.6-.34*(i+1), X0-2.6-.34*i, AXIS-3.4, AXIS+3.4, BASE, .45-.15*i)
    for u in (c-2.65, c+2.25):
        west.ledge(k.s, BLUE, u, .4, .6, 4, 1.15)
    west.ledge(k.s, BLUE, c-2.65, 5.3, 3.75, 4.15, 1.3)
    west.ledge(k.s, INK, c-2.72, 5.44, 4.15, 4.7, 1.36)
    west.panel(k.l, 'e8dcc0', c-2.2, 4.4, 3.68, 3.74, 1.16)
    doors(k, west, c, 4.4, .6, 4)
    for u in (c-10.3, c+10.3):
        west.ledge(k.s, BLUE, u-2.4, .35, 0, 3.6, .7)
        west.ledge(k.s, BLUE, u+2.05, .35, 0, 3.6, .7)
        west.ledge(k.s, BLUE, u-2.4, 4.8, 3.3, 3.75, .8)
        doors(k, west, u, 4, 0, 4)
    # Ramp with a steel rail on the south side of the steps.
    ramp = [(X0-1.5, AXIS+3.4), (X0, AXIS+3.4), (X0, AXIS+10.4), (X0-1.5, AXIS+10.4)]
    p = [(x, -z) for x, z in ramp]
    k.s.face(STEP, [(*p[0], .6), (*p[3], .03), (*p[2], .03), (*p[1], .6)])
    k.s.face('98948b', [(*p[0], BASE), (*p[3], BASE), (*p[3], .03), (*p[0], .6)])
    for i in range(6):
        z = AXIS+3.5+i*1.35
        h = .6*(1-(z-AXIS-3.4)/7)
        k.box(k.s, 'c3c7c9', X0-1.47, X0-1.42, z-.025, z+.025, h-.1, h+.9)
    k.s.face('c3c7c9', [(X0-1.5, -(AXIS+3.4), 1.45), (X0-1.5, -(AXIS+10.4), .86), (X0-1.5, -(AXIS+10.4), .94), (X0-1.5, -(AXIS+3.4), 1.53)])
    k.s.face('c3c7c9', [(X0-1.5, -(AXIS+3.4), 1.53), (X0-1.5, -(AXIS+10.4), .94), (X0-1.42, -(AXIS+10.4), .94), (X0-1.42, -(AXIS+3.4), 1.53)])


def body(k):
    """Exhibition hall behind the screen, with the drum and the dome on it."""
    k.box(k.s, 'a7abab', X1, -14.4, -18, 13.4, BASE, 9)
    for b in k.mass(k.s, 'a2a6a6', HALL, BASE, 9.2):
        if b.width > 3:
            panels(k, b, 0, b.width, 0, 9.1, 2, 1.8)
            b.ledge(k.s, EDGE, 0, b.width, 9.1, 9.55, .1)
    x, z, r = -9.1, AXIS, 8
    n = 28
    drum = [(x+7*cos(2*pi*i/n), z+7*sin(2*pi*i/n)) for i in range(n)]
    k.mass(k.s, '8e8f8b', drum, 9.2, 11.4)
    # The dome is a little more than a half sphere of triangular panels.
    m, centre = 8, 11.2
    rows = [(-.16+(pi/2+.16)*j/m) for j in range(m+1)]
    at = lambda i, j: (x+r*cos(rows[j])*cos(2*pi*(i+.5*(j % 2))/n), -z+r*cos(rows[j])*sin(2*pi*(i+.5*(j % 2))/n), centre+r*sin(rows[j]))
    tones = ['d6d8d6', 'cdd0cf', 'dcdedb', 'c6cac9', 'd1d4d2']
    for j in range(m):
        for i in range(n):
            o = j % 2
            a, b, c, d = at(i, j), at(i+1, j), at(i+o, j+1), at(i+o+1, j+1)
            tri = [[a, b, c], [b, d, c]] if not o else [[a, b, c], [b, d, c]]
            if j == m-1:
                tri = [[a, b, (x, -z, centre+r)]]
            for t in tri:
                k.s.face(k.rng.choice(tones), t)
    k.s.face('7c7f7d', [at(i, 0) for i in reversed(range(n))])
    # Plant and hatches on the flat roof.
    for a, b, w, d, h in ((-4, 7.5, 2.4, 1.6, 1.3), (-8, 9.4, 1.3, 1.3, .8), (-1.8, -16.6, 1.6, 1.4, .9)):
        k.box(k.s, 'c5c8c6', a, a+w, b, b+d, 9.2, 9.2+h)
        k.box(k.s, INK, a+.15, a+w-.15, b+.15, b+d-.15, 9.2+h, 9.26+h)


def wings(k):
    """North gable wing and the south wing with a glazed ridge roof."""
    p = [(-.5, -20.3), (20.3, -25), (21.7, -17), (2.1, -11.4)]
    for b in k.mass(k.s, 'b4baba', p, BASE, 13.6):
        panels(k, b, 0, b.width, 8.2, 13.5, 1.9, 1.75)
    q = [(x, -z) for x, z in p]
    mid = lambda a, b: ((a[0]+b[0])/2, (a[1]+b[1])/2)
    w, e = mid(q[0], q[3]), mid(q[1], q[2])
    lo, hi = 13.6, 15.8
    k.s.face('c4c8c9', [(*e, hi), (*q[1], lo), (*q[0], lo), (*w, hi)])
    k.s.face('dddfdc', [(*q[3], lo), (*q[2], lo), (*e, hi), (*w, hi)])
    k.s.face('b4b8b8', [(*q[0], lo), (*q[3], lo), (*w, hi)])
    k.s.face('b4b8b8', [(*q[2], lo), (*q[1], lo), (*e, hi)])
    for i in range(1, 14):
        t = i/14
        a = tuple(q[3][j]+(q[2][j]-q[3][j])*t for j in (0, 1))
        b = tuple(w[j]+(e[j]-w[j])*t for j in (0, 1))
        k.s.face('b7bbba', [(*a, lo+.03), (a[0]+.09, a[1], lo+.03), (b[0]+.09, b[1], hi+.03), (*b, hi+.03)])
    south = [(3, 4.2), (20.5, 4.7), (20, 14.4), (1, 13)]
    faces = k.mass(k.s, 'b4baba', south, BASE, 13.2)
    for b in faces:
        panels(k, b, 0, b.width, 8, 11, 1.9, 1.5)
        k.glazing(b, .4, b.width-.4, 11.1, 13, max(2, round(b.width/1.9)), 1, .3)
        b.ledge(k.s, 'dfe0dc', 0, b.width, 13, 13.4, .2)
    s = [(x, -z) for x, z in south]
    w, e = mid(s[0], s[3]), mid(s[1], s[2])
    lo, hi = 13.35, 14.9
    k.s.face('99a0a3', [(*s[2], lo), (*s[1], lo), (*e, hi)])
    k.s.face('99a0a3', [(*s[0], lo), (*s[3], lo), (*w, hi)])
    for a, b, flip in ((s[3], s[2], 0), (s[0], s[1], 1)):
        n = 9
        for i in range(n):
            pt = lambda t, c, d: tuple(c[j]+(d[j]-c[j])*t for j in (0, 1))
            quad = [(*pt(i/n, a, b), lo), (*pt((i+1)/n, a, b), lo), (*pt((i+1)/n, w, e), hi), (*pt(i/n, w, e), hi)]
            k.g.face(k.rng.choice(['56636b', '4c5a63', '606d74']), quad[::-1] if flip else quad)
            bar = [(*pt(i/n, a, b), lo+.05), (*pt(i/n+.008, a, b), lo+.05), (*pt(i/n+.008, w, e), hi+.05), (*pt(i/n, w, e), hi+.05)]
            k.s.face('d9dbd8', bar[::-1] if flip else bar)
    k.s.face('ecedea', [(w[0], w[1]-.25, hi+.08), (e[0], e[1]-.25, hi+.08), (e[0], e[1]+.25, hi+.08), (w[0], w[1]+.25, hi+.08)])
    # Rear windows look into the terrace between the wings.
    court = k.edge((4, -3.7), (2.3, -10.3))
    k.glazing(court, .5, court.width-.5, 5.4, 8.6, 4, 2, .4, depth=.12)


if __name__ == '__main__':
    k = Kit('Astronomy museum', 2014, (.8, .62, .36))
    screen(k)
    body(k)
    wings(k)
    k.save('pocheon-art-valley')
