"""Build the relocated Daewonsa pagoda. Pass --review to verify and render the GLB."""

from math import sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, slab, square, stone

ASSET = "wanju-daewonsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.62
# Elevation at the first corbel, adjacent body width, eave span, top of roof slope.
ROOFS = (
    (1.22, .59, 1.00, 1.45),
    (1.62, .45, .86, 1.81),
    (1.95, .39, .77, 2.11),
    (2.23, .34, .64, 2.39),
    (2.49, .31, .63, 2.585),
)
STEP = .013


def weathered_ring(z, width, wear, phase, lift=0):
    points = []
    for index, (x, y, height) in enumerate(square(z, width, lift=lift)):
        inset = wear * (.5 + .5 * sin(index * 1.91 + phase))
        points.append((x * (1 - inset), y * (1 - inset), height + .16 * inset))
    return points


def build_base(material):
    stone("Broad sloping lower base stone", [
        weathered_ring(0, 1.39, 0, 0),
        weathered_ring(.025, 1.45, .019, 2),
        weathered_ring(.117, 1.45, .024, 2),
        weathered_ring(.205, .93, .016, 2),
        square(.218, .83),
    ], material, .81)
    # Set back the core so the corner posts and infill expose vertical joints.
    slab("Recessed pedestal core", (-.365, .365, -.365, .365), .214, .619, material, .69)
    for x in (-1, 1):
        for y in (-1, 1):
            x0, x1 = sorted((x * .273, x * .401))
            y0, y1 = sorted((y * .273, y * .401))
            slab("Pedestal corner stone", (x0, x1, y0, y1), .212, .62, material, .90)
    for bounds in ((-.268, .268, -.394, -.342), (-.268, .268, .342, .394),
                   (-.394, -.342, -.268, .268), (.342, .394, -.268, .268)):
        slab("Pedestal infill stone", bounds, .213, .62, material, .84)
    stone("Sloping upper cap without a soffit molding", [
        square(.614, .88),
        weathered_ring(.635, 1.11, .021, 1),
        weathered_ring(.699, 1.10, .019, 1),
        weathered_ring(.765, .69, .013, 1),
        square(.775, .62),
    ], material, .96)


def course_width(body, eave, course):
    return body + .04 + (eave - body - .17) * course / 2


def build_tower(material):
    for story, (bottom, top, width) in enumerate(((.775, 1.22, .59), (1.45, 1.62, .45)), 1):
        stone(f"Separate body stone {story}", [
            square(bottom, width - .02), weathered_ring(bottom + .014, width, .017, story),
            weathered_ring(top - .01, width, .015, story), square(top, width - .012),
        ], material)

    for index, (soffit, body, eave, top) in enumerate(ROOFS):
        story = index + 1
        rings = []
        for course in range(3):
            z = soffit + course * STEP
            width = course_width(body, eave, course)
            rings.extend((square(z, width), square(z + STEP, width)))
        lip = soffit + 3 * STEP
        rings.extend((
            weathered_ring(lip + .009, eave - .061, .026, story, .006),
            weathered_ring(lip + .037, eave, .035 if story == 4 else .022, story, .013),
            weathered_ring(lip + .059, eave - .019, .025, story, .011),
        ))
        if story < 5:
            upper_body = ROOFS[index + 1][1]
            rings.append(square(top, upper_body + .019))
            if story >= 2:
                # The upper-storey body rises out of the roof below as one stone.
                next_soffit = ROOFS[index + 1][0]
                rings.extend((weathered_ring(top + .018, upper_body, .018, story),
                              weathered_ring(next_soffit - .01, upper_body, .018, story),
                              square(next_soffit, upper_body - .012)))
        else:
            rings.extend((square(top - .029, .218), square(top - .021, .187),
                          weathered_ring(top, .164, .044, 5), square(HEIGHT, .144)))
        stone(f"Roof stone {story}", rings, material, .99 - .024 * index)


def verify(scene):
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        low, high = min(p[axis] for p in points), max(p[axis] for p in points)
        assert abs(low + high) < .003 and 1.42 < high - low < 1.46
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def face_depth(x, height):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -2, height), (0, 1, 0))
        assert hit
        return -point.y

    for soffit, body, eave, _ in ROOFS:
        for course in range(3):
            z = soffit + (course + .5) * STEP
            assert abs(face_depth(0, z) - course_width(body, eave, course) / 2) < .001
    for side in (-1, 1):
        assert face_depth(side * .271, .4) < .37
        assert face_depth(side * .31, .4) > .398
    print("Reimport verified: centered base, 2.62 m height, five sets of three corbels, and recessed pedestal joints.")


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
    background.inputs["Strength"].default_value = .52
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 430
    light.data.size = 2.7
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 46
    scene.camera = camera
    for label, location, target in (
        ("terrace", (-3.15, -4.25, 2.35), (0, 0, 1.25)),
        ("upper-stones", (1.55, -2.3, 1.19), (0, 0, 1.94)),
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
    build_base(granite)
    build_tower(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Broad sloping lower base stone"]
    bpy.ops.object.join()
    bpy.context.object.name = "Daewonsa five-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
