"""'Spring' (스프링), the river-snail tower on Cheonggye Plaza, Seoul. Claes Oldenburg and Coosje van Bruggen, 2006.

GLB axes: +X east, +Y up, -Z north, metres. Origin is the artwork point of OpenStreetMap, y = 0 its DEM height.
The round granite podium (radius 4.2 m, top at +0.34 m) and the plaza belong to scripts/gwanghwamun/gen_city_plazas.py;
this file holds the sculpture, its footing ring and the small reflecting pool at its mouth.

Facts used, with their sources
  - mediahub.seoul.go.kr 162247 and 155551: about 20 m high, shape of a river snail (다슬기) whose outside winds upwards,
    mixed stainless steel, aluminium and fibre reinforced plastic; grooved outside in deep red and cool blue, ivory inside;
    the foot opens as a round tunnel; a red and a blue ribbon come down inside like a DNA helix; the inside is lit at
    night; a square pool lies before the mouth so that the round opening is mirrored as a full moon.
  - m.go.seoul.co.kr 2017-07-18: 20 m high, 5.6 m wide, 9 t, fully repainted in 2017.

Estimates: number and pitch of the whorls, the width of the red and blue bands, the size and direction of the opening
(east, towards the stream) and the size of the pool, which is kept inside the podium.

Three meshes, three draws, vertex colours only.
Usage: python scripts/blender/gen_a47_cheonggye_spring.py [-- /tmp/raw.glb]
"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

TAU = 2 * math.pi
Y0 = .30                 # foot of the shell, just inside the podium top (+0.34)
HEIGHT = 21.7
WIDE = 2.80              # half of the published 5.6 m width
Q = .815                 # each whorl is this much smaller than the one below
TURNS = 12
MOUTH_Y, MOUTH_R = 1.62, 1.12

RED, RED_D, BLUE, BLUE_D = 0xb3232b, 0x861a22, 0x285aa8, 0x1c4384
IVORY, GRANITE, GRANITE_D, WATER = 0xefe6d2, 0xa8a59d, 0x6e6f72, 0x35586a


def lin(h, k=1.):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        out.append(min(1., (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k))
    return tuple(out)


class Mesh:
    def __init__(self, name, rough, metal, glow=None, power=0.):
        self.name, self.rough, self.metal, self.glow, self.power = name, rough, metal, glow, power
        self.v, self.c, self.f, self.s = [], [], [], []

    def add(self, p, c):
        self.v.append((p[0], -p[2], p[1])); self.c.append(c)
        return len(self.v) - 1

    def face(self, idx, away, smooth):
        """Turn the face away from the point `away` (game axes)."""
        P = np.array([self.v[i] for i in idx], float)
        n = np.cross(P[2] - P[0], P[1] - P[-1])
        if np.linalg.norm(n) < 1e-8: return
        a = np.array((away[0], -away[2], away[1]))
        if np.dot(n, P.mean(0) - a) > 0: idx = idx[::-1]
        self.f.append(tuple(idx)); self.s.append(smooth)

    def grid(self, rows, col, away, smooth=True, skip=None, tris=False):
        ids = [[self.add(p, col(i, j)) for j, p in enumerate(r)] for i, r in enumerate(rows)]
        for i in range(len(rows)-1):
            for j in range(len(rows[0])-1):
                if skip and skip(i, j): continue
                c = np.mean([rows[i][j], rows[i+1][j+1]], 0)
                self.face([ids[i][j], ids[i][j+1], ids[i+1][j+1], ids[i+1][j]], away(c) if callable(away) else away, smooth)

    def poly(self, pts, c, away):
        self.face([self.add(p, c) for p in pts], away, False)

    def box(self, x0, x1, y0, y1, z0, z1, h, k=1.):
        m = ((x0+x1)/2, (y0+y1)/2, (z0+z1)/2)
        for q, s in ((((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)), .9), (((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), .9),
                     (((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)), .95), (((x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)), .95),
                     (((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)), 1.08)):
            self.poly(q, lin(h, k*s), m)

    def finish(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f); me.update()
        me.polygons.foreach_set('use_smooth', self.s)
        li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        ca.data.foreach_set('color', np.c_[np.array(self.c, float), np.ones(len(self.c))][li].ravel())
        mat = bpy.data.materials.new(self.name); mat.use_nodes = True
        nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value, bsdf.inputs['Metallic'].default_value = self.rough, self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
        if self.glow:
            bsdf.inputs['Emission Color'].default_value = (*self.glow, 1)
            bsdf.inputs['Emission Strength'].default_value = self.power
        me.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(self.name, me))
        me.calc_loop_triangles(); print(self.name, len(me.loop_triangles), 'triangles')


def height_at(s):
    """Helix coordinate s (in turns) to height. Whorls shrink by Q per turn, as on a real shell."""
    return Y0 + HEIGHT * (1 - Q ** s)


def envelope(y):
    left = max(0., 1 - (y - Y0) / HEIGHT)
    return WIDE * .93 * left ** .93


def shell(red, blue):
    """Red and blue bands wind up side by side; each is a round bulge, with a tight groove between them."""
    bands = [  # mesh, start and end within one turn of pitch, profile steps, bulge, colours crest and groove
        (red, .0, .60, 7, .150, RED, RED_D),
        (blue, .60, 1.0, 5, .095, BLUE, BLUE_D),
    ]
    for m, f0, f1, nf, bulge, crest, groove in bands:
        # The lowest turn starts below the podium and is trimmed at the foot.
        th = []
        t = -1.0
        while t < TURNS - 1e-6:
            th.append(t)
            t += 1 / (44 if t < 3 else 34 if t < 6 else 22)
        th.append(TURNS)
        rows = []
        for t in th:
            row = []
            for k in range(nf + 1):
                f = k / nf
                f = .5 - .5 * math.cos(math.pi * f) * .55 - .5 * (1 - 2*f) * .45       # finer steps near the grooves
                s = t + f0 + (f1 - f0) * f
                y = height_at(s) if s > 0 else Y0 + HEIGHT * s * (-math.log(Q))
                e = envelope(max(y, Y0))
                prof = max(0., math.sin(math.pi * f)) ** .62
                r = e * (1 - .085 + bulge * prof)
                y -= e * .045 * prof                                                    # whorls sag a little, like the snail
                if y < Y0: y = Y0
                a = TAU * t
                row.append((r * math.cos(a), y, -r * math.sin(a)))
            rows.append(row)

        def inside(p):
            return p[0] > 0 and math.hypot(p[1] - MOUTH_Y, p[2]) < MOUTH_R + .10

        def dead(i, j):
            c = np.mean([rows[i][j], rows[i][j+1], rows[i+1][j+1], rows[i+1][j]], 0)
            flat = max(rows[i][j][1], rows[i][j+1][1], rows[i+1][j][1], rows[i+1][j+1][1]) <= Y0 + 1e-6
            return flat or inside(c)
        # Pull the cut edge of the opening onto a true circle, hidden by the lip.
        kill = {(i, j) for i in range(len(rows)-1) for j in range(nf) if dead(i, j)}
        for i in range(len(rows)):
            for j in range(nf + 1):
                near = [(a, b) for a in (i-1, i) for b in (j-1, j) if 0 <= a < len(rows)-1 and 0 <= b < nf]
                x, y, z = rows[i][j]
                d = math.hypot(y - MOUTH_Y, z)
                if x > 0 and d < MOUTH_R + .8 and y > Y0 + 1e-6 and any(q in kill for q in near) and not all(q in kill for q in near):
                    g = (MOUTH_R + .10) / max(d, 1e-3)
                    rows[i][j] = (x, max(Y0, MOUTH_Y + (y - MOUTH_Y) * g), z * g)

        def col(i, j):
            f = abs(2 * j / nf - 1)
            return lin(crest, 1.08 - .1 * f) if f < .8 else lin(groove, .8)
        m.grid(rows, col, lambda c: (0, c[1], 0), True, lambda i, j: (i, j) in kill)
    # Tip: a short smooth point closing the last turn.
    y1 = height_at(TURNS + .3); r1 = envelope(height_at(TURNS)) * 1.03
    tip = [[(r * math.cos(TAU*j/12), y, r * math.sin(TAU*j/12)) for j in range(13)] for r, y in ((r1, height_at(TURNS - .1)), (r1*.75, y1), (r1*.32, y1 + .28), (0, y1 + .4))]
    red.grid(tip, lambda i, j: lin(RED, 1.05), lambda c: (0, c[1] - .3, 0))


def mouth_and_inside(red, blue, warm):
    n = 40
    ring = lambda r, x: [(x, MOUTH_Y - r * math.cos(TAU*j/n), r * math.sin(TAU*j/n)) for j in range(n + 1)]
    # Rolled ivory lip and the round passage.
    prof = [(MOUTH_R + .46, 1.62), (MOUTH_R + .255, 1.98), (MOUTH_R + .255, 2.66), (MOUTH_R + .21, 2.78), (MOUTH_R + .12, 2.83), (MOUTH_R + .03, 2.78), (MOUTH_R, 2.68), (MOUTH_R - .02, 2.30), (MOUTH_R - .01, 1.55)]
    def lip_away(c):
        d = math.hypot(c[1] - MOUTH_Y, c[2]); back = 2.70 - math.sqrt(2.70**2 - min(1.4, abs(c[2]))**2)
        k = (MOUTH_R + .12) / d                       # centre line of the rolled lip
        return (min(c[0], 2.66 - back), MOUTH_Y + (c[1] - MOUTH_Y) * k, c[2] * k)
    a = [ring(r, x) for r, x in prof]
    # The lip follows the round of the shell, so its sides lie further back than its middle.
    a = [[(p[0] - (2.70 - math.sqrt(2.70**2 - p[2]**2)) * min(1, max(0, (p[0] - 1.55) / 1.0)), max(p[1], .30), p[2]) for p in row] for row in a]
    red.grid(a, lambda i, j: lin(RED_D, .9) if i < 3 else lin(IVORY, (0, 0, 0, .98, 1.05, 1.0, .92, .8, .6)[i]), lip_away)
    # Ivory chamber: lit from within after dark (upper part and a cove at the floor).
    seg = 28
    circ = lambda r, y: [(r * math.cos(TAU*j/seg), y, r * math.sin(TAU*j/seg)) for j in range(seg + 1)]
    away = lambda c: (c[0]*4, c[1], c[2]*4)
    hole = lambda y0, y1: (lambda i, j: math.cos(TAU*(j+.5)/seg) > .72 if y0 < MOUTH_Y + MOUTH_R else False)
    red.grid([circ(2.02, .36), circ(2.02, 1.4), circ(1.97, 2.75)], lambda i, j: lin(IVORY, (.72, .85, .95)[i]), away, True, hole(0, 0))
    warm.grid([circ(1.97, 2.75), circ(1.72, 5.), circ(1.3, 8.4), circ(.72, 12.4)], lambda i, j: lin(IVORY, (.95, .85, .7, .5)[i]), away)
    warm.poly(circ(.72, 12.4)[:-1], lin(IVORY, .4), (0, 40, 0))
    red.grid([circ(2.02, .37), circ(0., .37)], lambda i, j: lin(GRANITE, .9), (0, -9, 0), False)
    warm.grid([circ(1.98, .39), circ(1.86, .40)], lambda i, j: lin(IVORY, .9), (0, -9, 0), False)
    # Two ribbons hanging down the middle, turning about each other.
    for m, ph, h in ((red, 0., RED), (blue, math.pi, BLUE)):
        k = 54; rows = [[], []]
        for i in range(k + 1):
            u = i / k; y = .75 + 9.6 * u; t = ph + TAU * 2.4 * u
            r = .30 + .30 * math.sin(math.pi * min(1, u * 1.15 + .1))
            tw = t + .9 * math.sin(TAU * 1.7 * u + ph)
            w = (.10 + .24 * max(0., math.sin(math.pi * min(1, u + .15))) ** .7)
            c = np.array((r * math.cos(t), y, r * math.sin(t))); d = np.array((math.cos(tw) * .55, .83, math.sin(tw) * .55))
            rows[0].append(tuple(c - d * w)); rows[1].append(tuple(c + d * w))
        m.grid(rows, lambda i, j: lin(h, .85 + .25 * i), (0, 5, 0))


def footing_and_pool(red, blue):
    n = 48
    circ = lambda r, y, k=n: [(r * math.cos(TAU*j/k), y, r * math.sin(TAU*j/k)) for j in range(k + 1)]
    # Dark granite footing ring with a chamfer and a pale kerb. It stops at the pool.
    cut = lambda i, j: math.cos(TAU*(j+.5)/n) > .86
    prof = [(3.22, .20), (3.22, .44), (3.16, .49), (2.58, .49)]
    red.grid([circ(r, y) for r, y in prof], lambda i, j: lin(GRANITE_D, (.8, .95, 1.2, 1.05)[i] * (1 + .05 * ((j // 4) % 2))), lambda c: (0, .0, 0), False, cut)
    # Pool: water between granite kerbs, reaching into the tunnel mouth.
    x0, x1, hz = 2.10, 3.86, 1.52
    red.box(x1 - .20, x1, .14, .50, -hz, hz, GRANITE, 1.05)
    for s in (-1, 1):
        z0, z1 = sorted((s * (hz - .20), s * hz))
        red.box(x0, x1 - .20, .14, .50, z0, z1, GRANITE, 1.02)
        z0, z1 = sorted((s * (hz - .30), s * (hz - .20)))
        red.box(x0, x1 - .20, .14, .40, z0, z1, GRANITE_D, .8)                # overflow ledge under the kerb
    red.box(x1 - .30, x1 - .20, .14, .40, -hz + .30, hz - .30, GRANITE_D, .8)
    blue.poly([(x0 - .9, .385, -hz + .30), (x1 - .30, .385, -hz + .30), (x1 - .30, .385, hz - .30), (x0 - .9, .385, hz - .30)], lin(WATER, .9), (3, -9, 0))
    # The spring itself: low rings of rising water in the mouth.
    for x, z, r in ((2.55, 0., .26), (2.95, .42, .17), (3.05, -.38, .15)):
        blue.grid([[(x + q * math.cos(TAU*j/12), y, z + q * math.sin(TAU*j/12)) for j in range(13)] for q, y in ((r, .387), (r*.55, .43), (0, .455))],
                  lambda i, j: lin(0xb4ccd2, .8 + .12*i), (x, -1, z))


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    red = Mesh('Spring_Red_Steel', .42, .0)
    blue = Mesh('Spring_Blue_Water', .30, .0)
    warm = Mesh('Night_Glow_Warm', .5, .0, (1., .86, .6), 1.6)
    shell(red, blue); mouth_and_inside(red, blue, warm); footing_and_pool(red, blue)
    for m in (red, blue, warm): m.finish()
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_texcoords=False, export_normals=True,
                              export_vertex_color='MATERIAL', export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export_hero(build, 'cheonggye-spring')
    sys.stdout.flush()
    os._exit(0)
