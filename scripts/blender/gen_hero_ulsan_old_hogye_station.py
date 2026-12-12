"""Build the former Hogye station house with Blender -Y toward the forecourt."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "ulsan-old-hogye-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
PLASTER = (0.88, 0.85, 0.76)
PLINTH = (0.67, 0.63, 0.52)
FASCIA = (0.71, 0.74, 0.74)
ROOF = (0.34, 0.23, 0.23)
GUTTER = (0.22, 0.22, 0.22)
FRAME = (0.62, 0.64, 0.58)
GLASS = (0.22, 0.33, 0.31)
EAVE = 3.28
RIDGE = 4.98
CROSS_X = 3.1
CROSS_HALF = 3.65


def build():
    vertices, faces, finishes = [], [], []

    def prism(front, back, color):
        start = len(vertices)
        count = len(front)
        vertices.extend(front + back)
        faces.extend((tuple(range(start, start + count)),
                      tuple(reversed(range(start + count, start + 2 * count)))))
        for index in range(count):
            next_index = (index + 1) % count
            faces.append((start + next_index, start + index,
                          start + index + count, start + next_index + count))
        finishes.extend([color] * (count + 2))

    def box(a, b, c, d, low, high, color):
        top = [(a, c, high), (b, c, high), (b, d, high), (a, d, high)]
        prism(top, [(x, y, low) for x, y, _ in top], color)

    def elevation(start, end, y, side, openings):
        def panel(a, b, low, high, color, offset=0, depth=0.20):
            if b > a and high > low:
                exterior, interior = sorted((y + side * offset, y + side * (offset - depth)))
                box(a, b, exterior, interior, low, high, color)

        def wall(a, b, low, high):
            panel(a, b, low, min(high, 0.66), PLINTH)
            panel(a, b, max(low, 0.66), high, PLASTER)

        edge = start
        for a, b, low, high, divisions in openings:
            wall(edge, a, 0.10, EAVE)
            wall(a, b, 0.10, low)
            wall(a, b, high, EAVE)
            panel(a, b, low, high, GLASS, -0.09, 0.03)
            for index in range(divisions + 1):
                x = a + (b - a) * index / divisions
                panel(x - 0.027, x + 0.027, low, high, FRAME, 0.014, 0.14)
            for z in (low + 0.027, high - 0.027, high - 0.40):
                panel(a, b, z - 0.027, z + 0.027, FRAME, 0.014, 0.14)
            edge = b
        wall(edge, end, 0.10, EAVE)

    def roof_panel(points, color, thickness):
        prism(points, [(x, y, z - thickness) for x, y, z in points], color)

    def gable_face(points, depth, along_x):
        vector = Vector((depth, 0, 0) if along_x else (0, depth, 0))
        prism(points, [tuple(Vector(p) + vector) for p in points], PLASTER)

    box(-18, 18, -4, 3.35, 0, 0.10, PLINTH)
    box(-4, 18, 3.35, 4, 0, 0.10, PLINTH)
    # The center vestibule projects in front of the long wall.
    left, right = CROSS_X - 3.25, CROSS_X + 3.25
    elevation(-18, left, -4, -1, [
        (-14.8, -13.1, 1.15, 2.78, 1), (-10.7, -8.4, 0.78, 2.83, 2),
        (-7.75, -5.45, 0.78, 2.83, 2), (-4.5, -2.38, 0.78, 2.83, 2),
    ])
    box(left, right, -4.65, -4, 0, 0.10, PLINTH)
    box(left, left + 0.15, -4.65, -3.79, 0.10, EAVE, PLASTER)
    box(right - 0.15, right, -4.65, -3.79, 0.10, EAVE, PLASTER)
    elevation(left, right, -4.65, -1, [
        (0.38, 1.63, 0.71, 2.72, 2), (1.99, 4.19, 0.10, 2.78, 2),
        (4.61, 5.82, 0.71, 2.72, 2),
    ])
    elevation(right, 18, -4, -1, [(7.75, 10.12, 0.93, 2.83, 2),
                                  (13.7, 16.25, 1.03, 2.78, 2)])
    elevation(-18, -4, 3.35, 1, [(-15.4, -13.3, 1.04, 2.78, 2)])
    elevation(-4, 18, 4, 1, [
        (-0.5, 1.15, 0.20, 2.70, 2), (1.29, 3.50, 0.10, 2.70, 2),
        (3.65, 5.34, 0.20, 2.70, 2), (5.49, 7.19, 0.20, 2.70, 2),
        (8.1, 10.52, 0.90, 2.72, 2), (13.8, 15.7, 1.05, 2.72, 2),
    ])
    box(-4, -3.80, 3.35, 4, 0.10, EAVE, PLASTER)

    # The long ridge intersects the two cross-gable slopes along four valleys.
    verge = 18.48
    cross_ridge = 5.10
    valley = CROSS_HALF * (cross_ridge - RIDGE) / (cross_ridge - 3.20)
    for side, cross_end in ((-1, 4.96), (1, 4.02)):
        eave_y = side * 4.48
        eave_z = EAVE - 0.08
        # Each plane stops at the true valley rather than penetrating the cross roof.
        for direction in (-1, 1):
            outer_x = direction * verge
            valley_eave_x = CROSS_X + direction * CROSS_HALF
            valley_ridge_x = CROSS_X + direction * valley
            roof_panel([(outer_x, eave_y, eave_z), (valley_eave_x, eave_y, eave_z),
                        (valley_ridge_x, 0, RIDGE), (outer_x, 0, RIDGE)], ROOF, 0.12)
            if side == -1:
                roof_panel([(outer_x, eave_y, eave_z - 0.045),
                            (valley_eave_x, eave_y, eave_z - 0.045),
                            (valley_eave_x, eave_y - 0.06, eave_z - 0.045),
                            (outer_x, eave_y - 0.06, eave_z - 0.045)], GUTTER, 0.09)
        cross_edge_y = side * cross_end
        # On the former platform, the main eave continues past the cross-gable face.
        strip_z = eave_z + (RIDGE - eave_z) * max(0, 1 - cross_end / 4.48)
        cross_edge_half = CROSS_HALF * (cross_ridge - strip_z) / (cross_ridge - eave_z)
        if side == 1:
            roof_panel([(CROSS_X - CROSS_HALF, eave_y, eave_z),
                        (CROSS_X + CROSS_HALF, eave_y, eave_z),
                        (CROSS_X + cross_edge_half, cross_edge_y, strip_z),
                        (CROSS_X - cross_edge_half, cross_edge_y, strip_z)], ROOF, 0.12)
        for direction in (-1, 1):
            edge_x = CROSS_X + direction * cross_edge_half
            valley_x = CROSS_X + direction * valley
            slope = [(edge_x, cross_edge_y, strip_z),
                     (CROSS_X, cross_edge_y, cross_ridge), (CROSS_X, 0, cross_ridge),
                     (valley_x, 0, RIDGE)]
            if side == -1:
                slope.append((edge_x, eave_y, eave_z))
            roof_panel(slope, ROOF, 0.13)
            roof_panel([(edge_x, cross_edge_y, strip_z),
                        (CROSS_X, cross_edge_y, cross_ridge),
                        (CROSS_X, cross_edge_y + side * 0.09, cross_ridge),
                        (edge_x, cross_edge_y + side * 0.09, strip_z)], FASCIA, 0.17)
        face_half = CROSS_HALF - 0.37
        wall_y = -4.65 if side == -1 else 4.0
        gable_face([(CROSS_X - face_half, wall_y, EAVE),
                    (CROSS_X + face_half, wall_y, EAVE),
                    (CROSS_X, wall_y, cross_ridge - 0.16)], -side * 0.16, False)

    for side in (-1, 1):
        x = side * 18
        rear = 3.35 if side == -1 else 4.0
        box(min(x, x - side * 0.20), max(x, x - side * 0.20), -4, rear, 0.10, EAVE, PLASTER)
        gable_face([(x, -4, 3.28), (x, rear, 3.28), (x, 0, RIDGE - 0.06)], -side * 0.20, True)
        for slope in (-1, 1):
            roof_panel([(side * verge, 0, RIDGE), (side * verge, slope * 4.48, 3.20),
                        (side * (verge + 0.08), slope * 4.48, 3.20),
                        (side * (verge + 0.08), 0, RIDGE)], FASCIA, 0.18)

    # The brick gable sits over a pronounced lintel, with a vented chimney just left of it.
    box(left - 0.12, right + 0.12, -4.79, -4.64, 2.93, 3.20, PLASTER)
    box(1.9, 4.31, -4.69, -4.65, 3.85, 4.46, (0.29, 0.35, 0.39))
    box(-1.45, -0.60, -1.88, -1.26, 4.25, 5.25, PLASTER)
    box(-1.51, -0.54, -1.94, -1.20, 5.25, 5.38, FASCIA)
    for x in (-1.24, -0.96):
        box(x, x + 0.12, -1.89, -1.88, 5.01, 5.17, GUTTER)
    for x in (left - 0.19, right + 0.18):
        box(x, x + 0.10, -4.18, -4, 0.15, 3.16, GUTTER)

    mesh = bpy.data.meshes.new("station-exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, finishes):
        for index in polygon.loop_indices:
            finish.data[index].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.86
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = finish.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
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

    for x, y, height in ((-12, 0, RIDGE), (12, 0, RIDGE),
                         (CROSS_X, -4.80, 5.10), (-1.02, -1.55, 5.38)):
        check_ray((x, y, 8), (0, 0, -1), 2, height)
    for x, z, y in ((-5, 2.87, -4), (2.85, 2.20, -4.56),
                     (1.76, 2.20, -4.65), (2.85, 3.05, -4.79),
                     (2.85, 4.68, -4.65)):
        check_ray((x, -9, z), (0, 1, 0), 1, y)
    print("Verified two main ridge samples, offset cross gable, chimney, vestibule recess and lintel.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.68, 0.76, 0.88, 1)
    background.inputs["Strength"].default_value = 0.62
    bpy.ops.object.light_add(type="SUN", location=(-6, -9, 13))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.0

    for label, position, target, scale in (
        ("forecourt", (23, -43, 12), (0, 0, 2.5), 40),
        ("entrance", (5.6, -23, 5.0), (3.0, -4.0, 2.8), 12.6),
    ):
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
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
