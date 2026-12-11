"""Build the Yongcheonsa stone lantern. Pass -- --review to check the export."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yangsan_tongdosa_pagoda import granite_material, shade_stone

ROOT = Path(__file__).resolve().parents[2]
NAME = "hampyeong-yongcheonsa-lantern"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 2.38
WINDOW_CENTER = 1.657


def mesh_object(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def stacked_stone(name, rings):
    """Close a stack of equally sampled, counterclockwise stone sections."""
    size = len(rings[0])
    faces = [tuple(reversed(range(size)))]
    for start in range(0, (len(rings) - 1) * size, size):
        for i in range(size):
            a, b = start + i, start + (i + 1) % size
            faces.append((a, b, b + size, a + size))
    faces.append(tuple(range((len(rings) - 1) * size, len(rings) * size)))
    return mesh_object(name, [v for ring in rings for v in ring], faces)


def octagonal_stone(name, rows, *, petals=0):
    """Keep octagonal flats beneath the carved lotus relief."""
    corners = [Vector((math.cos(a), math.sin(a))) for a in
               (math.pi / 8 + i * math.tau / 8 for i in range(8))]
    rings = []
    for z, radius, relief in rows:
        ring = []
        for side, a in enumerate(corners):
            b = corners[(side + 1) % 8]
            for sample in range(8 if petals else 1):
                t = sample / 8
                point = a.lerp(b, t)
                lobe = math.sin(math.pi * petals * t) ** 2
                point = point * radius + point.normalized() * relief * lobe
                ring.append((point.x, point.y, z))
        rings.append(ring)
    return stacked_stone(name, rings)


def rectangular_ring(x, y, height, lift=0, segments=8, relief=0):
    corners = ((x, y), (-x, y), (-x, -y), (x, -y))
    points = []
    for side, (ax, ay) in enumerate(corners):
        bx, by = corners[(side + 1) % 4]
        for step in range(segments):
            t = step / segments
            offset = relief * math.sin(3 * math.pi * t) ** 2
            points.append((ax + t * (bx - ax) + offset * math.sin(side * -math.pi / 2),
                           ay + t * (by - ay) + offset * math.cos(side * math.pi / 2),
                           height + lift * abs(2 * t - 1) ** 2.6))
    return points


def chamber():
    """Form four pierced stone faces, including the thickness of each reveal."""
    vertices, faces = [], []
    count = 32
    for side in range(4):
        angle = side * math.pi / 2
        normal = Vector((math.sin(angle), -math.cos(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))
        first = len(vertices)
        for distance, half, x_radius, z_radius in [
            (0.255, 0.255, 0, 0),
            (0.240, None, 0.114, 0.127),
            (0.151, None, 0.108, 0.121),
            (0.151, 0.151, 0, 0),
            (0.255, None, 0.127, 0.140),
        ]:
            for i in range(count):
                a = i * math.tau / count
                u, v = math.cos(a), math.sin(a)
                if half is not None:
                    rect = max(abs(u), abs(v))
                    x = u / rect * half
                    z = v / rect * 0.218
                else:
                    x, z = u * x_radius, v * z_radius
                vertices.append(tuple(distance * normal + x * tangent
                                      + Vector((0, 0, WINDOW_CENTER + z))))
        for outer, inner in ((0, 4), (4, 1), (1, 2), (2, 3)):
            for i in range(count):
                j = (i + 1) % count
                faces.append(tuple(first + k for k in
                                   (outer * count + i, outer * count + j,
                                    inner * count + j, inner * count + i)))
    return mesh_object("Square chamber with four open windows", vertices, faces)


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = granite_material()
    footing = stacked_stone("Ground slab", [
        rectangular_ring(0.53, 0.47, 0, segments=1),
        rectangular_ring(0.53, 0.47, 0.047, segments=1),
        rectangular_ring(0.51, 0.45, 0.071, segments=1),
    ])
    base = stacked_stone("Lower lotus base", [
        rectangular_ring(0.359, 0.352, 0.069, segments=24),
        rectangular_ring(0.353, 0.347, 0.146, segments=24),
        rectangular_ring(0.311, 0.308, 0.230, segments=24, relief=0.013),
        rectangular_ring(0.270, 0.268, 0.256, segments=24),
    ])
    stones = [
        (footing, 0.78),
        (base, 0.84),
        (octagonal_stone("Lower seat", [
            (0.254, 0.251, 0), (0.270, 0.257, 0), (0.284, 0.258, 0),
            (0.292, 0.251, 0), (0.300, 0.259, 0), (0.610, 0.256, 0),
            (0.619, 0.261, 0), (0.628, 0.258, 0), (0.638, 0.263, 0),
            (0.661, 0.252, 0), (0.681, 0.190, 0),
        ]), 0.94),
        (octagonal_stone("Octagonal shaft", [
            (0.679, 0.192, 0), (0.694, 0.193, 0), (1.253, 0.185, 0),
            (1.267, 0.195, 0), (1.286, 0.195, 0),
        ]), 1.04),
        (octagonal_stone("Upper lotus seat", [
            (1.284, 0.193, 0), (1.318, 0.203, 0.009), (1.379, 0.242, 0.016),
            (1.423, 0.268, 0.016), (1.447, 0.277, 0.005),
        ], petals=1), 0.97),
        (stacked_stone("Chamber floor", [rectangular_ring(0.254, 0.254, z, segments=1)
                                         for z in (1.437, 1.450)]), 0.90),
        (chamber(), 0.96),
    ]
    # The deep soffit flares out to lifted corners. Above the hips, the short
    # ends steepen to form gable faces while the long sides meet a stone ridge.
    roof = stacked_stone("Hip-and-gable roof stone", [rectangular_ring(*row) for row in (
        (0.248, 0.248, 1.873, 0),
        (0.330, 0.320, 1.893, 0.015),
        (0.461, 0.447, 1.942, 0.065),
        (0.553, 0.531, 2.001, 0.125),
        (0.552, 0.530, 2.078, 0.122),
        (0.417, 0.372, 2.134, 0.059),
        (0.288, 0.210, 2.222, 0.027),
        (0.268, 0.096, 2.307, 0.013),
        (0.270, 0.024, 2.356, 0.020),
        (0.275, 0.017, 2.365, HEIGHT - 2.365),
    )])
    stones.append((roof, 0.85))
    for obj, tint in stones:
        shade_stone(obj, stone, tint)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = NAME


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (lo, hi) in enumerate(((-0.553, 0.553), (-0.531, 0.531), (0, HEIGHT))):
        assert abs(min(v[axis] for v in points) - lo) < 1e-5
        assert abs(max(v[axis] for v in points) - hi) < 1e-5
    graph = bpy.context.evaluated_depsgraph_get()
    for u, v in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        normal = Vector((u, v, 0))
        tangent = Vector((-v, u, 0))
        for across, height, blocked in [
            (0, WINDOW_CENTER, False), (0.08, WINDOW_CENTER, False),
            (0, WINDOW_CENTER + 0.09, False), (0.15, WINDOW_CENTER, True),
            (0, WINDOW_CENTER - 0.17, True), (0, WINDOW_CENTER + 0.17, True),
        ]:
            origin = normal + tangent * across + Vector((0, 0, height))
            assert scene.ray_cast(graph, origin, -normal, distance=2)[0] == blocked
    # Check that the ridge is elongated and both pairs of eave corners rise.
    summit = [v for v in points if v.z > 2.35]
    assert max(v.x for v in summit) > 0.26 and max(abs(v.y) for v in summit) < 0.03
    for sign in (-1, 1):
        edge = [p for p in points if abs(p.y - sign * 0.530) < 1e-5]
        center = max(p.z for p in edge if abs(p.x) < 1e-5)
        assert all(max(p.z for p in edge if abs(p.x - end * 0.552) < 1e-5) - center
                   > 0.12 for end in (-1, 1))
    print("Verified centered bounds, elongated ridge, four raised corners and four through-apertures.")


def render():
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Courtyard sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.73, 0.81, 0.90, 1)
    sky.inputs[1].default_value = 0.62
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -0.002))
    ground = bpy.data.materials.new("Preview ground")
    ground.diffuse_color = (0.33, 0.27, 0.19, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.60, -0.43, -0.50))
    bpy.context.object.data.energy = 2.0
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for view, position, target, lens in (
        ("courtyard", (1.35, -4.40, 1.40), (0, 0, 1.19), 58),
        ("roof-and-window", (-1.65, -1.75, 1.42), (0, 0, 1.88), 43),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        verify()
        render()
