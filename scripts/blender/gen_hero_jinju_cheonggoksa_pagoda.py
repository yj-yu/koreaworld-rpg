"""Build the Cheonggoksa pagoda. Add -- --review for reimport checks and renders."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jinju-cheonggoksa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Heights, total spans and profiles are visual estimates scaled to the published 2.50 m.
ROOFS = (
    (1.19, 0.44, 0.86, 1.42, 0.36, 0.041),
    (1.60, 0.36, 0.78, 1.80, 0.31, 0.035),
    (1.96, 0.31, 0.70, 2.14, 0.24, 0.031),
)
STEP = 0.016
SQUARE_SAMPLES = (-1, -0.96, -0.84, -0.67, -0.17, -0.12, 0,
                  0.12, 0.17, 0.67, 0.84, 0.96)
GRANITE = (0.36, 0.34, 0.30)


def stone(name, rings, tone, material):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for lower in range(0, len(vertices) - count, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((lower + i, lower + j, lower + count + j, lower + count + i))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        position = vertex.co
        mottling = noise_vector(position * 10)[0] * 0.26 + noise_vector(position * 76)[1] * 0.12
        color.color = tuple(channel * (1 + mottling) for channel in tone) + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)


def square(z, width, lift=0, relief=0, center=False, chip=0):
    points = []
    half = width / 2
    for side in range(4):
        for u in SQUARE_SAMPLES:
            pilaster = abs(u) >= 0.84 or (center and abs(u) <= 0.12)
            rounded_corner = max(0, (abs(u) - 0.96) / 0.04) * 0.008
            damaged_edge = chip * (1 - abs(u) / 0.17) if side == 0 and abs(u) < 0.17 else 0
            normal = half - (0 if pilaster else relief) - rounded_corner - damaged_edge
            t = u * (half - rounded_corner)
            x, y = ((t, -normal), (normal, t), (-t, normal), (-normal, -t))[side]
            points.append((x, y, z + lift * u**4 - damaged_edge * 0.16))
    return points


def roof(index, base, neck, span, top, seat, lift, material):
    profile = []
    for step in range(4):
        width = neck + 0.034 + step * (span - neck - 0.14) / 3
        bottom = base + STEP * step
        profile.extend((square(bottom, width), square(bottom + STEP, width)))
    eave = base + 4 * STEP
    profile.extend((
        square(eave, span - 0.05, lift * 0.4),
        square(eave + 0.026, span, lift),
        square(eave + 0.062, span - 0.018, lift * 0.9),
        square(top - 0.014, seat + 0.025),
        square(top, seat),
    ))
    stone(f"Roof stone {index}", profile, (0.32, 0.30, 0.27), material)


def crown_ring(z, radius, lobes=0):
    return [(radius * (1 + lobes * math.cos(8 * angle)) * math.cos(angle),
             radius * (1 + lobes * math.cos(8 * angle)) * math.sin(angle), z)
            for angle in (math.tau * i / 32 for i in range(32))]


def build(material):
    stone("Ground slab", [square(z, width) for z, width in (
        (0, 1.49), (0.025, 1.53), (0.093, 1.53), (0.11, 1.47),
    )], (0.30, 0.28, 0.25), material)
    stone("Lower pedestal", [square(z, width, relief=relief, center=True) for z, width, relief in (
        (0.11, 1.12, 0), (0.132, 1.16, 0), (0.255, 1.13, 0.009),
        (0.276, 1.11, 0.009), (0.277, 1.21, 0), (0.321, 1.21, 0), (0.35, 1.05, 0),
    )], (0.30, 0.28, 0.25), material)
    stone("Upper pedestal", [
        square(0.35, 0.94, relief=0.024, center=True),
        square(0.75, 0.93, relief=0.024, center=True),
    ], GRANITE, material)
    stone("Chipped capstone", [
        square(0.75, 1.12, chip=0.022), square(0.774, 1.17, chip=0.048),
        square(0.827, 1.17, chip=0.057), square(0.853, 1.05, chip=0.046),
        square(0.867, 0.50),
    ], (0.40, 0.37, 0.33), material)
    for index, ((base, neck, span, top, seat, lift), bottom) in enumerate(
        zip(ROOFS, (0.867, 1.42, 1.80)), 1
    ):
        stone(f"Body stone {index}", [
            square(bottom, neck + 0.012, relief=0.013),
            square(base, neck, relief=0.013),
        ], GRANITE, material)
        roof(index, base, neck, span, top, seat, lift, material)
    stone("Square crown plinth", [
        square(2.14, 0.235), square(2.232, 0.231), square(2.242, 0.273),
        square(2.272, 0.273), square(2.281, 0.242),
    ], GRANITE, material)
    stone("Surviving crown", [crown_ring(z, radius, lobes) for z, radius, lobes in (
        (2.281, 0.107, 0), (2.314, 0.099, 0), (2.342, 0.082, 0),
        (2.355, 0.079, 0), (2.372, 0.111, 0.08), (2.406, 0.115, 0.13),
        (2.421, 0.081, 0.08), (2.439, 0.073, 0), (2.457, 0.089, 0),
        (2.475, 0.083, 0), (2.492, 0.053, 0), (2.50, 0.025, 0),
    )], (0.37, 0.34, 0.30), material)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-0.765, 0.765), (-0.765, 0.765), (0, 2.50))):
        assert abs(min(p[axis] for p in points) - low) < 0.001
        assert abs(max(p[axis] for p in points) - high) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def edge(direction, z):
        hit, point, *_ = scene.ray_cast(depsgraph, 2 * direction + Vector((0, 0, z)), -direction)
        assert hit
        return point.dot(direction)

    for direction in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        for base, neck, span, *_ in ROOFS:
            for step in range(4):
                z = base + (step + 0.5) * STEP
                width = neck + 0.034 + step * (span - neck - 0.14) / 3
                assert abs(edge(direction, z) - width / 2) < 0.001
            assert abs(edge(direction, base + 4 * STEP + 0.026) - span / 2) < 0.001
    assert edge(Vector((0, 1, 0)), 0.8) - edge(Vector((0, -1, 0)), 0.8) > 0.04
    print("Reimport passed: bounds, 48 soffit samples, 12 eave spans and pedestal chip.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.48, 0.53, 0.61, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.50
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.25)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 460
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("courtyard", (3.2, -5.6, 2.75), (0, 0, 1.22), 3.05),
        ("soffits-crown", (2.7, -5.0, 1.28), (0, 0, 1.82), 1.61),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.91
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Cheonggoksa pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
