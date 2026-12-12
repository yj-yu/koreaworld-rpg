"""Build the Deungnyang station exterior. Use --review for GLB checks and renders."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "boseong-deungnyang-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WALL = (.68, .69, .68)
JOINT = (.53, .55, .55)
FASCIA = (.82, .79, .66)
ROOF = (.41, .22, .16)
BLUE = (.22, .53, .69)
WOOD = (.36, .22, .13)
GLASS = (.16, .22, .23)
BASE = (.49, .46, .40)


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

    def cylinder(x, y, low, high, radius, color):
        prism([(x + radius * cos(i * pi / 8), y + radius * sin(i * pi / 8), high)
               for i in range(16)], (0, 0, low - high), color)

    def hip_roof(cx, cy, width, depth, ridge, eave, top, color, soffit=None):
        x0, x1 = cx - width / 2, cx + width / 2
        y0, y1 = cy - depth / 2, cy + depth / 2
        lower = [(x0, y0, eave), (x1, y0, eave), (x1, y1, eave), (x0, y1, eave)]
        a, b = (cx - ridge / 2, cy, top), (cx + ridge / 2, cy, top)
        for face in ((lower[0], lower[1], b, a), (lower[1], lower[2], b),
                     (lower[2], lower[3], a, b), (lower[3], lower[0], a)):
            prism(face, (0, 0, -.095), color)
        if soffit is None:
            box(x0, x1, y0, y1, eave - .16, eave - .095, FASCIA)
            box(x0 + .08, x1 - .08, y0 + .08, y1 - .08, eave - .23, eave - .16, FASCIA)
            box(x0 + .17, x1 - .17, y0 + .17, y1 - .17, eave - .31, eave - .23, FASCIA)
        else:
            # The entry roofs have thin edge trim over a recessed underside.
            box(x0, x1, y0, y1, eave - .125, eave - .095, FASCIA)
            box(x0 + .08, x1 - .08, y0 + .08, y1 - .08, eave - .16, eave - .095, soffit)
            for side in (-1, 1):
                for i in range(-39, 40):
                    x = cx + i * .108
                    run = min(1, (width / 2 - abs(x - cx) - .018) / ((width - ridge) / 2))
                    edge = cy + side * depth / 2
                    end = edge - side * (depth / 2) * run
                    z = eave + (top - eave) * run
                    prism([(x, edge, eave + .008), (x + .021, edge, eave + .008),
                           (x + .021, end, z + .008), (x, end, z + .008)],
                          (0, 0, .018), color)

    def facade(x0, x1, y, side, low, high, openings):
        # The backing sits behind the block faces and leaves room for window recesses.
        def panel(a, b, bottom, top, color, projection, depth):
            if a >= b or bottom >= top:
                return
            front = y + side * projection
            rear = front - side * depth
            if depth == 0:
                start = len(vertices)
                vertices.extend(((a, front, bottom), (b, front, bottom),
                                 (b, front, top), (a, front, top)))
                indices = list(range(start, start + 4))
                faces.append(indices if side < 0 else indices[::-1])
                colors.append(color)
            else:
                box(a, b, min(front, rear), max(front, rear), bottom, top, color)

        def blocks(a, b, bottom, top):
            panel(a, b, bottom, top, JOINT, -.015, .18)
            for row in range(int(bottom / .36), int(top / .36) + 1):
                z0, z1 = max(bottom, row * .36 + .009), min(top, (row + 1) * .36 - .009)
                stagger = (row % 2) * .36
                for column in range(int((a - stagger) / .72) - 1, int((b - stagger) / .72) + 2):
                    x = column * .72 + stagger
                    shade = 1 + .018 * ((column * 7 + row * 13) % 5 - 2)
                    panel(max(a, x + .009), min(b, x + .711), z0, z1,
                          tuple(shade * value for value in WALL), 0, 0)

        cursor = x0
        for center, width, sill, head, panes, trim in openings:
            a, b = center - width / 2, center + width / 2
            blocks(cursor, a, low, high)
            blocks(a, b, low, sill)
            blocks(a, b, head, high)
            panel(a, b, sill, head, GLASS, -.13, .05)
            for x in (a, b - .07):
                panel(x, x + .07, sill, head, trim, .018, .15)
            for z in (sill, head - .07):
                panel(a + .07, b - .07, z, z + .07, trim, .018, .15)
            for i in range(1, panes):
                x = a + width * i / panes
                panel(x - .025, x + .025, sill + .07, head - .07, trim, -.058, .08)
            if trim == WOOD and panes > 2:
                for z in (sill + .31, sill + .64):
                    panel(a, b, z, z + .042, trim, -.058, .08)
            cursor = b
        blocks(cursor, x1, low, high)

    box(-13.2, 13.2, -4.06, 4.06, 0, .16, BASE)
    for side in (-1, 1):
        box(-7.84, 7.84, 3.33 * side - .17, 3.33 * side + .17, .16, 5.47, WALL)
    for x in (-7.82, 7.82):
        box(x - .11, x + .11, -3.55, 3.55, .16, 5.47, WALL)

    # The two visible approaches have different upper window rhythms.
    for side, upper in ((-1, (-6.3, -4.2, -1.5, .65, 3.35, 6.25)),
                        (1, (-5.25, -.1, 5.25))):
        facade(-7.95, 7.95, side * 3.65, side, .16, 2.93, [
            (x, width, sill, head, panes, trim) for x, width, sill, head, panes, trim in (
                (-5.5, 1.55, .89, 2.12, 3, FASCIA), (-1.5, 1.02, .89, 2.31, 3, WOOD),
                (0, 1.55, .16, 2.43, 2, WOOD), (1.5, 1.02, .89, 2.31, 3, WOOD),
                (5.4, 1.75, .89, 2.12, 3, FASCIA),
            )
        ])
        facade(-7.95, 7.95, side * 3.65, side, 2.93, 5.47, [
            (x, 1.17 if side < 0 else 1.86, 3.94, 5.04, 3, FASCIA) for x in upper
        ])
        for x in (-7.76, 7.76):
            cylinder(x, side * 3.76, .16, 5.38, .18, FASCIA)

    hip_roof(0, 0, 17.8, 8.65, 15.6, 5.71, 6.79, ROOF)
    for side in (-1, 1):
        cx = side * 10.48
        x0, x1 = cx - 2.64, cx + 2.64
        for face in (-1, 1):
            facade(x0, x1, face * 3.6, face, .16, 2.82, [
                (cx, 1.43, 1.05, 2.17, 3, FASCIA)
            ])
            for x in (x0 + .16, x1 - .16):
                cylinder(x, face * 3.72, .16, 2.9, .15, FASCIA)
        box(x0, x1, -3.36, 3.36, .16, 2.83, WALL)
        # The wing infill terminates just behind the modeled window recesses.
        hip_roof(cx, 0, 6.03, 8.21, 4.62, 3.12, 4.00, ROOF)

    for side in (-1, 1):
        cy = side * 4.60
        soffit = WOOD if side < 0 else FASCIA
        hip_roof(0, cy, 8.65, 2.60, 5.55, 3.12, 4.07, BLUE, soffit)
        outer = side * 5.45
        post_color = WOOD if side < 0 else FASCIA
        for x in (-2.35, 2.35):
            box(x - .16, x + .16, outer - .16, outer + .16, .16, 2.85, post_color)
        box(-2.52, 2.52, outer - .17, outer + .17, 2.79, 2.96, FASCIA)
        for x in (-2.35, 2.35):
            inner, front = sorted((side * 3.61, outer))
            box(x - .08, x + .08, inner, front, 2.89, 2.96, FASCIA)
        # Timber cladding surrounds the windows and links them to the central door.
        wall, trim = sorted((side * 3.65, side * 3.69))
        for direction in (-1, 1):
            x0, x1 = sorted((direction * .79, direction * 2.17))
            box(x0, x1, wall, trim, .16, .89, WOOD)
            box(x0, x1, wall, trim, 2.31, 2.43, WOOD)
            for a, b in ((.79, .99), (2.01, 2.17)):
                left, right = sorted((direction * a, direction * b))
                box(left, right, wall, trim, .89, 2.31, WOOD)
        box(-2.64, 2.64, min(side * 3.65, side * 5.66), max(side * 3.65, side * 5.66),
            .08, .16, BASE)

    # Blank half-round roof marker preserves its outlined silhouette.
    marker = [(1.05 * cos(i * pi / 20), -.09, 6.88 + 1.05 * sin(i * pi / 20))
              for i in range(21)]
    prism(marker, (0, .18, 0), BLUE)
    for x in (-.70, .70):
        box(x - .055, x + .055, -.07, .07, 6.72, 6.92, FASCIA)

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
    for axis, (low, high) in enumerate(((-13.495, 13.495), (-5.9, 5.9), (0, 7.93))):
        actual_low = min(point[axis] for point in points)
        assert abs(actual_low - low) < .001, (axis, actual_low)
        actual_high = max(point[axis] for point in points)
        assert abs(actual_high - high) < .001, (axis, actual_high)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, expected_z in ((4, 0, 6.79), (10.5, 0, 4.0), (-10.5, 0, 4.0),
                             (0, -5.55, 3.39), (0, 5.55, 3.39)):
        hit, position, *_ = scene.ray_cast(depsgraph, (x, y, 10), (0, 0, -1))
        assert hit and abs(position.z - expected_z) < .04, position
    for x, y, z, expected_y in ((2.35, -8, 1.4, -5.61), (.3, -8, 1.4, -3.52),
                                 (2.35, 8, 1.4, 5.61), (.3, 8, 1.4, 3.52)):
        hit, position, *_ = scene.ray_cast(depsgraph, (x, y, z), (0, -y, 0))
        assert hit and abs(position.y - expected_y) < .001, position
    for side in (-1, 1):
        for x, distance, expected_z in ((3.8, 5.86, 2.995), (3.8, 5.72, 2.96),
                                        (3.8, 4.4, 2.96), (2.35, 4.4, 2.89)):
            hit, position, *_ = scene.ray_cast(depsgraph, (x, side * distance, 2.75),
                                                (0, 0, 1))
            assert hit and abs(position.z - expected_z) < .001, position
    print("Verified reimported ridge, wings, both canopy slopes, posts and recessed entries.")
    print("Verified the thin eave edge, soffit recess and support returns on both approaches.")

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
        ("canopy-revision-forecourt", (-8, -42, 7.6), (0, 0, 3.35), 30),
        ("canopy-revision-forecourt-detail", (6, -15, 2.1), (0, -4.55, 2.45), 12),
        ("canopy-revision-trackside-detail", (-6, 15, 2.1), (0, 4.55, 2.45), 12),
    ):
        sun.rotation_euler = Vector((.45, -.65 if eye[1] > 0 else .65, -1)).to_track_quat(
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
