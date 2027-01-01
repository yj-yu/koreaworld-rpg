"""Build the Tapdong-ri pagoda in meters. Pass -- --review for reimport checks and renders."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "pyeongchang-tapdong-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
# Only the overall height is published in the Academy entry. These roof profiles
# are estimates from the 2018 obliques. Each has three soffit courses.
ROOFS = (
    (2.205, (0.81, 0.87, 0.94), 1.21, 2.51, 0.64),
    (2.720, (0.68, 0.74, 0.81), 1.08, 3.00, 0.54),
    (3.170, (0.59, 0.65, 0.71), 0.97, 3.43, 0.44),
)
STEP = 0.032


def square(height, width, lift=0, segments=16, clip=0.025):
    half = width / 2
    ring = []
    for side in range(4):
        for index in range(segments):
            u = 2 * index / segments - 1
            edge = 1 - max(0, abs(u) - 0.9) * 10 * clip
            a, b = u * edge, edge
            x, y = ((a, -b), (b, a), (-a, b), (-b, -a))[side]
            ring.append((half * x, half * y, height + lift * u**4))
    return ring


def radial(height, radius, lobes=0, depth=0, squash=1, offset=0):
    ring = []
    for index in range(64):
        angle = index * 2 * pi / 64
        r = radius + depth * cos(lobes * angle)
        ring.append((offset + r * cos(angle), r * squash * sin(angle), height))
    return ring


def loft(name, rings, tone, material):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for row in range(len(rings) - 1):
        for index in range(count):
            a = row * count + index
            b = row * count + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        mottling = 1 + 0.20 * noise(vertex.co * 8) + 0.08 * noise(vertex.co * 52)
        color.color = tuple(channel * mottling for channel in tone) + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)


def build(material):
    masonry = (
        ("Ground slab", (0.32, 0.30, 0.28),
         [(0, 1.82), (0.034, 1.86), (0.18, 1.86), (0.218, 1.78)]),
        ("Lower pedestal", (0.32, 0.31, 0.29),
         [(0.218, 1.35), (0.247, 1.38), (0.535, 1.34), (0.56, 1.30)]),
        ("Lower cap", (0.33, 0.30, 0.29),
         [(0.56, 1.40), (0.603, 1.54), (0.714, 1.53), (0.747, 1.46)]),
        ("Upper pedestal", (0.43, 0.42, 0.39),
         [(0.747, 1.21), (0.773, 1.25), (1.205, 1.26), (1.231, 1.22)]),
        ("Upper cap and underside molding", (0.35, 0.32, 0.31),
         [(1.231, 1.29), (1.271, 1.34), (1.271, 1.50), (1.302, 1.55),
          (1.414, 1.54), (1.444, 1.47)]),
        ("First body", (0.43, 0.42, 0.40),
         [(1.56, 0.84), (1.58, 0.88), (2.182, 0.86), (2.205, 0.82)]),
        ("Second body", (0.39, 0.38, 0.36),
         [(2.51, 0.63), (2.527, 0.65), (2.702, 0.62), (2.72, 0.61)]),
        ("Third body", (0.38, 0.37, 0.34),
         [(3.00, 0.51), (3.019, 0.53), (3.153, 0.51), (3.17, 0.48)]),
        ("Crown plinth", (0.33, 0.31, 0.29),
         [(3.43, 0.43), (3.456, 0.51), (3.51, 0.49), (3.53, 0.43)]),
    )
    for name, tone, profile in masonry:
        loft(name, [square(*course) for course in profile], tone, material)

    # The carved lotus spreads down onto the capstone. Petal count and relief are simplified.
    lotus = [radial(z, radius, 8, relief) for z, radius, relief in (
        (1.444, 0.58, 0.034), (1.463, 0.572, 0.028),
        (1.496, 0.538, 0.019), (1.542, 0.498, 0.011), (1.56, 0.474, 0.004),
    )]
    loft("Downturned lotus seat", lotus, (0.36, 0.33, 0.32), material)

    for index, (base, soffits, span, top, seat) in enumerate(ROOFS, 1):
        profile = []
        for step, width in enumerate(soffits):
            bottom = base + step * STEP
            profile.extend((square(bottom, width), square(bottom + STEP, width)))
        eave = base + len(soffits) * STEP
        profile.extend((
            square(eave, span - 0.14, 0.020),
            square(eave + 0.044, span, 0.069),
            square(eave + 0.086, span - 0.021, 0.071),
            square(eave + 0.104, span - 0.092, 0.057),
            square(top - 0.029, seat + 0.16, 0.006),
            square(top - 0.017, seat + 0.041),
            square(top, seat),
        ))
        loft(f"Roof {index}", profile, (0.36, 0.34, 0.31), material)

    bowl = [radial(z, r, 5, relief, 0.87) for z, r, relief in (
        (3.53, 0.165, 0.008), (3.551, 0.194, 0.012),
        (3.580, 0.181, 0.014), (3.594, 0.130, 0.011),
    )]
    flower = [radial(z, r, 5, relief, 0.82, offset) for z, r, relief, offset in (
        (3.594, 0.137, 0.012, 0.004), (3.615, 0.177, 0.020, 0.006),
        (3.650, 0.163, 0.016, -0.006), (3.682, 0.117, 0.014, -0.019),
        (3.70, 0.053, 0.008, -0.024),
    )]
    loft("Crown bowl", bowl, (0.38, 0.35, 0.32), material)
    loft("Crown flower", flower, (0.35, 0.32, 0.29), material)


def verify(scene):
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, (low, high) in enumerate(((-0.93, 0.93), (-0.93, 0.93), (0, 3.70))):
        assert abs(min(v[axis] for v in vertices) - low) < 0.001
        assert abs(max(v[axis] for v in vertices) - high) < 0.001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def cast(start, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector(start), Vector(direction))
        assert hit, start
        return point

    for base, soffits, span, _, _ in ROOFS:
        for face in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            outward = Vector((*face, 0))
            tangent = Vector((-outward.y, outward.x, 0))
            for step, width in enumerate(soffits):
                start = 2 * outward + Vector((0, 0, base + (step + 0.5) * STEP))
                assert abs(cast(start, -outward).dot(outward) - width / 2) < 0.001
            z = Vector((0, 0, base + 3 * STEP + 0.066))
            assert cast(2 * outward + z, -outward).dot(outward) > span * 0.48
            hit, point, *_ = scene.ray_cast(depsgraph, 2 * outward + z + tangent * (span * 0.475), -outward)
            assert not hit or point.dot(outward) < span * 0.48

    for angle, radius in ((0, 0.600), (pi / 8, 0.546)):
        outward = Vector((cos(angle), sin(angle), 0))
        point = cast(2 * outward + Vector((0, 0, 1.46)), -outward)
        assert abs(point.dot(outward) - radius) < 0.004
    print("GLB reimport passed: bounds, 36 soffit, 24 eave and two lotus-seat samples.")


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
    scene.render.resolution_x = 660
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (0.42, 0.47, 0.53, 1)
    sky.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 6))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.4)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 560
    light.data.size = 4
    render(scene, "approach", (3.5, -7.0, 2.45), (0, 0, 1.85), 4.22)
    render(scene, "lotus-and-eaves", (-3.6, -4.7, 1.77), (0, 0, 2.04), 1.68)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    surface = nodes["Principled BSDF"]
    surface.inputs["Roughness"].default_value = 0.91
    material.node_tree.links.new(colors.outputs["Color"], surface.inputs["Base Color"])
    build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Ground slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Tapdong-ri pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
