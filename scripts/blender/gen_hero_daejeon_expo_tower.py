"""River entrance for the existing Daejeon Expo Tower.

Run via big-buildings.mjs daejeon-expo-tower. Blender coordinates use Z up.
The game keeps one opaque material. Each loop carries its glass, glow or
cladding colour. The final builder reuses the tower's existing night palette.

Geometry references (no imagery embedded):
https://www.marriott.com/en-us/hotels/cjjak-hotel-onoma-daejeon-autograph-collection/photos/
https://marriott.scene7.com/is/image/marriotts7prod/ak-cjjak-first-floor-lobby-12436
The 1F photograph shows a central drum, two pairs of doors and a luminous
grid with a metal surround. South canopy and planting approximate the
existing position and aerial extent. Glazing depth, the drum radius, ramp,
material colours and night brightness are visual estimates. This is the
street entrance, not the 7F hotel reception.
"""
import json
import sys
from math import cos, sin, pi
from pathlib import Path

import bpy

STONE, GLASS, LIGHT = range(3)
BRIGHT = 'ffe6b8'
INK, RIM, SILVER = '222b32', '4a5155', 'bac3c6'
F = .38
CX = 5.4
vertices, polygons, finishes = [], [], []
walls, floors = [], []
close = set()


def face(tone, *points, mat=STONE):
    tones = [tone] * len(points) if isinstance(tone, str) else tone
    assert len(tones) == len(points)
    start = len(vertices)
    vertices.extend((round(x, 4), -round(z, 4), round(y, 4)) for x, y, z in points)
    polygons.append(tuple(range(start, len(vertices))))
    finishes.append((mat, tones))


def plane(x0, x1, y0, y1, z, tone, mat=STONE):
    face(tone, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat=mat)


def block(x0, x1, z0, z1, y0, y1, tone, sides='flrtb', mat=STONE):
    """Omit concealed faces, especially at joints between metal profiles."""
    assert x0 < x1 and z0 < z1 and y0 < y1
    p = [(x, y, z) for y in (y0, y1) for x, z in
         ((x0, z1), (x1, z1), (x1, z0), (x0, z0))]
    for k, idx in zip('fraltb', [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                                 (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]):
        if k in sides:
            face(tone, *(p[i] for i in idx), mat=mat)


def apron():
    # A flat landing and a 1:12.5 fall to meet both game ground profiles.
    # Build the visible stone and the walk planes from the same points.
    l, r, a = .5, 10.3, 21.8
    floors.append(dict(pts=[[l, 19], [r, 19], [r, a], [l, a]], slope=[F, 0, 0]))
    cuts = [l, 1.3, 3.9, 4.24, 6.56, 6.9, 9.5, r]
    for i, (x, x1) in enumerate(zip(cuts, cuts[1:])):
        for j, (z, z1) in enumerate([(19, 19.72), (19.72, 20.98), (20.98, 21.25), (21.25, a)]):
            c = ('999084', 'bdb7aa', 'c5beae', 'aaa497')[j]
            if j == 1 and i in (1, 3, 5):
                c = '605e57'
            if i in (0, 6):
                c = '938f84'
            face(c, (x, F, z1), (x1, F, z1), (x1, F, z), (x, F, z))

    # The side aprons also taper under the terrain, leaving no exposed step.
    for x, s in ((l, -1), (r, 1)):
        out = x + s*10
        outer = [[out, a+15]] if s > 0 else [[x-5, a+7.5], [out, a+7.5]]
        poly = [[x, 19], [x, a], *outer, [out, 19]]
        floors.append(dict(pts=poly, slope=[F, 0, 0, -.12*s, -x]))
        p = [(u, F-.12*s*(u-x), v) for u, v in poly]
        face('a7a296', *(p if s > 0 else p[::-1]))

    # Turn down the southwest tip. Without this bevel the 10 m game
    # terrain falls away 45 mm below the very last corner in one profile.
    toe = [[l-5, a+7.5], [l-5, a+15], [l-10, a+7.5]]
    floors.append(dict(pts=toe, slope=[F, -.08, -(a+7.5), .12, -l]))
    face('a7a296', (l-5, F-.6, a+7.5), (l-10, F-1.2, a+7.5), (l-5, F-1.2, a+15))
    floors.append(dict(pts=[[l, a], [r, a], [r+10, a+15], *toe[1::-1]],
                       slope=[F, -.08, -a]))

    def course(i):
        return [l-min(5, 10*i/15), 1.13, 1.25, 3.96, 4.09, 6.71, 6.84, 9.55, 9.67, r+10*i/15]
    for j, (t, b) in enumerate(zip((0, 1.5, 3, 4.5, 6, 7.5), (1.5, 3, 4.5, 6, 7.5, 15))):
        for i in range(9):
            color = ('c3bdae', 'c7c0b2', 'beb7aa')[(j+i) % 3] if i % 2 == 0 else '958f84'
            muted = ('a6a197', '9f9a91')[i % 2]
            back = color if j < 2 else muted
            front = color if j < 1 else muted
            face((front, front, back, back), (course(b)[i], F-.08*b, a+b), (course(b)[i+1], F-.08*b, a+b),
                 (course(t)[i+1], F-.08*t, a+t), (course(t)[i], F-.08*t, a+t))


def planter(x0, x1, y, n):
    # Split the coping visually and give the hedges a clipped, chamfered edge.
    # Separate kerbs of different heights follow the existing crossfall.
    block(x0, x1, 21.6, 24.6, -3, y-.1, '847f73', 'flra')
    block(x0-.03, x1+.03, 21.57, 24.63, y-.1, y, 'b8b3a5', 'flrat')
    walls.append([x0-.03, x1+.03, 21.57, 24.63, y+.53])
    for i in range(n):
        L = x0+.22+(x1-x0-.44)*i/n
        R = x0+.20+(x1-x0-.44)*(i+1)/n
        top = y+(.48, .52, .5, .51, .47)[i % 5]
        c = ('4c6239', '596d40', '5b7041', '566938')[i % 4]
        lower = [(L, 24.35), (R, 24.35), (R, 21.85), (L, 21.85)]
        upper = [(L+.11, 24.21), (R-.11, 24.21), (R-.11, 21.99), (L+.11, 21.99)]
        for k, (x, z) in enumerate(lower):
            u, v = lower[(k+1) % 4]
            m, p = upper[k]
            j, q = upper[(k+1) % 4]
            face(('2d402e', '30432d', c, c), (x, y, z), (u, y, v),
                 (u, top-.12, v), (x, top-.12, z))
            face(c, (x, top-.12, z), (u, top-.12, v), (j, top, q), (m, top, p))
        face(c, *((x, top, z) for x, z in upper))


def shopfront():
    # The west face leans inward. The south glazing and its skirt follow it.
    Y = .4 + 189.6/43 - .5
    # Close the 27 cm reveal between the skin and the old primary footprint.
    walls.extend([[-27.5, 23.2, 19, 19.28, Y], [-27.5, 23.2, 19, 19.55, Y+.5, 0, round(Y, 2)]])
    west = lambda y: -27.5+max(y, 0)*22.7/190
    for side, n, a, b in [('west', 16, -27.5, .9), ('east', 8, 9.9, 23.2)]:
        for j in range(n):
            def u(k, y):
                return b+(k/n-1)*(b-(west(y) if side == 'west' else a))
            def panel(y0, y1, z, tone, mat=STONE):
                face(tone, (u(j, y0), y0, z), (u(j+1, y0), y0, z),
                     (u(j+1, y1), y1, z), (u(j, y1), y1, z), mat=mat)
            bottom = .30 if side == 'west' else .94
            panel(-3, bottom, 19.03, '7e7974' if j % 2 else '87827a')
            # Honed base slabs drop below either grade. The west part of
            # the plinth is visible from the path behind the planting.
            for lo, hi in ((bottom-.66, bottom-.03), (bottom-1.32, bottom-.69)):
                face(('8a867c','928f85','aaa598','a49e92'),
                     (u(j, lo)+.025, lo, 19.07), (u(j+1, lo)-.025, lo, 19.07),
                     (u(j+1, hi)-.025, hi, 19.07), (u(j, hi)+.025, hi, 19.07))
                close.add(len(polygons)-1)
            panel(bottom, bottom+.12, 19.04, '485159')
            low = ('304753', '45545e', '3e4c54', '34424c')[j % 4]
            high = ('728a98', '7f97a4', '7495a5')[j % 3]
            warm = j % 7 in (1, 4)
            panel(bottom+.12, 2.72, 19.04, (low, low, high, high), LIGHT if warm else GLASS)
            first = len(polygons)
            # A reflected edge of sky across the lower panes.
            x, right = u(j, 2), u(j+1, 2)
            edge = 1.78+.13*(j % 3)
            face(('536974', '576e79', '9baeb4', '95a5aa'),
                 (x+.12, edge-.28, 19.07), (right-.12, edge-.48, 19.07),
                 (right-.12, edge-.2, 19.07), (x+.12, edge, 19.07), mat=GLASS)
            close.add(first)
            panel(2.72, Y, 19.03, (high, high, low, low), GLASS)
            first = len(polygons)
            panel(2.70, 2.77, 19.12, '7d888c')
            if warm:
                panel(2.89, 2.94, 19.08, 'edddbc', LIGHT)
            k = j if side == 'east' else j+1
            x, t = u(k, bottom), u(k, Y)
            face('a3a6a3', (x-.07, bottom, 19.27), (x+.07, bottom, 19.27),
                 (t+.07, Y, 19.27), (t-.07, Y, 19.27))
            for d in [-.07, .07]:
                face('465057', (x+d, bottom, 19.03), (x+d, bottom, 19.27),
                     (t+d, Y, 19.27), (t+d, Y, 19.03))

            close.update(range(first, len(polygons)))

    plane(.9, 9.9, -3, F, 19.04, '857c71')
    plane(.9, 9.9, F, 3.27, 19.02, '282f32', GLASS)
    plane(.9, 9.9, 3.27, Y, 19.03, ('6d858b', '78979e', '35434b', '485464'), GLASS)
    for k in range(11):
        x = .9+.9*k
        block(x-.04, x+.04, 19.02, 19.18, 3.24, Y, RIM, 'flr')


def doors():
    # Brushed sill, stainless reveals and two glazed pairs flanking the drum.
    walls.append([.9, 9.9, 19, 19.72, 3.30])
    for i in range(8):
        a = .9+1.125*i
        block(a, a+1.125, 19, 19.72, 2.99, 3.30, ('bdbdb8', 'bebfb9')[i % 2], 'ftb')
        if i:
            plane(a-.012, a+.012, 2.99, 3.30, 19.75, '696e70')
    block(.91, 9.89, 19.23, 19.60, 2.88, 2.99, RIM, 'fb')
    first = len(polygons)
    for s in [-1, 1]:
        def span(u, v):
            return sorted((CX+s*u, CX+s*v))
        x0, x1 = span(4.1, 4.5)
        block(x0, x1, 19, 19.72, F, 2.99, 'b3b6b4', 'flr')
        block(*span(4.10, 4.15), 19.69, 19.76, F, 2.99, 'dadee0', 'flr')
        block(*span(1.09, 4.10), 19.1, 19.55, F, F+.04, '7c7870', 'ft')
        for j in range(2):
            a, b = span(1.83+1.1*j, 2.93+1.1*j)
            plane(a, b, F+.045, 2.88, 19.41, ('354249', '4d585b', '637580', '334048'), GLASS)
            plane(a+.07, b-.07, .57, 1.37, 19.45, ('45464a', '697374', '676763', '42484c'), GLASS)
            plane(a+.06, b-.06, 1.51, 2.71, 19.45, ('5d7783', '8a9fa5', '303d43', '485861'), LIGHT if not j else GLASS)
            plane(a+.08, b-.08, 1.42, 1.52, 19.48, 'd1d5cc')
            plane(a+.13, b-.13, 2.64, 2.68, 19.48, BRIGHT, LIGHT)
            # A cool, narrow edge reflected in each leaf, just inside its frame.
            plane(a+.07, a+.10, .62, 2.49, 19.5, '8c999b', GLASS)
            u, v = span(2.76+.295*j, 2.80+.295*j)
            block(u, v, 19.56, 19.61, .74, 2.45, 'ced3d2', 'flratb')
            for h in [.84, 2.32]:
                block(u, v, 19.45, 19.56, h, h+.04, RIM, 'lrtb')
        for t in (1.11, 1.83, 2.93, 4.03):
            block(*span(t-.045, t+.045), 19.12, 19.53, F+.045, 2.88, RIM, 'flr')
            plane(*span(t-.018, t+.018), F+.045, 2.88, 19.55, SILVER)
        plane(*span(1.15, 1.79), F+.045, 2.88, 19.28,
              ('413e37', '252a2f', '464438', '343535'), GLASS)
        for h in (.78, 1.75, 2.35):
            plane(*span(1.23, 1.71), h, h+.04, 19.31, 'bead8b', LIGHT)
        plane(*span(1.21, 1.73), 1.95, 2.26, 19.31, '25282a')
    close.update(range(first, len(polygons)))
    # Centre revolving door, the static glass leaves inside its front arc.
    # A eight-section collision outline prevents walking into the drum.
    def point(angle, radius, y):
        return (CX+radius*sin(angle), y, 19.19+radius*cos(angle))
    arc = [i*pi/16 for i in range(-8, 9)]
    walls.append(dict(pts=[[round(c, 2) for c in point(a, 1.14, 0)[::2]]
                           for a in arc[::-2]], h=3.02))
    for i, a in enumerate(arc[:-1]):
        b = arc[i+1]
        def drum(r, lo, hi, tone, mat=STONE):
            face(tone, point(a, r, lo), point(b, r, lo), point(b, r, hi), point(a, r, hi), mat=mat)
        # Interpolate a single sweep of brushed steel around the bent rim.
        sweep = ('798085', 'a6aba8', 'cacdc8', '8c9092', '888a88', '818a8c',
                 '969f9f', 'acb0b0', 'e1e4dc', 'd0d0c8', 'a0a3a4', '838a8c',
                 '798183', 'b4babb', 'c2c6c5', 'a1a6a4', '788182')
        l, r = sweep[i:i+2]
        drum(1.12, 2.58, 2.95, (l, r, r, l), GLASS)
        drum(1.13, 2.55, 2.60, INK)
        drum(1.10, F, F+.05, '848583')
        face('726a5e', (CX, F+.05, 19.19), point(a, 1.1, F+.05), point(b, 1.1, F+.05))
        face(RIM, (CX, 2.55, 19.19), point(b, 1.13, 2.55), point(a, 1.13, 2.55))
        if i < 4 or i >= 12:
            glass = '546365' if i % 2 else '64716f'
            drum(1.08, .43, 2.55, (glass, '333e42', '69848b', '97a6a3'), GLASS)
            drum(1.11, .56, .62, '98a6a4', GLASS)
            drum(1.10, 1.43, 1.49, 'c3c6c0')
            drum(1.11, 2.49, 2.53, BRIGHT, LIGHT)
    for angle in [-pi/4, pi/4]:
        x, _, z = point(angle, 1.08, 0)
        block(x-.04, x+.04, z-.04, z+.04, F+.05, 2.55, SILVER, 'flra')
    for a, b in [(-.81, .23), (.23, .81)]:
        p = lambda x, y, d: (CX+x, y, 19.87-.57*(1-abs(.23-x))+d)
        def leaf(lo, hi, tone, mat, d):
            face(tone, p(a, lo, d), p(b, lo, d), p(b, hi, d), p(a, hi, d), mat=mat)
        leaf(.43, 2.55, ('514d48', '9c9486', '768382', '3c5054'), LIGHT, 0)
        leaf(.45, .52, INK, STONE, .04)
        leaf(2.34, 2.40, BRIGHT, LIGHT, .04)
        leaf(.53, .56, 'ced8cc', LIGHT, .04)
        # Diminishing glazing returns and a cool opening glimpsed through
        # the drum. Leave a dark jamb between the reflected wall and the sky.
        x0, x1 = a+.13, b-.12
        face(('565b56', '3d4441', '879396', 'c6cac0'), p(x0, .55, .035), p(x1, .55, .035),
             p(x1, 2.3, .035), p(x0, 2.3, .035), mat=GLASS)
        face(('808c8f', '91a8ae', 'ccd4cd', 'c5d1d3'), p(x0+.04, 1.09, .065), p(x1-.04, 1.09, .065),
             p(x1-.04, 1.98, .065), p(x0+.04, 1.98, .065), mat=LIGHT)
        for x in (x0, (x0+x1)/2, x1):
            face('34434a', p(x, 1.08, .08), p(x+.035, 1.08, .08),
                 p(x+.035, 2.14, .08), p(x, 2.14, .08))
        face('c6b696', p(x0, .55, .065), p(x1, .55, .065),
             p(x1-.12, .98, .065), p(x0+.12, .98, .065), mat=GLASS)
        leaf(1.43, 1.49, 'ccd3d2', STONE, .11)
    block(CX+.18, CX+.28, 19.23, 19.46, .43, 2.55, '7c8b8c', 'flra')


def canopy():
    # Rectangular roof with shadow line and folded perimeter flashing.
    # The opal panels sit a hand's breadth above the aluminium grid.
    l, r = .73, 10.07
    walls.append([l, r, 19, 25.06, 4.30, 0, 3.91])
    block(l, r, 19.02, 25.06, 4.10, 4.30, 'e4e4df', 'flrt')
    block(l+.06, r-.06, 19.03, 25.0, 3.99, 4.10, '505659', 'flr')
    block(l+.02, r-.02, 19.02, 25.03, 3.91, 3.99, 'c6c9c5', 'flr')
    block(l, r, 19.03, 25.06, 4.10, 4.30, 'd1d4d0', 'b')
    block(l+.02, r-.02, 19.02, 19.14, 3.91, 4.09, RIM, 'b')
    first = len(polygons)
    for i in range(11):
        u = l+.17+.90*i
        block(u-.04, u+.04, 19.13, 24.93, 3.91, 4.10, INK, 'lrb')
    close.update(range(first, len(polygons)))
    for j in range(6):
        v = 19.18+1.14*j
        first = len(polygons)
        block(l+.13, r-.13, v-.03, v+.03, 3.93, 4.10, RIM, 'fab')
        close.update(range(first, len(polygons)))
        if j == 5:
            break
        # A few larger panels remain in the distance index. No new light.
        block(l+.13, r-.13, v, v+1.14, 4.07, 4.10, BRIGHT, 'b', LIGHT)
    for a, b in [(l+.02, l+.13), (r-.13, r-.02)]:
        block(a, b, 19.03, 24.93, 3.91, 4.10, '9ba2a0', 'b')
    block(l+.02, r-.02, 24.93, 25.03, 3.91, 4.10, 'babdb7', 'b')
    for i in range(1, 7):
        u = l+(r-l)*i/7
        plane(u-.01, u+.01, 4.1, 4.3, 25.085, '838a8b')


apron()
planter(-25, -1.6, .44, 10)
planter(12.4, 23.2, 1.03, 5)
shopfront()
doors()
canopy()

# Form an editable Blender mesh and bake Blender's loop order and colour
# splits. Use RGB swatches verbatim so the pre-existing glow rows stay exact.
mesh = bpy.data.meshes.new('Expo Tower entrance')
mesh.from_pydata(vertices, [], polygons)
if mesh.validate(verbose=True):
    raise RuntimeError('Invalid portal geometry')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))
style = mesh.attributes.new('finish', type='INT', domain='FACE')
for i, (bucket, _) in enumerate(finishes):
    style.data[i].value = bucket
rgb = mesh.color_attributes.new(name='surface', type='BYTE_COLOR', domain='CORNER')
for poly, (_, palette) in zip(mesh.polygons, finishes):
    for i, tone in zip(poly.loop_indices, palette):
        rgb.data[i].color_srgb = [v/255 for v in bytes.fromhex(tone)] + [1]
style = mesh.attributes['finish']
mesh.calc_loop_triangles()
output = []
for t in mesh.loop_triangles:
    if t.area < 1e-6:
        raise RuntimeError(f'Degenerate face {t.polygon_index}')
    pts = []
    for i, j in zip(t.vertices, t.loops):
        x, y, z = mesh.vertices[i].co
        c = bytes(round(255*v) for v in rgb.data[j].color_srgb[:3]).hex()
        pts.append([round(x, 4), round(z, 4), round(-y, 4), '#'+c])
    output.append([style.data[t.polygon_index].value, *pts, t.polygon_index in close])
Path(sys.argv[sys.argv.index('--')+1]).write_text(
    json.dumps(dict(triangles=output, walls=walls, plat=floors), separators=(',', ':')))
