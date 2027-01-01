"""Build the relocated Chuncheon pagoda. Add -- --review to check and render the export."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "chuncheon-seven-story-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 6.223
PROFILE_HEIGHT = 6.30
VERTICAL_SCALE = HEIGHT / PROFILE_HEIGHT
BASE_WIDTH = 4.05
SIDE_SAMPLES = 12
STEP_HEIGHT = 0.028
# Body start, soffit start, roof top, body span, eave span, bearing courses.
TIERS = (
    (2.38, 3.30, 3.77, 1.43, 1.83, 6),
    (3.77, 3.87, 4.27, 1.15, 1.61, 6),
    (4.27, 4.37, 4.74, 1.04, 1.51, 6),
    (4.74, 4.84, 5.17, 0.94, 1.38, 5),
    (5.17, 5.27, 5.58, 0.86, 1.25, 5),
    (5.58, 5.68, 5.92, 0.75, 1.13, 5),
    (5.92, 6.00, PROFILE_HEIGHT, 0.67, 1.02, 5),
)


def course(z, span, lift=0.0, relief=0.0, edge_wear=0.0):
    return z, span / 2, lift, relief, edge_wear


def stone(name, courses, tone, material, socket=False):
    vertices, faces = [], []
    for z, half, lift, relief, wear in courses:
        for side in range(4):
            for i in range(SIDE_SAMPLES):
                u = 2 * i / SIDE_SAMPLES - 1
                x, y = ((u, -1), (1, u), (-u, 1), (-1, -u))[side]
                edge = max(0, (abs(u) - 0.73) / 0.27)
                ripple = noise(Vector((x * 7, y * 7, z * 2)))
                normal = half - relief * (1 - edge) + wear * ripple
                vertices.append((x * normal, y * normal, (z + lift * u**4 + wear * ripple) * VERTICAL_SCALE))
    count = SIDE_SAMPLES * 4
    faces.append(tuple(reversed(range(count))))
    for lower in range(0, len(vertices) - count, count):
        for j in range(count):
            nxt = (j + 1) % count
            faces.append((lower + j, lower + nxt, lower + count + nxt, lower + count + j))
    # The final ring of the top roof is the bottom of the recessed finial socket.
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, value in zip(mesh.vertices, colors.data):
        co = vertex.co
        variation = 1 + 0.22 * noise(co * 4) + 0.13 * noise(co * 56)
        if socket and co.z > HEIGHT - 0.12 and max(abs(co.x), abs(co.y)) < 0.071:
            variation *= 0.48
        value.color = tuple(channel * variation for channel in tone) + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def soffit_span(body, step):
    return body + 0.024 + step * 0.048


def build(material):
    pale = (0.45, 0.42, 0.36)
    granite = (0.33, 0.30, 0.255)
    worn = (0.36, 0.322, 0.27)
    foundation = stone("Ground sill", [
        course(0, BASE_WIDTH), course(0.14, BASE_WIDTH), course(0.18, 3.92),
    ], pale, material)
    stone("Lower pedestal", [
        course(0.18, 3.63, relief=0.024), course(0.40, 3.60, relief=0.024),
        course(0.40, 3.97), course(0.56, 3.96), course(0.63, 3.82),
    ], pale, material)
    stone("Upper pedestal", [
        course(0.63, 2.57, relief=0.032), course(1.62, 2.52, relief=0.032),
    ], (0.39, 0.355, 0.298), material)
    stone("Upper pedestal cap", [
        course(1.62, 2.65), course(1.71, 2.76), course(1.81, 2.89, lift=0.045),
        course(1.98, 2.93, lift=0.062, edge_wear=0.033), course(2.10, 2.66),
    ], worn, material)
    # The separate bearing stone under the first body has a rounded edge.
    # Fine petal carving awaits a closer reference.
    stone("Lotus bearing stone", [
        course(2.10, 1.60), course(2.15, 1.70), course(2.25, 1.85, edge_wear=0.025),
        course(2.34, 1.87, edge_wear=0.016), course(2.38, 1.72),
    ], (0.43, 0.39, 0.33), material)

    for tier, (base, bottom, top, body, eave, steps) in enumerate(TIERS, 1):
        if tier == 1 or tier > 4:
            stone(f"Body {tier}", [
                course(base, body, relief=0.026),
                course(bottom, body - 0.014, relief=0.026),
            ], granite, material)
        courses = []
        for step in range(steps):
            z = bottom + step * STEP_HEIGHT
            width = soffit_span(body, step)
            courses.extend([course(z, width), course(z + STEP_HEIGHT, width)])
        lip = bottom + steps * STEP_HEIGHT
        courses.extend([
            course(lip + 0.024, eave - 0.065, lift=0.023),
            course(lip + 0.062, eave, lift=0.048, edge_wear=0.031),
            course(lip + 0.107, eave - 0.021, lift=0.046, edge_wear=0.037),
        ])
        if tier == len(TIERS):
            courses.extend([
                course(top, 0.50), course(top, 0.135), course(top - 0.106, 0.12),
            ])
        else:
            _, next_bottom, _, next_body, _, _ = TIERS[tier]
            courses.extend([course(top - 0.024, next_body + 0.061), course(top, next_body + 0.042)])
            if tier <= 3:
                courses.extend([
                    course(top + 0.008, next_body, relief=0.026),
                    course(next_bottom, next_body - 0.014, relief=0.026),
                ])
        stone(f"Roof {tier}", courses, worn, material, socket=tier == len(TIERS))
    return foundation


def verify(scene):
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    for actual, target in zip(bounds, [(-BASE_WIDTH / 2, BASE_WIDTH / 2)] * 2 + [(0, HEIGHT)]):
        assert all(abs(a - b) < 0.001 for a, b in zip(actual, target)), bounds

    graph = bpy.context.evaluated_depsgraph_get()
    for tier, (_, bottom, _, body, eave, steps) in enumerate(TIERS, 1):
        for step in range(steps):
            z = (bottom + (step + 0.5) * STEP_HEIGHT) * VERTICAL_SCALE
            for x, y in [(0, -1), (1, 0), (0, 1), (-1, 0)]:
                ray = Vector((x, y, 0))
                hit, point, *_ = scene.ray_cast(graph, 3 * ray + Vector((0, 0, z)), -ray)
                assert hit and abs(point.dot(ray) * 2 - soffit_span(body, step)) < 0.001, (tier, step)
        # Mid-face edge must overhang its uppermost bearing course on each tier.
        z = (bottom + steps * STEP_HEIGHT + 0.082) * VERTICAL_SCALE
        hit, point, *_ = scene.ray_cast(graph, (0, -3, z), (0, 1, 0))
        assert hit and abs(-2 * point.y - eave) < 0.07, (tier, point)
    for x, expected in [(0.0, HEIGHT - 0.106 * VERTICAL_SCALE), (0.15, HEIGHT)]:
        hit, point, *_ = scene.ray_cast(graph, (x, 0, 8), (0, 0, -1))
        assert hit and abs(point.z - expected) < 0.001, point
    print("Verified bounds, seven roof overhangs, 152 soffit samples (6/6/6/5/5/5/5), and crown socket.")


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
    scene.render.resolution_x = 700
    scene.render.resolution_y = 860
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.54, 0.60, 0.70, 1)
    background.inputs["Strength"].default_value = 0.48
    bpy.ops.object.light_add(type="AREA", location=(-5, -7, 9))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 1450
    light.data.size = 5
    render(scene, "south", (0.7, -18, 3.8), (0, 0, 3.17), 7.15)
    render(scene, "soffits", (4.7, -7.8, 1.4), (0, 0, 4.56), 3.98)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    colors = material.node_tree.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.92
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    foundation = build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = foundation
    bpy.ops.object.join()
    bpy.context.object.name = "Chuncheon seven-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
