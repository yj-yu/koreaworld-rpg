"""Build the Yuksongjeong Honggyo in meters. Pass --review after Blender's --."""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ID = "goseong-yuksongjeong-honggyo"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HALF_LENGTH = 5.30
HALF_WIDTH = 1.50
ARCH_HALF_WIDTH = 1.45
RADIUS = 3.60
SPRING = 2.00
HALF_SWEEP = math.acos(1 - 2.37 / RADIUS)
RING = 0.35
WEDGE_ROWS = 19  # Approximate count from the creek-side views.

vertices, faces, colors = [], [], []
randomizer = random.Random(1337)
GRANITE = (0.34, 0.29, 0.23)
RING_STONE = (0.45, 0.41, 0.34)
JOINT = (0.19, 0.165, 0.13)
COPING = (0.53, 0.47, 0.38)
DECK = (0.48, 0.41, 0.31)
BEDROCK = (0.27, 0.24, 0.195)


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
    return 4.77 - 0.35 * (x / HALF_LENGTH) ** 2


def arch_point(theta, offset=0):
    radius = RADIUS + offset
    center = SPRING - RADIUS * math.cos(HALF_SWEEP)
    return radius * math.sin(theta), center + radius * math.cos(theta)


def strip(x0, x1, bottom, top):
    xs = [x0] + [i * HALF_LENGTH / 12 for i in range(-11, 12)
                 if x0 < i * HALF_LENGTH / 12 < x1] + [x1]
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


def arch_band(angles, inner, outer):
    return [arch_point(t, inner) for t in angles] + [
        arch_point(t, outer) for t in reversed(angles)
    ]


def spandrel(side, angles):
    spring_x, spring_z = arch_point(HALF_SWEEP, RING - 0.012)
    deck = [(i * HALF_LENGTH / 12, deck_height(i * HALF_LENGTH / 12) - 0.065)
            for i in range(13)]
    profile = [(HALF_LENGTH, SPRING), (spring_x, SPRING), (spring_x, spring_z)]
    profile += [arch_point(t, RING - 0.012) for t in reversed(angles)
                if 0 < t < HALF_SWEEP]
    profile.append(arch_point(0, RING - 0.012))
    profile.extend(deck)
    return [(side * x, z) for x, z in profile]


def rough_stone(profile):
    """Break the square corners of the coursed river stones."""
    center_x = sum(x for x, _ in profile) / len(profile)
    center_z = sum(z for _, z in profile) / len(profile)
    eased = [(0.985 * x + 0.015 * center_x, 0.985 * z + 0.015 * center_z)
             for x, z in profile]
    outline = []
    for a, b in zip(eased, eased[1:] + eased[:1]):
        for fraction in (randomizer.uniform(0.06, 0.20), randomizer.uniform(0.80, 0.94)):
            outline.append(tuple(p + (q - p) * fraction for p, q in zip(a, b)))
    return outline


def build():
    step = 2 * HALF_SWEEP / WEDGE_ROWS
    angles = [-HALF_SWEEP + i * step / 2 for i in range(2 * WEDGE_ROWS + 1)]
    prism(arch_band(angles, 0.016, RING), -1.431, 1.431, JOINT)
    for i in range(WEDGE_ROWS):
        a, middle, b = angles[2 * i:2 * i + 3]
        profile = arch_band([a + 0.0019, middle, b - 0.0019], 0, RING)
        seams = [-ARCH_HALF_WIDTH, 0.11, ARCH_HALF_WIDTH]
        if i % 2:
            seams = [-ARCH_HALF_WIDTH, -0.56, 0.48, ARCH_HALF_WIDTH]
        for left, right in zip(seams, seams[1:]):
            inset = 0.006 if left > -ARCH_HALF_WIDTH else 0
            prism(profile, left + inset, right, RING_STONE, 0.22)

    inner, _ = arch_point(HALF_SWEEP)
    outer, _ = arch_point(HALF_SWEEP, RING)
    for side in (-1, 1):
        profile = spandrel(side, angles)
        prism(profile, -1.432, 1.432, JOINT)
        courses = (2.0, 2.57, 3.10, 3.58, 3.99, 4.35, 4.71)
        for row, (low, high) in enumerate(zip(courses, courses[1:])):
            course = clip(clip(profile, 1, low + 0.016, 1), 1, high - 0.012, -1)
            width = 0.98 - 0.082 * row
            breaks = [-HALF_LENGTH] + [i * width + 0.32 * (row % 2)
                                       for i in range(-11, 12)
                                       if abs(i * width + 0.32 * (row % 2)) < HALF_LENGTH]
            breaks.append(HALF_LENGTH)
            for left, right in zip(breaks, breaks[1:]):
                stone = clip(clip(course, 0, left + 0.013, 1), 0, right - 0.013, -1)
                if len(stone) < 3:
                    continue
                for facing in (-1, 1):
                    depth = randomizer.uniform(1.44, 1.48)
                    near, far = sorted((facing * 1.428, facing * depth))
                    prism(rough_stone(stone), near, far, GRANITE, 0.32)

        # Positive X is the east bank. The west base course is mostly buried.
        foot_x = inner - 0.1
        left, right = sorted((side * outer, side * HALF_LENGTH))
        prism(strip(left, right, lambda x: 0.35, lambda x: SPRING),
              -1.425, 1.425, GRANITE)
        if side > 0:
            rock = [(foot_x + 0.21, 0), (HALF_LENGTH, 0), (HALF_LENGTH, 1.65),
                    (outer + 0.38, 1.7), (foot_x, 1.7), (foot_x - 0.06, 1.52),
                    (foot_x + 0.17, 0.98), (foot_x - 0.03, 0.51)]
            prism(rock, -1.49, 1.49, BEDROCK)
            courses = [(1.7, SPRING)]
        else:
            courses = [(0, 0.7), (0.7, 1.4), (1.4, SPRING)]
        left, right = sorted((side * foot_x, side * (outer + 0.38)))
        for bottom, top in courses:
            footing = [(left, bottom), (right, bottom), (right, top), (left, top)]
            prism(footing, -1.414, 1.414, JOINT)
            for ymin, ymax in [(-1.48, 0.04), (0.052, 1.48)]:
                blocks = [(x, z + (0.01 if z == bottom and bottom else 0)
                           - (0.008 if z == top and top != SPRING else 0))
                          for x, z in footing]
                prism(blocks, ymin, ymax, RING_STONE, 0.16)

        spring_top = arch_point(HALF_SWEEP, RING)
        prism([(side * inner, SPRING), (side * spring_top[0], spring_top[1]),
               (side * (outer + 0.09), SPRING)], -ARCH_HALF_WIDTH, ARCH_HALF_WIDTH,
              RING_STONE, 0.08)

    prism(strip(-HALF_LENGTH, HALF_LENGTH, lambda x: deck_height(x) - 0.07, deck_height),
          -1.26, 1.26, DECK)
    for i in range(12):
        step = HALF_LENGTH / 6
        left = -HALF_LENGTH + i * step + (0.004 if i else 0)
        right = -HALF_LENGTH + (i + 1) * step - (0.004 if i != 11 else 0)
        profile = strip(left, right, lambda x: deck_height(x) - 0.21,
                        lambda x: deck_height(x) + 0.03)
        for ymin, ymax in [(-HALF_WIDTH, -1.25), (1.25, HALF_WIDTH)]:
            prism(profile, ymin, ymax, COPING, 0.09)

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
    assert all(abs(a - b) < 0.002 for a, b in zip(extent, (10.6, 3, 4.8))), extent
    assert abs(min(p.z for p in points)) < 0.001
    tree = BVHTree.FromObject(mesh, depsgraph)
    to_local = mesh.matrix_world.inverted()

    def hit(point, direction):
        local_hit, *_ = tree.ray_cast(to_local @ Vector(point),
                                     to_local.to_3x3() @ Vector(direction))
        return None if local_hit is None else mesh.matrix_world @ local_hit

    for x in (-3.1, -2, 0, 2, 3.1):
        assert hit((x, -3, 2.04), (0, 1, 0)) is None, x
    for x in (-5.29, 0, 5.29):
        assert abs(hit((x, 0, 6), (0, 0, -1)).z - deck_height(x)) < 0.005
    for y in (-1.38, -0.85, 0, 0.85, 1.38):
        assert abs(hit((0, y, 3.5), (0, 0, 1)).z - 4.37) < 0.01

    # The two visible west joints are recessed. On the east side the lowest
    # facing is the rock, with one dressed course between 1.7 and 2.0 m.
    for z in (0.35, 1.05, 1.7):
        assert abs(hit((-3.6, -3, z), (0, 1, 0)).y + 1.48) < 0.002
    for z in (0.702, 1.402):
        assert abs(hit((-3.6, -3, z), (0, 1, 0)).y + 1.414) < 0.002
    assert abs(hit((3.85, -3, 1.85), (0, 1, 0)).y + 1.48) < 0.002
    assert abs(hit((3.85, -3, 1.4), (0, 1, 0)).y + 1.49) < 0.002

    # An underside ray through the seam between crown blocks meets recessed core.
    assert hit((0, 0.483, 3.5), (0, 0, 1)).z > 4.38
    print(f"Verified {extent}: deck crown, clear barrel, crown seam and unequal footings.")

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
        ("creek-side", (2.8, -22, 4.2), (0, 0, 2.4), 12.8),
        ("deck-approach", (12, -11, 8.4), (0.3, 0, 2.9), 12.5),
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
