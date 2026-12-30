"""Build the two open walks of Tongyeong Coastal Ferry Terminal in Blender.

Run via scripts/gen-tongyeong-details.mjs ferry-tongyeong-coastal. X follows
the original hall, Z faces the quay. Floor and railing vertices share the
same local coordinates as their support and collision polygons.
"""
import json
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector


source, target = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
PANEL, GLASS, SLATE, METAL, CLAY, CEILING, LAMP = range(1, 8)
TILE, ASH, ROOF, LEAF, GUIDE, WINDOW, LIGHT, PLASTER = range(8, 16)
FLOOR = plan["floor"]


def quad(points, slot, shade=7, fine=False, uv=(0, 0, 1, 1)):
    if isinstance(uv[0], (int, float)):
        x, y, u, v = uv
        uv = [(x, y), (u, y), (u, v), (x, v)]
    assert len(points) == len(uv) and 0 <= shade <= 7
    parts[int(fine)].append((points, slot, shade, uv))


def front(a, b, z, low, high, mat, shade=7, fine=False, **kw):
    quad([(a, low, z), (b, low, z), (b, high, z), (a, high, z)], mat, shade, fine, **kw)


def side(x, a, b, low, high, mat, shade=7, fine=False, **kw):
    front_to_back = [(x, low, b), (x, low, a), (x, high, a), (x, high, b)]
    quad(front_to_back, mat, shade, fine, **kw)


def deck(a, b, l, r, y, mat, shade=7, fine=False, down=False):
    m, n = (l, r) if down else (r, l)
    quad([(a, y, m), (b, y, m), (b, y, n), (a, y, n)], mat, shade, fine)


def block(a, b, l, r, y, h, mat, shade=7, fine=False):
    for z in (l, r):
        front(a, b, z, y, h, mat, shade, fine)
    for x in (a, b):
        side(x, l, r, y, h, mat, shade, fine)
    deck(a, b, l, r, h, mat, shade, fine)
    deck(a, b, l, r, y, mat, shade, fine, down=True)


def rod(start, end, radius, mat=METAL, fine=False, n=5, shade=7):
    """Tubes. Ends are seated in the next bend, shaving off hidden caps."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * radius
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    for l, r in zip(ring, ring[1:] + ring[:1]):
        quad([a+l, a+r, b+r, b+l], mat, shade, fine)


def office(x, out):
    """The two existing corner-on service wings. Set the four-bay recess back."""
    ring = [(x-14.2, 0), (x, -14.2), (x+14.2, 0), (x, 14.2)]
    axis = 2**-.5
    for (ax, az), (bx, bz) in zip(ring, ring[1:]+ring[:1]):
        a, b = (ax+bx)*.5, (az+bz)*.5
        nx, nz = (a-x)/7.1*axis, b/7.1*axis

        def at(t, y, d):
            return a+t*nz+nx*d, y, b-t*nx+nz*d

        def panel(l, r, y, top, d, material, shade=7, fine=False):
            quad([at(l, y, d), at(r, y, d), at(r, top, d), at(l, top, d)],
                 material, shade, fine)
        for i in range(4):
            panel(-10.041+i*5.0205, -10.041+(i+1)*5.0205, -1.5, 9.1, 0, ASH, 6)
        panel(-10.04, 10.04, 8.17, 9.98, .025, ASH)
        panel(-10.04, 10.04, 9.98, 10.1, .065, METAL)
        if out*nx < 0:
            continue
        for j in range(4):
            v = (j-1.5)*3.21
            panel(v-1.50, v+1.50, .12, 8.15, .04, ASH, 4, True)
            # Four narrow ground-level fanlights and tall divided upper lights.
            # Keep the sill above the higher eastern terrain.
            for low, h in [(2.55, .69), (5.57, 1.91)]:
                for k in (-1, 1):
                    panel(v+.66*k-.64, v+.66*k+.64, low, low+h, .07,
                          WINDOW if low > 5 and (j+k)%2 == 0 else GLASS, 6)
                panel(v-1.34, v+1.34, low-.10, low, .105, PLASTER, 6, True)
                for off in [-.67, .67]:
                    panel(v+off-.027, v+off+.027, low, low+h, .11, PLASTER, 6, True)
            panel(v-1.34, v+1.34, 6.13, 6.2, .12, PLASTER, 7, True)
            t = v+1.565
            panel(t-.08, t+.08, .10, 8.19, .16, ASH, fine=True)
            for k in (-1, 1):
                u = t+.08*k
                quad([at(u, .1, .02), at(u, .1, .16), at(u, 8.19, .16),
                      at(u, 8.19, .02)], ASH, 5, True)


def vent():
    # White flue visible on the east service roof behind the corner parapet.
    # Its base is the existing eastern plant enclosure.
    block(44.18, 45.79, 2.28, 3.72, 10.59, 15.32, PLASTER)
    block(44.11, 45.86, 2.23, 3.77, 15.3, 15.89, SLATE, 5)
    block(44.06, 45.91, 2.18, 3.82, 15.88, 16.18, ASH)
    for delta in [0, .32]:
        y = 15.36+delta
        for z in [2.21, 3.79]:
            front(44.1, 45.88, z, y, y+.08, PLASTER, 6, True)
        for x in [44.10, 45.88]:
            side(x, 2.21, 3.79, y, y+.08, PLASTER, 6, True)


def truss(x):
    """Lattice radio masts on the two green roofs. Keep antennas in the far index."""
    steps = (9.1, 11.68, 14.19, 16.45, 18.44, 20.31, 21.18)
    radii = (1.45, 1.22, 1.01, .81, .64, .54, .97)

    def at(i, k):
        a = pi*k/2 + pi/4
        return (x+radii[i]*cos(a), steps[i], radii[i]*sin(a))
    for k in range(4):
        rod(at(0, k), at(5, k), .091, SLATE, n=4, shade=5)
        rod(at(5, k), at(6, k), .073, SLATE, n=4, shade=5)
        for i in range(1, len(steps)):
            a, b = at(i, k), at(i, k+1)
            quad([a, b, (b[0], b[1]+.082, b[2]), (a[0], a[1]+.082, a[2])],
                 SLATE, 6)
            if i == 6:
                rod(a, (a[0], 22.05, a[2]), .021, n=4, fine=True)
                continue
            for m, n in [(k, k+1), (k+1, k)]:
                p, q = at(i-1, m), at(i, n)
                quad([p, q, (q[0], q[1]+.075, q[2]), (p[0], p[1]+.075, p[2])],
                     SLATE, 6, fine=(m != k))
    rod((x, 20.85, 0), (x, plan["peak"], 0), .048, SLATE, n=4)
    deck(x-.7, x+.7, -.7, .7, 21.17, ASH)


def pitch(sign):
    edge, ridge, y, h = (-17.4 if sign == -1 else 15.6), -3.5, 10.32, 14.2

    def at(x, t, rise=0):
        return (x, y+(h-y)*t+rise, edge+t*(ridge-edge))
    for i in range(12):
        a, b = (i-6)*5.75, (i-5)*5.75
        quad([at(a, 0), at(b, 0), at(b, 1), at(a, 1)], ROOF, 7)
        # Raised diagonal battens crossing the standing seams.
        for direction in [-1, 1]:
            q = direction*11.5
            t0 = max(0, (-34.5-a)/q) if direction == 1 else max(0, (34.5-a)/q)
            t1 = min(1, (34.5-a)/q) if direction == 1 else min(1, (-34.5-a)/q)
            if t1 <= t0:
                continue
            l, r = a+t0*q, a+t1*q
            dy = .11 if direction == 1 else .074
            quad([at(l, t0), at(r, t1), at(r, t1, dy), at(l, t0, dy)], ASH, 2, True)
            quad([at(l, t0, dy), at(r, t1, dy), at(r+.18, t1, dy),
                  at(l+.18, t0, dy)], METAL, 3, True)
    front(-34.5, 34.5, edge, 9.72, 10.32, ASH)
    deck(-34.5, 34.5, min(edge, ridge), max(edge, ridge), 9.72, ASH, 4, down=True)
    for u in [-34.5, 34.5]:
        quad([at(u, 0), at(u, 1), (u, 9.72, ridge), (u, 9.72, edge)], PLASTER)


def upper(sign, v):
    """Deep cream balcony band, zigzag bays and their shadowed soffit."""
    near, far = v-.21*sign, v-2.7*sign
    front(-31, 31, far, 3.57, 9.74, PANEL, 5)
    for i in range(12):
        a = -29.4 + i*4.9
        m, b = a+2.45, a+4.9
        outer = v+sign*.085
        front(a, b, outer, 3.68, 5.37, PANEL)
        front(a, b, outer+sign*.06, 5.37, 5.5, PLASTER)
        front(a, b, v+sign*.10, 8.24, 9.73, PLASTER, 7)
        front(a, b, v+sign*.11, 8.21, 8.30, METAL, 5, True)
        deck(a, b, min(outer, far), max(outer, far), 8.24, ASH, 4, down=True)
        deck(a, b, min(outer, far), max(outer, far), 5.46, PANEL)
        # Two independently reflecting panes on either side of the apex.
        for part, (x0, z0, x1, z1) in enumerate([
                (a+.19, near, m, far+sign*.4), (m, far+sign*.4, b-.19, near)]):
            def pane(l, r, bottom, top, depth, mat, shade=7, fine=False, **kw):
                def p(t, y):
                    return (x0+t*(x1-x0), y, z0+t*(z1-z0)+sign*depth)
                quad([p(l, bottom), p(r, bottom), p(r, top), p(l, top)], mat, shade, fine, **kw)
            pane(0, 1, 5.46, 8.28, 0, PANEL)
            # One reflected skyline crosses several bays. Shift its
            # elevation and direction as the plane folds inward.
            start = (i % 6)/6
            us = [start, start+1/6]
            if part:
                us.reverse()
            lift = .08+.08*sin(.77*i-1.38*part)
            pane(.035, .965, 5.56, 7.87, .035, GLASS, 7 if part else 4+i%2,
                 uv=(us[0], lift, us[1], lift+.8))
            pane(.48, .52, 5.52, 7.97, .072, PLASTER, 7, True)
            pane(.025, .975, 7.34, 7.41, .072, METAL, 6, True)
        for x in ([a, b] if i == 11 else [a]):
            front(x-.23, x+.23, outer, 5.45, 8.25, PANEL)
            for u in [x-.23, x+.23]:
                side(u, min(outer, near)-.1, max(outer, near)+.1, 5.45, 8.25, PANEL, 5)
    for x in [-30.25, 30.25]:
        block(x-.91, x+.91, min(v+sign*.23, far), max(v+sign*.23, far), -1.4, 9.79, CLAY)


def portal(x, v, sign):
    """Four genuinely open thresholds. The flanking panes are solid."""
    z = v-sign*2.58
    l, r = sorted([z, v+.2*sign])
    for i in (-1, 1):
        c = x+3.29*i
        block(c-.21, c+.21, l, r, -1.3, 3.68, PANEL, 7)
        a, b = sorted([x+1.68*i, x+3.13*i])
        front(a, b, z, FLOOR, 3.58, WINDOW)
        front(a, b, z+sign*.063, FLOOR, FLOOR+.14, METAL, 5)
        for d in [1.68, 2.42]:
            u = x+d*i
            block(u-.047, u+.047, z-.11, z+.12, FLOOR, 3.58, METAL, 6)
        # Slender stainless rails in front of the fixed sections.
        u = x+1.92*i
        rod((u, 1.41, z+sign*.16), (u, 2.13, z+sign*.16), .027, fine=True, n=5)
        for y in [1.42, 2.11]:
            rod((u, y, z+sign*.175), (u, y, z), .021, fine=True, n=4)
        # Recess extends into the ceiling at both ends.
        a, b = sorted([x+3.06*i, x+3.41*i])
        deck(a, b, l, r, 3.561, METAL, 3, True, True)
    front(x-3.15, x+3.15, z, 3.56, 4.45, GLASS)
    block(x-3.11, x+3.11, z-.18, z+.19, 3.55, 3.68, METAL)
    deck(x-3.26, x+3.26, l, r, 3.58, LIGHT, down=True)
    deck(x-1.94, x+1.94, v-1.5*sign-.1, v-1.5*sign+.1, 3.535, LAMP, down=True)


def entrance(v, sign):
    z = v-2.58*sign
    for x in [-21, 21]:
        portal(x, v, sign)
    for i in range(10):
        a, b = -17.5+3.5*i, -14+3.5*i
        front(a, b, v, -1.45, 1.56, PANEL, 6)
        # A shadow gap and a continuous sill under the cream spandrel.
        front(a, b, v, 1.56, 3.70, PANEL, 5)
        for j in range(2):
            start = a+.22+j*1.57
            material = WINDOW if (i+int(sign)) % 3 == 0 else GLASS
            front(start, start+1.48, v+sign*.048, 1.58, 3.24, material, 4+i%3)
        front(a, b, v+sign*.06, 1.47, 1.59, ASH, 6, True)
        front(a, b, v+sign*.06, 3.26, 3.56, PLASTER, 6, True)
        front(a, b, z, .48, 3.7, WINDOW if sign > 0 else PANEL, 6)
        front(a, a+.23, v+sign*.07, 1.51, 3.77, PANEL)
        if not i % 2:
            block(a-.14, a+.19, min(z, v)-.11, max(z, v)+.11, -1.3, 3.73, PANEL)
    # Setback outside the waiting room. Keep this planter and the crowns clear
    # of the two portal noses on each side, including the entire slope.
    l, r = sorted([v, v+sign*1.63])
    block(-17.4, 17.4, l, r, -1.35, .78, ASH, 6)
    deck(-17.31, 17.31, l+.11, r-.11, .80, SLATE, 2)
    for i in range(16):
        x = (i-7.5)*2.10+.14*cos(3*i)
        height = 1.41+.74*sin(i*4.27)**2+.67*(i%7 == 3)
        topiary(x, v+(.84+.073*sin(i))*sign, height, i)
    for i in [-1, 1]:
        a, b = sorted([i*24.65, i*29.48])
        front(a, b, v, -1.4, 1.16, ASH)
        for j in range(3):
            front(a+1.61*j, a+1.61*(j+1), v, 1.16, 3.69, WINDOW, 5)
        side(i*24.65, min(z, v), max(z, v), -1.4, 3.68, PANEL, 6)
    for a, b in [(-29.5, -24.1), (-17.9, 17.9), (24.1, 29.5)]:
        deck(a, b, min(z, v), max(z, v), 3.66, PANEL, 4, down=True)
        front(a, b, z, 3.56, 6.49, PANEL, 6)
    for x in [-21, 21]:
        front(x-3.16, x+3.16, z-sign*.12, 4.45, 6.48, PANEL)


def topiary(x, z, height, seed):
    # Clipped evergreen cones over low open trunks, not billboards.
    rod((x, .74, z), (x, 1.25, z), .082, SLATE, True, n=4, shade=1)
    angle = seed*.57
    width = .77+.14*cos(seed*2.7)
    def p(k, level):
        theta = angle+k*pi/6+.08*level
        radius = (.67, 1, .73, .32)[level]*width
        t = (0, .27, .66, .95)[level]
        radial = radius*(1+.092*sin(k*4.1+angle+level))
        return (x+radial*cos(theta)+.11*t*sin(angle),
                .931+height*(t+.027*sin(theta*2+level)), z+radial*.8*sin(theta))
    for i in range(6):
        a, b = 2*i, 2*i+2
        for level in range(3):
            shade = min(7, 2+level+int(3.49*sin(angle+2*i+level)**2))
            quad([p(a, level), p(b, level), p(b, level+1), p(a, level+1)], LEAF, shade, True)
        quad([p(a, 3), p(b, 3), (x+.1*sin(angle), .94+height, z)], LEAF, 6, True,
             uv=[(0, 0), (1, 0), (.5, 1)])


def access(x, start, end, bottom):
    """Lay the pavement on the same plane the walker samples."""
    def point(u, t, rise=0):
        return (x+u, FLOOR+t*(bottom-FLOOR)+rise, start+t*(end-start))
    for k in range(3):
        a, b = k/3, (k+1)/3
        quad([point(-3.2, a), point(3.2, a), point(3.2, b), point(-3.2, b)], TILE)
        quad([point(-.17, a, .012), point(.17, a, .012),
              point(.17, b, .012), point(-.17, b, .012)], GUIDE)
    front(x-3.20, x+3.20, end, -1.42, bottom, ASH)
    for sign in [-1, 1]:
        edge, u = 3.2*sign, 3.08*sign
        quad([point(edge, 0, -2), point(edge, 1, -2),
              point(edge, 1), point(edge, 0)], ASH)
        rod(point(u, 0, .96), point(u, 1, .96), .052, n=6)
        rod(point(u, 0, .49), point(u, 1, .49), .023, fine=True, n=4, shade=6)
        for i in range(6):
            t = i/5
            rod(point(u, t), point(u, t, .98), .037, n=5, fine=i not in (0, 3, 5))


def seats(x, z):
    """Six linked grey shells and an open shared foot frame, leaving a cross aisle."""
    deck(x-2.17, x+2.17, z-.34, z+.405, FLOOR+.009, TILE, 2, True)
    for i in range(6):
        a = x-2.12+i*.71
        deck(a, a+.66, z-.24, z+.24, 1.095, SLATE, 5)
        quad([(a, 1.1, z+.23), (a+.66, 1.1, z+.23), (a+.66, 1.625, z+.36),
              (a, 1.625, z+.36)], SLATE, 6)
        front(a, a+.66, z-.24, 1.034, 1.096, SLATE, 4, True)
    for u in [x-2.106, x+2.106]:
        rod((u, 1.273, z+.274), (u, 1.273, z-.162), .022, METAL, True, n=3)
        rod((u, 1.273, z-.15), (u, 1.065, z-.179), .022, METAL, True, n=3)
    for u in [x-1.47, x+1.47]:
        rod((u, FLOOR, z), (u, 1.09, z), .049, n=4, shade=2)
        rod((u, .68, z-.31), (u, .68, z+.31), .043, n=4, fine=True, shade=3)
    for y, v in [(1.056, z-.08), (1.57, z+.374)]:
        rod((x-2.14, y, v), (x+2.14, y, v), .03, n=4, fine=y>1.1)


def ticketing():
    # Recessed public counter. Omit destinations, live timetable and prices.
    block(-14.25, 14.25, -14.26, -10.28, FLOOR, 1.60, PLASTER)
    block(-14.25, 14.25, -14.26, -10.29, 3.29, 4.41, SLATE, 7)
    deck(-14.24, 14.24, -11.48, -10.24, 1.625, METAL)
    for end in [-14.25, 14.25]:
        side(end, -14.25, -10.30, 1.60, 3.29, PANEL)
    for i in range(8):
        a = -14.2 + 3.55*i
        front(a, a+3.55, -11.48, 1.60, 3.30, WINDOW, 5)
        front(a, a+3.55, -10.26, 3.31, 4.39, SLATE)
        front(a+.06, a+.11, -10.24, 3.31, 4.39, METAL, 5, True)
        side(a, -11.5, -10.31, 1.6, 3.37, PLASTER)
        deck(a, a+3.55, -11.47, -10.4, 3.25, LIGHT, down=True)
        deck(a+.32, a+3.22, -10.74, -10.63, 3.235, LAMP, down=True)
        block(a+1.12, a+2.43, -10.81, -10.65, 2.50, 3.31, SLATE, 4, True)
        front(a+1.17, a+2.38, -10.635, 2.56, 3.18, GLASS, 7, True)


def lounge():
    for i in range(10):
        x = -24.80+i*4.96
        for j in range(6):
            z = -16.7+(31.6/6)*j
            deck(x, x+4.96, z, z+31.6/6, FLOOR, TILE)
            if 0 < j < 5:
                deck(x, x+4.96, z, z+31.6/6, 6.30, CEILING, down=True)
        for a, b in [(-14.12, -16.7+31.6/6), (-16.7+31.6*5/6, 12.32)]:
            deck(x, x+4.96, a, b, 6.30, CEILING, down=True)
    for i in (-1, 1):
        side(24.65*i, -14.12, 12.32, FLOOR-.12, 6.4, PANEL, 6)
        side(31.05*i, -16.34, 14.51, -1.46, 9.79, ASH)
        for j in range(5):
            v = -12.58+j*5.08
            side(24.63*i, v, v+4.12, 1.46, 3.58, WINDOW, 6)
            side(24.63*i, v, v+4.12, 4.63, 5.89, GLASS)
        front(-24.8, 24.8, -16.7 if i == -1 else 14.9, -1.3, FLOOR-.015, ASH)
        x = 21*i
        deck(x-.17, x+.17, -16.7, 14.9, FLOOR+.012, GUIDE)
    deck(-20.83, 20.83, -.17, .17, FLOOR+.012, GUIDE)
    for x in plan["posts"]:
        for z in plan["lines"]:
            rod((x, FLOOR, z), (x, 6.35, z), .315, PLASTER, n=12)
            rod((x, FLOOR, z), (x, FLOOR+.18, z), .325, METAL, n=10, fine=True)
    ticketing()
    for z in plan["rows"]:
        for x in plan["banks"]:
            seats(x, z)


for orientation in [-1, 1]:
    office(40*orientation, orientation)
    truss(42*orientation)
    pitch(orientation)
    edge = -16.7 if orientation < 0 else 14.9
    upper(orientation, edge)
    entrance(edge, orientation)
vent()
for approach in plan["approaches"]:
    access(*approach)
lounge()


def make_mesh(faces, name):
    # Keep every UV seam until triangulation. The common exporter later
    # welds only corners with matching normal, colour and texture coordinates.
    mesh = bpy.data.meshes.new(name)
    verts, indices = [], []
    for points, *_ in faces:
        indices.append(tuple(range(len(verts),len(verts)+len(points))))
        verts.extend((x,-z,y) for x,y,z in points)
    mesh.from_pydata(verts, [], indices)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid Tongyeong entrance mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="Tongyeong surfaces")
    for face in mesh.polygons:
        _, slot, _, coords = faces[face.index]
        for j, (a, b) in zip(face.loop_indices, coords):
            uv.data[j].uv = ((slot % 4 * 64 + 2 + a*59)/255, 1 - (slot//4 * 64 + 61 - b*59)/255)
    mesh.calc_loop_triangles()
    rows = []
    for face in mesh.polygons:
        nx, nz, ny = face.normal
        for j in face.loop_indices:
            x, z, y = mesh.vertices[mesh.loops[j].vertex_index].co
            u, v = uv.data[j].uv
            rows.append([x, y, -z, nx, ny, -nz, faces[face.index][2], round(255*u), round(255*(1-v))])
    print(name, len(mesh.loop_triangles), "triangles")
    return [rows, [j for tri in mesh.loop_triangles for j in tri.loops]]


meshes = [make_mesh(group, name) for group, name in zip(parts, ("Tongyeong terminal", "Entry details"))]
target.write_text(json.dumps(meshes, separators=(",", ":")))
