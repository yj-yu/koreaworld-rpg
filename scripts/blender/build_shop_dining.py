"""Korean diner seating, original model set for the seven T7 placements.

blender -b --factory-startup -t 1 -P scripts/blender/build_shop_dining.py

Each scene is one complete table and its four seats, centred at floor height.
The game no longer loads this set (public/interact/rooms/rest.js draws the tables).
The helpers here still build the home and bakery furniture.
"""

from math import cos, pi, sin, sqrt, tau
from pathlib import Path
from subprocess import run
import json
import struct
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_shop_kitchen import Kitchen, shade


STEEL, IRON = 'bac2c1', '2e2b2b'


def rounded(k, x, z, profile, steps=3, lid=True):
    """Stack a small number of rings, with independent radii for the piping."""
    def sample(i, row):
        w, d, h, radius, c = row
        side, j = divmod(i, steps)
        a = (side + j / (steps - 1)) * pi / 2
        u = (w / 2 - radius) * (1 if side in (0, 3) else -1)
        v = (d / 2 - radius) * (1 if side < 2 else -1)
        return (x + u + cos(a) * radius, h, z + v + sin(a) * radius), c

    n = steps * 4
    base = len(k.pos)
    k.bands(n, profile, sample)
    k.faces.append(tuple(range(base, base + n)))
    if lid:
        k.faces.append(tuple(len(k.pos) - 1 - i for i in range(n)))


def panel(k, x, z, w, d, y, color, boards=7):
    # Planks run along the seat row. Each board has a warmer growth line.
    # The surface stays level so trays and chopsticks meet the table at 75 cm.
    for i in range(boards):
        a, b = z - d / 2 + d * i / boards, d / boards
        tint = shade(color, 1 + 0.097 * sin(7.8 * i))
        for row in range(3):
            edges = [a, a + 0.21 * b, a + 0.974 * b, a + b]
            left, right = x - w / 2, x + w / 2
            u, v = edges[row], edges[row + 1]
            light = [(0.92, 1.01, 0.89, 0.92), (1.09, 0.99, 1, 0.96), (0.56,) * 4][row]
            k.quad([(left, y, v), (right, y, v), (right, y, u), (left, y, u)], tint, light)


def table(k, kind):
    base, face, rim = {
        'bap': ('865737', 'b07a51', 'bb895a'),
        'pub': ('603425', '875034', 'ac6336'),
        'chicken': ('6b3927', '975732', 'b67946'),
        'grill': ('503b30', '805e49', '986949'),
    }[kind]
    rounded(k, 0, 0, [(1.266, 0.766, 0.69, 0.022, '453327'),
                      (1.276, 0.776, 0.708, 0.029, base),
                      (1.298, 0.798, 0.717, 0.037, '593827'),
                      (1.30, 0.80, 0.741, 0.038, rim),
                      (1.289, 0.789, 0.749, 0.034, face),
                      (1.225, 0.725, 0.75, 0.001, rim)], lid=False)
    panel(k, 0, 0, 1.225, 0.725, 0.75, face)
    if kind == 'grill':
        return
    for s in (-1, 1):
        k.box(s * 0.58, 0.658, 0, 0.042, 0.077, 0.623, '363130', 'flru')
        k.box(0, 0.664, s * 0.327, 1.119, 0.061, 0.032, '50382b', 'fbu')
        k.box(s * 0.58, 0.172, 0, 0.024, 0.024, 0.611, IRON, 'rlut')
        for t in (-1, 1):
            k.box(s * 0.58, 0.36, t * 0.33, 0.044, 0.69, 0.044, IRON, 'fblr')
            k.box(s * 0.58, 0.013, t * 0.33, 0.047, 0.026, 0.047, '4a4341', 'fblrt')


def canteen(k):
    # Open handhold cut through a bent plywood back, viewed from either side.
    # The continuous uprights meet the back rather than stopping at the seat.
    for s in (-1, 1):
        x = s * 0.181
        k.tube([(x, 0.001, -0.174), (x, 0.449, -0.166),
                (x, 0.705, -0.174)], 0.013, IRON, (1, 0, 0), 5)
        k.tube([(x, 0.001, 0.17), (x, 0.423, 0.152)], 0.016, IRON, (1, 0, 0), 5)
        k.box(x, 0.283, -0.006, 0.019, 0.018, 0.324, '49403a', 'lrut')
    k.box(0, 0.4, 0.153, 0.363, 0.037, 0.021, IRON, 'fbu')
    rounded(k, 0, 0, [(0.403, 0.385, 0.407, 0.038, '392418'),
                      (0.42, 0.4, 0.424, 0.044, '77503b'),
                      (0.42, 0.4, 0.445, 0.041, '55311f'),
                      (0.404, 0.383, 0.465, 0.039, '825338'),
                      (0.358, 0.338, 0.47, 0.036, '805238')])
    xs = [-0.207, -0.184, -0.092, -0.074, 0, 0.074, 0.092, 0.184, 0.207]
    n = len(xs)
    start = len(k.pos)
    for side in (-1, 1):
        for j in range(4):
            for x in xs:
                a, r = abs(x), (x / 0.21) ** 2
                bottom = 0.685 + (0.014 if a > 0.19 else 0)
                top = 0.981 - 0.025 * r - (0.009 if a > 0.19 else 0)
                dy = 0.008 if 0.08 < a < 0.10 else 0
                z = -0.192 + 0.024 * r + side * 0.014
                y = [bottom, 0.839 + dy, 0.886 - dy, top][j]
                height = [0.78, 0.985, 0.903, 1.07][j]
                k.point((x, y, z), shade('a0653e', height * (1 + 0.105 * sin(80 * x))))
    for j in range(3):
        for i in range(n - 1):
            if j == 1 and 2 <= i < 6:
                continue
            a = start + j * n + i
            back = (a, a + n, a + n + 1, a + 1)
            k.faces += [back, tuple(v + 4 * n for v in reversed(back))]
    # Bridge the exposed outer boundary and the four sides of the grip.
    border = list(range(n - 1)) + [n - 1, 2 * n - 1, 3 * n - 1]
    border += list(range(4 * n - 1, 3 * n, -1)) + [3 * n, 2 * n, n]
    grip = [n + i for i in range(6, 1, -1)] + [2 * n + i for i in range(2, 7)]
    for loop in (border, grip):
        for i, j in zip(loop, loop[1:] + loop[:1]):
            a, b = start + i, start + j
            k.faces.append((a, b, b + 4 * n, a + 4 * n))


def drum(k, grill):
    # Vinyl-topped clothes storage stools, rolled steel or a red painted drum.
    body, ring = ('9fa8ac', 'd4dacc') if grill else ('a03f2a', 'c25a38')
    k.turn(0, 0, [(0.159, 0, IRON), (0.17, 0.019, ring),
                  (0.163, 0.336, body),
                  (0.171, 0.352, ring), (0.166, 0.375, '353333'),
                  (0.175, 0.402, '373436'), (0.169, 0.442, '524640'),
                  (0.15, 0.454, '3a3635'), (0.119, 0.455, IRON)], 12, shine=True)
    k.box(0, 0.364, -0.17, 0.075, 0.029, 0.018, '696561', 'lrbt')
    k.tube([(-0.049, 0.344, -0.165), (-0.04, 0.289, -0.186),
            (0.04, 0.289, -0.186), (0.049, 0.344, -0.165)], 0.006, STEEL, n=4)


def brazier(k):
    # Low pedestal and removable grill. The original emissive disc at .786
    # remains visible between the bars, without crossing any of the trays.
    k.box(0, 0.02, 0, 0.6, 0.04, 0.5, IRON, 'fbtlr')
    k.turn(0, 0, [(0.091, 0.04, '312f2d'),
                  (0.091, 0.558, '383635'),
                  (0.19, 0.69, '31302c')], n=8, cap=False)
    k.turn(0, 0, [(0.209, 0.749, '33312e'), (0.210, 0.765, '676767'),
                  (0.206, 0.772, 'aeb8b8'), (0.182, 0.772, '282624'),
                  (0.175, 0.789, '77746d'), (0.158, 0.792, '302820'),
                  (0.153, 0.778, '412719')],
           n=16, shine=True)
    for j in range(-5, 6):
        x = 0.026 * j
        d = 2 * sqrt(0.165**2 - x**2)
        k.box(x, 0.795, 0, 0.012, 0.009, d, '60584f', 'lrt')

    # Telescopic individual hood. Inside turned lip and recess darken the
    # mouth from a seated perspective, the collar catches the ceiling light.
    k.turn(0, 0, [(0.073, 1.476, '161414'), (0.243, 1.265, '352821'),
                  (0.257, 1.25, '97774b'), (0.278, 1.254, 'dac086'),
                  (0.278, 1.28, 'c1a36b'), (0.26, 1.287, STEEL),
                  (0.114, 1.497, 'e3dace'), (0.11, 1.601, STEEL),
                  (0.119, 1.608, '968060'), (0.119, 1.646, 'dcc18b'),
                  (0.097, 1.654, '736859'), (0.097, 2.217, STEEL),
                  (0.11, 2.224, '696563'), (0.11, 2.296, 'bab3a4'),
                  (0.086, 2.313, '756d61'), (0.086, 3.2, 'bebfb8')],
           n=10, shine=True, cap=False)
    k.turn(0, 0, [(0.079, 1.471, '151313')], n=10)
    k.faces[-1] = tuple(reversed(k.faces[-1]))
    k.box(0.11, 1.63, 0, 0.055, 0.025, 0.039, '634032', 'rufbt')


def add_part(k, piece, x, z, angle):
    # Positions here are already in Blender basis (X, -Z, Y).
    start = len(k.pos)
    c, s = cos(angle), sin(angle)
    k.pos.extend((x + c * u - s * v, -z + s * u + c * v, y) for u, v, y in piece.pos)
    k.colors.extend(piece.colors)
    k.faces.extend(tuple(start + i for i in face) for face in piece.faces)


def glasses(k, kind):
    # Keep the metal cups and the two bottles in their original positions.
    # Glazed glass is suggested in the vertex colours without transparency.
    for z in (-0.2, 0.2):
        k.turn(-0.57, z, [(0.029, 0.75, '828a8c'), (0.035, 0.839, 'd4e2e3'),
                          (0.03, 0.839, 'bfc5c3'), (0.026, 0.812, '444346')], 8, shine=True)
    if kind == 'bap':
        return
    for x in (-0.27, 0.27):
        beer = kind == 'chicken' and x < 0
        body, side, neck = ('5c2811', '884623', '543123') if beer else ('1e5337', '499361', '215136')
        k.turn(x, 0, [(0.032, 0.75, body), (0.035, 0.866, side), (0.032, 0.893, neck),
                     (0.015, 0.922, side), (0.015, 0.978, neck),
                     (0.016, 0.99, 'd6caa8' if beer else 'ced7d1')], 8, shine=True)
    k.turn(0.35, 0, [(0.019, 0.75, 'aaa894'), (0.025, 0.818, 'e5ece7'),
                     (0.021, 0.818, 'f2f5ef'), (0.017, 0.794, '887766')], 8, shine=True)


def seating(kind):
    k, seat = Kitchen(), Kitchen()
    table(k, kind)
    glasses(k, kind)
    if kind == 'bap':
        canteen(seat)
    else:
        drum(seat, kind == 'grill')
    if kind == 'grill':
        brazier(k)
    for side in (-1, 1):
        for u in (-0.35, 0.35):
            add_part(k, seat, u, side * 0.65, pi if side > 0 else 0.0)
    return k


def save_pack(path, parts, limit, byte_limit):
    """One signed GLB, independent scenes and one indexed primitive per mesh."""
    binary, views, accessors, meshes = bytearray(), [], [], []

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

    for name, k in parts.items():
        m = k.finish()
        m.name = name
        obj = next(o for o in bpy.context.scene.objects if o.data == m)
        obj.name = name
        obj.hide_render = bool(meshes)
        coords = [y_up(v.co) for v in m.vertices]
        print(name, len(coords), 'vertices,', len(m.loop_triangles), 'triangles')
        if len(coords) >= 65536 or len(m.loop_triangles) > limit:
            raise ValueError(name + ' exceeds geometry budget')
        normals = [y_up(v.normal) for v in m.vertices]
        colors = [tuple(round(c * 255) for c in v.color) for v in m.color_attributes['Patina'].data]
        pos = add(coords, '3f', 'VEC3', 5126,
                  min=list(map(min, zip(*coords))), max=list(map(max, zip(*coords))))
        normal = add(normals, '3f', 'VEC3', 5126)
        color = add(colors, '4B', 'VEC4', 5121, normalized=True)
        index = add([(i,) for tri in m.loop_triangles for i in tri.vertices], 'H', 'SCALAR', 5123)
        primitive = dict(indices=index, attributes=dict(POSITION=pos, NORMAL=normal, COLOR_0=color))
        meshes.append(dict(name=name, primitives=[primitive]))
    doc = dict(asset=dict(version='2.0', generator='Blender / KoreaWorld dining'),
               scene=0, scenes=[dict(name=name, nodes=[i]) for i, name in enumerate(parts)],
               nodes=[dict(mesh=i) for i in range(len(parts))], buffers=[dict(byteLength=len(binary))],
               bufferViews=views, accessors=accessors, meshes=meshes)
    js = json.dumps(doc, separators=(',', ':')).encode('utf8')
    js += b' ' * (-len(js) % 4)
    header = struct.pack('<4sIII4s', b'glTF', 2, 28 + len(js) + len(binary), len(js), b'JSON')
    data = header + js + struct.pack('<I4s', len(binary), b'BIN\0') + binary
    if len(data) > byte_limit:
        raise ValueError(path.name + ' exceeds transfer budget')
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    print(path.name, len(data), 'bytes')
    run(['node', 'scripts/watermark-assets.mjs', '--file', str(path)], cwd=ROOT, check=True)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    save_pack(ROOT / 'public/zones/interior-dining.glb',
              {kind: seating(kind) for kind in ('bap', 'pub', 'chicken', 'grill')}, 2142, 240000)
