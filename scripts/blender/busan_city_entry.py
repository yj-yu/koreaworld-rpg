"""Blender detail for the Busan civic complex. Metres before the site's -59° turn.

X follows the podium towards the council building. Y points into the public
square and Z is up. Public photos show pale stone piers, narrow spandrels and
blue-green glazing. Door hardware, entry depths and lighting are estimates.
"""
import json
import sys

import bpy
from mathutils import Vector

verts, faces, finish = [], [], []
STONE, REVEAL, PLINTH = 0xD0CCBF, 0xA19B8F, 0x756F67
LIGHT, MULLION, STEEL = 0xFFEDCD, 0x33454C, 0x9AA6AB
HANDLE, RIM, INSET = 0xD8D8D0, 0x575D63, 0x264354
GLASS = (0x30475A, 0x335268, 0x466B7E, 0x264354)
REFLECTION = (0x597F8E, 0x64909E, 0x547891)
WARM = (0x8F8373, 0x7B7669)


def quad(col, a, b, c, d, detail=1):
    start = len(verts)
    verts.extend((a, b, c, d))
    faces.append((start, start + 1, start + 2, start + 3))
    finish.append((detail, col))


def face(x, r, v, lo, hi, col, detail=1):
    quad(col, (x, v, lo), (x, v, hi), (r, v, hi), (r, v, lo), detail)


def cap(x, r, v, w, z, col, detail=1):
    quad(col, (x, v, z), (r, v, z), (r, w, z), (x, w, z), detail)


def block(x, r, v, w, lo, hi, col, detail=1):
    face(x, r, w, lo, hi, col, detail)
    face(r, x, v, lo, hi, col, detail)
    cap(x, r, v, w, hi, col, detail)
    cap(x, r, w, v, lo, col, detail)
    for u, a, b in ((x, v, w), (r, w, v)):
        quad(col, (u, a, lo), (u, a, hi), (u, b, hi), (u, b, lo), detail)


def bar(a, b, width, col, detail=1):
    """Square hollow section, both ends anchored in the adjoining beam."""
    p, q = Vector(a), Vector(b)
    direction = (q - p).normalized()
    across = Vector((0, 1, 0)) if abs(direction.y) < .98 else Vector((1, 0, 0))
    u = direction.cross(across).normalized() * (width * .5)
    v = direction.cross(u)
    ring = (-u-v, u-v, u+v, v-u)
    for i in range(4):
        e, f = ring[i-1], ring[i]
        quad(col, p+e, p+f, q+f, q+e, detail)


def jamb(u, a, b, h, k, color, detail=1):
    quad(color, (u, a, h), (u, a, k), (u, b, k), (u, b, h), detail)


def pier(x, v, half, top, sill):
    """Lift the stone clear of the darker skirting; shadow joints on all sides."""
    for lo, hi, width, col in (
            (sill, sill + .24, half + .03, PLINTH),
            (sill + .24, top - .30, half, STONE),
            (top - .30, top - .24, half, REVEAL),
            (top - .24, top, half + .06, STONE)):
        a, b = x-width, x+width
        p, q = v-width, v+width
        face(a, b, q, lo, hi, col, 0)
        face(b, a, p, lo, hi, col, 0)
        jamb(a, q, p, lo, hi, col, 0)
        jamb(b, p, q, lo, hi, col, 0)
        if hi == sill + .24:
            cap(a, b, p, q, hi, REVEAL)
        if hi == top:
            cap(a, b, q, p, lo, REVEAL)
    z = sill + .84
    while z < top - .34:
        for u, k in ((x-half-.017, -1), (x+half+.017, 1)):
            jamb(u, v-k*half, v+k*half, z, z+.023, REVEAL)
        face(x-half, x+half, v+half+.017, z, z+.023, REVEAL)
        face(x+half, x-half, v-half-.017, z, z+.023, REVEAL)
        z += .73


def double_door(mid):
    """Paired panes, brushed rail, recessed handles and a lit transom."""
    a, b = mid-1.49, mid+1.49
    face(a, b, 28.68, .6, 3.77, RIM, 0)
    for side in (-1, 1):
        x, r = sorted((mid+.038*side, mid+1.373*side))
        face(x, r, 28.705, .76, 3.44, 0x3D5E6F if side<0 else 0x596869, 0)
        face(x, r, 28.729, 2.99, 3.44, REFLECTION[1])
        face(x, r, 28.73, 3.43, 3.49, STEEL)
        face(x, r, 28.73, 1.48, 1.575, 0xC7CECA, 0)
        face(x, r, 28.73, .60, .78, STEEL)
        u = mid+.181*side
        for h in (1.32, 2.05):
            bar((u,28.72,h), (u,28.819,h), .047, RIM)
        bar((u,28.812,1.25), (u,28.812,2.12), .045, HANDLE)
        face(u-.023, u+.023, 28.837, 2.08, 2.14, HANDLE)
    for u in (mid-1.44, mid+1.44):
        block(u-.06, u+.06, 28.685, 28.804, .60, 3.58, STEEL, 0)
    face(a, b, 28.757, 3.63, 3.705, LIGHT, 0)
    block(a, b, 28.62, 28.91, 3.73, 3.88, STEEL, 0)
    cap(a, b, 28.81, 29.03, .618, RIM)


def lobby():
    # Full-height cool bays, then mullions in front of the existing podium.
    edge = -7.56
    face(edge, 18.56, 28.43, -.46, 8.88, INSET, 0)
    for i in range(12):
        x = edge + 2.175*i
        r = x+2.175
        face(x, r, 28.48, .61, 3.06, GLASS[(3*i)%4], 0)
        face(x, r, 28.49, 3.06, 4.46, WARM[0] if i in (1, 4, 7, 8, 10) else GLASS[1], 0)
        face(x, r, 28.51, 4.46, 8.83, REFLECTION[(i//2)%3], 0)
        face(x, r, 28.535, 6.1, 6.86, 0x81A1AE if i in (4, 9) else GLASS[2], 0)
        for u in (x+.14, r-.14):
            face(u-.025, u+.025, 28.55, 5.85, 8.88, STEEL)
            if i < 4 or i > 7:
                face(u-.025, u+.025, 28.55, .60, 4.47, STEEL)
    for i in range(13):
        x = edge + 2.175*i
        face(x-.056, x+.056, 28.59, .60, 8.88, MULLION, 0)
        jamb(x-.056, 28.59, 28.43, .60, 8.88, STEEL)
        jamb(x+.056, 28.43, 28.59, .60, 8.88, STEEL)
    for z in (.61, 1.58, 3.06, 3.90, 4.46, 6.14, 6.86, 8.58):
        face(edge, 18.55, 28.62, z-.032, z+.032, STEEL, 0)
    for x in (-7.55, 18.55):
        block(x-.38, x+.38, 27.97, 28.81, -.28, 8.89, STONE, 0)
    for mid in (2.5, 5.5, 8.5):
        double_door(mid)
    for i in (-6, -2, 10, 14):
        block(i, i+3, 28.59, 28.72, .60, .79, PLINTH)


def portico(posts):
    # A layered slab with exposed stone edges, a recessed soffit, paired
    # skylight seams and a divider at each column line.
    block(-8.20, 19.20, 28.30, 34.48, 5.49, 6.04, STONE, 0)
    block(-8.25, 19.25, 28.35, 34.53, 6.04, 6.18, 0xA5AEB0, 0)
    block(-8.17, 19.17, 28.35, 34.45, 5.41, 5.49, RIM, 0)
    cap(-7.93, 18.93, 28.69, 34.16, 6.199, 0xA3A09A)
    for x in range(-8, 20, 2):
        face(x, x+.024, 34.499, 5.49, 6.04, REVEAL)
        cap(x, x+.039, 28.69, 34.16, 6.215, 0x7C7B75)
    for x in posts:
        pier(x, 33.15, .47, 5.39, .53)
        block(x-.28, x+.28, 28.5, 34.37, 5.23, 5.41, REVEAL, 0)
    for a, b in zip(posts, posts[1:]):
        x, r = a+.32, b-.32
        cap(x, r, 34.14, 28.57, 5.375, 0xB6B1A5, 0)
        for k in range(1, 6):
            v = 28.75+k*.82
            cap(x, r, v+.028, v, 5.359, 0x797774)
        for offset in (.27, 2.57, 4.81, 7.08):
            u = x+offset
            cap(u-.022, u+.022, 34.14, 28.62, 5.349, 0x797774)
        for k in (0,1):
            v = 29.56+2.72*k
            for side in (x+.65, r-2.74):
                cap(side, side+2.09, v+.249, v, 5.33, RIM)
                cap(side+.06, side+2.03, v+.208, v+.045, 5.308, LIGHT, 0)
        cap(x+.4, r-.4, 34.03, 33.92, 5.316, LIGHT, 0)
    for v in (29.1,33.14):
        block(-7.87, 18.87, v-.139, v+.139, 5.245, 5.406, STONE, 0)


def south_return():
    # At the southwest end the same glazing must work at different ground
    # levels. Set the soffit above both and run the door stiles into the soil.
    face(-138, -120, 25.87, -.34, 8.89, INSET, 0)
    for k in range(12):
        x = -138+k*1.5
        face(x+.07, x+1.43, 25.93, .26, 7.79, GLASS[k%4], 0)
        face(x+.07, x+1.43, 25.94, 6.88, 7.79, WARM[1] if 3<k<8 else REFLECTION[2], 0)
        if 3<k<8:
            face(x+.07, x+1.43, 25.955, .35, 6.89, 0x3D5E6F if k%2 else 0x596869, 0)
            face(x+.07, x+1.43, 25.973, 2.87, 4.39, WARM[1])
    for k in range(13):
        x=-138+k*1.5
        face(x-.058, x+.058, 25.99, -.14, 7.78, STEEL, 0)
    for h in (3.02,4.35,6.94):
        face(-138,-120,26.012,h-.055,h+.055,STEEL,0)
    for x in (-132, -129, -126):
        block(x-.115,x+.115,25.88,26.051,.07,7.74,STEEL,0)
    for mid in (-130.5, -127.5):
        for side in (-1,1):
            x = mid + .14*side
            face(x-.032,x+.032,26.043,1.17,6.59,HANDLE)
        face(mid-1.35,mid+1.35,26.046,7.21,7.29,LIGHT,0)
    for x in (-136.5, -121.5):
        pier(x, 29.50, .40, 7.79, .14)
    block(-138,-120,25.91,30.5,7.88,8.65,STONE,0)
    block(-138,-120,25.91,30.5,7.79,7.88,RIM,0)
    for x in (-134.5,-130.3,-126.1):
        cap(x,x+2.6,28.84,28.68,7.762,LIGHT,0)


lobby()
portico(json.loads(sys.argv[sys.argv.index('--')+2]))
south_return()
mesh = bpy.data.meshes.new("Busan City Hall, entrance and portico")
mesh.from_pydata(verts, [], faces)
if mesh.validate(verbose=True):
    raise ValueError("Invalid city hall mesh")
mesh.calc_loop_triangles()
triangles = []
for tri in mesh.loop_triangles:
    record = list(finish[tri.polygon_index])
    record.extend([[round(v, 5) for v in mesh.vertices[i].co] for i in tri.vertices])
    triangles.append(record)
with open(sys.argv[sys.argv.index('--')+1], 'w', encoding='utf8') as out:
    json.dump(triangles, out, separators=(',', ':'))
