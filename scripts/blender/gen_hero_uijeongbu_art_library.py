"""Uijeongbu Art Library: a draped grey wall to the road, open glass to the park.

Metres. Plan points are (x, z), x east and z south, so Blender y = -z.
The five corners, the fold of the wall into the roof, the raised ribbon, the
solar field, the horseshoe terrace and its round skylight follow satellite
pictures. Heights, storeys, panel sizes and the entrance are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

GREYS = ['c3c5c3', 'c7c9c6', 'bfc2c0', 'cacbc8', 'bcbfbe']
WHITE, PALE, DARK, INK = 'e6e5e0', 'c9cac7', '565d61', '2c3438'
BASE, STOREY, ROOF, TOP, WELL = -5, 5.2, 15.7, 16.6, 14.5
NORTH, EAST, SE, SW, WEST = (-4.7, -27.6), (27.4, .6), (7.9, 21.6), (-15.4, 24.3), (-39.5, 9.6)
# Foot of the road wall and the line where it turns into the roof, west to north.
FOOT = [WEST, (-35.6, 2.6), (-30.2, -3.2), (-24.4, -8.4), (-18.8, -13.6), (-15.6, -18), (-13.2, -22.2), (-9.6, -25.4), NORTH]
FOLD = [WEST, (-34.9, 2.9), (-29.4, -2.8), (-23.4, -7.8), (-17.4, -10.4), (-12, -12.2), (-9, -15.8), (-6.8, -22.2), NORTH]
# Raised ribbon between the tiled plane and the lower roof with the solar field.
RIBBON = [(-17.4, -10.4), (-10.5, -11.5), (-6, -11), (-1.5, -9.1), (2.3, -5.8), (5.3, -.5), (6.4, 4), (9.8, 8.9), (13.9, 14.2)]
SHOE = [(-17.6, 21.4), (-13.5, 10), (-12.4, 2.5), (-9.8, -2), (-6, -3), (-2.3, -1.6), (.8, 4.8), (4, 11), (8.2, 16.6)]
SOLAR = [(-16.1, -8.6), (-10, -4.2), (-13.1, 1), (-13.9, 5.5), (-20.2, 19.4), (-35.2, 5.9), (-28.5, -2)]


def curve(pts, n):
    """Smooth line through the points."""
    p = [pts[0]]+pts+[pts[-1]]
    out = []
    for i in range(1, len(p)-2):
        a, b, c, d = p[i-1:i+3]
        for j in range(n):
            t = j/n
            out.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)
                             for k in (0, 1)))
    return out+[pts[-1]]


def push(line, d):
    """Offset an open line to its outer side."""
    out = []
    for i, (x, z) in enumerate(line):
        a, b = line[max(0, i-1)], line[min(len(line)-1, i+1)]
        u, v = b[0]-a[0], b[1]-a[1]
        r = (u*u+v*v)**.5
        out.append((x+v/r*d, z-u/r*d))
    return out


def strip(k, mat, color, lower, upper, lo, hi):
    for i in range(len(lower)-1):
        a, b, c, d = lower[i], lower[i+1], upper[i+1], upper[i]
        mat.face(color, [(b[0], -b[1], lo), (a[0], -a[1], lo), (d[0], -d[1], hi), (c[0], -c[1], hi)])


def lerp(a, b, t):
    return a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t


def shift(line, d):
    """Offset an open line to its left hand side in (x, z)."""
    out = []
    for i, (x, z) in enumerate(line):
        a, b = line[max(0, i-1)], line[min(len(line)-1, i+1)]
        u, v = b[0]-a[0], b[1]-a[1]
        r = (u*u+v*v)**.5
        out.append((x+v/r*d, z-u/r*d))
    return out


def cuts(poly, o, d):
    """Pieces of the line o + t d that lie inside the polygon."""
    ts = []
    for a, b in zip(poly, poly[1:]+poly[:1]):
        n = lambda p: (p[0]-o[0])*d[1]-(p[1]-o[1])*d[0]
        p, q = n(a), n(b)
        if (p < 0) != (q < 0):
            x, z = lerp(a, b, p/(p-q))
            ts.append((x-o[0])*d[0]+(z-o[1])*d[1])
    ts.sort()
    return list(zip(ts[::2], ts[1::2]))


def joint(k, color, o, d, t0, t1, h, w=.05):
    n = (-d[1]*w, d[0]*w)
    a, b = (o[0]+d[0]*t0, o[1]+d[1]*t0), (o[0]+d[0]*t1, o[1]+d[1]*t1)
    q = [(a[0]+n[0], a[1]+n[1]), (b[0]+n[0], b[1]+n[1]), (b[0]-n[0], b[1]-n[1]), (a[0]-n[0], a[1]-n[1])]
    k.s.face(color, [(x, -z, h) for x, z in q])


def drape(k, foot, fold):
    """The tiled wall leans out and rolls over into the roof."""
    rows = 12
    rings = []
    for r in range(rows+1):
        a = pi/2*r/rows
        rings.append(([lerp(p, q, 1-cos(a)) for p, q in zip(foot, fold)], TOP*sin(a)**.92))
    rings.insert(0, (foot, BASE))
    for r, ((low, lo), (up, hi)) in enumerate(zip(rings, rings[1:])):
        for i in range(len(foot)-1):
            if i in DOOR and r <= 3:
                continue
            a, b, c, d = low[i], low[i+1], up[i+1], up[i]
            quad = [(a[0], -a[1], lo), (b[0], -b[1], lo), (c[0], -c[1], hi), (d[0], -d[1], hi)][::-1]
            k.s.face(k.rng.choice(GREYS), quad)
            if r and i % 2 == 0 and abs(a[0]-b[0]) > .1:
                e, f = lerp(a, b, .035), lerp(d, c, .035)
                k.s.face('8d9293', [(x, y, h) for x, y, h in ((d[0]-.03, -d[1]+.03, hi), (f[0]-.03, -f[1]+.03, hi),
                                                            (e[0]-.03, -e[1]+.03, lo), (a[0]-.03, -a[1]+.03, lo))])
    return rings


DOOR = range(13, 19)


def entrance(k, foot, rings):
    """Deep glazed mouth in the closed wall, opposite the park windows."""
    top = rings[4][1]
    a, c = foot[DOOR[0]], foot[DOOR[-1]+1]
    front = k.edge(c, a)
    w = front.width
    n = ((c[1]-a[1])/w, -(c[0]-a[0])/w)
    if n[1] > 0:
        n = (-n[0], -n[1])
    back = lambda p, d=3.4: (p[0]-n[0]*d, p[1]-n[1]*d)
    A, C = back(a), back(c)
    screen = k.edge(C, A)
    k.glazing(screen, 0, screen.width, 0, top-.35, 6, 2, .75, mull=INK, w=.09)
    screen.panel(k.s, WHITE, 0, screen.width, top-.35, top, .02)
    for p, q in ((A, a), (a, A), (c, C), (C, c)):
        k.edge(p, q).panel(k.s, 'aeb1b0', 0, 3.4, BASE, top)
    k.mass(k.s, WHITE, [a, c, C, A], top-.12, top)
    k.mass(k.s, 'aaa8a1', [back(a, -2), back(c, -2), C, A], BASE, .02)
    for d in (.8, 1.9, 3):
        p, q = lerp(back(a, d), back(c, d), .08), lerp(back(a, d), back(c, d), .92)
        k.mass(k.l, 'f0e2c0', [p, q, back(q, .12), back(p, .12)], top-.16, top-.11)
    for u in (w/2-1.6, w/2, w/2+1.5):
        screen.ledge(k.s, INK, u, .07, 0, 2.5, .1)


def straight(a, b, n):
    return [lerp(a, b, i/n) for i in range(n+1)]


def glass_front(k, a, b, floors=range(3)):
    """Tall glass set back between white floor edges."""
    face = k.edge(a, b)
    n = max(2, round(face.width/1.75))
    w = face.width/n
    for f in floors:
        lo, hi = STOREY*f+(.05 if f else -.2), STOREY*(f+1)-.5
        for i in range(n):
            lit = k.rng.random() < .3
            tint = k.rng.choice(['7e847f', '868a82']) if lit else k.rng.choice(['50687a', '597386', '476070', '617c8a'])
            face.panel(k.l if lit else k.g, tint, i*w, w, lo, hi, -.9)
            if f and k.rng.random() < .35:
                face.panel(k.s, '75695b', i*w+.15, w-.3, lo+.1, lo+1.5, -.88)
            face.ledge(k.s, PALE, max(0, i*w-.05), .1, lo, hi, -.72)
        face.panel(k.s, PALE, 0, face.width, lo+3.1, lo+3.18, -.8)
    for f in range(1, 3):
        h = STOREY*f-.5
        face.ledge(k.s, WHITE, 0, face.width, h, h+.55, .02)
        face.panel(k.l, 'f0e2c0', .3, face.width-.6, h-.1, h-.02, -.6)


def side_wall(k):
    """Panelled north east side with narrow upright windows."""
    face = k.edge(EAST, NORTH)
    n = 28
    w = face.width/n
    for r in range(11):
        for i in range(0, n, 2):
            face.panel(k.s, k.rng.choice(GREYS), i*w, 2*w, r*TOP/11, (r+1)*TOP/11-.04)
    face.panel(k.s, '8d9293', 0, face.width, BASE, TOP, -.02)
    for i in range(1, n):
        if i % 4 == 0:
            face.panel(k.s, '8d9293', i*w, .05, 0, TOP, .012)
    for f, bays in ((0, (3, 4, 5, 12, 13, 21)), (1, (3, 5, 12, 14, 21, 22)), (2, (5, 12, 13, 14))):
        for i in bays:
            k.glazing(face, i*w+.25, i*w+w-.25, STOREY*f+.9, STOREY*f+3.9, 1, 2, .3, mull=INK, w=.07, depth=.03)


def roof(k, foot, fold):
    ribbon, shoe = curve(RIBBON, 4), curve(SHOE, 4)
    k.mass(k.s, 'cdccc5', [lerp(p, (-6, 0), .05) for p in fold]+[lerp(p, (-6, 0), .04) for p in (EAST, SE, SW)], WELL-1, WELL)
    # Tiled plane that runs on from the wall.
    north = [p for p in fold if p[0] > -17.5]
    tiles = north+[EAST]+ribbon[::-1]
    k.mass(k.s, 'dcddd8', tiles, TOP-.5, TOP)
    u = (EAST[0]-NORTH[0], EAST[1]-NORTH[1])
    r = (u[0]**2+u[1]**2)**.5
    u = (u[0]/r, u[1]/r)
    v = (-u[1], u[0])
    for d, e, count in ((u, v, 26), (v, u, 30)):
        for i in range(1, count):
            o = (NORTH[0]+e[0]*i*1.45, NORTH[1]+e[1]*i*1.45)
            for t0, t1 in cuts(tiles, o, d):
                if t1-t0 > .3:
                    joint(k, 'b9bcb9', o, d, t0, t1, TOP+.012)
    # Lower roof around the terrace, split so that the horseshoe stays open.
    west = [p for p in fold if p[0] <= -17.4]
    low = west+ribbon+[SE]+shoe[::-1]+[SW]
    k.mass(k.s, 'd2d3ce', low, WELL-.4, ROOF)
    wall = lambda line, d, lo, hi, c: k.mass(k.s, c, line+shift(line, d)[::-1], lo, hi)
    for i in range(len(ribbon)-1):
        wall(ribbon[i:i+2], .55, ROOF, TOP+.35, WHITE)
    for i in range(len(shoe)-1):
        wall(shoe[i:i+2], .4, WELL, TOP, WHITE)
    # White crescent beside the terrace and a service strip with plant.
    fin = curve([(1.6, -1.6), (4, 2.5), (6.6, 9.5), (8.4, 15.4)], 4)
    back = curve([(1.6, -1.6), (2.3, 4), (4.6, 10), (8.4, 15.4)], 4)
    k.mass(k.s, 'e4e4df', fin+back[::-1][1:-1], ROOF, ROOF+.8)
    for x, z, w, d, h in ((5.3, 1.6, 1.3, 2.4, 1), (7, 5.4, 1.2, 1.8, .8), (8.4, 9.3, 1, 1, .7)):
        k.box(k.s, '9aa0a1', x, x+w, z, z+d, ROOF, ROOF+h)
    # Rows of solar panels parallel to the south west edge.
    d = (.743, .669)
    e = (d[1], -d[0])
    for i in range(1, 26):
        o = (-20.2+e[0]*i*1.12, 19.4+e[1]*i*1.12)
        for t0, t1 in cuts(SOLAR, o, d):
            t0, t1 = round(t0), round(t1)
            if t1-t0 < 2:
                continue
            p, q = [(o[0]+d[0]*t, o[1]+d[1]*t) for t in (t0, t1)]
            a, b = [(x+e[0]*.78, z+e[1]*.78) for x, z in (q, p)]
            k.g.face(k.rng.choice(['3c4854', '414d58', '37434f']),
                     [(p[0], -p[1], ROOF+.2), (q[0], -q[1], ROOF+.2), (a[0], -a[1], ROOF+.55), (b[0], -b[1], ROOF+.55)])
            k.s.face('8f9596', [(q[0], -q[1], ROOF+.18), (p[0], -p[1], ROOF+.18), (b[0], -b[1], ROOF+.53), (a[0], -a[1], ROOF+.53)])
    # Terrace deck and the round skylight above the circular stair.
    k.mass(k.s, 'cdccc5', shoe, WELL-.3, WELL+.04)
    k.mass(k.s, 'cdccc5', [SHOE[0], SHOE[-1], (13, 15.8), SE, SW], WELL-.3, WELL+.03)
    cx, cz = -6.3, 2.9
    ring = lambda r, n=24: [(cx+r*cos(2*pi*i/n), cz+r*sin(2*pi*i/n)) for i in range(n)]
    k.mass(k.s, WHITE, ring(3.9), WELL, WELL+.9)
    k.mass(k.g, '86a39b', ring(3.2), WELL+.9, WELL+1)
    k.mass(k.l, 'c8bfa5', ring(.8, 12), WELL+1, WELL+1.08)
    for i in range(8):
        c, s = cos(2*pi*i/8), sin(2*pi*i/8)
        k.mass(k.s, WHITE, [(cx+c*r-s*w, cz+s*r+c*w) for r, w in ((.4, -.05), (3.3, -.05), (3.3, .05), (.4, .05))], WELL+1, WELL+1.1)
    # Broad white edge around the straight sides.
    centre = (-4, 4)
    for a, b in ((NORTH, EAST), (EAST, SE), (SE, SW), (SW, WEST)):
        r = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
        n = (-(b[1]-a[1])/r, (b[0]-a[0])/r)
        if (centre[0]-a[0])*n[0]+(centre[1]-a[1])*n[1] < 0:
            n = (-n[0], -n[1])
        w = .5 if a is NORTH else 1.1
        lo = ROOF-.6 if a is NORTH else STOREY*3-.5
        t = .3*w/r
        p, q = lerp(a, b, t), lerp(a, b, 1-t)
        k.mass(k.s, WHITE, [a, b, (q[0]+n[0]*w, q[1]+n[1]*w), (p[0]+n[0]*w, p[1]+n[1]*w)], lo, TOP+.1)
    for i in range(len(fold)-1):
        if fold[i+1][0] < -17:
            wall(fold[i:i+2], -.6, ROOF-.3, TOP+.12, WHITE)


if __name__ == '__main__':
    k = Kit('Art library', 2019, (.78, .6, .36))
    foot, fold = curve(FOOT, 5), curve(FOLD, 5)
    entrance(k, foot, drape(k, foot, fold))
    side_wall(k)
    for a, b in ((SE, EAST), (SW, SE), (WEST, SW)):
        glass_front(k, a, b)
    k.mass(k.s, 'a5a49d', [WEST, SW, SE, EAST, (0, 0)], BASE, -.05)
    roof(k, foot, fold)
    k.save('uijeongbu-art-library')
