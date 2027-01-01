"""Ansan Wa Stadium: one lower bowl, two roofed upper stands, athletics track.

Metres, Blender -Y toward south. The circle of 113.5 m radius comes from the
map outline. The satellite picture gives the two crescent roofs, the free arch
trusses that stand on the ground at both ends, the closed bowl with its seat
colours, the walkway round the stadium and the bridges to it. Tier heights,
roof curve, arch height, facade and lights are estimates.
"""
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/ansan-wa-stadium.glb'
P = 3.7          # Pitch above the ground at the centre.
DECK, OUTER = 2.0, 130.5  # Walkway round the stadium.
R, V = 113.5, 83.0  # Outer circle and half length of the upper stands.
FOOT = -7.0
BLUE, LIGHT, RED, WHITE, CONC = '456f9c', '78a5c6', 'a05d49', 'e2e4e2', 'b7b8b3'
N = 60
rng = Random(2006)


def sq(v, p):
    return (1 if v >= 0 else -1)*abs(v)**p


def curve(a, b, e, i):
    t = 2*pi*(i+.5)/N
    return a*sq(cos(t), 2/e), b*sq(sin(t), 2/e)


def ring(s):
    """Ring of the lower bowl, s from 0 at the track to 1 at the promenade."""
    a = [curve(49.5, 95, 3, i) for i in range(N)]
    b = [curve(76, 110.5, 2.3, i) for i in range(N)]
    return [(p[0]+(q[0]-p[0])*s, p[1]+(q[1]-p[1])*s) for p, q in zip(a, b)]


def strip(mat, colors, a, za, b, zb, skip=()):
    for i in range(N):
        if i in skip:
            continue
        j = (i+1) % N
        c = colors if isinstance(colors, str) else colors[i]
        mat.face(c, [(*a[i], za), (*b[i], zb), (*b[j], zb), (*a[j], za)])




def field():
    edge = ring(0)
    for i in range(N):
        lawn.face('6b8f6c', [(0, 0, P-.12), (*edge[i], P-.12), (*edge[(i+1) % N], P-.12)])
    # Track: two straights and two bends of eight lanes round the pitch.
    def oval(r, n=20):
        return [(r*cos(-pi/2+pi*k/n+q), s*42.2+r*sin(-pi/2+pi*k/n+q)) for q, s in ((pi/2, 1), (3*pi/2, -1)) for k in range(n+1)]
    a, b = oval(36.6), oval(46.4)
    for i in range(len(a)):
        lawn.face('a98078', [(*a[i-1], P-.06), (*b[i-1], P-.06), (*b[i], P-.06), (*a[i], P-.06)])
    for k in range(1, 8):
        u, v = oval(36.6+1.22*k), oval(36.66+1.22*k)
        if k in (1, 4, 7):
            for i in range(len(u)):
                lawn.face('dad5cc', [(*u[i-1], P-.03), (*v[i-1], P-.03), (*v[i], P-.03), (*u[i], P-.03)])
    for p, q in zip(a, a[1:]+a[:1]):
        lawn.face('ad6249', [(0, 0, P-.05), (*p, P-.05), (*q, P-.05)])
    for k in range(14):
        y0, y1 = -54+108*k/14, -54+108*(k+1)/14
        lawn.face('5f8049' if k % 2 else '6a8c50', [(-35.5, y0, P), (35.5, y0, P), (35.5, y1, P), (-35.5, y1, P)])

    def line(x0, y0, x1, y1):
        lawn.face('e4e6df', [(x0, y0, P+.04), (x1, y0, P+.04), (x1, y1, P+.04), (x0, y1, P+.04)])
    for s in (1, -1):
        line(s*34-.09, -52.5, s*34+.09, 52.5)
        line(-34, s*52.5-.09, 34, s*52.5+.09)
        for w, d in ((20.15, 16.5), (9.15, 5.5)):
            for e in (1, -1):
                line(e*w-.09, min(s*52.5, s*(52.5-d)), e*w+.09, max(s*52.5, s*(52.5-d)))
            line(-w, s*(52.5-d)-.09, w, s*(52.5-d)+.09)
        for e in (1, -1):
            trim.box('eceeec', e*3.72, s*52.6, .12, .12, P, P+2.44)
        trim.box('eceeec', 0, s*52.6, 7.5, .12, P+2.44, P+2.56)
    line(-34, -.09, 34, .09)
    for i in range(24):
        q = [(r*cos(2*pi*k/24), r*sin(2*pi*k/24), P+.04) for r, k in ((9.05, i), (9.23, i), (9.23, i+1), (9.05, i+1))]
        lawn.face('e4e6df', q)


def bowl():
    """Nine seat rows in blue with orange blocks, aisles, wall and promenade."""
    rows, lo, hi = 7, P+1.4, P+9.6

    def seats(k):
        # Brick red at the north end and in the back rows, light blue in the
        # northeast, blue along the sides and round the south end.
        out = []
        for i in range(N):
            d = 360*(i+.5)/N
            c = (LIGHT if k < 4 else RED) if 48 < d < 80 else RED if 80 <= d < 125 else RED if k > 3 and 205 < d < 335 else BLUE
            out.append('a9aaa5' if i % 4 == 2 else c)
        return out
    wall = ring(0)
    inner = ring(.03)
    for i in range(N):
        j = (i+1) % N
        trim.face('c6c8c3', [(*wall[j], P-.2), (*wall[i], P-.2), (*wall[i], lo), (*wall[j], lo)])
        if i % 7 == 4:                      # stair mouths half way up
            x, y = [(p+q)/2 for p, q in zip(ring(.5)[i], ring(.5)[j])]
            pillar(x, y, 2.6, lo+3, lo+5.6, 'dcddd8')
            pillar(x, y, 1.8, lo+5.6, lo+5.64, '3a4145')
    strip(trim, CONC, wall, lo, inner, lo)
    for k in range(rows):
        s, t = .03+.86*k/rows, .03+.86*(k+1)/rows
        z0, z1 = lo+(hi-lo)*k/rows, lo+(hi-lo)*(k+1)/rows
        a, b = ring(s), ring(t)
        m = ring(s+(t-s)*.45)
        strip(lawn, seats(k), a, z0, a, z0+.42)
        strip(lawn, seats(k), a, z0+.42, m, z0+.45)
        strip(trim, '8f918d', m, z0+.45, b, z1)
    a, b = ring(.89), ring(1)
    strip(trim, CONC, a, hi, b, hi)
    out = [(x*(1+3/sqrt(x*x+y*y)), y*(1+3/sqrt(x*x+y*y))) for x, y in b]
    strip(trim, 'c6c7c2', b, hi, out, hi)
    for i in range(N):
        j = (i+1) % N
        if abs(out[i][0]) > 72:
            continue
        # End facade: plinth, glazed openings, white parapet with a rail.
        p, q = out[i], out[j]
        for z0, z1, c, mat in ((FOOT, P-1, '9b9b95', trim), (P-1, P+1, CONC, trim), (P+1, P+6.4, '3f4d55', trim), (P+6.4, hi+.9, WHITE, trim)):
            mat.face(c, [(*p, z0), (*q, z0), (*q, z1), (*p, z1)])
        trim.face(WHITE, [(*q, hi+.9), (*q, hi), (*p, hi), (*p, hi+.9)])
        l = sqrt(p[0]**2+p[1]**2)
        x, y = p[0]*(1+.7/l), p[1]*(1+.7/l)
        pillar(x, y, .8, FOOT, hi+.2, 'c9cac5')
        m = [(p[k]+q[k])/2*(1+.06/l) for k in (0, 1)]
        w = [(q[k]-p[k])*.36 for k in (0, 1)]
        if i % 2:
            glow.face('d8cfae', [(m[0]-w[0], m[1]-w[1], P+4.6), (m[0]+w[0], m[1]+w[1], P+4.6), (m[0]+w[0], m[1]+w[1], P+5.9), (m[0]-w[0], m[1]-w[1], P+5.9)])


def deck():
    """Paved walkway on a retaining wall, with bridges on three sides."""
    n, foot = N, [(x*.985, y*.985) for x, y in ring(1)]

    def at(r, k):
        x, y = foot[k % n]
        return (x*r/sqrt(x*x+y*y), y*r/sqrt(x*x+y*y))
    for k in range(n):
        a, b, c, d = foot[k], at(OUTER, k), at(OUTER, k+1), foot[(k+1) % n]
        trim.face('c9c1b1' if k % 6 else 'b3ab9c', [(*a, DECK), (*b, DECK), (*c, DECK), (*d, DECK)])
        trim.face('a8a294', [(*b, FOOT), (*c, FOOT), (*c, DECK+.5), (*b, DECK+.5)])
        if abs(b[0]+c[0]) < 18 and b[1] < 0:      # opening for the stairs
            continue
        e, g = at(OUTER-.45, k), at(OUTER-.45, k+1)
        trim.face('d6d1c4', [(*b, DECK+.5), (*c, DECK+.5), (*g, DECK+.5), (*e, DECK+.5)])
        trim.face('bdb7a9', [(*g, DECK), (*e, DECK), (*e, DECK+.5), (*g, DECK+.5)])
        if k % 3 == 0:
            x, y = at(OUTER-4, k)
            trim.box('6a7174', x, y, .14, .14, DECK, DECK+4.2)
            glow.box('f0e6c8', x, y, .5, .5, DECK+4.2, DECK+4.5)
    for x0, x1, y0, y1 in ((-12, 12, 129, 145), (-146, -129, -9, 9), (129, 144, -9, 9)):
        solid(trim, 'c9c1b1', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], FOOT, DECK+.01)
    # Service tunnel under the south stand, open at the walkway and the track.
    for y, d in ((-113.75, -1), (-95.05, 1)):
        trim.box('d8d9d4', 0, y+d*.15, 9.4, .5, DECK-.5, P+3.4)
        trim.box('23292c', 0, y+d*.25, 8, .5, DECK-.5, P+2.7 if d < 0 else P+1.3)
    # Stairs down on the south side.
    for k in range(20):
        trim.box('bab3a4' if k % 2 else 'aaa395', 0, -OUTER-.4-.4*k, 18, .42, FOOT, DECK-.17*(k+1))


def pillar(x, y, w, lo, hi, c, d=None):
    l = sqrt(x*x+y*y)
    ux, uy = x/l, y/l
    d = d or w
    plan = [(x+a*ux*d/2-b*uy*w/2, y+a*uy*d/2+b*ux*w/2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    solid(trim, c, plan, lo, hi)


def arc(v, r=R):
    return sqrt(r*r-v*v)


def rise(v):
    """Wave of the upper stands: high in the middle, low at both tips."""
    return cos(pi/2*v/(V+7))**1.25


def upper(s):
    n, rows = 26, 6
    front = 77.0
    vs = [-V+2*V*i/n for i in range(n+1)]
    base = P+12.2

    def at(v, t):
        """Seat surface: t = 0 front rail, 1 back row."""
        x0, x1 = min(front, arc(v)-1.5), arc(v)-1.2
        return x0+(x1-x0)*t, base+(x1-x0)*.6*t
    for i in range(n):
        a, b = vs[i], vs[i+1]

        def quad(mat, c, p, q, h0=0, h1=0):
            f = [(s*at(a, p)[0], a, at(a, p)[1]+h0), (s*at(a, q)[0], a, at(a, q)[1]+h1),
                 (s*at(b, q)[0], b, at(b, q)[1]+h1), (s*at(b, p)[0], b, at(b, p)[1]+h0)]
            mat.face(c, f if s > 0 else f[::-1])
        c = 'a9aaa5' if i % 5 == 2 else BLUE
        for k in range(rows):
            p, m, q = k/rows, (k+.5)/rows, (k+1)/rows
            quad(lawn, c, p, p, 0, .5)
            quad(lawn, c, p, m, .5, .5-(at((a+b)/2, m)[1]-at((a+b)/2, p)[1]))
            quad(trim, '8f918d', m, q, 0, 0)
        # Front slab, glass rail, lit fascia board and dark underside.
        f0, f1 = at(a, 0)[0], at(b, 0)[0]
        for z0, z1, c2, mat in ((base-1.5, base, WHITE, trim), (base, base+1, '7fa3b0', trim), (base-1.1, base-.55, 'c9d8e0', glow)):
            off = .06 if mat is glow else 0
            q = [(s*(f0-off), b if 0 else a, z0), (s*(f1-off), b, z0), (s*(f1-off), b, z1), (s*(f0-off), a, z1)]
            mat.face(c2, q[::-1] if s > 0 else q)
        lo = [(s*at(a, 0)[0], a, base-1.5), (s*at(b, 0)[0], b, base-1.5), (s*at(b, 1)[0], b, at(b, 1)[1]-1.6), (s*at(a, 1)[0], a, at(a, 1)[1]-1.6)]
        trim.face('83857f', lo if s > 0 else lo[::-1])
        facade(s, a, b, at(a, 1)[1]+1.6, at(b, 1)[1]+1.6, i)
    for v in (-V, V):
        # Close the tips of the stand.
        x0, x1 = 61, arc(v)
        q = [(s*x0, v, FOOT), (s*x1, v, FOOT), (s*x1, v, base+1), (s*x0, v, base+1)]
        trim.face(CONC, q if (s > 0) == (v < 0) else q[::-1])
    roof(s, vs, at)


def facade(s, a, b, ta, tb, i):
    """Curved street side: open arcade, glazed concourses, white sloping top."""
    def wall(mat, c, r, z0, z1, za=None):
        q = [(s*arc(a, r), a, z0), (s*arc(b, r), b, z0), (s*arc(b, r), b, z1 if za is None else za[1]), (s*arc(a, r), a, z1 if za is None else za[0])]
        mat.face(c, q if s > 0 else q[::-1])
    wall(trim, '94948e', R, FOOT, 1.2)
    wall(trim, '46545c', R-2.6, 1.0, 6.4)
    q = [(s*arc(a), a, 1.2), (s*arc(b), b, 1.2), (s*arc(b, R-2.7), b, 1.2), (s*arc(a, R-2.7), a, 1.2)]
    trim.face('a9a8a0', q[::-1] if s > 0 else q)
    trim.face('8d8e89', [(x, y, 6.4) for x, y, _ in (q if s > 0 else q[::-1])])
    if i % 2 == 0:
        wall(glow, 'e2d3ac', R-2.52, 4.4, 5.6)
    wall(trim, WHITE, R, 6.4, 7.7)
    wall(trim, ('5d7f90', '55788a', '688998')[i % 3], R-.35, 7.7, 11.6)
    if i % 3 == 1:
        wall(glow, 'c9c4ae', R-.28, 9.9, 11.3)
    wall(trim, WHITE, R, 11.6, 12.8)
    top = min(ta, tb)
    if top > 20:
        wall(trim, '5d7f90', R-.35, 12.8, 16.4)
        wall(trim, '9fb4be', R, 16.4, 17.0)
        wall(trim, 'cfd3d2', R, 17.0, 0, (ta, tb))
    else:
        wall(trim, 'd5d8d6', R, 12.8, 0, (max(12.9, ta), max(12.9, tb)))
    for z in (22, 28, 34):
        if top > z+1:
            wall(trim, 'a9b2b5', R+.05, z, z+.22)
    # Radial piers that carry the back of the roof.
    x = s*arc(a, R+.5)
    pillar(x, a, .75, FOOT, max(13, ta-.4), 'dcdedb', 1.5)


def roof(s, vs, at):
    """Crescent shell, lifted at the pitch side, below a white arch truss."""
    m = 5

    def top(v, t):
        inner, outer = 72.5-3.5*(v/V)**2, max(arc(v, R+2.5), 80)
        h = rise(v)
        back = at(v, 1)[1]+3.2
        x = inner+(outer-inner)*(1-t)
        z = back+(6.5*t+3.4*sin(pi*t))*(.25+.75*h)
        return s*x, v, z
    n = len(vs)-1
    for i in range(n):
        a, b = vs[i], vs[i+1]
        for k in range(m):
            t0, t1 = k/m, (k+1)/m
            q = [top(a, t0), top(b, t0), top(b, t1), top(a, t1)]
            up = q if s > 0 else q[::-1]
            shell = ('e9ebea', 'e3e6e6')[i % 2]
            trim.face(shell, up)
            trim.face('b3babc', [(x, y, z-.5) for x, y, z in up[::-1]])
        for t, d in ((0, 1), (1, -1)):
            p, q = top(a, t), top(b, t)
            f = [(p[0], p[1], p[2]-.95), (q[0], q[1], q[2]-.95), (q[0], q[1], q[2]+.12), (p[0], p[1], p[2]+.12)]
            trim.face('f0f1ef', f if (s*d > 0) else f[::-1])
        # Ribs below the shell and floodlights at the front edge.
        for k in range(3 if i % 2 else 0):
            p, q = top(a, k/3), top(a, (k+1)/3)
            tube([(p[0], p[1], p[2]-.8), (q[0], q[1], q[2]-.8)], .2, 'd9dcda', 3)
        # Props from the back row to the shell.
        if i % 2 == 0:
            p = at(a, .97)
            e = top(a, .3)
            tube([(s*p[0], a, p[1]), (e[0], e[1], e[2]-.6)], .24, 'dfe1df', 4)
        if 3 < i < n-3:
            p = top((a+b)/2, 1)
            glow.box('f2f1e6', p[0]+s*.3, p[1], .7, 3.0, p[2]-1.35, p[2]-.98)
    # Free arch that stands on the ground north and south of the roof and
    # carries its front edge. A box of four chords with lattice faces.
    k, span, crown = 26, 127, 50
    def rib(i, dx, dz):
        v = -span+2*span*i/k
        c = 1-(v/span)**2
        return s*(68+5.5*c+dx), v, FOOT+4+(crown-FOOT-4)*c**.92+dz
    corners = ((-1.7, 0), (1.7, 0), (1.7, 3.4), (-1.7, 3.4))
    chords = [[rib(i, *c) for i in range(k+1)] for c in corners]
    for c in chords:
        tube(c, .3, 'eef0ee', 3)
    for i in range(k):
        for e, f in ((1, 2), (2, 3), (3, 0)):
            p, q = (chords[e][i], chords[f][i+1]) if i % 2 else (chords[f][i], chords[e][i+1])
            tube([p, q], .11, 'dfe2e0', 3)
    for i in range(5, k-4):              # hangers to the roof edge
        x, y, z = rib(i, 0, 0)
        if abs(y) < V-3:
            e = top(y, .97)
            if z > e[2]+.6:
                tube([(x, y, z), e], .13, 'e4e6e4', 3)
    for i in (0, k):
        x, y, z = rib(i, 0, 0)
        trim.box('b7b8b3', x, y, 6.5, 6, FOOT, z+1)


def tube(path, r, c, n=6):
    """Pipe along a path with rings that face along it."""
    rings = []
    for i, p in enumerate(path):
        a, b = path[max(0, i-1)], path[min(len(path)-1, i+1)]
        d = [q-w for q, w in zip(b, a)]
        l = sqrt(sum(v*v for v in d))
        d = [v/l for v in d]
        ref = (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)
        u = (d[1]*ref[2]-d[2]*ref[1], d[2]*ref[0]-d[0]*ref[2], d[0]*ref[1]-d[1]*ref[0])
        l = sqrt(sum(v*v for v in u))
        u = [v/l for v in u]
        w = (u[1]*d[2]-u[2]*d[1], u[2]*d[0]-u[0]*d[2], u[0]*d[1]-u[1]*d[0])
        rings.append([tuple(p[e]+r*(cos(2*pi*j/n)*u[e]+sin(2*pi*j/n)*w[e]) for e in range(3)) for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            trim.face(c, [a[j], a[j-1], b[j-1], b[j]])


def board():
    """Large screen above the south end, a small stage and the dugouts."""
    y, z = -106.5, P+11.5
    for x in (-9, -3, 3, 9):
        trim.box('8d9499', x, y-.6, .7, .7, P+9.4, z+9.6)
    trim.box('4b555b', 0, y, 24, 1.1, z, z+9.8)
    trim.box('20262a', 0, y+.6, 22.6, .1, z+.7, z+9.1)
    glow.face('7fa9bd', [(10.6, y+.7, z+1.2), (-10.6, y+.7, z+1.2), (-10.6, y+.7, z+8.6), (10.6, y+.7, z+8.6)])
    # Dugouts on the west side of the track, and gate posts.
    for v in (-14, 14):
        trim.box('c3cbce', -47.6, v, 1.5, 9, P+2.0, P+2.15)
        trim.box('6f8a96', -48.3, v, .1, 9, P-.1, P+2.0)
        lawn.box(BLUE, -47.8, v, .6, 8.4, P-.1, P+.5)
    for k in range(5):                      # temporary stand behind the north goal
        trim.box(('c9d3da', 'aebcc6')[k % 2], -1, 63+1.5*k, 30, 1.5, P-.1, P+.6+.45*k)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    trim = Finish('White steel and concrete', .62, .05)
    lawn = Finish('Seats, grass and track', .88, 0)
    glow = Finish('Floodlight and concourse glow', .4, 0, (.85, .8, .66))
    field()
    bowl()
    deck()
    upper(1)
    upper(-1)
    board()
    for m in (trim, lawn, glow):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
