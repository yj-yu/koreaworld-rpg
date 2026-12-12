"""Build the extant Yongdusa flagpole. Use -- --review to reimport, probe and render."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, slab, stone

ASSET = "cheongju-yongdusa-flagpole"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 12.7
POST_HEIGHT = 4.2
RADIUS = .215
SECTION_COUNT = 20
SEAT = .12
PITCH = (HEIGHT - SEAT) / SECTION_COUNT
BAR_HEIGHT = 3.99


def profile(name, rings, material, iron_tone=None):
    stone(name, rings, material)
    obj = bpy.data.objects[name]
    if iron_tone is not None:
        for vertex, color in zip(obj.data.vertices, obj.data.color_attributes["Granite"].data):
            variation = iron_tone * (1 + .16 * noise_vector(vertex.co * 9)[0])
            color.color = (.082 * variation, .059 * variation, .044 * variation, 1)
        for face in obj.data.polygons:
            face.use_smooth = len(face.vertices) == 4


def round_ring(z, radius):
    angles = [tau * i / 32 for i in range(32)]
    return [(radius * cos(a), radius * sin(a), z) for a in angles]


def build(material):
    slab("Transverse stone footing", (-.36, .36, -.78, .78), 0, SEAT, material)
    for side in (-1, 1):
        center = side * .52
        rings = []
        # Slightly battered sides with a dressed strip on the exposed broad faces.
        for z, half_width, half_depth in (
            (0, .232, .237), (.08, .252, .254), (3.91, .222, .222),
            (4.08, .206, .214), (POST_HEIGHT, .154, .179),
        ):
            x0, x1 = center - half_width, center + half_width
            d = half_depth
            rings.append([
                (x0, -d + .023, z), (x0 + .025, -d, z),
                (x0 + .088, -d, z), (x0 + .106, -d + .012, z),
                (x1 - .105, -d + .012, z), (x1 - .083, -d, z),
                (x1 - .028, -d, z), (x1, -d + .025, z),
                (x1, d - .025, z), (x1 - .028, d, z),
                (x0 + .027, d, z), (x0, d - .025, z),
            ])
        profile(f"Granite support {side}", rings, material)

    for index in range(SECTION_COUNT):
        bottom = SEAT + index * PITCH
        top = bottom + PITCH
        radius = RADIUS - .010 * index / (SECTION_COUNT - 1)
        # Shallow circumferential joints between the interlocking cast sections.
        rings = [
            (bottom, radius - .008), (bottom + .012, radius),
            (top - .011, radius), (top, radius - .008),
        ]
        if index == SECTION_COUNT - 1:
            rings[-2:] = [(top - .048, radius), (top - .016, radius - .020),
                          (top, radius - .040)]
        profile(f"Cast iron section {index + 1}",
                [round_ring(z, r) for z, r in rings], material,
                iron_tone=(.99, 1.035, .98, 1.02, 1.0)[index % 5])

    profile("Collar at iron brace", [round_ring(z, r) for z, r in
            ((3.90, .222), (3.92, .247), (4.04, .247), (4.06, .221))],
            material, iron_tone=.78)
    for side in (-1, 1):
        depth = side * .237
        for name, x, y, z, dx, dy, dz in (
            ("Crossbar", 0, depth, BAR_HEIGHT, 1.59, .046, .052),
            ("End keeper", -.757, depth, BAR_HEIGHT, .042, .085, .089),
            ("End keeper", .757, depth, BAR_HEIGHT, .042, .085, .089),
        ):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
            obj = bpy.context.object
            obj.name = name
            obj.dimensions = dx, dy, dz
            obj.data.materials.append(material)
            colors = obj.data.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
            for color in colors.data:
                color.color = (.065, .048, .036, 1)


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < .001
    assert abs(max(v.z for v in vertices) - HEIGHT) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        return point if found else None

    for side in (-1, 1):
        post_top = hit((side * .52, 0, 5), (0, 0, -1))
        assert abs(post_top.z - POST_HEIGHT) < .001
    # Probe from within the support gap and across the shaft at each joint.
    for index in range(1, SECTION_COUNT):
        joint = SEAT + index * PITCH
        depths = [-hit((0, -1, joint + offset), (0, 1, 0)).y
                  for offset in (-.028, 0, .028)]
        assert depths[1] + .005 < min(depths[0], depths[2])
    bar = hit((.27, -1, BAR_HEIGHT), (0, 1, 0))
    assert abs(bar.y + .260) < .001
    assert hit((.27, -1, BAR_HEIGHT - .055), (0, 1, 0)) is None
    print("Reimport verified ground, shaft and post heights, 19 section joints and the upper brace.")


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Open sky")
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.48, .61, .76, 1)
    sky.inputs["Strength"].default_value = .72
    bpy.ops.object.light_add(type="SUN", location=(-4, -6, 10))
    light = bpy.context.object
    light.data.energy = 2
    light.data.angle = .15
    aim(light, (0, 0, 3))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, location, target, lens, resolution in (
        ("plaza-approach", (.15, -14.5, 1.65), (0, 0, 6.1), 37, (560, 920)),
        ("brace-detail", (1.4, -3.3, 1.72), (0, 0, 3.72), 48, (650, 780)),
    ):
        camera.location = location
        aim(camera, target)
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite and patinated iron")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .79
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Transverse stone footing"]
    bpy.ops.object.join()
    bpy.context.object.name = "Yongdusa iron flagpole"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
