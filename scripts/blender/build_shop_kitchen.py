"""Illustrative neighbourhood restaurant, original Blender 4.3 model in metres.

blender -b --factory-startup -t 1 -P scripts/blender/build_shop_kitchen.py

Dimensions follow buildInterior's 9 x 10 m room, not an as-built survey.
The serving side faces +Z. One indexed colour mesh, without labels or textures.
The game no longer loads it. Its Kitchen class still builds the home and bakery furniture.
"""

from functools import lru_cache
import json
from math import cos, exp, sin, sqrt, tau
from pathlib import Path
import struct
from subprocess import run

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


OUTPUT = Path(__file__).resolve().parents[2] / 'public' / 'zones' / 'interior-kitchen.glb'
IVORY, TILE, PEWT, DARK = 'f6f2df', 'e2e4d8', 'bfcccd', '333236'
LIGHT, SOUP, CHAR, OAK = 'fff1bd', 'c8451c', '29292a', '986341'


@lru_cache(maxsize=256)
def linear(hex_color):
    def convert(c):
        x = c / 255
        return x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(convert(c) for c in bytes.fromhex(hex_color))


def shade(color, amount):
    rgb = linear(color) if isinstance(color, str) else color
    return tuple(min(1.0, max(0.0, c * amount)) for c in rgb)


class Kitchen:
    def __init__(self):
        self.pos, self.colors, self.faces = [], [], []

    def point(self, p, color):
        x, y, z = p
        self.pos.append((x, -z, y))
        self.colors.append(linear(color) if isinstance(color, str) else color)
        return len(self.pos) - 1

    def quad(self, corners, color, light=(1, 1, 1, 1)):
        self.faces.append(tuple(self.point(p, shade(color, w)) for p, w in zip(corners, light)))

    def box(self, x, y, z, w, h, d, color, sides='ftrlbu'):
        # Leave out faces against a wall, floor or closed back. Independent
        # corners keep the counter edge crisp after conversion to glb-lite.
        left, right = x - w / 2, x + w / 2
        bottom, top = y - h / 2, y + h / 2
        back, front = z - d / 2, z + d / 2
        pts = [(a, b, c) for a in (left, right) for b in (bottom, top) for c in (back, front)]
        faces = {'f': (1, 5, 7, 3), 'b': (4, 0, 2, 6), 't': (3, 7, 6, 2),
                 'u': (0, 4, 5, 1), 'l': (0, 1, 3, 2), 'r': (5, 4, 6, 7)}
        for face in sides:
            light = (0.79, 0.79, 1, 1) if face in 'flr' else (1, 1, 1, 1)
            self.quad([pts[i] for i in faces[face]], color, light)

    def bands(self, n, rows, sample, close=True):
        first = len(self.pos)
        for j, row in enumerate(rows):
            for i in range(n):
                self.point(*sample(i, row))
                if j and (i or close):
                    c = first + j * n + i
                    b = c - 1 if i else c + n - 1
                    self.faces.append((b - n, b, c, c - n))

    def turn(self, x, z, profile, n=12, aspect=1, shine=False, cap=True):
        # Axial profile runs from the base over the lip, then down the inside.
        def row(i, section):
            r, y, color = section
            a = i * tau / n
            if shine:
                color = shade(color, 0.68 + 0.33 * cos(3 * a + 0.5) ** 8 + 0.23 * sin(5 * a - 0.2) ** 10)
            return (x + cos(a) * r, y, z + sin(a) * r * aspect), color

        self.bands(n, profile, row)
        if cap:
            last = len(self.pos) - 1
            self.faces.append(tuple(last - i for i in range(n)))

    def tube(self, points, r, color, axis=(0, 0, 1), n=6):
        pts = [Vector(p) for p in points]

        def row(i, j):
            t = (pts[min(j + 1, len(pts) - 1)] - pts[max(0, j - 1)]).normalized()
            u = t.cross(Vector(axis)).normalized()
            a = i * tau / n
            p = pts[j] + r * (cos(a) * u + sin(a) * u.cross(t))
            return p, shade(color, 0.8 + 0.2 * cos(a + 0.2))

        first = len(self.pos)
        self.bands(n, range(len(points)), row)
        self.faces.append(tuple(first + i for i in range(n)))
        self.faces.append(tuple(len(self.pos) - 1 - i for i in range(n)))

    def finish(self):
        m = bpy.data.meshes.new('kitchen')
        m.from_pydata(self.pos, [], self.faces)
        m.update()
        if m.validate(verbose=True):
            raise ValueError('Invalid kitchen topology')
        m.calc_loop_triangles()
        attr = m.color_attributes.new('Patina', 'FLOAT_COLOR', 'POINT')
        for v, c in zip(attr.data, bake(m, self.colors)):
            v.color = (*c, 1)
        for f in m.polygons:
            f.use_smooth = True
        obj = bpy.data.objects.new('kitchen', m)
        bpy.context.collection.objects.link(obj)
        return m


def bake(m, colors):
    # Diffuse contact in the creases of the bowls and under the shelves.
    # A fixed cosine-weighted hemisphere makes generation reproducible. The
    # browser still uploads one RGBA attribute, including on low-end phones.
    tree = BVHTree.FromPolygons([v.co for v in m.vertices],
                                [tri.vertices for tri in m.loop_triangles], all_triangles=True)
    samples = []
    for i in range(36):
        r, phi = sqrt((i + 0.5) / 36), tau * 0.618033989 * i
        samples.append((r * cos(phi), r * sin(phi), sqrt(1 - r * r)))
    for v, rgb in zip(m.vertices, colors):
        n = v.normal
        u = n.cross(Vector((0, 0, 1) if abs(n.z) < 0.9 else (1, 0, 0))).normalized()
        w, p, shade = n.cross(u), v.co + n * 0.0018, 0
        for a, b, c in samples:
            d = tree.ray_cast(p, u * a + w * b + n * c, 0.36)[3]
            if d is not None:
                shade += (1 - d / 0.36) ** 2
        # Two local strips below the pass and exhaust canopy. Estimate warm
        # bounce here, leaving direct light to the game's standard material.
        fill = 0
        for x0, x1, depth, h in ((-2.5, 0.3, 3.25, 1.918), (-3.75, -1.03, 4.14, 2.127)):
            toward = Vector((max(x0, min(x1, p.x)), depth, h)) - p
            fill += max(0, n.dot(toward.normalized())) / (0.87 + toward.length_squared)
        ambient = max(0.3, 1 - 0.87 * shade / len(samples))
        yield tuple(min(1, value * ambient * (1 + gain * fill))
                    for value, gain in zip(rgb, (0.37, 0.15, -0.027)))



def write_glb(m):
    binary, views, accessors = bytearray(), [], []

    def add(rows, fmt, kind, component, **attrs):
        start = len(binary)
        for row in rows:
            binary.extend(struct.pack('<' + fmt, *row))
        views.append(dict(buffer=0, byteOffset=start, byteLength=len(binary) - start))
        binary.extend(bytes(-len(binary) % 4))
        accessors.append(dict(bufferView=len(views) - 1, componentType=component,
                              type=kind, count=len(rows), **attrs))
        return len(accessors) - 1

    def y_up(v):
        return v.x, v.z, -v.y

    coords = [y_up(v.co) for v in m.vertices]
    assert len(coords) < 65536
    normals = [y_up(v.normal) for v in m.vertices]
    colors = [tuple(round(c * 255) for c in v.color) for v in m.color_attributes['Patina'].data]
    pos = add(coords, '3f', 'VEC3', 5126,
              min=list(map(min, zip(*coords))), max=list(map(max, zip(*coords))))
    normal = add(normals, '3f', 'VEC3', 5126)
    color = add(colors, '4B', 'VEC4', 5121, normalized=True)
    index = add([(i,) for tri in m.loop_triangles for i in tri.vertices], 'H', 'SCALAR', 5123)
    primitive = dict(indices=index, attributes=dict(POSITION=pos, NORMAL=normal, COLOR_0=color))
    doc = dict(asset=dict(version='2.0', generator='Blender / KoreaWorld neighbourhood kitchen'),
               scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], buffers=[dict(byteLength=len(binary))],
               bufferViews=views, accessors=accessors, meshes=[dict(name='kitchen', primitives=[primitive])])
    js = json.dumps(doc, separators=(',', ':')).encode('utf8')
    js += b' ' * (-len(js) % 4)
    header = struct.pack('<4sIII4s', b'glTF', 2, 28 + len(js) + len(binary), len(js), b'JSON')
    data = header + js + struct.pack('<I4s', len(binary), b'BIN\0') + binary
    print(OUTPUT.name, len(data), 'bytes,', len(coords), 'vertices,', len(m.loop_triangles), 'triangles')
    if len(m.loop_triangles) > 12000 or len(data) > 360000:
        raise ValueError('Restaurant model exceeds the shared room budget')
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(data)
    run(["node", "scripts/watermark-assets.mjs", "--file", str(OUTPUT)], cwd=OUTPUT.parents[2], check=True)


def hatch(k):
    # The wall, menu board and collision envelope belong to interiors.js.
    # Only the counter and its reveals project towards the diner.
    k.box(-1.1, 0.965, -3.2, 3.07, 0.087, 0.093, '462916', 'flru')
    k.box(-1.1, 0.079, -3.217, 3.02, 0.145, 0.054, '3d302a', 'flr')
    for i in range(20):
        x = -2.525 + 0.15 * i
        c = shade(OAK, 1.05 + 0.115 * sin(i * 7.15))
        k.box(x, 0.54, -3.216, 0.143, 0.786, 0.052, c, 'flr')
        k.box(x - 0.066, 0.54, -3.188, 0.007, 0.786, 0.004, 'b67951', 'f')
    k.box(-1.1, 0.144, -3.204, 3.025, 0.018, 0.072, 'ad7c4b', 'ftr')
    for x in (-2.61, 0.41):
        k.box(x, 1.502, -3.287, 0.069, 1.002, 0.22, '67452c', 'flr')
        k.box(x, 1.496, -3.173, 0.043, 0.936, 0.012, 'b27647', 'flr')
    # Recessed light, ticket rail and the shadowed edge of the oak lintel.
    k.box(-1.1, 2.014, -3.30, 3.11, 0.122, 0.29, '6e4932', 'flru')
    k.box(-1.1, 1.962, -3.144, 3.115, 0.017, 0.037, 'bd9158', 'flru')
    k.box(-1.1, 1.945, -3.262, 2.93, 0.014, 0.105, LIGHT, 'fu')
    k.box(-1.1, 1.926, -3.291, 2.98, 0.022, 0.018, '443d34', 'fu')
    for j, x in enumerate((-2.25, -2.13, -1.975, -0.27, -0.145)):
        height = 0.103 + 0.023 * (j % 3)
        k.box(x, 1.912 - height / 2, -3.285, 0.087, height, 0.004, 'f9ebc6', 'fr')
        k.box(x, 1.917, -3.28, 0.036, 0.024, 0.014, '62594a', 'ftru')
        for row in range(3):
            k.box(x - 0.008, 1.881 - row * 0.014, -3.281, 0.034 + (j + row) % 3 * 0.011,
                  0.003, 0.001, 'b8a98e', 'f')

    # Pass shelf. The existing opening starts at 1.0 m. The brushed surface
    # remains at 1.05 m, with the warm reflection of the lamp on its back lip.
    k.box(-1.1, 1.024, -3.3, 3.1, 0.05, 0.548, '78858a', 'flru')
    k.box(-1.1, 1.042, -3.027, 3.1, 0.009, 0.004, 'e2dace', 'frl')
    k.box(-1.1, 1.006, -3.027, 3.1, 0.007, 0.004, '475055', 'f')

    def steel(i, row):
        x, (z, value) = -2.65 + 3.1 * i / 38, row
        # A soft contact patch under each tray rather than extra shadow planes.
        dark = 0.37 * exp(-((x + 1.25) / 0.43) ** 6 - ((z + 3.28) / 0.183) ** 6)
        dark += 0.51 * exp(-((x + 2.15) / 0.30) ** 4 - ((z + 3.27) / 0.133) ** 4)
        dark += 0.43 * exp(-((x + 0.32) / 0.294) ** 4 - ((z + 3.30) / 0.135) ** 4)
        return (x, 1.05, z), shade('dfded5', value * (1 - dark))

    k.bands(39, [(-3.574, 0.65), (-3.51, 0.92), (-3.444, 0.84), (-3.356, 0.8),
                 (-3.214, 0.86), (-3.138, 0.93), (-3.056, 0.78), (-3.026, 1)], steel, False)

    # Three short linen sections across the staff opening. A stitched lower
    # border dips with each pleat. The original floor mat stays in the room.
    for x in (2.474, 3.519):
        k.box(x, 2.114, -3.224, 0.047, 0.065, 0.047, '62402a', 'flru')
    k.tube([(2.46, 2.116, -3.205), (3.54, 2.116, -3.205)], 0.016, '785333')
    for j in range(3):
        def stitch(i, row):
            x = 2.513 + 0.331 * j + i * 0.0155
            u = i * 0.97 + j * 3.07
            y, c = row
            dz = 0.019 * sin(u) + 0.005 * cos(3 * u)
            y += (2 - y) * 0.017 * sin(0.75 * u)
            return (x, y, -3.202 + dz), shade(c, 0.75 + 0.21 * sin(u + 0.79))
        k.bands(21, [(2.119, '9e422f'), (2.083, 'bb5339'), (1.646, 'a43b27'),
                     (1.638, 'e7c58c'), (1.619, 'e7c58c'), (1.611, '96341f'),
                     (1.583, '9d3931'), (1.575, 'd59d68'), (1.567, '9c3b2c'), (1.551, '993826')], stitch, False)


def line(k):
    # Pale glazed tiles, stainless splashback and range. No unseen cabinet
    # interiors: the diner looks down through a 0.95 m high aperture.
    k.box(0.05, 1.241, -4.934, 8.772, 2.48, 0.018, '8c8e82', 'f')
    for j in range(4):
        for i in range(12, 18):
            k.box(-3.96 + i * 0.475, 0.222 + j * 0.329, -4.922, 0.47, 0.324,
                  0.008, shade(TILE, 0.53 + 0.077 * j), 'f')
    for j in range(3):
        for i in range(18):
            x = -3.96 + i * 0.475
            light = (0.973 + 0.073 * sin(4 * i)) * (1.05 if j == 1 else 0.83)
            k.box(x, 1.541 + j * 0.329, -4.922, 0.47, 0.324, 0.008, shade(TILE, light), 'f')
    def reflection(i, strip):
        x = -4.045 + 5.49 * i / 23
        y, col = strip
        return (x, y, -4.892), shade(col, 0.92 + 0.114 * sin(i * 1.1))

    k.bands(24, [(1.38, '9c988c'), (1.321, 'ded8c5'), (1.183, 'bdbfb6'),
                 (1.068, 'a8b2af'), (0.908, '7b898e')], reflection, False)
    k.box(-1.3, 1.38, -4.882, 5.49, 0.02, 0.024, 'd1d4ca', 'ft')
    k.box(-1.3, 0.481, -4.612, 5.4, 0.782, 0.618, '7d888d', 'fr')
    for i in range(6):
        x = -3.55 + i * 0.901
        k.box(x, 0.456, -4.294, 0.887, 0.707, 0.018, 'aeb5b6', 'f')
        k.box(x, 0.727, -4.267, 0.28, 0.028, 0.036, DARK, 'ft')
    # Recess the sink between two worktops rather than penetrating a solid top.
    k.box(-2.161, 0.875, -4.606, 3.766, 0.05, 0.684, 'd8d9d2', 'ftr')
    k.box(1.059, 0.875, -4.606, 0.774, 0.05, 0.684, 'd8d9d2', 'ftlr')
    for z in (-4.856, -4.356):
        k.box(0.197, 0.875, z, 0.95, 0.05, 0.184, 'c5cac7', 'ft')
    for x in (-0.208, 0.602):
        k.box(x, 0.875, -4.606, 0.14, 0.05, 0.316, 'c5cac7', 'ftlr')
    k.box(0.197, 0.839, -4.606, 0.669, 0.01, 0.316, '5d7174', 't')
    k.turn(0.21, -4.57, [(0.046, 0.845, '829295'), (0.037, 0.846, '383f42')], 10)
    k.turn(0.252, -4.819, [(0.041, 0.9, '687275'), (0.035, 0.988, PEWT)], 8, shine=True)
    k.tube([(0.252, 0.985, -4.819), (0.252, 1.232, -4.819), (0.252, 1.279, -4.793),
            (0.252, 1.302, -4.742), (0.252, 1.302, -4.684), (0.252, 1.27, -4.626),
            (0.252, 1.192, -4.613)], 0.016, 'e0e7e3', (1, 0, 0), 8)
    k.turn(0.252, -4.613, [(0.023, 1.183, DARK), (0.023, 1.221, PEWT)], 8)
    k.tube([(0.251, 0.97, -4.819), (0.349, 1.012, -4.819)], 0.012, PEWT)
    # Vent canopy and baffles. The kitchen aisle stays clear for the cook.
    k.box(-2.39, 2.436, -4.499, 2.953, 0.469, 0.88, '9ea9ac')
    k.box(-2.39, 2.216, -4.046, 3.017, 0.088, 0.074, '828888')
    k.box(-2.39, 2.156, -4.115, 2.81, 0.03, 0.101, LIGHT, 'frlu')
    k.box(-2.39, 2.19, -4.558, 2.82, 0.039, 0.567, '484d4f', 'fu')
    for i in range(16):
        k.box(-3.68 + i * 0.17, 2.166, -4.558, 0.097, 0.018, 0.549, 'a4aba8', 'ufr')
    # Stainless cold storage is only glimpsed past the divider.
    k.box(3.74, 1.01, -4.52, 1.2, 2.016, 0.79, '666e76', 'ftl')
    k.box(3.74, 1.524, -4.082, 1.162, 0.016, 0.016, '666666', 'f')
    k.box(3.74, 0.143, -4.073, 1.139, 0.141, 0.044, '8c9391', 'flr')
    for i in range(4):
        k.box(3.74, 0.097 + i * 0.029, -4.047, 1.065, 0.012, 0.009, '454648', 'f')
    for x in (3.442, 4.038):
        k.box(x, 1.026, -4.105, 0.574, 1.778, 0.034, 'bac3c5', 'ftlr')
        handle = x + (0.204 if x < 3.74 else -0.204)
        k.box(handle, 1.073, -4.04, 0.038, 0.473, 0.034, '60676a', 'flrt')
        for y in (0.851, 1.301):
            k.box(handle, y, -4.065, 0.048, 0.041, 0.061, '444c4d', 'flrt')


def cookware(k):
    z = -4.58
    for x in (-3.30, -2.40, -1.50):
        k.turn(x, z, [(0.207, 0.901, '24272b'), (0.19, 0.929, '414647')], 12)
        k.turn(x + 0.327, -4.239, [(0.03, 0.784, CHAR), (0.028, 0.811, '535255')], 8)
        k.box(x + 0.327, 0.798, -4.263, 0.054, 0.033, 0.075, DARK, 'ftlr')
    # Aluminium stockpot with rolled edge, recessed lid and loop handles.
    k.turn(-3.30, z, [(0.175, 0.931, '656b71'), (0.191, 0.959, PEWT),
                      (0.191, 1.228, 'c6cccf'), (0.2, 1.242, 'f4efe3'),
                      (0.194, 1.252, '656b71'), (0.183, 1.276, 'dedfd4'),
                      (0.071, 1.303, PEWT)], 16, shine=True)
    for s in (-1, 1):
        k.tube([(-3.30 + s * 0.185, 1.19, z - 0.055), (-3.30 + s * 0.257, 1.211, z - 0.049),
                (-3.30 + s * 0.257, 1.211, z + 0.049), (-3.30 + s * 0.185, 1.19, z + 0.055)],
               0.013, DARK, (0, 1, 0))
    k.tube([(-3.36, 1.30, z), (-3.35, 1.357, z), (-3.25, 1.357, z), (-3.24, 1.30, z)], 0.016, CHAR)
    k.turn(-2.4, z, [(0.122, 0.931, CHAR), (0.164, 1.038, '554236'), (0.168, 1.069, CHAR),
                     (0.145, 1.068, '4c3529'), (0.14, 1.058, SOUP)], 14)
    k.turn(-1.5, z, [(0.089, 0.931, CHAR), (0.183, 0.974, '454248'),
                     (0.226, 1.071, CHAR), (0.219, 1.076, '868884'),
                     (0.159, 0.998, '4e3429')], 18)
    k.tube([(-1.341, 1.033, -4.582), (-1.088, 1.125, -4.535)], 0.026, '514740')
    k.tube([(-1.183, 1.088, -4.554), (-0.978, 1.172, -4.51)], 0.031, '3e3431')
    # Small garnishes sit on the broth and in the wok rather than on the
    # cooking surface. Muted edges, sliced leeks and the dark glaze remain
    # readable through the window, even when the hall lights are disabled.
    for i in range(7):
        x, v = -2.4 + sin(i * 2.68) * 0.081, z + cos(i * 2.68) * 0.078
        k.turn(x, v, [(0.018, 1.058, 'b54523'), (0.014, 1.069, 'eac579')], 6)
    for i in range(11):
        px, pz = -1.5 + sin(i * 1.75) * 0.077, z + cos(2.45 * i) * 0.074
        col = ('be3d1f', 'd2611e', '9da64c', '57813c', 'deb952')[i % 5]
        h = 1.014 + 0.011 * sin(1.78 * i)
        k.tube([(px - 0.054, 1.006, pz), (px, h, pz + 0.01), (px + 0.055, 1.005, pz - 0.018)],
               0.014, col, (0, 1, 0), 5)

    # A rice warmer with a split lid and carry handle.
    k.turn(1.088, z, [(0.166, 0.901, '685857'), (0.193, 0.933, IVORY),
                       (0.20, 1.12, 'e6e1d4'), (0.203, 1.135, DARK),
                       (0.198, 1.158, PEWT), (0.16, 1.192, IVORY)], 14)
    k.box(1.088, 1.04, -4.381, 0.161, 0.083, 0.029, '524b42', 'ftrl')
    k.box(1.088, 1.062, -4.364, 0.092, 0.017, 0.008, 'a2ceb8', 'f')
    k.tube([(0.98, 1.18, z), (1.01, 1.228, z), (1.16, 1.228, z), (1.19, 1.18, z)], 0.014, CHAR)


def towel(k, x, z, h, width):
    def fold(i, t):
        shift = 0.008 * sin(i * 2.1)
        y, depth, col = t
        return (x + width * (i / 10 - 0.5), h + y + 0.003 * cos(i), z + depth + shift), col
    k.bands(11, [(0.0, -0.134, 'e4dfcf'), (0.0, -0.021, 'e4dfcf'),
                 (-0.014, 0, 'f6ede4'), (-0.139, 0, 'dddece'),
                 (-0.16, 0, '487671'), (-0.168, 0, '548074'),
                 (-0.18, 0, 'd9d7bf')], fold, False)


def service(k):
    # Bowls nest rather than repeat in a line. Two shelves stand off the wall.
    z = -4.719
    for y, x, span in ((1.446, 0.31, 1.84), (1.878, 0.171, 2.234)):
        k.box(x, y, z, span, 0.036, 0.35, 'abb8bd')
        k.box(x, y + 0.013, z + 0.18, span, 0.01, 0.013, 'e4ded3', 'ft')
        for s in (-1, 1):
            k.tube([(x + s * span * 0.394, y - 0.19, -4.923),
                    (x + s * span * 0.394, y - 0.017, -4.591)], 0.013, '788283', (1, 0, 0))
    for i in range(5):
        x = -0.691 + 0.412 * i
        r = 0.12 if i == 2 or i == 4 else 0.104
        for j in range((3, 4, 3, 2, 3)[i]):
            y = 1.896 + j * 0.036
            k.turn(x, z, [(r * 0.51, y, '9e9b85'), (r, y + 0.058, 'ebe8db'),
                          (r, y + 0.064, 'faf9ec')], 10)
    for i, color in enumerate(('b23c22', 'ebc056', '73382b', 'efe5cd', '6c8839', 'd96632', '75422e')):
        x = -0.425 + i * 0.231
        y = 1.598 + (i % 3) * 0.022
        k.turn(x, z, [(0.057, 1.465, shade(color, 0.53)), (0.063, 1.49, color),
                      (0.063, y, color), (0.043, y + 0.032, color),
                      (0.046, y + 0.033, 'faf3d9'), (0.046, y + 0.055, 'dbd6c0'),
                      (0.017, y + 0.06, 'fdf2df'), (0.009, y + 0.105, color)], 9, shine=True)
        if i % 2 == 0:
            k.turn(x, z, [(0.0638, 1.519, 'e8d6af'), (0.0638, 1.573, 'f1e0b7')], 9, cap=False)
            k.turn(x, z, [(0.064, 1.526, color), (0.064, 1.532, color)], 9, cap=False)
    # Ladles curve forward from hooks. Keep the wall behind the chef visible.
    k.tube([(-2.851, 1.89, -4.846), (-1.10, 1.89, -4.846)], 0.011, PEWT)
    for x in (-2.826, -1.144):
        k.tube([(x, 1.89, -4.917), (x, 1.89, -4.845)], 0.017, DARK, (1, 0, 0))
    for j, x in enumerate((-2.65, -2.16, -1.815, -1.46)):
        y = 1.38 + 0.099 * cos(j * 3.26)
        k.tube([(x, 1.86, -4.878), (x, 1.917, -4.858), (x, 1.902, -4.812),
                (x, 1.862, -4.811), (x + 0.03, y, -4.781)], 0.011, '596465', (1, 0, 0))
        k.tube([(x + 0.004, 1.797, -4.806), (x + 0.014, 1.658, -4.796)],
               0.017, '564338' if j % 2 else '3b3835')
        r = 0.083 if j == 2 else 0.056
        # Turn the ladle cup towards the diner, not straight at the ceiling.
        start = len(k.pos)
        k.turn(x + 0.03, 0, [(r * 0.35, -0.031, '768085'), (r, 0, 'f8f0da'),
                              (r * 0.9, 0.004, PEWT), (r * 0.48, -0.013, '677579')], 11, shine=True)
        for a in range(start, len(k.pos)):
            px, side, h = k.pos[a]
            k.pos[a] = (px, 4.778 - h, y - r + side + 0.003)
        if j == 2:
            for i in range(8):
                k.box(x + 0.03 + 0.041 * cos(tau * i / 8), y - r + 0.041 * sin(tau * i / 8),
                      -4.782, 0.011, 0.011, 0.002, DARK, 'f')
    # Cutting board and bowls to the left of the basin.
    k.box(-0.608, 0.919, -4.519, 0.54, 0.036, 0.39, 'c98b52', 'ftlr')
    for j in range(4):
        k.box(-0.664 + 0.082 * j, 0.9376, -4.519, 0.002, 0.001, 0.38, 'a86d43', 't')
    for i in range(4):
        k.tube([(-0.758 + i * 0.032, 0.952, -4.64), (-0.573 + i * 0.026, 0.955, -4.433 + i * 0.011)],
               0.015, ('658043', '7a983c', '4d7232', '809b59')[i], (0, 1, 0))
        k.tube([(-0.573 + i * 0.026, 0.955, -4.433 + i * 0.011),
                (-0.552 + i * 0.026, 0.958, -4.382 + i * 0.01)], 0.014, 'dce59f', (0, 1, 0))
    towel(k, 0.566, -4.244, 0.907, 0.175)


def bowl(k, x, z, y, r, h, china=IVORY, n=16):
    k.turn(x, z, [(r * 0.52, y, shade(china, 0.64)), (r * 0.56, y + 0.009, china),
                  (r * 0.84, y + 0.39 * h, shade(china, 0.93)), (r, y + 0.953 * h, china),
                  (r * 0.97, y + h, 'fdfae9'), (r * 0.89, y + 0.861 * h, 'cfcdbf'),
                  (r * 0.68, y + h * 0.47, shade(china, 0.62))], n)


def tray(k):
    # Small reusable place setting: ttukbaegi, rice, kimchi and greens.
    x, z = -1.27, -3.279
    k.box(x, 1.063, z, 0.774, 0.025, 0.44, '59382b', 'flrt')
    for dx in (-0.377, 0.377):
        k.box(x + dx, 1.083, z, 0.02, 0.027, 0.443, '814c33', 'flrt')
    for dz in (-0.212, 0.212):
        k.box(x, 1.083, z + dz, 0.734, 0.027, 0.016, '955d39', 'ftr')
    # Earthenware stew bowl and trivet.
    sx, sz = x - 0.122, z + 0.058
    k.turn(sx, sz, [(0.129, 1.075, '2d2721'), (0.131, 1.092, '704127'),
                    (0.101, 1.094, '432a1e')], 18)
    k.turn(sx, sz, [(0.07, 1.094, CHAR), (0.087, 1.102, '302921'),
                    (0.106, 1.15, '4a372c'), (0.113, 1.157, '221b17'),
                    (0.114, 1.172, '372d29'), (0.11, 1.181, '554239'),
                    (0.099, 1.178, CHAR), (0.096, 1.161, '38241a')], 22)
    k.turn(sx, sz, [(0.096, 1.161, SOUP), (0.093, 1.165, 'bd421c')], 22)
    for dx, dz in ((0.027, 0.022), (-0.051, -0.012), (0.01, -0.046)):
        k.box(sx + dx, 1.164, sz + dz, 0.032, 0.019, 0.029, 'f1c67e', 'ftlr')
    for i in range(9):
        xx, zz = sx + sin(i * 1.83) * 0.054, sz + cos(i * 2.37) * 0.051
        k.turn(xx, zz, [(0.009, 1.165, '45741d'), (0.009, 1.174, '7c9c32'),
                        (0.006, 1.175, 'bfc958'), (0.004, 1.166, '9c4525')], 6)
    # Slightly domed rice with a few distinct grains and a polished steel rim.
    rx, rz = x + 0.091, z + 0.069
    k.turn(rx, rz, [(0.061, 1.076, '454b4d'), (0.077, 1.086, PEWT),
                    (0.081, 1.119, '8d9b9a'), (0.084, 1.148, 'dbe4e1'),
                    (0.086, 1.161, '677274'), (0.088, 1.165, 'fff9e6'),
                    (0.081, 1.169, PEWT)], 16, shine=True)
    k.turn(rx, rz, [(0.078, 1.166, 'd7d2bd'), (0.063, 1.179, 'f3ebd5'),
                    (0.023, 1.184, IVORY)], 14)
    for j in range(9):
        k.turn(rx + cos(j * 1.83) * 0.039, rz + sin(j * 2.6) * 0.035,
               [(0.008, 1.179, 'fff9ee'), (0.005, 1.185, 'fffdf6')], 5, 0.52)
    for i, color in enumerate(('bd3c1b', '55782e', 'de9e46')):
        bx, bz = x - 0.24 + i * 0.186, z - 0.126
        bowl(k, bx, bz, 1.076, 0.074, 0.042, n=13)
        for j in range(5):
            xx, zz = bx + sin(j * 2.4) * 0.033, bz + cos(j * 2.4) * 0.033
            k.box(xx, 1.118 + 0.005 * sin(j), zz, 0.031, 0.027, 0.03,
                  shade(color, 0.83 + j * 0.09), 'ftrl')
        for j in range(3):
            start = (bx + sin(j * 2.5) * 0.024, 1.137, bz + cos(j * 2.5) * 0.026)
            end = (start[0] + 0.009, 1.138, start[2] + 0.004)
            k.tube([start, end], 0.002, 'e3d2a1', (0, 1, 0), 4)
    for i in range(2):
        k.tube([(x + 0.285 + i * 0.014, 1.082, z + 0.15),
                (x + 0.297 + i * 0.014, 1.082, z - 0.138)], 0.004, PEWT, (0, 1, 0))
    k.tube([(x + 0.245, 1.082, z + 0.15), (x + 0.244, 1.083, z - 0.042)], 0.006, PEWT, (0, 1, 0))
    k.turn(x + 0.244, z - 0.084, [(0.018, 1.078, '889497'), (0.025, 1.09, PEWT),
                                 (0.023, 1.094, 'eef1e9'), (0.015, 1.086, 'bdc9c7')], 10, 1.54)


def passware(k):
    # Stacked rice bowls and metal lids. A dark glazed sauce jar, spoon pot
    # and a rinsed jug leave sightlines into the wash station.
    for i, x in enumerate((-2.383, -2.11, -1.879)):
        z = -3.311 + 0.046 * sin(4 * i)
        if i == 2:
            for j in range(3):
                y = 1.05 + j * 0.015
                k.turn(x, z, [(0.091, y, '687171'), (0.094, y + 0.008, 'd7dfdb'),
                              (0.072, y + 0.015, 'b6c2c2')], 12, shine=True)
            k.turn(x, z, [(0.019, 1.095, DARK), (0.028, 1.119, CHAR)], 10)
        else:
            for j in range(3 + i):
                y = 1.05 + j * 0.038
                k.turn(x, z, [(0.069, y, 'a5a092'), (0.098, y + 0.048, IVORY),
                              (0.096, y + 0.061, 'efe2cb')], 14)
            bowl(k, x, z, y + 0.038, 0.101, 0.071)
    for x in (-0.636, -0.41):
        z = -3.245
        k.turn(x, z, [(0.067, 1.05, '463024'), (0.088, 1.084, '703820'),
                      (0.086, 1.133, '875534'), (0.087, 1.141, 'c78a51'),
                      (0.086, 1.146, '844f27'), (0.063, 1.179, '482f21'),
                      (0.076, 1.183, '946745'), (0.022, 1.197, '6c3a29'),
                      (0.027, 1.212, '955a38')], 14, shine=True)
    k.turn(-0.126, -3.33, [(0.081, 1.05, '78785d'), (0.086, 1.175, '456865'),
                           (0.093, 1.188, '81a49d'), (0.08, 1.193, '224845'),
                           (0.072, 1.164, CHAR)], 16)
    for i in range(5):
        x, z = -0.157 + 0.015 * i, -3.344 + 0.009 * i
        h = 1.303 + 0.027 * sin(i * 2.3)
        k.tube([(x, 1.145, z), (x + (i - 2) * 0.026, h, z + 0.016)], 0.006,
               PEWT if i % 2 else '775035')
        if i in (1, 3):
            k.turn(x + (i - 2) * 0.026, z + 0.016,
                   [(0.008, h - 0.003, PEWT), (0.026, h + 0.02, 'a1abae'),
                    (0.025, h + 0.044, PEWT), (0.013, h + 0.053, 'd2d9d4')], 8, 0.4, True)
    # Two neatly folded tea towels in front of the washed cutlery.
    for j in range(2):
        y = 1.061 + j * 0.022
        k.box(-0.083 + 0.006 * j, y, -3.121, 0.278, 0.022, 0.113, 'eee4c8', 'flrt')
        for side in (-0.101, 0.101):
            k.box(-0.083 + 0.006 * j + side, y, -3.121, 0.008, 0.023, 0.115, '5c736a', 'ft')
    x, z = 0.167, -3.344
    k.turn(x, z, [(0.074, 1.05, PEWT), (0.09, 1.074, 'e3e2d2'),
                  (0.091, 1.242, 'eeebd8'), (0.078, 1.258, '565757'),
                  (0.069, 1.272, '383f42'), (0.067, 1.315, DARK)], 15)
    k.tube([(0.25, 1.241, z), (0.295, 1.221, z), (0.311, 1.171, z),
            (0.31, 1.112, z), (0.252, 1.096, z)], 0.013, DARK)
    k.tube([(0.111, 1.238, z), (0.077, 1.28, z), (0.052, 1.281, z)], 0.019, CHAR)


if __name__ == '__main__':
    kitchen = Kitchen()
    for make in (hatch, line, cookware, service, tray, passware):
        make(kitchen)
        print(make.__name__, len(kitchen.pos), 'vertices so far')
    write_glb(kitchen.finish())
