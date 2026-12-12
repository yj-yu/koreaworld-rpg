"""Build the Simcheon station house from original meter-scale geometry."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongdong-simcheon-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

PLASTER = (0.76, 0.70, 0.60)
BASE = (0.54, 0.44, 0.38)
TRIM = (0.66, 0.62, 0.52)
FRAME = (0.34, 0.39, 0.35)
GLASS = (0.29, 0.37, 0.39)
ROOF = (0.25, 0.24, 0.18)
BLUE = (0.15, 0.34, 0.40)
SHADOW = (0.20, 0.19, 0.16)


def build():
    vertices, faces, colors = [], [], []

    def solid(points, sides, color):
        start = len(vertices)
        vertices.extend(points)
        faces.extend(tuple(start + index for index in face) for face in sides)
        colors.extend([color] * len(sides))

    def box(x0, x1, y0, y1, z0, z1, color):
        solid([(x, y, z) for z in (z0, z1)
               for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))],
              ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
               (2, 3, 7, 6), (3, 0, 4, 7)), color)

    def prism(section, start, end, color, cross):
        points = [(u, v, z) if cross else (v, -u, z)
                  for v in (start, end) for u, z in section]
        count = len(section)
        sides = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
        for index in range(count):
            following = (index + 1) % count
            sides.append((index, count + index, count + following, following))
        solid(points, sides, color)

    def gable(center, half_wall, start, end, eave, peak, *, cross, pitch=0.34):
        half_roof = half_wall + 0.33
        wall_top = peak + (eave - peak) * half_wall / half_roof - 0.18
        prism([(center - half_wall, eave - 0.40),
               (center + half_wall, eave - 0.40), (center + half_wall, wall_top),
               (center, peak - 0.18), (center - half_wall, wall_top)],
              start + 0.32, end - 0.32, PLASTER, cross)
        for side in (-1, 1):
            edge = center + side * half_roof
            slope = sorted(((center, peak), (edge, eave)))
            (u0, z0), (u1, z1) = slope
            for depth, color in ((0.18, TRIM), (0.074, ROOF)):
                top = -0.069 if color == TRIM else 0
                prism([(u0, z0 + top - depth), (u1, z1 + top - depth),
                       (u1, z1 + top), (u0, z0 + top)], start, end, color, cross)
            # Tile ribs follow each slope with slight differences in tone.
            count = round((end - start) / pitch)
            for index in range(count):
                v = start + (index + 0.5) * (end - start) / count
                tint = 1 + ((index * 17 + side) % 7 - 3) * 0.035
                tile = tuple(channel * tint for channel in ROOF)
                prism([(u0, z0 - 0.02), (u1, z1 - 0.02),
                       (u1, z1 + 0.057), (u0, z0 + 0.057)],
                      v - 0.064, v + 0.064, tile, cross)
        prism([(center - 0.095, peak - 0.05), (center + 0.095, peak - 0.05),
               (center + 0.095, peak + 0.055), (center, peak + 0.11),
               (center - 0.095, peak + 0.055)], start, end, ROOF, cross)

    def window(x, y, bottom, width, height, columns, rows, side, *, end=False):
        def panel(x0, x1, z0, z1, offset, thickness, color):
            y0, y1 = sorted((y + side * offset, y + side * (offset + thickness)))
            if end:
                box(y0, y1, -x1, -x0, z0, z1, color)
            else:
                box(x0, x1, y0, y1, z0, z1, color)

        left = x - width / 2
        panel(left - 0.075, left + width + 0.075, bottom - 0.07,
              bottom + height + 0.07, 0, 0.055, TRIM)
        panel(left, left + width, bottom, bottom + height, 0.055, 0.022, GLASS)
        for column in range(columns + 1):
            mullion = left + column * width / columns
            panel(mullion - 0.032, mullion + 0.032, bottom, bottom + height,
                  0.077, 0.045, FRAME)
        for row in range(rows + 1):
            rail = bottom + row * height / rows
            panel(left, left + width, rail - 0.031, rail + 0.031, 0.077, 0.045, FRAME)

    box(-8.75, 8.75, -4.25, 4.25, 0, 0.70, BASE)
    box(-8.72, 8.72, -4.22, 4.22, 0.70, 3.62, PLASTER)
    box(-7.64, -3.16, 4.21, 5.80, 0, 0.61, BASE)
    box(-7.64, -3.16, 4.21, 5.80, 0.61, 3.48, PLASTER)
    gable(0, 4.20, -9.04, 9.04, 3.74, 4.93, cross=False)
    gable(3.05, 2.48, -5.01, 5.01, 3.83, 6.07, cross=True)
    gable(-5.40, 2.22, 0, 6.10, 3.64, 4.75, cross=True)
    box(0.59, 5.51, -4.671, 4.671, 3.29, 3.57, PLASTER)
    box(0.23, 0.68, -2.06, -1.54, 3.92, 5.29, BASE)
    box(0.18, 0.73, -2.11, -1.49, 5.29, 5.39, TRIM)

    for x, width, columns in ((-6.74, 1.57, 3), (-3.02, 4.86, 6), (6.87, 1.59, 2)):
        window(x, -4.22, 1.05, width, 1.46, columns, 3 if columns > 2 else 2, -1)
    window(3.05, -4.22, 0.72, 1.86, 2.12, 2, 1, -1)
    window(3.05, -4.69, 3.56, 1.72, 0.93, 3, 2, -1)
    window(-5.42, 5.80, 1.02, 2.52, 1.50, 3, 2, 1)
    window(3.05, 4.69, 4.50, 0.70, 0.62, 2, 1, 1)
    window(3.12, 4.22, 0.66, 1.74, 2.17, 2, 1, 1)
    window(6.40, 4.22, 0.90, 2.40, 1.54, 3, 2, 1)
    window(-0.08, 4.22, 0.66, 1.42, 2.10, 2, 1, 1)
    window(0.22, 8.72, 1.08, 3.96, 1.73, 4, 2, 1, end=True)
    # Blank panel and louver above the shallow, separate approach hood.
    box(2.24, 3.86, -4.85, -4.69, 4.69, 5.46, FRAME)
    box(2.35, 3.75, -4.87, -4.85, 4.79, 5.36, PLASTER)
    for index in range(5):
        z = 5.53 + index * 0.065
        box(2.83, 3.27, -4.75, -4.69, z, z + 0.025, SHADOW)
    box(1.04, 5.06, -5.23, -4.19, 3.02, 3.20, BLUE)
    box(1.14, 4.96, -5.12, -4.20, 3.20, 3.26, ROOF)
    steps = [(4.20, 0), (5.86, 0)]
    for step in range(4):
        height = (step + 1) * 0.18
        outer = 5.86 - step * 0.30
        inner = outer - 0.30 if step < 3 else 4.20
        steps.extend(((outer, height), (inner, height)))
    prism(steps, 1.71, 4.39, BASE, False)
    # Trackside canopy posts frame an open strip below the low eave.
    prism([(-6.11, 2.90), (-4.19, 3.35), (-4.19, 3.50), (-6.11, 3.00)],
          -2.89, 8.54, ROOF, False)
    for x in (-2.67, 0.26, 4.51, 8.28):
        box(x - 0.06, x + 0.06, 5.87, 5.99, 0.52, 3.06, FRAME)
    box(-2.88, 8.54, 4.20, 6.09, 0, 0.52, BASE)

    mesh = bpy.data.meshes.new("Simcheon station exterior")
    mesh.from_pydata(vertices, [], faces)
    assert not mesh.validate()
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for loop in polygon.loop_indices:
            finish.data[loop].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.86
    paint = material.node_tree.nodes.new("ShaderNodeVertexColor")
    paint.layer_name = finish.name
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Simcheon station house", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, height in ((-7.5, 0, 5.04), (3.05, -4.50, 6.18),
                         (3.05, 4.50, 6.18), (-5.40, 5.90, 4.86),
                         (3.03, -5.07, 3.26)):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, y, 9)), Vector((0, 0, -1)))
        assert hit and abs(point.z - height) < 0.025, (x, y, point, height)
    # The entrance is inset behind the blue hood and the stair rises in four treads.
    hit, point, *_ = scene.ray_cast(depsgraph, Vector((2.9, -8, 1.65)), Vector((0, 1, 0)))
    assert hit and -4.40 < point.y < -4.20, point
    for index in range(4):
        y = -5.71 + 0.30 * index
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((2.9, y, 2)), Vector((0, 0, -1)))
        assert hit and abs(point.z - (index + 1) * 0.18) < 0.001, point
    print("Verified the long ridge, three gable ends, separate hood, entrance setback and four treads.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 660
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.75, 0.82, 0.92, 1)
    background.inputs["Strength"].default_value = 0.62
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    sun.data.angle = 0.18
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, position, target, scale in (
        ("forecourt", (6, -30, 7.3), (0, 0, 2.8), 23),
        ("trackside", (-6, 30, 9.0), (0, 0, 2.7), 23),
        ("entrance-detail", (7.8, -16, 4.7), (3.05, -4.5, 3.1), 11.8),
    ):
        sun.rotation_euler = Vector((-0.46, -0.63 if position[1] > 0 else 0.63, -1)).to_track_quat(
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
