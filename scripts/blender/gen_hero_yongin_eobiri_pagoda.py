"""Build the Eobi-ri pagoda in meters. Pass -- --review for GLB checks and renders."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "yongin-eobiri-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 2.70
BASE_SPAN = 1.94
# Body start, soffit start, roof crest, body half-width, roof half-width.
STORIES = (
    (1.20, 1.63, 1.92, 0.25, 0.46),
    (1.92, 2.08, 2.34, 0.193, 0.365),
    (2.34, 2.46, HEIGHT, 0.16, 0.32),
)
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
EDGE_SAMPLES = (0, 0.09, 0.14, 0.42, 0.47, 0.53, 0.58, 0.86, 0.91)


def soffit(start, body, rim):
    return [(start + i * 0.023, body + 0.013 + i * (rim * 0.82 - body - 0.013) / 3)
            for i in range(4)]


def build():
    vertices = []
    faces = []
    tones = []

    def stone(profile, tone, relief=0, center_pier=False):
        start = len(vertices)
        sides = len(CORNERS) * len(EDGE_SAMPLES)
        for z, half, lift in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for t in EDGE_SAMPLES:
                    inset = relief if 0.14 <= t <= 0.86 else 0
                    if center_pier and 0.47 <= t <= 0.53:
                        inset = 0
                    x = (ax + (bx - ax) * t) * half + inset * (by - ay) / 2
                    y = (ay + (by - ay) * t) * half - inset * (bx - ax) / 2
                    vertices.append((x, y, z + lift * max(0, 1 - 5 * min(t, 1 - t))))
                    tones.append(tone)
        faces.append(tuple(start + i for i in reversed(range(sides))))
        for row in range(len(profile) - 1):
            offset = start + row * sides
            for i in range(sides):
                j = (i + 1) % sides
                faces.append((offset + i, offset + j, offset + j + sides, offset + i + sides))
        end = start + (len(profile) - 1) * sides
        faces.append(tuple(end + i for i in range(sides)))

    stone(((0, 0.955, 0), (0.025, BASE_SPAN / 2, 0), (0.11, 0.95, 0),
           (0.13, 0.92, 0)), 0.31)
    stone(((0.13, 0.72, 0), (0.155, 0.75, 0), (0.38, 0.74, 0)), 0.28, 0.014, True)
    stone(((0.38, 0.74, 0), (0.40, 0.79, 0), (0.49, 0.78, 0),
           (0.52, 0.61, 0), (0.54, 0.57, 0)), 0.34)
    stone(((0.54, 0.49, 0), (0.99, 0.48, 0)), 0.33, 0.013, True)
    stone(((0.99, 0.49, 0), (1.012, 0.62, 0), (1.083, 0.62, 0),
           (1.10, 0.59, 0)), 0.32)
    # Separate beveled bearing stone, with recessed contacts above and below.
    stone(((1.10, 0.264, 0), (1.122, 0.295, 0), (1.15, 0.302, 0),
           (1.181, 0.276, 0), (1.20, 0.251, 0)), 0.39)

    for floor, (low, start, top, body, rim) in enumerate(STORIES):
        stone(((low, body, 0), (start, body * 0.988, 0)), 0.34 - floor * 0.018, 0.010)
        profile = []
        for z, half in soffit(start, body, rim):
            profile.extend(((z, half, 0), (z + 0.023, half, 0)))
        profile.extend((
            (start + 0.092, rim * 0.91, 0.006),
            (start + 0.099, rim * 0.93, 0.010),
            (start + 0.093, rim * 0.945, 0.010),
            (start + 0.101, rim * 0.960, 0.017),
            (start + 0.114, rim, 0.028),
            (start + 0.152, rim * 0.99, 0.028),
            (start + 0.168, rim * 0.84, 0.015),
            (start + 0.19, rim * 0.69, 0.006),
            (top - 0.042, rim * 0.51, 0),
            (top - 0.027, rim * 0.47, 0),
            (top, rim * 0.45, 0),
        ))
        stone(profile, 0.30 + floor * 0.013)

    mesh = bpy.data.meshes.new("Eobi-ri masonry")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, point, tone in zip(color.data, vertices, tones):
        value = tone + 0.055 * noise.fractal(Vector(point) * 18, 1.0, 2.0, 3)
        datum.color = (value * 1.07, value * 1.02, value * 0.88, 1)
    mesh.color_attributes.active_color = color
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    surface = nodes.get("Principled BSDF")
    surface.inputs["Roughness"].default_value = 0.93
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], surface.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Eobi-ri pagoda", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate((
        (-BASE_SPAN / 2, BASE_SPAN / 2), (-BASE_SPAN / 2, BASE_SPAN / 2), (0, HEIGHT),
    )):
        assert abs(min(point[axis] for point in points) - low) < 1e-5
        assert abs(max(point[axis] for point in points) - high) < 1e-5

    # Check all four faces for the bearing stone's two recessed contacts
    # and protruding middle, then check each of the four treads per roof.
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        for z, radius in ((1.10, 0.264), (1.15, 0.302), (1.20, 0.251)):
            sample_z = z + (0.0001 if z == 1.10 else -0.0001)
            hit, point, *_ = scene.ray_cast(graph, (dx, dy, sample_z), (-dx, -dy, 0))
            assert hit and abs(point.x * dx + point.y * dy - radius) < 0.001
        for _, start, _, body, rim in STORIES:
            previous = body
            for z, edge in soffit(start, body, rim):
                radius = (previous + edge) / 2
                hit, point, *_ = scene.ray_cast(
                    graph, (dx * radius, dy * radius, start - 0.01), (0, 0, 1))
                assert hit and abs(point.z - z) < 1e-5
                previous = edge
    print("Verified centered bounds, bearing stone profile on four faces and 48 soffit hits.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.73, 0.81, 0.95, 1)
    sky.inputs[1].default_value = 0.65
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.005))
    bpy.ops.object.light_add(type="SUN", rotation=(0.52, -0.71, -0.48))
    bpy.context.object.data.energy = 2.0
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("approach", (0.18, -5.9, 1.5), (0, 0, 1.33), 51),
        ("bearing-and-soffit", (1.35, -2.7, 0.93), (0, 0, 1.46), 61),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
