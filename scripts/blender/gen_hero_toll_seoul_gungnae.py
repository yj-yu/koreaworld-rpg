"""Seoul toll plaza on the Gyeongbu Expressway, Gungnae-dong.

Metres, +X east across the lanes, traffic along Y. The 169 m by 18.5 m canopy
follows the map outline. Booth islands stand only between the mapped roadways,
so every mapped lane passes under the canopy. The shallow arch, the strut
spacing, the booth layout, heights and the lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/toll-seoul-gungnae.glb'
HALF, WHITE, STEEL, DARK = 84.4, 'dfe2e1', 'aab2b6', '3c464d'
ISLANDS = [-82.6, -72.7, -67, -61.3, -43.2, -38, -18.1, 1.9, 7.6, 13.3, 19, 24.6, 42.9, 48.6, 54.3, 60, 65.7, 71.4, 77]
PIERS = [-82.6, -67, -40.6, -18.1, 1.9, 24.6, 42.9, 60, 77]
GROUND = [(-85, 1.8), (-72, 1), (-48, .1), (-24, 0), (0, .15), (24, .7), (48, .7), (60, 1.1), (72, 1.7), (85, 2.4)]
rng = Random(1987)


def ground(x):
    for (a, h), (b, k) in zip(GROUND, GROUND[1:]):
        if x <= b:
            return h+(k-h)*max(0, x-a)/(b-a)
    return GROUND[-1][1]


def under(x):
    return 8.6+4.2*(1-(x/HALF)**2)


def depth(x):
    return 7.0+2.25*(1-abs(x/HALF)**3)


def section(x):
    """Canopy section from the north lip, over the top, to the south lip and back."""
    d, z = depth(x), under(x)
    t = 1.15+.75*(1-(x/HALF)**2)
    upper = [(d*cos(pi*i/10), z+.42+t*sin(pi*i/10)**.8 if 0 < i < 10 else z+.42) for i in range(11)]
    lower = [(-d, z), (-d+1.1, z-.02), (d-1.1, z-.02), (d, z)]
    return [(x, y, h) for y, h in upper+lower]


def canopy():
    n = 60
    xs = [-HALF+2*HALF*i/n for i in range(n+1)]
    rings = [section(x) for x in xs]
    m = len(rings[0])
    for i in range(n):
        a, b = rings[i], rings[i+1]
        for j in range(m):
            k = (j+1) % m
            if j < 10:
                c = ['c9cfd1', 'd3d8d9', 'dde0e0', 'e4e6e5', 'e7e9e8'][min(j, 9-j)]
                roof.face(c, [a[j], b[j], b[k], a[k]])
            else:
                c = {10: 'eef0ee', 11: 'b9bfc0', 12: '9da5a8', 13: 'b9bfc0', 14: 'eef0ee'}[j]
                roof.face(c, [a[j], b[j], b[k], a[k]])
        # Standing seams on the roof, ribs and lamp strips below it.
        for j in range(0, 10):
            p, q = a[j], a[j+1]
            roof.face('b4bcbf', [(p[0]-.07, p[1], p[2]+.05), (p[0]+.07, p[1], p[2]+.05), (q[0]+.07, q[1], q[2]+.05), (q[0]-.07, q[1], q[2]+.05)])
        x, d = (xs[i]+xs[i+1])/2, depth(xs[i])
        z = under(x)
        roof.box('808a8f', xs[i], 0, .16, 2*d-2.4, under(xs[i])-.2, under(xs[i]))
        for y in (-5.2, 0, 5.2):
            lamps.face('f2ecd8', [(x-.75, y+.18, z-.06), (x+.75, y+.18, z-.06), (x+.75, y-.18, z-.06), (x-.75, y-.18, z-.06)])
        # Thin light line and dark shadow gap in both edges.
        for s in (1, -1):
            u, v = [(xs[k], s*(depth(xs[k])+.015), under(xs[k])) for k in (i, i+1)]
            for lo, hi, mat, c in ((.05, .13, lamps, 'cfe0ea'), (.27, .33, roof, '7a868c')):
                q = [(u[0], u[1], u[2]+lo), (v[0], v[1], v[2]+lo), (v[0], v[1], v[2]+hi), (u[0], u[1], u[2]+hi)]
                mat.face(c, q if s < 0 else q[::-1])
    for ring, end in ((rings[0], 0), (rings[-1], 1)):
        roof.face('d9dcdb', ring if end else ring[::-1])


def tube(c, a, b, r0, r1, n=8):
    """Strut between two points. It leans mostly upward."""
    P = [[(p[0]+r*cos(2*pi*i/n), p[1]+r*sin(2*pi*i/n), p[2]) for i in range(n)] for p, r in ((a, r0), (b, r1))]
    for i in range(n):
        roof.face(c, [P[0][i-1], P[0][i], P[1][i], P[1][i-1]])


def piers():
    for x in PIERS:
        g = ground(x)
        for y in (-4.4, 4.4):
            roof.box('8f969a', x, y, 1.1, 1.1, g+.2, g+1.25)
            tube(WHITE, (x, y, g+1.2), (x, y, g+4.3), .36, .33, 12)
            for u in (-2.9, 2.9):
                if abs(x+u) > HALF-.5:
                    continue
                for v in (-1.9, 1.9):
                    tube(WHITE, (x, y, g+4.1), (x+u, y+v, under(x+u)-.05), .23, .15)


def booth(x, y, g):
    base.box('7d8488', x, y, 1.42, 2.7, g+.22, g+1.12)
    base.box('c98d3a', x, y, 1.45, 2.73, g+.78, g+.9)
    glass.box('5f7f8d', x, y, 1.36, 2.6, g+1.12, g+2.2)
    lamps.box('f0e2bd', x, y, 1.3, 2.5, g+2.2, g+2.42)
    base.box('dfe2e1', x, y, 1.8, 3.2, g+2.42, g+2.62)
    for s in (1, -1):
        for v in (-1.32, 1.32):
            base.box(DARK, x+s*.68, y+v, .07, .07, g+1.12, g+2.42)


def islands():
    for k, x in enumerate(ISLANDS):
        g = ground(x)
        w = .85
        # Rounded concrete island with a striped nose towards the traffic.
        plan = [(x-w, -15.5), (x-w*.6, -16.8), (x, -17.2), (x+w*.6, -16.8), (x+w, -15.5),
                (x+w, 15.5), (x+w*.6, 16.8), (x, 17.2), (x-w*.6, 16.8), (x-w, 15.5)]
        solid(base, 'a9aaa5', plan, g-2.4, g+.24)
        for s in (1, -1):
            for i in range(3):
                base.box('d2a63a' if i % 2 == 0 else '33383b', x, s*(15.4-.7*i), 1.3, .7, g+.2, g+1.0)
            base.box('5e666b', x, s*12.2, .24, .24, g+.24, g+2.9)
            base.box('dfe2e1', x, s*12.2, .5, .36, g+2.5, g+3.0)
            # Barrier arm, raised, and its cabinet.
            base.box('c98d3a', x+.45, s*9.3, .36, .42, g+.24, g+1.25)
            for i in range(3):
                base.box('d9d9d4' if i % 2 else 'b5483c', x+.45, s*9.05, .09, .07, g+1.2+i, g+2.2+i)
        if x in PIERS:
            booth(x, 0, g)
        else:
            booth(x, (-1.7, 1.7)[k % 2], g)
            base.box('6f787d', x, (2.2, -2.2)[k % 2], .7, .8, g+.24, g+1.9)


def signs():
    """Lane panels on both edges: green arrow, red cross or blue pass panel."""
    stops = [-77.3, -70, -64.2, -56, -48.5, -40.6, -32.6, -25.2, -10.8, -3.5, 4.7, 10.4, 16.1, 21.8, 30.2, 37.5, 45.7, 51.4, 57.1, 62.8, 68.5, 74.2, 81]
    wide = {-56, -48.5, -32.6, -25.2, -10.8, -3.5, 30.2, 37.5}
    for i, x in enumerate(stops):
        for s in (1, -1):
            y, z = s*(depth(x)-.5), under(x)
            lo = z-1.75
            for u in (-1, 1):
                roof.box(STEEL, x+u, y, .08, .08, z-.45, z)
            roof.box(DARK, x, y, 3.0, .22, lo, z-.4)
            f = y+s*.12
            open_lane = x in wide or (i+(s > 0)) % 5
            c = '3565a0' if x in wide else '2f6f52'
            roof.box(c, x-.5, f, 1.8, .03, lo+.1, z-.5)
            lamps.box('dfe8ee', x-.5, f+s*.01, 1.35, .04, lo+.25, lo+.42)
            lamps.box('dfe8ee', x-.5, f+s*.01, 1.0, .04, lo+.6, lo+.95)
            g = '6fd6a0' if open_lane else 'e0564a'
            m = x+.95
            if open_lane:
                lamps.box(g, m, f+s*.01, .13, .04, lo+.55, lo+1.15)
                q = [(m-.3, f+s*.03, lo+.6), (m+.3, f+s*.03, lo+.6), (m, f+s*.03, lo+.2)]
                lamps.face(g, q if s > 0 else q[::-1])
            else:
                for e in (1, -1):
                    q = [(m-.33*e, lo+.25), (m-.2*e, lo+.18), (m+.33*e, lo+1.08), (m+.2*e, lo+1.15)]
                    q = [(a, f+s*.03, b) for a, b in q]
                    lamps.face(g, q if (e > 0) == (s < 0) else q[::-1])


def name_sign():
    """The place name in plain strokes on a frame above both edges."""
    strokes = [((.0, 0, 1.15), (.9, 1.35, 2.75), .3), ((1.8, 0, 1.15), (.9, 1.35, 2.75), .3), ((1.45, 0, 1.75), (2.35, 0, 1.75), .3),
               ((2.4, 0, .1), (2.4, 0, 2.8), .32), ((3.9, 0, 1.25), (6.6, 0, 1.25), .28), ((5.25, 0, .85), (5.25, 0, 1.25), .28),
               ((4.3, 0, .72), (6.2, 0, .72), .2), ((6.1, 0, .4), (6.1, 0, .72), .2), ((4.4, 0, .4), (6.2, 0, .4), .2),
               ((4.4, 0, .1), (4.4, 0, .4), .2), ((4.3, 0, .08), (6.3, 0, .08), .2)]
    k = 1.25
    for s in (1, -1):
        y, z = s*5.3, under(0)+1.95
        def put(u, v):
            return (s*-1*(u-3.35)*k, z+.45+v*k)
        for a, _, w in [(q[0], q[1], q[2]) for q in strokes]:
            b = _
            (x0, z0), (x1, z1) = put(a[0], a[2]), put(b[0], b[2])
            dx, dz = x1-x0, z1-z0
            d = (dx*dx+dz*dz)**.5
            ux, uz, nx, nz = dx/d*w*k*.5, dz/d*w*k*.5, -dz/d*w*k*.5, dx/d*w*k*.5
            q = [(x0-ux+nx, z0-uz+nz), (x1+ux+nx, z1+uz+nz), (x1+ux-nx, z1+uz-nz), (x0-ux-nx, z0-uz-nz)]
            for off, mat, c in ((.12, lamps, '2f62a8'), (-.12, roof, '56636b')):
                P = [(p, y+s*off, r) for p, r in q]
                mat.face(c, P if (s > 0) == (off > 0) else P[::-1])
            for i in range(4):
                (p, r), (t, u) = q[i-1], q[i]
                Q = [(p, y+.12, r), (t, y+.12, u), (t, y-.12, u), (p, y-.12, r)]
                roof.face('c4cacc', Q[::-1])
        n = 16
        cx, cz = put(5.25, 2.2)
        for i in range(n):
            t = [2*pi*(i+e)/n for e in (0, 1)]
            Q = [(cx+r*cos(a), y+s*.12, cz+r*.78*sin(a)) for r, a in ((.9, t[0]), (.9, t[1]), (.52, t[1]), (.52, t[0]))]
            lamps.face('2f62a8', Q[::-1] if s > 0 else Q)
            roof.face('56636b', [(a, b-s*.24, c) for a, b, c in (Q if s > 0 else Q[::-1])])
        for x in (-4, -1.4, 1.4, 4):
            roof.box(STEEL, x, y-s*.2, .12, .12, under(x)+.9, z+4.0)
        for h in (.5, 2.2, 3.8):
            roof.box(STEEL, 0, y-s*.2, 9.2, .1, z+h, z+h+.1)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    roof = Finish('White canopy metal', .5, .12)
    base = glass = Finish('Islands and booths', .7, .05)
    lamps = Finish('Lane sign and canopy glow', .4, 0, (.75, .7, .58))
    canopy()
    piers()
    islands()
    signs()
    name_sign()
    for m in (roof, base, lamps):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
