"""Generate the Geumgolsan pagoda. Add -- --review to check and render the GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "jindo-geumgolsan-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 4.50
# Body foot, soffit foot, roof crest, body span, roof span, underside steps.
TIERS = (
    (0.90, 1.98, 2.39, 0.67, 1.50, 5),
    (2.39, 2.61, 3.00, 0.51, 1.28, 5),
    (3.00, 3.18, 3.50, 0.46, 1.08, 4),
    (3.50, 3.67, 3.92, 0.39, 0.91, 5),
    (3.92, 4.07, 4.28, 0.33, 0.64, 3),
)
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
SAMPLES = (0, 0.10, 0.15, 0.34, 0.43, 0.46, 0.5, 0.54, 0.57, 0.66, 0.85, 0.90)


def treads(tier):
    _, foot, crest, body, rim, count = tier
    rise = (crest - foot) * 0.42 / count
    inner = body + 0.07
    return [(foot + i * rise, inner + (rim * 0.80 - inner) * i / (count - 1), rise)
            for i in range(count)]


def build():
    vertices, faces = [], []

    def add_rings(rings):
        start = len(vertices)
        sides = len(rings[0])
        vertices.extend(point for ring in rings for point in ring)
        faces.append(tuple(start + i for i in reversed(range(sides))))
        for row in range(len(rings) - 1):
            offset = start + row * sides
            for i in range(sides):
                j = (i + 1) % sides
                faces.append((offset + i, offset + j, offset + j + sides, offset + i + sides))
        end = start + (len(rings) - 1) * sides
        faces.append(tuple(end + i for i in range(sides)))

    def stone(profile, relief=0, center_pier=False):
        rings = []
        for z, span, corner_rise in profile:
            ring = []
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for t in SAMPLES:
                    recessed = 0.15 <= t <= 0.85 and (not center_pier or abs(t - 0.5) >= 0.069)
                    inset = relief if recessed else 0
                    x = (ax + (bx - ax) * t) * span / 2 + inset * (by - ay) / 2
                    y = (ay + (by - ay) * t) * span / 2 - inset * (bx - ax) / 2
                    # The corner underside is cut on a plane over the end of each edge.
                    lift = corner_rise * max(0, (abs(2 * t - 1) - 0.68) / 0.32)
                    ring.append((x, y, z + lift))
            rings.append(ring)
        add_rings(rings)

    stone(((0, 1.16, 0), (0.70, 1.14, 0)), relief=0.022, center_pier=True)
    stone(((0.70, 1.44, 0), (0.88, 1.46, 0), (0.90, 1.42, 0)))
    for tier in TIERS:
        low, foot, crest, body, rim, _ = tier
        stone(((low, body, 0), (foot, body * 0.97, 0)), relief=min(body * 0.035, 0.021))
        thickness = crest - foot
        profile = []
        for z, span, rise in treads(tier):
            profile.extend(((z, span, 0), (z + rise, span, 0)))
        profile.extend((
            (foot + thickness * 0.43, rim * 0.94, thickness * 0.11),
            (foot + thickness * 0.60, rim, thickness * 0.06),
            (foot + thickness * 0.66, rim * 0.99, thickness * 0.06),
            (foot + thickness * 0.86, rim * 0.72, thickness * 0.02),
            (crest, rim * 0.47, 0),
        ))
        stone(profile)

    rings = []
    for degrees in (0, 18, 36, 54, 72, 86):
        angle = math.radians(degrees)
        z = 4.28 + (HEIGHT - 4.28) * math.sin(angle) / math.sin(math.radians(86))
        radius = 0.121 * math.cos(angle)
        rings.append([(radius * math.cos(i * math.tau / 24),
                       radius * math.sin(i * math.tau / 24), z) for i in range(24)])
    add_rings(rings)

    mesh = bpy.data.meshes.new("Geumgolsan stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, point in zip(color.data, vertices):
        grain = noise.fractal(Vector(point) * 9, 1.1, 2.1, 3)
        tone = 0.34 + 0.075 * grain
        datum.color = (tone * 1.17, tone * 1.04, tone * 0.85, 1)
    mesh.color_attributes.active_color = color
    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    surface = nodes.get("Principled BSDF")
    surface.inputs["Roughness"].default_value = 0.94
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], surface.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Geumgolsan pagoda", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (lo, hi) in enumerate(((-0.75, 0.75), (-0.75, 0.75), (0, HEIGHT))):
        assert abs(min(point[axis] for point in points) - lo) < 1e-5
        assert abs(max(point[axis] for point in points) - hi) < 1e-5

    # Probe the exposed part of every tread. Rays begin below each roof
    # and outside the body so the expected first hit is the tread itself.
    hits = 0
    for tier in TIERS:
        _, foot, crest, body, rim, count = tier
        previous = body
        for z, span, _ in treads(tier):
            radius = (span + previous) / 4
            for x, y in ((radius, 0), (-radius, 0), (0, radius), (0, -radius)):
                hit, point, *_ = scene.ray_cast(
                    graph, (x, y, foot - 0.02), (0, 0, 1), distance=crest - foot)
                assert hit and abs(point.z - z) < 1e-5, (count, z, point)
                hits += 1
            previous = span
        # Near the eave, the underside rises from the face center to the corner.
        radius = rim * 0.486
        center_hit, center, *_ = scene.ray_cast(graph, (radius, 0, foot), (0, 0, 1))
        corner_hit, corner, *_ = scene.ray_cast(graph, (radius, radius, foot), (0, 0, 1))
        assert center_hit and corner_hit and corner.z > center.z + 0.01
    print(f"Verified centered bounds, {hits} soffit hits and five clipped eave corners.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.73, 0.81, 0.95, 1)
    sky.inputs[1].default_value = 0.7
    bpy.ops.mesh.primitive_plane_add(size=150, location=(0, 0, -0.004))
    bpy.ops.object.light_add(type="SUN", rotation=(0.50, -0.58, -0.4))
    bpy.context.object.data.energy = 2.1
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 620
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for name, position, target, lens in (
        ("approach", (0.72, -7.6, 1.55), (0, 0, 2.27), 49),
        ("soffits", (2.8, -4.9, 1.73), (0, 0, 3.23), 57),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
