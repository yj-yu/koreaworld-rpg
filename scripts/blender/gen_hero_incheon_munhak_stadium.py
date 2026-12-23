"""Incheon Munhak main stadium. Metres, X east, Blender Y north, field at 0.

A round bowl with a tall west stand, a lower east stand and shallow ends.
24 masts stand on the rim. Cables from their heads carry the high point of
one membrane field each and the inner tension ring.
The count of high points and the cable principle are published. Heights,
tiers, column spacing and colours are estimates.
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
N, M, BASE, DECK = 24, 96, -9, 6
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
    return 25+(6.5-3.2*cos(t))*(1-ends(t))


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
    loft(shell, out(116, BASE), out(116, DECK), '8e8b84', CONCRETE)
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
            if i % 4 == 0:
                return aisle
            wave = 5*sin(i*2*pi/M*6)
            return seats[4] if abs(row-4-wave*.5) < .8 else pick[i//2]
        return f
    steps = 10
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
    loft(shell, track, infield, '9c5a4a')
    for r in (.25, .5, .75):
        a = [tuple(p[k]+(q[k]-p[k])*r for k in (0, 1))+(.2,) for p, q in zip(track, infield)]
        b = [tuple(v*.9975 for v in p[:2])+(.2,) for p in a]
        loft(shell, a, b, 'd9cfc6')
    shell.face('5a7a45', infield)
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
    for i in range(72):
        t = 2*pi*(i+.5)/72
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
        a, b = 2*pi*i/72, 2*pi*(i+1)/72
        bay = Bay((106.05*cos(a), 106.05*sin(a)), (106.05*cos(b), 106.05*sin(b)))
        w = bay.width
        if i % 2:
            bay.panel(glow, 'c8b894', 1, w-2, DECK+2.95, DECK+3.7, .1)
        bay.panel(shell, '5d7782' if i % 3 else '47616d', .8, w-1.6, DECK+.1, DECK+2.9, .06)
        for h in (DECK+4.4, DECK+9, DECK+13.6):
            if h < top-1.5:
                bay.ledge(shell, PALE, 0, w, h, h+1.1, 2.1)
        # Pilasters on the lower wall, rail on the deck.
        low = Bay((116*cos(a), 116*sin(a)), (116*cos(b), 116*sin(b)))
        low.panel(shell, '79766f', 0, .7, BASE, DECK-.8, .12)
        low.panel(shell, PALE, 0, low.width, DECK-.8, DECK+1.1, .14)
        shell.face(CONCRETE, [low.at(x, h) for x, h in [(low.width, DECK), (0, DECK), (0, DECK+1.1), (low.width, DECK+1.1)]])


def approaches():
    # Broad stairs rise from the lower ground at both ends and the southeast.
    # Glazed main entrance under a canopy on the west side.
    for t, w, run in [(-pi/2, 34, 20), (pi/2, 26, 17), (-pi/4, 22, 14), (pi/4, 22, 14)]:
        d, s = Vector((cos(t), sin(t))), Vector((-sin(t), cos(t)))
        n = 18
        fall = run*.55
        for k in range(n):
            r = 115.4+run*k/n
            z = DECK-fall*k/n
            q = [tuple(d*a+s*b) for a, b in [(r, -w/2), (r+run/n, -w/2), (r+run/n, w/2), (r, w/2)]]
            shell.face('b5b1a7', [(*v, z) for v in q])
            z2 = z-fall/n
            shell.face('8c8981', [(*q[1], z2), (*q[2], z2), (*q[2], z), (*q[1], z)])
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


def surface(t, u, k):
    """Membrane height. u runs from the compression ring to the inner ring."""
    outer = ring_height(t)
    inner = outer+1.5
    s = (t*N/(2*pi)-k)*2                       # -1 to 1 across one field
    d = min(1, hypot(s*.92, (u-.42)/.52))
    peak = 7.6*(1-d)**1.75
    ridge = 1.9*(1-s*s)*(1-abs(2*u-1)**3)      # arch supports inside the field
    sag = -1.5*sin(pi*u)*s*s
    return outer+(inner-outer)*u+peak+ridge+sag


def plan(t, u):
    (a, b), (c, d) = oval(118.5, 118.5, t), oval(57, 81, t, 2.3)
    return a+(c-a)*u, b+(d-b)*u


def roof():
    us = [0, .14, .27, .36, .42, .48, .58, .73, .88, 1]
    ss = [-.5, -.34, -.18, -.06, .06, .18, .34, .5]
    for k in range(N):
        grid = [[(*plan(t, u), surface(t, u, k)) for t in [(k+s)*2*pi/N for s in ss]] for u in us]
        for i in range(len(us)-1):
            for j in range(len(ss)-1):
                a, b, c, d = grid[i][j], grid[i][j+1], grid[i+1][j+1], grid[i+1][j]
                shade = lambda q: 'f3f1ea' if q in (3, 4) else 'e2e2dc' if abs(q-3.5) > 3 else 'ebeae4'
                sail.face([shade(j), shade(j+1), shade(j+1), shade(j)], [a, b, c, d])
        # The underside uses every other station.
        under = [[(*p[:2], p[2]-.3) for p in [row[j] for j in (0, 2, 5, 7)]] for row in
                 (grid[i] for i in (0, 2, 4, 6, 9))]
        for a, b in zip(under, under[1:]):
            for j in range(3):
                sail.face('d3d2ca', [b[j], b[j+1], a[j+1], a[j]])
        t = 2*pi*k/N
        x, y = plan(t, .42)
        top = surface(t, .42, k)
        # Reinforced high point.
        for r0, z0, r1, z1 in [(2, -.75, 1.1, -.1), (1.1, -.1, 1.1, .45)]:
            a = [(x+r0*cos(i*pi/4), y+r0*sin(i*pi/4), top+z0) for i in range(8)]
            b = [(x+r1*cos(i*pi/4), y+r1*sin(i*pi/4), top+z1) for i in range(8)]
            loft(shell, a, b, 'c5cacb')
        shell.face('b2b8ba', b)
        # Mast on the rim, with upper, lower and tie-down cables.
        ox, oy = plan(t, .035)
        z = ring_height(t)
        head = z+18.5+3*(1-ends(t))*(-cos(t) if cos(t) < 0 else .2)
        foot = (ox, oy, DECK)
        tube(shell, STEEL, foot, (ox, oy, z), .62, 6)
        tube(shell, 'eef0ef', (ox, oy, z), (ox, oy, head), .62, 8, .3)
        ix, iy = plan(t, 1)
        iz = surface(t, 1, k)
        cable = 'cdd2d4'
        tube(shell, cable, (ox, oy, head-.6), (x, y, top+.6), .13, 3)
        tube(shell, cable, (ox, oy, head-1.6), (ix, iy, iz+.4), .13, 3)
        tube(shell, cable, (ox, oy, z-3), (ix, iy, iz-2.4), .13, 3)
        for s in (-.5, .5):
            tx, ty = plan(t+s*2*pi/N, 0)
            tube(shell, cable, (ox, oy, head-1), (tx, ty, ring_height(t+s*2*pi/N)), .11, 3)
        px, py = (v*126.5/118.5 for v in plan(t, 0))
        tube(shell, cable, (ox, oy, head-.6), (px, py, z+.5), .12, 3)
        tube(shell, STEEL, plan(t, 0)+(z-.2,), (px, py, z+.5), .3, 4)
        tube(shell, cable, (px, py, z+.5), (px*.955, py*.955, DECK+.2), .12, 3)
        # Floodlights on the catwalk at the inner edge.
        if k % 2 == 0:
            f = atan2(iy, ix)
            for m in (-1.6, 0, 1.6):
                cx, cy = ix*1.02-sin(f)*m, iy*1.02+cos(f)*m
                glow.box('f1efe2', cx, cy, 1.1, 1.1, iz-1.7, iz-.7)
    # Compression ring outside and the twin tension cables inside.
    ang = [2*pi*i/72 for i in range(72)]
    for i in range(72):
        a, b = ang[i], ang[(i+1) % 72]
        tube(shell, STEEL, plan(a, 0)+(ring_height(a)-.35,), plan(b, 0)+(ring_height(b)-.35,), .62, 5)
        tube(shell, 'c3c9cb', plan(a, 1)+(ring_height(a)+1.4,), plan(b, 1)+(ring_height(b)+1.4,), .22, 3)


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
