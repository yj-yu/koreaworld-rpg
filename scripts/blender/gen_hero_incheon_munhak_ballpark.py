"""Munhak ballpark in Incheon. Metres, +z runs from home plate to centre field, turned 4 degrees.

Field edge, outer edge, the pleated white roof with its uneven front line, the
open green seats on the first base side and the long score board follow the
satellite picture. Heights, facade and lights are estimates. Stands, field and
street front come from the Suwon ballpark script.
"""
from math import cos, hypot, pi, radians, sin

import gen_hero_suwon_baseball_stadium as park
from gen_hero_suwon_station import Kit
from gyeonggi_stadium_kit import Placed

TURN = radians(4)
OUTER = [(116.4, -44.5), (95.5, -85.6), (70.8, -110.3), (43.4, -123), (13.2, -125.7), (-19.8, -120.2), (-50, -96.6), (-69.2, -74.7), (-93.9, -29.1),
         (-97, -3.3), (-93.9, 35.1), (-80.2, 62.6), (-55.4, 87.3), (-22.5, 97), (18.7, 98), (54.4, 92), (84.5, 70.8), (98.3, 35.1), (101, 2.2)]
INNER = [(35.1, -41.7), (13.2, -69.2), (2.2, -75.8), (-14.3, -76.9), (-24.2, -66.4), (-58.2, -14.3), (-69.2, 2.2), (-63.7, 24.2), (-47.2, 43.4),
         (-22.5, 54.4), (-.5, 57.1), (24.2, 51.6), (46.1, 35.1), (59.8, 13.2), (64.2, -4.4)]
HOME = (-8.8, -65.9)


def local(p):
    """Map point (x east, z south) in the frame of the field."""
    x, y = p[0], -p[1]
    return x*cos(TURN)+y*sin(TURN), -(-x*sin(TURN)+y*cos(TURN))


def world(p):
    x, y = p[0], -p[1]
    return x*cos(TURN)-y*sin(TURN), -(x*sin(TURN)+y*cos(TURN))


park.OUTER, park.INNER, park.HOME = [local(p) for p in OUTER], [local(p) for p in INNER], local(HOME)
park.F = F = 10.2
park.POLE, park.COVER = 75, 75
park.RED[:] = ['7da392', '739988', '88ad9c']
park.TABLE[:] = ['4d5c73', '55657d']
SWAP = {'7d3233': '2f4a63', '8c3a39': '9b3238', '5a3a38': '4a4f57'}
# front edge of the roof: share of the stand depth by angle from home, west to east
FRONT = [(-75, .1), (-40, .16), (0, .28), (35, .4), (75, .5)]


def front(a):
    for (a0, t0), (a1, t1) in zip(FRONT, FRONT[1:]):
        if a <= a1:
            return t0+(t1-t0)*(a-a0)/(a1-a0)
    return FRONT[-1][1]


def roof(k):
    """Folded white sheets between steel trusses, ridge in the middle of each bay."""
    P = lambda a, t, h: (park.ring(a, t)[0], -park.ring(a, t)[1], h)
    n, H = 30, lambda u: F+29-4.6*u**1.6
    for i in range(n):
        a, b = -75+150*i/n, -75+150*(i+1)/n
        m = (a+b)/2
        row = lambda x, up: [P(x, front(x)+(1.05-front(x))*u, H(u)+up) for u in (0, .3, .65, 1)]
        A, M, B = row(a, 0), row(m, 1.7), row(b, 0)
        for j in range(3):
            k.s.face('f3f4f2', [M[j], A[j], A[j+1], M[j+1]])
            k.s.face('dfe3e4', [B[j], M[j], M[j+1], B[j+1]])
        k.s.face('b4b9bb', [A[0], B[0], B[3], A[3]])
        k.s.face('e8eae8', [A[0], M[0], B[0]][::-1])
        k.s.face('e8eae8', [A[3], M[3], B[3]])
        # truss below the fold and its raking column
        (x0, z0), (x1, z1) = park.ring(a, .97), park.ring(a, front(a)+.03)
        d = hypot(x1-x0, z1-z0)
        nx, nz = -(z1-z0)/d*.17, (x1-x0)/d*.17
        for s in (1, -1):
            q = [(x0+s*nx, -(z0+s*nz), F+21), (x1+s*nx, -(z1+s*nz), F+28), (x1+s*nx, -(z1+s*nz), F+28.8), (x0+s*nx, -(z0+s*nz), F+24.4)]
            k.s.face('c9ced0', q if s > 0 else q[::-1])
        if i % 2:
            x, z = park.ring(m, front(m)+.06)
            k.box(k.l, 'f1ead6', x-.8, x+.8, z-.3, z+.3, F+28.2, F+28.5)


def dugouts(k):
    hx, hz = park.HOME
    for s in (-1, 1):
        a, b = (hx+s*15.5, hz+8), (hx+s*29.5, hz+23.5)
        c, d = (b[0]+s*3, b[1]-2.8), (a[0]+s*3, a[1]-2.8)
        k.mass(k.s, 'ebebe7', [a, b, c, d], F+2.5, F+2.9)
        k.mass(k.s, '4b5358', [a, b, c, d], F, F+2.5, False)


def board(k):
    """Long screen on columns behind centre field."""
    x0, x1, z = -21, 45, 88.5
    k.box(k.s, park.DARK, x0, x1, z, z+2.4, F+8, F+24)
    bay = k.edge((x1, z), (x0, z))
    bay.panel(k.g, '1d2529', .6, x1-x0-1.2, F+8.8, F+23.2, .08)
    bay.panel(k.l, '86a4ad', 9, x1-x0-18, F+9.6, F+22.4, .12)
    for i in range(8):
        for u in (1.6, x1-x0-7.4):
            bay.panel(k.l, 'c9b98e', u, 5.8, F+10+i*1.55, F+10.8+i*1.55, .12)
    for i in range(6):
        x = x0+4+(x1-x0-8)*i/5
        k.box(k.s, 'a9acac', x-.6, x+.6, z+.6, z+1.8, -7, F+8.2)
    k.box(k.s, 'e8e9e6', x0-.4, x1+.4, z-.5, z+3, F+24, F+24.8)


def towers(k):
    for a in (-128, 128, -158, 158):
        x, z = park.ring(a, 1.03)
        d = hypot(x, z+30)
        dx, dz = -x/d, -(z+30)/d
        k.mass(k.s, '8b9194', park.disc(x, z, .8, 8), -7, F+22)
        k.mass(k.s, '8b9194', park.disc(x, z, .5, 8), F+22, F+40)
        px, pz = -dz, dx
        for r in range(5):
            h, c = F+33+r*1.5, (x+dx*.9, z+dz*.9)
            k.mass(k.l, 'f4f1e4', [(c[0]+px*u+dx*v, c[1]+pz*u+dz*v) for u, v in ((-4.5, 0), (4.5, 0), (4.5, -.4), (-4.5, -.4))], h, h+1)


def site(steps=36):
    ang = [360*i/steps for i in range(steps)]
    r = lambda a, t: [round(v, 1) for v in world(park.ring(a, t))]
    coll = []
    for a in ang:
        b, m = a+360/steps, (a+180/steps+180) % 360-180
        tall = abs(m) < 75
        for t0, t1, h in ((0, .38, F+(4.5 if tall else 5)), (.38, 1, F+(14 if tall else 8))):
            coll.append(dict(pts=[r(a, t0), r(b, t0), r(b, t1), r(a, t1)], h=h))
    return dict(outline=[r(a, 1.02) for a in ang], coll=coll, plat=[dict(pts=[r(a, 0) for a in ang], h=F+.03)])


if __name__ == '__main__':
    k = Kit('Munhak Ballpark', 2002)
    raw = k.s, k.g, k.l
    k.s, k.g, k.l = [Placed(m, TURN, 0, 0, SWAP) for m in raw]
    for a in range(-75, 75, park.STEP):
        park.infield(k, a, a+park.STEP)
    for a in range(75, 285, park.STEP):
        park.outfield(k, a, a+park.STEP)
    prof = [(0, F), (0, F+1.2), (.34, F+7.4), (.38, F+8.6), (.7, F+15.6), (.77, F+21), (1, F+21), (1, F)]
    park.end_wall(k, 75, prof, False)
    park.end_wall(k, -75, prof, True)
    park.field(k)
    roof(k)
    dugouts(k)
    board(k)
    towers(k)
    k.s, k.g, k.l = raw
    k.save('incheon-munhak-ballpark')
