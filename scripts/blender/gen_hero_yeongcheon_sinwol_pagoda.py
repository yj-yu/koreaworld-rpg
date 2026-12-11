"""Build the Sinwol-ri pagoda in meters. Pass --review to inspect the exported GLB."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, slab, stone

ASSET = "yeongcheon-sinwol-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.75
BASE = 3.05
STEP = .045
# Soffit start, body width, full eave width, roof top, and seat widths.
ROOFS = (
    (2.81, 1.18, 1.88, 3.32, (1.04, .93)),
    (3.64, .94, 1.61, 4.10, (.83,)),
    (4.39, .78, 1.40, HEIGHT, (.48,)),
)


def square(z, span, lift=0, recess=0, pilaster=False):
    half = span / 2
    stops = (-1, -.83, -.79, -.55, -.18, -.13, 0, .13, .18, .55, .79, .83)
    points = []
    for side in range(4):
        for u in stops:
            raised = abs(u) >= .83 or (pilaster and abs(u) <= .13)
            t = u * half
            n = half - (0 if raised else recess)
            x, y = ((t, -n), (n, t), (-t, n), (-n, -t))[side]
            points.append((x, y, z + lift * u**6))
    return points


def course_width(body, eave, course):
    return body + .04 + (eave - body - .18) * course / 3


def rotated_box(name, x0, x1, y0, y1, z0, z1, side, material, shade):
    # Square faces repeat the same masonry motif around the body.
    for _ in range(side):
        x0, x1, y0, y1 = -y1, -y0, x0, x1
    slab(name, (x0, x1, y0, y1), z0, z1, material, shade)


def relief(name, x, z, depth, width, height, side, material, tilt=0):
    def ring(scale, offset):
        points = []
        for i in range(10):
            angle = i * tau / 10
            u = width * scale * cos(angle)
            v = height * scale * sin(angle)
            tx, tz = x + u + tilt * v, z + v
            ty = -.982 - offset
            for _ in range(side):
                tx, ty = -ty, tx
            points.append((tx, ty, tz))
        return points
    stone(name, [ring(1, 0), ring(.83, depth * .68), ring(.49, depth)], material, .95)


def build(material):
    stone("Lower pedestal", [
        square(0, BASE - .08), square(.036, BASE), square(.19, BASE - .04),
        square(.22, 2.88), square(.23, 2.83, recess=.026, pilaster=True),
        square(.44, 2.83, recess=.026, pilaster=True),
    ], material, .88)
    # Cap slabs meet on the centerline, with a narrow visible joint.
    for lo, hi in ((-1.44, -.003), (.003, 1.44)):
        slab("Lower cap slab", (lo, hi, -1.44, 1.44), .44, .58, material, .92)
    stone("Sloped seat", [square(.58, 2.78), square(.70, 2.07),
                         square(.75, 2.04)], material)
    stone("Upper pedestal with middle and corner pilasters", [
        square(.75, 2.02, recess=.026, pilaster=True),
        square(1.62, 2.02, recess=.026, pilaster=True),
    ], material)
    for lo, hi in ((-1.16, -.003), (.003, 1.16)):
        slab("Upper cap slab", (lo, hi, -1.16, 1.16), 1.67, 1.82, material, .93)
    stone("Upper cap soffit", [square(1.62, 2.13), square(1.67, 2.21)], material, .89)
    stone("Body seat", [square(1.82, 2.24), square(1.89, 1.34),
                       square(1.925, 1.26)], material)

    for side in range(4):
        # Worn high-level relief masses suggest the pair of guardians per face.
        for x, lean in ((-.43, -.25), (.43, .25)):
            relief("Guardian seated base", x, .89, .031, .18, .079, side, material, lean)
            relief("Guardian folded legs", x, .98, .049, .178, .094, side, material, -lean)
            relief("Guardian torso", x, 1.16, .053, .104, .19, side, material, lean)
            relief("Guardian forearm", x, 1.16, .065, .144, .049, side, material, lean * 3)
            relief("Guardian head", x + .04 * lean, 1.40, .05, .075, .079, side, material)

        # Shallow stone carving on the first body, with a hasp above paired ring bosses.
        for left, right, bottom, top in (
            (-.275, -.243, 2.046, 2.64), (.243, .275, 2.046, 2.64),
            (-.253, .253, 2.61, 2.644), (-.253, .253, 2.046, 2.079),
            (-.127, .127, 2.407, 2.457),
            (-.113, -.065, 2.255, 2.311), (.065, .113, 2.255, 2.311),
        ):
            rotated_box("Carved door frame and fittings", left, right, -.578, -.548,
                        bottom, top, side, material, .94)

    bottom = 1.925
    for index, (soffit, body, eave, top, seats) in enumerate(ROOFS, 1):
        stone(f"Body stone {index}", [
            square(bottom, body, recess=.039), square(soffit, body, recess=.039),
        ], material)
        profile = []
        for course in range(4):
            z = soffit + course * STEP
            span = course_width(body, eave, course)
            profile.extend((square(z, span), square(z + STEP, span)))
        lip = soffit + 4 * STEP
        profile.extend((
            square(lip, eave - .05, .032),
            square(lip + .052, eave, .055),
            square(lip + .113, eave - .022, .053),
            square(lip + .13, eave * .85, .023),
        ))
        for number, width in enumerate(seats):
            z = top - .025 * (len(seats) - number)
            profile.extend((square(z, width), square(z + .025, width)))
        stone(f"Roof stone {index}", profile, material, .91)
        bottom = top


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, (low, high) in enumerate(((-BASE / 2, BASE / 2), (-BASE / 2, BASE / 2), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def face_depth(direction, height, offset=0):
        tangent = Vector((-direction.y, direction.x, 0))
        origin = 2 * direction + tangent * offset + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(depsgraph, origin, -direction)
        assert hit
        return point.dot(direction)

    for direction in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        for z, body, eave, *_ in ROOFS:
            for course in range(4):
                measured = face_depth(direction, z + (course + .5) * STEP)
                assert abs(measured - course_width(body, eave, course) / 2) < .001
        assert face_depth(direction, 2.43) > face_depth(direction, 2.50) + .022
        assert face_depth(direction, 2.28, .09) > face_depth(direction, 2.28, .17) + .022
        for offset in (-.43, .43):
            assert face_depth(direction, 1.16, offset) > face_depth(direction, 1.16, .69) + .02
    print("GLB reimport passed: bounds, 48 soffit samples, and door and relief details on four faces.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.54, .59, .65, 1)
    background.inputs["Strength"].default_value = .5
    bpy.ops.object.light_add(type="AREA", location=(-4, -3, 5.5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 610
    light.data.size = 2.1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 43
    scene.camera = camera
    for label, location, target in (
        ("approach", (-1.25, -8.1, 1.6), (0, 0, 2.42)),
        ("carving", (1.15, -4.1, 1.48), (0, 0, 1.85)),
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
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal"]
    bpy.ops.object.join()
    bpy.context.object.name = "Sinwol-ri pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
