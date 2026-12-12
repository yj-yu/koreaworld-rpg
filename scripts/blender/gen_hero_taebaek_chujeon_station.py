"""Build the Chujeon Station exterior. Use --review for GLB checks and renders."""

from math import cos, hypot, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "taebaek-chujeon-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WALL = (.89, .76, .39)
FASCIA = (.94, .83, .48)
BAND = (.60, .37, .27)
ROOF = (.46, .43, .34)
GLASS = (.19, .25, .26)
FRAME = (.77, .77, .70)
DOOR = (.58, .61, .58)
BASE = (.46, .44, .37)
CANOPY = (.34, .48, .54)
SIGN = (.18, .49, .61)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, colors = [], [], []

    def prism(outline, offset, color):
        start = len(vertices)
        vertices.extend(outline)
        vertices.extend(tuple(Vector(point) + Vector(offset)) for point in outline)
        front = list(range(start, start + len(outline)))
        back = [index + len(outline) for index in front]
        normal = (Vector(outline[1]) - Vector(outline[0])).cross(
            Vector(outline[2]) - Vector(outline[0]))
        if normal.dot(Vector(offset)) > 0:
            front.reverse()
            back.reverse()
        faces.extend((front, back[::-1]))
        for i in range(len(front)):
            j = (i + 1) % len(front)
            faces.append((front[j], front[i], back[i], back[j]))
        colors.extend([color] * (len(front) + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
              (0, 0, z0 - z1), color)

    def facade(left, right, y, facing, openings):
        """Build solid wall strips around inset window and door assemblies."""
        def panel(a, b, low, high, color, projection=0, thickness=.18):
            if b <= a or high <= low:
                return
            face = y + facing * projection
            back = face - facing * thickness
            box(a, b, min(face, back), max(face, back), low, high, color)

        cursor = left
        for a, b, sill, head, panes, door in openings:
            panel(cursor, a, .10, 3.02, WALL)
            panel(a, b, .10, sill, WALL)
            panel(a, b, head, 3.02, WALL)
            panel(a, b, sill, head, GLASS, -.13, .035)
            if door:
                panel(a, b, sill, sill + 1.09, DOOR, -.09, .04)
            for x in (a, b - .06):
                panel(x, x + .06, sill, head, FRAME, -.018, .15)
            for z in (sill, head - .05):
                panel(a + .06, b - .06, z, z + .05, FRAME, -.018, .15)
            for i in range(1, panes):
                x = a + (b - a) * i / panes
                panel(x - .027, x + .027, sill, head, FRAME, -.042, .085)
            if sill > .5:
                middle = (sill + head) / 2
                panel(a + .06, b - .06, middle - .018, middle + .018,
                      FRAME, -.042, .085)
            cursor = b
        panel(cursor, right, .10, 3.02, WALL)

    def curved_canopy(center, width):
        # Shallow quarter-arch panels with exposed curved edge rails.
        def shell(left, right, drop, thickness, color):
            def point(x, index):
                angle = index * pi / 20
                return (x, -3.65 - .69 * sin(angle),
                        2.68 - .29 * (1 - cos(angle)) + drop)

            for index in range(10):
                prism([point(left, index), point(right, index),
                       point(right, index + 1), point(left, index + 1)],
                      (0, 0, -thickness), color)

        shell(center - width / 2, center + width / 2, 0, .018, CANOPY)
        for x in (center - width / 2, center, center + width / 2):
            shell(x - .022, x + .022, .015, .052, FRAME)

    box(-15, 15, -3.65, 3.65, 0, .10, BASE)
    facade(-14.82, -2.95, -3.65, -1, [
        (-13.55, -12.48, .10, 2.33, 1, True),
        (-9.6, -8.02, .10, 2.33, 2, True),
        (-5.78, -4.83, .10, 2.24, 1, True),
    ])
    facade(-2.77, 1.50, -4.32, -1, [
        (-2.25, 1.21, .81, 2.69, 2, False),
    ])
    facade(1.68, 14.82, -3.65, -1, [
        (2.00, 2.80, .10, 2.17, 1, False),
        (3.68, 4.42, .72, 2.53, 2, False),
        (5.08, 7.13, .10, 2.22, 2, False),
        (7.83, 8.65, .72, 2.53, 2, False),
        (10.25, 11.42, 2.05, 2.55, 2, False),
        (13.10, 14.24, 1.15, 2.41, 2, False),
    ])
    facade(-14.82, 14.82, 3.65, 1, [
        (-10.2, -8.9, 1.14, 2.32, 2, False),
        (10.8, 11.9, .10, 2.29, 1, True),
    ])
    box(-15, -14.82, -3.65, 3.65, .10, 3.02, WALL)
    box(14.82, 15, -3.65, 3.65, .10, 3.02, WALL)
    for a, b in ((-2.95, -2.77), (1.50, 1.68)):
        box(a, b, -4.32, -3.65, .10, 3.02, WALL)
    box(-2.95, 1.68, -4.32, -3.65, .015, .10, BASE)

    box(-15.22, 15.22, -3.84, 3.84, 2.93, 3.17, BAND)
    box(-15.48, 15.48, -4.10, 3.94, 3.17, 3.41, FASCIA)
    box(-15.31, 15.31, -3.96, 3.80, 3.41, 3.44, ROOF)
    box(-3.28, 2.06, -4.58, -4.10, 3.07, 3.54, FASCIA)
    box(-3.20, 1.98, -4.51, -4.10, 3.54, 3.57, ROOF)
    box(2.10, 12.55, -4.36, -4.10, 3.05, 3.38, BAND)
    box(2.10, 12.55, -4.42, -4.10, 3.27, 3.41, FASCIA)
    for x in (2.28, 3.68, 7.41, 10.50, 12.30):
        prism([(x, -3.64, 2.86), (x, -4.34, 3.05), (x, -3.64, 3.05)],
              (.14, 0, 0), FASCIA)
    curved_canopy(-13.02, 1.54)
    curved_canopy(-8.81, 1.93)
    box(-6.05, -4.56, -4.09, -3.65, 2.44, 2.53, BAND)
    for a, b in ((-13.58, -12.44), (-9.65, -7.99), (-5.84, -4.74), (5.0, 7.2)):
        box(a, b, -3.90, -3.65, .015, .10, BASE)

    for x in (-2.35, .87):
        box(x, x + .065, -3.62, -3.53, 3.43, 4.22, FRAME)
    box(-2.61, 1.27, -3.69, -3.58, 3.93, 5.04, SIGN)
    box(3.65, 10.88, -4.45, -4.37, 3.38, 4.13, SIGN)

    # Original geometric strokes for the Korean place name on the roof board.
    for origin, strokes in (
        (-1.92, ((.39, .77, .60, .77), (.14, .64, .86, .64),
                 (.50, .63, .16, .39), (.50, .63, .84, .39),
                 (.08, .30, .92, .30), (.50, .30, .50, .12))),
        (-.38, ((.08, .72, .57, .72), (.32, .71, .08, .39),
                (.32, .71, .56, .39), (.52, .56, .80, .56),
                (.80, .77, .80, .35), (.22, .30, .22, .13),
                (.22, .13, .85, .13))),
    ):
        for x0, z0, x1, z1 in strokes:
            dx, dz = x1 - x0, z1 - z0
            half_width = .032 / hypot(dx, dz)
            ox, oz = -dz * half_width, dx * half_width
            prism([(origin + x + ox * side, -3.692, 4.02 + z + oz * side)
                   for x, z, side in ((x0, z0, -1), (x1, z1, -1),
                                      (x1, z1, 1), (x0, z0, 1))],
                  (0, -.003, 0), (.96, .95, .87))

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    assert not mesh.validate()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    bpy.context.view_layer.objects.active = model
    model.select_set(True)
    attribute = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for corner in polygon.loop_indices:
            attribute.data[corner].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station surfaces")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .84
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = attribute.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate(((-15.48, 15.48), (-4.58, 3.94), (0, 5.04))):
        assert abs(min(point[axis] for point in points) - low) < .001
        assert abs(max(point[axis] for point in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, z in ((-14, 0, 3.44), (14, 0, 3.44), (-.5, -4.47, 3.57),
                    (11.5, -4.39, 3.41)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 8), (0, 0, -1))
        assert hit and abs(point.z - z) < .001, point
    for x in (-13.22, -9.11):
        heights = []
        for y in (-3.72, -4.03, -4.30):
            hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 2.88), (0, 0, -1))
            assert hit and 2.46 < point.z < 2.69, point
            heights.append(point.z)
        assert heights[0] - heights[1] < heights[1] - heights[2]
    for x, expected in ((.2, -4.19), (6.40, -3.52)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -7, 1.65), (0, 1, 0))
        assert hit and abs(point.y - expected) < .001, point
    print("Verified bounds, four roof levels, six canopy samples and two recessed openings.")

    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -.006))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.24, .26, .24, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.71, .78, .91, 1)
    background.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 650
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("trackside", (-6, -45, 4.2), (0, 0, 2.45), 34),
        ("door-canopies", (-19, -15, 3.15), (-5.5, -3.1, 1.9), 17),
    ):
        sun.rotation_euler = Vector((-.45, .65, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / f"audit/regional-landmarks/{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
