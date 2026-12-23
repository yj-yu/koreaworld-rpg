"""Seoul toll plaza on the Gyeongbu Expressway, Gungnae-dong.

Metres, +X east across the lanes, traffic along Y. The flat canopy, 169 m by
18.5 m, follows the map outline. Its white rim, brown edge strips, roof frames,
the tall sign wall on the middle and the frames over the fast lanes were read off
a satellite picture. Booth islands stand only between the mapped roadways, so
every mapped lane passes under the canopy. Clearance, wall height, columns, booth
layout and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/toll-seoul-gungnae.glb'
HALF, DEEP, WHITE, STEEL, DARK = 84.4, 9.25, 'dfe2e1', 'aab2b6', '3c464d'
UNDER, DECK, RIM = 8.8, 10.5, 11.4
WALL, WALL_TOP = (-31, 30, -3.6, -1.2), 18.6
ISLANDS = [-82.6, -72.7, -67, -61.3, -43.2, -38, -18.1, 1.9, 7.6, 13.3, 19, 24.6, 42.9, 48.6, 54.3, 60, 65.7, 71.4, 77]
PIERS = [-82.6, -67, -38, -18.1, 1.9, 24.6, 42.9, 60, 77]
# Fast lanes under light frames: west and east post line, then the frame places.
FAST = [(-38, -18.1, (17, 25, 32.5, 41)), (-18.1, 1.9, (-12.6, -20, -28))]
# Ground heights: rows from y -40 every 15 m, columns from x -90 every 15 m.
GROUND = [[-1.3, -1.4, -.6, .4, 1.5, 2.4, 2.6, 1.9, 1.8, 1.8, 2.4, 2.5, 2.5],
          [.1, -.5, -.4, .3, .6, 1.4, 1.6, 1.4, .8, .7, 1.5, 2.3, 2.5],
          [1.3, .5, .2, -.3, -.3, .4, .6, 1.2, .6, .5, 1.3, 2.2, 3],
          [2.3, 1.3, .5, -.4, -.6, -.4, -.3, .3, .4, .4, .6, 1.4, 2.4],
          [3.1, 2.1, .5, -1.1, -1.3, -1.3, -1.4, -1.2, -1.2, -1.1, -.5, .5, 1.5],
          [2.5, 1.7, .4, -1.2, -1.5, -1.6, -2.1, -2.3, -2.3, -2.2, -1.4, -.4, .6],
          [1.6, 1.4, .6, .1, -.6, -.8, -1.5, -1.7, -1.7, -1.6, -.8, .1, 1.1]]
rng = Random(1987)


def ground(x, y=0):
    u, v = min(max((x+90)/15, 0), 11.999), min(max((y+40)/15, 0), 5.999)
    i, j = int(u), int(v)
    u, v = u-i, v-j
    a, b = (GROUND[k][i]*(1-u)+GROUND[k][i+1]*u for k in (j, j+1))
    return a*(1-v)+b*v


def reach(x):
    """South and north end of an island. Each side is longer where the cars arrive."""
    return (-13, 38) if x < -18.5 else (-29, 38) if x < 0 else (-28, 26)


def canopy():
    n = 34
    w = 2*HALF/n
    for i in range(n):
        x = -HALF+w*(i+.5)
        # Lighter worn deck between two dark brown strips.
        for y0, y1, z, c in ((-DEEP+.4, -5.2, DECK+.35, '4a423d'), (-5.2, 4.7, DECK, '6f665b'), (4.7, DEEP-.4, DECK+.35, '463b38')):
            k = 1+rng.uniform(-.1, .1)
            c = bytes(round(v*k) for v in bytes.fromhex(c)).hex()
            roof.face(c, [(x-w/2, y0, z), (x+w/2, y0, z), (x+w/2, y1, z), (x-w/2, y1, z)])
        # White soffit with ribs and lamp strips.
        roof.face('c3c9ca', [(x-w/2, DEEP, UNDER), (x+w/2, DEEP, UNDER), (x+w/2, -DEEP, UNDER), (x-w/2, -DEEP, UNDER)])
        roof.box('808a8f', x-w/2, 0, .16, 2*DEEP-1, UNDER-.22, UNDER)
        for y in (-5.2, 0, 5.2):
            lamps.face('f2ecd8', [(x-.75, y+.18, UNDER-.06), (x+.75, y+.18, UNDER-.06), (x+.75, y-.18, UNDER-.06), (x-.75, y-.18, UNDER-.06)])
        for s in (-1, 1):
            # Metal fascia panels.
            y = s*DEEP
            c = ['d6dadb', 'cdd2d4', 'd2d6d7'][i % 3]
            q = [(x-w/2, y, UNDER), (x+w/2-.05, y, UNDER), (x+w/2-.05, y, RIM-.35), (x-w/2, y, RIM-.35)]
            roof.face(c, q if s < 0 else q[::-1])
    for y in (-5.2, 4.7):
        roof.box('99938a', 0, y, 2*HALF-1, .25, DECK, DECK+.5)
    for s in (-1, 1):
        roof.box('eceeed', 0, s*(DEEP-.15), 2*HALF+.3, .5, RIM-.35, RIM)
        roof.box('eceeed', s*(HALF-.1), 0, .5, 2*DEEP, UNDER, RIM)
        roof.box('7a868c', 0, s*DEEP, 2*HALF, .06, UNDER+.75, UNDER+.85)
        lamps.box('cfe0ea', 0, s*DEEP, 2*HALF, .08, UNDER+.14, UNDER+.24)
    # White pipe frames across the deck and two stayed masts.
    for x in (-47, 35.5, 57, 79):
        roof.box('e3e5e3', x, -.4, .3, 9, DECK, DECK+.8)
    roof.box('e3e5e3', 73.4, 4.1, 11.4, .3, DECK, DECK+.8)
    for x in (-70, 68):
        tube(WHITE, (x, -2.6, DECK), (x, -2.6, DECK+4.6), .2, .12, 6)
        for u, v in ((-3.8, -2.2), (3.8, -2.2), (0, 6.6)):
            tube('c9cdcc', (x+u, -2.6+v, DECK), (x, -2.6, DECK+4.3), .07, .06, 4)


def tube(c, a, b, r0, r1, n=8):
    """Strut between two points. It leans mostly upward."""
    P = [[(p[0]+r*cos(2*pi*i/n), p[1]+r*sin(2*pi*i/n), p[2]) for i in range(n)] for p, r in ((a, r0), (b, r1))]
    for i in range(n):
        roof.face(c, [P[0][i-1], P[0][i], P[1][i], P[1][i-1]])


def sign_wall():
    """Long white sign wall standing on the canopy, with the plain place name on both faces."""
    x0, x1, y0, y1 = WALL
    cx, cy, w, d = (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0
    n = 20
    for i in range(n):
        x = x0+w*(i+.5)/n
        for s, y in ((-1, y0), (1, y1)):
            for z0, z1 in ((DECK+.9, 14.8), (14.8, WALL_TOP-.3)):
                q = [(x-w/n/2+.03, y, z0+.03), (x+w/n/2-.03, y, z0+.03), (x+w/n/2-.03, y, z1-.03), (x-w/n/2+.03, y, z1-.03)]
                roof.face('e6e8e6' if i % 2 else 'dfe2e1', q if s < 0 else q[::-1])
    roof.box('b9bfc0', cx, cy, w, d-.06, DECK, WALL_TOP-.3)
    roof.box('f0f1ef', cx, cy, w+.3, d+.3, WALL_TOP-.3, WALL_TOP)
    # Service walk along the south foot.
    roof.box('a9adab', cx, y0-.7, w, 1.4, DECK, DECK+.9)
    k = 1.95
    strokes = [((.0, 0, 1.15), (.9, 1.35, 2.75), .3), ((1.8, 0, 1.15), (.9, 1.35, 2.75), .3), ((1.45, 0, 1.75), (2.35, 0, 1.75), .3),
               ((2.4, 0, .1), (2.4, 0, 2.8), .32), ((3.9, 0, 1.25), (6.6, 0, 1.25), .28), ((5.25, 0, .85), (5.25, 0, 1.25), .28),
               ((4.3, 0, .72), (6.2, 0, .72), .2), ((6.1, 0, .4), (6.1, 0, .72), .2), ((4.4, 0, .4), (6.2, 0, .4), .2),
               ((4.4, 0, .1), (4.4, 0, .4), .2), ((4.3, 0, .08), (6.3, 0, .08), .2)]
    for s in (1, -1):
        y, z = (y1 if s > 0 else y0), DECK+1.35
        def put(u, v):
            return (cx-s*(u-3.35)*k, z+v*k)
        def fill(q):
            P = [(p, y+s*.06, r) for p, r in q]
            a = sum(p[0]*r[2]-r[0]*p[2] for p, r in zip(P, P[1:]+P[:1]))
            lamps.face('2f62a8', P if (a > 0) == (s < 0) else P[::-1])
        for a, b, w in strokes:
            (p0, z0), (p1, z1) = put(a[0], a[2]), put(b[0], b[2])
            dx, dz = p1-p0, z1-z0
            m = w*k*.5/(dx*dx+dz*dz)**.5
            ux, uz = dx*m, dz*m
            fill([(p0-ux-uz, z0-uz+ux), (p1+ux-uz, z1+uz+ux), (p1+ux+uz, z1+uz-ux), (p0-ux+uz, z0-uz-ux)])
        ox, oz = put(5.25, 2.2)
        for i in range(16):
            t = [2*pi*(i+e)/16 for e in (0, 1)]
            fill([(ox+r*k*cos(a), oz+r*k*.78*sin(a)) for r, a in ((.72, t[0]), (.72, t[1]), (.42, t[1]), (.42, t[0]))])


def piers():
    for x in PIERS:
        for y in (-4.6, 4.6):
            g = ground(x, y)
            roof.box('8f969a', x, y, 1.2, 1.2, g-.4, g+1.25)
            tube(WHITE, (x, y, g+1.2), (x, y, UNDER), .42, .42, 12)
        roof.box('aeb5b7', x, 0, .7, 2*DEEP-2.4, UNDER-.75, UNDER)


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
    w = .85
    for k, x in enumerate(ISLANDS):
        south, north = reach(x)
        n = round((north-south)/9)
        cut = [south+(north-south)*i/n for i in range(n+1)]
        # Concrete kerb that follows the ground, with tapered ends.
        for i in range(n):
            a, b = cut[i], cut[i+1]
            if i == 0:
                spans = [(a, a+2.2, .3, w), (a+2.2, b, w, w)]
            elif i == n-1:
                spans = [(a, b-2.2, w, w), (b-2.2, b, w, .3)]
            else:
                spans = [(a, b, w, w)]
            for a, b, p, q in spans:
                za, zb = ground(x, a)+.26, ground(x, b)+.26
                base.face('a9aaa5', [(x-p, a, za), (x+p, a, za), (x+q, b, zb), (x-q, b, zb)])
                base.face('8f908b', [(x+p, a, za-1.4), (x+q, b, zb-1.4), (x+q, b, zb), (x+p, a, za)])
                base.face('8f908b', [(x-q, b, zb-1.4), (x-p, a, za-1.4), (x-p, a, za), (x-q, b, zb)])
        for y, s in ((south, -1), (north, 1)):
            z = ground(x, y-s*.4)
            base.box('8f908b', x, y-s*.1, .6, .2, z-1.2, z+.26)
            for i in range(3):
                v = y-s*(2.4+.7*i)
                base.box('d2a63a' if i % 2 == 0 else '33383b', x, v, 1.3, .7, ground(x, v)+.1, ground(x, v)+1.0)
            v = s*11.4
            g = ground(x, v)
            base.box('5e666b', x, v, .24, .24, g+.2, g+2.9)
            base.box('dfe2e1', x, v, .5, .36, g+2.5, g+3.0)
            # Barrier arm, raised, and its cabinet.
            v = s*8.6
            g = ground(x, v)
            base.box('c98d3a', x+.45, v, .36, .42, g+.2, g+1.25)
            for i in range(3):
                base.box('d9d9d4' if i % 2 else 'b5483c', x+.45, v, .09, .07, g+1.2+i, g+2.2+i)
        v = 0 if x in PIERS else (-1.7, 1.7)[k % 2]
        booth(x, v, ground(x, v))
        if x not in PIERS:
            v = (2.6, -2.6)[k % 2]
            base.box('6f787d', x, v, .7, .8, ground(x, v)+.2, ground(x, v)+1.9)


def frames():
    """Open steel frames with readers over the fast lanes, and thin ones over the booth lanes."""
    for x0, x1, places in FAST:
        top = max(ground(x, y) for x in (x0, x1) for y in places)+6.4
        for y in places:
            for x in (x0, x1):
                base.box('b9c0c2', x, y, .34, .34, ground(x, y)+.2, top)
            base.box('c4cacb', (x0+x1)/2, y, x1-x0+.5, .4, top-.4, top)
            base.box('9aa2a5', (x0+x1)/2, y+.9, x1-x0+.5, .16, top-.2, top-.04)
            for i in range(5):
                x = x0+(x1-x0)*(i+.5)/5
                base.box('b9c0c2', x, y+.45, .14, .9, top-.18, top-.04)
                base.box('59636a', x, y, .5, .3, top-.95, top-.4)
    for xs, y in (((1.9, 24.6), -20.5), ((42.9, 77), -20.5), ((-82.6, -61.3), 24.5), ((-82.6, -61.3), 34.5)):
        top = max(ground(x, y) for x in xs)+5.6
        base.box('8b9396', sum(xs)/2, y, xs[1]-xs[0]+.3, .22, top-.25, top)
        for x in ISLANDS:
            if xs[0] <= x <= xs[1]:
                base.box('8b9396', x, y, .2, .2, ground(x, y)+.2, top-.2)


def signs():
    """Lane panels on both edges: green arrow, red cross or blue pass panel."""
    stops = [-77.3, -70, -64.2, -56, -48.5, -40.6, -32.6, -25.2, -10.8, -3.5, 4.7, 10.4, 16.1, 21.8, 30.2, 37.5, 45.7, 51.4, 57.1, 62.8, 68.5, 74.2, 81]
    wide = {-32.6, -25.2, -10.8, -3.5}
    for i, x in enumerate(stops):
        for s in (1, -1):
            y, z = s*(DEEP+.2), UNDER+.9
            lo = z-1.75
            roof.box(DARK, x, y, 3.0, .22, lo, z-.4)
            f = y+s*.12
            open_lane = x in wide or (i+(s > 0)) % 5
            roof.box('3565a0' if x in wide else '2f6f52', x-.5, f, 1.8, .03, lo+.1, z-.5)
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


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    roof = Finish('Canopy', .5, .12)
    base = glass = Finish('Islands and booths', .7, .05)
    lamps = Finish('Lane sign and canopy glow', .4, 0, (.75, .7, .58))
    canopy()
    piers()
    sign_wall()
    islands()
    frames()
    signs()
    for m in (roof, base, lamps):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
