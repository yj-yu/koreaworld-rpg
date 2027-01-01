"""Build the restored Jung-ri pagoda. Pass -- --review to render the GLB."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "icheon-jungri-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 4.55
FACE_NORMALS = ((1, 0), (0, 1), (-1, 0), (0, -1))
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))

# Soffit base, roof top, inner soffit span, rim span, seat span, steps.
ROOFS = (
    (2.56, 3.19, 1.05, 1.77, 0.92, 5),
    (3.49, 3.99, 0.84, 1.49, 0.76, 5),
    (4.24, HEIGHT, 0.73, 1.22, 0.48, 4),
)


def soffit(bottom, top, inner, rim, steps):
    height = (top - bottom) * 0.48 / steps
    return [(bottom + i * height, inner + (rim * 0.91 - inner) * i / (steps - 1), height)
            for i in range(steps)]


def build():
    vertices, faces, colors = [], [], []

    def stone(profile, tone, center=(0, 0), aspect=(1, 1), pilaster=0):
        # Each row is a height, span and corner rise. Extra samples keep
        # the treads level at mid-face and resolve shallow corner pilasters.
        samples = (0, 0.06, 0.11, 0.13, 0.25, 0.5, 0.75, 0.87, 0.89, 0.94)
        sides = len(samples) * 4
        start = len(vertices)
        for z, span, rise in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for t in samples:
                    recess = pilaster if 0.13 <= t <= 0.87 else 0
                    x = (ax + (bx - ax) * t) * span * aspect[0] / 2
                    y = (ay + (by - ay) * t) * span * aspect[1] / 2
                    point = Vector((center[0] + x + recess * (by - ay) / 2,
                                    center[1] + y - recess * (bx - ax) / 2,
                                    z + rise * abs(2 * t - 1) ** 4))
                    grain = noise.fractal(point * 11, 1.15, 2.1, 3)
                    shade = tone + 0.09 * grain
                    vertices.append(tuple(point))
                    colors.append((shade * 1.09, shade * 1.02, shade * 0.90, 1))
        faces.append(tuple(reversed(range(start, start + sides))))
        for row in range(len(profile) - 1):
            lower = start + row * sides
            for i in range(sides):
                j = (i + 1) % sides
                faces.append((lower + i, lower + j,
                              lower + sides + j, lower + sides + i))
        end = start + (len(profile) - 1) * sides
        faces.append(tuple(range(end, end + sides)))

    for side in (-1, 1):
        stone(((0, 2.02, 0), (0.145, 2.02, 0), (0.175, 1.97, 0)),
              0.31, center=(side * 0.5075, 0), aspect=(0.5, 1))
    stone(((0.175, 1.66, 0), (0.231, 1.66, 0), (0.29, 1.50, 0),
           (0.31, 1.35, 0)), 0.33)
    stone(((0.31, 1.37, 0), (0.33, 1.37, 0), (1.15, 1.35, 0),
           (1.17, 1.33, 0)), 0.36, pilaster=0.022)
    stone(((1.17, 1.43, 0), (1.22, 1.43, 0), (1.24, 1.69, 0),
           (1.29, 1.91, 0), (1.39, 1.96, 0), (1.43, 1.92, 0),
           (1.43, 1.22, 0), (1.46, 1.18, 0), (1.51, 1.17, 0),
           (1.55, 1.10, 0), (1.58, 1.08, 0)), 0.36)

    for low, high, span, tone in ((1.58, 2.56, 1.06, 0.36), (3.19, 3.49, 0.85, 0.43),
                                  (3.99, 4.24, 0.73, 0.45)):
        stone(((low, span - 0.02, 0), (low + 0.022, span, 0),
               (high - 0.018, span - 0.01, 0), (high, span - 0.03, 0)),
              tone, pilaster=0.016)

    for bottom, top, inner, rim, seat, steps in ROOFS:
        profile = []
        for z, span, height in soffit(bottom, top, inner, rim, steps):
            profile.extend(((z, span, 0), (z + height, span, 0)))
        edge = bottom + (top - bottom) * 0.51
        lift = min(0.067, (top - bottom) * 0.12)
        profile.extend(((edge, rim - 0.024, lift * 0.65),
                        (edge + (top - bottom) * 0.06, rim, lift),
                        (edge + (top - bottom) * 0.14, rim - 0.016, lift),
                        (top - (top - bottom) * 0.21, rim * 0.80, lift * 0.42),
                        (top - 0.019, seat + 0.05, 0),
                        (top, seat, 0)))
        stone(profile, 0.34)

    mesh = bpy.data.meshes.new("Jung-ri granite courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.94
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Jung-ri pagoda", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate(((-1.0125, 1.0125), (-1.01, 1.01), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < 1e-5
        assert abs(max(p[axis] for p in points) - high) < 1e-5

    # Shoot up between each successive pair of spans, outside the body and
    # above the roof below. Test the exported treads at all four mid-faces.
    for roof in ROOFS:
        bottom, top, inner, rim, _, steps = roof
        treads = soffit(bottom, top, inner, rim, steps)
        for previous, current in zip(treads, treads[1:]):
            z, span, _ = current
            radius = (span + previous[1]) / 4
            for normal_x, normal_y in FACE_NORMALS:
                hit, point, *_ = scene.ray_cast(
                    graph, (normal_x * radius, normal_y * radius, bottom - 0.025),
                    (0, 0, 1), distance=z - bottom + 0.05)
                assert hit and abs(point.z - z) < 1e-5, (steps, z, point)
    print("Verified centered bounds and 44 outward soffit treads on the reimported GLB.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.74, 0.81, 0.91, 1)
    background.inputs[1].default_value = 0.65
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.002))
    bpy.ops.object.light_add(type="SUN", rotation=(0.54, -0.61, -0.44))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 850
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for name, position, target, lens in (
        ("approach", (3.25, -7.1, 1.55), (0, 0, 2.25), 50),
        ("soffits", (2.15, -4.5, 1.95), (0, 0, 3.46), 53),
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
