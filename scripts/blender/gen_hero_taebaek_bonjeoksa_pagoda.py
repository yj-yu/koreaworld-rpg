"""Build the restored Bonjeoksa pagoda. Pass --review to check the GLB."""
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


def corbel_span(body, eave, index):
    return body + .024 + (eave - body - .09) * index / 3


def build(material):
    split_course("Jointed ground stones", ((0, 1.79), (.025, 1.81),
                 (.18, 1.80)), material, (1.12, .79))
    split_course("Jointed lower pedestal cap",
                 ((.18, BASE), (.24, BASE), (.31, 1.72), (.39, 1.19)),
                 material, (.83, 1.35))
    block("Upper pedestal with corner and central pilasters",
          ((.39, 1.06), (1.075, 1.06)), material, 1.03, .024, True)
    split_course("Narrow upper cap", ((1.075, 1.10), (1.10, 1.22),
                 (1.16, 1.22), (1.19, 1.13), (1.19, .83),
                 (1.205, .83), (1.205, .75), (1.22, .75)),
                 material, (1.05, .94))

    for index, (bottom, soffit, body, eave, top, seat) in enumerate(STORIES):
        block(f"Body stone {index + 1}", ((bottom, body), (soffit, body)),
              material, (1.07, .88, 1.30)[index], .016)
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
    print("GLB reimport passed: centered ground, height, 12 corbel steps and pedestal relief.")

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
        ("approach", (-.38, -5.7, 1.54), (0, 0, 1.47)),
        ("soffits", (1.56, -2.70, 1.18), (0, 0, 2.20)),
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
    bpy.context.view_layer.objects.active = bpy.data.objects["Jointed ground stones"]
    bpy.ops.object.join()
    bpy.context.object.name = "Restored Bonjeoksa three-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
