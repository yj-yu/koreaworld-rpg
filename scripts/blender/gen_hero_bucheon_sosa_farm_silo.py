"""Build the surviving Sosa farm silo. Pass --review for exported mesh checks and views."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "bucheon-sosa-farm-silo"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
RADIUS = 2.10
HEIGHT = 10.0
SEGMENTS = 96
# Rows bounding the boarded lower hatch and open upper hatch, respectively.
LEVELS = (0, .22, .65, 1.05, 1.45, 1.9, 2.45, 2.85, 3.75, 4.25,
          4.75, 5.25, 5.8, 6.35, 6.9, 7.45, 8.30, 8.8, 9.2, 9.6, 9.85, HEIGHT)
HATCH_ROWS = (7, 15)


def mesh(name, points, faces, material, tone, smooth=()):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    data.update()
    for index in smooth:
        data.polygons[index].use_smooth = True
    colors = data.color_attributes.new(name="Surface", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(data.vertices, colors.data):
        point = vertex.co
        broad = noise(point * 1.2)
        streak = noise(Vector((point.x * 7, point.y * 7, point.z * .43)))
        roughness = noise(point * 13)
        base_stain = max(0, 1 - point.z / 1.6)
        rim_stain = max(0, (point.z - 8.6) / 1.4)
        shade = 1 + .23 * broad + .13 * streak + .08 * roughness
        shade -= .36 * base_stain + rim_stain * (.10 + .19 * max(0, streak))
        color.color = (*(c * shade for c in tone), 1)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(material)
    return obj


def shell(material):
    points = []
    faces = []
    smooth = []
    layer_size = SEGMENTS * len(LEVELS)
    for radius in (RADIUS, 1.82):
        for row, z in enumerate(LEVELS):
            for column in range(SEGMENTS):
                angle = column * 2 * pi / SEGMENTS
                wear = 0
                if row == len(LEVELS) - 1:
                    wear = .055 * abs(sin(7 * angle) * cos(13 * angle))
                points.append((radius * sin(angle), -radius * cos(angle), z - wear))

    for row in range(len(LEVELS) - 1):
        for column in range(SEGMENTS):
            following = (column + 1) % SEGMENTS
            if row in HATCH_ROWS and (column < 3 or column >= SEGMENTS - 3):
                continue
            a, b = row * SEGMENTS + column, row * SEGMENTS + following
            face = (a, b, b + SEGMENTS, a + SEGMENTS)
            smooth.extend((len(faces), len(faces) + 1))
            faces.extend((face, tuple(vertex + layer_size for vertex in reversed(face))))

    for row in HATCH_ROWS:
        for column in (-3, 3):
            a = row * SEGMENTS + column % SEGMENTS
            b = a + SEGMENTS
            face = (a, b, b + layer_size, a + layer_size)
            faces.append(face[::-1] if column < 0 else face)
        for edge, reverse in ((row, False), (row + 1, True)):
            for column in range(-3, 3):
                a = edge * SEGMENTS + column % SEGMENTS
                b = edge * SEGMENTS + (column + 1) % SEGMENTS
                face = (b, a, a + layer_size, b + layer_size)
                faces.append(face if reverse else face[::-1])

    for row, reverse in ((0, True), (len(LEVELS) - 1, False)):
        for column in range(SEGMENTS):
            a = row * SEGMENTS + column
            b = row * SEGMENTS + (column + 1) % SEGMENTS
            face = (a, b, b + layer_size, a + layer_size)
            faces.append(face[::-1] if reverse else face)
    return mesh("Roofless masonry shell", points, faces, material, (.54, .515, .463), smooth)


def block(name, center, size, material, tone):
    cx, cy, cz = center
    dx, dy, dz = (span * .5 for span in size)
    ring = ((cx - dx, cy - dy), (cx + dx, cy - dy),
            (cx + dx, cy + dy), (cx - dx, cy + dy))
    points = [(x, y, z) for z in (cz - dz, cz + dz) for x, y in ring]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    faces.extend((i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4))
    block_obj = mesh(name, points, faces, material, tone)
    bevel = block_obj.modifiers.new("Soft masonry edges", "BEVEL")
    bevel.width = min(.027, min(size) * .20)
    bevel.segments = 2


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Weathered cement and hatch infill")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Surface"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    body = shell(material)
    masonry = (.43, .415, .365)

    block("Tall rear projection", (0, 2.24, 5.35), (1.18, .60, 8.20), material, masonry)
    block("Projection shoulder", (0, 2.3825, 2.53), (1.34, .885, 2.48), material, masonry)
    # Extrude a single open-bottom portal section so its cheeks meet the lintel.
    section = ((-.78, 0), (-.54, 0), (-.54, 1.33), (.54, 1.33),
               (.54, 0), (.78, 0), (.78, 1.57), (-.78, 1.57))
    count = len(section)
    points = [(x, y, z) for y in (1.965, 3.235) for x, z in section]
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((j, i, i + count, j + count))
    portal = mesh("Lower portal", points, faces, material, masonry)
    bevel = portal.modifiers.new("Worn portal edges", "BEVEL")
    bevel.width = .025
    bevel.segments = 2

    block("Boarded lower hatch", (0, -1.99, 3.30), (.84, .10, .89),
          material, (.38, .25, .13))
    for x in (-.45, .45):
        block("Upper hatch side frame", (x, -2.065, 7.875), (.10, .12, .97),
              material, (.22, .155, .106))
    for z in (7.43, 8.32):
        block("Upper hatch head and sill", (0, -2.065, z), (.81, .12, .08),
              material, (.22, .155, .106))

    for obj in tuple(bpy.context.scene.objects):
        bpy.context.view_layer.objects.active = obj
        for modifier in tuple(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = "Sosa farm silo"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    expected = ((-2.10, 2.10), (-2.125, 3.235), (0, HEIGHT))
    for axis, (low, high) in enumerate(expected):
        assert abs(min(p[axis] for p in points) - low) < .002
        assert abs(max(p[axis] for p in points) - high) < .002

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit_y(origin, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert hit
        return point.y

    assert hit_y((0, -5, 7.9), (0, 1, 0)) > 1.8  # Upper hatch passes through the shell.
    assert -2.06 < hit_y((0, -5, 3.3), (0, 1, 0)) < -2.01
    assert not scene.ray_cast(depsgraph, (0, 0, 12), (0, 0, -1), distance=3)[0]
    for z, depth in ((9.7, 2.10), (7, 2.54), (2, 2.825), (1.48, 3.235)):
        assert abs(hit_y((0, 6, z), (0, -1, 0)) - depth) < .003
    assert hit_y((0, 6, .7), (0, -1, 0)) < 2.2  # Clear between the lower cheeks.
    print("GLB verified: silhouette bounds, open rim, distinct hatches and stepped rear portal.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast park sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.65, .71, .8, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .72
    bpy.ops.object.light_add(type="SUN", location=(-8, -6, 15))
    sun = bpy.context.object
    sun.rotation_euler = (Vector((0, 0, 4)) - sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 1.55
    sun.data.angle = .24
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("hatch-approach", (4.5, -17, 3.9), (0, 0, 5)),
        ("projection-oblique", (-12.5, 13.6, 3.2), (0, .4, 4.9)),
        ("portal-detail", (-4.7, 7.5, 2), (0, 2.20, 1.5)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    if "--review" in sys.argv:
        review()
