"""Build the restored Seollimwon pagoda. Pass -- --review to verify and render the GLB."""

from math import exp, tau, cos, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yangyang-seollimwon-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Each course specifies elevation, half-width, half-depth, corner lift and face relief.
SECTIONS = 24
STEP_HEIGHT = 0.024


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
    return colored_mesh(name, vertices, faces, tone)


def colored_mesh(name, vertices, faces, tone):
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


# Estimated profile dimensions in meters, scaled to the published 4.10 m height.
ROOFS = (
    (2.42, 0.79, 1.36, 2.76, 0.63),
    (2.99, 0.65, 1.22, 3.32, 0.53),
    (3.50, 0.58, 1.10, 3.80, 0.38),
)
PANEL_LEVEL = 0.67
PANEL_HEIGHT = 0.91
PANEL_FACE = 0.815
PANEL_CENTERS = (-0.395, 0.395)
GRANITE = (0.43, 0.40, 0.35)


def roof(index, base, bearing, span, top, seat):
    courses = []
    for step in range(5):
        height = base + step * STEP_HEIGHT
        width = bearing + step * (span - bearing) / 6
        courses.extend((course(height, width), course(height + STEP_HEIGHT, width)))
    courses.extend((
        course(base + 0.15, span - 0.09, lift=0.027),
        course(base + 0.195, span, lift=0.039),
        course(base + 0.245, span - 0.02, lift=0.039),
        course(top - 0.04, seat + 0.14, lift=0.004),
        course(top - 0.04, seat + 0.08),
        course(top - 0.023, seat + 0.08),
        course(top - 0.023, seat),
        course(top, seat),
    ))
    stone(f"Roof {index}", courses, GRANITE)


def relief(side, center, variant):
    # Hand-authored low relief with a head, seated torso, inclined arms and lap.
    # Variation is illustrative and does not assign identities to the eight figures.
    lobes = (
        (0.03 * variant, 0.38, 0.20, 0.17, 0.034, 0),
        (0, 0.06, 0.25, 0.29, 0.022, 0),
        (-0.29, 0.11 * variant, 0.11, 0.31, 0.023, 0.65 * variant),
        (0.28, -0.10 * variant, 0.12, 0.28, 0.027, -0.62 * variant),
        (-0.22, -0.36, 0.29, 0.13, 0.024, -0.26),
        (0.22, -0.36, 0.29, 0.13, 0.026, 0.26),
        (0, -0.58, 0.56, 0.075, 0.014, 0),
    )
    profiles = [(cx, cy, wx, wy, depth, cos(angle), sin(angle))
                for cx, cy, wx, wy, depth, angle in lobes]
    vertices = []
    faces = []
    columns, rows = 25, 29
    for row in range(rows):
        v = 2 * row / (rows - 1) - 1
        for col in range(columns):
            u = 2 * col / (columns - 1) - 1
            rise = 0.0
            for cx, cy, wx, wy, depth, c, s in profiles:
                dx, dy = u - cx, v - cy
                along = (dx * c + dy * s) / wx
                across = (dy * c - dx * s) / wy
                rise += depth * exp(-along**2 - across**2)
            x = center + u * 0.294
            y = PANEL_FACE + rise * (1 - u**8) * (1 - v**8)
            z = PANEL_LEVEL + (v + 1) * PANEL_HEIGHT / 2
            a, b = ((x, -y), (y, x), (-x, y), (-y, -x))[side]
            vertices.append((a, b, z))
            if row and col:
                i = row * columns + col
                faces.append((i - columns - 1, i - columns, i, i - 1))
    obj = colored_mesh(f"Relief {side} {variant}", vertices, faces, GRANITE)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def build():
    stone("Ground course", [course(0, 2.52), course(0.13, 2.52), course(0.17, 2.41)], (0.40, 0.38, 0.34))
    stone("Lower pedestal", [
        course(0.17, 2.36), course(0.22, 2.36), course(0.22, 2.30, relief=0.03, center_post=True),
        course(0.46, 2.30, relief=0.03, center_post=True), course(0.46, 2.43),
        course(0.54, 2.43), course(0.61, 2.22), course(0.61, 1.85),
        course(0.64, 1.81), course(0.64, 1.73), course(0.67, 1.73),
    ], GRANITE)
    stone("Upper pedestal", [
        course(PANEL_LEVEL, 1.69, relief=0.037, center_post=True),
        course(PANEL_LEVEL + PANEL_HEIGHT, 1.69, relief=0.037, center_post=True),
    ], GRANITE)
    for side in range(4):
        for index, center in enumerate(PANEL_CENTERS):
            relief(side, center, (-1)**(side + index))
    stone("Upper cap", [
        course(1.58, 1.80), course(1.62, 1.89), course(1.69, 1.89),
        course(1.72, 1.73), course(1.72, 0.87), course(1.74, 0.87),
        course(1.74, 0.79), course(1.77, 0.79),
    ], GRANITE)
    for index, (bottom, top, width) in enumerate(((1.77, 2.42, 0.75), (2.76, 2.99, 0.61), (3.32, 3.50, 0.51)), 1):
        stone(f"Body {index}", [course(bottom, width, relief=0.036),
                               course(top, width - 0.018, relief=0.036)], GRANITE)
    for index, profile in enumerate(ROOFS, 1):
        roof(index, *profile)
    stone("Crown base", [course(3.80, 0.33), course(3.89, 0.38), course(3.92, 0.40)], GRANITE)
    rings = ((3.91, 0.110), (3.95, 0.105), (4.015, 0.087), (4.08, 0.062), (4.10, 0.032))
    points = [(radius * cos(tau * i / 16), radius * sin(tau * i / 16), height)
              for height, radius in rings for i in range(16)]
    faces = [(r * 16 + i, r * 16 + (i + 1) % 16, (r + 1) * 16 + (i + 1) % 16, (r + 1) * 16 + i)
             for r in range(len(rings) - 1) for i in range(16)]
    faces.append(tuple(range(len(points) - 16, len(points))))
    colored_mesh("Crown stone", points, faces, GRANITE)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    for actual, expected in zip(bounds, [(-1.26, 1.26), (-1.26, 1.26), (0, 4.10)]):
        assert all(abs(a - b) < 0.001 for a, b in zip(actual, expected)), bounds

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in (Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((-1, 0, 0))):
        for base, bearing, span, _, _ in ROOFS:
            for step in range(5):
                height = base + (step + 0.5) * STEP_HEIGHT
                hit, point, *_ = scene.ray_cast(depsgraph, 3 * outward + Vector((0, 0, height)), -outward)
                width = bearing + step * (span - bearing) / 6
                assert hit and abs(point.dot(outward) - width / 2) < 0.001, (height, point)
        tangent = Vector((-outward.y, outward.x, 0))
        for center in PANEL_CENTERS:
            start = 3 * outward + center * tangent + Vector((0, 0, PANEL_LEVEL + 0.685 * PANEL_HEIGHT))
            hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
            assert hit and point.dot(outward) > PANEL_FACE + 0.015, point
    print("Reimport check passed: extents, 60 soffit samples and eight raised panel samples.")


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
    bpy.ops.object.light_add(type="AREA", location=(-3, -5, 6))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2.0)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 950
    light.data.shape = "DISK"
    light.data.size = 4
    render(scene, "south", (0.35, -10, 2.55), (0, 0, 2.05), 4.95)
    light.location = (-3.2, -1.4, 3.8)
    light.rotation_euler = (Vector((0, 0, 1.2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 500
    light.data.size = 2
    render(scene, "pedestal", (2.6, -7, 1.85), (0, 0, 1.24), 2.65)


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
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground course"]
    bpy.ops.object.join()
    bpy.context.object.name = "Seollimwon pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
