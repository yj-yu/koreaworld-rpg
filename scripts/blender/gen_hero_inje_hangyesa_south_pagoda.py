"""Build the Hangyesa south pagoda in meters. Pass -- --review for reimport checks and renders."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "inje-hangyesa-south-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 3.32
FOOTING = 2.28
# Roof seat elevations and spans are estimated. The 5/5/4 courses are documented.
ROOFS = (
    (1.955, 5, 0.69, 1.14, 2.23, 0.62),
    (2.433, 5, 0.57, 0.97, 2.70, 0.49),
    (2.856, 4, 0.49, 0.87, 3.11, 0.34),
)
STEP = 0.023
TREAD = 0.047


def square(height, width, lift=0, segments=16, clip=0.018, relief=None):
    half = width / 2
    ring = []
    for side in range(4):
        for index in range(segments):
            u = 2 * index / segments - 1
            edge = 1 - max(0, abs(u) - 0.9) * 10 * clip
            a, b = u * edge, edge
            if relief:
                b -= 2 * relief(u, height) / width
            x, y = ((a, -b), (b, a), (-a, b), (-b, -a))[side]
            ring.append((half * x, half * y, height + lift * u**4))
    return ring


def radial(height, radius):
    return [(radius * cos(angle), radius * sin(angle), height)
            for angle in (index * 2 * pi / 32 for index in range(32))]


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


def carved_panel(u, height):
    """Three shallow blind arches across each lower pedestal face."""
    distance = min(abs(u - center) for center in (-0.54, 0, 0.54)) / 0.20
    arch_top = 0.37 + 0.070 * max(0, 1 - distance**2)
    return 0.016 * max(0, min(1, (1 - distance) * 5,
                              (height - 0.228) / 0.022, (arch_top - height) / 0.022))


def pilasters(u, central=False):
    if abs(u) >= 0.83 or (central and abs(u) <= 0.065):
        return 0
    return 0.017


def build(material):
    granite = (0.39, 0.37, 0.33)
    weathered = (0.28, 0.28, 0.25)
    profiles = (
        ("Footing", [(0, 2.19), (0.035, FOOTING), (0.127, 2.23), (0.158, 2.14)], weathered),
        ("Lower pedestal footing", [(0.158, 2.11), (0.205, 2.10), (0.22, 2.02)], granite),
        ("Lower cover", [(0.454, 2.10), (0.49, 2.20), (0.55, 2.17),
                         (0.62, 1.96), (0.65, 1.59), (0.67, 1.55)], weathered),
        ("Upper cover", [(1.294, 1.40), (1.322, 1.45), (1.322, 1.55),
                         (1.367, 1.57), (1.41, 1.49), (1.439, 1.16),
                         (1.458, 0.92), (1.478, 0.85)], weathered),
    )
    for name, profile, tone in profiles:
        loft(name, [square(*course) for course in profile], tone, material)

    lower = [square(0.22 + row * 0.234 / 16, 1.96, segments=24, relief=carved_panel)
             for row in range(17)]
    loft("Lower pedestal with blind arches", lower, granite, material)

    def body(name, bottom, top, width, central=False):
        def relief(u, height):
            return pilasters(u, central) * min(1, (height - bottom) / 0.014,
                                               (top - height) / 0.014)

        profile = ((bottom, width - 0.025), (bottom + 0.016, width),
                   (top - 0.016, width), (top, width - 0.025))
        loft(name, [square(*course, relief=relief) for course in profile], granite, material)

    body("Upper pedestal with center and corner pilasters", 0.67, 1.294, 1.40, True)
    body("First body", 1.478, ROOFS[0][0], 0.78)
    body("Second body", ROOFS[0][4], ROOFS[1][0], 0.59)
    body("Third body", ROOFS[1][4], ROOFS[2][0], 0.47)

    for index, (base, count, first_width, span, top, seat) in enumerate(ROOFS, 1):
        rings = []
        for step in range(count):
            bottom = base + step * STEP
            width = first_width + step * TREAD
            rings.extend((square(bottom, width), square(bottom + STEP, width)))
        eave = base + count * STEP
        rings.extend((
            square(eave, span - 0.13, 0.019),
            square(eave + 0.043, span, 0.045),
            square(eave + 0.070, span - 0.022, 0.047),
            square(top - 0.038, seat + 0.085),
            square(top - 0.022, seat + 0.085),
            square(top - 0.022, seat),
            square(top, seat),
        ))
        loft(f"Roof {index}", rings, weathered, material)

    finial = [(3.11, 0.055), (3.136, 0.072), (3.174, 0.103),
              (3.225, 0.107), (3.273, 0.085), (3.309, 0.048), (HEIGHT, 0.014)]
    loft("Restored rounded finial", [radial(*course) for course in finial],
         (0.29, 0.30, 0.25), material)


def verify(scene):
    obj, = (obj for obj in scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    half = FOOTING / 2
    for axis, (low, high) in enumerate(((-half, half), (-half, half), (0, HEIGHT))):
        assert abs(min(v[axis] for v in vertices) - low) < 0.001
        assert abs(max(v[axis] for v in vertices) - high) < 0.001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def width_at(outward, z, offset=0):
        tangent = Vector((-outward.y, outward.x, 0))
        start = 2 * outward + offset * tangent + Vector((0, 0, z))
        hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
        assert hit, (z, offset)
        return point.dot(outward)

    for x, y in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        outward = Vector((x, y, 0))
        for (base, _, first_width, span, _, _), count in zip(ROOFS, (5, 5, 4)):
            for step in range(count):
                expected = (first_width + step * TREAD) / 2
                assert abs(width_at(outward, base + (step + 0.5) * STEP) - expected) < 0.001
            assert abs(width_at(outward, base + count * STEP + 0.044) - span / 2) < 0.002
        for offset in (-0.53, 0, 0.53):
            assert width_at(outward, 0.32, offset) < 0.968
        for offset in (-0.27, 0.27):
            assert width_at(outward, 0.32, offset) > 0.978
    print("GLB reimport passed: bounds, 56 soffit and 12 eave samples, 20 lower-pedestal samples.")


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
    render(scene, "approach", (3.9, -7.0, 2.46), (0, 0, 1.66), 4.02)
    render(scene, "soffits", (-2.7, -5.2, 1.26), (0, 0, 2.54), 1.90)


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
    bpy.context.view_layer.objects.active = bpy.data.objects["Footing"]
    bpy.ops.object.join()
    bpy.context.object.name = "Hangyesa south pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
