"""Build the restored Hwabon station exterior. Blender -Y faces the forecourt."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gunwi-old-hwabon-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

PLASTER = (0.87, 0.80, 0.70)
BLUE = (0.34, 0.53, 0.68)
WOOD = (0.57, 0.34, 0.17)
GLASS = (0.31, 0.37, 0.39)
ROOF = (0.23, 0.21, 0.22)
STONE = (0.53, 0.51, 0.46)
BOARD = (0.89, 0.84, 0.72)
HALF = 9.15
FRONT = -3.75
REAR = 3.75
EAVE = 3.82
MAIN_RIDGE = 5.62
CROSS_RIDGE = 7.03
ENTRY = 3.15
BAY = -3.95
BAY_REAR = 4.65


def build():
    vertices, faces, colors = [], [], []

    def prism(surface, back, color):
        first, count = len(vertices), len(surface)
        vertices.extend(surface + back)
        faces.append(tuple(range(first, first + count)))
        faces.append(tuple(reversed(range(first + count, first + 2 * count))))
        for i in range(count):
            j = (i + 1) % count
            faces.append((first + j, first + i, first + i + count, first + j + count))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        top = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        prism(top, [(x, y, z0) for x, y, _ in top], color)

    def sheet(points, color=ROOF, thickness=0.16):
        prism(points, [(x, y, z - thickness) for x, y, z in points], color)

    def facade(start, end, plane, outward, openings, side=False):
        def panel(a, b, bottom, top, color, face=0, depth=0.18):
            if a >= b or bottom >= top:
                return
            n0, n1 = sorted((plane + outward * face, plane + outward * (face - depth)))
            if side:
                box(n0, n1, a, b, bottom, top, color)
            else:
                box(a, b, n0, n1, bottom, top, color)

        def wall(a, b, bottom, top):
            for level in (0.37, 0.57, 0.77):
                panel(a, b, max(level, bottom), min(level + 0.196, top), BLUE)
            panel(a, b, max(0.97, bottom), top, PLASTER)

        edge = start
        for a, b, bottom, top, door in openings:
            wall(edge, a, 0.37, EAVE)
            wall(a, b, 0.37, bottom)
            wall(a, b, top, EAVE)
            panel(a, b, bottom, top, GLASS, -0.12, 0.03)
            if door:
                panel(a, b, bottom, bottom + 0.75, WOOD, -0.08, 0.05)
            for x in (a + 0.032, (a + b) / 2, b - 0.032):
                panel(x - 0.032, x + 0.032, bottom, top, WOOD, 0.025, 0.145)
            for z in (bottom + 0.032, top - 0.48, top - 0.032):
                panel(a, b, z - 0.032, z + 0.032, WOOD, 0.035, 0.155)
            if not door:
                panel(a - 0.045, b + 0.045, bottom - 0.06, bottom, WOOD, 0.06, 0.12)
            else:
                for fraction in (0.47, 0.60, 0.74):
                    z = bottom + (top - bottom) * fraction
                    panel(a, b, z - 0.021, z + 0.021, WOOD, -0.04, 0.085)
            edge = b
        wall(edge, end, 0.37, EAVE)

    box(-HALF, HALF, FRONT, REAR, 0, 0.37, STONE)
    box(BAY - 1.58, BAY + 1.58, REAR, BAY_REAR, 0, 0.37, STONE)
    facade(-HALF, HALF, FRONT, -1, [
        (-7.93, -6.25, 2.41, 3.01, False),
        (-4.74, -3.75, 1.02, 3.21, False),
        (-3.23, -2.24, 1.02, 3.21, False),
        (-1.72, -0.73, 1.02, 3.21, False),
        (1.99, 4.31, 0.37, 3.11, True),
        (6.55, 7.87, 1.03, 3.24, False),
    ])
    facade(-HALF, BAY - 1.58, REAR, 1, [(-8.05, -6.84, 0.37, 2.65, True)])
    facade(BAY + 1.58, HALF, REAR, 1, [
        (-1.48, -0.28, 0.37, 2.74, True),
        (1.98, 4.32, 0.37, 3.07, True),
        (6.09, 7.42, 1.08, 2.87, False),
    ])
    facade(BAY - 1.58, BAY + 1.58, BAY_REAR, 1, [
        (BAY - 1.15, BAY + 1.15, 1.08, 3.42, False),
    ])
    for sign in (-1, 1):
        facade(FRONT + 0.18, REAR - 0.18, sign * HALF, sign, [], side=True)
        facade(REAR, BAY_REAR - 0.18, BAY + sign * 1.58, sign, [], side=True)

    # Long hipped roof. The higher transverse gable cuts across the main slopes.
    eave_x, eave_y, ridge_x = 9.65, 4.28, 7.48
    for sign in (-1, 1):
        y = sign * eave_y
        if sign < 0:
            valley = 3.08 * (CROSS_RIDGE - MAIN_RIDGE) / (CROSS_RIDGE - 3.84)
            for side in (-1, 1):
                sheet([(side * eave_x, y, EAVE), (ENTRY + side * 3.08, y, EAVE),
                       (ENTRY + side * valley, 0, MAIN_RIDGE),
                       (side * ridge_x, 0, MAIN_RIDGE)])
        else:
            sheet([(-eave_x, y, EAVE), (eave_x, y, EAVE),
                   (ridge_x, 0, MAIN_RIDGE), (-ridge_x, 0, MAIN_RIDGE)])
        x = sign * eave_x
        sheet([(x, -eave_y, EAVE), (x, eave_y, EAVE), (sign * ridge_x, 0, MAIN_RIDGE)])
        eaves = ((-eave_x, ENTRY - 3.08), (ENTRY + 3.08, eave_x)) if sign < 0 else ((-eave_x, eave_x),)
        for a, b in eaves:
            box(a, b, y - 0.055, y + 0.055, EAVE - 0.19, EAVE - 0.08, WOOD)
    box(-ridge_x, ENTRY - valley, -0.065, 0.065, MAIN_RIDGE - 0.10, MAIN_RIDGE + 0.045, ROOF)
    box(ENTRY + valley, ridge_x, -0.065, 0.065, MAIN_RIDGE - 0.10, MAIN_RIDGE + 0.045, ROOF)

    def cross_gable(center, half_width, wall, verge, inner, peak, spring):
        outward = 1 if verge > inner else -1
        wall += outward * 0.006
        left, right = center - half_width + 0.19, center + half_width - 0.19
        end = [(left, wall, EAVE - 0.23), (right, wall, EAVE - 0.23),
               (right, wall, spring - 0.06), (center, wall, peak - 0.17),
               (left, wall, spring - 0.06)]
        prism(end, [(x, y - outward * 0.18, z) for x, y, z in end], PLASTER)
        for sign in (-1, 1):
            x = center + sign * half_width
            sheet([(center, verge, peak), (x, verge, spring),
                   (x, inner, spring), (center, inner, peak)])
            inside = verge - outward * 0.18
            sheet([(center, verge, peak - 0.13), (x, verge, spring - 0.13),
                   (x, inside, spring - 0.13), (center, inside, peak - 0.13)], WOOD, 0.13)

    # Build the two ends of the tall transverse roof with a shared ridge at y=0.
    cross_gable(ENTRY, 3.08, FRONT, -4.50, 0, CROSS_RIDGE, 3.84)
    cross_gable(ENTRY, 3.08, REAR, 4.20, 0, CROSS_RIDGE, 3.84)
    cross_gable(BAY, 1.98, BAY_REAR, 5.17, 0, 5.88, 3.95)

    box(1.38, 2.10, 1.05, 1.81, 5.10, 6.56, WOOD)
    box(1.34, 2.14, 1.01, 1.85, 6.55, 6.64, ROOF)
    for x in (2.57, 3.15, 3.73):
        box(x - 0.20, x + 0.20, FRONT - 0.045, FRONT - 0.006, 5.20, 5.65, BOARD)
    box(2.89, 3.41, FRONT - 0.044, FRONT - 0.007, 6.02, 6.59, WOOD)
    box(2.06, 4.24, FRONT - 0.045, FRONT - 0.006, 4.32, 4.83, WOOD)
    for x in (2.12, 2.83, 3.54):
        box(x, x + 0.65, FRONT - 0.054, FRONT - 0.043, 4.37, 4.78, BOARD)
    box(2.94, 3.36, REAR + 0.005, REAR + 0.052, 5.51, 6.38, BOARD)

    # Two distinct timber shelters. The plaza hood hangs on wall brackets.
    sheet([(1.13, -4.94, 3.40), (5.17, -4.94, 3.40),
           (5.17, FRONT + 0.02, 3.61), (1.13, FRONT + 0.02, 3.61)], thickness=0.095)
    box(1.13, 5.17, -4.95, -4.78, 3.21, 3.31, WOOD)
    for x in (1.37, 4.93):
        bracket = [(x - 0.055, FRONT, 2.62), (x - 0.055, FRONT, 3.29),
                   (x - 0.055, -4.77, 3.29), (x - 0.055, -4.77, 3.17)]
        prism(bracket, [(x + 0.055, y, z) for _, y, z in bracket], WOOD)
    for i in range(3):
        box(1.41, 4.89, FRONT - 1.54 + i * 0.32, FRONT, 0, 0.12 * (i + 1), STONE)

    sheet([(-2.57, 5.36, 3.40), (8.86, 5.36, 3.40),
           (8.86, REAR - 0.05, EAVE), (-2.57, REAR - 0.05, EAVE)], thickness=0.13)
    box(-2.53, 8.82, 5.14, 5.32, 3.14, 3.32, WOOD)
    for x in (1.13, 4.91, 8.64):
        box(x - 0.068, x + 0.068, 5.15, 5.29, 0.37, 3.19, WOOD)
        box(x - 0.12, x + 0.12, 5.08, 5.36, 0.30, 0.40, STONE)
    box(-2.56, 8.85, REAR, 5.35, 0, 0.37, STONE)

    mesh = bpy.data.meshes.new("station-exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            finish.data[index].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.88
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = finish.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    station = bpy.data.objects.new("station-house", mesh)
    bpy.context.collection.objects.link(station)
    bpy.context.view_layer.objects.active = station
    station.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")



def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def check_ray(start, direction, axis, expected):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector(start), Vector(direction))
        assert hit and abs(point[axis] - expected) < 0.025, (start, point, expected)

    for x, y, height in ((-5.8, 0, MAIN_RIDGE + 0.045), (6.8, 0, MAIN_RIDGE + 0.045),
                         (ENTRY, -4.35, CROSS_RIDGE), (ENTRY, 4.10, CROSS_RIDGE),
                         (BAY, 5.05, 5.88)):
        check_ray((x, y, 9), (0, 0, -1), 2, height)
    for x in (1.37, 4.93):
        check_ray((x, -8, 3.19), (0, 1, 0), 1, -4.77)
    check_ray((1.13, 9, 1.9), (0, -1, 0), 1, 5.29)
    check_ray((0.10, 9, 1.9), (0, -1, 0), 1, REAR)
    print("Verified five roof points, both plaza brackets, a platform post and its adjacent open bay.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 650
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.72, 0.78, 0.86, 1)
    background.inputs["Strength"].default_value = 0.72
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 1.65
    sun.data.angle = 0.15
    for label, position, target, scale in (
        ("forecourt", (3, -28, 2.35), (0, 0, 3.08), 22.0),
        ("platform", (-2, 27, 2.55), (0, 1.0, 3.10), 22.0),
        ("entrance-detail", (7, -13, 2.35), (3.15, -3.8, 3.52), 10.0),
    ):
        sun.rotation_euler = Vector((-0.38, -0.48 if position[1] > 0 else 0.48, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        bpy.ops.object.camera_add(location=position)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.type = "ORTHO"
        camera.data.ortho_scale = scale
        scene.camera = camera
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              use_selection=True)
    if "--review" in sys.argv:
        review()
