"""Build the restored Wollamsa pagoda. Pass -- --review to check and render the GLB."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gyeongsan_bulgulsa_pagoda import flat_stone, stone

ASSET_ID = "gangjin-wollamsa-pagoda"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"

# Photo estimates in meters. The recorded total height is 8.39 m.
# Roof bottom, eave height, roof top, eave span, upper seat span, soffit spans.
ROOFS = (
    (3.07, 3.67, 4.32, 3.88, 1.70, (2.76, 3.12, 3.50)),
    (4.98, 5.56, 6.10, 3.13, 1.27, (2.06, 2.43, 2.81)),
    (6.67, 7.04, 7.45, 2.22, .88, (1.58, 1.91)),
)
EAVE_EDGE = tuple((x, -1) for x in (-1, -.78, -.45, 0, .45, .78))


def four_faces(edge):
    half = tuple(edge) + tuple((-y, x) for x, y in edge)
    return half + tuple((-x, -y) for x, y in half)


def jointed_outline(joint, pilasters=False):
    # A narrow tapered groove reads as a joint without opening the mesh.
    edge = [(-1, -1)]
    if pilasters:
        edge.extend([(-.77, -1), (-.74, -.955)])
    for x in (-joint, joint):
        edge.extend([(x - .025, -.955 if pilasters else -1),
                     (x, -.918 if pilasters else -.956),
                     (x + .025, -.955 if pilasters else -1)])
    if pilasters:
        edge.extend([(.74, -.955), (.77, -1)])
    return four_faces(edge)


def masonry_band(name, bottom, top, span, joint, rounded):
    # Crown the rounded courses and keep the middle course nearly square.
    shoulder = .13 if rounded else .05
    height = top - bottom
    flat_stone(name, [
        (bottom, span - 2 * shoulder),
        (bottom + height * .24, span - shoulder * .38),
        (bottom + height * .53, span),
        (bottom + height * .86, span - shoulder * .26),
        (top, span - shoulder),
    ], jointed_outline(joint))


def roof(index, bottom, eave_height, top, eave, seat, courses):
    course_height = (eave_height - bottom - .095) / len(courses)
    for level, span in enumerate(courses):
        lower = bottom + course_height * level
        masonry_band(f"roof-{index}-soffit-{level + 1}", lower, lower + course_height,
                     span, (.34, .55, .42)[level], rounded=level != 1 or index == 3)

    edge = four_faces(EAVE_EDGE)
    lip = eave_height - .095
    stone(f"roof-{index}-eave", [
        (lip, courses[-1] - .08, 0),
        (lip + .045, eave - .08, .065),
        (eave_height, eave, .082),
        (eave_height + .060, eave - .04, .074),
        (eave_height + .084, eave - .13, .049),
    ], edge)

    # Brick-like treads above the eave, distinct from the underside supports.
    start = eave_height + .084
    for level in range(len(courses)):
        width = eave - (eave - seat) * (level + .88) / (len(courses) + .46)
        height = (top - start) / len(courses)
        lower = start + height * level
        masonry_band(f"roof-{index}-upper-{level + 1}", lower, lower + height,
                     width, (.48, .34, .53)[level], rounded=False)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    base = flat_stone("footing", [(0, 3.06), (.034, 3.16), (.31, 3.12), (.35, 3.04)])
    flat_stone("single-pedestal", [(.35, 3.02), (.40, 3.04), (1.14, 3.02)],
               jointed_outline(.48, pilasters=True))
    masonry_band("pedestal-cap", 1.14, 1.36, 3.20, .39, rounded=False)
    flat_stone("first-story-assembled-panels", [(1.36, 2.25), (3.07, 2.18)],
               jointed_outline(.44, pilasters=True))
    flat_stone("second-story-assembled-panels", [(4.32, 1.63), (4.98, 1.57)],
               jointed_outline(.58, pilasters=True))
    flat_stone("third-story-single-stone", [(6.10, 1.20), (6.67, 1.17)])
    for index, dimensions in enumerate(ROOFS, 1):
        roof(index, *dimensions)

    flat_stone("finial-seat", [(7.45, .84), (7.75, .81)])
    stone("finial-cap", [
        (7.75, .78, 0), (7.90, 1.19, .027), (8.02, 1.35, .039),
        (8.07, 1.33, .032), (8.18, .47, 0), (8.24, .34, 0),
    ], four_faces(EAVE_EDGE))
    flat_stone("finial-remnant", [(8.24, .24), (8.29, .29), (8.36, .30), (8.39, .25)],
               ((-.70, -1), (.70, -1), (1, -.70), (1, .70),
                (.70, 1), (-.70, 1), (-1, .70), (-1, -.70)))

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = base.data.name = ASSET_ID
    colors = base.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(base.data.vertices, colors.data):
        coarse = noise_vector(vertex.co * 2.6).x
        fine = noise_vector(vertex.co * 12).y
        tone = .34 + .11 * coarse + .048 * fine
        color.color = (tone * 1.12, tone, tone * .81, 1)

    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    pigment = material.node_tree.nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = colors.name
    material.node_tree.links.new(pigment.outputs["Color"], shader.inputs["Base Color"])
    base.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, lower, upper in ((0, -1.94, 1.94), (1, -1.94, 1.94), (2, 0, 8.39)):
        assert abs(min(point[axis] for point in points) - lower) < 1e-4
        assert abs(max(point[axis] for point in points) - upper) < 1e-4

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for bottom, eave_height, _, eave, _, courses in ROOFS:
        height = (eave_height - bottom - .095) / len(courses)
        for side in (-1, 1):
            for index, span in enumerate(courses):
                z = bottom + (index + .53) * height
                hit, point, *_ = scene.ray_cast(depsgraph, (0, side * 5, z), (0, -side, 0))
                assert hit and abs(abs(point.y) - span / 2) < 1e-4
            hit, point, *_ = scene.ray_cast(depsgraph, (0, side * 5, eave_height), (0, -side, 0))
            assert hit and abs(abs(point.y) - eave / 2) < 1e-4
    print("Verified bounds, 16 soffit-course samples and six eave spans.")

    bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 0, -.005))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.21, .19, .16, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.72, .81, .94, 1)
    background.inputs[1].default_value = .53
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.48, .64, -.83)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.2
    sun.data.angle = .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 740, 860
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("approach", (9, -16, 4.85), (0, 0, 4.16), 9.55),
        ("roof-courses", (6, -10, 2.45), (0, 0, 4.1), 6.1),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET_ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
