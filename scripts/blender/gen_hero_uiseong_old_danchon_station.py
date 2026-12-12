"""Build the former Danchon station house with the post-2024 paint scheme."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "uiseong-old-danchon-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"

WHITE = (0.83, 0.83, 0.79)
BASE = (0.59, 0.63, 0.64)
TRIM = (0.91, 0.89, 0.83)
RED = (0.53, 0.17, 0.12)
CAP = (0.35, 0.095, 0.07)
METAL = (0.48, 0.49, 0.46)
GLASS = (0.22, 0.28, 0.29)
GREEN = (0.15, 0.31, 0.22)
INK = (0.09, 0.12, 0.13)


def build():
    vertices, faces, colors = [], [], []

    def face(indices, color):
        faces.append(tuple(indices))
        colors.append(color)

    def prism(section, start, end, color, cross=False):
        area = sum(a * d - b * c for (a, b), (c, d) in
                   zip(section, section[1:] + section[:1]))
        if (area < 0) != cross:
            section = section[::-1]
        offset = len(vertices)
        count = len(section)
        vertices.extend((u, t, z) if cross else (t, u, z)
                        for t in (start, end) for u, z in section)
        face(range(offset + count - 1, offset - 1, -1), color)
        face(range(offset + count, offset + 2 * count), color)
        for i in range(count):
            a, b = offset + i, offset + (i + 1) % count
            face((a, b, b + count, a + count), color)

    def box(x0, x1, y0, y1, bottom, top, color):
        prism([(y0, bottom), (y1, bottom), (y1, top), (y0, top)], x0, x1, color)

    def pitch(u, v, low, high, start, end, cross):
        prism([(u, low - 0.14), (v, high - 0.14), (v, high), (u, low)],
              start, end, TRIM, cross)
        rows = round(abs(v - u) / 0.34)
        cols = round((end - start) / 0.23)
        for row in range(rows):
            a, b = row / rows, min(1, (row + 1.08) / rows)
            p, q = u + a * (v - u), u + b * (v - u)
            h, k = low + a * (high - low), low + b * (high - low)
            prism([(p, h), (q, k), (q, k + 0.015), (p, h + 0.025)],
                  start, end, RED, cross)
        for col in range(cols):
            middle = start + (col + 0.5) * (end - start) / cols
            shade = 0.91 + 0.025 * ((col * 7) % 11)
            tone = tuple(channel * shade for channel in RED)
            prism([(u, low + 0.01), (v, high + 0.01),
                   (v, high + 0.067), (u, low + 0.067)],
                  middle - 0.042, middle + 0.042, tone, cross)

    def gable(center, half, start, end, eave, ridge, cross=False):
        for side in (-1, 1):
            pitch(center + side * half, center, eave, ridge, start, end, cross)
        prism([(center - 0.13, ridge), (center + 0.13, ridge),
               (center + 0.07, ridge + 0.12), (center - 0.07, ridge + 0.12)],
              start, end, CAP, cross)

    def facade(start, end, plane, side, openings):
        def strip(a, b, low, high, depth, thickness, color):
            lo, hi = sorted((plane + side * depth, plane + side * (depth + thickness)))
            box(a, b, lo, hi, low, high, color)

        def wall(a, b, low, high):
            if low < 0.74:
                strip(a, b, low, min(high, 0.74), -0.22, 0.22, BASE)
            if high > 0.74:
                strip(a, b, max(low, 0.74), high, -0.22, 0.22, WHITE)

        facade_start = start
        for height in (0.35, 0.55):
            for a, b, low, *_ in openings:
                if low < height:
                    strip(start, a, height, height + 0.009, 0.0005, 0.001, METAL)
                    start = b
            strip(start, end, height, height + 0.009, 0.0005, 0.001, METAL)
            start = facade_start

        cursor = start
        for a, b, low, high, columns, transom in openings:
            wall(cursor, a, 0.14, 3.39)
            wall(a, b, 0.14, low)
            wall(a, b, high, 3.39)
            strip(a, b, low, high, -0.14, 0.025, GLASS)
            for edge in (low, high - 0.07):
                strip(a, b, edge, edge + 0.07, -0.08, 0.105, METAL)
            for i in range(columns + 1):
                x = a + 0.035 + (b - a - 0.07) * i / columns
                strip(x - 0.035, x + 0.035, low + 0.07, high - 0.07, -0.08, 0.105, METAL)
            if transom:
                strip(a, b, high - 0.35, high - 0.28, -0.08, 0.102, METAL)
            cursor = b
        wall(cursor, end, 0.14, 3.39)

    box(-7.1, 7.1, -4.48, 4.48, 0, 0.14, BASE)
    facade(-7.1, 0.95, -3.92, -1, [
        (-6.25, -5.24, 1.91, 2.69, 2, False),
        (-3.97, -0.94, 0.93, 2.83, 3, True),
    ])
    facade(0.95, 7.1, -4.48, -1, [(3.03, 4.91, 0.22, 2.80, 2, True)])
    facade(-7.1, 0.95, 3.92, 1, [
        (-5.98, -4.73, 0.22, 2.43, 1, False),
        (-3.93, -2.04, 0.93, 2.61, 2, False),
    ])
    facade(0.95, 7.1, 4.48, 1, [(3.04, 5.01, 0.22, 2.75, 2, True)])
    box(-7.1, -6.88, -3.70, 3.70, 0.14, 0.74, BASE)
    box(-7.1, -6.88, -3.70, 3.70, 0.74, 3.39, WHITE)
    box(6.88, 7.1, -4.26, 4.26, 0.14, 0.74, BASE)
    box(6.88, 7.1, -4.26, 4.26, 0.74, 3.39, WHITE)
    for plane in (-3.92, 3.92):
        box(0.73, 0.95, plane - 0.56, plane + 0.56, 0.14, 3.39, WHITE)

    prism([(-4.28, 3.39), (4.28, 3.39), (0, 4.53)], -7.1, 7.1, WHITE)
    prism([(0.95, 3.39), (7.1, 3.39), (4.025, 5.03)], -4.48, 4.48, WHITE, True)
    gable(0, 4.36, -7.44, 7.43, 3.50, 4.69)
    gable(4.025, 3.37, -4.80, 4.80, 3.55, 5.20, True)
    box(0.12, 0.69, -0.29, 0.22, 4.43, 5.15, WHITE)
    box(0.08, 0.73, -0.33, 0.26, 5.14, 5.22, TRIM)

    # A shallow metal hood sits below the higher tiled cross gable.
    prism([(-5.22, 2.88), (-4.44, 2.96), (-4.44, 3.04), (-5.22, 2.96)],
          2.60, 5.36, METAL)
    for x in (2.72, 5.21):
        prism([(-5.07, 2.89), (-4.49, 2.53), (-4.49, 2.89)], x, x + 0.055, METAL)
    prism([(-6.28, 0), (-4.46, 0), (-4.46, 0.22)], 2.99, 4.98, BASE)
    box(4.98, 5.83, -4.97, -4.46, 0, 0.22, BASE)
    prism([(4.34, 2.94), (6.10, 2.44), (6.10, 2.53), (4.34, 3.03)],
          -3.27, 7.15, INK)
    for x in (-2.85, 0.50, 3.80, 6.83):
        box(x - 0.043, x + 0.043, 5.92, 6.008, 0.14, 2.49, TRIM)
        prism([(5.70, 2.52), (5.92, 2.30), (5.96, 2.37), (5.78, 2.54)],
              x - 0.032, x + 0.032, TRIM)

    glyphs = (
        ((0.48, 0.88, 0.13, 0.88), (0.13, 0.88, 0.13, 0.48),
         (0.13, 0.48, 0.48, 0.48), (0.63, 0.95, 0.63, 0.38),
         (0.63, 0.67, 0.88, 0.67), (0.26, 0.30, 0.26, 0.10), (0.26, 0.10, 0.77, 0.10)),
        ((0.40, 0.97, 0.60, 0.97), (0.21, 0.82, 0.79, 0.82),
         (0.50, 0.81, 0.23, 0.61), (0.50, 0.81, 0.77, 0.61),
         (0.15, 0.48, 0.85, 0.48), (0.50, 0.48, 0.50, 0.33),
         (0.28, 0.32, 0.28, 0.10), (0.28, 0.10, 0.76, 0.10)),
        ((0.23, 0.93, 0.42, 0.93), (0.42, 0.93, 0.49, 0.76),
         (0.49, 0.76, 0.42, 0.59), (0.42, 0.59, 0.23, 0.59),
         (0.23, 0.59, 0.16, 0.76), (0.16, 0.76, 0.23, 0.93),
         (0.55, 0.85, 0.79, 0.85), (0.55, 0.67, 0.79, 0.67),
         (0.79, 0.53, 0.79, 0.95), (0.27, 0.39, 0.79, 0.39), (0.79, 0.39, 0.79, 0.10)),
    )
    for side in (-1, 1):
        box(3.12, 4.94, *sorted((side * 4.48, side * 4.54)), 3.83, 4.52, GREEN)
        box(3.25, 4.81, *sorted((side * 4.54, side * 4.55)), 3.86, 4.47, TRIM)
        for i, glyph in enumerate(glyphs):
            for a, b, c, d in glyph:
                dx, dz = c - a, d - b
                length = (dx * dx + dz * dz) ** 0.5
                ox, oz = -dz * 0.041 / length, dx * 0.041 / length
                offset = len(vertices)
                for u, v in ((a + ox, b + oz), (a - ox, b - oz),
                             (c - ox, d - oz), (c + ox, d + oz)):
                    vertices.append((4.025 - side * (-0.68 + 0.48 * i + 0.40 * u),
                                     side * 4.552, 4.02 + 0.35 * v))
                indices = tuple(range(offset, offset + 4))
                face(indices if side < 0 else indices[::-1], INK)

    mesh = bpy.data.meshes.new("Danchon station exterior")
    mesh.from_pydata(vertices, [], faces)
    assert not mesh.validate()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for loop in polygon.loop_indices:
            finish.data[loop].color_srgb = (*color, 1)
    mesh.update()
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.83
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = finish.name
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Danchon station house", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, expected in ((-4, 0, 4.81), (4.025, -4.65, 5.32),
                           (4.025, -5.09, 2.97), (4.0, -5.8, 0.058),
                           (3.1, 5.60, 2.67)):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, y, 7)), Vector((0, 0, -1)))
        assert hit and abs(point.z - expected) < 0.035, (x, y, point.z, expected)
    for x, expected in ((2.745, -4.80), (5.235, -4.80), (4.025, -4.365)):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, -6, 2.72)), Vector((0, 1, 0)))
        assert hit and abs(point.y - expected) < 0.05, (x, point.y, expected)
    print("Verified crossed ridges, separate entrance hood, sloped threshold and rear canopy.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1040
    scene.render.resolution_y = 650
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.77, 0.84, 0.94, 1)
    background.inputs["Strength"].default_value = 0.62
    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -0.012))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.25, 0.23, 0.20, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    sun.data.angle = 0.15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("forecourt", (-2.8, -23, 3.6), (0, -0.8, 2.45), 41),
        ("entrance-hood", (10.0, -16, 3.65), (3.8, -4.5, 3.34), 57),
        ("trackside", (-13, 20, 4.8), (-0.3, 0, 2.42), 41),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        sun.rotation_euler = Vector((0.37, -0.60 if position[1] > 0 else 0.60, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()
