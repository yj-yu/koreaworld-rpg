"""Build the Naesosa pagoda. Pass --review to verify and render the exported GLB."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, square, stone

ASSET = "buan-naesosa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.46
LOWER_CAP = 1.43
STEP = .027
RIM_CENTER_LOSS = (.012, .018, .028)
# Soffit elevation, body width, eave width, roof top, seat width.
ROOFS = (
    (1.93, .63, 1.03, 2.28, .51),
    (2.51, .47, .87, 2.76, .40),
    (2.97, .39, .70, 3.15, .28),
)


def molding(name, profile, material, shade=1):
    stone(name, [square(z, width) for z, width in profile], material, shade)


def lower_cap(material):
    # The two cap stones meet across the base. Site alignment is local only.
    profile = ((.18, 1.38), (.205, LOWER_CAP), (.27, LOWER_CAP),
               (.32, 1.31), (.385, 1.08), (.40, 1.00), (.42, .98))
    for side in (-1, 1):
        rings = []
        for z, span in profile:
            half = span / 2
            x0, x1 = (-half, -.002) if side < 0 else (.002, half)
            rings.append([(x0, -half, z), (x1, -half, z),
                          (x1, half, z), (x0, half, z)])
        stone("Split lower cap stone", rings, material, .91 + .035 * side)


def course_width(body, eave, course):
    return body + .035 + (eave - body - .17) * course / 2


def roof_edge(height, span, story, wear, midface_loss=0):
    # Worn fascias retain more stone near the corners.
    points = []
    for i, (x, y, z) in enumerate(square(height, span)):
        inset = wear * (.3 + .7 * sin(1.77 * i + story)**8)
        along_face = min(abs(x), abs(y)) / (span / 2)
        loss = midface_loss * (1 - along_face**2)**2
        points.append((x * (1 - inset), y * (1 - inset), z + .31 * inset - loss))
    return points


def build(material):
    molding("Thin ground slab", ((0, 1.40), (.025, 1.42), (.052, 1.41)), material, .82)
    stone("Low pedestal with central and corner pilasters", [
        square(.052, 1.35, recess=.016, middle=True),
        square(.18, 1.35, recess=.016, middle=True),
    ], material, .84)
    lower_cap(material)
    stone("Tall upper pedestal", [
        square(.42, .95, recess=.019), square(1.095, .95, recess=.019),
    ], material)
    molding("Single upper cap with soffit and double molding", (
        (1.095, 1.02), (1.13, 1.02), (1.13, 1.17), (1.15, 1.21),
        (1.22, 1.21), (1.275, 1.05), (1.30, .77), (1.33, .71), (1.355, .68),
    ), material, .95)

    bottom = 1.355
    for story, (soffit, body, eave, top, seat) in enumerate(ROOFS, 1):
        stone(f"Plain body stone {story} with corner pilasters", [
            square(bottom, body, recess=.016), square(soffit, body, recess=.016),
        ], material, 1 - .035 * (story - 1))
        rings = []
        for course in range(3):
            height = soffit + course * STEP
            width = course_width(body, eave, course)
            rings.extend((square(height, width), square(height + STEP, width)))
        # Recess into the underside forms an annular drip channel before the fascia.
        lip = soffit + 3 * STEP
        midface_loss = RIM_CENTER_LOSS[story - 1]
        rings.extend((square(lip, eave - .080), square(lip + .012, eave - .077),
                      square(lip + .012, eave - .045), square(lip, eave - .041),
                      roof_edge(lip, eave - .016, story, .019),
                      roof_edge(lip + .052, eave, story, .033, midface_loss),
                      roof_edge(lip + .069, eave - .014, story, .022, midface_loss)))
        rings.extend(square(z, span) for z, span in (
            (top - .044, seat + .065), (top - .019, seat + .012), (top, seat),
        ))
        stone(f"Roof {story} with three corbel courses and a drip groove", rings, material, .93)
        bottom = top

    molding("Square finial seat", ((3.15, .24), (3.22, .24), (3.24, .25)), material)
    for name, profile in (
        ("Lower rounded crown stone", ((3.24, .118), (3.265, .144),
                                      (3.305, .142), (3.349, .103))),
        ("Upper rounded crown stone", ((3.349, .097), (3.371, .119),
                                      (3.406, .116), (3.442, .087), (HEIGHT, .036))),
    ):
        stone(name, [[(r * cos(i * tau / 20), r * sin(i * tau / 20), z)
                      for i in range(20)] for z, r in profile], material, .84)


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, (low, high) in enumerate((
        (-LOWER_CAP / 2, LOWER_CAP / 2),
        (-LOWER_CAP / 2, LOWER_CAP / 2),
        (0, HEIGHT),
    )):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert hit
        return point

    for soffit, body, eave, _, _ in ROOFS:
        for course in range(3):
            z = soffit + (course + .5) * STEP
            depth = -cast((0, -2, z), (0, 1, 0)).y
            assert abs(depth - course_width(body, eave, course) / 2) < .001
        # Start below each lip but above the roof below it.
        elevations = [cast((0, -(eave - offset) / 2, soffit - .055), (0, 0, 1)).z
                      for offset in (.086, .061, .037)]
        assert elevations[1] > max(elevations[0], elevations[2]) + .009

    # Check the widest fascia ring at every face center and corner on all three roofs.
    for story in range(1, len(ROOFS) + 1):
        soffit, _, eave, _, _ = ROOFS[story - 1]
        rim = roof_edge(soffit + 3 * STEP + .052, eave, story, .033,
                        RIM_CENTER_LOSS[story - 1])
        for index, (x, y, z) in enumerate(rim):
            if abs(x) == abs(y) or x == 0 or y == 0:
                target = Vector((x, y, z))
                assert min((point - target).length_squared for point in points) < .001**2, (story, index)
    print("GLB reimport passed: centered bounds, corbel courses, drip profiles and fascia wear.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Courtyard sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.53, .58, .65, 1)
    background.inputs["Strength"].default_value = .53
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.6)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 460
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("courtyard", (-.65, -6.1, 1.64), (0, 0, 1.70)),
        ("soffits", (1.24, -3.05, 1.23), (0, 0, 2.48)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-lower-rim-{label}.jpg")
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
    bpy.context.view_layer.objects.active = bpy.data.objects["Thin ground slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Naesosa three-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
