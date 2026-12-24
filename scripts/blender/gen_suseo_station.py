"""Suseo high-speed rail station house, Seoul. Metres, +Y up in the GLB.

python scripts/blender/gen_suseo_station.py [-- output.glb]      (bpy as a module)
blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_suseo_station.py

Plan: OpenStreetMap contributors, ODbL, the outline the game keeps as chunk 22,17
building 61 (7,478 m2). That area matches the published building area (7,171 m2),
while the ground floor is only 1,374 m2, so the outline is read as the edge of one
large roof with the glazed hall set back under it.

Published figures used: three storeys above ground, two below, highest point
19.05 m, steel frame on reinforced concrete, exterior with a random pattern of
water drops (Korean railway construction paper, KoreaScience JAKO201658851733393);
aluminium panels and coloured low-e glass, zones gathered under one sloping roof
(competition entry text, Architecture Competition Annual 2012).

Settled from the satellite photograph (Esri World Imagery, viewed only, 2026-12):
place, direction and outline; five pale metal folds running along the building over
the southern half with a serrated south eave; a lawn roof with one straight path and
three planted mounds over the northern half; flat plant roofs on the north tail and
beside the lawn; one broad white parapet along the whole plaza side.

Still estimates, as no street photograph could be opened: fold height, deck and
parapet heights, eave depth, column spacing, doors, panel grid, drop positions,
drop-off shelter, wall colours and lights. No operator emblem, photo texture or
third-party geometry.

Local frame: +Z runs south along the hall, -X is the plaza side on Bamgogae-ro,
turned by RY about +Y. y = 0 is the game terrain under the origin, which is also
about the lower eastern forecourt. The plaza side stands some 4 to 6 m higher.
"""
import json
import math
from pathlib import Path
import random
import struct
import sys

import bpy
import numpy as np
from shapely.geometry import Point, Polygon

OUTPUT = Path(__file__).resolve().parents[2] / 'public/models/heroes/suseo-station.glb'
FIT = Path(__file__).with_suffix('.json')
LAT, LON, RY = 37.4854017, 127.10451, .4927   # placement (landmarks-meta.json)
C, S = math.cos(RY), math.sin(RY)

# Terrain around the origin (10 m cells, metres above the ground under the origin),
# sampled from the game DEM. World axes: rows go south, columns go east.
GX, GZ = -92.91, -107.85
GRID = (
    (5.2,5.0,4.8,4.7,4.6,4.5,4.4,4.1,4.1,4.0,3.7,3.5,3.3,3.0,2.8,2.5,2.2),
    (5.3,5.3,5.3,5.3,5.3,5.6,6.6,4.1,3.7,2.7,2.4,3.4,3.6,3.6,3.6,3.3,2.6),
    (7.7,6.4,6.3,6.3,5.7,4.8,4.6,4.0,3.9,2.9,2.5,2.9,3.2,3.2,3.1,2.5,2.2),
    (7.9,7.2,7.2,7.1,5.7,4.7,4.6,4.0,4.4,3.4,2.7,2.3,2.3,2.5,2.1,1.7,1.2),
    (7.9,8.1,7.1,7.1,5.9,4.6,6.4,6.2,4.7,3.5,2.5,1.3,1.3,1.3,1.1,0.6,0.2),
    (7.3,8.1,7.4,7.3,5.8,4.6,6.9,5.6,4.4,3.4,2.2,0.8,0.8,0.8,0.6,0.1,-0.3),
    (7.4,8.2,7.9,7.2,5.7,7.8,6.2,5.1,3.9,2.9,1.9,0.3,0.3,0.3,0.1,-0.4,-0.7),
    (7.4,7.4,8.5,8.1,7.5,6.1,4.9,4.1,2.9,1.9,1.1,-0.1,-0.5,-0.7,-0.7,-0.8,-0.9),
    (7.4,7.4,7.9,8.2,6.7,5.7,4.7,3.8,2.4,1.4,0.6,-0.4,-0.9,-1.2,-1.1,-1.0,-0.9),
    (7.3,7.3,7.3,8.4,6.5,5.7,4.7,3.7,1.9,0.9,0.1,-0.9,-1.4,-1.7,-1.5,-1.1,-0.9),
    (7.3,7.3,7.3,7.3,6.6,4.9,3.9,2.9,1.1,0.4,-0.3,-1.9,-2.4,-2.7,-2.3,-1.4,-0.9),
    (7.3,7.3,7.2,7.2,6.5,4.9,3.7,2.5,0.8,0.2,-0.6,-2.3,-2.7,-2.9,-2.5,-1.5,-0.9),
    (7.2,7.2,7.2,7.1,6.9,5.5,3.9,2.5,0.7,-0.2,-1.1,-2.7,-2.8,-2.9,-2.5,-1.5,-0.9),
    (7.1,7.1,7.1,7.0,7.0,5.8,3.9,2.5,0.7,-0.3,-1.3,-2.9,-2.9,-2.7,-1.9,-1.2,-0.7),
    (7.1,7.0,7.0,6.9,6.9,6.2,4.8,2.9,0.9,-0.1,-1.0,-2.4,-2.4,-2.2,-1.4,-0.9,-0.5),
    (7.9,6.9,6.8,6.8,6.7,6.5,5.3,3.4,1.4,0.4,-0.4,-1.4,-1.4,-1.3,-0.9,-0.4,-0.1),
    (8.1,6.8,6.7,6.7,6.6,6.6,6.0,4.4,2.6,2.0,1.4,0.6,0.6,0.6,-1.0,-1.0,-1.0),
    (9.3,6.6,6.6,6.5,6.5,6.4,6.2,4.8,3.5,3.1,1.1,-0.0,-0.0,-0.2,-0.9,-0.9,-1.0),
    (9.3,7.3,6.4,6.3,6.3,6.2,6.2,5.2,4.1,2.8,1.2,0.1,0.1,-0.1,-0.9,-0.9,-0.9),
    (10.4,7.5,6.2,6.2,6.1,6.0,6.0,5.1,3.2,2.4,1.2,0.2,0.2,-0.1,-0.9,-0.9,-0.9),
    (10.1,9.0,6.6,6.0,5.9,5.9,5.8,5.4,4.0,2.4,1.3,0.2,0.2,-0.1,-0.9,-0.9,-0.9),
)

ALU, ALU2, ALU3 = 0xb9bfc2, 0xadb4b8, 0xd2d6d7
ROOF, ROOF2, SEAM = 0x959ea3, 0x9fa8ac, 0x78828a
METAL, SEAM2, RIBBON = 0xd3d3ce, 0xb9bbb8, 0xe3e2dc      # satellite photo: pale folds, white ribbon
GRASS, DECKING, PAVING = 0x4e6632, 0x8b877e, 0xa09b8f
FRAME, DARK, STONE, STONE2 = 0x5c6970, 0x2b353b, 0x9d9a93, 0xb3b0a8
PANES = (0x4c6873, 0x55727b, 0x445d69, 0x5e7c82, 0x4e6b73)
TINT = (0x659693, 0x74a097, 0x54869d)
ROOM = (0x627d81, 0x6a827e, 0x5c7880)
WHITE, LAMP = 0xf6f7f4, 0xfff0d2


def ground(x, z):
    """Terrain under a point of the local frame."""
    wx, wz = C*x+S*z, C*z-S*x
    a = min(max((wx-GX)/10, 0), 15.999)
    b = min(max((wz-GZ)/10, 0), 19.999)
    i, j = int(a), int(b)
    a, b = a-i, b-j
    top = GRID[j][i]*(1-a)+GRID[j][i+1]*a
    low = GRID[j+1][i]*(1-a)+GRID[j+1][i+1]*a
    return top*(1-b)+low*b


def plan(px, pz):
    """OSM outline metres (from 37.4856 N, 127.1040 E) to the local frame."""
    dx, dz = px-45, pz-22
    return C*dx-S*dz, S*dx+C*dz


# Chunk 22,17 building 61, in the plan metres of plan().
OSM = ((15.1, -44), (46.8, -43.3), (47.4, -52.9), (45.8, -59.6), (10.9, -60.8), (3.1, -63), (-16, -63.1), (2, -13.1),
       (20.2, 28.6), (34.2, 59.8), (54, 89), (51.2, 99.1), (55.4, 108.4), (64.2, 103.7), (70.2, 102.3), (83.1, 95.7),
       (78.4, 86.4), (96.7, 72.8), (98.4, 65.2), (94.4, 57.5), (70, 10.8), (55, -16.1), (35, -6.6))


def lin(color, gain=1):
    out = []
    for shift in (16, 8, 0):
        v = ((color >> shift) & 255)/255
        out.append(min(1, gain*(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4)))
    return (*out, 1)


class Finish:
    def __init__(self, name, rough, metal, emission=None):
        self.name, self.rough, self.metal, self.emission = name, rough, metal, emission
        self.points, self.faces, self.colors = [], [], []

    def face(self, pts, color, out, gain=1):
        """A flat polygon turned so that its front looks towards `out`."""
        p = np.array(pts, float)
        n = np.cross(p[1]-p[0], p[2]-p[0])
        if len(p) > 3:
            n = n+np.cross(p[2]-p[0], p[3]-p[0])
        if np.dot(n, out) < 0:
            p = p[::-1]
        first = len(self.points)
        self.points.extend((x, -z, y) for x, y, z in p)
        self.faces.append(tuple(range(first, first+len(p))))
        self.colors.extend([lin(color, gain)]*len(p))

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for v, color in zip(attr.data, self.colors):
            v.color = color
        mat = bpy.data.materials.new(self.name)
        mat.use_backface_culling = True
        mat.use_nodes = True
        tree = mat.node_tree
        bsdf = tree.nodes.get('Principled BSDF')
        col = tree.nodes.new('ShaderNodeVertexColor')
        col.layer_name = attr.name
        tree.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Metallic'].default_value = self.metal
        bsdf.inputs['Roughness'].default_value = self.rough
        if self.emission:
            bsdf.inputs['Emission Color'].default_value = (*self.emission, 1)
            bsdf.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))


solid = Finish('AluminiumAndStone', .52, .22)
glass = Finish('HallGlazing', .18, .12)
warm = Finish('Night_Glow_Hall', .42, .08, (.62, .49, .32))
sign = Finish('Night_Glow_Sign', .38, .02, (.92, .94, .95))


def box(a, b, half, y0, y1, color, mat=solid, ends=True, top=True, bottom=True):
    """An upright-sided bar from a to b in plan, `half` metres to each side."""
    (ax, az), (bx, bz) = a, b
    d = math.hypot(bx-ax, bz-az)
    ux, uz = (bx-ax)/d, (bz-az)/d
    nx, nz = -uz*half, ux*half
    ya, yb = y0 if isinstance(y0, tuple) else (y0, y0)
    yc, yd = y1 if isinstance(y1, tuple) else (y1, y1)
    for s in (1, -1):
        mat.face([(ax+s*nx, ya, az+s*nz), (bx+s*nx, yb, bz+s*nz), (bx+s*nx, yd, bz+s*nz),
                  (ax+s*nx, yc, az+s*nz)], color, (s*nx, 0, s*nz), .93)
    if ends:
        for (x, z, lo, hi, k) in ((ax, az, ya, yc, -1), (bx, bz, yb, yd, 1)):
            mat.face([(x-nx, lo, z-nz), (x+nx, lo, z+nz), (x+nx, hi, z+nz), (x-nx, hi, z-nz)],
                     color, (k*ux, 0, k*uz), .86)
    corners = ((ax-nx, az-nz), (ax+nx, az+nz), (bx+nx, bz+nz), (bx-nx, bz-nz))
    if top:
        mat.face([(x, h, z) for (x, z), h in zip(corners, (yc, yc, yd, yd))], color, (0, 1, 0))
    if bottom:
        mat.face([(x, h, z) for (x, z), h in zip(corners, (ya, ya, yb, yb))], color, (0, -1, 0), .7)


def tube(a, b, r0, r1, color=ALU3, sides=8, cap=False):
    """A tapered round steel member."""
    a, b = np.array(a, float), np.array(b, float)
    d = (b-a)/np.linalg.norm(b-a)
    u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0))
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    ring = [math.cos(math.tau*i/sides)*u+math.sin(math.tau*i/sides)*v for i in range(sides+1)]
    for i in range(sides):
        solid.face([a+ring[i]*r0, a+ring[i+1]*r0, b+ring[i+1]*r1, b+ring[i]*r1], color,
                   ring[i]+ring[i+1], .82+.18*max(0, (ring[i]+ring[i+1])[1]/2+.6))
    if cap:
        solid.face([b+q*r1 for q in ring[:-1]], color, d)


# ---- one roof over everything ------------------------------------------------
def curve(keys, t):
    """Smooth interpolation through (position, value) keys."""
    xs, ys = zip(*keys)
    if t <= xs[0]:
        return ys[0]
    if t >= xs[-1]:
        return ys[-1]
    i = next(k for k in range(len(xs)-1) if t <= xs[k+1])
    def slope(k):
        lo, hi = max(k-1, 0), min(k+1, len(xs)-1)
        return (ys[hi]-ys[lo])/(xs[hi]-xs[lo])
    h = xs[i+1]-xs[i]
    s = (t-xs[i])/h
    return ((2*s**3-3*s**2+1)*ys[i]+(s**3-2*s**2+s)*h*slope(i)
            + (3*s**2-2*s**3)*ys[i+1]+(s**3-s**2)*h*slope(i+1))


# Outline corners in the frame: west eave, tail and main east eave.
WEST = [(-103.7, -13.6), (-51.2, -21.3), (-31.2, -23.1), (-5.9, -25.0), (28.2, -27.4), (63.3, -23.8)]
TAIL_E, MAIN_E, NOTCH = 4.7, 26.9, -29.3
RISE = [(-104, 11.6), (-75, 11.7), (-45, 13.1), (-15, 15.5), (12, 17.5), (32, 18.4), (52, 17.9), (72, 16.2)]


def west(z):
    return curve(WEST, z)


STEP = 4.5                                   # the lawn ends and the folded metal roof begins
FOLDS = 10                                   # facets across the metal roof, five ridges


def level(x, z):
    """Deck and valley height, without the folds."""
    if z <= STEP:
        t = min(1, max(0, (z+60)/40))
        return curve(RISE, z)-.2-1.3*t*t*(3-2*t)
    return curve(RISE, z)-.75-1.2*(max(0, x+15)/42)**1.35


def roof(x, z):
    if z <= STEP:
        return level(x, z)
    f = (x-west(z))/(east(z)-west(z))*FOLDS
    return level(x, z)+1.3*(1-abs(f % 2-1))


def east(z):
    return MAIN_E-max(0, z-54.7)*.2


def roof_grid():
    """Three sheets: the northern tail, the flat decks and the folded metal roof."""
    cuts = (0, .085, .24, .42, .6, .8, .94, 1)
    tail, deck, fold = [], [], []
    n = 30
    for i in range(n+1):
        row = []
        for t in cuts:
            z0 = -103.7+9.0*t
            z = z0+(NOTCH-z0)*i/n
            row.append((west(z)+(TAIL_E-west(z))*t, z))
        tail.append(row)
    n = 16
    for i in range(n+1):
        z = NOTCH+(STEP-NOTCH)*i/n
        deck.append([(west(z)+(TAIL_E-west(z))*t, z) for t in cuts]
                    + [(TAIL_E+(MAIN_E-TAIL_E)*t, z) for t in (.3, .62, .9, 1)])
    n = 14
    for i in range(n+1):
        row = []
        for k in range(FOLDS+1):
            end = 65.6+(3.4 if k % 2 else 0)                 # serrated south eave
            z = STEP+.02+(end-STEP-.02)*i/n
            row.append((west(z)+(east(z)-west(z))*k/FOLDS, z))
        fold.append(row)
    return tail, deck, fold


TAIL, DECK, FOLD = roof_grid()
EDGE = ([r[0] for r in TAIL]+[r[0] for r in DECK[1:]]+[r[0] for r in FOLD]+FOLD[-1][1:]
        + [r[-1] for r in FOLD[-2::-1]]+[r[-1] for r in DECK[::-1]]+DECK[0][-2:6:-1]
        + [r[-1] for r in TAIL[-2::-1]]+TAIL[0][-2:0:-1])
OUTLINE = Polygon(EDGE)


def hall_walls():
    """Glass line, set back from the eaves. Seen from outside, left to right."""
    back = lambda z: (west(z)+6.6, z)
    stops = [-72, -51.2, -31.2, -5.9, 28.2, 58.6]
    line = [back(z) for z in stops]
    return line, [(22.2, 60.4), (24.2, 52.6), (24.2, -26.4), (2.4, -26.4), (2.4, -72)]


LINE, REST = hall_walls()
HALL = Polygon(LINE+REST)


def soffit(x, z):
    d = OUTLINE.exterior.distance(Point(x, z))
    t = min(1, d/5)
    return level(x, z)-.42-1.0*t*t*(3-2*t)


LAWN_N, KERB = -57, .75                      # north end of the lawn, parapet above the decks


def riser(a, b, lo, hi, color, out):
    """Upright face between two plan points; lo and hi are height functions."""
    solid.face([(a[0], lo(*a), a[1]), (b[0], lo(*b), b[1]), (b[0], hi(*b), b[1]), (a[0], hi(*a), a[1])], color, out)


def make_roof():
    core = HALL.buffer(-.4)
    kerb = lambda x, z: level(x, z)+KERB
    for name, rows in (('tail', TAIL), ('deck', DECK), ('fold', FOLD)):
        for i in range(len(rows)-1):
            for j in range(len(rows[0])-1):
                q = [rows[i][j], rows[i][j+1], rows[i+1][j+1], rows[i+1][j]]
                z = q[0][1]
                if name == 'fold':
                    # Folded plates of pale metal with standing seams down the slopes.
                    # Heights come from the fold number, never from the wrapped remainder.
                    up = [level(x, zz)+(1.3 if k % 2 else 0) for (x, zz), k in zip(q, (j, j+1, j+1, j))]
                    top = [(x, y, zz) for (x, zz), y in zip(q, up)]
                    solid.face(top, METAL, (0, 1, 0), (.97 if j % 2 else 1)-.025*(i % 2))
                    a, b = np.array(top[0]), np.array(top[1])
                    lift, w = np.array((0, .07, 0)), np.array((0, 0, .06))
                    solid.face([a-w, b-w, b+lift, a+lift], SEAM2, (0, 1, -1))
                    solid.face([a+lift, b+lift, b+w, a+w], SEAM2, (0, 1, 1), .85)
                elif j == 0:
                    # The broad white parapet that runs the whole plaza side.
                    solid.face([(x, kerb(x, zz), zz) for x, zz in q], RIBBON, (0, 1, 0), .98+.02*(i % 2))
                    riser(rows[i][1], rows[i+1][1], level, kerb, RIBBON, (1, 0, 0))
                else:
                    drop = .55 if name == 'deck' and j > 6 else 0
                    green = j <= 6 and q[2][1] > LAWN_N
                    shade = .94+.04*((i*5+j*3) % 4)
                    solid.face([(x, level(x, zz)-drop, zz) for x, zz in q],
                               GRASS if green else DECKING, (0, 1, 0), shade)
                if not all(core.contains(Point(p)) for p in q):
                    solid.face([(x, soffit(x, zz), zz) for x, zz in q], ALU3, (0, -1, 0), .80+.04*(i % 2))
    # Fascia, and the upstand with its coping where a deck lies behind it.
    n = len(EDGE)
    for i in range(n):
        a, b = EDGE[i], EDGE[(i+1) % n]
        out = (-(b[1]-a[1]), 0, b[0]-a[0])
        size = math.hypot(out[0], out[2])
        if size < .005:
            continue
        mid = ((a[0]+b[0])/2+.02/size*out[0], (a[1]+b[1])/2+.02/size*out[2])
        if OUTLINE.contains(Point(mid)):
            out = (-out[0], 0, -out[2])
        flat = max(a[1], b[1]) <= STEP+.001
        hi = kerb if flat else (lambda x, z: roof(x, z)+.10)
        solid.face([(a[0], soffit(*a), a[1]), (b[0], soffit(*b), b[1]), (b[0], hi(*b), b[1]), (a[0], hi(*a), a[1])],
                   RIBBON, out)
        k = (.42 if flat else .35)/size
        c, d = (a[0]-out[0]*k, a[1]-out[2]*k), (b[0]-out[0]*k, b[1]-out[2]*k)
        if flat and a[0] < TAIL_E-5 and abs(out[0]) > abs(out[2]):
            continue                                       # the ribbon already covers this edge
        if flat:
            solid.face([(p[0], kerb(*p), p[1]) for p in (a, b, d, c)], RIBBON, (0, 1, 0))
            riser(c, d, lambda x, z: level(x, z)-.55, kerb, ALU2, (-out[0], 0, -out[2]))
        else:
            solid.face([(a[0], hi(*a), a[1]), (b[0], hi(*b), b[1]), (d[0], roof(*d)+.03, d[1]), (c[0], roof(*c)+.03, c[1])],
                       ALU2, (0, 1, 0))
    # Gable of the folds above the decks, and the walls between lawn, plant roof and tail.
    for j in range(FOLDS):
        a, b = FOLD[0][j], FOLD[0][j+1]
        ya, yb = (level(*p)+(1.3 if k % 2 else 0)+.06 for p, k in ((a, j), (b, j+1)))
        solid.face([(a[0], level(a[0], STEP)-.6, STEP), (b[0], level(b[0], STEP)-.6, STEP), (b[0], yb, STEP), (a[0], ya, STEP)],
                   RIBBON, (0, 0, -1), .9)
        # The same step seen from below, where the two soffits part.
        solid.face([(a[0], soffit(a[0], STEP), STEP+.01), (b[0], soffit(b[0], STEP), STEP+.01),
                    (b[0], soffit(b[0], STEP+.02)+.1, STEP+.01), (a[0], soffit(a[0], STEP+.02)+.1, STEP+.01)],
                   RIBBON, (0, 0, 1), .8)
    for r, t in zip(DECK, DECK[1:]):
        a, b = r[7], t[7]
        for x, side in ((-.2, -1), (.2, 1)):
            p, q = (a[0]+x, a[1]), (b[0]+x, b[1])
            riser(p, q, lambda x, z: level(x, z)-.55, kerb, RIBBON if side > 0 else ALU2, (side, 0, 0))
        solid.face([(a[0]-.2, kerb(*a), a[1]), (b[0]-.2, kerb(*b), b[1]), (b[0]+.2, kerb(*b), b[1]), (a[0]+.2, kerb(*a), a[1])],
                   RIBBON, (0, 1, 0))
    lay = lambda a, b, half, h0, h1, color: box(a, b, half, tuple(level(*p)+h0 for p in (a, b)),
                                                tuple(level(*p)+h1 for p in (a, b)), color, bottom=False)
    lay((west(LAWN_N)+2.4, LAWN_N), (TAIL_E-.45, LAWN_N), .16, -.1, .5, RIBBON)
    # The lawn: one straight path with three planted mounds beside it.
    path = [(-9.6+.1*k*.4, -46.5+5.3*k) for k in range(9)]
    for a, b in zip(path, path[1:]):
        lay(a, b, .55, -.05, .07, PAVING)
    lay(path[-1], (-1.5, path[-1][1]), .55, -.05, .075, PAVING)
    for x, z in ((-6.6, -36), (-6.4, -20.6), (-5.9, -5.6)):
        y = level(x, z)
        shrub((x, y-.2, z), 1.9, .75, 0x6f7a44)
        shrub((x, y+.5, z), 1.05, 2.1, 0x3f5a2c)
    # Plant yard on the tail and the low plant roof beside the lawn.
    y = lambda x, z: level(x, z)
    for x, z, w, d, h in ((-9.4, -66.4, 1.5, 2.6, 1.7), (-5.6, -66.2, 1.3, 2.2, 1.4), (-9.2, -61.6, 1.2, 1.7, 1.2),
                          (-1.6, -64.8, 1.4, 3.6, 2.1)):
        box((x, z-d), (x, z+d), w, y(x, z)-.1, y(x, z)+h, ALU2, bottom=False)
        box((x, z-d*.8), (x, z+d*.8), w*.62, y(x, z)+h, y(x, z)+h+.14, DARK, bottom=False)
    for x, z, w, d, h in ((9.4, -24.6, 1.6, 2.0, 1.0), (15.2, -24.4, 2.2, 1.6, .8), (21.4, -8.2, 1.1, 2.6, .9)):
        box((x, z-d), (x, z+d), w, y(x, z)-.6, y(x, z)-.5+h, ALU2, bottom=False)
        box((x, z-d*.8), (x, z+d*.8), w*.7, y(x, z)-.5+h, y(x, z)-.38+h, DARK, bottom=False)
    lay((5.0, -18.6), (26.4, -18.6), .15, -.6, .2, RIBBON)


def shrub(at, r, h, color):
    """A low faceted dome."""
    x, y, z = at
    ring = lambda k, t: (x+r*t*math.cos(math.tau*k/7), z+r*t*math.sin(math.tau*k/7))
    for k in range(7):
        a, b, c, d = ring(k, 1), ring(k+1, 1), ring(k+1, .72), ring(k, .72)
        out = (a[0]+b[0]-2*x, .6, a[1]+b[1]-2*z)
        solid.face([(a[0], y, a[1]), (b[0], y, b[1]), (c[0], y+h*.62, c[1]), (d[0], y+h*.62, d[1])], color, out, .85+.05*(k % 3))
        solid.face([(d[0], y+h*.62, d[1]), (c[0], y+h*.62, c[1]), (x, y+h, z)], color, (0, 1, 0), 1+.05*(k % 2))


# ---- walls ---------------------------------------------------------------------
class Wall:
    def __init__(self, a, b):
        self.a, self.b = a, b
        self.n = math.hypot(b[0]-a[0], b[1]-a[1])
        self.d = ((b[0]-a[0])/self.n, (b[1]-a[1])/self.n)
        self.o = (-self.d[1], self.d[0])        # outward

    def __call__(self, u, y, w=0):
        return (self.a[0]+self.d[0]*u+self.o[0]*w, y, self.a[1]+self.d[1]*u+self.o[1]*w)

    def xz(self, u, w=0):
        p = self(u, 0, w)
        return p[0], p[2]

    def panel(self, mat, l, r, y0, y1, w, color, gain=1):
        lo = y0 if isinstance(y0, tuple) else (y0, y0)
        hi = y1 if isinstance(y1, tuple) else (y1, y1)
        mat.face([self(l, lo[0], w), self(r, lo[1], w), self(r, hi[1], w), self(l, hi[0], w)],
                 color, (self.o[0], 0, self.o[1]), gain)

    def bar(self, l, r, y0, y1, w0, w1, color, mat=solid, ends=True, top=True, bottom=True):
        """A projecting bar with no hidden back face."""
        self.panel(mat, l, r, y0, y1, w1, color)
        side = (self.d[0], 0, self.d[1])
        if ends:
            for u, k in ((l, -1), (r, 1)):
                mat.face([self(u, y0, w0), self(u, y0, w1), self(u, y1, w1), self(u, y1, w0)], color,
                         (k*side[0], 0, k*side[2]), .84)
        if top:
            mat.face([self(l, y1, w0), self(r, y1, w0), self(r, y1, w1), self(l, y1, w1)], color, (0, 1, 0))
        if bottom:
            mat.face([self(l, y0, w0), self(r, y0, w0), self(r, y0, w1), self(l, y0, w1)], color, (0, -1, 0), .7)

    def fin(self, u, half, y0, y1, w0, w1, color):
        """A mullion: front and two cheeks."""
        self.panel(solid, u-half, u+half, y0, y1, w1, color)
        for k in (-1, 1):
            solid.face([self(u+k*half, y0, w0), self(u+k*half, y0, w1), self(u+k*half, y1, w1), self(u+k*half, y1, w0)],
                       color, (k*self.d[0], 0, k*self.d[1]), .8)


ROWS = [-2.6+2.3*i for i in range(10)]         # storeys of 4.6 m, halved
rng = random.Random(1604)


def drops(wall, l, r, top, count, base):
    """Water drops scattered over the aluminium, glass discs and shallow bosses."""
    placed = []
    for _ in range(count*12):
        if len(placed) >= count:
            break
        s = rng.choice((.24, .3, .36, .46, .6, .82))
        u = rng.uniform(l+s+.15, r-s-.15)
        y = rng.uniform(base(u)+s+.5, top(u)-s-.35)
        if any(math.hypot(u-a, y-b) < s+c+.16 for a, b, c in placed):
            continue
        placed.append((u, y, s))
        n = 12 if s > .5 else 8
        kind = rng.random()
        mat, color = ((glass, TINT[len(placed) % 3]) if kind < .58 else
                      (warm, ROOM[1]) if kind < .74 else (solid, 0xaab4b9))
        ring = [(u+s*math.cos(math.tau*k/n), y+s*math.sin(math.tau*k/n)) for k in range(n)]
        mat.face([wall(a, b, .13) for a, b in ring], color, (wall.o[0], 0, wall.o[1]))


def facade(wall, bay=1.75, doors=(), clad=(), cap=None, count=0):
    """Curtain wall from the sloping ground up to the soffit."""
    n = max(1, round(wall.n/bay))
    w = wall.n/n
    top = cap or (lambda u: soffit(*wall.xz(u))+.12)
    g = lambda u: ground(*wall.xz(u, .3))
    lows = []
    for i in range(n):
        l, r = i*w, (i+1)*w
        mid = (l+r)/2
        low = max(g(l), g(r), g(mid))
        entry = any(a <= mid <= b for a, b in doors)
        panel = any(a <= mid <= b for a, b in clad)
        base = next(y for y in ROWS if y >= low+.18)
        if entry:
            base = low+.02
        lows.append(base)
        bottom = min(g(l), g(r))-.7
        # Granite plinth, stepped with the storey grid where the plaza climbs.
        wall.panel(solid, l, r, bottom, base, .16, STONE if i % 3 else STONE2, .96)
        if base-low < 9:
            solid.face([wall(l, base, .16), wall(r, base, .16), wall(r, base, 0), wall(l, base, 0)], STONE2, (0, 1, 0))
        if entry:
            continue
        ys = [base]+[y for y in ROWS if y > base+.3 and y < min(top(l), top(r))-.35]
        for k, y in enumerate(ys):
            last = k == len(ys)-1
            hi = (top(l), top(r)) if last else (ys[k+1], ys[k+1])
            row = round((y+2.6)/2.3)
            if panel:
                shade = .95+.05*((i*5+row*3) % 3)
                wall.panel(solid, l+.02, r-.02, y+.02, hi if last else (hi[0]-.02, hi[1]-.02), .09, ALU if (i+row) % 4 else ALU2, shade)
                continue
            seed = (i*11+row*7+(i//4)*5) % 23
            if row % 2 == 0 and k:
                color, mat = PANES[2], glass            # spandrel in front of the floor slab
            elif seed in (3, 9, 14, 20):
                color, mat = TINT[seed % 3], glass
            elif (k <= 1 and (i//3+row) % 5 != 2) or (k > 1 and (i//4*7+row) % 9 == 1):
                color, mat = ROOM[seed % 3], warm       # lit concourse, a few lit bays above
            else:
                color, mat = PANES[seed % 5], glass
            wall.panel(mat, l, r, y, hi, 0, color, .86+.05*min(row, 5))
            if mat is warm and seed % 3 == 0 and not last:
                wall.panel(glass, l+.05, r-.05, y+1.35, hi[0]-.05, .012, PANES[seed % 5])   # blind
        if panel:
            wall.panel(solid, l, r, base, (top(l), top(r)), .055, FRAME)
        else:
            wall.fin(l, .035, base, top(l), 0, .16, FRAME)
    # Transoms run through, deeper at each floor.
    runs = []
    for i in range(n):
        mid = (i+.5)*w
        shut = any(a <= mid <= b for a, b in tuple(doors)+tuple(clad))
        if shut:
            continue
        if runs and runs[-1][1] == i:
            runs[-1][1] = i+1
        else:
            runs.append([i, i+1])
    for a, b in runs:
        for k, y in enumerate(ROWS):
            free = [i for i in range(a, b) if lows[i] <= y+.01 and min(top(i*w), top((i+1)*w)) > y+.35]
            if not free:
                continue
            l, r = free[0]*w, (free[-1]+1)*w
            if k % 2 == 0:
                wall.bar(l, r, y-.13, y+.13, 0, .30, ALU2, ends=False)
            else:
                wall.bar(l, r, y-.035, y+.035, 0, .12, FRAME, ends=False)
    for a, b in clad:
        drops(wall, a, min(b, wall.n), top, count, lambda u: max(lows[min(n-1, max(0, int(u/w+d)))] for d in (-.5, 0, .5)))
    return lows


def doorway(wall, l, r, floor, big=True):
    """Recessed bank of automatic doors under a projecting glass canopy."""
    y = floor
    head = y+3.1
    deep = -1.7
    full = lambda u: soffit(*wall.xz(u))+.12
    # Reveal: threshold, soffit and returns.
    solid.face([wall(l, y, .9), wall(r, y, .9), wall(r, y, deep), wall(l, y, deep)], STONE2, (0, 1, 0))
    lo = min(ground(*wall.xz(u, 1.6)) for u in (l, r))
    # The landing ends in granite steps wherever the forecourt falls away.
    for k in range(max(1, min(7, math.ceil((y-lo)/.16)))):
        d, h = .9+.32*k, y-.16*k
        if k:
            solid.face([wall(l, h, d-.32), wall(r, h, d-.32), wall(r, h, d), wall(l, h, d)], STONE2, (0, 1, 0), .97)
        foot = h-.16 if k+1 < math.ceil((y-lo)/.16) and k < 6 else lo-.8
        wall.panel(solid, l, r, foot, h, d, STONE, .85)
        for u, q in ((l, -1), (r, 1)):
            solid.face([wall(u, lo-.8, d-.32 if k else 0), wall(u, lo-.8, d), wall(u, h, d), wall(u, h, d-.32 if k else 0)],
                       STONE, (q*wall.d[0], 0, q*wall.d[1]), .8)
    solid.face([wall(l, head, .1), wall(r, head, .1), wall(r, head, deep), wall(l, head, deep)], ALU3, (0, -1, 0), .8)
    for u, k in ((l, 1), (r, -1)):
        solid.face([wall(u, y, deep), wall(u, y, .1), wall(u, head, .1), wall(u, head, deep)], ALU,
                   (k*wall.d[0], 0, k*wall.d[1]), .85)
    n = max(4, 2*round((r-l)/2.5))
    w = (r-l)/n
    for i in range(n):
        a, b = l+i*w, l+(i+1)*w
        wall.panel(warm if i % 4 in (1, 2) else glass, a, b, y+.08, y+2.45, deep, ROOM[i % 3] if i % 4 in (1, 2) else PANES[3])
        wall.panel(warm, a, b, y+2.5, head, deep, LAMP, .8)
        wall.fin(a, .05, y+.04, head, deep, deep+.1, FRAME)
        wall.panel(solid, a+.05, b-.05, y+1.02, y+1.12, deep+.03, WHITE)       # safety band
        if i % 2:
            wall.fin(a-.12, .02, y+.8, y+1.6, deep+.03, deep+.09, ALU3)
            wall.fin(a+.12, .02, y+.8, y+1.6, deep+.03, deep+.09, ALU3)
    wall.bar(l, r, y+2.42, y+2.54, deep, deep+.16, FRAME, ends=False)
    for a in range(1, int((r-l)/2.4)):
        u = l+a*(r-l)/int((r-l)/2.4)
        warm.face([wall(u-.35, head-.01, -.9), wall(u+.35, head-.01, -.9), wall(u+.35, head-.01, -.55), wall(u-.35, head-.01, -.55)],
                  LAMP, (0, -1, 0))
    # Portal frame and the glass above it.
    for u in (l, r):
        wall.bar(u-.28, u+.28, ground(*wall.xz(u, .5))-.6, head+1.25, 0, .55, ALU3, bottom=False)
    wall.bar(l-.28, r+.28, head, head+1.25, 0, .55, ALU3)
    rows = [head+1.25]+[k for k in ROWS if k > head+1.7 and k < min(full(l), full(r))-.35]
    m = round((r-l)/1.75)
    for i in range(m):
        a, b = l+(r-l)*i/m, l+(r-l)*(i+1)/m
        for j, k in enumerate(rows):
            hi = (full(a), full(b)) if j == len(rows)-1 else rows[j+1]
            s = (i*5+j*3) % 7
            wall.panel(warm if s in (1, 4) else glass, a, b, k, hi, 0, ROOM[s % 3] if s in (1, 4) else PANES[s % 5])
        wall.fin(a, .035, rows[0], full(a), 0, .16, FRAME)
    for k in rows[1:]:
        wall.bar(l, r, k-.05, k+.05, 0, .16, ALU2, ends=False)
    # Canopy: tapered steel arms, glass above, lamps below.
    reach = 4.4 if big else 3.0
    low, high = head+.55, head+.80
    wall.bar(l-1.1, r+1.1, low, high, reach-.18, reach, ALU3)
    k = round((r-l+2.2)/2.5)
    for i in range(k+1):
        u = l-1.1+(r-l+2.2)*i/k
        a, b = wall.xz(u, .5), wall.xz(u, reach-.1)
        box(a, b, .055, (low-.10, low+.06), (high, high-.04), ALU, ends=False)
        if i < k:
            v = l-1.1+(r-l+2.2)*(i+1)/k
            for up, yy in ((1, high+.03), (-1, high+.005)):
                glass.face([wall(u+.06, yy, .5), wall(v-.06, yy, .5), wall(v-.06, yy, reach-.1), wall(u+.06, yy, reach-.1)],
                           0x7fa6aa, (0, up, 0))
            c = (u+v)/2
            warm.face([wall(c-.45, low+.12, 1.6), wall(c+.45, low+.12, 1.6), wall(c+.45, low+.12, 1.78), wall(c-.45, low+.12, 1.78)],
                      LAMP, (0, -1, 0))
            wall.bar(c-.5, c+.5, low+.125, high, 1.5, 1.88, ALU2, bottom=False)


# ---- lettering ------------------------------------------------------------------
# Strokes in a unit square, drawn for this sign: (x0, y0, x1, y1).
SU = [(.50, .98, .47, .80), (.47, .80, .16, .55), (.50, .82, .86, .55), (.03, .40, .97, .40), (.50, .40, .50, .0)]
SEO = [(.32, .92, .29, .66), (.29, .66, .03, .28), (.31, .68, .58, .32), (.55, .60, .84, .60), (.84, 1., .84, .0)]
YEOK = [(.52, .84, .84, .84), (.52, .62, .84, .62), (.84, 1., .84, .42), (.17, .32, .84, .32), (.84, .32, .84, .0)]


def korean(wall, u, y, size, depth, color, mat, base):
    """수서역 as cut letters with returns, left edge u, foot y."""
    t = .062
    for k, strokes in enumerate((SU, SEO, YEOK)):
        at = u+k*size*1.14
        quads = []
        for x0, y0, x1, y1 in strokes:
            dx, dy = x1-x0, y1-y0
            q = math.hypot(dx, dy)
            nx, ny, ex, ey = -dy/q*t, dx/q*t, dx/q*t*.9, dy/q*t*.9
            quads.append([(x0-ex+nx, y0-ey+ny), (x0-ex-nx, y0-ey-ny), (x1+ex-nx, y1+ey-ny), (x1+ex+nx, y1+ey+ny)])
        if k == 2:                                  # the round initial
            ring = [(.27+.235*math.cos(math.tau*i/14), .73+.235*math.sin(math.tau*i/14)) for i in range(14)]
            core = [(.27+.12*math.cos(math.tau*i/14), .73+.12*math.sin(math.tau*i/14)) for i in range(14)]
            quads += [[ring[i], ring[(i+1) % 14], core[(i+1) % 14], core[i]] for i in range(14)]
        for j, q in enumerate(quads):
            w = depth+.004*(j % 5)                  # crossing strokes never share a plane
            mat.face([wall(at+a*size, y+b*size, w) for a, b in q], color, (wall.o[0], 0, wall.o[1]))
            m = np.mean(q, axis=0)
            for i in range(4):
                a, b = q[i], q[(i+1) % 4]
                if len(quads) > 9 and j > 4 and i in (1, 3):
                    continue
                nn = np.array((b[1]-a[1], a[0]-b[0]))
                if np.dot(nn, (np.array(a)+b)/2-m) < 0:
                    nn = -nn
                solid.face([wall(at+a[0]*size, y+a[1]*size, base), wall(at+b[0]*size, y+b[1]*size, base),
                            wall(at+b[0]*size, y+b[1]*size, w), wall(at+a[0]*size, y+a[1]*size, w)], ALU2,
                           (nn[0]*wall.d[0], nn[1], nn[0]*wall.d[1]), .8)


def latin(wall, text, u, y, height, depth, color, mat):
    data = bpy.data.curves.new('Sign', 'FONT')         # Blender's bundled font
    data.body, data.fill_mode, data.resolution_u = text, 'FRONT', 1
    data.space_character = 1.12
    obj = bpy.data.objects.new('Sign', data)
    bpy.context.collection.objects.link(obj)
    ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ev.to_mesh()
    mesh.calc_loop_triangles()
    pts = [(v.co.x, v.co.y) for v in mesh.vertices]
    k = height/.72
    for tri in mesh.loop_triangles:
        mat.face([wall(u+pts[i][0]*k, y+pts[i][1]*k, depth) for i in tri.vertices], color, (wall.o[0], 0, wall.o[1]))
    ev.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)


def nameplate(wall, u, y, size, w0):
    """Dark board across the glazing with the station name on it."""
    width = size*4.35
    wall.bar(u, u+width, y, y+size*1.95, .16, w0, DARK)
    korean(wall, u+size*.55, y+size*.66, size, w0+.16, WHITE, sign, w0)
    latin(wall, 'Suseo Station', u+size*.58, y+size*.24, size*.25, w0+.03, WHITE, sign)


# ---- forecourt --------------------------------------------------------------------
def column(x, z, spread=2.1, axis='x', height=None):
    """Tapered trunk that forks to the soffit."""
    g = ground(x, z)
    top = soffit(x, z)+.15
    fork = g+(top-g)*.66
    box((x, z-.48), (x, z+.48), .48, g-.6, g+.34, STONE2, bottom=False)
    tube((x, g+.3, z), (x, fork, z), .34, .25, ALU3, 8)
    for k in (-1, 1):
        ex, ez = (x+k*spread, z) if axis == 'x' else (x, z+k*spread)
        tube((x, fork-.12, z), (ex, soffit(ex, ez)+.1, ez), .22, .13, ALU3, 6)


def shelter(a, b, bays, half, height, seats=False):
    """Free-standing drop-off canopy that steps with the ground."""
    dx, dz = b[0]-a[0], b[1]-a[1]
    q = math.hypot(dx, dz)
    ux, uz = dx/q, dz/q
    at = lambda i, w=0: (a[0]+dx*i/bays-uz*w, a[1]+dz*i/bays+ux*w)
    tops = [ground(*at(i))+height for i in range(bays+1)]
    fit = lambda i: tops[0]+(tops[-1]-tops[0])*i/bays
    lift = max(0, max(ground(*at(i, w))+height-.45-fit(i) for i in range(bays+1) for w in (-half, half)))
    y = lambda i: fit(i)+lift
    for i in range(bays+1):
        p = at(i, half*.55)
        g = ground(*p)
        tube((p[0], g-.5, p[1]), (p[0], y(i)-.1, p[1]), .11, .09, ALU3, 6)
        box(at(i, -half), at(i, half), .06, (y(i)+.18, y(i)-.12), (y(i)+.34, y(i)+.06), ALU)
    slope = lambda w: .20-.14*(w+half)/(2*half)*2
    for i in range(bays):
        q = [at(i, -half), at(i+1, -half), at(i+1, half), at(i, half)]
        ys = [y(i)+.36, y(i+1)+.36, y(i+1)+.08, y(i)+.08]
        for up, k in ((1, .02), (-1, 0)):
            glass.face([(p[0], h+k, p[1]) for p, h in zip(q, ys)], 0x7fa6aa, (0, up, 0))
        m = at(i+.5, half*.2)
        e = .55
        warm.face([(m[0]-ux*e, y(i+.5)+.02, m[1]-uz*e), (m[0]+ux*e, y(i+.5)+.02, m[1]+uz*e),
                   (m[0]+ux*e-uz*.14, y(i+.5)+.02, m[1]+uz*e+ux*.14), (m[0]-ux*e-uz*.14, y(i+.5)+.02, m[1]-uz*e+ux*.14)],
                  LAMP, (0, -1, 0))
        solid.face([(m[0]-ux*e, y(i+.5)+.06, m[1]-uz*e), (m[0]+ux*e, y(i+.5)+.06, m[1]+uz*e),
                    (m[0]+ux*e-uz*.14, y(i+.5)+.06, m[1]+uz*e+ux*.14), (m[0]-ux*e-uz*.14, y(i+.5)+.06, m[1]-uz*e+ux*.14)],
                   ALU2, (0, 1, 0))
    for w, hh in ((-half, .34), (half, .06)):
        box(at(0, w), at(bays, w), .07, (y(0)+hh-.2, y(bays)+hh-.2), (y(0)+hh+.05, y(bays)+hh+.05), ALU3)
    # Flush paving with a kerb line on the carriageway side.
    return [at(i, half*.55) for i in range(bays+1)]


def flat_house(corners, top, over, sill=None, doors=None):
    """Small glazed pavilion with a flat metal roof."""
    n = len(corners)
    for i in range(n):
        w = Wall(corners[i], corners[(i+1) % n])
        facade(w, 1.8, cap=lambda u: top)
    ring = list(Polygon(corners).buffer(over, join_style=2).exterior.coords)[:-1]
    solid.face([(x, top+.42, z) for x, z in ring], ROOF2, (0, 1, 0))
    solid.face([(x, top, z) for x, z in ring], ALU3, (0, -1, 0), .8)
    cx, cz = np.mean(ring, axis=0)
    for i in range(len(ring)):
        a, b = ring[i], ring[(i+1) % len(ring)]
        o = (-(b[1]-a[1]), 0, b[0]-a[0])
        if o[0]*((a[0]+b[0])/2-cx)+o[2]*((a[1]+b[1])/2-cz) < 0:
            o = (-o[0], 0, -o[2])
        solid.face([(a[0], top, a[1]), (b[0], top, b[1]), (b[0], top+.42, b[1]), (a[0], top+.42, a[1])], ALU3, o)


COLUMNS, POSTS = [], []


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    make_roof()
    walls = [Wall(LINE[i], LINE[i+1]) for i in range(len(LINE)-1)]
    ring = LINE+REST
    rest = [Wall(ring[i], ring[(i+1) % len(ring)]) for i in range(len(LINE)-1, len(ring))]
    # Plaza side, north to south.
    main = walls[3]                                     # z -5.9 to 28.2
    second = walls[2]
    facade(walls[0], clad=((0, 9.0),), count=26)
    facade(second)
    facade(walls[1])
    floor = lambda w, l, r: max(ground(*w.xz(u, k)) for u in (l, (l+r)/2, r) for k in (0, .9))+.05
    l, r = 6.0, 19.5
    y = floor(main, l, r)
    facade(main, main.n/20, doors=((l, r),))
    n = main.n/20
    l, r = round(l/n)*n, round(r/n)*n
    doorway(main, l, r, y)
    nameplate(main, r-9.3, 9.45, 2.05, .42)
    facade(walls[4], clad=((3.4, 99),), count=62)
    # South end, lower forecourt and the north return.
    facade(rest[0], clad=((12, 34),), count=52)
    facade(rest[1])
    east = rest[2]
    a, b = 21.0, 31.5
    n = east.n/round(east.n/1.9)
    a, b = round(a/n)*n, round(b/n)*n
    facade(east, n, doors=((a, b),), clad=((56, 72),), count=34)
    doorway(east, a, b, floor(east, a, b), False)
    nameplate(east, a+1.2, 6.6, 1.6, .42)
    for w in rest[3:]:
        facade(w)
    # Fork columns under the plaza eave, below the tail and round the south end.
    for z in (-64, -50, -36, -22, -8, 20, 34, 48, 59):
        COLUMNS.append((west(z)+2.6, z, 'z'))
    for x, z in ((-14.0, -92), (-4.5, -90), (-13.6, -80), (-1.5, -79)):
        COLUMNS.append((x, z, 'x'))
    for x, z in ((-8, 63.2), (6, 64.2)):
        COLUMNS.append((x, z, 'x'))
    for x, z, axis in COLUMNS:
        column(x, z, axis=axis)
    # Downlights in the deep eaves.
    for z in np.arange(-98, 60, 5.2):
        for d in (1.5, 4.6):
            x = west(z)+d
            y = soffit(x, z)-.03
            warm.face([(x-.2, soffit(x-.2, z-.2)-.03, z-.2), (x+.2, soffit(x+.2, z-.2)-.03, z-.2),
                       (x+.2, soffit(x+.2, z+.2)-.03, z+.2), (x-.2, soffit(x-.2, z+.2)-.03, z+.2)], LAMP, (0, -1, 0))
    # Taxi and drop-off shelter beside the access road.
    POSTS.extend(shelter(plan(10.2, 37.2), plan(27.1, 74.2), 8, 1.5, 3.0))
    # North car park link: a flat canopy on posts with a glazed lobby.
    pts = [plan(*p) for p in ((12.4, -59.6), (45.2, -58.6), (46.2, -44.6), (14.2, -45.6))]
    g = max(ground(*p) for p in pts)
    lobby = [plan(*p) for p in ((36.5, -56), (43, -55.8), (43.4, -47.5), (36.9, -47.7))]
    flat_house(lobby, g+3.5, .02)
    top = g+3.95
    solid.face([(x, top+.4, z) for x, z in pts], ROOF2, (0, 1, 0))
    solid.face([(x, top, z) for x, z in pts], ALU3, (0, -1, 0), .8)
    c = np.mean(pts, axis=0)
    for i in range(4):
        a, b = pts[i], pts[(i+1) % 4]
        m = (np.array(a)+b)/2-c
        solid.face([(a[0], top, a[1]), (b[0], top, b[1]), (b[0], top+.4, b[1]), (a[0], top+.4, a[1])], ALU3, (m[0], 0, m[1]))
    for t in (.06, .36, .64):
        for s in (.14, .86):
            p = [(np.array(pts[0])*(1-t)+np.array(pts[1])*t)*(1-s)+(np.array(pts[3])*(1-t)+np.array(pts[2])*t)*s][0]
            tube((p[0], ground(*p)-.5, p[1]), (p[0], top+.05, p[1]), .17, .15, ALU3, 8)
            POSTS.append(tuple(p))
            warm.face([(p[0]+1.6, top-.02, p[1]-.2), (p[0]+2.4, top-.02, p[1]-.2), (p[0]+2.4, top-.02, p[1]+.2),
                       (p[0]+1.6, top-.02, p[1]+.2)], LAMP, (0, -1, 0))
    # Stair and lift pavilion at the south end of the outline.
    south = [plan(*p) for p in ((79.5, 88.6), (81.6, 94.6), (57.2, 105.4), (54.2, 99.8))]
    if Polygon(south).exterior.is_ccw:
        south.reverse()
    flat_house(south, max(ground(*p) for p in south)+4.1, .9)

    for f in (solid, glass, warm, sign):
        f.emit()
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_yup=True, export_normals=True,
        export_texcoords=False, export_tangents=False, export_materials='EXPORT',
        export_attributes=False, export_vertex_color='MATERIAL', export_animations=False,
        export_lights=False, export_cameras=False)
    pack(output)
    r2 = lambda v: round(float(v), 2)
    coll = [{'pts': [[r2(x), r2(z)] for x, z in HALL.buffer(.15, join_style=2).exterior.coords[:-1]], 'h': 14.5}]
    for house, h in ((lobby, g+3.9), (south, max(ground(*p) for p in south)+4.5)):
        coll.append({'pts': [[r2(x), r2(z)] for x, z in house], 'h': r2(h)})
    # The roof, in slabs that leave the forecourt walkable below.
    for sheet, k in ((TAIL, 10), (DECK, 8), (FOLD, 7)):
        for i in range(0, len(sheet)-1, k):
            part = sheet[i:i+k+1]
            pts = [q[0] for q in part]+[q[-1] for q in part[::-1]]
            nodes = [q for row in part for q in row]
            coll.append({'pts': [[r2(x), r2(z)] for x, z in pts], 'low': r2(min(soffit(*q) for q in nodes)),
                         'h': r2(max(roof(*q) for q in nodes))})
    for x, z, _ in COLUMNS:
        coll.append([r2(x-.48), r2(x+.48), r2(z-.48), r2(z+.48), r2(ground(x, z)+6)])
    for x, z in POSTS:
        coll.append([r2(x-.17), r2(x+.17), r2(z-.17), r2(z+.17), r2(ground(x, z)+3)])
    # What the game needs beside the model: scripts/register-suseo-station.mjs reads this.
    outline = [plan(*p) for p in OSM]
    fit = {'note': 'Written by gen_suseo_station.py. Colliders in the local frame, outline and far shapes in world axes.',
           'lat': LAT, 'lon': LON, 'ry': RY, 'r': 96, 'coll': coll,
           'outline': [[r2(C*x+S*z), r2(C*z-S*x)] for x, z in outline], 'far': far_shapes(lobby, south)}
    if output == OUTPUT:
        FIT.write_text(json.dumps(fit)+'\n')


def far_shapes(lobby, south):
    """Boxes for the shared distance batch: hall below, stepped roof above."""
    shapes = []
    def box_at(x0, x1, z0, z1, y0, y1, color):
        x, z = (x0+x1)/2, (z0+z1)/2
        shapes.append(['b', *(round(float(v), 2) for v in (C*x+S*z, y0, C*z-S*x, x1-x0, y1-y0, z1-z0)), RY, color])
    for z0, z1, x1 in ((-72, -51, 2.4), (-51, -27, 2.4), (-27, 2, 24.2), (2, 31, 24.2), (31, 58, 23)):
        z = (z0+z1)/2
        box_at(west(z)+6.6, x1, z0, z1, -3.5, roof(x1, z)-1.2, 0x4f6f7b)
    for z0, z1, x1, color in ((-99, -72, TAIL_E, DECKING), (-72, -57, TAIL_E, DECKING), (-57, NOTCH, TAIL_E, GRASS),
                              (NOTCH, STEP, TAIL_E, GRASS), (STEP, 24, MAIN_E, METAL), (24, 46, MAIN_E, METAL),
                              (46, 67, 25.5, METAL)):
        z = (z0+z1)/2
        y = level(0, z)
        if x1 == TAIL_E:
            box_at(west(z)+2, x1, z0, z1, y-.9, y+.1, color)
            box_at(west(z), west(z)+2, z0, z1, y-1.2, y+KERB, RIBBON)
        else:
            box_at(west(z), x1, z0, z1, y-1.2, y+.65, color)
    y = level(15, -12)
    box_at(TAIL_E, MAIN_E, NOTCH, STEP, y-1.2, y+.2, DECKING)
    for house, y0, y1 in ((lobby, 1, ground(*lobby[0])+3.9), (south, -1.5, max(ground(*p) for p in south)+4.4)):
        xs, zs = zip(*house)
        k = 1.2 if house is lobby else .8
        box_at(min(xs)+k, max(xs)-k, min(zs)+k, max(zs)-k, y0, y1, 0x8fa3a9)
    return shapes


def pack(path):
    """KHR_mesh_quantization: 16-bit positions, 8-bit normals and colours."""
    raw = Path(path).read_bytes()
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    blob = raw[28+size:]
    kinds = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

    def read(i):
        a = doc['accessors'][i]
        v = doc['bufferViews'][a['bufferView']]
        n = a['count']*width[a['type']]
        out = np.frombuffer(blob, kinds[a['componentType']], n, v.get('byteOffset', 0)+a.get('byteOffset', 0))
        return out.reshape(a['count'], -1)

    meshes = [m['primitives'][0] for m in doc['meshes']]
    reach = max(np.abs(read(p['attributes']['POSITION'])).max() for p in meshes)
    scale = float(reach/32760)
    data, views, accessors, total = [], [], [], 0

    def put(array, kind, component, target, stride=None, norm=False, bounds=False):
        nonlocal total
        body = array.tobytes()
        body += b'\0'*(-len(body) % 4)
        view = {'buffer': 0, 'byteOffset': total, 'byteLength': len(body), 'target': target}
        if stride:
            view['byteStride'] = stride
        views.append(view)
        acc = {'bufferView': len(views)-1, 'componentType': component, 'count': len(array), 'type': kind}
        if norm:
            acc['normalized'] = True
        if bounds:
            acc['min'], acc['max'] = [int(v) for v in array[:, :3].min(0)], [int(v) for v in array[:, :3].max(0)]
        accessors.append(acc)
        data.append(body)
        total += len(body)
        return len(accessors)-1

    triangles = 0
    for p in meshes:
        at = p['attributes']
        pos = np.zeros((doc['accessors'][at['POSITION']]['count'], 4), np.int16)
        pos[:, :3] = np.round(read(at['POSITION'])/scale)
        nor = np.zeros((len(pos), 4), np.int8)
        nor[:, :3] = np.round(read(at['NORMAL'])*127)
        col = read(at['COLOR_0'])
        col = np.round(col*(255 if col.dtype == np.float32 else 255/np.iinfo(col.dtype).max)).astype(np.uint8)
        if col.shape[1] == 3:
            col = np.hstack([col, np.full((len(col), 1), 255, np.uint8)])
        # Weld what became identical, so flat faces share their corners.
        key = np.hstack([pos.view(np.uint8).reshape(len(pos), -1), nor.view(np.uint8).reshape(len(pos), -1), col])
        _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
        order = np.argsort(first)
        rank = np.empty_like(order)
        rank[order] = np.arange(len(order))
        keep = first[order]
        index = rank[inverse.reshape(-1)][read(p['indices']).reshape(-1)].reshape(-1, 3)
        index = index[(index[:, 0] != index[:, 1]) & (index[:, 1] != index[:, 2]) & (index[:, 0] != index[:, 2])]
        triangles += len(index)
        wide = len(keep) > 65535
        p['attributes'] = {
            'POSITION': put(pos[keep], 'VEC3', 5122, 34962, 8, bounds=True),
            'NORMAL': put(nor[keep], 'VEC3', 5120, 34962, 4, True),
            'COLOR_0': put(col[keep], 'VEC4', 5121, 34962, 4, True),
        }
        p['indices'] = put(index.reshape(-1, 1).astype(np.uint32 if wide else np.uint16), 'SCALAR', 5125 if wide else 5123, 34963)
    for node in doc['nodes']:
        if 'mesh' in node:
            node['scale'] = [scale]*3
    doc['bufferViews'], doc['accessors'] = views, accessors
    doc['buffers'] = [{'byteLength': total}]
    doc['extensionsUsed'] = sorted({*doc.get('extensionsUsed', []), 'KHR_mesh_quantization'})
    doc['extensionsRequired'] = ['KHR_mesh_quantization']
    doc['asset']['copyright'] = 'KO-OP (yj-yu/koreaworld-rpg), CC-BY-SA-4.0'
    head = json.dumps(doc, separators=(',', ':')).encode()
    head += b' '*(-len(head) % 4)
    body = b''.join(data)
    Path(path).write_bytes(struct.pack('<III', 0x46546c67, 2, 28+len(head)+len(body))
                           + struct.pack('<II', len(head), 0x4e4f534a)+head
                           + struct.pack('<II', len(body), 0x004e4942)+body)
    print('Suseo station', triangles, 'triangles', len(meshes), 'primitives', 28+len(head)+len(body), 'bytes')


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUTPUT)
