"""Build the Galgye-ri pagoda. Pass -- --review to verify and render the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "geochang-galgye-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Each course specifies elevation, half-width, half-depth, corner lift and face relief.
SECTIONS = 20
STEP_HEIGHT = 0.025


def course(height, width, depth=None, lift=0.0, relief=0.0, center_post=False):
    return height, width / 2, (width if depth is None else depth) / 2, lift, relief, center_post


def stone(name, courses, tone, sections=SECTIONS):
    vertices = []
    faces = []
    for height, half_width, half_depth, lift, relief, center_post in courses:
        for side in range(4):
            for index in range(sections):
                u = 2 * index / sections - 1
                center = 1 - abs(u) / 0.16 if center_post else 0.0
                pilaster = max(0.0, center, (abs(u) - 0.78) / 0.22)
                normal = 1 - relief * (1 - pilaster)
                x, y = ((u, -normal), (normal, u), (-u, normal), (-normal, -u))[side]
                vertices.append((x * half_width, y * half_depth, height + lift * u**4))
    count = 4 * sections
    faces.append(tuple(reversed(range(count))))
    for row in range(len(courses) - 1):
        lower = row * count
        for index in range(count):
            nxt = (index + 1) % count
            faces.append((lower + index, lower + nxt, lower + count + nxt, lower + count + index))
    top = (len(courses) - 1) * count
    faces.append(tuple(range(top, top + count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, value in zip(mesh.vertices, color.data):
        coarse = noise_vector(vertex.co * 12)[0] * 0.07
        fine = noise_vector(vertex.co * 83)[1] * 0.05
        value.color = tuple(channel * (1 + coarse + fine) for channel in tone) + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


# Photo-proportioned spans and levels. Only the 3.20 m overall height is published.
GRANITE = (0.43, 0.40, 0.37)
ROOFS = (
    (1.73, (0.47, 0.53, 0.60, 0.68), 0.91, 2.08, 0.40, 0.070),
    (2.31, (0.37, 0.43, 0.50, 0.57), 0.79, 2.66, 0.31, 0.078),
    (2.785, (0.32, 0.38, 0.44, 0.51), 0.74, 3.055, 0.30, 0.084),
)


def roof(index, base, widths, span, top, seat, lift):
    courses = []
    for step, width in enumerate(widths):
        height = base + step * STEP_HEIGHT
        courses.extend((course(height, width), course(height + STEP_HEIGHT, width)))
    eave = base + len(widths) * STEP_HEIGHT
    courses.extend((
        course(eave, span - 0.12, lift=lift * 0.30),
        course(eave + 0.042, span, lift=lift),
        course(eave + 0.111, span, lift=lift),
        course(eave + 0.129, span - 0.049, lift=lift * 0.90),
        course(top - 0.018, seat + 0.083),
        course(top - 0.018, seat),
        course(top, seat),
    ))
    stone(f"Roof {index}", courses, (0.36, 0.33, 0.31))


def build():
    stone("Lower pedestal and slab", [
        course(0, 1.79), course(0.032, 1.82),
        course(0.16, 1.82, relief=0.016, center_post=True),
        course(0.16, 1.85), course(0.23, 1.85),
        course(0.28, 1.73), course(0.28, 1.22), course(0.30, 1.20),
    ], GRANITE)
    stone("Upper pedestal", [
        course(0.30, 1.17, relief=0.035, center_post=True),
        course(0.99, 1.16, relief=0.035, center_post=True),
    ], (0.47, 0.44, 0.41))
    stone("Upper capstone", [
        course(0.99, 1.20), course(1.025, 1.26), course(1.052, 1.26),
        course(1.052, 1.39), course(1.175, 1.39),
        course(1.27, 1.23), course(1.27, 0.51), course(1.30, 0.47),
    ], (0.38, 0.35, 0.33))
    for index, (bottom, top, base_width, top_width) in enumerate((
        (1.30, 1.73, 0.47, 0.46),
        (2.08, 2.31, 0.38, 0.36),
        (2.66, 2.785, 0.33, 0.27),
    ), 1):
        stone(f"Body {index}", [
            course(bottom, base_width, relief=0.032),
            course(top, top_width, relief=0.032),
        ], GRANITE)
    for index, profile in enumerate(ROOFS, 1):
        roof(index, *profile)
    # Two visible crown masses in the 2023 roadside views. Their identity is uncertain.
    stone("Broad crown block", [
        course(3.055, 0.29, 0.26), course(3.085, 0.34, 0.30),
        course(3.145, 0.35, 0.31), course(3.166, 0.31, 0.27),
    ], (0.43, 0.40, 0.37), sections=8)
    stone("Small crown fragment", [
        course(3.166, 0.18, 0.17), course(3.178, 0.23, 0.20),
        course(3.195, 0.20, 0.18), course(3.20, 0.16, 0.14),
    ], (0.38, 0.35, 0.32), sections=8)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-0.925, 0.925), (-0.925, 0.925), (0, 3.20))):
        assert abs(min(p[axis] for p in points) - low) < 0.001
        assert abs(max(p[axis] for p in points) - high) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in (Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((-1, 0, 0))):
        tangent = Vector((-outward.y, outward.x, 0))
        for base, widths, span, _, _, _ in ROOFS:
            for step, width in enumerate(widths):
                height = base + (step + 0.5) * STEP_HEIGHT
                hit, point, *_ = scene.ray_cast(depsgraph, 2 * outward + Vector((0, 0, height)), -outward)
                assert hit and abs(point.dot(outward) - width / 2) < 0.001, (height, point)
            height = base + len(widths) * STEP_HEIGHT + 0.090
            # The horizontal middle reaches the lip here. Near the corner the lip rises above this ray.
            for offset, reaches_lip in ((0.0, True), (span * 0.49, False)):
                start = 2 * outward + tangent * offset + Vector((0, 0, height))
                hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
                assert (hit and abs(point.dot(outward) - span / 2) < 0.001) == reaches_lip
    # Probe the shoulder of the broad block, the inset fragment and the shoulder tread.
    for axis, block_width, fragment_width in ((0, 0.345, 0.23), (1, 0.305, 0.20)):
        for sign in (-1, 1):
            outward = Vector((0, 0, 0))
            outward[axis] = sign
            for height, width in ((3.115, block_width), (3.178, fragment_width)):
                start = 2 * outward + Vector((0, 0, height))
                hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
                assert hit and abs(point.dot(outward) - width / 2) < 0.001
            start = 0.13 * outward + Vector((0, 0, 4))
            hit, point, *_ = scene.ray_cast(depsgraph, start, Vector((0, 0, -1)))
            assert hit and abs(point.z - 3.166) < 0.001
    print("Reimport check passed: extents, 48 soffit, 24 eave-lift and 12 crown samples.")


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
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 720
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.39, 0.45, 0.53, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.48
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 470
    light.data.shape = "DISK"
    light.data.size = 4
    render(scene, "revision-south", (0.42, -7, 1.86), (0, 0, 1.60), 3.60)
    render(scene, "revision-crown", (4, -5, 2.05), (0, 0, 2.93), 0.95)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.91
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal and slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Galgye-ri pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
