"""Tancheon Sports Complex, Seongnam: stadium, sports halls and tent hall.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. The
plan, the membrane roof with one raised cone in each bay, the saw-tooth wing,
light masts and the green hall roofs follow the satellite picture. Heights,
stand section, facades, supports and lighting are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import CHALK, GREY, INK, PALE, WHITE, Site, inset, lerp, spline
from gen_hero_incheon_port_intl_terminal import even

BASE = -5
OX, OZ = -45, 30
CLOTH, STEEL, CONC = 'f1f2f0', 'd4d8da', 'bdb8ab'
P = lambda pts: [((x-600)/2.4-OX, (z-600)/2.4-OZ) for x, z in pts]
# Outer edge of the roof from the north, anticlockwise on the map.
EDGE = P([(575, 345), (530, 347), (490, 360), (455, 385), (430, 420), (418, 460), (415, 500), (424, 550), (440, 600),
          (460, 665), (482, 730), (510, 800), (550, 845), (600, 872), (663, 882), (700, 874), (735, 862), (770, 830),
          (805, 790), (822, 740), (825, 680), (815, 610), (800, 560), (780, 510), (750, 440), (715, 395), (660, 360),
          (620, 350), (575, 345)])
N = 48
RING = even(spline(EDGE, 3), N)
WEST = range(9, 17)          # main stand
GAP = range(22, 25)          # scoreboard end


def rings(d):
    """Closed offset of the outer edge by d metres toward the pitch."""
    p = RING[:-1]
    out = []
    for i in range(N):
        a, b = p[i-1], p[(i+1) % N]
        dx, dz = b[0]-a[0], b[1]-a[1]
        s = hypot(dx, dz)
        out.append((p[i][0]+dz/s*d, p[i][1]-dx/s*d))
    return out+out[:1]


def ground(k):
    # Oval track with the straight sides parallel to the pitch.
    c, ang = P([(626, 617)])[0], -.318
    ux, uz, vx, vz = cos(ang), sin(ang), -sin(ang), cos(ang)
    at = lambda u, v: (c[0]+ux*u+vx*v, c[1]+uz*u+vz*v)

    def oval(r, s, m=10):
        arc = [(r*cos(i*pi/m), s+r*sin(i*pi/m)) for i in range(m+1)]
        return [at(u, v) for u, v in arc+[(-u, -v) for u, v in arc]]
    a, b = oval(46.5, 40), oval(37, 40)
    # Apron between the track and the first row, then the field ends and sides.
    rim = rings(24.2)

    def onto(p):
        lo, hi = 0, 1
        for _ in range(16):
            t = (lo+hi)/2
            dx, dz = (p[0]-c[0])*t, (p[1]-c[1])*t
            u, v = dx*ux+dz*uz, dx*vx+dz*vz
            if hypot(u, max(0, abs(v)-40)) < 46.4:
                lo = t
            else:
                hi = t
        return lerp(c, p, lo)
    k.strip(k.s, 'c3b9a6', 'c3b9a6', rim, .1, [onto(p) for p in rim], .1)
    for s in (-1, 1):
        k.flat(k.s, 'c3b9a6', [at(35*s, 52*s)]+[at(37*cos(t*pi/10)*s, (40+37*sin(t*pi/10))*s) for t in range(2, 9)]+[at(-35*s, 52*s)], .12)
        k.flat(k.s, 'c3b9a6', [at(34*s, -52), at(35*s, -52), at(37*s, -40), at(37*s, 40), at(35*s, 52), at(34*s, 52)], .12)
    for i in range(len(a)):
        q = [a[i-1], a[i], b[i], b[i-1]]
        k.flat(k.s, '5a86ad', q, .16)
        lane = [lerp(a[i-1], b[i-1], .5), lerp(a[i], b[i], .5), lerp(a[i], b[i], .53), lerp(a[i-1], b[i-1], .53)]
        k.flat(k.s, 'd9e2e8', lane, .19)
    for i in range(8):
        k.flat(k.s, '4f7034' if i % 2 else '587a3a', [at(-34, -52+i*13), at(34, -52+i*13), at(34, -39+i*13), at(-34, -39+i*13)], .17)
    for u0, u1, v0, v1 in ((-33, 33, -51.2, -51), (-33, 33, 51, 51.2), (-33, -32.8, -51, 51), (32.8, 33, -51, 51), (-33, 33, -.1, .1),
                           (-20, 20, -34.7, -34.5), (-20, 20, 34.5, 34.7)):
        k.flat(k.s, 'e8ebe4', [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], .22)
    for s in (-1, 1):
        for u in (-3.7, 3.7):
            x, z = at(u, s*51)
            k.box(k.s, WHITE, x-.07, x+.07, z-.07, z+.07, .1, 2.5)
        a, b = at(-3.7, s*51), at(3.7, s*51)
        d = inset([a, b], .14)
        k.mass(k.s, WHITE, [a, b, d[1], d[0]], 2.44, 2.58)
    # Loose block of seats at the north end of the pitch.
    for i in range(6):
        q = [at(-20, -70+i*1.6), at(20, -70+i*1.6), at(20, -68.4+i*1.6), at(-20, -68.4+i*1.6)]
        k.mass(k.s, '707a6c' if i % 2 else '7c8577', q, .1, 5.4-i*.8)


def stands(k):
    """Stepped concrete bowl with an open concourse behind it."""
    rows = 7
    rad = [rings(24-i*2.55) for i in range(rows+1)]
    high = [1.3+i*1.55 for i in range(rows+1)]
    for i in range(N):
        red = i in WEST
        for r in range(rows):
            a, b = rad[r], rad[r+1]
            h, lo = high[r], (.1 if r == 0 else high[r-1])
            aisle = i % 3 == 0
            seat = ('9c4b3b' if (i+r) % 2 else 'a65643') if red else ('8d9694' if (i+r) % 2 else '99a19d')
            # Riser toward the pitch, then the tread.
            k.strip(k.s, CONC, CONC, a[i:i+2][::-1], lo, a[i:i+2][::-1], h)
            k.strip(k.s, seat, seat, b[i:i+2], h, a[i:i+2], h)
            if aisle:
                p, q = a[i], b[i]
                w = lerp(a[i], a[i+1], .1), lerp(b[i], b[i+1], .1)
                k.flat(k.s, 'd2cec2', [p, q, w[1], w[0]], h+.03)
    back, wall = rad[-1], rings(3.2)
    for i in range(N):
        e = k.edge(wall[i], wall[i+1])
        top = high[-1]+1.1
        if i in WEST:
            e.panel(k.s, PALE, 0, e.width, BASE, 22.4)
            continue
        e.panel(k.s, CONC, 0, e.width, BASE, top)
        if i % 4 != 1:
            k.glazing(e, .5, e.width-.5, .4, 3.3, 3, 1, .3, depth=.05)
        else:
            e.panel(k.s, INK, .8, e.width-1.6, .1, 3.6, .05)
            e.panel(k.l, 'ead9b2', 1.2, e.width-2.4, 3.3, 3.55, .09)
        e.panel(k.s, 'a9a497', 0, e.width, 4.2, 4.6, .06)
        k.glazing(e, .5, e.width-.5, 5.6, 8, 4, 1, .25, depth=.05)
        e.ledge(k.s, PALE, 0, e.width, top-.7, top, .3)
        k.strip(k.s, CONC, CONC, wall[i:i+2], top, back[i:i+2], high[-1])


def bay_top(i):
    west = i in WEST
    return (24, 22.4) if west else (17.5, 20.5)


def roof(k):
    """White membrane bays between steel arms. A cone lifts each one."""
    def lines(d):
        return rings(d)
    out, q1, mid, q3, inn = (lines(d) for d in (0, 4.2, 8.6, 13, 17.4))
    for i in range(N):
        if i in GAP:
            continue
        o, n = bay_top(i)
        west = i in WEST
        hs = [o, o+(n-o)*.25+.5, o+(n-o)*.5+.7, o+(n-o)*.75+.6, n]
        bump = .5 if west else 2.2
        cols = [out, q1, mid, q3, inn]
        for r in range(4):
            a, b = cols[r], cols[r+1]
            la, lb = hs[r], hs[r+1]
            ma, mb = la+(bump if r in (2,) else bump*.45 if r in (1, 3) else -.5), lb+(bump if r == 1 else bump*.45 if r in (0, 2) else -.4)
            am, bm = lerp(a[i], a[i+1], .5), lerp(b[i], b[i+1], .5)
            for p, hp, s, hs2, t, ht, v, hv in ((a[i], la, am, ma, bm, mb, b[i], lb), (am, ma, a[i+1], la, b[i+1], lb, bm, mb)):
                top = [(p[0], -p[1], hp), (s[0], -s[1], hs2), (t[0], -t[1], ht), (v[0], -v[1], hv)]
                k.s.face([CLOTH, CLOTH, 'fafaf8' if r in (0, 1) else 'e4e6e4', CLOTH], top)
                low = [(x, y, z-.12) for x, y, z in top[::-1]]
                k.s.face('cfd2d0', low)
        # Edge cables read as thin white rims.
        for line, h, s in ((out, o, 1), (inn, n, -1)):
            e = k.edge(line[i], line[i+1]) if s == 1 else k.edge(line[i+1], line[i])
            e.ledge(k.s, WHITE, 0, e.width, h-.35, h+.1, .12)
    for i in range(N):
        if i in GAP and i-1 in GAP:
            continue
        o, n = bay_top(i if i not in GAP else i-1)
        if i in WEST and i-1 not in WEST or i-1 in WEST and i not in WEST:
            o, n = 24, 22.4
        a, b, foot, knee = out[i], inn[i], lines(-2.2)[i], lines(5.8)[i]
        t = (RING[i+1][0]-RING[i-1][0], RING[i+1][1]-RING[i-1][1]) if i else (RING[1][0]-RING[N-1][0], RING[1][1]-RING[N-1][1])
        s = hypot(*t)
        w = (t[0]/s*.22, t[1]/s*.22)
        # Roof arm with a deeper root, over the membrane.
        for sgn in (1, -1):
            f = [(a, o-.7), (b, n-.2), (b, n+.45), (lerp(a, b, .5), (o+n)/2+1.6), (a, o+.9)]
            pts = [(p[0]+w[0]*sgn, -(p[1]+w[1]*sgn), h) for p, h in f]
            k.s.face(STEEL, pts if sgn == 1 else pts[::-1])
        for (p, hp), (q, hq) in (((a, o+.9), (lerp(a, b, .5), (o+n)/2+1.6)), ((lerp(a, b, .5), (o+n)/2+1.6), (b, n+.45))):
            k.s.face(WHITE, [(p[0]-w[0], -(p[1]-w[1]), hp), (p[0]+w[0], -(p[1]+w[1]), hp),
                             (q[0]+w[0], -(q[1]+w[1]), hq), (q[0]-w[0], -(q[1]-w[1]), hq)])
        if i in WEST:
            continue
        # Raking legs outside, straight posts behind the last row.
        for (p, hp), (q, hq), r in (((foot, BASE), (a, o), .26), ((knee, 9), (lerp(a, b, .42), (o+n)/2+.5), .2)):
            c0 = [(p[0]+u, -(p[1]+v), hp) for u, v in ((-r, r), (r, r), (r, -r), (-r, -r))]
            c1 = [(q[0]+u, -(q[1]+v), hq) for u, v in ((-r, r), (r, r), (r, -r), (-r, -r))]
            for j in range(4):
                k.s.face(PALE, [c0[j-1], c0[j], c1[j], c1[j-1]])


def scoreboard(k):
    a, b = rings(1)[GAP[0]], rings(1)[GAP[-1]+1]
    e = k.edge(b, a)                 # faces the pitch
    d = inset([a, b], -1.6)
    k.mass(k.s, WHITE, [a, b, d[1], d[0]], 11, 22)
    e.panel(k.s, '1d2328', 1.2, e.width-2.4, 12, 21, .05)
    for i in range(1, 12):
        e.panel(k.s, '2c353b', 1.2+i*(e.width-2.4)/12, .05, 12, 21, .09)
    for t in (.15, .5, .85):
        p = lerp(lerp(a, b, t), lerp(d[0], d[1], t), .5)
        k.box(k.s, GREY, p[0]-.5, p[0]+.5, p[1]-.5, p[1]+.5, BASE, 11, False)


def masts(k):
    """Three legged light towers with a tilted lamp frame."""
    c = P([(620, 615)])[0]
    for x, z in [(33.7-OX, -96.3-OZ), (-72.5-OX, -63.8-OZ), (-15.2-OX, 103-OZ), (83-OX, 71-OZ)]:
        dx, dz = c[0]-x, c[1]-z
        s = hypot(dx, dz)
        ux, uz = dx/s, dz/s
        legs = [(x+uz*2.6, z-ux*2.6), (x-uz*2.6, z+ux*2.6), (x-ux*4, z-uz*4)]
        top = (x+ux*1.5, z+uz*1.5)
        H = 44
        for p in legs:
            for j in range(4):
                g = lambda t: [(p[0]+(top[0]-p[0])*t*.85+u, -(p[1]+(top[1]-p[1])*t*.85+v), BASE+(H-BASE)*t)
                               for u, v in ((-.2, .2), (.2, .2), (.2, -.2), (-.2, -.2))]
                lo, hi = g(0), g(1)
                k.s.face(STEEL, [lo[j-1], lo[j], hi[j], hi[j-1]])
        for i in range(1, 9):
            t = i/9
            r = [lerp(p, top, t*.85) for p in legs]
            h = BASE+(H-BASE)*t
            for j in range(3):
                e = k.edge(r[j-1], r[j])
                e.ledge(k.s, STEEL, 0, e.width, h-.1, h+.1, .12)
        a, b = (top[0]-uz*4.6, top[1]+ux*4.6), (top[0]+uz*4.6, top[1]-ux*4.6)
        f = k.edge(a, b)
        if f.out.x*ux-f.out.y*uz < 0:
            f = k.edge(b, a)
        f.ledge(k.s, GREY, 0, f.width, H-3, H+3.4, .5)
        for r in range(4):
            for i in range(6):
                f.panel(k.l, 'f4f1e2', .35+i*1.5, 1.15, H-2.6+r*1.5, H-1.5+r*1.5, .55)


def wing(k):
    """Saw-tooth halls behind the main stand."""
    a, b, c, d = P([(362, 570), (428, 551), (497, 800), (432, 818)])
    for e in k.mass(k.s, CHALK, [a, b, c, d], BASE, 12):
        n = max(1, round(e.width/5.8))
        for i in range(n):
            u = i*e.width/n
            k.glazing(e, u+.5, u+e.width/n-.5, .4, 4.2, 3, 1, .45, depth=.05)
            k.glazing(e, u+.5, u+e.width/n-.5, 5.6, 10.4, 3, 2, .3, depth=.05)
            e.ledge(k.s, WHITE, u, .5, 0, 12, .5)
        e.ledge(k.s, WHITE, 0, e.width, 11.4, 12.2, .6)
        if e.width > 80 and e.out.x < 0:
            e.ledge(k.s, WHITE, e.width*.4, 16, 4.2, 4.7, 4)
            e.panel(k.l, 'ead9b2', e.width*.4+.5, 15, 3.9, 4.15, .3)
    for i in range(9):
        t0, t1, t2 = i/9, (i+.24)/9, (i+1)/9
        p, q, r = [(lerp(a, d, t), lerp(b, c, t)) for t in (t0, t1, t2)]
        z = lambda v, h: (v[0], -v[1], h)
        k.s.face(GREY, [z(p[0], 12.1), z(q[0], 12.1), z(q[1], 12.1), z(p[1], 12.1)])
        k.g.face('5b707a', [z(q[1], 12.1), z(q[0], 12.1), z(q[0], 15.4), z(q[1], 15.4)])
        k.s.face(CLOTH, [z(q[0], 15.4), z(r[0], 12.4), z(r[1], 12.4), z(q[1], 15.4)])
        for s, v in ((q[0], r[0]), (r[1], q[1])):
            hs = (15.4, 12.4) if s is q[0] else (12.4, 15.4)
            k.s.face(WHITE, [z(v, 12), z(s, 12), z(s, hs[0]), z(v, hs[1])])
    # Higher spine between the wing and the stand.
    s = P([(428, 551), (440, 548), (512, 800), (497, 800)])
    k.mass(k.s, PALE, s, BASE, 21.5)


def halls(k):
    """Two green roofed sports halls joined by a lower block."""
    north = P([(153, 612), (298, 575), (338, 690), (187, 733)])
    south = P([(210, 795), (355, 752), (398, 862), (240, 912)])
    joint = P([(187, 733), (338, 690), (355, 752), (210, 795)])
    for q, top in ((north, 21), (south, 21)):
        for e in k.mass(k.s, 'd3cfc4', q, BASE, top):
            n = max(2, round(e.width/6.5))
            for i in range(n):
                u = i*e.width/n
                k.glazing(e, u+.7, u+e.width/n-.7, .5, 4, 3, 1, .4, depth=.05)
                k.glazing(e, u+.7, u+e.width/n-.7, 13.5, 18.6, 3, 2, .22, depth=.05)
                e.ledge(k.s, CHALK, u, .7, 0, top, .5)
            e.panel(k.s, 'b9b4a8', 0, e.width, 5.5, 5.8, .06)
            e.ledge(k.s, WHITE, 0, e.width, top-.8, top+1, .35)
        c = [sum(p[i] for p in q)/4 for i in (0, 1)]
        k.flat(k.s, '3f8a66' if q is north else '458b78', [lerp(p, c, .03) for p in q], top+.06)
        k.flat(k.s, WHITE, q, top+.03)
    for e in k.mass(k.s, CHALK, joint, BASE, 14):
        if e.width > 30:
            k.glazing(e, 1, e.width-1, .5, 13, 16, 4, .3, depth=.05)
    for t0, t1, c, h in ((.55, .95, 'a7a197', 16.4), (.42, .54, '4d5459', 15.2)):
        a, b, c2, d = joint
        k.mass(k.s, c, [lerp(a, b, t0), lerp(a, b, t1), lerp(d, c2, t1), lerp(d, c2, t0)], 14, h)
    # Glazed barrel over the entrance on the north side.
    a, b = P([(138, 604), (290, 565)])
    a2, b2 = P([(131, 578), (281, 541)])
    k.mass(k.s, CHALK, [a, b, b2, a2], BASE, 5)
    for j in range(5):
        p0, p1 = j/5, (j+1)/5
        h = lambda t: 5+4*sin(pi*t)
        k.strip(k.g, '55717c', '6d8a94', [lerp(b2, b, p0), lerp(a2, a, p0)], h(p0), [lerp(b2, b, p1), lerp(a2, a, p1)], h(p1))
    w = k.edge(b2, a2)
    k.glazing(w, .5, w.width-.5, .3, 4.6, 20, 1, .5, depth=.05)


def tent(k):
    """White ribbed tent hall at the south-west corner."""
    a, b, c, d = P([(143, 965), (345, 925), (358, 1012), (160, 1042)])
    n, m = 16, 8
    grid = []
    for i in range(n+1):
        t = i/n
        p, q = lerp(a, b, t), lerp(d, c, t)
        dip = .7 if i % 2 else 0
        fade = min(1, .55+3*min(t, 1-t))
        grid.append([(*lerp(p, q, j/m), 3+(11.5*fade-dip)*sin(pi*j/m)**.75) for j in range(m+1)])
    for i in range(n):
        for j in range(m):
            f = [grid[i][j], grid[i][j+1], grid[i+1][j+1], grid[i+1][j]]
            k.s.face([CLOTH, CLOTH, 'e2e4e2', 'e2e4e2'] if i % 2 == 0 else ['e2e4e2', 'e2e4e2', CLOTH, CLOTH], [(x, -z, h) for x, z, h in f])
    for e in k.mass(k.s, PALE, [a, b, c, d], BASE, 3):
        k.glazing(e, 1, e.width-1, .4, 2.6, round(e.width/4), 1, .35, depth=.05)
    for row, flip in ((grid[0], 0), (grid[-1], 1)):
        for j in range(m):
            p, q = row[j], row[j+1]
            f = [(p[0], -p[1], 3), (q[0], -q[1], 3), (q[0], -q[1], q[2]), (p[0], -p[1], p[2])]
            k.g.face('5f7680', f if flip else f[::-1])


if __name__ == '__main__':
    k = Site('Tancheon stadium', 2002, (.8, .72, .55))
    ground(k)
    stands(k)
    roof(k)
    scoreboard(k)
    masts(k)
    wing(k)
    halls(k)
    tent(k)
    k.save('seongnam-tancheon-stadium')
