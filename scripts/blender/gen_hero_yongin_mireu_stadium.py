"""Yongin Mireu Stadium: a scaled metal roof that winds round an athletics field.

Metres. Plan points are taken in a frame along the pitch and turned to true
north on export. The spiral outline, the steps in the roof, the cut at its
east end, the long tail over the south stand, the open southeast corner,
track, pitch and grey seat blocks follow an aerial view. Heights of the roof
come from shadow lengths; the podium, facade and the space under the stands
are estimates. The pitch stands on the level of the hill behind it.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

RY, P, FOOT = .205, 16.8, -36      # turn, pitch above the datum, foundation below the pitch
CONC, PALE, TRIM, DARK, METAL, PAVE = 'b4b2aa', 'cbc9c1', 'dedcd4', '353d42', 'a7b0b4', 'b9b2a5'
# Roof edge from the tip of the tail clockwise to the cut end:
# inner x, z, height, then outer x, z, height, all above the pitch.
EDGE = [(49, 143.5, 13.5, 50, 145.5, 13), (36, 122, 19, 38, 140, 12.4), (20, 116, 22, 20, 137, 11.6), (0, 110, 25, 0, 132, 11.6),
        (-20, 105, 28, -26, 129, 12), (-45, 93, 32, -55, 121, 12.6), (-62, 79, 36, -82, 108, 13), (-77, 60, 39, -107, 83, 13),
        (-88, 35, 40, -127, 55, 13), (-94, 10, 40, -138, 22, 13), (-93, -10, 39, -141, -8, 13), (-88, -35, 37, -137, -38, 13),
        (-77, -62, 35, -124, -66, 13), (-60, -82, 33, -106, -88, 13), (-40, -95, 31, -82, -106, 13), (-15, -101, 29, -52, -118, 13),
        (10, -97, 27, -18, -124.5, 12.6), (26, -87, 26, 16, -125, 12.4), (38, -70, 26, 49, -117, 12.4), (46, -50, 27, 78, -102, 12.4),
        (52, -30, 28, 103, -80, 12.6), (55.5, -10, 29, 120, -53, 13), (56, 10, 29, 130, -22, 13), (54, 30, 28, 133, 4, 13),
        (48, 52, 26, 130, 30, 12.6), (39, 70, 24, 119, 56, 12), (27, 86, 22, 98, 82, 11.4)]
SPLIT = 2
ROOF = ['bcc6cb', 'a9b6be', 'c6c7c4', 'b0b8bb', 'bfb7ac', 'b4c0c6', 'c8ccca']
GLASS = ['4a5c66', '55676f', '415159']
SEAT = ['b9b6ab', 'a6a8a4', 'c4bfb0', '989d9c']


def spline(rows, split):
    """Catmull-Rom through the rows."""
    out = []
    for i in range(len(rows)-1):
        a, b, c, d = rows[max(0, i-1)], rows[i], rows[i+1], rows[min(len(rows)-1, i+2)]
        for s in range(split):
            t = s/split
            out.append(tuple(.5*(2*q+(r-p)*t+(2*p-5*q+4*r-w)*t*t+(3*q-p-3*r+w)*t**3) for p, q, r, w in zip(a, b, c, d)))
    return out+[rows[-1]]


ST = spline(EDGE, SPLIT)
N = len(ST)-1


def roof_at(s, t):
    """Point on the roof, t from 0 at the eave to 1 at the inner edge."""
    xi, zi, hi, xo, zo, ho = s
    return xo+(xi-xo)*t, zo+(zi-zo)*t, ho+(hi-ho)*sin(t*pi/2)**.85


def front(s):
    """Wall between track and stand, seen from the centre through the roof."""
    x, z = (s[0]+s[3])/2, (s[1]+s[4])/2
    a, b, e = 58 if x < 0 else 53, 92, 2.6
    r = (abs(x/a)**e+abs(z/b)**e)**(-1/e)
    return x*r, z*r


def stand(s):
    """Section of the stand: front, walkway and back row with heights."""
    f = front(s)
    b = roof_at(s, .42)
    d = hypot(b[0]-f[0], b[1]-f[1])
    top = min(1.8+.5*d, b[2]-4.2)
    mid = 1.8+.4*d*.44
    at = lambda t: (f[0]+(b[0]-f[0])*t, f[1]+(b[1]-f[1])*t)
    return at, d, mid, top


def F(*pts):
    return [(x, -z, h) for x, z, h in pts]


def roof(k):
    ts = [0, .035, .1, .2, .34, .48, .63, .8, 1]
    for i in range(N):
        a, b = ST[i], ST[i+1]
        for j, (t0, t1) in enumerate(zip(ts, ts[1:])):
            # Each band laps over the one outside it by a small step.
            lift = .0 if j == 0 else .55
            p, q, r, s = roof_at(a, t0), roof_at(b, t0), roof_at(b, t1), roof_at(a, t1)
            up = lambda v, d: (v[0], v[1], v[2]+d)
            c = ROOF[(j*3+i//5) % len(ROOF)]
            k.s.face(c, F(up(p, lift), up(s, 0), up(r, 0), up(q, lift)))
            if j:
                k.s.face('7e898f', F(up(p, 0), up(p, lift), up(q, lift), up(q, 0)))
            if j in (2, 4, 6) and i % 2 == 0:
                m, n = up(roof_at(a, (t0+t1)/2-.02), .4), up(roof_at(b, (t0+t1)/2-.02), .4)
                m2, n2 = up(roof_at(a, (t0+t1)/2+.03), .36), up(roof_at(b, (t0+t1)/2+.03), .36)
                k.s.face('a2acb0', F(m, m2, n2, n))
        low = lambda s, t, d: (*roof_at(s, t)[:2], roof_at(s, t)[2]-d)
        for t0, t1, d0, d1 in ((0, .1, .5, 1.6), (.1, .42, 1.6, 2.6), (.42, .72, 2.6, 2), (.72, 1, 2, .7)):
            k.s.face('9aa1a3' if t0 < .7 else 'aeb4b5', F(low(a, t0, d0), low(b, t0, d0), low(b, t1, d1), low(a, t1, d1)))
        k.s.face(TRIM, F(low(a, 1, .7), low(b, 1, .7), roof_at(b, 1), roof_at(a, 1)))
        k.s.face(TRIM, F(low(b, 0, .5), low(a, 0, .5), roof_at(a, 0), roof_at(b, 0)))
        if i % 3 == 1:
            # Truss ribs below the overhang with a row of floodlights.
            for t0, t1, d0, d1 in ((.42, .72, 2.6, 2), (.72, 1, 2, .7)):
                p, q = low(a, t0, d0), low(a, t1, d1)
                k.s.face(METAL, F((*p[:2], p[2]), (*q[:2], q[2]), (*q[:2], q[2]-.9), (*p[:2], p[2]-.9)))
                k.s.face(METAL, F((*p[:2], p[2]), (*q[:2], q[2]), (*q[:2], q[2]-.9), (*p[:2], p[2]-.9))[::-1])
        if 3 < i < N-1 and i % 2:
            p, q = low(a, .93, 1.6), low(b, .93, 1.6)
            k.l.face('f0ead8', F(p, q, (q[0], q[1], q[2]-.7), (p[0], p[1], p[2]-.7))[::-1])
    # Closed fascia at the cut end and at the tip.
    for s, flip in ((ST[-1], 0), (ST[0], 1)):
        for t0, t1, d0, d1 in ((0, .1, .5, 1.6), (.1, .42, 1.6, 2.6), (.42, .72, 2.6, 2), (.72, 1, 2, .7)):
            p, q = roof_at(s, t0), roof_at(s, t1)
            f = F((p[0], p[1], p[2]-d0), (q[0], q[1], q[2]-d1), (q[0], q[1], q[2]+.6), (p[0], p[1], p[2]+.6))
            k.s.face('d5d8d6', f if flip else f[::-1])


def stands(k):
    """Two tiers with a walkway, grey seat blocks and stair aisles."""
    lo, up = 5, 6
    for i in range(2, N):
        a, b = stand(ST[i]), stand(ST[i+1])
        def strip(mat, c, t0, ha0, hb0, t1, ha1, hb1):
            mat.face(c, F((*b[0](t0), hb0), (*b[0](t1), hb1), (*a[0](t1), ha1), (*a[0](t0), ha0)))
        strip(k.s, PALE, 0, 0, 0, 0, 1.8, 1.8)
        aisle = i % 4 == 1
        for tier, rows, t0, t1, h0, h1 in ((0, lo, .02, .44, lambda s: 1.8, lambda s: s[2]), (1, up, .5, 1, lambda s: s[2]+2.6, lambda s: s[3])):
            c = 'aaa79d' if aisle else SEAT[(i//2+tier*2) % 4]
            for r in range(rows):
                u, v = t0+(t1-t0)*r/rows, t0+(t1-t0)*(r+1)/rows
                ha = [h0(a)+(h1(a)-h0(a))*(r+q)/rows for q in (0, 1)]
                hb = [h0(b)+(h1(b)-h0(b))*(r+q)/rows for q in (0, 1)]
                strip(k.s, '8b8d89' if not aisle else '9b988f', u, ha[0], hb[0], u, ha[1], hb[1])
                strip(k.s, c, u, ha[1], hb[1], v, ha[1], hb[1])
        strip(k.s, CONC, 0, 1.8, 1.8, .02, 1.8, 1.8)
        strip(k.s, CONC, .44, a[2], b[2], .5, a[2], b[2])
        strip(k.s, DARK if i % 4 == 3 else TRIM, .5, a[2], b[2], .5, a[2]+2.6, b[2]+2.6)
        strip(k.s, TRIM, 1, a[3], b[3], 1, a[3]+1.1, b[3]+1.1)
        # Back wall up to the roof, with lit rooms behind the last row.
        ra, rb = roof_at(ST[i], .42)[2]-2.6, roof_at(ST[i+1], .42)[2]-2.6
        on = k.rng.random() < .3
        strip(k.l if on else k.g, '8f8f80' if on else '3f4c53', 1, a[3]+1.1, b[3]+1.1, 1, max(ra, a[3]+1.2), max(rb, b[3]+1.2))
    # Side walls where the stand stops at the open corner.
    for s, flip in ((ST[2], 0), (ST[-1], 1)):
        at, d, mid, top = stand(s)
        for t0, t1, h0, h1 in ((0, .44, 3, mid+1.2), (.44, 1, mid+3.6, top+1.4)):
            f = F((*at(t0), FOOT if t0 else 0), (*at(t1), FOOT), (*at(t1), h1), (*at(t0), h0))
            k.s.face(PALE, f)
            k.s.face(PALE, f[::-1])
        p, q = roof_at(s, .42), roof_at(s, .12)
        f = F((*p[:2], FOOT), (*q[:2], FOOT), (*q[:2], q[2]-1.6), (*p[:2], p[2]-2.6))
        k.s.face(PALE, f if flip else f[::-1])


def storeys(k, p, q):
    """Windows of the rooms inside the podium, above the lower ground."""
    m = lambda u, h: (p[0]+(q[0]-p[0])*u, p[1]+(q[1]-p[1])*u, h)
    for lo in (-22, -16.5, -11, -5.5):
        for u0, u1 in ((.06, .47), (.53, .94)):
            on = k.rng.random() < .25
            (k.l if on else k.g).face('8f8f80' if on else k.rng.choice(GLASS), F(m(u1, lo), m(u0, lo), m(u0, lo+2.8), m(u1, lo+2.8)))
        k.s.face(TRIM, F(m(1, lo-.5), m(0, lo-.5), m(0, lo-.15), m(1, lo-.15)))


def facade(k):
    """Glass and concrete storeys below the eave, on a podium for the slope."""
    for i in range(N):
        a, b = ST[i], ST[i+1]
        tail = i < 2
        w = lambda s, t, h: (*roof_at(s, t)[:2], h)
        t = .12
        ha, hb = roof_at(a, t)[2]-1.6, roof_at(b, t)[2]-1.6
        def wall(mat, c, lo, h0, h1, d=0.):
            mat.face(c, F(w(b, t-d, lo), w(a, t-d, lo), w(a, t-d, h0), w(b, t-d, h1)))
        if i < 1:
            continue
        wall(k.s, CONC if i % 2 else 'aeaca4', FOOT, -.2, -.2)
        if i < 3:
            storeys(k, w(a, t-.004, 0), w(b, t-.004, 0))
        wall(k.s, TRIM, -.2, .6, .6, .004)
        n = 5
        p, q = w(a, t, 0), w(b, t, 0)
        m = lambda u, h, d=1.0004: ((p[0]+(q[0]-p[0])*u)*d, (p[1]+(q[1]-p[1])*u)*d, h)
        for j in range(n):
            u, v = j/n, (j+1)/n
            hu, hv = ha+(hb-ha)*u, ha+(hb-ha)*v
            for lo, x, y in ((.6, 4.9, 4.9), (5.2, hu, hv)):
                on = k.rng.random() < .22
                (k.l if on else k.g).face('8f9088' if on else k.rng.choice(GLASS), F(m(v, lo), m(u, lo), m(u, x), m(v, y)))
            k.s.face('c3c9c9', F(m(u+.02, .6, 1.001), m(u-.02, .6, 1.001), m(u-.02, hu, 1.001), m(u+.02, hu, 1.001)))
        if i == 1:
            # Inner face of the tail, toward the plaza.
            c, d = w(a, .17, 0), w(b, .17, 0)
            for color, lo, x, y in ((PALE, FOOT, 4.8, 4.8), ('9aa3a4', 4.8, ha, hb)):
                k.s.face(color, F((*c[:2], lo), (*d[:2], lo), (*d[:2], y), (*c[:2], x)))
            k.s.face(PALE, F((*p[:2], FOOT), (*c[:2], FOOT), (*c[:2], ha), (*p[:2], ha)))
        wall(k.s, TRIM, 4.8, 5.4, 5.4, .005)
        # Raking struts carry the eave from the deck.
        if i % 2 == 0:
            p, q = roof_at(a, .015), w(a, .1, 0)
            for u in (-.35, .35):
                o = lambda v, h, du: (v[0]+du, v[1]+du, h)
                k.s.face(TRIM, F(o(q, 0, u-.2), o(q, 0, u+.2), o(p, p[2]-.6, u+.2), o(p, p[2]-.6, u-.2)))
                k.s.face(TRIM, F(o(q, 0, u-.2), o(q, 0, u+.2), o(p, p[2]-.6, u+.2), o(p, p[2]-.6, u-.2))[::-1])
            c = w(a, .118, 0)
            k.box(k.s, PALE, c[0]-.45, c[0]+.45, c[1]-.45, c[1]+.45, FOOT, ha, False)


def deck_edge(s):
    x, z = s[3], s[4]
    r = hypot(x, z)
    return x*(1+5/r), z*(1+5/r)


def deck(k):
    """Walkway round the foot of the roof on a retaining wall, plaza and stair."""
    for i in range(3, N):
        a, b = ST[i], ST[i+1]
        p, q, r, s = deck_edge(a), deck_edge(b), roof_at(b, .12)[:2], roof_at(a, .12)[:2]
        k.s.face(PAVE if i % 3 else 'aca597', F((*s, 0), (*r, 0), (*q, 0), (*p, 0)))
        k.s.face(CONC if i % 2 else 'a9a79f', F((*q, FOOT), (*p, FOOT), (*p, .9), (*q, .9)))
        k.s.face(TRIM, F(*((c[0]*.998, c[1]*.998, h) for c, h in ((p, 0), (q, 0), (q, .9), (p, .9)))))
        c = .998
        k.s.face(TRIM, F((p[0]*c, p[1]*c, .9), (q[0]*c, q[1]*c, .9), (*q, .9), (*p, .9)))
        out = lambda v: (v[0]*1.0005, v[1]*1.0005)
        if i < 22 or i > N-8:
            storeys(k, out(p), out(q))
        if i % 4 == 0:
            x, z = p[0]*.985, p[1]*.985
            k.box(k.s, METAL, x-.08, x+.08, z-.08, z+.08, 0, 5, False)
            k.box(k.l, 'f0e6c8', x-.35, x+.35, z-.35, z+.35, 5, 5.25)
    # The wall returns to the building where the walkway stops.
    p, s = deck_edge(ST[3]), roof_at(ST[3], .12)[:2]
    k.s.face(PALE, F((*p, FOOT), (*s, FOOT), (*s, .9), (*p, .9)))
    k.mass(k.s, PAVE, PLAZA, FOOT, -.02, False)
    # Ground between the round field and the straight edge of the plaza.
    inner = lambda x: 92*(1-(x/53)**2.6)**(1/2.6)-.3
    outer = lambda x: 80.3+max(0, 40-x)*14/22
    xs = [18, 24, 30, 36, 40, 44, 47, 49.5, 51.5]
    for a, b in zip(xs, xs[1:]):
        k.s.face(PAVE, F((a, inner(a), -.1), (a, outer(a), -.1), (b, outer(b), -.1), (b, inner(b), -.1)))
    k.s.face(PAVE, F((51.5, inner(51.5), -.1), (51.5, 80.3, -.1), (80, 80.3, -.1)))
    n = 32
    for i in range(n):
        h = -.52*(i+1)
        k.box(k.s, 'c3bcae' if i % 2 else 'b1aa9c', *STAIR[:2], STAIR[2]+i*.95, STAIR[2]+(i+1)*.95, h-1.1, h, False)
    for x in (STAIR[0]-.5, 74.7, STAIR[1]):
        z0, z1 = STAIR[2], STAIR[2]+n*.95
        for sgn in (1, -1):
            f = F((x+.25+sgn*.25, z0, FOOT), (x+.25+sgn*.25, z1, FOOT), (x+.25+sgn*.25, z1, -.52*n+.6), (x+.25+sgn*.25, z0, .6))
            k.s.face(CONC, f[::-1] if sgn > 0 else f)
        k.s.face(TRIM, F((x, z0, .6), (x, z1, -.52*n+.6), (x+.5, z1, -.52*n+.6), (x+.5, z0, .6)))
    k.box(k.s, CONC, STAIR[0], STAIR[1], STAIR[2]+n*.95, STAIR[2]+n*.95+.4, FOOT, -.52*n)
    # Two angular stair heads and planted beds on the plaza.
    for x, z, w, d, h in ((44, 99, 9, 5, 3.6), (58, 95, 7, 4, 3.2)):
        k.mass(k.s, PALE, [(x, z), (x+w, z-1.5), (x+w-1, z+d), (x+1.5, z+d-.6)], 0, h)
        k.box(k.g, DARK, x+2, x+w-2, z+d-.5, z+d-.2, .1, h-.6)
    for x, z in ((80, 94), (90, 90), (104, 80)):
        k.box(k.s, TRIM, x, x+6, z, z+2.4, 0, .5)
        k.box(k.s, '6b7d50', x+.2, x+5.8, z+.2, z+2.2, .5, 1)


PLAZA = [(18, 94), (40, 80), (97, 78), (123, 58), (120, 84), (96, 108), (44, 108), (38, 120), (18, 112)]
STAIR = (62, 88, 108)


def field(k):
    n = 56
    edge = []
    for i in range(n):
        t = 2*pi*i/n
        x, z = cos(t)*100, sin(t)*100
        a = 58 if x < 0 else 53
        r = (abs(x/a)**2.6+abs(z/92)**2.6)**(-1/2.6)
        edge.append((x*r, z*r))
    for p, q in zip(edge, edge[1:]+edge[:1]):
        k.s.face('b9bab4', F((0, 0, -.12), (*q, -.12), (*p, -.12)))
    def oval(r, m=16):
        return [(r*sin(-pi/2+pi*j/m+o), s*42.2+r*cos(-pi/2+pi*j/m+o)) for o, s in ((0, 1), (pi, -1)) for j in range(m+1)]
    a, b = oval(36.6), oval(46.4)
    m = len(a)
    for i in range(m):
        j = (i+1) % m
        k.s.face('6685ad', F((*a[i], -.06), (*b[i], -.06), (*b[j], -.06), (*a[j], -.06)))
        k.s.face('bdbdb5', F((0, 0, -.07), (*a[i], -.07), (*a[j], -.07)))
    for q in (2, 5):
        u, v = oval(36.6+1.22*q), oval(36.72+1.22*q)
        for i in range(m):
            j = (i+1) % m
            k.s.face('d5dbe0', F((*u[i], -.03), (*v[i], -.03), (*v[j], -.03), (*u[j], -.03)))
    for z in (54, -80):
        k.s.face('6685ad', F((-2, z, -.05), (-2, z+25, -.05), (2, z+25, -.05), (2, z, -.05)))
    for i in range(12):
        z = -54+i*9
        k.s.face('557349' if i % 2 else '5f7e50', F((-36, z, 0), (-36, z+9, 0), (36, z+9, 0), (36, z, 0)))
    line = lambda x0, z0, x1, z1: k.s.face('e6e8e2', F((x0, z0, .04), (x0, z1, .04), (x1, z1, .04), (x1, z0, .04)))
    line(-34, -.08, 34, .08)
    for s in (1, -1):
        line(s*34-.08, -52.5, s*34+.08, 52.5)
        line(-34, s*52.5-.08, 34, s*52.5+.08)
        for w, d in ((20.15, 16.5), (9.15, 5.5)):
            line(-w, s*(52.5-d)-.08, w, s*(52.5-d)+.08)
            for e in (1, -1):
                line(e*w-.08, min(s*52.5, s*(52.5-d)), e*w+.08, max(s*52.5, s*(52.5-d)))
        for e in (1, -1):
            k.box(k.s, 'eceeec', e*3.72-.06, e*3.72+.06, s*52.6-.06, s*52.6+.06, 0, 2.44)
        k.box(k.s, 'eceeec', -3.78, 3.78, s*52.6-.06, s*52.6+.06, 2.44, 2.56)
    c = [[(r*cos(2*pi*i/20), r*sin(2*pi*i/20)) for i in range(21)] for r in (9, 9.2)]
    for i in range(20):
        k.s.face('e6e8e2', F((*c[0][i], .04), (*c[0][i+1], .04), (*c[1][i+1], .04), (*c[1][i], .04)))
    # Dugouts on the west side.
    for z in (-15, 6):
        k.box(k.s, PALE, -53.4, -51.6, z, z+9, 0, .2)
        k.box(k.g, '7d98a3', -53.4, -51.4, z, z+9, 2.2, 2.35)
        k.box(k.g, '7d98a3', -53.5, -53.3, z, z+9, .2, 2.2)


def world(x, z):
    return x*cos(RY)+z*sin(RY), -x*sin(RY)+z*cos(RY)


if __name__ == '__main__':
    k = Kit('Stadium', 2018, (.8, .68, .48))
    for part in (roof, stands, facade, deck, field):
        part(k)
    for m in (k.s, k.g, k.l):
        m.vertices = [(*[c*s for c, s in zip(world(x, -y), (1, -1))], h+P) for x, y, h in m.vertices]
    k.save('yongin-mireu-stadium')
