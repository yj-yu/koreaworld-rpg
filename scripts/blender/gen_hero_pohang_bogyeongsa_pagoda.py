"""Build the Bogyeongsa pagoda. Pass -- --review to check and render the export."""

import sys
from math import pi
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "pohang-bogyeongsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
GRANITE = (0.43, 0.38, 0.31)
ROOF_STONE = (0.37, 0.34, 0.30)
# Bottom of body, soffit start, top of seat, body width, eave span, corner lift.
STORIES = (
    (1.39, 2.04, 2.46, 0.98, 1.78, 0.052),
    (2.46, 2.75, 3.08, 0.75, 1.56, 0.050),
    (3.08, 3.30, 3.61, 0.62, 1.40, 0.052),
    (3.61, 3.78, 4.06, 0.52, 1.23, 0.055),
    (4.06, 4.20, 4.43, 0.42, 1.06, 0.053),
)
GROOVE_DEPTH = 0.019
GROOVE_WIDTH = 0.030
FACE_SAMPLES = (-1, -0.82, -0.71, -0.17, -0.12, 0, 0.12, 0.17, 0.71, 0.82)


def ring(height, width, lift=0, relief=0, middle_post=False):
    return height, width / 2, lift, relief, middle_post


def color_stone(obj, tone):
    obj.data.materials.append(material)
    colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, entry in zip(obj.data.vertices, colors.data):
        position = obj.matrix_world @ vertex.co
        variation = 1 + noise_vector(position * 4)[0] * 0.19 + noise_vector(position * 25)[1] * 0.10
        entry.color = tuple(value * variation for value in tone) + (1,)


def stone(name, rings, tone):
    vertices = []
    for height, half, lift, relief, middle_post in rings:
        for side in range(4):
            for u in FACE_SAMPLES:
                post = abs(u) >= 0.82 or (middle_post and abs(u) <= 0.12)
                normal = half if post else half - relief
                along = u * half
                x, y = ((along, -normal), (normal, along), (-along, normal), (-normal, -along))[side]
                vertices.append((x, y, height + lift * u**6))
    count = 4 * len(FACE_SAMPLES)
    top = (len(rings) - 1) * count
    faces = [tuple(reversed(range(count))), tuple(range(top, top + count))]
    for row in range(len(rings) - 1):
        base = row * count
        for index in range(count):
            next_index = (index + 1) % count
            faces.append((base + index, base + next_index, base + count + next_index, base + count + index))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    color_stone(obj, tone)


def roof(index, soffit, top, body, eave, lift, seat):
    step = (top - soffit) * 0.119
    rings = []
    for course in range(3):
        width = body + (eave - body) * (0.21 + 0.15 * course)
        rings.extend((ring(soffit + course * step, width), ring(soffit + (course + 1) * step, width)))
    lip = soffit + 3 * step
    hip_rise = top - 0.052 - lip
    if index <= 2:
        # The annular recess opens downward and stays inside the drip edge.
        inner = eave - 0.20
        outer = inner + 2 * GROOVE_WIDTH
        rings.extend((
            ring(lip, inner, lift * 0.52),
            ring(lip + GROOVE_DEPTH, inner, lift * 0.52),
            ring(lip + GROOVE_DEPTH, outer, lift * 0.52),
            ring(lip, outer, lift * 0.52),
        ))
    rings.extend((
        ring(lip, eave - 0.065, lift * 0.75),
        ring(lip + 0.25 * hip_rise, eave, lift),
        ring(lip + 0.54 * hip_rise, eave - 0.026, lift),
        ring(lip + 0.78 * hip_rise, eave - 0.25, lift * 0.56),
        ring(top - 0.052, seat + 0.15),
        ring(top - 0.052, seat + 0.10),
        ring(top - 0.024, seat + 0.10),
        ring(top - 0.024, seat + 0.047),
        ring(top, seat + 0.047),
    ))
    stone(f"Roof {index}", rings, ROOF_STONE)


def relief_block(name, x, z, width, height, depth):
    surface = -STORIES[0][3] / 2 + 0.015
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, surface - depth / 2 + 0.004, z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = (width, depth + 0.008, height)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new("Worn edges", "BEVEL")
    bevel.width = 0.006
    bevel.segments = 2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    color_stone(obj, GRANITE)


def false_door():
    for side in (-1, 1):
        relief_block("Door jamb", side * 0.235, 1.716, 0.018, 0.58, 0.008)
    relief_block("Door lintel", 0, 1.997, 0.47, 0.022, 0.008)
    relief_block("Raised lock", 0, 1.817, 0.154, 0.067, 0.018)
    surface = -STORIES[0][3] / 2 + 0.015
    for x in (-0.053, 0.053):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=12, minor_segments=6, major_radius=0.029, minor_radius=0.008,
            location=(x, surface - 0.006, 1.703), rotation=(pi / 2, 0, 0),
        )
        obj = bpy.context.object
        obj.name = "Raised ring pull"
        obj.scale = (0.90, 1.0, 0.72)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        color_stone(obj, GRANITE)


def build():
    stone("Two footing courses", [
        ring(0, 2.67), ring(0.19, 2.67), ring(0.22, 2.63),
        ring(0.22, 2.24), ring(0.36, 2.24), ring(0.37, 2.19),
    ], (0.39, 0.36, 0.32))
    stone("Single pedestal", [
        ring(0.37, 1.95, relief=0.025, middle_post=True),
        ring(1.11, 1.95, relief=0.025, middle_post=True),
    ], GRANITE)
    stone("Sloped pedestal cap and three-course seat", [
        ring(1.11, 2.07), ring(1.15, 2.07), ring(1.15, 2.23),
        ring(1.24, 2.23), ring(1.29, 1.25), ring(1.32, 1.23),
        ring(1.32, 1.14), ring(1.355, 1.12), ring(1.355, 1.05),
        ring(1.39, 1.02),
    ], (0.47, 0.43, 0.37))
    seat_widths = [story[3] for story in STORIES[1:]] + [0.39]
    for index, ((bottom, soffit, top, body, eave, lift), seat) in enumerate(zip(STORIES, seat_widths), 1):
        stone(f"Body {index}", [
            ring(bottom, body, relief=0.015), ring(soffit, body, relief=0.015),
        ], GRANITE)
        roof(index, soffit, top, body, eave, lift, seat)
    false_door()
    stone("Square crown seat", [
        ring(4.43, 0.36), ring(4.465, 0.43), ring(4.50, 0.47), ring(4.52, 0.45),
    ], ROOF_STONE)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=(0, 0, 4.52))
    obj = bpy.context.object
    obj.name = "Low bowl finial"
    obj.scale = (0.117, 0.106, 0.080)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    color_stone(obj, GRANITE)


def verify(scene):
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def cast(start, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector(start), Vector(direction))
        assert hit, start
        return point

    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-1.335, 1.335), (-1.335, 1.335), (0, 4.60))):
        assert abs(min(point[axis] for point in points) - low) < 0.001
        assert abs(max(point[axis] for point in points) - high) < 0.001
    for index, (_, soffit, top, body, span, _) in enumerate(STORIES, 1):
        step = (top - soffit) * 0.119
        lip = soffit + 3 * step
        for course in range(3):
            width = body + (span - body) * (0.21 + 0.15 * course)
            hit = cast((0, -2, soffit + (course + 0.5) * step), (0, 1, 0))
            assert abs(hit.y + width / 2) < 0.001, (index, course, hit)
        hit = cast((0, -2, lip + 0.25 * (top - 0.052 - lip)), (0, 1, 0))
        assert abs(hit.y + span / 2) < 0.001, (index, hit)
        if index <= 2:
            for x, y in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                inner = (span - 0.20) / 2
                gutter = cast((x * (inner + GROOVE_WIDTH / 2), y * (inner + GROOVE_WIDTH / 2), lip - 0.025), (0, 0, 1))
                edge = cast((x * (inner + GROOVE_WIDTH + 0.012), y * (inner + GROOVE_WIDTH + 0.012), lip - 0.025), (0, 0, 1))
                assert abs(gutter.z - lip - GROOVE_DEPTH) < 0.001 and abs(edge.z - lip) < 0.001
    plain = cast((0, -2, 1.74), (0, 1, 0)).y
    lock = cast((0, -2, 1.817), (0, 1, 0)).y
    assert lock < plain - 0.01
    for x in (-0.053, 0.053):
        center = cast((x, -2, 1.703), (0, 1, 0)).y
        rim = cast((x, -2, 1.732), (0, 1, 0)).y
        assert abs(center - plain) < 0.001 and rim < center - 0.006
    print("Reimport passed: bounds, five eave spans, 15 soffit steps, eight groove sections, lock and two open ring pulls.", flush=True)


def render(scene, label, location, target, scale):
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    scene.camera = camera
    scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
    bpy.ops.render.render(write_still=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.43, 0.46, 0.52, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.47
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 520
    light.data.size = 3.5
    render(scene, "approach", (4.8, -10, 2.1), (0, 0, 2.30), 5.22)
    render(scene, "false-door", (1.65, -5, 1.36), (0, -0.23, 1.72), 2.10)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.91
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Two footing courses"]
    bpy.ops.object.join()
    bpy.context.object.name = "Bogyeongsa pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
