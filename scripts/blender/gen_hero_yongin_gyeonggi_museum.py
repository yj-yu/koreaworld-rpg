"""Gyeonggi Provincial Museum, Yongin: a crescent crossed by a straight wing.

Run build-bespoke.mjs yongin-gyeonggi-museum. Metres. Plan points are (x, z),
x east and z south, so Blender y = -z. The rings, their stepped roofs, the
straight wing with its two lattice roofs, the north fan, the patterned square,
the round bays and the tent over the open-air seats follow satellite pictures.
Heights, storeys, stone courses, windows and doors are estimates.
"""
from math import atan2, cos, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

CX, CZ = 13, 15
STONE = ['cfc8b9', 'cbc4b5', 'd3ccbe', 'c8c1b1']
PLINTH = ['aaa395', 'a59e90', 'afa89a']
CAP, JOINT, INK = 'e2ddd2', 'b0a899', '30383c'
GREEN, LIME, TURF = '3f8a5c', '86b173', '66785a'
FLOOR, LOW, MID, MAIN, WING = 1.2, 7.6, 11, 14.2, 17.2
# Wing frame: s metres east from its west end, t metres south of its axis.
WX, WZ, WR = -58.4, -9.4, radians(3.3)


def ring(r, a):
    a = radians(a)
    return CX+r*cos(a), CZ+r*sin(a)


def wing(s, t):
    return WX+s*cos(WR)-t*sin(WR), WZ+s*sin(WR)+t*cos(WR)


def steps(a, b, n):
    return [a+(b-a)*i/n for i in range(n+1)]


def flat(k, color, pts, h, mat=None):
    """Level face seen from above."""
    p = [(x, -z, h) for x, z in pts]
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1])) < 0:
        p.reverse()
    (mat or k.s).face(color, p)


def masonry(k, bay, lo, hi):
    """Pale stone in courses on a darker battered foot."""
    w = bay.width
    if lo < FLOOR:
        bay.panel(k.s, k.rng.choice(PLINTH), 0, w, lo, FLOOR)
        bay.ledge(k.s, 'b9b2a4', 0, w, FLOOR-.35, FLOOR, .16)
    a = max(lo, FLOOR)
    n = max(1, round((hi-a)/4.4))
    for i in range(n):
        p, q = a+(hi-a)*i/n, a+(hi-a)*(i+1)/n
        bay.panel(k.s, k.rng.choice(STONE), 0, w, p, q)
        for f in (0, .5):
            if i or f:
                h = p+(q-p)*f
                bay.panel(k.s, JOINT, 0, w, h-.04, h+.04, .012)


def window(k, bay, u, w, lo, hi, lit=.3):
    on = k.rng.random() < lit
    bay.panel(k.s, CAP, u-.13, w+.26, lo-.1, hi+.14, .02)
    bay.panel(k.l if on else k.g, '6f7c7d' if on else '475b65', u, w, lo, hi, .035)
    bay.ledge(k.s, CAP, u-.13, w+.26, lo-.22, lo-.02, .18)
    bay.panel(k.s, '59636a', u, w, (lo+hi)/2-.04, (lo+hi)/2+.04, .05)


def roofed(k, inner, outer, h, color, up=.7, w=.45):
    """Roof strip between two lines with a pale kerb on both."""
    for i in range(len(inner)-1):
        flat(k, color, [inner[i], inner[i+1], outer[i+1], outer[i]], h-up)
    for line, other in ((inner, outer), (outer, inner)):
        into = [(p[0]+(q[0]-p[0])*w/m, p[1]+(q[1]-p[1])*w/m) for p, q in zip(line, other)
                for m in [((q[0]-p[0])**2+(q[1]-p[1])**2)**.5]]
        for i in range(len(line)-1):
            flat(k, CAP, [line[i], line[i+1], into[i+1], into[i]], h)
            a, b = into[i], into[i+1]
            # The inside of the kerb faces the roof.
            m = ((other[i][0]-a[0])*(a[1]-b[1])-(other[i][1]-a[1])*(a[0]-b[0]))
            e = k.edge(a, b) if m < 0 else k.edge(b, a)
            e.panel(k.s, 'bdb7aa', 0, e.width, h-up, h)


def close(k, pts, lo, hi):
    """Straight end wall with a kerb."""
    bay = k.edge(*pts)
    masonry(k, bay, lo, hi)
    bay.ledge(k.s, CAP, 0, bay.width, hi-.3, hi+.02, .06)
    return bay


def crescent(k):
    n = 36
    turn = steps(83, 201, n)
    out = [ring(63.5, a) for a in turn]
    line = [ring(47.5, a) for a in turn]
    roofed(k, line, out, MAIN, GREEN)
    for i in range(n):
        bay = k.edge(out[i+1], out[i])
        masonry(k, bay, -20, MAIN)
        w = bay.width
        if 104 < turn[i] < 166:
            # The slope leaves the basement open on the south-west.
            bay.panel(k.g, '475b65', .5, w-1, -3.4, -.4, .03)
            bay.ledge(k.s, 'b9b2a4', 0, w, -4, -3.7, .12)
        if i % 3:
            window(k, bay, w/2-.45, .9, 3, 6.6)
            window(k, bay, w/2-.45, .9, 8.4, 12)
        else:
            # A flat pier every third bay.
            bay.ledge(k.s, 'd6d0c3', w/2-.6, 1.2, FLOOR, MAIN-.9, .35)
        bay = k.edge(line[i], line[i+1])
        bay.panel(k.s, 'cfc8b9', 0, bay.width, MID-.7, MAIN)
        window(k, bay, .5, bay.width-1, MID+.5, MAIN-1.1, .4)
    turn = steps(83, 205, n)
    for r0, r1, h, color in ((42.3, 47.5, MID, LIME), (39.7, 42.3, LOW+1.2, LIME), (38.5, 39.7, LOW, 'c9c4b8')):
        inner, outer = [ring(r0, a) for a in turn], [ring(r1, a) for a in turn]
        roofed(k, inner, outer, h, color, .5, .35)
        for i in range(n):
            bay = k.edge(inner[i], inner[i+1])
            if r0 == 38.5:
                # Tall glazing between stone piers looks at the yard.
                bay.panel(k.s, PLINTH[0], 0, bay.width, -12, FLOOR)
                if 74 < turn[i]-83 < 100:
                    masonry(k, bay, FLOOR, h)
                    continue
                bay.panel(k.s, 'cfc8b9', 0, bay.width, h-1, h)
                k.glazing(bay, 0, bay.width, FLOOR, h-1, 2, 2, .4, w=.1)
                bay.ledge(k.s, 'd6d0c3', -.2, .4, FLOOR, h, .35)
            else:
                bay.panel(k.s, 'cbc4b5', 0, bay.width, h-2.9 if r0 > 40 else LOW-.5, h)
                if r0 > 40:
                    bay.panel(k.g, '4f646d', .2, bay.width-.4, h-1.9, h-.8, .03)
    for r0, r1, h in ((47.5, 63.5, MAIN), (42.3, 47.5, MID), (39.7, 42.3, LOW+1.2), (38.5, 39.7, LOW)):
        bay = close(k, (ring(r1, 83), ring(r0, 83)), -14, h)
        if r1 > 60:
            for u in (3, 7.4, 11.8):
                window(k, bay, u, 1.4, 3, 6.6)
                window(k, bay, u, 1.4, 8.4, 12)


def disc(cx, cz, r, n, a0=0, a1=360):
    return [(cx+r*cos(radians(a)), cz+r*sin(radians(a))) for a in steps(a0, a1, n)]


def bays_round(k):
    """Low round bays: one on the outer side, one in the yard."""
    for cx, cz, r, a0, a1, lo, h in ((-33.5, 62.5, 6.8, 5, 260, -20, 7), (-17.5, 36.5, 7.6, -85, 175, -14, 5)):
        rim = disc(cx, cz, r, 14, a0, a1)
        for a, b in zip(rim, rim[1:]):
            bay = k.edge(b, a)
            masonry(k, bay, lo, h)
            window(k, bay, .4, bay.width-.8, h-3.4, h-1.2, .4)
            bay.ledge(k.s, CAP, 0, bay.width, h-.25, h+.02, .1)
        flat(k, GREEN, rim, h)


def square(k):
    """Brown deck with a diamond frame round a faceted glass lantern."""
    cx, cz, r, h = -40.6, 14, 6.4, MAIN-.55
    flat(k, '6f5f50', [(cx-r, cz-r), (cx+r, cz-r), (cx+r, cz+r), (cx-r, cz+r)], h)
    d = [(cx, cz-r), (cx+r, cz), (cx, cz+r), (cx-r, cz)]
    for a, b in zip(d, d[1:]+d[:1]):
        bar(k, 'b3a48f', a, b, .32, h, h+.5)
    for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        bar(k, 'b3a48f', (cx+x*r, cz+z*r), (cx+x*3, cz+z*3), .26, h, h+.4)
    for x0, z0, x1, z1 in ((-r, -r, r, -r), (r, -r, r, r), (r, r, -r, r), (-r, r, -r, -r)):
        bar(k, CAP, (cx+x0, cz+z0), (cx+x1, cz+z1), .4, h, h+.6)
    low, top = disc(cx, cz, 4, 8), disc(cx, cz, 2, 8)
    for i in range(8):
        a, b, c, e = low[i], low[i+1], top[i+1], top[i]
        k.g.face(['7e979f', '6d8790'][i % 2], [(b[0], -b[1], h+.3), (a[0], -a[1], h+.3), (e[0], -e[1], h+1.7), (c[0], -c[1], h+1.7)])
        f = k.edge(b, a)
        f.panel(k.s, CAP, 0, f.width, h, h+.3)
    k.g.face('90a7ae', [(x, -z, h+1.7) for x, z in reversed(top[:-1])])


def bar(k, color, a, b, w, lo, hi):
    m = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
    u, v = (b[1]-a[1])/m*w/2, -(b[0]-a[0])/m*w/2
    k.mass(k.s, color, [(a[0]+u, a[1]+v), (b[0]+u, b[1]+v), (b[0]-u, b[1]-v), (a[0]-u, a[1]-v)], lo, hi, False)


def plant(k):
    """Sunken service well and air units on the south arm."""
    h = MAIN-.7
    x0, x1, z0, z1 = -7.6, 4.8, 61.6, 72.6
    flat(k, '4b4a45', [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], h+.02)
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
        bar(k, CAP, a, b, .5, h, h+1.7)
    for i in range(4):
        k.box(k.s, 'a9aeae', -14.6+i*1.7, -13.4+i*1.7, 59+i*.7, 62.4+i*.7, h, h+1.3, False)
    k.box(k.s, 'c9c6bc', -8.4, -6.2, 63, 67, h, h+2.2, False)
    k.box(k.s, '5d7466', -45.5, -42.5, 25, 27.6, h, h+.5, False)
    k.box(k.s, 'cfd2cf', -45, -42.8, 28, 28.6, h, h+.8, False)


def patch(k, color, s0, s1, t0, t1, h, mat=None):
    flat(k, color, [wing(s0, t0), wing(s1, t0), wing(s1, t1), wing(s0, t1)], h, mat)


def straight(k):
    """Narrow wing through the crescent, higher than the rest."""
    L, H = 88, 4.8
    line = lambda t: [wing(s, t) for s in (0, 34, 58, 80, L)]
    roofed(k, line(-H), line(H), WING, TURF, .9, .5)
    for s0, s1 in ((1.2, 33), (58.5, 73)):
        z = WING-.45
        patch(k, '5c6f79', s0, s1, -3.4, 3.4, z, k.g)
        n = round((s1-s0)/1.6)
        for i in range(n+1):
            s = s0+(s1-s0)*i/n
            bar(k, 'c3c8c8', wing(s, -3.4), wing(s, 3.4), .16, z, z+.22)
        for t in (-3.4, -1.1, 1.1, 3.4):
            bar(k, 'c3c8c8', wing(s0, t), wing(s1, t), .16, z, z+.22)
    bar(k, CAP, wing(80, -H), wing(80, H), .5, WING-.9, WING+.8)
    bar(k, 'b9bdba', wing(36, 1), wing(39.5, 1), 3, WING-.9, WING+1.2)
    # Long sides in twelve bays of about 7.3 m.
    n = 12
    for side in (-1, 1):
        for i in range(n):
            a, b = wing(L*i/n, side*H), wing(L*(i+1)/n, side*H)
            bay = k.edge(a, b) if side > 0 else k.edge(b, a)
            masonry(k, bay, -7, WING)
            w = bay.width
            bay.ledge(k.s, CAP, 0, w, WING-.35, WING+.02, .1)
            if i in (3, 8):
                k.glazing(bay, .7, w-.7, FLOOR, WING-1.6, 4, 7, .35)
            else:
                for u in (1.3, 3.3, 5.3):
                    for lo in (3, 8, 12.8):
                        window(k, bay, u, .9, lo, lo+2.6, .3)
    # Ends: glazed door front on the west square, plain stone on the east.
    bay = k.edge(wing(0, -H), wing(0, H))
    masonry(k, bay, -7, WING)
    k.glazing(bay, 1.6, 8, FLOOR, WING-2.2, 4, 7, .6)
    bay.ledge(k.s, CAP, 0, bay.width, WING-.35, WING+.02, .1)
    for u in (1.2, 8.05):
        bay.ledge(k.s, 'd6d0c3', u, .4, FLOOR, WING-1.6, .5)
    bay.ledge(k.s, 'd9d4c8', .8, 8, 5, 5.35, 3)
    bay.ledge(k.l, 'f0e2c0', 1.4, 6.8, 4.95, 5, 2.6)
    for u in (3.2, 4.8, 6.4):
        bay.panel(k.s, INK, u, .1, FLOOR, 3.7, .12)
    for i in range(7):
        k.mass(k.s, 'b9b2a4', [wing(-3-.36*i, -4.6), wing(0, -4.6), wing(0, 4.6), wing(-3-.36*i, 4.6)], -3, FLOOR-.17*i, False)
    close(k, (wing(L, H), wing(L, -H)), -7, WING)
    # Round stair drums beside the yard.
    for s, t, r, h in ((48.6, 2, 2.1, WING+2.2), (41, 5.6, 1.6, WING+.6)):
        x, z = wing(s, t)
        rim, well = disc(x, z, r, 16), disc(x, z, r-.4, 16)
        for i in range(16):
            bay = k.edge(rim[i+1], rim[i])
            bay.panel(k.s, 'd9d3c6', 0, bay.width, 0 if t > 5 else WING-.9, h)
            flat(k, CAP, [rim[i], rim[i+1], well[i+1], well[i]], h)
            bay = k.edge(well[i], well[i+1])
            bay.panel(k.s, '8d897f', 0, bay.width, h-1.4, h)
        flat(k, '4b4a45', well[:-1], h-1.4)


def fan(k):
    """North piece of the ring, stepping down to the car park on the east."""
    pieces = (([ring(60, a) for a in steps(217, 243, 8)], [ring(45, a) for a in steps(217, 241, 8)], MAIN),
              ([(-14, -36.6), (-10.2, -34)], [(-8.8, -23.8), (-5.3, -20.2)], MID),
              ([(-9.6, -32), (-5.2, -31)], [(-5.3, -20.2), (-2.2, -20)], LOW))
    for j, (out, inn, h) in enumerate(pieces):
        roofed(k, inn, out, h, GREEN)
        for i in range(len(out)-1):
            bay = k.edge(out[i+1], out[i])
            masonry(k, bay, -8, h)
            if bay.width > 2.6:
                window(k, bay, bay.width/2-.45, .9, 3, 6)
                if h > 12:
                    window(k, bay, bay.width/2-.45, .9, 8.4, 12)
            bay = k.edge(inn[i], inn[i+1])
            masonry(k, bay, -8, h)
            if j == 0:
                window(k, bay, .5, 1.1, 8.4, 11.6)
        bay = close(k, (out[-1], inn[-1]), -8, h)
        for u in ([2.5, 6.5, 10.5] if j < 2 else [2, 5, 8]):
            window(k, bay, u, 1.6, h-3.6, h-1.2, .4)
        close(k, (inn[0], out[0]), -8, h)
    # Low link between fan and wing.
    a, b, c, d = ring(58, 217), ring(45, 241), wing(47, -4.8), wing(18, -4.8)
    k.mass(k.s, 'c5beaf', [a, ring(45, 217), b, c, d], -8, LOW, False)


def tent(k):
    """White membrane over the open-air seats and a small stage sail."""
    n = 8
    turn = steps(-74, 74, n)
    for i in range(n):
        a, b = turn[i], turn[i+1]
        m = (a+b)/2
        rows = [[(*ring(7, a), 5), (*ring(7.6, m), 4.7), (*ring(7, b), 5)],
                [(*ring(12, a), 7.2), (*ring(12, m), 6.1), (*ring(12, b), 7.2)],
                [(*ring(16.8, a), 5.2), (*ring(16.2, m), 5), (*ring(16.8, b), 5.2)]]
        for p, q in zip(rows, rows[1:]):
            for j in range(2):
                quad = [(x, -z, h) for x, z, h in (p[j], p[j+1], q[j+1], q[j])]
                k.s.face(['f1f0ec', 'e6e6e2'][(i+j) % 2], quad)
                k.s.face('c9cac6', [(x, y, h-.06) for x, y, h in reversed(quad)])
    for a in turn[::2]:
        for r, h in ((7, 5), (12, 7.2), (16.8, 5.2)):
            x, z = ring(r, a)
            k.box(k.s, 'a7acac', x-.11, x+.11, z-.11, z+.11, -5, h-.05, False)
    pts = [(12, 8.6), (18, 10.8), (18.4, 15), (17.4, 19.2), (12, 20.6)]
    top = [(x, -z, 5.6 if i in (0, 4) else 4) for i, (x, z) in enumerate(pts)]
    centre = (15, -15, 6.4)
    for i in range(5):
        a, b = top[i], top[(i+1) % 5]
        k.s.face('ecebe7', [b, a, centre])
        k.s.face('c9cac6', [(p[0], p[1], p[2]-.06) for p in (a, b, centre)])
        x, y, h = a
        k.box(k.s, 'a7acac', x-.1, x+.1, -y-.1, -y+.1, -5, h-.05, False)


def main():
    k = Kit('Yongin museum', 1996)
    crescent(k)
    bays_round(k)
    square(k)
    plant(k)
    straight(k)
    fan(k)
    tent(k)
    k.save('yongin-gyeonggi-museum')


if __name__ == '__main__':
    main()
