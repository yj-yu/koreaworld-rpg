"""Build the Naegye-ri pagoda. Use -- --review to check and render the export."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, slab, square, stone

ASSET = "jangseong-naegyeri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.57
BASE = 2.14
FIRST_BODY_BASE = 1.54
JOINT = 1.92
# Estimated body top, body span, eave span, roof top, roof seat span, corbel count.
ROOFS = (
    (2.16, .77, 1.43, 2.56, .59, 3),
    (2.77, .55, 1.15, 3.13, .46, 3),
    (3.30, .44, .94, 3.64, .37, 3),
    (3.79, .35, .77, 4.06, .30, 2),
    (4.18, .28, .60, 4.41, .21, 2),
)
RISE = .035


def body_stone(name, bottom, top, width, relief, material):
    stone(name, [
        square(bottom, width - .020, recess=relief),
        square(bottom + .012, width, recess=relief),
        square(top - .012, width, recess=relief),
        square(top, width - .023, recess=relief),
    ], material, .99)


def corbel_span(width, eave, course, count):
    return width + .046 + course * (eave - width - .18) / (count - 1)


def roof_rim(z, span, lift, story):
    points = []
    for index, (x, y, height) in enumerate(square(z, span, lift=lift)):
        wear = .005 * (1 + sin(index * 1.59 + story * 2.47))
        points.append((x * (1 - wear), y * (1 - wear), height - .45 * wear))
    return points


def build(material):
    for y0, y1 in ((-BASE / 2, -.003), (.003, BASE / 2)):
        for x0, x1 in ((-BASE / 2, -.004), (.004, BASE / 2)):
            slab("Ground pavement block", (x0, x1, y0, y1), 0, .15, material, .90)

    stone("Two shoulders of the pedestal bottom", [
        square(.15, 1.98), square(.20, 1.98), square(.238, 1.87),
        square(.272, 1.87), square(.310, 1.75),
    ], material)
    body_stone("Pedestal with corner pilasters", .310, 1.24, 1.32, .021, material)
    stone("Wide pedestal cap with raised upper profile", [
        square(1.24, 1.66), square(1.258, 1.77), square(1.393, 1.77, lift=.010),
        square(1.408, 1.64), square(1.438, 1.46), square(1.455, 1.37),
    ], material)
    stone("Separate two-step first-body seat", [
        square(1.455, .96), square(1.495, .96), square(1.514, .86),
        square(FIRST_BODY_BASE, .84),
    ], material)
    body_stone("First body lower block", FIRST_BODY_BASE, JOINT, .77, .016, material)
    bottom = JOINT + .004
    for index, (soffit, width, eave, top, seat, count) in enumerate(ROOFS):
        story = index + 1
        body_stone(f"Body stone {story}", bottom, soffit, width,
                   (.016, .011, .007, .004, .002)[index], material)
        rings = []
        for course in range(count):
            z = soffit + RISE * course
            span = corbel_span(width, eave, course, count)
            rings.extend((square(z, span), square(z + RISE, span)))
        lip = soffit + RISE * count
        rings.extend((
            roof_rim(lip + .018, eave - .022, .027, story),
            roof_rim(lip + .079, eave, .055, story),
            roof_rim(lip + .093, eave - .040, .050, story),
            square(top - .022, seat + .039, lift=.007),
            square(top, seat),
        ))
        stone(f"Roof stone {story}", rings, material, .98)
        bottom = top

    stone("Square crown seat", [square(4.41, .204), square(4.445, .193)], material)
    stone("Short rounded crown", [
        [(r * cos(i * pi / 12), r * sin(i * pi / 12), z) for i in range(24)]
        for z, r in ((4.445, .067), (4.475, .067), (4.518, .040),
                     (4.542, .047), (4.563, .031), (HEIGHT, .013))
    ], material, 1.06)


def verify(scene):
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + BASE / 2) < .001
        assert abs(max(p[axis] for p in points) - BASE / 2) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def depth(z):
        hit, point, *_ = scene.ray_cast(depsgraph, (.06, -2, z), (0, 1, 0))
        return -point.y if hit else None

    measured_eaves = []
    for soffit, width, eave, _, _, count in ROOFS:
        for course in range(count):
            expected = corbel_span(width, eave, course, count) / 2
            assert abs(depth(soffit + (course + .5) * RISE) - expected) < .001
        rim = depth(soffit + count * RISE + .074)
        assert abs(2 * rim - eave) < .024
        measured_eaves.append(rim)
    assert all(lower > upper for lower, upper in zip(measured_eaves, measured_eaves[1:]))
    assert depth(JOINT + .002) is None
    assert depth(JOINT - .025) > .35 and depth(JOINT + .025) > .35
    print("Reimport verified bounds, five tapering eaves, 13 corbel widths and the first-body joint.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Open sky")
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.56, .65, .75, 1)
    sky.inputs["Strength"].default_value = .65

    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    aim(light, (0, 0, 2))
    light.data.energy = 540
    light.data.size = 3

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("approach", (.95, -7.5, 1.68), (0, 0, 2.19)),
        ("joint-and-soffits", (2.5, -3.8, 1.56), (0, 0, 3.04)),
    ):
        camera.location = location
        aim(camera, target)
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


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
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground pavement block"]
    bpy.ops.object.join()
    bpy.context.object.name = "Naegye-ri five-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
