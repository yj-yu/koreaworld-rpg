"""Build the Neungpagyo bridge in meters. Pass --review after Blender's --."""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ID = "goseong-geonbongsa-neungpagyo"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HALF_LENGTH = 7.15
HALF_WIDTH = 1.50
RADIUS = 3.90
SPRING = 0.60
RING = 0.49
STONES = 29

vertices, faces, colors = [], [], []
randomizer = random.Random(1336)
GRANITE = (0.32, 0.31, 0.28)
RING_STONE = (0.37, 0.36, 0.32)
JOINT = (0.19, 0.18, 0.16)
CURB = (0.195, 0.19, 0.17)
DECK = (0.43, 0.39, 0.32)


def prism(profile, ymin, ymax, color, variation=0.0):
    """Extrude an X/Z section across the bridge width."""
    start = len(vertices)
    count = len(profile)
    shade = 1 + randomizer.uniform(-variation, variation)
    for y in (ymin, ymax):
        vertices.extend((x, y, z) for x, z in profile)
    polygons = [tuple(range(count)), tuple(reversed(range(count, count * 2)))]
    for i in range(count):
        j = (i + 1) % count
        polygons.append((j, i, i + count, j + count))
    for polygon in polygons:
        faces.append(tuple(start + i for i in polygon))
        colors.append(tuple(value * shade for value in color) + (1.0,))


def deck_height(x):
    return 5.24 - 0.64 * abs(x) / HALF_LENGTH


def arch_point(theta, offset=0):
    radius = RADIUS + offset
    return radius * math.cos(theta), SPRING + radius * math.sin(theta)


def strip(x0, x1, bottom, top):
    xs = [x0, 0, x1] if x0 < 0 < x1 else [x0, x1]
    return [(x, bottom(x)) for x in xs] + [(x, top(x)) for x in reversed(xs)]


def clip(profile, axis, limit, sign):
    """Clip a masonry course at a horizontal or vertical joint."""
    result = []
    for a, b in zip(profile[-1:] + profile[:-1], profile):
        da, db = (a[axis] - limit) * sign, (b[axis] - limit) * sign
        if (da >= 0) != (db >= 0):
            t = da / (da - db)
            result.append(tuple(p + t * (q - p) for p, q in zip(a, b)))
        if db >= 0:
            result.append(b)
    return result


def spandrel(side):
    arc = [arch_point(i * math.pi / 58, RING - 0.011) for i in range(30)]
    profile = [(HALF_LENGTH, 0), (RADIUS + RING - 0.011, 0)]
    profile.extend(arc)
    profile.extend([(0, deck_height(0) - 0.06), (HALF_LENGTH, deck_height(HALF_LENGTH) - 0.06)])
    return [(side * x, z) for x, z in profile]


def build():
    # A recessed continuous section closes the masonry joints and preserves the
    # clear barrel. Individual wedges run across its full width.
    angles = [i * math.pi / 58 for i in range(59)]
    prism([arch_point(t, 0.014) for t in angles]
          + [arch_point(t, RING) for t in reversed(angles)], -1.466, 1.466, JOINT)
    for i in range(STONES):
        a, b = angles[2 * i], angles[2 * i + 2]
        points = [a + 0.002, (a + b) / 2, b - 0.002]
        profile = [arch_point(t) for t in points]
        profile += [arch_point(t, RING) for t in reversed(points)]
        prism(profile, -HALF_WIDTH, HALF_WIDTH, RING_STONE, 0.25)

    courses = (0, 0.61, 1.33, 2.04, 2.76, 3.49, 4.17, 5.27)
    for side in (-1, 1):
        profile = spandrel(side)
        prism(profile, -1.465, 1.465, JOINT)
        for row, (low, high) in enumerate(zip(courses, courses[1:])):
            course = clip(clip(profile, 1, low + (0.01 if row else 0), 1),
                          1, high - 0.012, -1)
            breaks = [-HALF_LENGTH] + [i * 1.39 + 0.58 * (row % 2)
                                        for i in range(-5, 6)] + [HALF_LENGTH]
            for left, right in zip(breaks, breaks[1:]):
                stone = clip(clip(course, 0, left + 0.009, 1), 0, right - 0.009, -1)
                if len(stone) >= 3:
                    for ymin, ymax in [(-1.497, -1.463), (1.463, 1.497)]:
                        prism(stone, ymin, ymax, GRANITE, 0.23 if row < 6 else 0.09)

        # Two plinth courses continue the springing down to the bed datum.
        left, right = sorted((side * (RADIUS - 0.06), side * (RADIUS + RING + 0.14)))
        for bottom, top in [(0, 0.29), (0.306, SPRING)]:
            prism(strip(left, right, lambda x: bottom, lambda x: top),
                  -HALF_WIDTH, HALF_WIDTH, GRANITE, 0.15)

    prism(strip(-HALF_LENGTH, HALF_LENGTH, lambda x: deck_height(x) - 0.06, deck_height),
          -1.475, 1.475, DECK)
    for i in range(16):
        left = -HALF_LENGTH + i * (2 * HALF_LENGTH / 16)
        right = -HALF_LENGTH + (i + 1) * (2 * HALF_LENGTH / 16)
        profile = strip(left + (0.008 if i else 0), right - 0.008,
                        lambda x: deck_height(x) - 0.034, lambda x: deck_height(x) + 0.16)
        for ymin, ymax in [(-HALF_WIDTH, -1.23), (1.23, HALF_WIDTH)]:
            prism(profile, ymin, ymax, CURB, 0.19)

    mesh = bpy.data.meshes.new(ID)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="StoneColor", type="FLOAT_COLOR", domain="CORNER")
    for polygon, tint in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            color.data[loop].color = tint
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()

    material = bpy.data.materials.new("Stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.91
    tint = material.node_tree.nodes.new("ShaderNodeVertexColor")
    tint.layer_name = "StoneColor"
    material.node_tree.links.new(tint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(ID, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def review():
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.ops.import_scene.gltf(filepath=str(DEST))
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vert.co for vert in mesh.data.vertices]
    extent = [max(p[i] for p in points) - min(p[i] for p in points) for i in range(3)]
    assert all(abs(a - b) < 0.002 for a, b in zip(extent, (14.3, 3, 5.4))), extent
    assert abs(min(p.z for p in points)) < 0.001
    tree = BVHTree.FromObject(mesh, depsgraph)
    to_local = mesh.matrix_world.inverted()

    def hit(point, direction):
        local_hit, *_ = tree.ray_cast(to_local @ Vector(point),
                                     to_local.to_3x3() @ Vector(direction))
        return None if local_hit is None else mesh.matrix_world @ local_hit

    for y in (-1.35, 0, 1.35):
        assert abs(hit((0, y, 3.5), (0, 0, 1)).z - 4.5) < 0.02
    for x in (-3.85, -2, 0, 2, 3.85):
        assert hit((x, -3, 0.9), (0, 1, 0)) is None, x
    assert abs(hit((0, 0, 6), (0, 0, -1)).z - 5.24) < 0.01
    # Each wedge face reaches the fascia, while every radial seam is recessed.
    for i in range(STONES):
        x, z = arch_point((i + 0.5) * math.pi / STONES, 0.22)
        assert abs(hit((x, -3, z), (0, 1, 0)).y + 1.5) < 0.002
    for i in range(1, STONES):
        x, z = arch_point(i * math.pi / STONES, 0.22)
        assert abs(hit((x, -3, z), (0, 1, 0)).y + 1.466) < 0.002
    print(f"Verified {extent}: crown, clear barrel, deck and {STONES} wedges.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.36, 0.39, 0.43, 1)
    background.inputs["Strength"].default_value = 0.75
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 660
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    bpy.ops.object.light_add(type="SUN", rotation=(0.55, -0.60, -0.32))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for name, location, target, scale in [
        ("side", (1, -26, 8), (0, 0, 2.7), 17),
        ("approach", (-15, -11, 10), (0, 0, 2.8), 15.8),
    ]:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(DEST), export_format="GLB", export_yup=True,
                             use_selection=True)
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
