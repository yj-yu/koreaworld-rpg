"""Incheon Airport terminal 2. Run node scripts/regional-landmarks/build-bespoke.mjs incheon-airport-t2.

Metres. The origin is the gate hall of public/airports at the middle of the
airside wall, Blender -Y faces the forecourt. The plan is the mapped outline
with both halves averaged. Satellite pictures give the parts of the roof: the
dark blue hall with its light band, fifteen ribbed skylights, solar panels
and lower airside step, the bright ribbed vaults that sweep from the hall into
the forecourt arms beside a flat green strip, the pale green lobes that reach
over the hall and run on along the apron piers, and the quilted white and
glass field between them. Heights, wall glazing, the forked struts, the hall
inside and the bridge heads are estimates. The apron control tower is left
out, because it stands on the aircraft stand used by the game.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_airport_t1 import LOBBY, NAVE, PALE, STEEL, WHITE, Kit, finish, nave

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-airport-t2.glb'
AIR, HALF = 18.6, 190
NAVY, BLUE, METAL, GREEN, LEAF, RIM = '72869b', '8a9dac', 'a7b6c1', '5a9d8b', 'a3c9ab', 'e6ebe6'
# Pairs of outer and inner wall points of one side, from the forecourt tip to
# the apron tip, as (outer x, y, inner x, y) with y toward the apron.
ARM = [(362, -697, 334, -694), (380, -690, 300, -688), (391, -680, 276, -680), (391, -655, 253, -645), (386, -615, 288, -604),
       (381, -569, 321, -569), (379, -540, 328, -540), (376, -496, 328, -495), (372, -455, 327, -452), (369, -410, 325, -407),
       (364, -365, 322, -362), (361, -320, 320, -320), (358, -270, 316, -272), (356, -222, 312, -223), (355, -180, 306, -180),
       (354, -140, 300, -140), (346, -100, 294, -100), (337, -69, 290, -69), (340, -20, 290, -20), (346, 25, 292, 25), (357, 60, 298, 57),
       (368, 87, 324, 93), (386, 123, 344, 131), (398, 163, 356, 169), (408, 206, 366, 207), (416, 238, 373, 233), (422, 260, 379, 257),
       (430, 288, 378, 283), (436, 310, 375, 302), (443, 346, 362, 342), (432, 364, 372, 361), (412, 374, 396, 373)]


# Vault stations (inner x, y, outer x, y, spring height, crest height), from the hall into the arm.
VAULT = [(187, -200, 199, -62, 15, 27), (214, -204, 240, -70, 14.6, 26.6), (238, -210, 262, -79, 14.2, 26), (260, -215, 285, -95, 13.8, 25.2),
         (280, -221, 303, -112, 13.4, 24.2), (296, -229, 318, -135, 13, 23), (308, -238, 331, -168, 12.5, 21.6), (315, -250, 341, -200, 12, 20.4),
         (319, -264, 348, -232, 11.6, 19.4), (321, -282, 353, -262, 11.3, 18.7), (322, -304, 356, -290, 11.1, 18.2)]
VAULT += [(322+.02*i*22, -304-22*i, 356+.025*i*22, -290-22.6*i, 11, 18) for i in range(1, 13)]
# Pale green roof (landside x, y, apron x, y, edge height, swell): the lobe, then its two branches.
LOBE = [(82, -8, 82, -4, 23.2, 0), (86, -21, 88, 12, 23.2, 1.4), (109, -34, 112, 20, 23, 2.2), (136, -46, 140, 23.5, 22.8, 2.5), (162, -55, 172, 24.5, 22.4, 2.5),
        (190, -60, 200, 25.5, 21.8, 2.5), (218, -63, 226, 28, 21, 2.5), (245, -61, 250, 33, 20, 2.5)]
LAND_WAY = [(245, -61, 256, -12, 20, 1.6), (262, -63, 268, -26, 19.4, 1.4), (285, -73, 290, -36, 18.4, 1.3), (302, -92, 314, -47, 17, 1.2), (310, -107, 340, -72, 15.8, 1), (316, -114, 357, -98, 15, .8)]
APRON_WAY = [(256, -12, 250, 33, 20, 1.6), (275, 4, 275, 40, 19, 1.6), (300, 20, 298, 54, 17.6, 1.6), (330, 40, 318, 80, 16, 1.6), (357, 62, 327, 98, 14.8, 1.6), (369, 88, 336, 114, 14.2, 2)]
QUILT = [(268, -26, 256, -12), (290, -36, 278, 6), (314, -47, 304, 23), (340, -70, 333, 42), (357, -96, 357, 61)]
V = [0, .08, .16, .235, .34, .45, .554, .68, .69, .78, .88, 1]
H = [.8, .89, .96, 1, 1, .985, .95, .87, .75, .71, .66, .6]


def front(x):
    """Forecourt wall of the central block."""
    return -(186+15*(min(abs(x), HALF)/181)**2)


def eave(x):
    """Outer edge of the roof, over the kerb."""
    return -(195+20*(min(abs(x), HALF)/181)**2)


def roof_at(x, y):
    e = eave(x)
    v = min(1, max(0, (y-e)/(AIR+2-e)))
    for (a, h), (b, i) in zip(zip(V, H), zip(V[1:], H[1:])):
        if v <= b:
            return (33.6-2.6*(x/200)**2)*(h+(i-h)*(v-a)/(b-a))


def spot(x, v, e=0):
    """Point of the hall roof. x is the bay line at the eave, the bays widen toward the apron."""
    y = eave(x)+(AIR+2-eave(x))*v
    u = x*(1+.11*v)
    return (u, y, roof_at(u, y)+e)


def bend(x, v):
    d = .02
    lo, hi = (v-d, v+d) if v not in (.68, .69) else ((v-d, v) if v == .68 else (v, v+d))
    a, b = spot(x, max(0, lo)), spot(x, min(1, hi))
    c, e = spot(x-1, v), spot(x+1, v)
    p, q = [n-m for m, n in zip(a, b)], [n-m for m, n in zip(c, e)]
    n = [q[1]*p[2]-q[2]*p[1], q[2]*p[0]-q[0]*p[2], q[0]*p[1]-q[1]*p[0]]
    m = hypot(*n)*(1 if n[2] > 0 else -1)
    return tuple(t/m for t in n)


def hall_roof(k):
    bays = [24.5*i for i in range(-7, 8)]
    xs = [-HALF]+bays[:7]+[-NAVE, -2.4, 2.4, NAVE]+bays[8:]+[HALF]
    for a, b in zip(xs, xs[1:]):
        mid = -2.4 <= a < 2.4 and b <= 2.4
        inner = abs(a+b)/2 < NAVE
        for v, w in zip(V, V[1:]):
            c = NAVY if v < .235 or v >= .68 else BLUE
            q = [(a, v), (b, v), (b, w), (a, w)]
            if not (mid and .235 <= v < .554):
                k.face(k.panel, c, [spot(*p) for p in q], (0, 0, 1) if v != .68 else (0, 1, .1), [bend(*p) for p in q] if v != .68 else None)
                if inner and v < .8:
                    k.face(k.panel, 'e6e4dc', [spot(*p, -.8) for p in q], (0, 0, -1))
        for v, w, e in ((.232, .242, .3), (.872, .88, .25)):
            k.line('e2e7e6', spot(a, v, e), spot(b, v, e), 2 if v < .5 else 1.3)
        # Eave with its fascia and lit soffit, and the airside edge.
        fa, fb = [(front(x)-eave(x))/(AIR+2-eave(x)) for x in (a, b)]
        k.face(k.panel, WHITE, [spot(a, 0, -1.1), spot(b, 0, -1.1), spot(b, 0, .1), spot(a, 0, .1)], (0, -1, 0))
        k.face(k.panel, 'e3e3dd', [spot(a, 0, -1.1), spot(b, 0, -1.1), spot(b, fb, -1), spot(a, fa, -1)], (0, 0, -1))
        k.face(k.panel, WHITE, [spot(a, 1, -1.3), spot(b, 1, -1.3), spot(b, 1, .1), spot(a, 1, .1)], (0, 1, 0))
        for f in (.25, .5, .75):
            g = lambda x, d: spot(x, fa*f+d, -1.15-.35*(f > .3))
            m, h = (a+b)/2, min(2, (b-a)/3)
            k.face(k.glow, 'd8d2c2', [g(m-h, 0), g(m+h, 0), g(m+h, .003), g(m-h, .003)], (0, 0, -1))
    # Ribbed skylights with a hood at the light band. The middle one lights the public hall.
    for x in bays:
        for s in (-1, 1):
            k.beam('b9c6c6', spot(x+s*2.6, .235, .5), spot(x+s*2.6, .554, .5), .7, 1.1, under=False)
        n = 26 if x else 20
        if x:
            k.face(k.glass, '3d565c', [spot(x+a, v, .45) for a, v in ((-2.4, .24), (2.4, .24), (2.4, .554), (-2.4, .554))], (0, 0, 1))
        for i in range(n):
            v = .245+.305*i/n
            if x:
                k.line('93a5a3', spot(x-2.3, v, .62), spot(x+2.3, v, .62), .9)
            else:
                k.beam('c9d2d0', spot(x-2.4, v, .5), spot(x+2.4, v, .5), .4, .7)
        p = spot(x, .222)
        k.box('8395a0', p[0]-3, p[0]+3, p[1]-4, p[1]+3.4, p[2]-1, p[2]+1.7)
    for a, b in zip(bays, bays[1:]):
        for f, g in ((.3, .49), (.52, .71)):
            p, q = a+(b-a)*f, a+(b-a)*g
            k.face(k.glass, '2b323c', [spot(p, .345, .35), spot(q, .345, .35), spot(q, .48, .3), spot(p, .48, .3)], (0, 0, 1))
        m = (a+b)/2
        p = spot(m, .645)
        k.box('b4c0c6', p[0]-1.8, p[0]+1.8, p[1]-2, p[1]+2.6, p[2]-.8, p[2]+1.5)
    # The hall stands above the vaults on either side.
    for s in (-1, 1):
        for v, w in zip(V, V[1:]):
            if v != .68:
                p, q = spot(s*HALF, v), spot(s*HALF, w)
                k.face(k.panel, '8c9ba7', [(p[0], p[1], p[2]-8-4*(v > .6)), (q[0], q[1], q[2]-8-4*(v > .6)), q, p], (s, 0, 0))


def rows_of(k, line, s, u, i):
    a, b, c, d, z, r = line[i]
    return (s*(a+(c-a)*u), b+(d-b)*u, z+r*(1-(2*u-1)**2))


def sheet(k, line, s, cols, color, rim=(1, 1), joints=(), drop=1.4):
    """Swelling roof between two edges, with white rims and thin joints."""
    at = lambda i, u, e=0: (lambda p: (p[0], p[1], p[2]+e))(rows_of(k, line, s, u, i))

    def nor(i, u):
        a, b = at(i, max(0, u-.04)), at(i, min(1, u+.04))
        c, d = at(max(0, i-1), u), at(min(len(line)-1, i+1), u)
        p, q = [n-m for m, n in zip(a, b)], [n-m for m, n in zip(c, d)]
        n = [q[1]*p[2]-q[2]*p[1], q[2]*p[0]-q[0]*p[2], q[0]*p[1]-q[1]*p[0]]
        m = hypot(*n)*(1 if n[2] > 0 else -1)
        return tuple(t/m for t in n) if abs(m) > 1e-6 else (0, 0, 1)
    for i in range(len(line)-1):
        for u, v in zip(cols, cols[1:]):
            q = [(i, u), (i, v), (i+1, v), (i+1, u)]
            pts = [at(*p) for p in q]
            if hypot(*[m-n for m, n in zip(pts[0], pts[1])]) < .05:
                pts, q = pts[1:], q[1:]
            k.face(k.panel, color, pts, (0, 0, 1), [nor(*p) for p in q])
        for u in (0, 1):
            if rim[u]:
                p, q, o = at(i, u), at(i+1, u), at(i, 1-u)
                k.line(RIM, (*p[:2], p[2]+.22), (*q[:2], q[2]+.22), 1.8)
                m = (p[0]-o[0], p[1]-o[1], 0) if i or line[0][5] else (-s, 0, 0)
                k.face(k.panel, RIM, [(*p[:2], p[2]-drop), (*q[:2], q[2]-drop), (*q[:2], q[2]+.22), (*p[:2], p[2]+.22)], m)
                if drop < 3:
                    r, t = at(i, abs(u-.12)), at(i+1, abs(u-.12))
                    k.face(k.panel, 'd5dad6', [(*p[:2], p[2]-drop), (*q[:2], q[2]-drop), (*t[:2], q[2]-drop), (*r[:2], p[2]-drop)], (0, 0, -1))
        if i in joints:
            for u, v in zip(cols, cols[1:]):
                k.line('7f9f87', at(i, u, .06), at(i, v, .06), .35)
        if joints:
            k.line('7f9f87', at(i, .5, .06), at(i+1, .5, .06), .35)
    return at


def vaults(k):
    n = 6
    arc = [(1-cos(pi*j/n))/2 for j in range(n+1)]
    for s in (-1, 1):
        def at(i, u, e=0):
            a, b, c, d, z, h = VAULT[i]
            return (s*(a+(c-a)*u), b+(d-b)*u, z+(h-z+e)*(1-(2*u-1)**2)**.6)

        def nor(i, u):
            a, b, c, d, z, h = VAULT[i]
            w = hypot(c-a, d-b)
            t = 2*u-1
            up = (1-t*t)**.5
            side = t*min(1.4, (h-z)*2.4/w)
            m = hypot(up, side) or 1
            return (s*(c-a)/w*side/m, (d-b)/w*side/m, up/m)
        for i in range(len(VAULT)-1):
            for u, v in zip(arc, arc[1:]):
                q = [(i, u), (i+1, u), (i+1, v), (i, v)]
                k.face(k.panel, METAL, [at(*p) for p in q], (0, 0, 1), [nor(*p) for p in q])
            # Raised fin between two bays.
            if i:
                for u, v in zip(arc, arc[1:]):
                    k.beam('6f8291', at(i, u, .5), at(i, v, .5), .8, .9, under=False)
            # Forecourt wall below the vault, with a white gutter.
            p, q = VAULT[i][:2], VAULT[i+1][:2]
            mx, my = (VAULT[i][2]-p[0]), (VAULT[i][3]-p[1])
            out = (-s*mx/hypot(mx, my), -my/hypot(mx, my), 0)
            a, b = (s*p[0], p[1]), (s*q[0], q[1])
            top = [VAULT[i][4], VAULT[i+1][4]]
            low = k.glow if i % 3 else k.glass
            k.wall(a, b, out, [(k.panel, '8d9497', -1.5, .5), (low, '74868c' if i % 3 else None, .5, 4.6), (k.panel, PALE, 4.6, 5.4), (k.glass, None, 5.4, 'top')], 3, top=top)
            k.line(RIM, (*a, top[0]+.15), (*b, top[1]+.15), 2)
        for i in (2, 4):
            x, y, z = at(i, .3)
            k.box('b4c0c6', x-1.8, x+1.8, y-2, y+2, z-1, z+1.4)


def arm_strip(k):
    """Flat green roofs between the vaults and the outer wall of the forecourt arms, and that wall."""
    for s in (-1, 1):
        outer = [(ARM[i][0], ARM[i][1]) for i in range(5, 21)]
        for i, (p, q) in enumerate(zip(outer, outer[1:])):
            a, b = (s*p[0], p[1]), (s*q[0], q[1])
            top = 13.4 if q[1] < -90 else 14
            lit = k.glow if i % 3 else k.glass
            k.wall(a, b, (s, 0, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (lit, '6f8791' if i % 3 else None, 5.2, 9), (k.panel, PALE, 9, 9.4),
                                     (k.glass, None, 9.4, top-.8), (k.panel, WHITE, top-.8, top+.5)], 3)
            k.line(RIM, (*a, top+.5), (*b, top+.5), 1.4)
        in_x = lambda y: next((c[2]+(d[2]-c[2])*(y-c[3])/(d[3]-c[3]) for c, d in zip(VAULT, VAULT[1:]) if d[3] <= y <= c[3]), 361)
        out_x = lambda y: next((c[0]+(d[0]-c[0])*(y-c[1])/(d[1]-c[1]) for c, d in zip(outer, outer[1:]) if c[1] <= y <= d[1]), 380)
        ys = [-569, -540, -496, -455, -410, -365, -320, -290, -262, -232, -200, -168, -135, -112, -95]
        for y, z in zip(ys, ys[1:]):
            k.face(k.panel, GREEN, [(s*(in_x(y)-1), y, 13), (s*out_x(y), y, 13), (s*out_x(z), z, 13), (s*(in_x(z)-1), z, 13)], (0, 0, 1))
        moat = [(330, -168), (318, -135), (303, -112), (285, -95), (262, -79), (240, -70), (214, -62)]
        edge = [(345, -112), (322, -112), (310, -105), (298, -88), (270, -66), (245, -58), (214, -56)]
        for p, q, r, t in zip(moat, moat[1:], edge[1:], edge):
            k.face(k.panel, GREEN, [(s*x, y, 12.9) for x, y in (p, q, r, t)], (0, 0, 1))
        # Long raised lights on the strip.
        for y in (-520, -440, -360, -285, -205):
            x0, x1 = in_x(y)+4.5, in_x(y)+11.5
            k.box('b5cfc2', *sorted((s*x0, s*x1)), y-21, y+21, 12.8, 16)
            for t in range(6):
                k.face(k.glass, '4f7f7d', [(s*x0+s*d, y+e, 16.06) for d, e in ((.8, -20+7*t), (6.2, -20+7*t), (6.2, -14.4+7*t), (.8, -14.4+7*t))], (0, 0, 1))


def green(k):
    cols = [0, .12, .3, .5, .7, .88, 1]
    for s in (-1, 1):
        at = sheet(k, LOBE, s, cols, LEAF, joints=range(1, 8))
        sheet(k, LAND_WAY, s, [0, .25, .5, .75, 1], LEAF, joints=range(1, 5), drop=4)
        way = sheet(k, APRON_WAY, s, [0, .25, .5, .75, 1], LEAF, joints=range(1, 5), drop=2.2)
        k.face(k.panel, LEAF, [(s*x, y, z) for x, y, z in ((245, -61, 20), (250, 33, 20), (256, -12, 20))], (0, 0, 1))
        k.face(k.panel, LEAF, [at(7, .5), (s*245, -61, 20), (s*256, -12, 20)], (0, 0, 1))
        k.face(k.panel, LEAF, [at(7, .5), (s*250, 33, 20), (s*256, -12, 20)], (0, 0, 1))
        for i, u in ((3, .55), (4, .8), (5, .3), (6, .75)):
            x, y, z = at(i, u)
            k.box('dfe4df', x-1.7, x+1.7, y-1.7, y+1.7, z-.6, z+1.5)
        # Wall below the apron edge, from the end of the hall to the pier.
        run = [(190, 18.6), (212, 23), (236, 27), (256, 32), (275, 37.5), (298, 52), (318, 77), (330, 100)]
        for i, (p, q) in enumerate(zip(run, run[1:])):
            n = hypot(q[0]-p[0], q[1]-p[1])
            out = (-s*(q[1]-p[1])/n, (q[0]-p[0])/n, 0)
            top = [min(20.5, max(12.8, 21.5-.05*max(0, v[0]-220)-.0)) - (1.8 if v[0] > 280 else 0) for v in (p, q)]
            lit = k.glow if i % 3 else k.glass
            k.wall((s*p[0], p[1]), (s*q[0], q[1]), out, [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (lit, '6f8791' if i % 3 else None, 5.2, 9.2), (k.panel, PALE, 9.2, 9.7),
                                                         (k.glass, None, 9.7, 'top')], 4, top=top)
        # Quilted field: white pyramids that open into glass toward its inner corner.
        nu, nv = 7, 5
        def cell(a, v, e=0):
            i = min(len(QUILT)-2, int(a))
            f = a-i
            p, q = [[m+(n-m)*f for m, n in zip(QUILT[i][j:j+2], QUILT[i+1][j:j+2])] for j in (0, 2)]
            x, y = [m+(n-m)*v for m, n in zip(p, q)]
            z = 16.8-.9*a+3.2*sin(pi*v)*max(0, 1-abs(a-1)/2.2)
            return (s*x, y, z+e)
        for i in range(4*nu//2):
            a0, a1 = i*2/nu, (i+1)*2/nu
            for j in range(nv+1):
                v0, v1 = j/(nv+1), (j+1)/(nv+1)
                q = [cell(a0, v0), cell(a1, v0), cell(a1, v1), cell(a0, v1)]
                c = [sum(p[t] for p in q)/4+(.9 if t == 2 else 0) for t in range(3)]
                clear = abs((a0+a1)/2-1)+abs((v0+v1)/2-.5)*1.6 < .95
                for g, (p, r) in enumerate(zip(q, q[1:]+q[:1])):
                    if clear and g % 2:
                        k.face(k.glass, '4c868a', [p, r, tuple(c)], (0, 0, 1))
                    else:
                        k.face(k.panel, ('efece2', 'e2dfd5')[g % 2], [p, r, tuple(c)], (0, 0, 1))


def forecourt(k):
    cuts = [-HALF+(HALF-NAVE)/13*i for i in range(13)]+[-NAVE]
    cuts += [-v for v in cuts[::-1]]
    for a, b in zip(cuts, cuts[1:]):
        m = (a+b)/2
        fa, fb = front(a), front(b)
        out = (0, -1, 0)
        top = [roof_at(v, f)-.9 for v, f in ((a, fa), (b, fb))]
        if abs(m) < 1:
            k.wall((a, fa), (b, fb), out, [(k.panel, WHITE, 5.6, 8.4)])
            for x in range(-12, 13, 4):
                k.beam(WHITE, (x, fa-.1, 8.4), (x, fa-.1, top[0]), .3, .5)
            for h in (14.2, 20.4):
                k.beam(WHITE, (a, fa-.1, h), (b, fa-.1, h), .4, .3)
        else:
            low = k.glow if k.rng.random() < .7 else k.glass
            lit = k.glow if k.rng.random() < .55 else k.glass
            k.wall((a, fa), (b, fb), out, [(k.panel, '8d9497', -1.5, .5), (low, None if low is k.glass else '74868c', .5, 3.6), (k.panel, PALE, 3.6, 3.9),
                                           (k.glass, None, 3.9, 6), (k.panel, PALE, 6, 8.4), (lit, None if lit is k.glass else '708892', 8.4, 14),
                                           (k.panel, PALE, 14, 14.4), (k.glass, None, 14.4, 20.2), (k.panel, PALE, 20.2, 20.6), (k.glass, None, 20.6, 'top')], 4, top=top)
        # Kerb ledge at the wall.
        for h, o in ((8.35, (0, 0, 1)), (7.5, (0, 0, -1))):
            k.face(k.panel, 'aeb2b0' if h > 8 else 'd5d6d1', [(a, fa-1.2, h), (b, fb-1.2, h), (b, fb, h), (a, fa, h)], o)
        k.face(k.panel, WHITE, [(a, fa-1.2, 7.5), (b, fb-1.2, 7.5), (b, fb-1.2, 8.6), (a, fa-1.2, 8.6)], out)
    # Forked struts from the kerb ledge to the eave.
    for i in range(14):
        x = -169+26*i
        y = front(x)-.6
        for d in (-5, 5):
            k.beam(WHITE, (x, y, 8.4), (x+d, eave(x+d)+1.5, roof_at(x+d, eave(x+d)+1.5)-1.1), .7)


def airside(k):
    cuts = [-190, -172, -150, -122, -94, -66, -38, -11]
    for s in (-1, 1):
        for a, b in zip(cuts, cuts[1:]):
            p, q = (s*a, AIR), (s*b, AIR)
            lit = k.glow if k.rng.random() < .6 else k.glass
            top = [roof_at(p[0], AIR)-.8, roof_at(q[0], AIR)-.8]
            k.wall(p, q, (0, 1, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (lit, None if lit is k.glass else '6f8791', 5.2, 9.2),
                                     (k.panel, PALE, 9.2, 9.7), (k.glass, None, 9.7, 'top')], 5, top=top)
        for x, y in ((56, AIR), (134, AIR), (214, 23)):
            k.bridge(s*x, y, 0, 1, s*.3, 24)
    k.wall((-11, AIR), (11, AIR), (0, 1, 0), [(k.panel, WHITE, 7.95, 9.7), (k.glass, None, 9.7, roof_at(0, AIR)-.8)], 5)


def arms(k):
    for s in (-1, 1):
        line = []
        for a, p, b, q in ARM:
            d = hypot(a-b, p-q)
            line.append((s*(a+b)/2, (p+q)/2, s*(a-b)/d, (p-q)/d, d/2))
        for part, rise in ((line[:6], lambda i: 15.4), (line[21:], lambda i: 16.2-.35*max(0, i-6))):
            k.concourse(part, rise, None, overhang=1.06, colors=(LEAF, LEAF), seams=range(1, 11, 2), drop=.17, fins=2)
            for end, out in ((part[0], -1), (part[-1], 1)):
                x, y, nx, ny, w = end
                h = rise(0 if out < 0 else len(part)-1)*.83
                k.wall((x-nx*w, y-ny*w), (x+nx*w, y+ny*w), (0, out, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (k.glass, None, 5.2, h)], 3)
                k.face(k.panel, RIM, [(x-nx*w, y-ny*w, h), (x+nx*w, y+ny*w, h), (x, y, h/.83)], (0, out, .5))
            # Dashes of skylight along the spine.
            if part[0] is not line[0]:
                for i in range(8):
                    p, q = part[i], part[i+1]
                    z = [rise(i)-.05, rise(i+1)-.05]
                    e = [[(p[c]+(q[c]-p[c])*f+t*p[c+2] if c < 2 else z[0]+(z[1]-z[0])*f) for c in range(3)] for f in (.12, .88) for t in (-3, 3)]
                    k.strip([(tuple(e[0]), tuple(e[1])), (tuple(e[2]), tuple(e[3]))], .7, RIM, 8, '35606a')
        for i in (0, 3, 6, 8, 10, 12, 14, 16, 22, 24, 26, 28):
            for side in (1, -1) if i > 20 else (1,):
                (x, y, nx, ny, w), (u, v, mx, my, z) = line[i], line[i+1]
                k.bridge((x+nx*w*side+u+mx*z*side)/2, (y+ny*w*side+v+my*z*side)/2, nx*side, ny*side, -.3*s*side, 24)
        # Side glazing of the apron way toward the outer apron.
        for p, q in (((357, 60), (366, 84)),):
            k.wall((s*p[0], p[1]), (s*q[0], q[1]), (s, 0, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (k.glass, None, 5.2, 12.6)], 3)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k = Kit('Terminal', 8)
    hall_roof(k)
    vaults(k)
    arm_strip(k)
    green(k)
    forecourt(k)
    airside(k)
    arms(k)
    nave(k, front, lambda y: roof_at(NAVE, y)-.75, roof_at(0, -36)-.8, 11)
    return k


if __name__ == '__main__':
    finish(build(), GLB)
