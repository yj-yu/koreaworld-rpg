"""Build the Gangjeong-ri pagoda. Pass --review to check and render the GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, square, stone

ASSET = "jinan-gangjeongri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.77
BASE_SPAN = 1.57
FIRST_BODY_BASE = .876
STEP = .022
# Corbel bottom, body span, eave span, roof seat elevation. All estimated.
ROOFS = (
    (1.506, .70, 1.23, 1.79),
    (1.970, .65, 1.13, 2.24),
    (2.420, .60, 1.06, 2.69),
    (2.870, .55, .99, 3.12),
    (3.290, .50, .92, 3.55),
)


def course_span(body, eave, course):
    return body + .025 + (eave - body - .15) * course / 3


def eave_ring(z, span, lift, story):
    points = []
    for index, (x, y, height) in enumerate(square(z, span, lift=lift)):
        wear = .008 * (1 + sin(index * 1.7 + story * 2.3))
        points.append((x * (1 - wear), y * (1 - wear), height - wear * .3))
    return points


def build(material):
    stone("Ground slab", [square(0, BASE_SPAN), square(.07, BASE_SPAN),
                         square(.18, 1.16)], material, .85)
    stone("Single pedestal with shallow corner pilasters", [
        square(.18, 1.14, recess=.024), square(.715, 1.14, recess=.024),
    ], material, .90)
    stone("Sloping pedestal cap", [square(.715, 1.36), square(.742, 1.43),
                                  square(.821, 1.42), square(.862, .78),
                                  square(.876, .73)], material)

    bottom = FIRST_BODY_BASE
    for index, (soffit, body, eave, top) in enumerate(ROOFS):
        story = index + 1
        relief = .012 if story == 1 else 0
        stone(f"Body stone {story}", [
            square(bottom, body - .012, recess=relief),
            square(bottom + .012, body, recess=relief),
            square(soffit - .010, body, recess=relief),
            square(soffit, body - .010, recess=relief),
        ], material, .96)
        rings = []
        for course in range(4):
            z = soffit + STEP * course
            span = course_span(body, eave, course)
            rings.extend((square(z, span), square(z + STEP, span)))
        lip = soffit + STEP * 4
        seat = ROOFS[story][1] + .045 if story < 5 else .30
        rings.extend((
            eave_ring(lip + .014, eave - .055, .021, story),
            eave_ring(lip + .040, eave, .045, story),
            eave_ring(lip + .082, eave - .014, .038, story),
            square(top - .036, seat + .105, lift=.004),
            square(top, seat),
        ))
        stone(f"Roof stone {story}", rings, material, 1 - .018 * index)
        bottom = top

    stone("Square finial support and projecting band", [
        square(3.55, .29), square(3.58, .31), square(3.627, .31),
        square(3.638, .33), square(3.667, .33), square(3.674, .28),
    ], material)
    # The rounded stone has a low, flattened profile above the square support.
    stone("Flattened crown stone", [
        [(r * cos(i * pi / 16), r * sin(i * pi / 16), z) for i in range(32)]
        for z, r in ((3.674, .101), (3.693, .136), (3.723, .137),
                     (3.754, .099), (HEIGHT, .047))
    ], material, .90)


def verify(scene):
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + BASE_SPAN / 2) < .001
        assert abs(max(p[axis] for p in points) - BASE_SPAN / 2) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def depth(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -2, z), (0, 1, 0))
        assert hit
        return -point.y

    for soffit, body, eave, _ in ROOFS:
        for course in range(4):
            assert abs(depth(0, soffit + (course + .5) * STEP)
                       - course_span(body, eave, course) / 2) < .001
    for z, x, relief in ((.45, .54, .024), (1.10, .33, .012)):
        assert abs(depth(x, z) - depth(0, z) - relief) < .001
    print("Reimport verified 3.77 m height, centered base, 20 corbel widths and both pilaster reliefs.")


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
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.54, .60, .68, 1)
    background.inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.7)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 480
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("courtyard", (3.7, -5.1, 2.0), (0, 0, 1.84)),
        ("roof-supports", (-1.6, -2.7, 1.25), (0, 0, 2.60)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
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
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Gangjeong-ri five-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
