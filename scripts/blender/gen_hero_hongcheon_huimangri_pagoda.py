"""Build the surviving Huimang-ri pagoda. Pass -- --review to verify and render the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hongcheon-huimangri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Each course specifies elevation, half-width, half-depth, corner lift and face relief.
SECTIONS = 24
STEP_HEIGHT = 0.018


def course(height, width, depth=None, lift=0.0, relief=0.0, center_post=False):
    return height, width / 2, (width if depth is None else depth) / 2, lift, relief, center_post


def stone(name, courses, tone):
    vertices = []
    faces = []
    for height, half_width, half_depth, lift, relief, center_post in courses:
        for side in range(4):
            for index in range(SECTIONS):
                u = 2 * index / SECTIONS - 1
                center = 1 - abs(u) / 0.16 if center_post else 0.0
                pilaster = max(0.0, center, (abs(u) - 0.78) / 0.22)
                normal = 1 - relief * (1 - pilaster)
                x, y = ((u, -normal), (normal, u), (-u, normal), (-normal, -u))[side]
                vertices.append((x * half_width, y * half_depth, height + lift * u**4))
    count = 4 * SECTIONS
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


def roof(base, widths, lip, shoulder, finish, lift):
    sections = []
    height = base
    for width in widths:
        sections.extend((course(height, width), course(height + STEP_HEIGHT, width)))
        height += STEP_HEIGHT
    sections.extend((
        course(height, lip - 0.13, lift=lift * 0.65),
        course(height + 0.026, lip, lift=lift),
        course(height + 0.067, lip, lift=lift),
        course(height + 0.098, lip - 0.16, lift=lift * 0.85),
        course(shoulder, finish, lift=lift * 0.30),
    ))
    return sections


# Main component interfaces follow the west-east survey section.
ROOF_STEPS = (
    (1.749, (0.48, 0.53, 0.58, 0.63)),
    (2.114, (0.41, 0.46, 0.51)),
    (2.349, (0.37, 0.42, 0.47)),
)


def build():
    granite = (0.45, 0.405, 0.345)
    stone("Foundation", [
        course(0, 1.75), course(0.23, 1.73), course(0.272, 1.67),
    ], (0.50, 0.47, 0.42))
    stone("Lower slab", [
        course(0.272, 1.53, 1.52), course(0.39, 1.51, 1.50),
        course(0.44, 1.45), course(0.465, 1.18),
    ], granite)
    stone("Pedestal panels", [
        course(0.465, 0.98, relief=0.046, center_post=True),
        course(1.101, 0.93, relief=0.046, center_post=True),
    ], (0.39, 0.36, 0.32))
    stone("Capstone and first body", [
        course(1.101, 0.96), course(1.145, 1.08), course(1.18, 1.19),
        course(1.28, 1.20), course(1.31, 1.14), course(1.344, 0.57),
        course(1.36, 0.53), course(1.37, 0.49), course(1.38, 0.46, relief=0.06),
        course(1.749, 0.43, relief=0.06),
    ], granite)
    base, widths = ROOF_STEPS[0]
    stone("First roof and second body", roof(base, widths, 0.82, 1.973, 0.43, 0.027) + [
        course(1.987, 0.40, relief=0.056), course(2.114, 0.36, relief=0.056),
    ], (0.43, 0.39, 0.33))
    base, widths = ROOF_STEPS[1]
    stone("Second roof", roof(base, widths, 0.68, 2.325, 0.36, 0.024) + [
        course(2.349, 0.38),
    ], granite)
    base, widths = ROOF_STEPS[2]
    stone("Third roof", roof(base, widths, 0.64, 2.55, 0.31, 0.027) + [
        course(2.581, 0.28), course(2.581, 0.084), course(2.579, 0.084),
    ], (0.47, 0.43, 0.37))
    stone("Filled mast socket", [
        course(2.576, 0.084), course(2.579, 0.084),
    ], (0.30, 0.27, 0.24))


def verify(scene):
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for obj in meshes for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    assert all(abs(actual - target) < 0.001
               for actual, target in zip(sum((list(pair) for pair in bounds), []),
                                         [-0.875, 0.875, -0.875, 0.875, 0, 2.581]))
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for base, widths in ROOF_STEPS:
        for step, width in enumerate(widths):
            height = base + (step + 0.5) * STEP_HEIGHT
            for axis in range(2):
                for sign in (-1, 1):
                    outward = Vector((0, 0, 0))
                    outward[axis] = sign
                    ray = 2 * outward + Vector((0, 0, height))
                    hit, point, *_ = scene.ray_cast(depsgraph, ray, -outward)
                    assert hit and abs(point[axis] * sign - width / 2) < 0.001, (height, point)
    # Mid-face section across the upper stack, directly beneath the third roof.
    hit, point, *_ = scene.ray_cast(depsgraph, (0, -2, 2.345), (0, 1, 0))
    assert hit and abs(point.y + 0.1883) < 0.002
    print("Reimport check passed: extents, 40 soffit samples (4/3/3), and direct upper-roof seat.")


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
    render(scene, "approach", (0.62, -6, 1.75), (0, 0, 1.29), 3.04)
    render(scene, "upper-stones", (2.65, -5, 1.25), (0, 0, 1.99), 1.54)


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
    bpy.context.view_layer.objects.active = bpy.data.objects["Foundation"]
    bpy.ops.object.join()
    bpy.context.object.name = "Huimang-ri pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
