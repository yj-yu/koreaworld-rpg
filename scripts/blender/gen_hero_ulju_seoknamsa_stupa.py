"""Generate the Seoknamsa stupa. Pass --review to check and render the exported GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, stone

ASSET = "ulju-seoknamsa-stupa"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.53
EAVE_RADIUS = .73
DOOR_SURROUND_DEPTH = .36
SIDES = 8


def face_point(side, tangent, depth, height):
    angle = side * pi / 4
    return (tangent * cos(angle) + depth * sin(angle),
            tangent * sin(angle) - depth * cos(angle), height)


def ring(height, radius):
    return [face_point(side, -radius * sin(pi / 8), radius * cos(pi / 8), height)
            for side in range(SIDES)]


def octagon(name, profile, material, shade=1):
    stone(name, [ring(z, r) for z, r in profile], material, shade)


def relief(side, name, tangent, height, width, length, depth, projection, material):
    """Low, beveled relief on a facet or on the underside of the roof."""
    rings = []
    bevel = min(width / 4, .009)
    for z, inset, reach in (
        (height, bevel, projection - bevel),
        (height + bevel, 0, projection),
        (height + length - bevel, 0, projection),
        (height + length, bevel, projection - bevel),
    ):
        left, right = tangent - width / 2 + inset, tangent + width / 2 - inset
        rings.append([face_point(side, u, d, z) for u, d in (
            (left, depth), (right, depth), (right, depth + reach), (left, depth + reach),
        )])
    stone(name, rings, material)


def lotus(name, profile, material):
    rings = []
    for z, radius, relief_depth in profile:
        points = []
        for i in range(64):
            angle = i * pi / 32
            r = radius + relief_depth * (.5 + .5 * cos(16 * angle))**2
            points.append((r * sin(angle), -r * cos(angle), z))
        rings.append(points)
    stone(name, rings, material, .97)


def roof(material):
    octagon("Two square roof support steps", (
        (2.02, .40), (2.07, .40), (2.07, .47), (2.12, .47), (2.129, .52),
    ), material, .90)
    rings = []
    for z, radius, hip, fluting in (
        (2.12, EAVE_RADIUS, 0, 0), (2.17, EAVE_RADIUS, .033, .007),
        (2.225, .67, .023, .011), (2.28, .53, .019, .010),
        (2.345, .36, .015, .007), (2.41, .205, .011, .003),
        (2.445, .159, 0, 0),
    ):
        points = []
        for side in range(SIDES):
            half = radius * sin(pi / 8)
            depth = radius * cos(pi / 8)
            for i in range(16):
                u = i / 8 - 1
                lift = hip * abs(u)**10 + fluting * (i % 2)
                points.append(face_point(side, u * half, depth, z + lift))
        rings.append(points)
    stone("Hipped roof with raised hips and tile channels", rings, material)
    for side in range(SIDES):
        for i in range(-3, 4):
            relief(side, "Carved square rafter end", i * .058, 2.101, .027, .038,
                   .42, .240, material)


def build(material):
    octagon("Ground stone", ((0, .55), (.035, .61), (.16, .61), (.20, .58)), material, .86)
    octagon("Lower pedestal", ((.20, .56), (.26, .61), (.41, .61),
                               (.45, .55), (.48, .46)), material)
    lotus("Cloud-scroll course, simplified relief", (
        (.48, .46, 0), (.51, .52, .008), (.565, .55, .026),
        (.61, .52, .015), (.635, .44, 0), (.665, .36, 0),
    ), material)
    octagon("Drum-shaped middle support", ((.665, .34), (.71, .365), (.80, .397),
                                         (.94, .397), (1.06, .35), (1.095, .34)), material)
    lotus("Upturned lotus cap", (
        (1.095, .37, 0), (1.13, .42, .012), (1.20, .48, .033),
        (1.285, .565, .015), (1.32, .58, 0), (1.36, .58, 0),
        (1.395, .54, 0), (1.415, .40, 0),
    ), material)
    octagon("Octagonal body", ((1.415, .39), (1.445, .39), (1.46, .37),
                              (1.98, .37), (1.995, .39), (2.02, .39)), material)
    for side in range(SIDES):
        for tangent in (-.136, .136):
            relief(side, "Body corner pilaster", tangent, 1.448, .027, .548,
                   .332, .032, material)
    # The center of each false door is the existing facet, recessed inside its surround.
    for side in (0, 4):
        for tangent in (-.091, .091):
            relief(side, "False door jamb", tangent, 1.498, .024, .449, .335, .025, material)
        for height in (1.48, 1.941):
            relief(side, "False door crosspiece", 0, height, .18, .024, .335, .025, material)
    relief(0, "Front door lock", 0, 1.69, .054, .038, .335, .038, material)
    roof(material)
    lotus("Lotus finial support", (
        (2.445, .145, 0), (2.491, .188, .014), (2.57, .23, .025),
        (2.64, .214, .018), (2.68, .144, 0), (2.76, .11, 0),
    ), material)
    octagon("Finial canopy", ((2.76, .15), (2.805, .25), (2.85, .34), (2.93, .34),
                             (2.98, .27), (3.06, .13), (3.105, .11)), material, .96)
    octagon("Pointed jewel", ((3.105, .105), (3.17, .14), (3.28, .15),
                             (3.39, .128), (3.49, .07), (HEIGHT, .008)), material)


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 1e-5
    assert abs(max(p.z for p in points) - HEIGHT) < 1e-5
    for side in range(SIDES):
        corner = Vector(ring(2.203, EAVE_RADIUS)[side])
        assert any((p - corner).length < 1e-5 for p in points), f"Missing roof hip {side}"

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in (0, 4):
        direction = Vector(face_point(side, 0, -1, 0))
        for tangent, height, expected in (
            (0, 1.79, .37 * cos(pi / 8)),
            (.091, 1.79, DOOR_SURROUND_DEPTH),
            (0, 1.709, .373 if side == 0 else .37 * cos(pi / 8)),
        ):
            origin = Vector(face_point(side, tangent, 1, height))
            hit, position, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit and abs(position.dot(-direction) - expected) < 1e-5, (side, height)
    for side in range(SIDES):
        for tangent, expected in ((0, 2.101), (.029, 2.12)):
            origin = Vector(face_point(side, tangent, .595, 2.06))
            hit, position, *_ = scene.ray_cast(depsgraph, origin, Vector((0, 0, 1)))
            assert hit and abs(position.z - expected) < .005, (side, tangent, position)
    print("GLB checks passed: base, height, eight hips, door recesses, front lock and rafter gaps.")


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
    scene.world = bpy.data.worlds.new("Outdoor light")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.38, .43, .50, 1)
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.7)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 440
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, location, target in (
        ("approach", (-2.35, -5.1, 1.62), (0, 0, 1.76)),
        ("door-and-eaves", (1.23, -2.10, 1.29), (0, 0, 2.03)),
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
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground stone"]
    bpy.ops.object.join()
    bpy.context.object.name = "Seoknamsa stupa"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
