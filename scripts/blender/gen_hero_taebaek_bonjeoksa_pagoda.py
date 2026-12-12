"""Build the restored Bonjeoksa pagoda. Pass --review to check the GLB."""
from math import atan2, hypot, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, square, stone

ASSET = "taebaek-bonjeoksa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.97  # KHS reconstruction estimate through the third roof stone.
BASE = 1.86
STEP = .023
LOWER_RELIEF = .015  # Visual estimate from the installed lower pedestal.
# Visual estimates from the installed roof close-up.
SOCKET_RADIUS = .055
SOCKET_DEPTH = .075
# Body base, soffit base, body span, eave span, roof top, roof seat.
STORIES = (
    (1.22, 1.87, .68, .96, 2.20, .53),
    (2.20, 2.34, .44, .88, 2.66, .41),
    (2.66, 2.76, .38, .65, HEIGHT, .48),
)


def block(name, profile, material, shade, recess=0, middle=False):
    stone(name, [square(z, size, recess=recess, middle=middle)
                 for z, size in profile], material, shade)


def split_course(name, profile, material, tones):
    for side, shade in zip((-1, 1), tones):
        rings = []
        for z, size in profile:
            half = size / 2
            x0, x1 = (-half, -.002) if side < 0 else (.002, half)
            rings.append([(x0, -half, z), (x1, -half, z),
                          (x1, half, z), (x0, half, z)])
        stone(name, rings, material, shade)


def lower_pedestal(material):
    # The foreground joint divides the center pilaster. Keep the old/new
    # stone tones and run the carved corner bands around their returns.
    rings = []
    for z, width, depth in ((0, 1.79, .004), (.025, 1.81, LOWER_RELIEF),
                            (.18, 1.80, LOWER_RELIEF)):
        half = width / 2
        panel = half - depth
        outline = [
            (.002, -half), (.09, -half), (.09, -panel),
            (.70, -panel), (.70, -half), (half, -half),
            (half, -.70), (panel, -.70), (panel, -.09),
            (half, -.09), (half, .09), (panel, .09),
            (panel, .70), (half, .70), (half, half),
            (.70, half), (.70, panel), (.09, panel), (.09, half),
            (.002, half),
        ]
        rings.append([(x, y, z) for x, y in outline])
    stone("Lower pedestal pale stone", rings, material, .79)
    stone("Lower pedestal dark stone",
          [[(-x, y, z) for x, y, z in reversed(ring)] for ring in rings],
          material, 1.12)


def corbel_span(body, eave, index):
    return body + .024 + (eave - body - .09) * index / 3


def build(material):
    lower_pedestal(material)
    split_course("Jointed lower pedestal cap",
                 ((.18, BASE), (.24, BASE), (.31, 1.72), (.39, 1.19)),
                 material, (.83, 1.35))
    block("Upper pedestal with corner and central pilasters",
          ((.39, 1.06), (1.075, 1.06)), material, 1.03, .024, True)
    split_course("Narrow upper cap", ((1.075, 1.10), (1.102, 1.14),
                 (1.102, 1.20), (1.114, 1.22),
                 (1.16, 1.22), (1.19, 1.13), (1.19, .83),
                 (1.205, .83), (1.205, .75), (1.22, .75)),
                 material, (1.05, .94))

    for index, (bottom, soffit, body, eave, top, seat) in enumerate(STORIES):
        body_rings = [square(z, body, recess=.016) for z in (bottom, soffit)]
        if index == 2:
            # Straight panel interiors can share fewer vertices. Keep the
            # pilaster edges and the face midpoint.
            body_rings = [[point for i, point in enumerate(ring)
                           if i % 14 not in (5, 6, 8, 9)] for ring in body_rings]
        stone(f"Body stone {index + 1}", body_rings, material, (1.07, .88, 1.30)[index])
        rings = []
        for course in range(4):
            z = soffit + course * STEP
            span = corbel_span(body, eave, course)
            rings.extend((square(z, span), square(z + STEP, span)))
        rim = soffit + 4 * STEP
        lift = (.033, .064, .027)[index]
        rings.extend((
            square(rim + .013, eave - .028, lift),
            square(rim + .045, eave, lift),
            square(rim + .067, eave - .018, lift),
            square(top - .048, seat + .09, lift * .18),
            square(top - .027, seat + .046),
            square(top - .027, seat + .024),
            square(top - .013, seat + .024),
            square(top - .013, seat),
            square(top, seat),
        ))
        if index != 1:
            # Localized irregularities are estimates from the rounded old eaves.
            for ring_index in range(8, 11):
                rings[ring_index] = [
                    (x * (1 - .006 * ((i * 7 + index) % 5) / 4),
                     y * (1 - .006 * ((i * 7 + index) % 5) / 4),
                     z + .006 * ((i * 11 + index) % 7 - 3) / 3)
                    for i, (x, y, z) in enumerate(rings[ring_index])
                ]
        if index == 1:
            # The replacement roof has no procedural chips. Keep its
            # shoulder, corner and midspan samples for the curved eave.
            rings = [[point for i, point in enumerate(ring)
                      if i % 14 not in (6, 8)] for ring in rings]
        if index == 2:
            # Thin the perimeter sampling to pay for the socket without raising
            # the asset budget. Retain the corners, shoulders and face centers.
            rings = [[point for i, point in enumerate(ring)
                      if i % 14 not in (5, 6, 8, 9)] for ring in rings]
            mouth = []
            floor = []
            for x, y, z in rings[-1]:
                radius = SOCKET_RADIUS * (1 + .08 * sin(3 * atan2(y, x)))
                scale = radius / hypot(x, y)
                mouth.append((x * scale, y * scale, z))
                floor.append((x * scale * .87, y * scale * .87, z - SOCKET_DEPTH))
            rings.extend((mouth, floor))
        stone(f"Roof stone {index + 1}", rings, material, (.87, 1.40, .43)[index])


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, (low, high) in enumerate(((-BASE / 2, BASE / 2),
                                       (-BASE / 2, BASE / 2), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def front(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -3, z), (0, 1, 0))
        assert hit, (x, z)
        return -point.y

    for _, soffit, body, eave, _, _ in STORIES:
        for course in range(4):
            z = soffit + (course + .5) * STEP
            assert abs(front(0, z) - corbel_span(body, eave, course) / 2) < .001
    assert abs(front(0, .74) - front(.23, .74) - .024) < .001
    for dx, dy in ((0, 1), (-1, 0), (0, -1), (1, 0)):
        for x, depth in ((-.82, 0), (-.45, LOWER_RELIEF), (-.05, 0),
                         (.05, 0), (.45, LOWER_RELIEF), (.82, 0)):
            # Offset along the face tangent, then cast in along its normal.
            ox, oy = x * dy - 3 * dx, -x * dx - 3 * dy
            hit, point, *_ = scene.ray_cast(depsgraph, (ox, oy, .10), (dx, dy, 0))
            assert hit and abs(-(point.x * dx + point.y * dy) - (.9026 - depth)) < .001
    for offset in ((0, 0), (.02, 0), (-.02, 0), (0, .02), (0, -.02)):
        hit, point, *_ = scene.ray_cast(depsgraph, (*offset, 4), (0, 0, -1))
        assert hit and abs(point.z - (HEIGHT - SOCKET_DEPTH)) < .001
    for offset in ((.09, 0), (-.09, 0), (0, .09), (0, -.09)):
        hit, point, *_ = scene.ray_cast(depsgraph, (*offset, 4), (0, 0, -1))
        assert hit and abs(point.z - HEIGHT) < .001
    for direction in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)):
        hit, point, *_ = scene.ray_cast(
            depsgraph, (0, 0, HEIGHT - SOCKET_DEPTH / 2), direction)
        assert hit and .045 < hypot(point.x, point.y) < .060
    for dx, dy in ((0, 1), (-1, 0), (0, -1), (1, 0)):
        for z, half_span in ((1.09, .5611), (1.105, .6025), (1.14, .61)):
            hit, point, *_ = scene.ray_cast(
                depsgraph, (.24 * dy - 3 * dx, -.24 * dx - 3 * dy, z),
                (dx, dy, 0))
            assert hit and abs(-(point.x * dx + point.y * dy) - half_span) < .001
    print("GLB reimport passed: 12 upper cap ledge probes.")
    print("GLB reimport passed: bounds, 12 corbel steps, 24 lower pedestal probes, "
          "upper pedestal relief and recessed socket.")

    scene.view_settings.view_transform = "AgX"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast park sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.55, .60, .67, 1)
    background.inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 530
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("upper-cap-approach", (-.38, -5.7, 1.54), (0, 0, 1.47)),
        ("upper-cap-detail", (1.35, -2.95, 1.23), (0, 0, 1.08)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal dark stone"]
    bpy.ops.object.join()
    bpy.context.object.name = "Restored Bonjeoksa three-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
