"""Build and review the Gujeol-ri station house in meters."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeongseon-gujeolri-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WALL = (.84, .83, .76)
TRACK_WALL = (.70, .60, .44)
BASE = (.62, .61, .56)
GROUT = (.50, .49, .45)
GLASS = (.25, .36, .37)
LOWER_DOOR = (.29, .43, .44)
FRAME = (.58, .60, .56)
ROOF = (.26, .25, .23)
FASCIA = (.28, .26, .23)
SOFFIT = (.72, .71, .65)
PLAQUE = (.35, .20, .12)

LEFT, RIGHT = -13.88, 13.88
FRONT, BACK = -6.03, 6.03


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

    def facade(start, end, coordinate, normal, top, color, openings, side=False):
        def panel(a, b, low, high, surface, projection=0, thickness=.20):
            if b <= a or high <= low:
                return
            outside = coordinate + normal * projection
            limits = sorted((outside, outside - normal * thickness))
            if side:
                box(*limits, a, b, low, high, surface)
            else:
                box(a, b, *limits, low, high, surface)

        def pier(a, b):
            panel(a, b, 0, .48, BASE, .018)
            panel(a, b, .48, top, color)
            if b - a > .12:
                panel(a, b, .46, .50, BASE, .045, .055)
                for index in range(1, round((b - a) / .43)):
                    seam = a + index * .43
                    if seam < b - .04:
                        panel(seam - .006, seam + .006, .04, .445, GROUT, .020, .003)

        cursor = start
        for a, b, sill, head, splits, transom, door in openings:
            pier(cursor, a)
            panel(a, b, 0, min(.48, sill), BASE, .018)
            panel(a, b, .48, sill, color)
            panel(a, b, head, top, color)
            panel(a, b, sill, head, GLASS, -.134, .024)
            if door:
                panel(a, b, sill, sill + .94, LOWER_DOOR, -.123, .02)
            else:
                panel(a - .07, b + .07, sill - .07, sill, BASE, .065, .20)
            for x in (a + .028, *splits, b - .028):
                panel(x - .026, x + .026, sill, head, FRAME, -.044, .11)
            for z in (sill + .026, transom, head - .026):
                panel(a, b, z - .024, z + .024, FRAME, -.044, .11)
            cursor = b
        pier(cursor, end)

    def window(a, b, sill, head):
        return a, b, sill, head, ((a + b) / 2,), head - .22, False

    def entrance(a, b, head):
        width = b - a
        return a, b, .05, head, tuple(a + width * part for part in (.22, .50, .78)), 2.04, True

    def gable(a, b, near, far, eave, ridge):
        middle = (near + far) / 2
        outline = [(a, near, eave), (a, middle, ridge), (a, far, eave)]
        for first, second in zip(outline, outline[1:]):
            prism([first, (b, *first[1:]), (b, *second[1:]), second],
                  (0, 0, -.14), ROOF)
        for edge in (near, far):
            box(a, b, edge - .055, edge + .055, eave - .17, eave - .025, FASCIA)

    def downpipe(x, face, top):
        y = face - .095
        bend = [(y, .13), (y, top - .54), (y - .40, top - .29), (y - .46, top)]
        for (y0, z0), (y1, z1) in zip(bend, bend[1:]):
            prism([(x - .05, y0 - .04, z0), (x - .05, y0 + .04, z0),
                   (x - .05, y1 + .04, z1), (x - .05, y1 - .04, z1)],
                  (.10, 0, 0), FASCIA)

    box(LEFT, RIGHT, FRONT, BACK, 0, .045, BASE)
    facade(LEFT, -7.1, FRONT + .25, -1, 2.82, WALL, [
        (-13.1, -12.18, .05, 2.33, (), 1.92, True),
        window(-11.18, -10.39, 1.19, 2.21),
        window(-9.69, -8.85, 1.14, 2.22),
        window(-8.15, -7.46, 1.13, 2.22),
    ])
    facade(-7.1, RIGHT, FRONT, -1, 3.35, WALL, [
        window(-5.93, -4.54, 1.14, 2.37),
        window(-3.48, -2.46, 1.13, 2.39),
        window(-1.52, .22, .58, 2.40),
        entrance(7.14, 11.48, 2.67),
    ])
    facade(LEFT, -7.1, BACK, 1, 2.88, TRACK_WALL, [
        window(-10.0, -8.55, .89, 2.33),
    ])
    facade(-7.1, RIGHT, BACK, 1, 3.45, TRACK_WALL, [
        entrance(6.96, 10.72, 2.65),
        window(11.68, 13.10, .88, 2.36),
    ])
    facade(FRONT + .45, BACK - .20, LEFT, -1, 2.82, WALL, [], side=True)
    facade(FRONT + .20, BACK - .20, RIGHT, 1, 3.35, WALL, [
        window(-4.41, -2.98, .66, 2.51),
        window(-1.87, -.35, .66, 2.51),
    ], side=True)

    box(-7.12, -7.10, FRONT + .20, FRONT + .45, 0, 2.88, WALL)
    box(-7.12, -7.10, FRONT + .20, BACK - .20, 2.88, 3.35, WALL)
    gable(-14.30, -7.11, -6.31, 6.47, 2.98, 4.03)
    gable(-7.24, 14.38, -6.70, 6.68, 3.49, 4.53)
    gable(-7.10, 5.90, -4.05, 5.10, 3.89, 4.82)
    # Close the east gable and give the forecourt eave a separate pale soffit.
    prism([(RIGHT, FRONT, 3.35), (RIGHT, -.01, 4.405), (RIGHT, BACK, 3.35)],
          (-.18, 0, 0), WALL)
    box(-7.12, RIGHT, -6.64, FRONT, 3.22, 3.34, SOFFIT)
    for x in (-7.05, 6.43, 13.47):
        downpipe(x, FRONT, 3.39)

    for x in (9.18, 9.44):
        box(x - .016, x + .016, FRONT + .018, FRONT + .123, .96, .995, FRAME)
        box(x - .016, x + .016, FRONT + .018, FRONT + .123, 1.34, 1.375, FRAME)
        box(x - .016, x + .016, FRONT + .015, FRONT + .046, .96, 1.375, FRAME)

    # Plain display panels and an unlettered wood plaque below the eave.
    for a, b, low, high in ((1.47, 3.45, .52, 2.83), (11.76, 13.20, .52, 1.94)):
        box(a, b, FRONT - .08, FRONT, low, high, FASCIA)
        box(a + .06, b - .06, FRONT - .085, FRONT - .08, low + .07, high - .065, FRAME)
    box(8.52, 10.22, FRONT - .09, FRONT, 2.80, 3.06, PLAQUE)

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
    graph = bpy.context.evaluated_depsgraph_get()

    def expect(origin, direction, axis, value):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit and abs(point[axis] - value) < .012, (origin, point, value)

    for x, y, height in ((-11, .08, 4.03), (10, -.01, 4.53), (-1, .525, 4.82)):
        expect((x, y, 8), (0, 0, -1), 2, height)
    for x in (7.43, 8.75, 9.82, 11.21):
        expect((x, -9, 1.62), (0, 1, 0), 1, FRONT + .134)
        expect((x, -9, 2.04), (0, 1, 0), 1, FRONT + .044)
        expect((x, -9, 2.35), (0, 1, 0), 1, FRONT + .134)
    for y in (-3.94, -1.42):
        expect((17, y, 1.29), (-1, 0, 0), 0, RIGHT - .134)
    print("Verified three roof levels, the four ticket-entry glazing bays and transom, and two recessed return windows.")

    bpy.ops.mesh.primitive_plane_add(size=240, location=(0, 0, -.006))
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
        ("forecourt", (22, -39, 3.7), (0, -1, 2.4), 34),
        ("ticket-entry", (19, -21, 2.8), (8.5, -5.3, 1.9), 16),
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
