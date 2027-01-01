"""Jeongseojin, west end of the Ara Waterway and of the cross-country cycle route.

Run node scripts/regional-landmarks/build-bespoke.mjs bike-incheon-jeongseojin.
Metres in true orientation, +X east, +Y north, the tidal flat to the west.
A white bell stone stands on a round terrace of ringed paving with curved
planters north and south. Plan, terrace and shadow follow a satellite view.
The stone is a plain abstract mass, not a copy of the sculpture. Its height,
opening, the stamp booth, seats and lamps are estimates.
"""
from math import cos, pi, sin
from random import Random

import bpy

from incheon_coast_kit import Bay, Finish, beam, export, lamp, rect, shade, sign, solid, start, turned

BASE, TOP = -4, .12
CX, CY = -2.5, 1
WHITE, STONE, RED = 'e9e7e0', 'aba598', 'b23a30'


def ring(r0, r1, z, color, a0=0, a1=2*pi, n=48, mat=None):
    """Flat ring sector around the middle of the terrace."""
    at = lambda r, t: (CX+r*cos(t), CY+r*sin(t), z)
    for i in range(n):
        p, q = a0+(a1-a0)*i/n, a0+(a1-a0)*(i+1)/n
        (mat or stone).face(shade(color, rng.uniform(.95, 1.04)), [at(r0, p), at(r1, p), at(r1, q), at(r0, q)] if r0 else [at(0, 0), at(r1, p), at(r1, q)])


class Ground:
    """Lets figures lie on the paving, read from the west."""
    def __init__(self, x, y):
        self.x, self.y = x, y

    def at(self, u, h, depth=0):
        return (self.x+h, self.y-u, TOP+depth)


def paving():
    edge = [(CX+25.5*cos(2*pi*i/48), CY+25.5*sin(2*pi*i/48)) for i in range(48)]
    for a, b in zip(edge, edge[1:]+edge[:1]):
        Bay(a, b).panel(stone, '8b887f', 0, Bay(a, b).width, BASE, TOP)
    # Broad paving rings with pale courses between them.
    r = 0
    for k, w in enumerate((10.6, .7, 3.1, .7, 3.2, .7, 3.2, .6, 2.7)):
        pale = k % 2
        ring(r, r+w, TOP, 'd3cec2' if pale else ('b3ab9b', 'aaa598', 'b0a999', 'a5a197', 'aca698')[k//2])
        r += w
    # Radial joints.
    for i in range(24):
        t = 2*pi*i/24
        c, s = cos(t), sin(t)
        q = [(11.4, -.05), (24.6, -.05), (24.6, .05), (11.4, .05)]
        stone.face('8d897f', [(CX+u*c-v*s, CY+u*s+v*c, TOP+.012) for u, v in q])
    # Route length in kilometres set in the paving of the cycle route start.
    digits = {'6': [(1, 1.6, 0, 1.6), (0, 1.6, 0, 0), (0, 0, 1, 0), (1, 0, 1, .8), (1, .8, 0, .8)],
              '3': [(0, 1.6, 1, 1.6), (1, 1.6, 1, 0), (1, 0, 0, 0), (1, .8, .2, .8)]}
    g = Ground(-24, 4)
    for k, d in enumerate('633'):
        for x0, y0, x1, y1 in digits[d]:
            x0, x1, y0, y1, w, o = x0*1.5, x1*1.5, y0*1.5, y1*1.5, .15, k*2.4
            a, b, c, e = min(x0, x1)-w, max(x0, x1)+w, min(y0, y1)-w, max(y0, y1)+w
            stone.face('33566f', [g.at(o+u, h, .02) for u, h in ((a, c), (b, c), (b, e), (a, e))])


def planter(r0, r1, a0, a1, n):
    """Curved bed between two white walls with a seat along the inner side."""
    at = lambda r, t: (CX+r*cos(t), CY+r*sin(t))
    for i in range(n):
        p, q = a0+(a1-a0)*i/n, a0+(a1-a0)*(i+1)/n
        for u, v, h, c in ((r0, r0+.35, .55, WHITE), (r1-.35, r1, .8, WHITE), (r0+.35, r1-.35, .45, '6f6a50')):
            f = [at(u, p), at(v, p), at(v, q), at(u, q)]
            solid(stone, c, f, TOP, h)
        t = (p+q)/2
        x, y = at((r0+r1)/2, t)
        turned(stone, rng.choice(['6d7d4c', '7b8a55', '62734a', '8a8058']), x, y, [(.5, .45), (.75, .75), (.45, 1.1), (0, 1.25)], 7, i)
        x, y = at(r0-.12, t)
        glow.box('ffe6b8', x, y, .25, .25, TOP, .2)
    for t in (a0, a1):
        (x0, y0), (x1, y1) = at(r0, t), at(r1, t)
        beam(stone, WHITE, (x0, y0, .45), (x1, y1, .45), .3, .7)


def pebble():
    """Smooth ring between the arched opening and the outline of the stone."""
    n, m = 40, 9
    verts, faces, colors = [], [], []
    cx, cy = 0, 0

    def outer(t):
        c, s = cos(t), sin(t)
        r = 1+.05*cos(2*t+.6)+.03*sin(3*t)
        return 7.9*c*r, max(-4.05, 8.0*s*r+.5*c)

    def inner(t):
        c, s = cos(t), sin(t)
        return 2.5*c*(1 if s > 0 else 1+.3*s*s), 4.4*s-.4 if s > 0 else 3.1*max(-1, s*1.35)-.4

    for side in (1, -1):
        for j in range(m+1):
            q = j/m
            for i in range(n):
                t = 2*pi*i/n
                (a, b), (c, d) = inner(t), outer(t)
                k = q**.85
                y, z = a+(c-a)*k, b+(d-b)*k
                depth = 5.2*(1-abs(2*q-.72)**2.6/2.2)*(1 if q < .36 else (max(0, 1-((q-.36)/.64)**2.4))**.5)
                depth *= .62+.38*max(0, min(1, (10.5-z)/10.5))
                verts.append((cx+side*max(depth, 0), cy+y, 4.5+z))
                colors.append(shade(WHITE, .86+.16*max(0, min(1, (z+4)/9))))
    row = lambda s, j, i: s*(m+1)*n+j*n+i % n
    for s in (0, 1):
        for j in range(m):
            for i in range(n):
                q = [row(s, j, i), row(s, j+1, i), row(s, j+1, i+1), row(s, j, i+1)]
                faces.append(q if s == 0 else q[::-1])
    for i in range(n):
        faces.append([row(0, 0, i), row(0, 0, i+1), row(1, 0, i+1), row(1, 0, i)])
    mesh = bpy.data.meshes.new('Sunset stone')
    mesh.from_pydata(verts, [], faces)
    mesh.shade_smooth()
    layer = mesh.color_attributes.new(name='Finish', type='BYTE_COLOR', domain='POINT')
    for v, c in zip(layer.data, colors):
        v.color_srgb = (*[k/255 for k in bytes.fromhex(c)], 1)
    mesh.materials.append(stone.mat)
    bpy.context.collection.objects.link(bpy.data.objects.new('Sunset stone', mesh))
    disc = lambda r: [(cx+r*.72*cos(2*pi*i/32), cy+r*sin(2*pi*i/32)) for i in range(32)]
    solid(stone, 'c9c6bc', disc(8.6), TOP, .3)
    solid(stone, 'dedbd2', disc(7.7), .3, .52)
    for i in range(12):
        t = 2*pi*i/12+.2
        glow.box('ffe6b8', cx+6.6*cos(t), cy+8.9*sin(t), .24, .24, TOP, .22)


def booth(x, y):
    """Red stamp booth, the size of a telephone box, open door to the lane."""
    r = .62
    metal.box('8b2b24', x, y, 1.4, 1.4, TOP, .28)
    for sx in (-1, 1):
        for sy in (-1, 1):
            metal.box(RED, x+sx*r, y+sy*r, .12, .12, .28, 2.55)
    metal.box(RED, x, y, 1.5, 1.5, 2.5, 2.78)
    turned(metal, RED, x, y, [(1.0, 2.78), (.7, 2.98), (0, 3.08)], 4, pi/4)
    for bay in (Bay((x+r, y-r), (x+r, y+r)), Bay((x+r, y+r), (x-r, y+r)), Bay((x-r, y+r), (x-r, y-r))):
        bay.panel(metal, '7d9aa6', 0, 2*r, .28, 2.5)
        Bay(bay.at(2*r, 0)[:2], bay.at(0, 0)[:2]).panel(metal, '8fa9b3', 0, 2*r, .28, 2.5)
        for z in (.28, 1.0, 1.75, 2.42):
            bay.ledge(metal, RED, 0, 2*r, z, z+.08, .03)
        bay.ledge(metal, RED, r-.03, .06, .28, 2.5, .03)
    for z in (.95, 2.2):
        metal.box('d8d2c4', x, y+.3, 1.0, .5, z, z+.05)
    metal.box('4c4f50', x+.1, y+.3, .16, .16, 1, 1.14)
    glow.box('fff0cc', x, y, .9, .9, 2.44, 2.5)
    front = Bay((x-r-.13, y-r-.13), (x+r+.13, y-r-.13))
    front.panel(glow, 'f5efe0', .12, 1.26, 2.55, 2.74, .01)


def cycle_stand():
    # Two map boards and steel hoops for cycles beside the booth.
    for k in range(2):
        x, y = -13+1.9*k, 10.6
        metal.box('4b5357', x, y, 1.5, .1, TOP, 2.1)
        bay = Bay((x-.68, y-.06), (x+.68, y-.06))
        bay.panel(stone, 'dfe4e2', 0, 1.36, .8, 2, .01)
        bay.panel(stone, '86aebf', .1, .75, 1.0, 1.8, .02)
        bay.panel(stone, 'a7b58a', .5, .5, 1.1, 1.5, .03)
    for i in range(6):
        x = -20.5+i*.95
        for y in (9.4, 10.3):
            metal.box('aeb4b5', x, y, .06, .06, TOP, .92)
        metal.box('aeb4b5', x, 9.85, .06, .96, .88, .94)


def marker():
    # Boundary stone with the place name, facing arrivals from the east.
    x, y = 13.5, 11.5
    p = [(x-.7, y-2.6), (x+.7, y-2.7), (x+.75, y+2.4), (x-.6, y+2.6)]
    solid(stone, '77756f', rect(x, y, 2.6, 6.4, .5), TOP, .4)
    solid(stone, 'b5b1a6', p, .4, 1.9)
    q = [(a*.86+x*.14, b*.94+y*.06) for a, b in p]
    for i in range(4):
        j = (i+1) % 4
        stone.face('c0bcb1', [(*p[i], 1.9), (*p[j], 1.9), (*q[j], 2.5), (*q[i], 2.5)])
    stone.face('c9c5ba', [(*v, 2.5) for v in q])
    face = Bay((x+.7, y-2.7), (x+.75, y+2.4))
    sign(stone, '2f3a40', face, .62, .72, 1.05, '정서진', .03, 1.32, .14)


def edges():
    for d in (20, 75, 150, 205, 262, 325):
        t = d*pi/180
        lamp(metal, glow, CX+24.3*cos(t), CY+24.3*sin(t), 5, turn=t+pi)
    for d in (165, 180, 195):
        t = d*pi/180
        x, y = CX+13.2*cos(t), CY+13.2*sin(t)
        c, s = cos(t), sin(t)
        solid(stone, '8a6b4c', [(x+u*c-v*s, y+u*s+v*c) for u, v in ((-.3, -1.3), (.3, -1.3), (.3, 1.3), (-.3, 1.3))], TOP, .56)


if __name__ == '__main__':
    start()
    rng = Random(633)
    stone = Finish('Pale stone and paving', .78, 0)
    metal = Finish('Painted steel', .45, .2)
    glow = Finish('Lamp glow', .4, .05, (.8, .6, .35))
    paving()
    pebble()
    # Beds seen in the satellite view, both walls painted white.
    planter(16.4, 19.2, 1.98, 2.48, 5)
    planter(16.4, 19.2, 1.2, 1.5, 3)
    planter(13.4, 15.6, 4.32, 4.92, 6)
    planter(17.6, 20.2, 4.48, 4.9, 5)
    booth(-19, 12.6)
    cycle_stand()
    marker()
    edges()
    for m in (stone, metal, glow):
        m.build()
    export('bike-incheon-jeongseojin.glb')
