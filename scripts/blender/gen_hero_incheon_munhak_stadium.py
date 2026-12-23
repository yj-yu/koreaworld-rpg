"""Incheon Munhak main stadium. Metres, X east, Blender Y north, field at 0.

A round bowl with tall east and west stands and low ends. A ring of 24 white
tents covers the stands. Each tent hangs from a slim column near the rim,
rises to a point with a spike, and is cut back in a curve between columns.
Roof plan and tents follow satellite pictures, the north side follows a
public photo. Heights, tiers, seat colours and the south side are estimates.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-munhak-stadium.glb'
N, M, BASE, DECK = 24, 72, -9, 6
CONCRETE, PALE, DARK, STEEL = 'b3afa5', 'c9c6bc', '3c4347', 'dfe2e2'
rng = Random(2002)


def oval(a, b, t, e=2.0):
    c, s = cos(t), sin(t)
    r = (abs(c/a)**e+abs(s/b)**e)**(-1/e)
    return r*c, r*s


def ends(t):
    return sin(t)**2


def rim(t):
    """Top of the stands: west 27, east 21, ends 13."""
    return 13+(11-3*cos(t))*(1-ends(t))**1.3


def ring_height(t):
    return 26+(5-1.5*cos(t))*(1-ends(t))


def at(t, u, z):
    """u runs from the front row (0) to the back of the stands (1)."""
    (a, b), (c, d) = oval(50, 91, t, 2.5), oval(112, 112, t)
    return a+(c-a)*u, b+(d-b)*u, z


def loft(mat, a, b, color, color2=None):
    """Ring strip. It faces out when b is above a, up when b is inside a."""
    for i in range(len(a)):
        j = (i+1) % len(a)
        c = color(i) if callable(color) else color
        d = color2 or c
        mat.face([c, c, d, d], [a[i], a[j], b[j], b[i]])


def tube(mat, color, p, q, r, n=4, r2=None):
    p, q = Vector(p), Vector(q)
    d = (q-p).normalized()
    u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized()
    v = d.cross(u)
    def loop(c, s):
        return [tuple(c+s*(u*cos(2*pi*i/n)+v*sin(2*pi*i/n))) for i in range(n)]
    a, b = loop(p, r), loop(q, r if r2 is None else r2)
    for i in range(n):
        j = (i+1) % n
        mat.face(color, [a[i], a[j], b[j], b[i]])
    if r2 is not None:
        mat.face(color, b)


def bowl():
    ang = [2*pi*i/M for i in range(M)]
    ring = lambda u, f: [at(t, u, f(t)) for t in ang]
    # Outside wall below the concourse deck, then a deep open gallery.
    out = lambda r, z: [(r*cos(t), r*sin(t), z(t) if callable(z) else z) for t in ang]
    loft(shell, out(111, BASE), out(111, DECK-3), '3d4448', '565d5f')
    loft(shell, out(111, DECK-3), out(116, DECK-3), '6b6862')
    loft(shell, out(116, DECK-3), out(116, DECK), '9a978f', CONCRETE)
    loft(shell, out(116, DECK), out(106, DECK), '9d9990')
    loft(shell, out(106, DECK), out(106, lambda t: rim(t)-1.6), '4a5356', '6a7071')
    loft(shell, out(106, lambda t: rim(t)-1.6), out(113, lambda t: rim(t)-1), '77756f')
    loft(shell, out(113, lambda t: rim(t)-1), out(113, lambda t: rim(t)+1.1), PALE)
    loft(shell, out(113, lambda t: rim(t)+1.1), ring(.99, lambda t: rim(t)+1.1), PALE)
    # Seats: two tiers of broad steps with aisles and a dark vomitory band.
    seats = ['3f6f9c', '4a7ba8', '35638f', '5b89b0', 'cfd6d8']
    aisle = 'a7a59d'
    pick = [rng.choice(seats[:4]) for _ in range(M//2)]
    def tint(row):
        def f(i):
            if i % 3 == 0:
                return aisle
            wave = 5*sin(i*2*pi/M*6)
            return seats[4] if abs(row-4-wave*.5) < .8 else pick[i//2 % len(pick)]
        return f
    steps = 9
    height = lambda u: lambda t: 1.6+(rim(t)-1.6)*(.3*u+.7*u*u)
    prev = ring(.99, lambda t: rim(t)+1.1)
    for k in range(steps, 0, -1):
        lo = height((k-1)/steps)
        top = ring(k/steps, lo)
        band = k == 6
        loft(shell, prev, top, '454b4e' if band else '8b8a85')
        prev = ring((k-1)/steps, lo)
        loft(shell, top, prev, aisle if band else tint(k))
    foot = ring(0, lambda t: .2)
    loft(shell, prev, foot, '6f7f8a')
    loft(shell, foot, [(*oval(46, 87.5, t, 2.7), .18) for t in ang], '88857d')


def field():
    ang = [2*pi*i/M for i in range(M)]
    track = [(*oval(46, 87.5, t, 2.7), .18) for t in ang]
    infield = [(*oval(36.5, 78.5, t, 2.7), .18) for t in ang]
    loft(shell, track, infield, '4f7fae')
    for r in (.25, .5, .75):
        a = [tuple(p[k]+(q[k]-p[k])*r for k in (0, 1))+(.2,) for p, q in zip(track, infield)]
        b = [tuple(v*.9975 for v in p[:2])+(.2,) for p in a]
        loft(shell, a, b, 'c9d9e4')
    loft(shell, infield, [(max(-36, min(36, x)), max(-55.5, min(55.5, y)), .18) for x, y, _ in infield], '5b86b0')
    for x, y, w, d in ((0, 54.3, 73, 3.6), (0, -54.3, 73, 3.6), (35.2, 0, 2.6, 105), (-35.2, 0, 2.6, 105)):
        shell.face('55783f', [(*q, .21) for q in rect(x, y, w, d)])
    for k in range(12):
        shell.face('5f8748' if k % 2 else '6c9551',
                   [(*p, .22) for p in rect(0, -52.5+8.75*(k+.5), 68, 8.75)])
    def line(x, y, w, d):
        shell.face('e9ece4', [(*p, .24) for p in rect(x, y, w, d)])
    for s in (-1, 1):
        line(34*s, 0, .16, 105)
        line(0, 52.5*s, 68, .16)
        line(0, 36*s, 40.3, .16)
        line(0, 47*s, 18.3, .16)
        for x in (-20.15, 20.15):
            line(x, 44.2*s, .16, 16.5)
        for x in (-3.66, 3.66):
            shell.box('f0f0ec', x, 52.6*s, .14, .14, .2, 2.5)
        shell.box('f0f0ec', 0, 52.6*s, 7.4, .14, 2.44, 2.58)
    line(0, 0, 68, .16)
    for i in range(24):
        a, b = 2*pi*i/24, 2*pi*(i+1)/24
        shell.face('e9ece4', [(r*cos(t), r*sin(t), .24) for r, t in
                              [(9.23, a), (9.23, b), (9.07, b), (9.07, a)]])


def frames():
    """Raker columns, gallery floors, glazing and gates along the outside."""
    for i in range(60):
        t = 2*pi*(i+.5)/60
        top = rim(t)-1.2
        d = Vector((cos(t), sin(t)))
        s = Vector((-d.y, d.x))*.45
        def p(r, k, z):
            return (d.x*r+s.x*k, d.y*r+s.y*k, z)
        r0, r1 = 109.4, 112.8
        for k in (-1, 1):
            f = [p(r0-1, k, DECK), p(r0, k, DECK), p(r1, k, top), p(r1-2.6, k, top)]
            shell.face(PALE if k < 0 else CONCRETE, f if k < 0 else f[::-1])
        shell.face([CONCRETE, CONCRETE, PALE, PALE],
                   [p(r0, -1, DECK), p(r0, 1, DECK), p(r1, 1, top), p(r1, -1, top)])
        shell.face('86837b', [p(r0-1, 1, DECK), p(r0-1, -1, DECK), p(r1-2.6, -1, top), p(r1-2.6, 1, top)])
        # Bays between the columns.
        a, b = 2*pi*i/60, 2*pi*(i+1)/60
        bay = Bay((106.05*cos(a), 106.05*sin(a)), (106.05*cos(b), 106.05*sin(b)))
        w = bay.width
        if i % 2:
            bay.panel(glow, 'c8b894', 1, w-2, DECK+2.95, DECK+3.7, .1)
        bay.panel(shell, '5d7782' if i % 3 else '47616d', .8, w-1.6, DECK+.1, DECK+2.9, .06)
        for h in (DECK+4.4, DECK+9, DECK+13.6):
            if h < top-1.5 and (h > DECK+5 or i % 2):
                bay.ledge(shell, PALE, 0, w, h, h+1.1, 2.1)
        # Pilasters on the lower wall, rail on the deck.
        low = Bay((116*cos(a), 116*sin(a)), (116*cos(b), 116*sin(b)))
        shell.box('a39f96', 114.6*cos(a), 114.6*sin(a), 1.3, 1.3, BASE, DECK-2.9)
        wall = Bay((111*cos(a), 111*sin(a)), (111*cos(b), 111*sin(b)))
        wall.panel(glow if i % 5 == 0 else shell, '9f957a' if i % 5 == 0 else ('8f8c84' if i % 3 else '5b7076'), 1.2, wall.width-1.8, BASE+3.4, DECK-4.4, .08)
        low.panel(shell, PALE, 0, low.width, DECK-.8, DECK+1.1, .14)
        shell.face(CONCRETE, [low.at(x, h) for x, h in [(low.width, DECK), (0, DECK), (0, DECK+1.1), (low.width, DECK+1.1)]])


def approaches():
    # Broad stairs rise from the lower ground on the north side.
    # Glazed main entrance under a canopy on the west side.
    for t, w, run in [(pi*.52, 28, 17), (pi*.28, 20, 22), (pi*.68, 18, 16), (pi*.77, 18, 22)]:
        d, s = Vector((cos(t), sin(t))), Vector((-sin(t), cos(t)))
        n = 18
        fall = 11
        for k in range(n):
            r = 115.4+run*k/n
            z = DECK-fall*k/n
            q = [tuple(d*a+s*b) for a, b in [(r, -w/2), (r+run/n, -w/2), (r+run/n, w/2), (r, w/2)]]
            shell.face('b5b1a7', [(*v, z) for v in q])
            z2 = z-fall/n
            shell.face('98948a' if k % 2 else '7d7a72', [(*q[1], z2), (*q[2], z2), (*q[2], z), (*q[1], z)])
            for a, b in ((q[0], q[1]), (q[2], q[3])):
                shell.face('9b978d', [(*a, BASE), (*b, BASE), (*b, z), (*a, z)])
        e = [tuple(d*(115.4+run)+s*b) for b in (-w/2, w/2)]
        shell.face('8c8981', [(*e[0], BASE), (*e[1], BASE), (*e[1], DECK-fall), (*e[0], DECK-fall)])
    shell.box(PALE, -117, 0, 14, 46, DECK+5.2, DECK+6)
    glow.box('e0cfa4', -118, 0, 9, 42, DECK+5.08, DECK+5.2)
    for y in range(-20, 21, 8):
        tube(shell, STEEL, (-122.5, y, 0), (-122.5, y, DECK+5.2), .3, 6)
    shell.box('4f6873', -111.5, 0, 6, 40, DECK, DECK+5.2)
    for y in range(-18, 19, 4):
        shell.box('c9ced0', -114.55, y, .15, .2, DECK, DECK+5.2)


PEAK = 11.5                      # metres from the ring in to the tent point


def edge(s):
    """Cut of the membrane edge. s runs -1 to 1 between two mid points."""
    return 126-8.5*(1-(1-abs(s))**2)


def plan(t, u, s=0):
    r, (c, d) = edge(s), oval(72.5, 88, t, 2.1)
    a, b = r*cos(t), r*sin(t)
    return a+(c-a)*u, b+(d-b)*u


def surface(t, u, k):
    """Membrane height. u runs from the outer edge to the inner ring."""
    s = (t*N/(2*pi)-k)*2
    x, y = plan(t, u, s)
    c = 2*pi*k/N
    d = min(1, hypot(x-(126-PEAK)*cos(c), y-(126-PEAK)*sin(c))/19)
    z = ring_height(t)
    valley = -2.6*s*s*sin(pi*min(1, u*1.15))
    arch = 1.5*(1-s*s)*sin(pi*u)*(u > .3)
    return z+1.2*u+10.5*(1-d)**2.1+1.2*(1-d)+valley+arch


def roof():
    ss = [-.5, -.34, -.18, -.055, .055, .18, .34, .5]
    for k in range(N):
        c = 2*pi*k/N
        inner = hypot(*plan(c, 1))
        u0 = PEAK/(126-inner)
        us = [0, u0*.5, u0*.88, u0*1.12, u0*1.5, u0*2.1, .7, 1]
        grid = [[(*plan(c+q*2*pi/N, u, q*2), surface(c+q*2*pi/N, u, k)) for q in ss] for u in us]
        shade = lambda q: 'f6f4ee' if q in (3, 4) else 'dcddd9' if q in (0, 7) else 'ecebe6'
        for i in range(len(us)-1):
            for j in range(len(ss)-1):
                sail.face([shade(j), shade(j+1), shade(j+1), shade(j)],
                          [grid[i][j], grid[i][j+1], grid[i+1][j+1], grid[i+1][j]])
        under = [[(*q[:2], q[2]-.3-1.1*(i not in (0, 7))) for q in [row[j] for j in (0, 2, 5, 7)]] for i, row in
                 ((i, grid[i]) for i in (0, 2, 4, 6, 7))]
        for a, b in zip(under, under[1:]):
            for j in range(3):
                sail.face('d9d3c2', [b[j], b[j+1], a[j+1], a[j]])
        # Slim column, metal cap over the tent point and a spike.
        x, y = (126-PEAK)*cos(c), (126-PEAK)*sin(c)
        top = surface(c, u0, k)
        tube(shell, 'eceeec', (x, y, DECK), (x, y, top-1), .62, 8)
        for r0, z0, r1, z1 in [(2.3, -1.3, 1.2, .1), (1.2, .1, .75, .5)]:
            a = [(x+r0*cos(i*pi/4), y+r0*sin(i*pi/4), top+z0) for i in range(8)]
            b = [(x+r1*cos(i*pi/4), y+r1*sin(i*pi/4), top+z1) for i in range(8)]
            loft(shell, a, b, 'b9bfc0')
        shell.face('8f9799', b)
        tube(shell, '8c9496', (x, y, top+.4), (x, y, top+1.6), .55, 6, .5)
        tube(shell, 'a9b1b3', (x, y, top+1.6), (x, y, top+5.4), .42, 6, .08)
        # Stays from the spike to the ring, with a strut under the tip.
        tip = (126*cos(c), 126*sin(c), ring_height(c))
        head = (x, y, top+3.6)
        tube(shell, 'cdd2d4', head, tip, .1, 3)
        for q in (-.5, .5):
            t = c+q*2*pi/N
            tube(shell, 'cdd2d4', head, (126*cos(t), 126*sin(t), ring_height(t)), .1, 3)
        tube(shell, STEEL, tip, (x, y, ring_height(c)-2.6), .3, 4)
    # Steel ring outside the tents, dark lattice ring with lamps inside.
    n = 48
    ang = [2*pi*i/n for i in range(n)]
    for i in range(n):
        a, b = ang[i], ang[(i+1) % n]
        tube(shell, STEEL, (126*cos(a), 126*sin(a), ring_height(a)), (126*cos(b), 126*sin(b), ring_height(b)), .5, 5)
        lo, hi = (lambda t: plan(t, 1.01)+(ring_height(t)-1.6,)), (lambda t: plan(t, 1)+(ring_height(t)+.9,))
        tube(shell, '5d6568', hi(a), hi(b), .24, 3)
        tube(shell, '5d6568', lo(a), lo(b), .2, 3)
        tube(shell, '5d6568', lo(a) if i % 2 else hi(a), hi(b) if i % 2 else lo(b), .13, 3)
        if i % 2 == 0:
            x, y, z = lo(a)
            glow.box('f1efe2', x, y, 1.0, 1.0, z-1.1, z-.2)


def boards():
    for s in (-1, 1):
        y = 101*s
        shell.box(DARK, 0, y, 25, 1.6, 13.5, 23)
        face = Bay((-12, y-.85*s), (12, y-.85*s)) if s > 0 else Bay((12, y-.85*s), (-12, y-.85*s))
        face.panel(shell, '27323b', .3, 23.4, 14, 22.5, .03)
        for x in (-9, 9):
            shell.box(STEEL, x, y, .8, .8, 9, 13.6)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    shell = Finish('Exposed concrete and white steel', .74, .06)
    sail = Finish('Tensile roof membrane', .62, 0)
    glow = Finish('Floodlight and concourse glow', .4, .05, (.78, .72, .58))
    bowl()
    field()
    frames()
    approaches()
    roof()
    boards()
    for mat in (shell, sail, glow):
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
