"""Build the Cheonheungsa pagoda, with optional checks and renders of the exported GLB."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, square, stone

ASSET = "cheonan-cheonheungsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 5.50  # 2017 survey A-101, crest above the depicted ground datum.
FOOT = 3.37  # Rounded square envelope from survey A-100.
LOWER_FACE = 2.42
MOTIF_PITCH = .32
MOTIF_DEPTH = .012
STEP = .021
# Roof tops follow survey A-101, rounded to centimeters. Soffit bases and
# horizontal spans are approximated from the elevation and A-100 plan.
ROOFS = (
    (2.67, 1.11, 1.75, 2.99, 1.03),
    (3.36, .92, 1.46, 3.66, .88),
    (3.99, .79, 1.33, 4.26, .74),
    (4.54, .71, 1.15, 4.78, .63),
    (4.99, .56, 1.04, 5.22, .47),
)


def molding(name, profile, material, shade=1):
    stone(name, [square(z, span) for z, span in profile], material, shade)


def ansang_pedestal(material):
    # Each face has seven shallow foliate recesses with a pair of shoulders and
    # a raised center cusp. The depth and profile approximate the worn carving.
    half = LOWER_FACE / 2
    samples = [(-half, 0, 0)]
    for motif in range(-3, 4):
        for u, arch, depth in (
            (-.45, 0, 0), (-.38, .14, 0), (-.33, .27, 1), (-.24, .69, 1),
            (-.13, .57, 1), (0, 1, 1), (.13, .57, 1), (.24, .69, 1),
            (.33, .27, 1), (.38, .14, 0), (.45, 0, 0),
        ):
            samples.append(((motif + u) * MOTIF_PITCH, arch, depth))
    rings = []
    for z, rise, inset in (
        (.10, 0, 0), (.142, 0, 0), (.157, 0, 1),
        (.182, .095, 1), (.199, .095, 0), (.328, 0, 0),
    ):
        ring = []
        for side in range(4):
            for x, arch, depth in samples:
                n = half - inset * depth * MOTIF_DEPTH
                px, py = ((x, -n), (n, x), (-x, n), (-n, -x))[side]
                ring.append((px, py, z + rise * arch))
        rings.append(ring)
    stone("Lower pedestal with seven ansang per face", rings, material, .86)


def corbel_span(body, eave, course):
    return body + .026 + (eave - body - .14) * course / 2


def build(material):
    molding("Broad foundation slab", ((0, FOOT - .06), (.032, FOOT),
                                     (.042, FOOT), (.075, 2.73), (.10, 2.57)), material, .79)
    ansang_pedestal(material)
    molding("Lower cap with two seat moldings", (
        (.328, 2.47), (.393, 2.47), (.415, 2.40),
        (.429, 1.85), (.44, 1.76),
    ), material, .93)
    stone("Tall upper pedestal with corner pilasters", [
        square(.44, 1.70, recess=.032), square(1.49, 1.70, recess=.032),
    ], material)
    molding("Upper cap with bevel and two seat moldings", (
        (1.49, 1.74), (1.54, 1.78), (1.568, 1.99), (1.60, 2.01),
        (1.705, 2.01), (1.747, 1.94), (1.77, 1.30), (1.798, 1.19), (1.817, 1.15),
    ), material, .93)

    base = 1.817
    for story, (soffit, body, eave, top, seat) in enumerate(ROOFS, 1):
        stone(f"Body stone {story} with corner pilasters", [
            square(base, body, recess=.017), square(soffit, body, recess=.017),
        ], material, 1 - .028 * (story - 1))
        rings = []
        for course in range(3):
            z = soffit + course * STEP
            span = corbel_span(body, eave, course)
            rings.extend((square(z, span), square(z + STEP, span)))
        lip = soffit + 3 * STEP
        lift = .065 - story * .005
        rings.extend((
            square(lip, eave - .045, lift=lift * .80),
            square(lip + .052, eave, lift=lift),
            square(lip + .074, eave - .028, lift=lift * .92),
            square(top - .036, seat + .11, lift=lift * .24),
            square(top, seat),
        ))
        stone(f"Roof stone {story} with three shallow corbels", rings, material, .87)
        base = top

    rings = []
    for z, rx, ry, offset in ((5.22, .207, .171, 0), (5.275, .27, .183, -.016),
                             (5.346, .18, .129, -.067), (5.443, .109, .087, -.132),
                             (HEIGHT, .054, .046, -.150)):
        ring = []
        for index in range(12):
            angle = index * tau / 12
            variation = 1 + .15 * sin(5 * angle + z)
            tilt = .54 * (1 + cos(angle)) * (HEIGHT - z) * (z - ROOFS[-1][3])
            ring.append((offset + rx * cos(angle) * variation,
                         ry * sin(angle) * variation, z - tilt))
        rings.append(ring)
    stone("Irregular loose crown stone", rings, material, .82)


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    for axis, (low, high) in enumerate((
        (-FOOT / 2, FOOT / 2), (-FOOT / 2, FOOT / 2), (0, HEIGHT),
    )):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert hit, origin
        return point

    for soffit, body, eave, _, _ in ROOFS:
        for course in range(3):
            z = soffit + (course + .5) * STEP
            depth = -cast((0, -2, z), (0, 1, 0)).y
            assert abs(depth - corbel_span(body, eave, course) / 2) < .001
        # Sample a vertical section just inside the fascia at midspan and near a corner.
        y = -(eave - .047) / 2
        middle = cast((0, y, soffit - .035), (0, 0, 1)).z
        corner = cast((-y, y, soffit - .035), (0, 0, 1)).z
        assert corner > middle + .025

    for side in range(4):
        for motif in range(-3, 4):
            for offset, inset in ((0, MOTIF_DEPTH), (.5, 0)):
                x = (motif + offset) * MOTIF_PITCH
                origins = ((x, -2, .179), (2, x, .179), (-x, 2, .179), (-2, -x, .179))
                directions = ((0, 1, 0), (-1, 0, 0), (0, -1, 0), (1, 0, 0))
                point = cast(origins[side], directions[side])
                normal = abs(point[1 - side % 2])
                assert abs(normal - (LOWER_FACE / 2 - inset)) < .001
    print("GLB reimport passed: centered bounds, five stepped roofs with lifted tips, and seven recesses per face.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 760
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.51, .56, .64, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .48

    bpy.ops.object.light_add(type="AREA", location=(-3.5, -4, 4.3))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, .6)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 570
    light.data.size = 2.7
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (4, -10, 3.40), (0, 0, 2.75), 6.35),
        ("ansang", (2.85, -7, .95), (0, -.95, .73), 4.25),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Broad foundation slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Five-story stone pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
