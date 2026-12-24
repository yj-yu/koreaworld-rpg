"""Suwon Convention Center, Gwanggyo. Metres. meta.ry -0.770 turns it.

Local +X runs southeast to the lake, Blender +Y faces the northeast street.
A flat box of 139 by 100 m carries a roof park around the raised hall roof.
In the northwest a low curved roof sweeps out into two grass ramps, in the
east a timber terrace ends in a point. The plan and the roof follow a satellite
picture. Heights, storeys, facades and doors are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-suwon-convention.glb'
BASE, ROOF, LEDGE = -8.0, 26.0, 21.5
WHITE, LAWN, BED, DECK, PATH = 'eceeea', '7f8d5a', '6f6a48', '85604a', 'c9c5b8'
SILVER = ['c5c9c8', 'b9bebe', 'd0d3d0', 'aeb5b6', 'c0c1bb']
GLASS = ['5c7d8b', '6a8b97', '527280', '7a99a3', '496773']
# Outer edge of the low roof from the west tip to the north tip: x, y, height, ground.
SWEEP = [(-100.3, -65.5, 5.2, 3.4), (-95, -54, 7.6, 4), (-90, -43, 10, 4.6), (-86.5, -30, 12, 5.2), (-84.5, -15, 13.4, 6),
         (-83.8, 0, 14.4, 6.8), (-83.6, 14, 15, 7.6), (-84.3, 27, 15.4, 8.5), (-87.5, 38, 15.3, 9.2), (-92.5, 48, 14.6, 10),
         (-101.6, 61.2, 13.2, 11)]


def upper(bay, mat, color, x, w, lo, drop, depth=0, dark=None):
    """Panel that ends drop metres below the roof edge."""
    a, b = bay.at(x, 0, depth), bay.at(x+w, 0, depth)
    pts = [(*a[:2], lo), (*b[:2], lo), (*b[:2], ROOF-drop), (*a[:2], ROOF-drop)]
    mat.face([dark or color]*2+[color]*2, pts)


def curtain(bay, lo, drop, rng, lit, m=2.4, depth=0):
    """Full height glazing with floor edges, mullions and lit rooms."""
    n = max(1, round(bay.width/m))
    m = bay.width/n
    for k in range(n):
        z, cap = lo, ROOF-drop
        while cap-z > 5.8:
            on = rng.random() < lit
            bay.panel(glow if on else glass, rng.choice(['b0a68d', 'a3a28f']) if on else rng.choice(GLASS), k*m, m, z, z+4.2, depth)
            bay.panel(metal, '4c5a60', k*m, m, z+4.2, z+4.8, depth)
            z += 4.8
        upper(bay, glass, rng.choice(GLASS), k*m, m, z, drop, depth, '46616d')
        x = k*m
        for a, b, c in ((x, x, 'a7aeae'), (x, x+.1, 'dfe2df'), (x+.1, x+.1, 'a7aeae')):
            p, q = (0, .35) if a == x and b == x else (.35, .35) if a != b else (.35, 0)
            u, v = bay.at(a, 0, depth+p), bay.at(b, 0, depth+q)
            metal.face(c, [(*u[:2], lo), (*v[:2], lo), (*v[:2], ROOF-drop), (*u[:2], ROOF-drop)])


def cladding(bay, rng, dock=False):
    """Ribbed service wall. The side to the shops has louvres and shutters."""
    top = ROOF-LEDGE if dock else 1
    n = max(1, round(bay.width/4))
    m = bay.width/n
    for k in range(n):
        c = rng.choice(SILVER)
        bay.panel(metal, ['8b918f']*2+[c]*2, k*m, m, 0, 5.2)
        upper(bay, metal, c, k*m, m, 5.2, top, 0, 'a9afaf')
        upper(bay, metal, '7f8788', k*m, .14, 5.2, top, .05)
        if dock and k % 4 == 1:
            bay.panel(metal, '596266', k*m+.3, m-.6, .1, 4.3, .06)
            bay.panel(glow, 'd9d2bb', k*m+.8, m-1.6, 4.5, 4.75, .06)
        elif dock and k % 4 in (2, 3):
            for z in range(9):
                bay.panel(metal, '596367', k*m+.35, m-.7, 9+z*.8, 9.45+z*.8, .05)
    for z in (5.2, 14.5):
        bay.ledge(metal, 'd3d6d3', 0, bay.width, z, z+.3, .14)


def sweep(rng):
    """Low curved roof over the northwest doors with its white rim."""
    n = len(SWEEP)
    inner = [(-75.5, max(-54, min(53.5, y)), 18) for _, y, _, _ in SWEEP]
    for i in range(n-1):
        (x0, y0, h0, g0), (x1, y1, h1, g1) = SWEEP[i], SWEEP[i+1]
        color = LAWN if i < 3 or i > 7 else 'a9b0ad'
        metal.face([color]*4, [inner[i], inner[i+1], (x1, y1, h1), (x0, y0, h0)])
        d = hypot(x1-x0, y1-y0)
        u, v = (y1-y0)/d, -(x1-x0)/d              # points back into the building
        # White rim, its shaded underside and the soffit behind it.
        o0, o1 = (x0-.5*u, y0-.5*v), (x1-.5*u, y1-.5*v)
        metal.face(WHITE, [(*o1, h1-.75), (*o0, h0-.75), (*o0, h0+.25), (*o1, h1+.25)])
        metal.face('dfe1dc', [(*o0, h0+.25), (x0+.7*u, y0+.7*v, h0+.3), (x1+.7*u, y1+.7*v, h1+.3), (*o1, h1+.25)][::-1])
        metal.face('b9ae97', [(*o0, h0-.75), (*o1, h1-.75), (x1+4*u, y1+4*v, h1-.75), (x0+4*u, y0+4*v, h0-.75)][::-1])
        if i < 1 or i > 8:
            metal.face('b9bab2', [(x1+.6*u, y1+.6*v, BASE), (x0+.6*u, y0+.6*v, BASE), (x0+.6*u, y0+.6*v, h0-.7), (x1+.6*u, y1+.6*v, h1-.7)])
            continue
        # Glazed hall set back below the rim.
        a, b = (x1+2.6*u, y1+2.6*v), (x0+2.6*u, y0+2.6*v)
        bay = Bay(a, b)
        m = max(3, round(bay.width/2.3))
        w = bay.width/m
        for k in range(m):
            t0, t1 = k/m, (k+1)/m
            top = [h1+(h0-h1)*t-.72 for t in (t0, t1)]
            low = g1+(g0-g1)*(t0+t1)/2-.3
            mid = low+3.5
            on = rng.random() < .55
            bay.panel(glow if on else glass, 'b8ab8e' if on else rng.choice(GLASS), k*w, w, low, mid)
            p, q = bay.at(k*w, 0), bay.at((k+1)*w, 0)
            glass.face(['46616d', '46616d', '6a8b97', '6a8b97'], [(*p[:2], mid), (*q[:2], mid), (*q[:2], max(mid, top[1])), (*p[:2], max(mid, top[0]))])
            bay.panel(metal, 'dfe2df', k*w, .12, low, max(mid, top[0]), .16)
            bay.panel(metal, '55636a', k*w, w, mid-.15, mid+.15, .06)
        bay.panel(metal, '8b8f8b', 0, bay.width, BASE, min(g0, g1)-.3, .02)
        if i in (3, 5, 7):
            c, g = bay.width/2, (g0+g1)/2-.3
            bay.ledge(metal, 'e4e6e2', c-5, 10, g+3.3, g+3.7, 3.2)
            bay.panel(glow, 'eadfc2', c-4.8, 9.6, g+3.4, g+3.6, 3.23)
            for k in range(5):
                bay.panel(metal, '4c5a60', c-4+2*k, .1, g, g+3, .2)
                bay.panel(metal, 'd6d9d6', c-3.7+2*k, .06, g+1, g+2, .24)
    # Sides of both tails up to the long walls, with grass on top.
    for outer, corner, foot in (((-91.7, -73, 5.2), (-75.5, -54, 18), (-50.5, -54, 13)),
                                ((-97, 65.8, 13.2), (-75.5, 53.5, 18), (-62, 53.5, 17))):
        tip = SWEEP[0][:3] if outer[1] < 0 else SWEEP[-1][:3]
        t = [corner, outer, foot] if outer[1] < 0 else [corner, foot, outer]
        metal.face(LAWN, t)
        t = [corner, tip, outer]
        metal.face(LAWN, t if outer[1] < 0 else t[::-1])
        for a, b in ((outer, foot), (tip, outer)):
            q = [(*a[:2], BASE), (*b[:2], BASE), b, a]
            metal.face('b9bab2', q if outer[1] < 0 else q[::-1])
            d = hypot(b[0]-a[0], b[1]-a[1])
            s = 1 if outer[1] < 0 else -1
            u, v = (b[1]-a[1])/d*s*.35, -(b[0]-a[0])/d*s*.35
            q = [(a[0]+u, a[1]+v, a[2]-.8), (b[0]+u, b[1]+v, b[2]-.8), (b[0]+u, b[1]+v, b[2]+.45), (a[0]+u, a[1]+v, a[2]+.45)]
            metal.face(WHITE, q if s > 0 else q[::-1])
            q = [q[3], q[2], (b[0]-u, b[1]-v, b[2]+.45), (a[0]-u, a[1]-v, a[2]+.45)]
            metal.face('dfe1dc', q if s > 0 else q[::-1])
    # Pale walk that climbs the west tail.
    a, b = (-96, -69.2, 5.35), (-77.5, -51.5, 17.1)
    for k in range(7):
        p, q = [[a[i]+(b[i]-a[i])*t for i in range(3)] for t in (k/7, (k+1)/7)]
        metal.face(PATH if k % 2 else 'bfbaac', [(p[0]+2, p[1]-2, p[2]+.25), (q[0]+2, q[1]-2, q[2]+.25), (q[0]-2, q[1]+2, q[2]+.25), (p[0]-2, p[1]+2, p[2]+.25)])


def terrace():
    """Timber terrace in the east and the steps toward the lake."""
    top = 9.5
    plan = [(64, 53.5), (64, 26), (81, 41.5), (96.7, 47.5), (96.1, 55)]
    solid(metal, 'c9c6bb', plan[1:]+plan[:1], BASE, top)
    metal.face(DECK, [(*p, top+.04) for p in plan[1:]+plan[:1]])
    for a, b in ((plan[3], plan[4]), (plan[2], plan[3]), (plan[4], plan[0])):
        Bay(a, b).ledge(metal, WHITE, 0, hypot(b[0]-a[0], b[1]-a[1]), top-.6, top+1.1, .3)
    for i in range(6):
        metal.box('c39a63', 68+4.6*i, 49.8-.1*i, .5, 7.4-i*.5, top+2.6, top+2.9)
        for y in (46.4+.15*i, 53.2-.3*i):
            metal.box('c39a63', 68+4.6*i, y, .24, .24, top, top+2.6)
    for i in range(9):
        metal.box('d8cfb9' if i % 2 else 'cbc2ab', 65.4+1.75*i, 14, 1.75, 38, BASE, 6-.72*i)
    for y in (-5.6, 33.6):
        metal.box('c4c1b6', 72, y, 16, .6, BASE, 6.4)


def path(points, w):
    for (a, b), (c, d) in zip(points, points[1:]):
        n = hypot(c-a, d-b)
        u, v = -(d-b)/n*w/2, (c-a)/n*w/2
        metal.face(PATH, [(a-u, b-v, ROOF+.5), (c-u, d-v, ROOF+.5), (c+u, d+v, ROOF+.5), (a+u, b+v, ROOF+.5)])


def roof(rng):
    m = metal
    # Small tiles, so that covered parts can be dropped when the file is packed.
    for i in range(62):
        for j in range(50):
            a, b, c, d = -75.5+2.25*i, -75.5+2.25*(i+1), -54+2.01*j, -54+2.01*(j+1)
            m.face('a8a79c', [(a, c, ROOF), (b, c, ROOF), (b, d, ROOF), (a, d, ROOF)])
    # White parapet, and the lower ledge with louvred plant along the street.
    edge = [(-75.5, -54), (64, -54), (64, 46.5), (-75.5, 46.5)]
    for bay in [Bay(a, b) for a, b in zip(edge, edge[1:]+edge[:1])]:
        bay.ledge(m, WHITE, -.3, bay.width+.6, ROOF-1.2, ROOF+1.25, .35)
        m.face(WHITE, [bay.at(0, ROOF+1.25), bay.at(bay.width, ROOF+1.25), bay.at(bay.width, ROOF+1.25, -.55), bay.at(0, ROOF+1.25, -.55)])
        m.face('c9cbc6', [bay.at(bay.width, ROOF, -.55), bay.at(0, ROOF, -.55), bay.at(0, ROOF+1.25, -.55), bay.at(bay.width, ROOF+1.25, -.55)])
    m.face('8f9492', [(-75.5, 46.5, LEDGE), (64, 46.5, LEDGE), (64, 53.5, LEDGE), (-75.5, 53.5, LEDGE)])
    for i in range(27):
        m.box('a5abaa' if i % 2 else '949b9b', -41+3.2*i, 50, 2.9, 5.4, LEDGE, LEDGE+1.5)
    # Lawns, shrub beds, brown terraces and the winding walk.
    for color, x0, x1, y0, y1 in ((LAWN, -75, -47, -40, 46), (BED, -75, 48, -53.4, -40), (BED, -45, 46, -32, -12.5),
                                  (DECK, 48, 63.4, -15, 45), (DECK, 52, 63.4, -53.4, -44), ('8b8a5c', -44, -8, -30, -22), (LAWN, 48, 58, -40, -18)):
        solid(m, color, rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0), ROOF, ROOF+.35+.02*(color == BED))
    route = [(555, 250), (520, 250), (395, 335), (365, 360), (265, 470), (250, 580), (265, 625), (340, 630), (370, 680), (375, 730),
             (450, 770), (490, 770), (515, 850), (550, 890), (620, 925), (700, 940)]
    c, s = cos(.77), sin(.77)

    def local(px, py):
        x, z = (px-600)/5.217, (py-600)/5.217
        return x*c+z*s, x*s-z*c
    path([local(*p) for p in route], 2)
    for px, py, r in ((330, 660, 4), (420, 715, 5), (480, 800, 3.6)):
        x, y = local(px, py)
        m.face('d2cdbf', [(x+r*cos(t*pi/6), y+r*sin(t*pi/6), ROOF+.55) for t in range(12)])
    for _ in range(46):
        x, y = rng.uniform(-73, 46), rng.uniform(-52, -41)
        if rng.random() < .35:
            x, y = rng.uniform(-44, 44), rng.uniform(-31, -13)
        r = rng.uniform(.7, 1.4)
        m.box(rng.choice(['5f7044', '70804c', '7d6b45', '56663f']), x, y, 2*r, 1.7*r, ROOF+.3, ROOF+.5+r)
    # Perforated white roof over the northwest edge.
    m.box('f0f1ee', -71, 26, 9.4, 38, ROOF+3.4, ROOF+3.75)
    for x in (-75, -67):
        for y in (9, 17.5, 26, 34.5, 43):
            m.box('d6d8d4', x, y, .35, .35, ROOF, ROOF+3.4)
    for x, y in ((-71, 5), (-41, 44)):
        m.box('b5a18b', x, y, 8, 5, ROOF, ROOF+3)
    # Raised hall roof in five bays, each with a translucent strip and panels.
    x0, x1, y0, y1, h = -38.5, 46.5, -11.4, 35.9, ROOF+2.4
    solid(m, 'd4d7d5', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ROOF, h)
    d = (x1-x0)/5
    for i in range(5):
        a = x0+i*d
        for u, v, p, q, col in ((0, .5, 0, .55, 'e6e8e6'), (.5, 1, .55, 0, 'dcdfdd')):
            m.face(col, [(a+u*d, y0, h+p), (a+v*d, y0, h+q), (a+v*d, y1, h+q), (a+u*d, y1, h+p)])
        for y, w in ((y0, 1), (y1, -1)):
            t = [(a, y, h), (a+d, y, h), (a+d/2, y, h+.55)]
            m.face('d4d7d5', t if w > 0 else t[::-1])
        b = a+.62*d
        glass.face('b9bca8', [(b, y0+15, h+.48), (b+3.6, y0+15, h+.2), (b+3.6, y1-9*(i % 2), h+.2), (b, y1-9*(i % 2), h+.48)])
        m.box('c5c9c7', a, (y0+y1)/2, .3, y1-y0, h, h+.35)
        for r in range(8):
            for k in range(4):
                if (r+k) % 2 == 0:
                    x, y = a+1.2+3.8*k, y0+.9+1.4*r
                    glass.face('27323d', [(x, y, h+.62), (x+3.4, y, h+.62), (x+3.4, y+1.15, h+.95), (x, y+1.15, h+.95)])
    # Dark light wells with white beams beside the hall, and open plant bays.
    m.face('2b3134', [(-46.4, -2, ROOF+.4), (-39, -2, ROOF+.4), (-39, 36, ROOF+.4), (-46.4, 36, ROOF+.4)])
    for i in range(9):
        m.box(WHITE, -42.7, -1+4.6*i, 7.6, .4, ROOF+.4, ROOF+1.3)
    for x in (-46.6, -38.8):
        m.box(WHITE, x, 17, .4, 38.4, ROOF, ROOF+1.4)
    for i in range(6):
        x = -22+11*i
        m.box('d9dbd6', x, 41.4, 9.6, 7, ROOF, ROOF+2.2)
        m.face('3a4042', [(x-4.3, 38.4, ROOF+2.24), (x+4.3, 38.4, ROOF+2.24), (x+4.3, 44.4, ROOF+2.24), (x-4.3, 44.4, ROOF+2.24)])
        for k in (-1, 1):
            m.box('9aa19f', x+2*k, 41.4, 2.6, 3, ROOF+2.24, ROOF+2.9)
    # Long roof light and the glass house at its end.
    m.box('d9dbd6', -14.5, -35, 64, 4.8, ROOF, ROOF+1)
    for i in range(16):
        (glow if i % 3 == 0 else glass).box('3d505a', -44.3+4*i, -35, 3.7, 4.1, ROOF+1, ROOF+1.35)
    for k in range(6):
        for y, face in ((-39.6, 1), (-27.6, 0)):
            bay = Bay((17.5+k*4, y), (21.5+k*4, y)) if face else Bay((21.5+k*4, y), (17.5+k*4, y))
            (glow if k % 3 == 1 else glass).face('7d9da5', [bay.at(0, ROOF), bay.at(4, ROOF), bay.at(4, ROOF+4), bay.at(0, ROOF+4)])
            bay.ledge(m, 'dfe2df', 0, .16, ROOF, ROOF+4, .12)
    Bay((17.5, -27.6), (17.5, -39.6)).panel(glass, '6a8b97', 0, 12, ROOF, ROOF+4)
    m.box('9db4b3', 29.5, -33.6, 24.8, 12.8, ROOF+4, ROOF+4.35)
    for k in range(9):
        m.box('b9cbca', 18.7+2.7*k, -33.6, .14, 12.6, ROOF+4.35, ROOF+4.5)
    m.box('7d6654', 44.6, -33.6, 5.4, 12.8, ROOF, ROOF+4.2)


def build():
    rng = Random(77)
    south, lake = Bay((-75.5, -54), (64, -54)), Bay((64, -54), (64, 53.5))
    street, west = Bay((64, 53.5), (-75.5, 53.5)), Bay((-75.5, 53.5), (-75.5, -54))
    for bay in (south, lake, street, west):
        bay.panel(metal, '8d8f8a', 0, bay.width, BASE, 0)
    curtain(south, .3, 1.2, rng, .16, 3.2)
    curtain(lake, .3, 1.2, rng, .3)
    for bay, step in ((south, 9.6), (lake, 4.8)):
        bay.panel(metal, '7e8584', 0, bay.width, 0, .3)
        k = step
        while k < 22:
            bay.ledge(metal, 'e6e8e4', 0, bay.width, k-.35, k+.05, .9)
            k += step
    # Slim white piers divide the long glass wall over the plaza.
    for k in range(18):
        south.ledge(metal, WHITE, 1+k*8.1, .5, 0, ROOF-1.2, .8)
    cladding(street, rng, True)
    cladding(west, rng)
    for bay, xs in ((lake, (12, 24)), (south, (44, 88, 118))):
        for x in xs:
            bay.ledge(metal, 'e8eae6', x-1, 12, 3.4, 3.8, 3.4)
            for k in range(5):
                bay.panel(glow, 'c6b790', x+2*k+.1, 1.8, .1, 3, .42)
                bay.ledge(metal, 'dfe1dd', x+2*k, .1, 0, 3.4, .5)
    sweep(rng)
    terrace()
    roof(rng)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    metal = Finish('Shell sheets and frames', .45, .25)
    glass = Finish('Foyer glazing', .22, .3)
    glow = Finish('Hall glow', .32, .12, (.55, .46, .32))
    build()
    for finish in (metal, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
