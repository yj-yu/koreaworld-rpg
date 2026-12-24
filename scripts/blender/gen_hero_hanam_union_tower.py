"""Union Tower in Hanam with the S shaped office wing and the oval gym.

Metres, X east, Y north, origin in the middle of the tower foot. The oval
shaft, the wider head that leans out to the southwest, the sloping glass on
the head, the round crown and all roofs follow a satellite view. Heights of
the head and crown are scaled from the shadow of the tower on the same view.
Joints, tints, doors and lighting are estimates.
"""
from math import atan2, cos, hypot, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WHITE, PALE, JOINT, GREY, DARK, PAVE = 'e9ebe8', 'd6dbd9', 'b9c2c2', 'a5acab', '2f393d', 'b8b3a8'
GRASS, SOLAR, CONC = '8f9564', ('26313d', '2b3745', '222c37'), 'c3c1b8'
BASE = -4.5
N = 40
HEAD = [(8.1, 13.1), (6.5, 13.9), (4.7, 14.5), (2.7, 14.4), (.5, 13.6), (-1.6, 12.4), (-4.1, 10.1), (-6, 7.6), (-7.7, 4.6), (-9.3, 1.3),
        (-10.3, -1.5), (-11, -4.2), (-11.1, -6.6), (-10.6, -9), (-9.3, -12.3), (-8, -13.6), (-6.3, -14.7), (-3.8, -15), (-1.3, -14.6),
        (.7, -13.9), (2.4, -13), (4.1, -11.5), (5.7, -9.7), (7.9, -5.9), (9.4, -1.8), (10, .8), (10.5, 3.6), (10.6, 6.2), (10.4, 8.6), (9.2, 11.9)]


def ray(poly, a):
    """Distance from the centre to an outline in one direction."""
    c, s = cos(a), sin(a)
    for p, q in zip(poly, poly[1:]+poly[:1]):
        u, v = q[0]-p[0], q[1]-p[1]
        d = c*v-s*u
        if abs(d) < 1e-9:
            continue
        r, t = (p[0]*v-p[1]*u)/d, (p[0]*s-p[1]*c)/d
        if r > 0 and -1e-6 <= t <= 1+1e-6:
            return r
    raise ValueError(a)


def loop(x, y, r, n=N):
    return [(x+r(2*pi*i/n)*cos(2*pi*i/n), y+r(2*pi*i/n)*sin(2*pi*i/n)) for i in range(n)]


def oval(a, b, turn):
    return lambda t: a*b/hypot(b*cos(t-turn), a*sin(t-turn))


TURN = radians(74)
SHAFT = loop(0, 0, oval(13, 9, TURN))
TOP = loop(-4, -.5, lambda a: ray(HEAD, a))
CROWN = loop(-6.7, -2.6, lambda a: 7.75)


def mix(p, q, t):
    return [(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t) for a, b in zip(p, q)]


def grow(p, d):
    n = len(p)
    out = []
    for i in range(n):
        ux, uy = p[(i+1) % n][0]-p[i-1][0], p[(i+1) % n][1]-p[i-1][1]
        s = hypot(ux, uy)
        out.append((p[i][0]+uy/s*d, p[i][1]-ux/s*d))
    return out


def quad(mat, color, p, q, lo, hi, i, j):
    mat.face(color, [(*p[i], lo), (*p[j], lo), (*q[j], hi), (*q[i], hi)])


def ring(mat, color, p, q, lo, hi, skip=()):
    for i in range(len(p)):
        if i not in skip:
            quad(mat, color(i) if callable(color) else color, p, q, lo, hi, i, (i+1) % len(p))


def hoop(k, color, p, lo, hi, out):
    """Belt that stands out from a wall."""
    o = grow(p, out)
    ring(k.s, color, o, o, lo, hi)
    ring(k.s, color, o, p, hi, hi)
    ring(k.s, GREY, p, o, lo, lo)


def bars(k, color, p, q, lo, hi, w, out, every=1, pick=None):
    """Upright bars on the joints between two rings."""
    a, b = grow(p, out), grow(q, out)
    n = len(p)
    for i in range(0, n, every):
        if pick and not pick(i):
            continue
        j = (i+1) % n
        s, t = w/hypot(a[j][0]-a[i][0], a[j][1]-a[i][1]), w/hypot(b[j][0]-b[i][0], b[j][1]-b[i][1])
        c, d = mix(a, a[1:]+a[:1], s)[i], mix(b, b[1:]+b[:1], t)[i]
        k.s.face(color, [(*a[i], lo), (*c, lo), (*d, hi), (*b[i], hi)])


def bearing(i):
    """0 = north, 1 = south for the middle of one bay."""
    a = 2*pi*(i+.5)/N
    return (1-sin(a))/2


def tower(k):
    rng = k.rng
    low, high, eave = 5, 78, 90
    strip = {9, 10}
    ring(k.s, CONC, SHAFT, SHAFT, BASE, .15)
    # Glazed lobby below a white canopy ring.
    for i in range(N):
        lit = i % 5 != 2
        quad(k.l if lit else k.g, 'a5a18e' if lit else '51646a', SHAFT, SHAFT, .15, 4.3, i, (i+1) % N)
    bars(k, WHITE, SHAFT, SHAFT, .15, 4.3, .14, .07)
    for h in (1.2, 2.25, 3.3):
        g = grow(SHAFT, .05)
        ring(k.s, PALE, g, g, h, h+.07)
    ring(k.s, WHITE, SHAFT, SHAFT, 4.3, low)
    hoop(k, WHITE, SHAFT, 4.3, 4.95, 1.6)
    # Curtain wall: green tint in the north, a dark lift strip, paler panes south.
    rows = 12
    for r in range(rows):
        a, b = low+(high-low)*r/rows, low+(high-low)*(r+1)/rows
        for i in range(N):
            t = bearing(i)
            if i in strip:
                m, c = k.g, ('2f4644', '354d4a')[r % 2]
            elif t < .62:
                m, c = k.g, rng.choice(('6f9a8b', '78a393', '80a99a', '6a9488'))
            else:
                m, c = k.g, rng.choice(('93abac', '9db4b4', '8aa3a6', 'a5bab9'))
            if i in (8, 11, 30) and r % 2:
                m = k.l
            quad(m, c, SHAFT, SHAFT, a, b, i, (i+1) % N)
        g = grow(SHAFT, .06)
        ring(k.s, JOINT if r % 3 else WHITE, g, g, a, a+(.16 if r % 3 else .42))
    bars(k, PALE, SHAFT, SHAFT, low, high, .16, .11)
    bars(k, WHITE, SHAFT, SHAFT, low, high, .5, .16, 1, lambda i: i in (9, 11))
    # Head: grows out of the shaft, most of all to the southwest.
    steps = 6
    f = lambda t: t*t*(3-2*t)
    for r in range(steps):
        t0, t1 = r/steps, (r+1)/steps
        p, q = mix(SHAFT, TOP, f(t0)), mix(SHAFT, TOP, f(t1))
        h0, h1 = high+(eave-high)*t0, high+(eave-high)*t1
        for i in range(N):
            south = 21 <= i <= 34
            c = ('dfe3e1', 'e6e9e6')[(i+r) % 2] if south else rng.choice(('7fa49c', '88ada5', '8fb2ab'))
            spot = south and r == 2 and i in (23, 24, 28, 29)
            quad(k.g if spot or not south else k.s, '1f292d' if spot else c, p, q, h0, h1, i, (i+1) % N)
        g = grow(p, .05)
        ring(k.s, JOINT, g, g, h0, h0+.12)
        bars(k, PALE, p, q, h0, h1, .13, .07, 1, lambda i: not 21 <= i <= 34)
    ring(k.l, lambda i: '8ea9ad' if i % 4 else '7f9a9e', TOP, TOP, eave, 92.6)
    bars(k, WHITE, TOP, TOP, eave, 92.6, .16, .07)
    hoop(k, WHITE, TOP, eave-.25, eave+.15, .2)
    hoop(k, WHITE, TOP, 92.6, 93.2, .35)
    # Blue glass slope between the head and the crown, white shell in the south.
    levels = [(0, 93.2), (.34, 95.2), (.68, 96.9), (1, 98)]
    inner = grow(TOP, -.15)
    for (t0, h0), (t1, h1) in zip(levels, levels[1:]):
        p, q = mix(inner, CROWN, t0), mix(inner, CROWN, t1)
        for i in range(N):
            glassy = not 20 <= i <= 34
            c = rng.choice(('5d7f98', '668aa3', '57788f')) if glassy else 'eef0ed'
            quad(k.g if glassy else k.s, c, p, q, h0, h1, i, (i+1) % N)
        bars(k, 'c9d4d8', p, q, h0, h1, .13, .06, 1, lambda i: not 20 <= i <= 34)
        g = grow(q, .05)
        ring(k.s, 'c9d4d8', grow(q, .12), g, h1, h1+.02)
    ring(k.s, WHITE, CROWN, CROWN, 98, 98.7)
    ring(k.l, lambda i: '6d868f' if i % 3 else '7a929a', CROWN, CROWN, 98.7, 102.3)
    bars(k, WHITE, CROWN, CROWN, 98.7, 102.3, .16, .08)
    for h in (99.7, 101.7):
        g = grow(CROWN, .06)
        ring(k.s, PALE, g, g, h, h+.08)
    ring(k.s, WHITE, CROWN, CROWN, 102.3, 105.4)
    hoop(k, WHITE, CROWN, 102.3, 102.65, .3)
    hoop(k, WHITE, CROWN, 105, 105.8, .25)
    rim = grow(CROWN, -.6)
    ring(k.s, WHITE, CROWN, rim, 105.8, 105.8)
    ring(k.s, PALE, rim[::-1], rim[::-1], 103.6, 105.8)
    k.s.face('9b9a90', [(*p, 103.6) for p in rim])
    # Roof plant as seen from above: dark well in the north, panels in the west.
    x, y = -6.7, -2.6
    k.box(k.g, '3a4146', x-4.4, x+2.2, -(y+5.6), -(y+1.9), 103.6, 103.75)
    for i in range(3):
        for j in range(3):
            k.box(k.g, SOLAR[(i+j) % 3], x-4.7+i*1.5, x-3.4+i*1.5, -y+.9+j*1.35, -y+2.05+j*1.35, 103.9, 104, False)
    for a, b, w, d, h in ((1.8, .4, 2.2, 1.6, 1.3), (2.6, -3.4, 1.8, 2.6, 1.1), (3.2, 2.8, 1.8, 1.4, 1.5), (-1, 4, 2, 1.2, .8)):
        k.box(k.s, GREY, x+a, x+a+w, -y+b, -y+b+d, 103.6, 103.6+h)
    # Small service frames beside the crown.
    k.box(k.s, WHITE, 2.4, 4.4, 2.4, 4.6, 93, 94.6)
    k.box(k.s, WHITE, -15.4, -14.6, -.6, .3, 93.1, 94.2)
    # Doors in the north and the south.
    for a, side in ((9, 1), (29, -1)):
        x, y = (SHAFT[a][0]+SHAFT[a+2][0])/2, (SHAFT[a][1]+SHAFT[a+2][1])/2
        z = -y
        d = (z-3.2, z+.4) if side > 0 else (z-.4, z+3.2)
        k.box(k.s, PAVE, x-3.6, x+3.6, d[0]-1*(side > 0), d[1]+1*(side < 0), BASE, .15)
        k.box(k.s, WHITE, x-3, x+3, *d, 3.05, 3.4)
        for u in (-2.7, 2.5):
            v = d[0]+.2 if side > 0 else d[1]-.4
            k.box(k.s, WHITE, x+u, x+u+.2, v, v+.2, .15, 3.05)
        q = (z-.6, z+.2) if side > 0 else (z-.2, z+.6)
        k.box(k.s, GREY, x-2.2, x+2.2, *q, .15, 3.05)
        e = k.edge((x+2.2, q[0]), (x-2.2, q[0])) if side > 0 else k.edge((x-2.2, q[1]), (x+2.2, q[1]))
        for u in range(4):
            e.panel(k.l, '9c9c8c', .08+u*1.09, .97, .2, 2.7, .03)
        k.box(k.l, 'efe6cf', x-.8, x+.8, d[0]+1, d[0]+1.5, 3, 3.06)


def walk(pts, n):
    """Even stations along a line given as x east, z south of the map origin."""
    p = [(x+34.07, -(z+17.3)) for x, z in pts]
    s = [0]
    for a, b in zip(p, p[1:]):
        s.append(s[-1]+hypot(b[0]-a[0], b[1]-a[1]))
    out, j = [], 0
    for i in range(n+1):
        d = s[-1]*i/n
        while j < len(p)-2 and s[j+1] < d:
            j += 1
        t = (d-s[j])/(s[j+1]-s[j])
        out.append((p[j][0]+(p[j+1][0]-p[j][0])*t, p[j][1]+(p[j+1][1]-p[j][1])*t))
    return out


def strip(mat, color, a, b, ha, hb):
    """Surface between two lines, a on the right when walking along b."""
    for i in range(len(a)-1):
        c = color[i % len(color)] if isinstance(color, tuple) else color
        mat.face(c, [(*a[i], ha(i)), (*a[i+1], ha(i+1)), (*b[i+1], hb(i+1)), (*b[i], hb(i))])


def shift(p, d):
    out = []
    for i in range(len(p)):
        a, b = p[max(i-1, 0)], p[min(i+1, len(p)-1)]
        ux, uy = b[0]-a[0], b[1]-a[1]
        s = hypot(ux, uy)
        out.append((p[i][0]+uy/s*d, p[i][1]-ux/s*d))
    return out


def wall(k, line, lo, hi, color):
    """Wall seen from the right of the walking direction."""
    strip(k.s, color, line, line, lo, hi)


SOUTH = [(-160.7, -45.3), (-156.9, -37.3), (-151.3, -30.3), (-144.4, -24.2), (-134.1, -16.9), (-121.7, -11.3), (-109.7, -7.9), (-98, -7.2), (-86.6, -8), (-74.5, -11.1), (-64.9, -14.3), (-58, -15.5), (-49.3, -15.9), (-43, -14.6)]
NORTH = [(-145.2, -51.9), (-140.5, -45.4), (-134.9, -39.8), (-128.7, -34.7), (-118, -29.1), (-111.2, -26.7), (-104.7, -25.6), (-94.6, -25.6), (-86.8, -26.6), (-78.3, -29.3), (-68.2, -32.5), (-62.4, -33.6), (-52.7, -34), (-45, -33.2)]


def offices(k):
    """Two storeys of glass under a white edge and a planted roof."""
    n, h = 32, 10
    s, t = walk(SOUTH, n), walk(NORTH, n)
    c = lambda v: lambda i: v
    for line, flip in ((s, 0), (t, 1)):
        p = line[::-1] if flip else line
        inn = shift(p, -.9)
        wall(k, p, c(BASE), c(.35), CONC)
        strip(k.s, PAVE, p, inn, c(.35), c(.35))
        for i in range(n):
            lit = k.rng.random() < .3
            for a, b in ((.35, 3.9), (4.5, 8.3)):
                m = k.l if lit else k.g
                tint = '8b9083' if lit else k.rng.choice(('4d6269', '586d73', '455a62'))
                m.face(tint, [(*inn[i], a), (*inn[i+1], a), (*inn[i+1], b), (*inn[i], b)])
        g = shift(p, -.84)
        wall(k, g, c(3.9), c(4.5), PALE)
        for i in range(n+1):
            q = p[i]
            r = inn[i]
            u = ((q[0]-r[0])/.9, (q[1]-r[1])/.9)
            v = (-u[1]*.14, u[0]*.14)
            # Fins between the panes catch the light from the side.
            a, b = (r[0]-v[0], r[1]-v[1]), (r[0]+v[0], r[1]+v[1])
            a1, b1 = (a[0]+u[0]*.55, a[1]+u[1]*.55), (b[0]+u[0]*.55, b[1]+u[1]*.55)
            for x, y in ((a, a1), (a1, b1), (b1, b)):
                k.s.face(WHITE, [(*x, .35), (*y, .35), (*y, 8.3), (*x, 8.3)])
        strip(k.s, 'cfd2ce', p[::-1], inn[::-1], c(8.3), c(8.3))
        wall(k, p, c(8.3), c(10.6), WHITE)
        back = shift(p, -.7)
        strip(k.s, WHITE, p, back, c(10.6), c(10.6))
        wall(k, back[::-1], c(h), c(10.6), PALE)
    strip(k.s, (GRASS, '8a9060', '959a69'), shift(s, -.7), shift(t, .7), c(h), c(h))
    for a, b in ((t[0], s[0]), (s[-1], t[-1])):
        k.s.face(PALE, [(*a, BASE), (*b, BASE), (*b, 10.6), (*a, 10.6)])
        k.s.face(PALE, [(*b, h), (*a, h), (*a, 10.6), (*b, 10.6)])
    o = lambda x, z: (x+34.07, z+17.3)
    x, z = o(-115, -27)
    k.box(k.s, WHITE, x, x+7.5, z+1, z+9, h, h+2.6)
    k.box(k.s, GREY, x+1, x+6.5, z+2, z+8, h+2.6, h+3.2)
    x, z = o(-97, -19)
    k.box(k.s, 'b9ad93', x, x+14, z, z+5, h, h+1.6)
    # Two fields of solar panels, tilted south and turned with the wing.
    for ox, oz, turn, cols, rows, w in ((-120, -17.5, -.1, 9, 2, 1.9), (-80, -22.5, .22, 14, 4, 2.05)):
        x0, z0 = o(ox, oz)
        co, si = cos(turn), sin(turn)
        for r in range(rows):
            for i in range(cols):
                def at(u, v, hh):
                    return (x0+u*co+v*si, -(z0-u*si+v*co), hh)
                u, v = i*w, r*2.9
                q = [at(u, v+2.3, h+.7), at(u+w-.12, v+2.3, h+.7), at(u+w-.12, v, h+1.6), at(u, v, h+1.6)]
                k.g.face(SOLAR[(i*3+r) % 3], q)
                k.s.face('8d9496', [(a, b, e-.05) for a, b, e in reversed(q)])
            q = [at(0, v+.05, h), at(cols*w, v+.05, h), at(cols*w, v+.05, h+1.55), at(0, v+.05, h+1.55)]
            k.s.face(GREY, q)
            k.s.face(GREY, q[::-1])


def tail(k, right, left, n, top, sunk, ramp):
    """Falling end of the wing: two white walls beside a ramp and a green bank."""
    r, l = walk(right, n), walk(left, n)
    c = lambda v: lambda i: v
    edge = lambda i: top(i/n)
    ri, li = shift(r, -.6), shift(l, .6)
    for line, inner, f in ((r, ri, edge), (l[::-1], li[::-1], lambda i: edge(n-i))):
        wall(k, line, c(BASE), f, WHITE)
        strip(k.s, WHITE, line, inner, f, f)
        wall(k, inner[::-1], lambda i, f=f: f(n-i)-sunk, lambda i, f=f: f(n-i), PALE)
    floor = lambda i: edge(i)-sunk
    m = [(a[0]+(b[0]-a[0])*ramp, a[1]+(b[1]-a[1])*ramp) for a, b in zip(ri, li)]
    strip(k.s, ('7b7f7c', '828682'), ri, m, floor, floor)
    strip(k.s, (GRASS, '8a9060'), m, li, floor, lambda i: edge(i)-.3)
    for a, b, i in ((l[0], r[0], 0), (r[-1], l[-1], n)):
        k.s.face(PALE, [(*a, BASE), (*b, BASE), (*b, edge(i)), (*a, edge(i))])


def wings(k):
    tail(k, [(-122.2, -99.7), (-131.4, -95.9), (-144.5, -88.5), (-155.5, -76.3), (-159.9, -67), (-161.8, -55.1), (-160.7, -45.3)],
         [(-115.2, -96), (-127.8, -90.5), (-132.6, -87.6), (-137.5, -83.5), (-142.1, -78.3), (-144.8, -73.7), (-147, -67.9), (-147.2, -62.2), (-146.8, -57.2), (-145.2, -51.9)],
         14, lambda t: 1.4+8.6*min(1, t*1.15), 1.1, .45)
    tail(k, [(-23.3, 6), (-21.9, 13), (-22, 19.2), (-23, 25.7), (-24.6, 31.1), (-30.7, 42.5), (-39.4, 53.2), (-46.2, 60.1), (-53.9, 66.1), (-64.8, 72.4)],
         [(-15.7, 7), (-15.3, 13.9), (-16.5, 26.8), (-20.1, 40.1), (-23, 49), (-27.7, 59.3), (-39, 74.6)],
         14, lambda t: 8-7.2*t, 1.1, .55)
    # Low flat link between the wing and the tower, open in front of the doors.
    a = [(-43, -14.6), (-45, -33.2), (-40, -32.3)]
    p = [(x+34.07, z+17.3) for x, z in a]+[(-4.3, -12), (-8.4, -5), (-9.3, 0)]
    k.mass(k.g, '53686e', [(x*.995, z*.995) for x, z in p], BASE, 4.4)
    k.mass(k.s, WHITE, p, 4.4, 5.1)


GYM = [(-9.4, -23), (-12.6, -20.6), (-15.1, -15.7), (-14.9, -8.9), (-13.6, -3.5), (-9.4, 3.6), (-2.5, 10.1), (6.3, 14.6), (14.4, 17.4), (19.7, 18.9), (26, 18.8),
       (32.5, 16.4), (36.4, 13.9), (38.8, 8.8), (39, 3.2), (37.9, -1.4), (35.3, -6), (32.5, -9.6), (28.7, -13.7), (23.3, -18.2), (13.5, -23.6), (4.6, -25.5), (-3.5, -25.2)]
HALL = [(-15, -15), (-12, -21.8), (-3.4, -25.1), (7.5, -24), (19.5, -18.8), (24, -12), (25.1, -6), (21, 3), (15, 6.8), (7.5, 7.5), (0, 7.1), (-9.7, -1.5), (-14.6, -9)]


def gym(k):
    """Oval hall: high white roof inside a lower tiled one."""
    n = 36
    x, y = 12+34.07, 3.5-17.3
    out = loop(x, y, lambda a: ray([(u-12, -(v+3.5)) for u, v in reversed(GYM)], a), n)
    hx, hy = 5+34.07, 9.5-17.3
    up = loop(hx, hy, lambda a: ray([(u-5, -(v+9.5)) for u, v in reversed(HALL)], a), n)
    ring(k.s, CONC, out, out, BASE, .6)
    for i in range(n):
        if i % 4 < 2:
            quad(k.l if i % 8 < 2 else k.g, '7f918f' if i % 8 < 2 else '586d73', out, out, .6, 3.4, i, (i+1) % n)
        else:
            quad(k.s, PALE, out, out, .6, 3.4, i, (i+1) % n)
    bars(k, WHITE, out, out, .6, 3.4, .16, .07)
    for r in range(4):
        a, b = 3.4+r*1.15, 3.4+(r+1)*1.15
        ring(k.s, ('dfe2df', 'e6e8e5')[r % 2], out, out, a, b)
    hoop(k, WHITE, out, 3.2, 3.5, .25)
    hoop(k, WHITE, out, 7.6, 8.5, .35)
    rim = grow(out, -1.1)
    ring(k.s, 'f2f3f0', out, rim, 8.5, 8.5)
    ring(k.s, PALE, rim[::-1], rim[::-1], 8, 8.5)
    k.s.face('cfd3d0', [(*p, 8) for p in rim])
    # Seams of the lower roof show where it is widest, in the southeast.
    for i in range(9):
        k.box(k.s, 'bcc2bf', 58+i*1.4, 58.08+i*1.4, 11+i*1.1, 27.5+min(i, 5)*.6, 8.02, 8.05)
    for i in range(7):
        k.box(k.s, 'bcc2bf', 54+i, 68, 12+i*2.4, 12.08+i*2.4, 8.02, 8.05)
    # Grey sloping band under the edge of the high roof.
    foot = [p if hypot(p[0]-q[0], p[1]-q[1]) < .6 else q for p, q in zip(up, grow(up, 1.8))]
    clip = []
    for p, q in zip(up, foot):
        d = min(hypot(p[0]-u, p[1]-v) for u, v in out)
        clip.append(q if d > 4 else p)
    ring(k.g, lambda i: ('7f8f91', '879799')[i % 2], clip, up, 8, 11.7)
    hoop(k, WHITE, up, 11.7, 12.3, .3)
    ring(k.s, 'f4f4ef', grow(up, .3), mix(up, [(hx, hy)]*n, .5), 12.3, 12.75)
    k.s.face('f4f4ef', [(*p, 12.75) for p in mix(up, [(hx, hy)]*n, .5)])
    for i in range(0, n, 2):
        a, b = up[i], mix(up, [(hx, hy)]*n, .5)[i]
        c, d = mix(up, up[1:]+up[:1], .05)[i], b
        k.s.face('d9dcd7', [(*a, 12.33), (*c, 12.33), (*d, 12.78)])
    # Entrance block in the south.
    x0, z0 = 9.5+34.07, 15.5+17.3
    k.box(k.s, WHITE, x0, x0+6, z0-1, z0+6, 3.4, 4)
    k.box(k.s, GREY, x0+.4, x0+5.6, z0-1, z0+3.4, BASE, 3.4)
    e = k.edge((x0+.4, z0+3.4), (x0+5.6, z0+3.4))
    for i in range(4):
        e.panel(k.l, '9c9c8c', .3+i*1.17, 1.05, .2, 2.7, .03)
    for a in (x0+.2, x0+5.6):
        k.box(k.s, WHITE, a, a+.2, z0+5.6, z0+5.8, BASE, 3.4)
    k.box(k.s, PAVE, x0-.4, x0+6.4, z0+3.2, z0+6.6, BASE, .1)


def stage(k):
    """White membrane over the open air stage on the lawn."""
    back = (-9.8, -29)
    front = []
    for i in range(9):
        a = radians(118+i*17)
        front.append((-12+cos(a)*9.8, -30+sin(a)*8, 6.6 if i % 2 == 0 else 5))
    mid = [((x+back[0])/2, (y+back[1])/2, h*.82+.2) for x, y, h in front]
    for i in range(8):
        for q in ([mid[i], front[i], front[i+1], mid[i+1]], [(*back, 1.2), mid[i], mid[i+1]]):
            k.s.face(('f3f4f1', 'e8eae7')[i % 2], q)
            k.s.face('d2d6d3', q[::-1])
    for i in range(0, 9, 2):
        x, y, h = front[i]
        k.box(k.s, GREY, x-.09, x+.09, -y-.09, -y+.09, BASE, h+.7)
    k.box(k.s, CONC, back[0]-6.5, back[0]+1, -back[1]-3.5, -back[1]+4.5, BASE, .7)
    k.box(k.s, CONC, back[0]-.4, back[0]+.9, -back[1]-2.6, -back[1]+2.6, .7, 2.3)


if __name__ == '__main__':
    k = Kit('Union Tower', 105, (.62, .72, .74))
    tower(k)
    offices(k)
    wings(k)
    gym(k)
    stage(k)
    k.save('hanam-union-tower')
