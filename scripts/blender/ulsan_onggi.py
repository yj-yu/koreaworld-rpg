"""Build the museum's west approach in Blender and hand triangles to the Ulsan kit.

Coordinates in metres. X goes along the square toward the pergolas (u), Y
points out to visitors (v), Z is height. Winding is converted in the JS adapter.
Facade proportions are estimates from VisitKorea's accessible-travel exterior
photo ddd31554-1269-4a3c-8484-d9f9bf9cdbc0. No photograph or lettering is baked.
"""
import json
import sys
from math import cos, pi, sin

import bpy

verts, faces, finish = [], [], []
# One indexed material atlas shared with the base model. The three depths
# prevent one uniform glowing rectangle from swallowing the door at night.
GLASS = (0x42565B, 0x50696D, 0x678286)
BRASS, SILVER, METAL = 0xAF9475, 0xBCC4BC, 0x374144
STONE, SHADE, SOFFIT = 0xC7B6A0, 0x857F75, 0xA69A87
LIGHT, DOOR = 0xFFECCA, 0x596D6A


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


def soffit(x):
    return 5.2 - max(-15 - x, 0) * .017 - min(max(x + 15, 0), 30) * .058


def slope(a, b, v, lo, w, hi, col, detail=1):
    """Strip between two sections following the gallery floor."""
    l, r = soffit(a), soffit(b)
    quad(col, (a, v, l + lo), (a, w, l + hi), (b, w, r + hi), (b, v, r + lo), detail)


def arcade():
    # The north end ascends slightly and the long ramp drops south, including
    # its roof. The original green roof is set back behind the south return.
    for start, end, count in ((-34.6, -15, 9), (-15, 15, 14), (15, 23.6, 4), (23.6, 42.6, 9)):
        slope(start, end, 5.4, 0, 9.6, 0, SOFFIT, 0)
        slope(start, end, 9.6, 6.08, 5.4, 6.08, 0x98948A, 0)
        slope(start, end, 5.4, 6.08, 5.4, 0, SHADE, 0)
        slope(start, end, 9.6, 0, 9.6, 1.31, STONE, 0)
        slope(start, end, 9.38, 1.31, 9.6, 1.31, SILVER, 0)
        slope(start, end, 9.6, 5.21, 9.38, 5.21, METAL, 0)
        slope(start, end, 9.6, 5.21, 9.6, 6.08, SHADE, 0)
        slope(start, end, 9.65, 6.08, 9.65, 6.17, SILVER)
        slope(start, end, 9.65, 6.17, 9.16, 6.17, SILVER)
        slope(start, end, 9.16, 6.17, 9.16, 6.08, SHADE)
        slope(start, end, 9.62, .08, 9.62, .15, 0x9E8C79)
        for i in range(count):
            a, b = [start + (end - start) * k / count for k in (i, i + 1)]
            if a >= 23.6:
                slope(a, b, 9.52, 1.31, 9.52, 5.21, 0xB5A68F if i % 2 else 0xB7A992, 0)
            else:
                # Window base, sky reflection and raised blinds. The lower
                # panes deliberately remain dark at night above the doors.
                slope(a, b, 9.38, 1.31, 9.38, 5.21, GLASS[(i // 2) % 2], 0)
                h = 3.28 + .15 * (i % 4)
                slope(a, b, 9.4, h, 9.4, 5.21, GLASS[2] if i % 3 else GLASS[1])
                for j in range(7):
                    y = h + .085 + j * (5.09 - h) / 7
                    slope(a, b, 9.43, y, 9.43, y + .049, 0x8D9E99)
                for h in (1.38, 3.28, 5.13):
                    slope(a, b, 9.47, h, 9.47, h + .064, 0x38494B)
                slope(a - .047, a + .047, 9.51, 1.31, 9.51, 5.21, SILVER, 0)
                for u in (a - .047, a + .047):

                    z = soffit(u)
                    quad(METAL, (u, 9.38, z+1.31), (u, 9.38, z+5.21),
                         (u, 9.51, z+5.21), (u, 9.51, z+1.31))
            slope(a, a + .03, 9.61, .15, 9.61, 1.31, SHADE)
            slope(a, a + .03, 9.61, 5.21, 9.61, 6.08, 0x655F56)
            if -33 < a < 15:
                slope(a, a + .048, 6, -.015, 9.47, -.015, SHADE)
                if i % 2 == 1:
                    slope(a+.4, b-.4, 6.42, -.04, 6.26, -.04, LIGHT)
    # Enclose the low end and cover the exposed edge of the roof garden.
    for u in (-34.6, 42.6):
        z = soffit(u)
        quad(STONE, (u, 9.6, z), (u, 9.6, z+6.08), (u, 5.4, z+6.08), (u, 5.4, z), 0)
    face(6.1, 42.6, 5.395, 8.9, 10.2, 0x988E7E, 0)
    face(15, 42.6, 8.7, -5, soffit(15), 0xACA493, 0)
    for u in (15, 42.6):
        quad(SHADE, (u, 5.4, -5), (u, 8.7, -5), (u, 8.7, soffit(u)), (u, 5.4, soffit(u)), 0)
    for i in range(9):
        u = 16.05 + i * 3
        face(u, u+.044, 8.72, -3, soffit(u), 0x847869)
        face(u+.2, u+2.2, 8.72, 2.55, 2.99, 0x746C63)
        for j in range(3):
            face(u+.2, u+2.2, 8.74, 2.6+j*.13, 2.64+j*.13, 0xAD9E88)


def arcade_post(u):
    # Circular drums have a collar and a fine separation from the ceiling.
    top = soffit(u)
    for r, s, y, z, col, detail in (
        (.5, .5, -2, top-.15, 0xD1C7B7, 0), (.5, .69, top-.15, top+.04, 0xB5AA9D, 0),
        (.515, .515, top-.27, top-.20, 0x857C70, 1),
    ):
        def ring(t, height, k):
            return (u + t*cos(k*pi/6), 8.8 + t*sin(k*pi/6), height)
        for k in range(12):
            quad(col, ring(r,y,k), ring(r,y,k+1), ring(s,z,k+1), ring(s,z,k), detail)


def entry():
    # Wide, recessed ground floor with pivoting door leaves, long
    # metal handles, transom, reflection panels and threshold.
    front = 5.4
    face(-11.4, -7.6, front, -3, 3.53, GLASS[0], 0)
    quad(GLASS[0], (-11.4,front,3.53), (-11.4,front,soffit(-11.4)),
         (-7.6,front,soffit(-7.6)), (-7.6,front,3.53), 0)
    face(-11.4, -7.6, front+.04, .16, .45, 0x445250)
    for i in range(5):
        u = -11.4 + i*.95
        block(u-.04, u+.04, front+.015, front+.17, .15, 3.05, SILVER)
    for i in range(4):
        a = -11.4 + i*.95
        face(a+.05, a+.90, front+.03, .48, 2.48, GLASS[1] if i in (0,3) else DOOR)
        face(a+.07, a+.88, front+.052, .49, .79, GLASS[0] if i in (0,3) else GLASS[1])
        face(a+.07, a+.88, front+.052, 2.23, 2.44, GLASS[2])
        face(a+.05, a+.9, front+.08, 1.29, 1.36, 0xA0B0A8)
        for z in (.15, .33, 2.46):
            block(a+.03, a+.92, front+.04, front+.14, z, z+.082, SILVER)
        u = a + (.78 if i % 2 == 0 else .17)
        block(u-.027, u+.027, front+.23, front+.28, .86, 1.61, BRASS)
        for z in (.89, 1.53):
            block(u-.02, u+.02, front+.09, front+.24, z, z+.044, SILVER)
    block(-11.52, -7.48, front+.04, front+.18, 3.02, 3.25, METAL, 0)
    face(-11.4, -7.6, front+.19, 3.17, 3.217, LIGHT)
    face(-11.4, -7.6, front+.06, 2.56, 3, 0x79938F)
    for a, b in ((-11.55, -11.32), (-7.65, -7.41)):
        block(a, b, front-.02, front+.3, -2, 4.88 if a < -9 else 4.76, METAL, 0)
        face(a+.06, b-.06, front+.307, .14, 3.25, SILVER)
    # Both sides are closed to the old footprint under the gallery.
    quad(0x82533A, (-11.4,1.4,-2), (-11.4,1.4,5), (-11.4,front,5), (-11.4,front,-2), 0)
    face(-34.6, -19.55, 1.4, -3, 5.2, 0x998F80, 0)
    quad(SHADE, (-19.55,1.4,-3), (-19.55,1.4,5.2), (-19.55,-3.8,5.2), (-19.55,-3.8,-3), 0)
    for u in (-28, -23):
        face(u-1.81, u+1.81, 1.44, 1.55, 4.09, GLASS[0], 0)
        for i in range(5):
            face(u-1.81 + .89*i, u-1.73+.89*i, 1.51, 1.55, 4.09, SILVER)
        face(u-1.81, u+1.81, 1.53, 3.46, 3.55, SILVER)
    # The lower south arcade remains glazed under the descending bridge.
    for i in range(11):
        a, b = [-7.6 + 22.6 * k / 11 for k in (i, i+1)]
        quad(GLASS[0] if i % 3 else GLASS[1], (a,front,-3), (a,front,soffit(a)),
             (b,front,soffit(b)), (b,front,-3), 0)
        block(a-.04, a+.04, front+.005, front+.15, -2.5, soffit(a), METAL, 0)
        face(a+.04, b-.04, front+.04, 2.56, 2.62, METAL)
        face(a+.05, b-.05, front+.02, -.65, -.34, 0x364B4C)
        face(a+.06, b-.06, front+.032, 2.65, 3.05, 0x50696D if i % 3 else 0x697F7C)
        face(a-.021, a+.021, front+.165, -2.5, soffit(a), 0x7F8D85)
    # The KTO accessibility listing documents the ramp but not exact measures.
    # Pair its geometry with the walkable surfaces in onggi-portico.mjs.
    a, b = -11.28, -7.72
    for v,w,h,k in ((5.38,6.55,.16,.16),(6.55,9,.16,.055)):
        quad(0xC3BAAA, (a,v,h), (b,v,h), (b,w,k), (a,w,k), 0)
        for u in (a,b):
            quad(SHADE, (u,v,-.7), (u,v,h), (u,w,k), (u,w,-.7), 0)
        for i in range(1,6):
            x = a+(b-a)*i/6
            quad(0x908B81, (x,v,h+.005), (x+.025,v,h+.005), (x+.025,w,k+.005), (x,w,k+.005))
    face(a,b,9,-.7,.055,SHADE,0)
    for i in range(7):
        v = 6.78 + i*.31
        z = .16 - (v-6.55)*.105/2.45 + .005
        cap(a+.06, b-.06, v, v+.032, z, 0xA39F93)
    cap(-11.29,-7.71,5.63,5.81,.175,0x838479)
    for i in range(2):
        x = -10.65 + i*1.25
        cap(x, x+1.07, 5.94, 6.37, .17, 0x4C5350)


arcade()
for x in (-30, -22, -13.5, -5):
    arcade_post(x)
entry()
mesh = bpy.data.meshes.new("Onggi museum, sloping gallery and entrance")
mesh.from_pydata(verts, [], faces)
if mesh.validate(verbose=True):
    raise ValueError("Unexpected invalid portico face")
mesh.calc_loop_triangles()
triangles = []
for tri in mesh.loop_triangles:
    record = list(finish[tri.polygon_index])
    record.extend([[round(v, 5) for v in mesh.vertices[i].co] for i in tri.vertices])
    triangles.append(record)
with open(sys.argv[sys.argv.index('--') + 1], 'w', encoding='utf8') as out:
    json.dump(triangles, out, separators=(',', ':'))
