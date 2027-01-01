"""Sew the home textiles in Blender 4.3. Author's design, in metres.

blender -b --factory-startup -t 1 -P scripts/blender/build_home_softgoods.py
One colour mesh per file. No cloth simulation or texture download in the app.
The runtime uses the home's existing woven fabric maps and purchased bed tint.
"""

import json
from math import cos, exp, sin, sqrt, tau
from pathlib import Path
import struct
from subprocess import run

import bpy
from mathutils import Vector


MODELS = Path(__file__).resolve().parents[2] / 'public' / 'zones'


def tint(rgb, light):
    return tuple(max(0, min(1, channel * light)) for channel in rgb)


class Cloth:
    """Make smooth patches with an independent grain direction for each panel."""

    def __init__(self):
        self.points, self.faces, self.colors, self.uvs = [], [], [], []

    def grid(self, across, down, sample, reverse=False, wrap=False):
        base = len(self.points)
        n = len(across)
        for j, t in enumerate(down):
            for i, u in enumerate(across):
                (x, h, z), color, uv = sample(u, t)
                self.points.append((x, -z, h))
                self.colors.append(color)
                self.uvs.append(uv)
                if j and (i or wrap):
                    b = base + (j - 1) * n + i
                    a = b - 1 if i else b + n - 1
                    face = (a, a + n, b + n, b)
                    self.faces.append(face[::-1] if reverse else face)

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        if mesh.validate(verbose=True):
            raise ValueError('Invalid textile topology')
        colors = mesh.color_attributes.new('Weave', 'FLOAT_COLOR', 'POINT')
        for v, rgb in zip(colors.data, self.colors):
            v.color = (*rgb, 1.0)
        grain = mesh.uv_layers.new(name='Grain')
        for loop in mesh.loops:
            grain.data[loop.index].uv = self.uvs[loop.vertex_index]
        for face in mesh.polygons:
            face.use_smooth = True
        mesh.calc_loop_triangles()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def save(obj):
    """Use the mesh normals and tessellation from Blender. No root transforms."""
    mesh, name = obj.data, obj.name
    binary, views, accessors = bytearray(), [], []

    def stream(data, kind, fmt, component, **extras):
        start = len(binary)
        for row in data:
            binary.extend(struct.pack('<' + fmt, *row))
        views.append(dict(buffer=0, byteOffset=start, byteLength=len(binary) - start))
        binary.extend(bytes(-len(binary) % 4))
        accessors.append(dict(bufferView=len(views) - 1, componentType=component,
                              type=kind, count=len(data), **extras))
        return len(accessors) - 1

    def y_up(v):
        return v.x, v.z, -v.y

    xyz = [y_up(v.co) for v in mesh.vertices]
    uv = [None] * len(xyz)
    for loop in mesh.loops:
        uv[loop.vertex_index] = mesh.uv_layers.active.data[loop.index].uv[:]
    rgba = [tuple(round(255 * c) for c in attr.color)
            for attr in mesh.color_attributes['Weave'].data]
    assert len(xyz) < 65536
    pos = stream(xyz, 'VEC3', '3f', 5126,
                 min=list(map(min, zip(*xyz))), max=list(map(max, zip(*xyz))))
    normal = stream([y_up(v.normal) for v in mesh.vertices], 'VEC3', '3f', 5126)
    color = stream(rgba, 'VEC4', '4B', 5121, normalized=True)
    tex = stream(uv, 'VEC2', '2f', 5126)
    index = stream([(v,) for f in mesh.loop_triangles for v in f.vertices], 'SCALAR', 'H', 5123)
    attributes = dict(POSITION=pos, NORMAL=normal, COLOR_0=color, TEXCOORD_0=tex)
    primitive = dict(attributes=attributes, indices=index)
    doc = dict(asset=dict(version='2.0', generator='Blender / KoreaWorld home textiles'),
               scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)],
               buffers=[dict(byteLength=len(binary))], bufferViews=views, accessors=accessors,
               meshes=[dict(name=name, primitives=[primitive])])
    js = json.dumps(doc, separators=(',', ':')).encode('utf8')
    js += b' ' * (-len(js) % 4)
    header = struct.pack('<4sIII4s', b'glTF', 2, 28 + len(js) + len(binary), len(js), b'JSON')
    result = header + js + struct.pack('<I4s', len(binary), b'BIN\0') + binary
    p = MODELS / ('interior-home-' + name + '.glb')
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(result)
    run(["node", "scripts/watermark-assets.mjs", "--file", str(p)], cwd=MODELS.parents[1], check=True)
    print(p.name, len(result), 'bytes,', len(xyz), 'vertices,', len(mesh.loop_triangles), 'faces')


def duvet():
    # Queen size. The second and third rows turn over at the head. Closely
    # spaced pairs around the teal band form the two raised edges of a throw.
    # Entries are longitudinal position, height, relative light and fabric V.
    rows = [
        (0.006, -0.099, 0.42, 0.001), (-0.004, -0.025, 0.72, 0.015),
        (-0.007, 0.017, 0.91, 0.038), (0.008, 0.031, 0.96, 0.059),
        (0.051, 0.024, 0.98, 0.100), (0.105, 0.026, 0.95, 0.143),
        (0.124, 0.021, 0.85, 0.149), (0.128, 0.009, 0.64, 0.154),
        (0.132, -0.012, 0.47, 0.158), (0.150, -0.003, 0.86, 0.179),
    ]
    for i in range(1, 15):
        rows.append((0.15 + 0.5 * i / 15, 0, 1, 0.179 + 0.454 * i / 15))
    rows.extend([
        (0.649, -0.004, 0.73, 0.637), (0.655, 0.008, 0.78, 0.650),
        (0.665, 0.014, 0.99, 0.664), (0.689, 0.009, 0.98, 0.685),
        (0.75, 0.009, 0.95, 0.738), (0.817, 0.010, 0.96, 0.789),
        (0.849, 0.014, 0.98, 0.815), (0.859, 0.009, 0.76, 0.831),
        (0.863, -0.005, 0.78, 0.839), (0.886, 0, 0.98, 0.864),
        (0.946, 0, 1, 0.908), (1.0, 0, 1, 0.935), (1.23, 0, 0.94, 0.947),
        (1.51, 0, 0.9, 0.957), (1.87, 0, 0.85, 0.981), (2.0, 0, 0.79, 0.995),
    ])

    def sample(u, row):
        t, loft, lighting, v = row
        a, b = max(0, abs(u) - 1), max(0, t - 1)
        k = min(1, t)
        # Tension runs from the tucked upper edge towards either hanging
        # corner. Creases are deeper at the hem and taper into the flat quilt.
        ripple = sin(31 * k + 2 * u) + 0.64 * sin(52 * k - 0.8 * u)
        cross = sin(12 * u + 4 * k) + 0.67 * sin(21 * u - 7 * k)
        fold = sin(6 * u - 8 * k) + 0.65 * cos(4 * u + 13 * k)
        outside = min(1, abs(u)) ** 4
        height = 0.616 + loft + 0.006 * fold + 0.004 * (ripple * outside + cross)
        height -= a * a * (0.212 + 0.011 * ripple) + b * b * (0.235 + 0.009 * cross)
        height += 0.145 * (a * b) ** 2
        x = 0.701 * min(1, abs(u)) + (0.071 + 0.004 * ripple) * sin(a * 1.66)
        z = -0.496 + 1.434 * k + (0.095 + 0.003 * cross) * sin(1.66 * b)
        z += (1 - 0.80 * k) * (0.009 * sin(4 * u + 9 * k) + 0.014 * a * cos(4 * k + u))
        shade = lighting * (0.969 + 0.018 * fold + 0.021 * ripple * outside)
        return ((-x if u < 0 else x, height, z),
                tint((1, 0.992, 0.974), shade), (0.5 + 0.245 * u, 1 - v))

    cloth = Cloth()
    edges = [1.24, 1.51, 1.85, 2.0]
    cloth.grid([-a for a in reversed(edges)] + [i / 13 for i in range(-13, 14)] + edges, rows, sample)
    return cloth.finish('duvet')


def cord(cloth, points, radius, color, axis, closed=False):
    pts = [Vector(p) for p in points]
    sides = 5 if closed else 4

    def sample(j, i):
        k = i % len(pts)
        lo = pts[k - 1] if closed else pts[max(k - 1, 0)]
        hi = pts[(k + 1) % len(pts)] if closed else pts[min(k + 1, len(pts) - 1)]
        tangent = (hi - lo).normalized()
        side = tangent.cross(axis).normalized()
        outward = side.cross(tangent)
        phi = j * tau / sides
        point = pts[k] + radius * (cos(phi) * side + sin(phi) * outward)
        return point, color, (0.4, 0.4)

    cloth.grid(range(sides), range(len(pts) + int(closed)), sample, wrap=True)


def pillow(cloth, s, fabric, edging):
    # Two slightly different square envelopes. The front and back bulge
    # independently towards a stitched outer seam which is piped once.
    def sample(a, b, face=1):
        horizontal, vertical = 1 - a * a, 1 - b * b
        pleat = sin(14 * a + b) * b ** 4 + cos(12 * b - a) * a ** 4
        volume = (horizontal * vertical) ** 0.61
        tuft = exp(-40 * (a * a + b * b))
        x = s * 0.451 + 0.204 * a * (0.965 + 0.046 * b * b) + s * 0.019 * b
        h = 0.609 + 0.191 * b * (0.946 + 0.054 * a * a) - s * 0.017 * a
        z = -0.11 - 0.031 * b + s * 0.012 * a - 0.004 * pleat
        z += face * (0.094 - 0.019 * pleat - 0.033 * tuft) * volume
        shade = 0.73 + 0.26 * volume - 0.22 * tuft - 0.065 * pleat
        shade *= 0.68 + 0.32 * min(1, (1 + b) * 2.5)
        return (x, h, z), tint(fabric, shade), ((1 + a) * 0.5, (1 + b) * 0.5)

    grid = [i / 8 for i in range(-8, 9)]
    cloth.grid(grid, grid, sample, reverse=True)
    cloth.grid(grid, grid, lambda a, b: sample(a, b, -1))
    edge = [(a, -1) for a in grid[:-1]] + [(1, b) for b in grid[:-1]]
    edge += [(-a, -b) for a, b in edge]
    cord(cloth, [sample(a, b)[0] for a, b in edge], 0.0035, edging, Vector((0, 0, 1)), True)


def bench(cloth, back):
    """Shared long seat and buttoned back. The usable height stays at 44 cm."""
    oatmeal, cord_color = (0.475, 0.411, 0.321), (0.263, 0.212, 0.145)
    width, reach = 0.617, 0.162 if back else 0.30
    radius, depth = 0.055, 0.20 if back else 0.176

    def sample(u, v):
        a, b = max(0, abs(u) - 1), max(0, abs(v) - 1)
        plane = min(1, max(-1, u)), min(1, max(-1, v))
        distance = max(a, b)
        theta = min(distance, 1) * tau / 4
        hem = max(0, distance - 1)
        r = radius * sin(theta) * (1 - hem * hem * 0.16) / (sqrt(a * a + b * b) or 1)
        x = width * plane[0] + r * a * plane[0]
        y = reach * plane[1] + r * b * plane[1]
        sag = radius * (1 - cos(theta)) + hem * (depth - radius)
        loft = max(0, (1 - plane[0] ** 2) * (1 - plane[1] ** 2))
        pressure = exp(-85 * (abs(x) - 0.46) ** 2 - 34 * (y + 0.18) ** 2)
        light = 1 - 0.095 * plane[0] ** 4 - 0.34 * hem
        if back:
            # Draw the fabric into each covered button around lumbar height.
            button = 4 * width / 14
            dx = x - button * round(x / button)
            tuft = exp(-510 * (dx * dx + 0.54 * y * y))
            point = (x, 0.613 + y, -0.231 - sag - y * 0.16 + (0.025 - 0.022 * tuft) * loft)
            light *= 1 - 0.09 * tuft * loft - 0.27 * pressure
        else:
            point = (x, 0.436 - sag + 0.005 * loft - 0.009 * pressure, 0.061 + y)
            light *= 1 - 0.43 * pressure - 0.16 * max(0, -plane[1]) ** 3
        return point, tint(oatmeal, light), (0.5 + u * 0.25, 0.50 + v * 0.028)

    def axis(steps):
        outer = [1.37, 1.66, 1.99, 2.34, 2.82, 3]
        return [-a for a in reversed(outer)] + [i / steps for i in range(-steps, steps + 1)] + outer

    us, vs = axis(14), axis(7)
    first = len(cloth.points)
    cloth.grid(us, vs, sample, reverse=back)
    # Close the back and underside for views from the adjacent room.
    n, m = len(us), len(vs)
    rim = [first + i for i in range(n - 1)]
    rim += [first + n - 1 + j * n for j in range(m - 1)]
    rim += [first + n * m - 1 - i for i in range(n - 1)]
    rim += [first + (m - 1 - j) * n for j in range(m - 1)]
    center = len(cloth.points)
    cloth.points.append((0, 0.445, 0.613) if back else (0, -0.061, 0.26))
    cloth.colors.append(tint(oatmeal, 0.7))
    cloth.uvs.append((0.5, 0.5))
    for i, j in zip(rim, rim[1:] + rim[:1]):
        cloth.faces.append((j, i, center) if back else (i, j, center))

    if back:
        for thread in range(-8, 9, 4):
            x, h, z = sample(thread / 14, 0)[0]

            def button_face(j, band):
                angle, radius, height = j * tau / 8, band[0], band[1]
                point = (x + radius * cos(angle), h + radius * sin(angle), z + height)
                return point, tint(oatmeal, band[2]), (0.5, 0.5)

            rings = [(0.012, -0.004, 0.33), (0.011, 0.008, 0.75), (0.008, 0.011, 0.92)]
            cloth.grid(range(8), rings, button_face, reverse=True, wrap=True)
            cloth.faces.append(tuple(range(len(cloth.points) - 8, len(cloth.points))))

    hem = 1.66
    border = [(a, -hem) for a in us if -hem <= a < hem]
    border += [(hem, b) for b in vs if -hem <= b < hem]
    border += [(-a, -b) for a, b in border]
    normal = Vector((0, 0, 1)) if back else Vector((0, 1, 0))
    cord(cloth, [sample(a, b)[0] for a, b in border], 0.0036, cord_color, normal, True)



def cushions():
    cloth = Cloth()
    bench(cloth, False)
    bench(cloth, True)
    pillow(cloth, -1, (0.055, 0.179, 0.187), (0.142, 0.28, 0.282))
    pillow(cloth, 1, (0.57, 0.195, 0.082), (0.67, 0.31, 0.163))
    # A small cotton blanket passes over the arm and folds twice at the
    # front. Its short fringe follows the last row instead of floating.
    flax, sky = (0.875, 0.749, 0.547), (0.174, 0.266, 0.27)

    def sample(u, v):
        a, b = max(0, abs(u) - 1), max(0, v - 1)
        fold = sin(6 * u - 1.5 * v) + 0.4 * cos(8 * u + 1.2 * v)
        h = 0.631 + 0.009 * fold - 0.185 * a * a - 0.23 * b * b + 0.071 * a * b
        h += 0.012 * b * cos(u * 2.5) + 0.007 * a * sin(v * 7.5)
        x = 0.79 + (1 if u > 0 else -1) * (min(abs(u), 1) * 0.071 + sin(1.64 * a) * 0.067)
        z = -0.236 + 0.603 * min(v, 1) + sin(1.59 * b) * (0.101 + 0.009 * fold)
        z += 0.004 * sin(8 * u + v)
        stripe = 1.13 <= v < 1.27 or 1.36 <= v < 1.66 or 1.77 <= v < 1.87
        light = 0.86 + 0.087 * fold - 0.12 * a
        return (x, h, z), tint(sky if stripe else flax, light), (u * 0.22 + 0.5, 1 - 0.5 * v)

    edges = [1.2, 1.41, 1.6, 1.84, 2]
    span = [-a for a in reversed(edges)] + [i / 8 for i in range(-8, 9)] + edges
    front = [1.12, 1.14, 1.25, 1.28, 1.35, 1.37, 1.5, 1.65, 1.68, 1.76, 1.78, 1.86, 1.88, 1.97, 2]
    cloth.grid(span, [i / 12 for i in range(13)] + front, sample)
    for i, u in enumerate(span[1:-1]):
        x, h, z = sample(u, 2)[0]
        length = 0.058 + 0.012 * sin(i * 1.37)
        points = [(x + 0.004 * sin(i + t * 2.5), h - length * t, z + t * 0.004)
                  for t in (0, 0.35, 1)]
        cord(cloth, points, 0.0026, flax, Vector((0, 0, 1)))
    return cloth.finish('cushion')


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for piece in (duvet(), cushions()):
        save(piece)
