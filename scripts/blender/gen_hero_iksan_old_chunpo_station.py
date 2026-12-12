"""Original exterior of the former Chunpo station house, with Blender -Y plaza-facing."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "iksan-old-chunpo-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

WALL = (0.82, 0.80, 0.72)
BASE = (0.35, 0.70, 0.69)
TRIM = (0.66, 0.80, 0.77)
FRAME = (0.23, 0.58, 0.68)
GLASS = (0.20, 0.28, 0.31)
SLATE = (0.29, 0.31, 0.35)
STONE = (0.48, 0.46, 0.42)
WIDTH = 13.2
DEPTH = 6.1
EAVE = 3.05
RIDGE = 4.90
CROSS_X = -1.45
CROSS_WALL = 1.70
CROSS_ROOF = 2.10
REAR = DEPTH / 2
PROJECTION = REAR + 1.20


def build():
    vertices, faces, colors = [], [], []

    def prism(side, opposite, color):
        start, count = len(vertices), len(side)
        vertices.extend(side + opposite)
        faces.extend((tuple(range(start, start + count)),
                      tuple(reversed(range(start + count, start + 2 * count)))))
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + j, start + i, start + count + i, start + count + j))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        top = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        prism(top, [(x, y, z0) for x, y, _ in top], color)

    def roof(top, color=SLATE, depth=0.11):
        prism(top, [(x, y, z - depth) for x, y, z in top], color)

    def facade(start, end, at, direction, openings, end_wall=False):
        def panel(a, b, low, high, color, out=0, thickness=0.16):
            if b <= a or high <= low:
                return
            n0, n1 = sorted((at + direction * out, at + direction * (out - thickness)))
            if end_wall:
                box(n0, n1, a, b, low, high, color)
            else:
                box(a, b, n0, n1, low, high, color)

        def wall(a, b, low, high):
            panel(a, b, low, min(0.79, high), BASE)
            panel(a, b, max(0.79, low), high, WALL)

        edge = start
        for a, b, low, high, door in openings:
            wall(edge, a, 0.14, EAVE)
            wall(a, b, 0.14, low)
            wall(a, b, high, EAVE)
            panel(a, b, low, high, GLASS, -0.10, 0.02)
            if door:
                panel(a, b, low, low + 0.83, FRAME, -0.065, 0.027)
            for x in (a + 0.025, (a + b) / 2, b - 0.025):
                panel(x - 0.025, x + 0.025, low, high, FRAME, 0.02, 0.13)
            for z in (low + 0.025, low + (high - low) * 0.5, high - 0.30, high - 0.025):
                panel(a, b, z - 0.024, z + 0.024, FRAME, 0.023, 0.13)
            panel(a - 0.06, b + 0.06, low - 0.055, low, TRIM, 0.05, 0.10)
            edge = b
        wall(edge, end, 0.14, EAVE)

    half = WIDTH / 2
    left, right = CROSS_X - CROSS_WALL, CROSS_X + CROSS_WALL
    box(-half, half, -REAR, REAR, 0, 0.14, STONE)
    box(left, right, REAR, PROJECTION, 0, 0.14, STONE)
    facade(-half, half, -REAR, -1, [
        (-5.85, -4.94, 1.03, 2.52, False),
        (-2.85, -1.94, 1.03, 2.52, False),
        (1.45, 2.95, 0.15, 2.55, True),
        (3.98, 4.80, 1.03, 2.52, False),
    ])
    box(1.24, 3.18, -3.59, -3.04, 0, 0.14, STONE)
    facade(-half, left, REAR, 1, [(-5.80, -4.82, 0.15, 2.47, True)])
    facade(right, half, REAR, 1, [
        (0.62, 1.49, 0.15, 2.47, True),
        (3.60, 4.83, 0.15, 2.55, True),
    ])
    facade(left, right, PROJECTION, 1, [
        (-2.52, -1.62, 0.85, 2.79, False),
        (-1.33, -0.43, 0.85, 2.79, False),
    ])
    facade(REAR, PROJECTION - 0.16, left, -1, [], end_wall=True)
    facade(REAR, PROJECTION - 0.16, right, 1, [], end_wall=True)
    for sign in (-1, 1):
        x = sign * half
        facade(-REAR + 0.16, REAR - 0.16, x, sign, [
            (-1.59, -0.84, 1.0, 2.49, False),
            (0.22, 0.97, 1.0, 2.49, False),
        ], end_wall=True)
        triangle = [(x, -REAR, EAVE), (x, REAR, EAVE), (x, 0, 4.77)]
        prism(triangle, [(x - sign * 0.16, y, z) for _, y, z in triangle], WALL)

    # The plaza roof is continuous. The rear slopes meet the cross gable at two valleys.
    verge, edge = 7.00, 3.45
    roof([(-verge, -edge, EAVE), (verge, -edge, EAVE),
          (verge, 0, RIDGE), (-verge, 0, RIDGE)])
    for sign in (-1, 1):
        outer = sign * verge
        valley = CROSS_X + sign * CROSS_ROOF
        cross_tip = PROJECTION + 0.34
        roof([(outer, 0, RIDGE), (CROSS_X, 0, RIDGE),
              (valley, edge, EAVE), (outer, edge, EAVE)])
        roof([(CROSS_X, 0, RIDGE), (valley, edge, EAVE),
              (valley, cross_tip, EAVE), (CROSS_X, cross_tip, RIDGE)])
        roof([(CROSS_X, cross_tip, RIDGE - 0.10), (valley, cross_tip, EAVE - 0.10),
              (valley, cross_tip - 0.12, EAVE - 0.10),
              (CROSS_X, cross_tip - 0.12, RIDGE - 0.10)], TRIM, 0.14)
        for side in (-1, 1):
            roof([(outer, 0, RIDGE - 0.10), (outer, side * edge, EAVE - 0.10),
                  (outer - sign * 0.12, side * edge, EAVE - 0.10),
                  (outer - sign * 0.12, 0, RIDGE - 0.10)], TRIM, 0.14)
        box(outer - 0.07, outer + 0.07, -0.07, 0.07, RIDGE - 0.09, RIDGE + 0.12, SLATE)
    box(-verge, verge, -edge - 0.02, -edge + 0.05, EAVE - 0.22, EAVE - 0.09, TRIM)
    cross_face = [(left, PROJECTION, EAVE), (right, PROJECTION, EAVE),
                  (CROSS_X, PROJECTION, 4.78)]
    prism(cross_face, [(x, y - 0.16, z) for x, y, z in cross_face], WALL)
    box(CROSS_X - 0.59, CROSS_X + 0.59, PROJECTION + 0.004, PROJECTION + 0.045,
        2.93, 3.50, (0.66, 0.62, 0.55))
    box(CROSS_X - 0.075, CROSS_X + 0.075, PROJECTION + 0.26, PROJECTION + 0.40,
        RIDGE - 0.09, RIDGE + 0.12, SLATE)

    # Station entrance hood and separate trackside timber lean-to.
    box(1.20, 3.20, -3.67, -3.02, 2.60, 2.73, TRIM)
    box(-0.73, 0.68, -3.095, -3.054, 2.40, 2.92, (0.67, 0.68, 0.65))
    for x in (1.35, 3.05):
        brace = [(x, -3.07, 2.32), (x, -3.07, 2.63), (x, -3.51, 2.63)]
        prism(brace, [(x + 0.075, y, z) for x, y, z in brace], TRIM)
    canopy_edge = 5.03
    roof([(0.44, 3.01, 2.91), (6.19, 3.01, 2.91),
          (6.19, canopy_edge, 2.39), (0.44, canopy_edge, 2.39)], depth=0.075)
    box(0.44, 6.19, 4.90, canopy_edge, 2.25, 2.41, TRIM)
    for x in (0.55, 3.31, 6.02):
        box(x - 0.047, x + 0.047, 4.81, 4.91, 0.14, 2.31, TRIM)
        box(x - 0.10, x + 0.10, 4.74, 4.98, 0, 0.14, STONE)
        brace = [(x - 0.034, 4.82, 1.89), (x - 0.034, 4.82, 2.04),
                 (x - 0.034, 4.35, 2.47), (x - 0.034, 4.35, 2.34)]
        prism(brace, [(x + 0.034, y, z) for _, y, z in brace], TRIM)
    for x in (0.53, 1.35, 2.17, 2.99, 3.81, 4.63, 5.45, 6.10):
        roof([(x, 3.02, 2.84), (x + 0.055, 3.02, 2.84),
              (x + 0.055, 4.93, 2.35), (x, 4.93, 2.35)], TRIM, 0.10)
    roof([(-5.99, 3.00, 2.65), (-4.54, 3.00, 2.65),
          (-4.54, 3.63, 2.53), (-5.99, 3.63, 2.53)], TRIM, 0.07)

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

    for x, y, height in ((-5, 0, RIDGE), (5, 0, RIDGE),
                         (CROSS_X, 4.45, RIDGE), (2.6, 4.3, 2.578)):
        check_ray((x, y, 8), (0, 0, -1), 2, height)
    for x, z, y in ((-2.23, 1.38, PROJECTION - 0.10), (-1.05, 1.38, PROJECTION - 0.10),
                     (-1.45, 1.38, PROJECTION), (3.31, 1.65, 4.91), (2.2, 1.65, REAR)):
        check_ray((x, 9, z), (0, -1, 0), 1, y)
    check_ray((2.2, -8, 2.66), (0, 1, 0), 1, -3.67)
    print("Verified both ridge ends, projecting cross ridge, canopy slopes and opening, paired recessed sash and plaza hood.")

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
        ("plaza", (10, -24, 3.2), (0, 0, 2.30), 16.8),
        ("trackside", (3, 24, 7.6), (0, 1.0, 2.35), 16.8),
        ("trackside-detail", (4, 14, 2.9), (0.15, 3.80, 2.56), 11.1),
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
