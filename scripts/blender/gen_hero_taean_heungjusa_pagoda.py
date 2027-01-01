"""Build the standing Heungjusa pagoda. Pass -- --review to inspect the GLB."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gyeongsan_bulgulsa_pagoda import pilastered_stone, stone

ASSET_ID = "taean-heungjusa-pagoda"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Intermediate edge samples let the eave turn up near the corners.
EDGE = ((-1, -1), (-.68, -1), (0, -1), (.68, -1))
OUTLINE = EDGE + tuple((-y, x) for x, y in EDGE)
OUTLINE += tuple((-x, -y) for x, y in OUTLINE)
ROOFS = ((1.54, 1.02, .66, .025), (2.38, .96, .59, .054))


def block(name, base, top, span, chamfer=.025):
    return stone(name, [
        (base, span - 2 * chamfer, 0),
        (base + chamfer, span, 0),
        (top - chamfer, span, 0),
        (top, span - 2 * chamfer, 0),
    ], OUTLINE)


def roof(name, base, eave, body, lift):
    # Three worn bearing courses terminate below the projecting roof edge.
    rings = [(base, body, 0)]
    for index in range(3):
        span = body + .040 + .052 * index
        rings.extend([(base + .028 * index, span, 0),
                      (base + .028 * (index + 1), span, 0)])
    rings.extend([
        (base + .084, eave - .088, lift * .24),
        (base + .144, eave, lift * .63),
        (base + .199, eave - .024, lift),
        (base + .222, eave - .085, lift * .72),
        (base + .267, body + .016, 0),
    ])
    return stone(name, rings, OUTLINE)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    footing = block("visible-footing", 0, .135, 1.69, .023)
    block("lower-pedestal-cap", .135, .377, 1.52, .048)
    pilastered_stone("upper-pedestal-body", .377, .846, .96, .13, .13, .008)
    stone("upper-pedestal-cap", [
        (.846, .99, 0), (.872, 1.16, 0), (.917, 1.23, 0),
        (1.010, 1.23, 0), (1.045, 1.16, 0), (1.102, .76, 0),
    ], OUTLINE)
    block("first-story-body", 1.102, 1.54, .66)
    pilastered_stone("second-story-body", 1.807, 2.38, .59, .095, 0, .009)
    for index, parameters in enumerate(ROOFS, 1):
        roof(f"roof-{index}", *parameters)
    block("square-crown-seat", 2.647, 2.816, .464, .024)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10,
                                         location=(.013, -.009, 2.815))
    cap = bpy.context.object
    cap.name = "rounded-cap"
    for vertex in cap.data.vertices:
        vertex.co.x *= .160
        vertex.co.y *= .153
        vertex.co.z = max(-.014, vertex.co.z * .185)
    for face in cap.data.polygons:
        face.use_smooth = True

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID
    footing.data.name = ASSET_ID
    colors = footing.data.color_attributes.new(name="granite", type="FLOAT_COLOR",
                                               domain="POINT")
    for vertex, color in zip(footing.data.vertices, colors.data):
        grain = noise_vector(vertex.co * 10).x
        tone = .37 + .063 * grain + .025 * noise_vector(vertex.co * 3).y
        color.color = (tone * 1.04, tone, tone * .91, 1)

    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    pigment = material.node_tree.nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = colors.name
    material.node_tree.links.new(pigment.outputs["Color"], shader.inputs["Base Color"])
    footing.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, bounds in enumerate(((-.845, .845), (-.845, .845), (0, 3))):
        assert abs(min(co[axis] for co in vertices) - bounds[0]) < 1e-4
        assert abs(max(co[axis] for co in vertices) - bounds[1]) < 1e-4

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for base, eave, body, _ in ROOFS:
        for side in (-1, 1):
            for index in range(3):
                z = base + .028 * (index + .5)
                expected = (body + .040 + .052 * index) / 2
                hit, point, *_ = scene.ray_cast(depsgraph, (0, side * 3, z),
                                                (0, -side, 0))
                assert hit and abs(abs(point.y) - expected) < 1e-4
            hit, point, *_ = scene.ray_cast(depsgraph, (0, side * 3, base + .144),
                                            (0, -side, 0))
            assert hit and abs(abs(point.y) - eave / 2) < 1e-4
    print("Verified export bounds, 12 soffit-course samples and four eave samples.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.005))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.24, .22, .18, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.70, .79, .91, 1)
    background.inputs[1].default_value = .50
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.48, .64, -.83)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2
    sun.data.angle = .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 700, 820
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("courtyard", (1.5, -7, 2.35), (0, 0, 1.49), 3.43),
        ("eave-detail", (2.6, -4.5, 1.46), (0, 0, 2.23), 1.65),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET_ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
