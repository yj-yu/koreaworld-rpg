"""Incheon Airport terminal 1. Run node scripts/regional-landmarks/build-bespoke.mjs incheon-airport-t1.

Metres. The origin is the gate hall of public/airports at the middle of the
airside wall, Blender -Y faces the forecourt. The plan is the mapped outline:
a crescent of two concentric arcs round (0, -520.5) with two radial piers.
Satellite pictures give the blue grey hall roof with its raised skylights and
light band, the pale green concourse roof with stayed frames, the green piers
with rounded heads, the comb of louvres along the eaves and the kerb canopies.
The roof crest near 30 m follows the hump in the terrain model of the game.
Struts, wall glazing, the hall inside and the bridge heads are estimates.
"""
from math import asin, cos, degrees, hypot, pi, radians, sin, sqrt
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-airport-t1.glb'
CY = -520.5
EAVE, LAND, BACK, AIR = 377, 383, 478, 539   # radii: hall eave, forecourt wall, back of the hall, airside wall
BAY, END = 6.7, 45.3                 # degrees between roof joints, half angle of the hall
JOINTS = [-END]+[BAY*(i-5.5) for i in range(12)]+[END]
NAVE, LOBBY = 14, 14.4
MINT, SEA, TRIM, SLATE = 'a9d6c9', '659f9b', 'c3e2d8', '788b9c'
WHITE, PALE, STEEL, DARK = 'e4e6e4', 'c9cecf', 'a3acb1', '3d4a53'
TINTS = ['587586', '4e6a7b', '648294', '55707f', '5d7c8c']


class Sleek(Finish):
    """Finish whose faces may carry their own normals, for curved metal."""
    def face(self, color, points, normals=None):
        self.bent = getattr(self, 'bent', {})
        if normals:
            self.bent[len(self.vertices)] = normals
        super().face(color, points)

    def build(self):
        super().build()
        if not getattr(self, 'bent', None):
            return
        mesh = bpy.data.objects[self.name].data
        all_ = [None]*len(self.vertices)
        for start, normals in self.bent.items():
            all_[start:start+len(normals)] = normals
        for poly in mesh.polygons:
            for v in poly.vertices:
                all_[v] = all_[v] or tuple(poly.normal)
        mesh.normals_split_custom_set_from_vertices(all_)


class Kit:
    """Three finishes and faces that always look the way they are told."""
    def __init__(self, name, seed):
        self.panel = Sleek(name+' panel', .5, .25)
        self.glass = Sleek(name+' glazing', .22, .3)
        self.glow = Finish(name+' glow', .4, .1, (.8, .62, .38))
        self.rng = Random(seed)

    def face(self, mat, color, pts, out, normals=None):
        n = [0, 0, 0]
        for a, b in zip(pts, pts[1:]+pts[:1]):
            for i in range(3):
                j, k = (i+1) % 3, (i+2) % 3
                n[i] += (a[j]-b[j])*(a[k]+b[k])
        if sum(x*y for x, y in zip(n, out)) < 0:
            pts = pts[::-1]
            color = color if isinstance(color, str) else color[::-1]
            normals = normals and normals[::-1]
        if normals:
            mat.face(color, pts, normals)
        else:
            mat.face(color, pts)

    def line(self, color, a, b, w, lift=0):
        """Flat bar on a roof, seen from above only."""
        dx, dy = b[0]-a[0], b[1]-a[1]
        m = hypot(dx, dy) or 1
        u, v = -dy/m*w/2, dx/m*w/2
        self.face(self.panel, color, [(a[0]-u, a[1]-v, a[2]+lift), (b[0]-u, b[1]-v, b[2]+lift), (b[0]+u, b[1]+v, b[2]+lift), (a[0]+u, a[1]+v, a[2]+lift)], (0, 0, 1))

    def beam(self, color, a, b, w, d=None, mat=None, under=True):
        """Square bar between two points, ends left open."""
        d = d or w
        ax = [q-p for p, q in zip(a, b)]
        side = (-ax[1], ax[0], 0) if hypot(ax[0], ax[1]) > .01 else (1, 0, 0)
        s = [v/hypot(*side) for v in side]
        t = [ax[1]*s[2]-ax[2]*s[1], ax[2]*s[0]-ax[0]*s[2], ax[0]*s[1]-ax[1]*s[0]]
        t = [v/hypot(*t) for v in t]
        ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        at = lambda p, u, v: tuple(p[i]+s[i]*u*w/2+t[i]*v*d/2 for i in range(3))
        for (u, v), (x, y) in zip(ring, ring[1:]+ring[:1]):
            out = [s[i]*(u+x)+t[i]*(v+y) for i in range(3)]
            if not under and out[2] < -.5:
                continue
            self.face(mat or self.panel, color, [at(a, u, v), at(a, x, y), at(b, x, y), at(b, u, v)], out)

    def box(self, color, x0, x1, y0, y1, lo, hi, mat=None, bottom=False):
        mat = mat or self.panel
        P = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for a, b in zip(P, P[1:]+P[:1]):
            mat.wall(a, b, lo, hi, color, color)
        mat.face(color, [(*p, hi) for p in P])
        if bottom:
            mat.face(color, [(*p, lo) for p in P[::-1]])

    def wall(self, a, b, out, rows, mullions=0, proud=.14, top=None):
        """Rows of (mat, colour, low, high). Colour None picks a glass tint."""
        up = lambda h, k: h if top is None or h != 'top' else top[k]
        for mat, color, lo, hi in rows:
            c = color or self.rng.choice(TINTS)
            self.face(mat, c, [(*a, lo), (*b, lo), (*b, up(hi, 1)), (*a, up(hi, 0))], out)
        if mullions:
            lo, hi = rows[0][2], rows[-1][3]
            L = hypot(b[0]-a[0], b[1]-a[1])
            for i in range(mullions):
                f = (i+.5)/mullions
                p = [a[k]+(b[k]-a[k])*f+out[k]*proud for k in (0, 1)]
                d = [(b[k]-a[k])/L*.11 for k in (0, 1)]
                z = hi if hi != 'top' else top[0]+(top[1]-top[0])*f
                self.face(self.panel, PALE, [(p[0]-d[0], p[1]-d[1], lo), (p[0]+d[0], p[1]+d[1], lo),
                                             (p[0]+d[0], p[1]+d[1], z), (p[0]-d[0], p[1]-d[1], z)], out)

    def strip(self, line, lift=.6, rim=TRIM, ribs=1, pane='4f7a84'):
        """Raised skylight along pairs of left and right points."""
        up = lambda p, e: (p[0], p[1], p[2]+e)
        for i, ((a, b), (c, d)) in enumerate(zip(line, line[1:])):
            self.face(self.glass, pane, [up(a, lift), up(b, lift), up(d, lift), up(c, lift)], (0, 0, 1))
            for p, q, o in ((a, c, b), (b, d, a)):
                out = (p[0]-o[0], p[1]-o[1], 0)
                self.face(self.panel, rim, [up(p, -.4), up(q, -.4), up(q, lift+.15), up(p, lift+.15)], out)
                self.line(rim, up(p, lift+.16), up(q, lift+.16), .7)
            for k in range(ribs):
                f = k/ribs
                self.line(rim if i+k == 0 else 'a3bdbd', *[up(tuple(x+(y-x)*f for x, y in zip(p, q)), lift+.12) for p, q in ((a, c), (b, d))], .6 if i+k == 0 else .28)
        self.line(rim, up(line[-1][0], lift+.16), up(line[-1][1], lift+.16), .6)
        for e, f in ((line[0], line[1]), (line[-1], line[-2])):
            self.face(self.panel, rim, [up(e[0], -.4), up(e[1], -.4), up(e[1], lift+.2), up(e[0], lift+.2)], [x-y for x, y in zip(e[0], f[0])])

    def comb(self, a, b, c, d, n, color='e6ebe8', gap='4e6668'):
        """Louvres between an outer edge a to b and an inner edge d to c."""
        m = lambda p, q, f: tuple(x+(y-x)*f for x, y in zip(p, q))
        self.face(self.panel, gap, [a, b, c, d], (0, 0, 1))
        for k in range(n):
            f, g = (k+.1)/n, (k+.45)/n
            q = [m(a, b, f), m(a, b, g), m(d, c, g), m(d, c, f)]
            self.face(self.panel, color, [(x, y, z+.12) for x, y, z in q], (0, 0, 1))

    def concourse(self, line, crest, skip=None, overhang=1.1, colors=(MINT, MINT), seams=(), drop=.27, comb=(), fins=1, rims=()):
        """Low arched pier along stations (x, y, nx, ny, half width).

        skip(i, side) leaves out the wall of one segment. colors are the field and
        the outer band, seams the stations with a raised joint, comb the sides
        with louvres along the eave, rims the segments with a line before the band."""
        cols = [-overhang, -.74, -.27, .27, .74, overhang]
        rise = lambda u: 1-drop*(abs(u)/overhang)**2.3
        at = lambda i, u, e=0: (line[i][0]+line[i][2]*line[i][4]*u, line[i][1]+line[i][3]*line[i][4]*u, rise(u)*crest(i)+e)

        def bend(i, u):
            g = -drop*2.3*(abs(u)/overhang)**1.3*(1 if u > 0 else -1)*crest(i)/overhang/line[i][4]
            m = hypot(g, 1)
            return (-g*line[i][2]/m, -g*line[i][3]/m, 1/m)
        field, band = colors
        for i, (s, t) in enumerate(zip(line, line[1:])):
            hs, ht = crest(i), crest(i+1)
            for u, v in zip(cols, cols[1:]):
                q = [(i, u), (i, v), (i+1, v), (i+1, u)]
                c = band if abs(u+v)/2 > .74 else field
                self.face(self.panel, c, [at(*p) for p in q], (0, 0, 1), [bend(*p) for p in q])
            if i in rims:
                for u in (-.74, .74):
                    self.line(TRIM, at(i, u, .16), at(i+1, u, .16), 1)
            if i in seams:
                for u, v in zip(cols, cols[1:]):
                    self.line(TRIM, at(i, u, .13), at(i, v, .13), .9)
            for side in (-1, 1):
                out = (side*(s[2]+t[2]), side*(s[3]+t[3]), 0)
                e, f = overhang, rise(overhang)
                self.face(self.panel, WHITE, [at(i, side*e, -.7), at(i+1, side*e, -.7), at(i+1, side*e), at(i, side*e)], out)
                if side in comb and hypot(at(i, side)[0]-at(i+1, side)[0], at(i, side)[1]-at(i+1, side)[1]) > 4:
                    o = 2.2
                    x = [(p[0]+side*n[2]*o, p[1]+side*n[3]*o, p[2]-.45) for p, n in ((at(i, side*e), s), (at(i+1, side*e), t))]
                    self.comb(x[0], x[1], at(i+1, side*e, -.3), at(i, side*e, -.3), 2)
                if skip and skip(i, side):
                    continue
                a, b = at(i, side)[:2], at(i+1, side)[:2]
                L = hypot(b[0]-a[0], b[1]-a[1])
                if L < .2:
                    continue
                top = (rise(1)*hs-.1, rise(1)*ht-.1)
                n = (out[0]/hypot(*out), out[1]/hypot(*out), 0)
                lit = self.glow if self.rng.random() < .6 else self.glass
                self.wall(a, b, n, [(self.panel, '9ba2a5', -1.5, 4.3), (self.panel, WHITE, 4.3, 5.2),
                                    (lit, None if lit is self.glass else '6f8791', 5.2, 9),
                                    (self.glass, None, 9, 'top')],
                          0 if L < 5 else 1, top=top)
                if L > 9 and i % 2:
                    q = lambda f, h: (a[0]+(b[0]-a[0])*f+n[0]*.1, a[1]+(b[1]-a[1])*f+n[1]*.1, h)
                    self.face(self.panel, DARK, [q(.18, 0), q(.82, 0), q(.82, 3.7), q(.18, 3.7)], n)
                if fins and i % fins == 0:
                    # Columns between the panes run up to the eave.
                    self.beam(STEEL, (*a, 0), (a[0], a[1], top[0]), .5)

    def bridge(self, x, y, dx, dy, bend, reach=20):
        """Boarding bridge: green roofed walkway, glazed end and two tunnels to the stand."""
        p = (x+dx*reach, y+dy*reach)
        self.beam('8fa3a8', (x, y, 6.7), (*p, 6.7), 5, 3.6, self.glass)
        self.beam(MINT, (x, y, 8.8), (*p, 8.8), 6, .7, under=False)
        for k in (-1, 1):
            c, s = cos(bend+k*.3), sin(bend+k*.3)
            ex, ey = dx*c-dy*s, dx*s+dy*c
            o = (p[0]-dy*k*2-dx*2, p[1]+dx*k*2-dy*2)
            q = (o[0]+ex*17, o[1]+ey*17)
            self.beam('dfe2e1', (*o, 6.4), (*q, 5.4), 2.6, 2.9, under=False)
            self.beam(DARK, (q[0]-ex, q[1]-ey, 5.45), (q[0]+ex*2, q[1]+ey*2, 5.35), 3.4, 3.4, under=False)
            m = (q[0]-ex*4, q[1]-ey*4)
            self.face(self.panel, STEEL, [(m[0]-ey*.4, m[1]+ex*.4, 0), (m[0]+ey*.4, m[1]-ex*.4, 0), (m[0]+ey*.4, m[1]-ex*.4, 4), (m[0]-ey*.4, m[1]+ex*.4, 4)], (ex, ey, 0))
        self.beam(STEEL, (*p, 0), (*p, 4.9), .8)


def P(deg, r, h=None):
    p = (r*sin(radians(deg)), r*cos(radians(deg))+CY)
    return p if h is None else (*p, h)


def swell(deg):
    return 1-.17*(deg/END)**2


ROWS = [EAVE, 392, 411, 428, 446, 462, BACK]


def height(deg, r):
    return (30.1-(8.4 if r < 436 else 5.2)*((r-436)/(59 if r < 436 else 42))**2)*swell(deg)


def lean(deg, r):
    """Normal of the hall roof."""
    g = (height(deg, r+.5)-height(deg, r-.5))
    e = (height(deg+.5, r)-height(deg-.5, r))/(r*radians(1))
    s, c = sin(radians(deg)), cos(radians(deg))
    n = (-g*s-e*c, -g*c+e*s, 1)
    m = hypot(*n)
    return tuple(v/m for v in n)


LIGHT = (1, 8.3)     # the double skylight over the public hall, metres from the axis


def roof(k):
    up = lambda d, r, e=0: P(d, r, height(d, r)+e)
    side = lambda x, r: degrees(asin(x/r))
    for b, (lo, hi) in enumerate(zip(JOINTS, JOINTS[1:])):
        mid = b == 6
        n = 2 if not mid else 7
        for r0, r1 in zip(ROWS, ROWS[1:]):
            clear = mid and 411 <= r0 < 446
            for i in range(n):
                def col(j, r):
                    if not mid:
                        return lo+(hi-lo)*j/n
                    x = (-NAVE, -LIGHT[1], -LIGHT[0], LIGHT[0], LIGHT[1], NAVE)
                    return lo if j == 0 else hi if j == n else side(x[j-1], r)
                if clear and i in (2, 4):
                    continue
                q = [(col(i, r0), r0), (col(i+1, r0), r0), (col(i+1, r1), r1), (col(i, r1), r1)]
                k.face(k.panel, SLATE, [up(*p) for p in q], (0, 0, 1), [lean(*p) for p in q])
                if mid and 0 < i < 6:
                    # Ceiling of the public hall.
                    k.face(k.panel, 'e6e4dc', [up(*p, -.8) for p in q], (0, 0, -1))
                    if i == 3 and r0 not in (EAVE, 462) and not clear:
                        k.face(k.glow, 'e9e2cd', [up(side(x, r), r, -.85) for x, r in ((-.5, r0), (.5, r0), (.5, r1), (-.5, r1))], (0, 0, -1))
        # Light band round the whole roof and a joint between two bays.
        for i in range(4):
            c, d = lo+(hi-lo)*i/4, lo+(hi-lo)*(i+1)/4
            if not mid or i in (0, 3):
                k.line('dfe4e4', up(c, 433.5, .25), up(d, 433.5, .25), 2.2)
        m = (lo+hi)/2
        if b in (5, 6):
            for r0, r1 in zip(ROWS, ROWS[1:]):
                k.line('dfe5e3', up(hi, r0, .2), up(hi, r1, .2), 1.6)
        if hi < 40 and b not in (5, 6):
            rs = [401, 420, 440, 459]
            w = .24
            k.strip([(up(hi-w, r), up(hi+w, r)) for r in rs], .9, TRIM, 2)
            for r0, r1 in zip(rs, rs[1:]):
                k.line('dfe9e4', up(hi, r0, 1.08), up(hi, r1, 1.08), .5)
        if b != 6:
            for s in (-.62, .62):
                k.strip([(up(m+s-.34, r), up(m+s+.34, r)) for r in (465, 470.5)], .5, TRIM, 2, '45606d')
        for r, t in ((447, -.6), (440, 1.1)) if b % 2 else ((447, .5),):
            x, y, z = up(m+t, r)
            k.box('cfd6d6', x-.45, x+.45, y-.45, y+.45, z-.5, z+1.8)
        # Eave: louvres above, white edge and soffit.
        parts = 4 if hi-lo < 7 else 5
        for i in range(parts):
            a, c = lo+(hi-lo)*i/parts, lo+(hi-lo)*(i+1)/parts
            out = (-sin(radians(a+c)/2), -cos(radians(a+c)/2), 0)
            k.comb(P(a, EAVE-2.2, height(a, EAVE)-.5), P(c, EAVE-2.2, height(c, EAVE)-.5), up(c, EAVE, .02), up(a, EAVE, .02), 2)
            k.face(k.panel, WHITE, [P(d, EAVE-2.2, height(d, EAVE)-e) for d, e in ((a, 1.4), (c, 1.4), (c, .4), (a, .4))], out)
            k.face(k.panel, 'dfe0db', [P(d, r, height(d, r if r > EAVE else EAVE)-e) for d, r, e in ((a, EAVE-2.2, 1.4), (c, EAVE-2.2, 1.4), (c, LAND, 1.1), (a, LAND, 1.1))], (0, 0, -1))
            g, h = a+(c-a)*.3, a+(c-a)*.7
            k.face(k.glow, 'd8d2c2', [P(d, r, height(d, EAVE)-1.35) for d, r in ((g, 377.5), (h, 377.5), (h, 378.5), (g, 378.5))], (0, 0, -1))
        # Clerestory where the hall steps up over the concourse, and the gutter.
        for i in range(3):
            a, c = lo+(hi-lo)*i/3, lo+(hi-lo)*(i+1)/3
            back = (sin(radians(a+c)/2), cos(radians(a+c)/2), 0)
            z = 14.6 if abs(a+c) < 80 else 13
            k.wall(P(a, BACK-.6), P(c, BACK-.6), back, [(k.panel, STEEL, z-.6, 17), (k.glass, None, 17, 'top')], 2, top=[height(d, BACK)-.2 for d in (a, c)])
            k.line(WHITE, up(a, BACK, .12), up(c, BACK, .12), .9)
            k.face(k.panel, '6d7d80', [P(a, BACK-.6, z), P(c, BACK-.6, z), P(c, 484, z), P(a, 484, z)], (0, 0, 1))
    # The two long skylights over the hall stay open between white ribs.
    for s in (-1, 1):
        rs = [411+3.5*i for i in range(11)]
        a, c = [s*v for v in LIGHT]
        for r in rs:
            k.beam('d5dedb', up(side(a, r), r, .35), up(side(c, r), r, .35), .3, .5)
        for r0, r1 in zip(rs[::2], rs[2::2]):
            for x in (a, a+(c-a)/3, a+(c-a)*2/3, c):
                edge = x in (a, c)
                k.beam(TRIM if edge else 'd5dedb', up(side(x, r0), r0, .5), up(side(x, r1), r1, .5), .7 if edge else .22, 1.4 if edge else .3)


def canopies(k):
    """Two green canopies over the departures kerb, joined by grey links to the eave."""
    z = 13.2
    for i in range(11):
        a, c = -44+8*i, -36+8*i
        for r0, r1 in ((351.5, 356), (366.5, 372.5)):
            for y0, y1, h0, h1, n in ((r0, (r0+r1)/2, z, z+.8, 1), ((r0+r1)/2, r1, z+.8, z, 1), (r0, r1, z-.35, z-.35, -1)):
                k.face(k.panel, MINT if n > 0 else 'd9dfda', [P(a, y0, h0), P(c, y0, h0), P(c, y1, h1), P(a, y1, h1)], (0, 0, n))
            for r, o in ((r0, -1), (r1, 1)):
                m = radians((a+c)/2)
                k.face(k.panel, TRIM, [P(a, r, z-.35), P(c, r, z-.35), P(c, r, z), P(a, r, z)], (o*sin(m), o*cos(m), 0))
    for d in [BAY*(i-6.5) for i in range(14)]:
        e = degrees(4.2/360)
        q = [P(d+s*e*f, r) for r, f in ((351, 1), (374, .97)) for s in (-1, 1)]
        q = [q[0], q[1], q[3], q[2]]
        k.face(k.panel, 'b9c4c0', [(*p, z+1.25) for p in q], (0, 0, 1))
        k.face(k.panel, 'cfd4d0', [(*p, z+.3) for p in q], (0, 0, -1))
        for p, r in zip(q, q[1:]+q[:1]):
            k.face(k.panel, PALE, [(*p, z+.3), (*r, z+.3), (*r, z+1.25), (*p, z+1.25)], (p[0]+r[0]-2*P(d, 362)[0], p[1]+r[1]-2*P(d, 362)[1], 0))
        k.face(k.glow, 'd8d2c2', [P(d+s*.3, r, z+.25) for s, r in ((-1, 358), (1, 358), (1, 364), (-1, 364))], (0, 0, -1))


def forecourt(k):
    """Curtain wall above and below the departures kerb, with its deck and struts."""
    cuts = sorted({round(-END+i*END/19, 4) for i in range(39)} - {0} | {-degrees(asin(NAVE/LAND)), degrees(asin(NAVE/LAND))})
    for a, c in zip(cuts, cuts[1:]):
        m = (a+c)/2
        out = (-sin(radians(m)), -cos(radians(m)), 0)
        top = [height(d, LAND)-1 for d in (a, c)]
        nave = abs(m) < .1
        lit = k.glow if k.rng.random() < .55 else k.glass
        upper = [(k.panel, PALE, 5.6, 7.4), (lit, None if lit is k.glass else '708892', 7.4, 12.6),
                 (k.panel, PALE, 12.6, 13), (k.glass, None, 13, 'top')]
        if nave:
            k.wall(P(a, LAND), P(c, LAND), out, [(k.panel, WHITE, 5.6, 7.4)])
            # Clear panes, so only their frames are drawn.
            for x in range(-12, 13, 4):
                k.beam(WHITE, (x, CY+LAND-.1, 7.4), (x, CY+LAND-.1, height(0, LAND)-1), .3, .5)
            for h in (12.8, 18.4):
                k.beam(WHITE, (-NAVE, CY+LAND-.1, h), (NAVE, CY+LAND-.1, h), .4, .3)
        else:
            low = k.glow if k.rng.random() < .7 else k.glass
            k.wall(P(a, LAND), P(c, LAND), out, [(k.panel, '8d9497', -1.5, .5), (low, None if low is k.glass else '74868c', .5, 3.4),
                                                 (k.panel, PALE, 3.4, 3.7), (k.glass, None, 3.7, 5.6)]+upper, 4 if c-a > 1 else 0, top=top)
        # Departures kerb deck.
        for h, o in ((7.35, (0, 0, 1)), (6.5, (0, 0, -1))):
            k.face(k.panel, 'aeb2b0' if h > 7 else 'd5d6d1', [P(a, 371.5, h), P(c, 371.5, h), P(c, LAND, h), P(a, LAND, h)], o)
        k.face(k.panel, WHITE, [P(a, 371.5, 6.5), P(c, 371.5, 6.5), P(c, 371.5, 7.6), P(a, 371.5, 7.6)], out)
        if c-a > 1:
            k.face(k.glow, 'd8d2c2', [P(m-.5, 377, 6.45), P(m+.5, 377, 6.45), P(m+.5, 377.8, 6.45), P(m-.5, 377.8, 6.45)], (0, 0, -1))
    for i in range(14):
        d = (i-6.5)*END/7
        foot = P(d, 373.5, 7.35)
        k.beam(STEEL, P(d, 373.5, -1), P(d, 373.5, 6.5), .9)
        for s in (-1, 1):
            e = max(-END, min(END, d+s*.75))
            k.beam(WHITE, foot, P(e, 376.5, height(e, EAVE)-1.3), .55)


def ends(k):
    for s in (-1, 1):
        d = s*END
        out = (s*cos(radians(d)), -s*sin(radians(d)), 0)
        rs = [LAND, 402, 422, 446, 465, BACK]
        for r0, r1 in zip(rs, rs[1:]):
            k.wall(P(d, r0), P(d, r1), out, [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (k.glass, None, 5.2, 9.2),
                                            (k.panel, PALE, 9.2, 9.6), (k.glass, None, 9.6, 'top')], 4,
                   top=[height(d, r)-.1 for r in (r0, r1)])


def concourses(k):
    turn, n = 8.5*BAY, 51
    line = [(*P(-turn+2*turn*i/n, 512), sin(radians(-turn+2*turn*i/n)), cos(radians(-turn+2*turn*i/n)), 27) for i in range(n+1)]
    for s in (-1, 1):
        d = s*turn
        u = (s*cos(radians(d)), -s*sin(radians(d)))
        cap = []
        for j in range(1, 7):
            f = sin(j*pi/12)
            x, y = P(d, 512)
            cap.append((x+u[0]*27*f, y+u[1]*27*f, sin(radians(d)), cos(radians(d)), max(.05, 27*sqrt(1-f*f))))
        line = cap[::-1]+line if s < 0 else line+cap
    deg = lambda i: -turn+2*turn*(i-6)/n
    crest = lambda i: 20.4-3.4*min(1, max(0, (abs(deg(i))-40)/14)) if 6 <= i <= 57 else 17-1.6*(max(6-i, i-57)/6)**2

    def skip(i, side):
        d = deg(i+.5)
        return side < 0 and abs(d) < END-1 or side > 0 and abs(d) < 1.2
    # The gate hall fills the middle of the airside wall up to 7.9 m.
    k.concourse(line, crest, skip, seams=range(6, 58, 3), comb=(1,), fins=0)
    top = lambda d, r, e=0: P(d, r, (20.4-3.4*min(1, max(0, (abs(d)-40)/14)))*(1-.27*(abs(r-512)/29.7)**2.3)+e)
    for b in range(17):
        c = BAY*(b-8)
        pier = b in (5, 11)
        d0, d1 = (c-1.6, c+1.6) if pier else (c-2.65, c+2.65)
        m = 2 if pier else 3
        k.strip([(top(d0+(d1-d0)*i/m, 502.5), top(d0+(d1-d0)*i/m, 509.5)) for i in range(m+1)], .8, TRIM, 2, '42717c')
        # Portal frame and stays that hold up the roof over the skylight.
        q = [top(c+s*1.15, 516, 7) for s in (-1, 1)]
        k.beam(WHITE, *q, .5, .6, under=False)
        for s, p in zip((-1, 1), q):
            k.beam(WHITE, top(c+s*1.15, 516), p, .55)
            k.beam(WHITE, p, top(c+s*1.15, 535), .4, under=False)
            k.line('7fa39c', top(c+s*1.15, 516, .1), top(c+s*3.2, 536, .1), .25)
        if b % 4 == 0:
            x, y, z = top(c-2.4, 526)
            k.box('8d9ea0', x-.6, x+.6, y-.6, y+.6, z-.5, z+1.7)
    g = 11
    a, c = P(-BAY/6, AIR), P(BAY/6, AIR)
    eave = .785*20.4
    for p, q in ((a, (-g, 18.6)), ((g, 18.6), c)):
        k.wall(p, q, (0, 1, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.panel, WHITE, 4.3, 5.2), (k.glass, None, 5.2, 9),
                                 (k.glass, None, 9, eave)], 2)
    k.wall((-g, 18.6), (g, 18.6), (0, 1, 0), [(k.panel, WHITE, 7.95, 9.4), (k.glass, None, 9.4, eave)], 5)

    for s in (-1, 1):
        d = 19.7*s
        ax, ay = sin(radians(d)), cos(radians(d))
        cuts = [549, 573, 597, 621, 645, 669, 693, 717, 741, 764.5, 765, 787, 809, 831, 853]
        rs = [(r, 26 if r < 765 else 33.5) for r in cuts]
        rs += [(853+33*sin(j*pi/14), max(.05, 33.5*cos(j*pi/14))) for j in range(1, 8)]
        pier = [(*P(d, r), ay, -ax, w) for r, w in rs]
        rise = lambda i: 14.6-.9*max(0, (i-14)/7)**2
        old = rise
        k.concourse(pier[:10], old, colors=(SEA, MINT), seams=(0, 3, 6, 9), comb=(-1, 1), overhang=1.06, drop=.2, rims=range(9), fins=0)
        k.concourse(pier[10:], lambda i: old(i+10)+1.2, colors=(SEA, '86bdb5'), seams=(0,), comb=(-1, 1), overhang=1.05, drop=.2, rims=range(9), fins=0)
        spot = lambda r, x, e=0: (*[p+x*q for p, q in zip(P(d, r), (ay, -ax))], (14.6 if r < 765 else 15.8)+e)
        for r0, r1 in ((552, 617), (625, 689), (697, 760), (770, 868)):
            m = 1 if r1 < 765 else 4
            k.strip([(spot(r0+(r1-r0)*i/m, -3.2, -.12), spot(r0+(r1-r0)*i/m, 3.2, -.12)) for i in range(m+1)], .8, TRIM, 10 if m == 1 else 3, '3f757e')
            for f, x in ((.3, -13),):
                x0, y0, z0 = spot(r0+(r1-r0)*f, x, -.8)
                k.box('c9d3d1', x0-.6, x0+.6, y0-.6, y0+.6, z0-.4, z0+1.9)
        # Lower link between the concourse and the pier, with the pier gable above.
        for r, o, w, lo, hi in ((549.05, -1, 26, -1.5, 11.6), (764.9, -1, 33.5, -1.5, 12.8)):
            k.wall(spot(r, -w)[:2], spot(r, w)[:2], (o*ax, o*ay, 0), [(k.panel, '9ba2a5', lo, 4.3), (k.glass, None, 4.3, hi), (k.panel, WHITE, hi, hi+.5)], 8 if r < 700 else 0)
        for x in (-9, 9):
            k.wall(spot(540, x)[:2], spot(549, x)[:2], (x*ay, -x*ax, 0), [(k.panel, '9ba2a5', -1.5, 4.3), (k.glass, None, 4.3, 9)], 3)
        k.face(k.panel, MINT, [(*spot(r, x)[:2], 9.2) for r, x in ((539, -9.6), (539, 9.6), (549, 9.6), (549, -9.6))], (0, 0, 1))
        for i, r in enumerate((590, 648, 706, 772, 825)):
            for t in (-1, 1):
                w = 26 if r < 750 else 33
                x, y = P(d, r)
                k.bridge(x+t*ay*w, y-t*ax*w, t*ay, -t*ax, -t*.3)
        for t in (-.75, 0, .75):
            v = radians(d)+t
            x, y = P(d, 853)
            k.bridge(x+33*sin(v), y+33*cos(v), sin(v), cos(v), .2)
        for d in (4.4, 10.6, 30.5, 37, 43.5, 51):
            x, y = P(s*d, AIR)
            k.bridge(x, y, sin(radians(s*d)), cos(radians(s*d)), s*.45)


def nave(k, y, roof_at, header, bays, step=-35.5):
    """The public hall between the forecourt doors and the gate hall.

    y(x) is the line of the forecourt wall, roof_at(y) the roof over the side walls."""
    front, back = y(0), -18.95
    for x0, x1, c in ((-NAVE, -2.2, 'b9b6ad'), (-2.2, 2.2, 'd3cfc4'), (2.2, NAVE, 'b9b6ad')):
        k.panel.face(c, [(x0, front-.6, .06), (x1, front-.6, .06), (x1, back, .06), (x0, back, .06)])
    for s in (-1, 1):
        x, o = s*NAVE, (-s, 0, 0)
        for i in range(bays):
            p, q = front+(step-front)*i/bays, front+(step-front)*(i+1)/bays
            top = [roof_at(p), roof_at(q)]
            lit = k.glow if i % 3 != 1 else k.glass
            k.wall((x, p), (x, q), o, [(k.panel, 'a89478', 0, .5), (lit, 'cfc3a8' if lit is k.glow else '7c929b', .5, 3.4), (k.panel, 'e3e1d9', 3.4, 7.2),
                                       (k.glass, None, 7.2, 11.5), (k.panel, 'e3e1d9', 11.5, 13.2), (k.glass, None, 13.2, 17.4),
                                       (k.panel, 'dcdad2', 17.4, 'top')], 3, top=top)
            for h in (6.6, 12.6):
                k.face(k.panel, 'cfd0ca', [(x, p, h+.6), (x, q, h+.6), (x-s*1.7, q, h+.6), (x-s*1.7, p, h+.6)], (0, 0, 1))
                k.face(k.panel, 'e8e6de', [(x, p, h), (x, q, h), (x-s*1.7, q, h), (x-s*1.7, p, h)], (0, 0, -1))
                k.face(k.panel, WHITE, [(x-s*1.7, p, h), (x-s*1.7, q, h), (x-s*1.7, q, h+.65), (x-s*1.7, p, h+.65)], o)
                k.face(k.glass, '8fb0b8', [(x-s*1.7, p, h+.65), (x-s*1.7, q, h+.65), (x-s*1.7, q, h+1.7), (x-s*1.7, p, h+1.7)], o)
            k.face(k.glow, 'e9e2cd', [(x-s*.8, p-1, 6.55), (x-s*.8, q+1, 6.55), (x-s*1.2, q+1, 6.55), (x-s*1.2, p-1, 6.55)], (0, 0, -1))
            k.beam(WHITE, (x-s*.35, q, 0), (x-s*.35, q, top[1]), .6, .7)
        # Lower lobby in front of the gate hall.
        k.wall((x, step), (x, back), o, [(k.panel, 'a89478', 0, .5), (k.glow, 'cfc3a8', .5, 3.4), (k.panel, 'e3e1d9', 3.4, LOBBY)], 0)
        k.wall((s*11.05, back), (x, back), (0, -1, 0), [(k.panel, 'cfd0ca', 0, 7.95)])
        k.face(k.glow, 'e9e2cd', [(s*5, step, LOBBY-.05), (s*5, back, LOBBY-.05), (s*5.6, back, LOBBY-.05), (s*5.6, step, LOBBY-.05)], (0, 0, -1))
        # Glazed screens either side of the open doorway.
        k.wall((s*6, y(6)), (x, y(NAVE)), (0, -1, 0), [(k.panel, STEEL, -1, .3), (k.glass, '7f9ba6', .3, 5.6)], 3)
        k.box(WHITE, s*6-.25, s*6+.25, y(6)-.4, y(6)+.4, 0, 5.6)
        k.box(WHITE, s*2.6-.12, s*2.6+.12, y(0)-.2, y(0)+.2, 3.4, 5.6)
    k.beam(WHITE, (-6, y(0), 3.5), (6, y(0), 3.5), .35, .35)
    for i in range(4):
        k.wall((-NAVE+7*i, back), (-NAVE+7*i+7, back), (0, -1, 0), [(k.panel, 'e3e1d9', 7.95, 9), (k.glass, '7f9ba6', 9, 11), (k.glass, '86a2ac', 11, 13),
                                                                    (k.panel, 'e3e1d9', 13, LOBBY)], 2)
    k.face(k.panel, 'e8e6de', [(-NAVE, step, LOBBY), (NAVE, step, LOBBY), (NAVE, back, LOBBY), (-NAVE, back, LOBBY)], (0, 0, -1))
    k.wall((-NAVE, step-.4), (NAVE, step-.4), (0, -1, 0), [(k.panel, WHITE, LOBBY, LOBBY+1), (k.glass, '86a2ac', LOBBY+1, header)], 8)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k = Kit('Terminal', 21)
    roof(k)
    forecourt(k)
    ends(k)
    canopies(k)
    concourses(k)
    nave(k, lambda x: CY+sqrt(LAND**2-x*x), lambda v: height(0, v-CY)-.75, height(0, BACK)-.6, 9, BACK+CY)
    return k


def finish(k, glb):
    for m in (k.panel, k.glass, k.glow):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_extras=True, export_animations=False)


if __name__ == '__main__':
    finish(build(), GLB)
