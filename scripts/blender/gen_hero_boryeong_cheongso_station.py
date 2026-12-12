"""Build and review the Cheongso station house in meters."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "boryeong-cheongso-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

WHITE = (0.76, 0.79, 0.81)
BLUE = (0.34, 0.54, 0.69)
TRIM = (0.81, 0.81, 0.76)
FRAME = (0.38, 0.42, 0.43)
GLASS = (0.27, 0.32, 0.34)
TILE = (0.44, 0.45, 0.37)
BRICK = (0.31, 0.21, 0.18)
FLOOR = (0.52, 0.31, 0.25)
BASE = (0.47, 0.45, 0.42)


def build():
    vertices, faces, colors = [], [], []

    def prism(section, start, end, color, *, cross=False):
        offset = len(vertices)
        vertices.extend((u, run, z) if cross else (run, -u, z)
                        for run in (start, end) for u, z in section)
        count = len(section)
        sides = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
        for index in range(count):
            following = (index + 1) % count
            sides.append((index, following, following + count, index + count))
        # The section uses (u, height) and its normal points toward decreasing run.
        for side in sides:
            faces.append(tuple(offset + index for index in reversed(side)))
            colors.append(color)

    def box(x0, x1, y0, y1, z0, z1, color):
        if x1 > x0 and y1 > y0 and z1 > z0:
            prism([(-y1, z0), (-y0, z0), (-y0, z1), (-y1, z1)], x0, x1, color)

    def slope(u0, z0, u1, z1, start, end, *, cross=False):
        prism([(u0, z0 - 0.14), (u1, z1 - 0.14), (u1, z1), (u0, z0)],
               start, end, TRIM, cross=cross)
        # Short overlaps form courses and raised seams form the tile rolls.
        courses = round((u1 - u0) / 0.25)
        for i in range(courses):
            a = i / courses
            b = min(1, (i + 1.1) / courses)
            u = u0 + (u1 - u0) * a
            v = u0 + (u1 - u0) * b
            p = z0 + (z1 - z0) * a
            q = z0 + (z1 - z0) * b
            shade = 0.92 + (i * 7 % 5) * 0.035
            tint = tuple(channel * shade for channel in TILE)
            prism([(u, p - 0.016), (v, q - 0.016), (v, q + 0.020), (u, p + 0.033)],
                   start, end, tint, cross=cross)
        rolls = round((end - start) / 0.23)
        for i in range(rolls):
            run = start + (i + 0.5) * (end - start) / rolls
            tint = tuple(channel * (0.93 + (i * 7 % 9) * 0.02) for channel in TILE)
            prism([(u0, z0 + 0.014), (u1, z1 + 0.014), (u1, z1 + 0.065), (u0, z0 + 0.065)],
                   run - 0.027, run + 0.027, tint, cross=cross)

    def gable(center, half, start, end, eave, ridge, *, cross=False):
        slope(center - half, eave, center, ridge, start, end, cross=cross)
        slope(center, ridge, center + half, eave, start, end, cross=cross)
        prism([(center - 0.10, ridge - 0.02), (center + 0.10, ridge - 0.02),
                (center + 0.08, ridge + 0.06), (center, ridge + 0.12),
                (center - 0.08, ridge + 0.06)], start, end, TILE, cross=cross)

    def facade(start, end, plane, outside, openings, *, sidewall=False, wall_top=3.19):
        # Each opening is a void through the masonry. Glazing sits behind the face.
        def panel(a, b, lo, hi, depth, thickness, color):
            inner, outer = sorted((plane + outside * depth, plane + outside * (depth + thickness)))
            if sidewall:
                box(inner, outer, a, b, lo, hi, color)
            else:
                box(a, b, inner, outer, lo, hi, color)

        def wall(a, b, lo, hi):
            panel(a, b, lo, min(hi, 0.67), -0.24, 0.24, BLUE)
            panel(a, b, max(lo, 0.67), hi, -0.24, 0.24, WHITE)

        cursor = start
        for center, width, bottom, top, kind in openings:
            a, b = center - width / 2, center + width / 2
            wall(cursor, a, 0.10, wall_top)
            wall(a, b, 0.10, bottom)
            wall(a, b, top, wall_top)
            if kind != "passage":
                panel(a, b, bottom, top, -0.14, 0.025, GLASS if kind == "window" else FRAME)
                panel(center - 0.025, center + 0.025, bottom, top, -0.114, 0.035, FRAME)
                panel(a - 0.055, b + 0.055, bottom - 0.064, bottom, -0.14, 0.22, TRIM)
            if kind == "passage":
                panel(a, b, top - 0.32, top, -0.15, 0.03, GLASS)
                panel(a, b, top - 0.36, top - 0.30, -0.16, 0.14, FRAME)
                panel(center - 0.023, center + 0.023, top - 0.32, top, -0.12, 0.10, FRAME)
            rail = top - 0.055
            panel(a, b, rail, top, -0.12, 0.10, FRAME)
            panel(a, a + 0.052, bottom, top, -0.24, 0.24, FRAME)
            panel(b - 0.052, b, bottom, top, -0.24, 0.24, FRAME)
            cursor = b
        wall(cursor, end, 0.10, wall_top)

    length, half_depth = 14.8, 2.5
    left, right = -length / 2, length / 2
    portal = -5.05
    box(left, right, -half_depth, half_depth, 0, 0.10, BASE)
    facade(left, right, -half_depth, -1, [
        (portal, 1.67, 0.10, 2.88, "passage"),
        (-1.48, 1.17, 0.93, 2.30, "window"),
        (0.50, 1.19, 0.93, 2.30, "window"),
        (2.51, 1.23, 0.93, 2.30, "window"),
    ])
    facade(left, right, half_depth, 1, [
        (portal, 1.67, 0.10, 2.88, "passage"),
        (-2.83, 0.83, 0.10, 2.25, "door"),
        (3.15, 0.78, 0.10, 2.29, "door"),
    ])
    facade(-half_depth + 0.24, half_depth - 0.24, right, 1, [
        (-0.95, 1.12, 0.91, 2.33, "window"), (1.01, 1.01, 0.91, 2.33, "window"),
    ], sidewall=True)
    facade(-half_depth + 0.24, half_depth - 0.24, left, -1, [
        (0.62, 1.24, 0.93, 2.33, "window"),
    ], sidewall=True, wall_top=3.43)
    # Trackside service bay projects into one end of the open canopy.
    box(-0.85, 2.15, half_depth - 0.24, 3.41, 0, 0.10, BASE)
    box(-0.85, -0.61, half_depth - 0.24, 3.32, 0.10, 2.90, WHITE)
    box(1.91, 2.15, half_depth - 0.24, 3.32, 0.10, 2.90, WHITE)
    facade(-0.85, 2.15, 3.39, 1, [
        (-0.09, 0.93, 0.88, 2.22, "window"), (1.25, 0.96, 0.88, 2.22, "window"),
    ], wall_top=2.90)
    # Passage walls keep the station interior enclosed around the through route.
    for x in (portal - 0.94, portal + 0.94):
        box(x - 0.08, x + 0.08, -half_depth, half_depth, 0.10, 2.65, WHITE)
    box(portal - 0.83, portal + 0.83, -half_depth, half_depth, 0.098, 0.103, FLOOR)
    box(portal - 0.99, portal + 0.99, -3.00, -half_depth, 0.025, 0.10, BASE)
    box(-7.4, 2.15, half_depth, 4.06, 0, 0.105, FLOOR)

    prism([(-half_depth, 3.14), (half_depth, 3.14), (half_depth, 3.27),
           (0, 4.21), (-half_depth, 3.27)], right - 0.24, right, WHITE)
    for start, end in ((-2.90, -2.48), (2.48, 2.96)):
        prism([(portal - 2.30, 3.16), (portal + 2.30, 3.16),
               (portal + 2.30, 3.47), (portal, 4.56), (portal - 2.30, 3.47)],
              start, end, WHITE, cross=True)
    # The main roof carries the lower run. The cross roof rises through it.
    gable(0, 2.84, portal, 7.74, 3.24, 4.31)
    gable(portal, 2.39, -3.17, 3.17, 3.57, 4.68, cross=True)
    slope(-4.23, 2.76, -2.24, 3.35, -7.62, 2.35)
    # Keep the porch open under the shed roof, with slender blue-footed posts.
    for x in (-7.38, -4.42, -1.05):
        box(x - 0.075, x + 0.075, 3.94, 4.09, 0.24, 2.71, TRIM)
        box(x - 0.077, x + 0.077, 3.938, 4.092, 0.105, 0.24, BLUE)
        box(x - 0.16, x + 0.16, 3.85, 4.16, 0.105, 0.14, BLUE)
    box(6.94, 7.39, -2.02, -1.54, 3.14, 4.67, BRICK)
    box(6.91, 7.42, -2.05, -1.51, 4.67, 4.75, BASE)
    for i in range(6):
        height = 3.92 + i * 0.053
        box(7.395, 7.415, -0.128, 0.128, height, height + 0.026, FRAME)

    mesh = bpy.data.meshes.new("Cheongso station exterior")
    mesh.from_pydata(vertices, [], faces)
    assert not mesh.validate()
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for loop in polygon.loop_indices:
            finish.data[loop].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.87
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = finish.name
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Cheongso station house", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, top in ((3.8, 0, 4.43), (-5.05, -2.98, 4.80),
                      (-5.05, 2.98, 4.80), (-5.05, 3.98, 2.89),
                      (7.16, -1.78, 4.75)):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, y, 7)), Vector((0, 0, -1)))
        assert hit and abs(point.z - top) < 0.045, (x, y, point, top)
    hit, *_ = scene.ray_cast(depsgraph, Vector((-5.05, -4.3, 1.44)), Vector((0, 1, 0)))
    assert not hit, "The entrance passage must stay clear."
    hit, point, *_ = scene.ray_cast(depsgraph, Vector((-5.42, -4.3, 2.72)), Vector((0, 1, 0)))
    assert hit and abs(point.y + 2.38) < 0.005, point
    hit, point, *_ = scene.ray_cast(depsgraph, Vector((-4.42, 4.8, 1.44)), Vector((0, -1, 0)))
    assert hit and abs(point.y - 4.09) < 0.005, point
    print("Verified cross gable and main ridge, lower canopy, chimney, open passage and porch post.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 650
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.75, 0.82, 0.92, 1)
    background.inputs["Strength"].default_value = 0.64
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.37, 0.34, 0.30, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    sun.data.angle = 0.20
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, position, target, scale in (
        ("forecourt", (-5, -26, 6.2), (0, 0, 2.15), 19.2),
        ("trackside", (2, 25, 9.4), (0, 0.3, 2.12), 19.2),
        ("canopy", (-14, 15, 5.0), (-4.6, 2.7, 2.28), 11.6),
    ):
        sun.rotation_euler = Vector((0.46, -0.63 if position[1] > 0 else 0.63, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()
