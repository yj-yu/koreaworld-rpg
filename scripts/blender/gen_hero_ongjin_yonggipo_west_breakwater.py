"""Build the Baengnyeongdo west breakwater light and optionally review its GLB."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "ongjin-yonggipo-west-breakwater"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SEGMENTS = 64


def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return mat


def round_profile(name, profile, mat, closed=False):
    """Revolve (radius, elevation) points with smooth walls and flat end caps."""
    vertices = [
        (radius * math.cos(angle), radius * math.sin(angle), height)
        for radius, height in profile
        for angle in (math.tau * i / SEGMENTS for i in range(SEGMENTS))
    ]
    faces = []
    for row in range(len(profile) if closed else len(profile) - 1):
        start = row * SEGMENTS
        end = ((row + 1) % len(profile)) * SEGMENTS
        for i in range(SEGMENTS):
            j = (i + 1) % SEGMENTS
            faces.append((start + i, start + j, end + j, end + i))
    side_count = len(faces)
    if not closed:
        faces.extend([
            tuple(reversed(range(SEGMENTS))),
            tuple(range(len(vertices) - SEGMENTS, len(vertices))),
        ])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    for face in mesh.polygons[:side_count]:
        face.use_smooth = True
    return obj


def box(name, center, dimensions, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    concrete = material("painted concrete", (0.83, 0.81, 0.73), 0.82)
    metal = material("weathered railing", (0.15, 0.16, 0.15), 0.43, 0.72)
    housing = material("equipment housing", (0.055, 0.07, 0.075), 0.53, 0.28)
    optic = material("signal optic", (0.11, 0.23, 0.19), 0.29, 0.15)

    tower = round_profile("concrete shaft and corbelled gallery", [
        (1.39, 0), (1.41, 0.03), (1.41, 0.35), (1.37, 0.40),
        (1.19, 0.42), (1.17, 0.46), (1.17, 7.22), (1.20, 7.31),
        (1.28, 7.38), (1.37, 7.44), (1.43, 7.53), (1.56, 7.57),
        (1.64, 7.64), (1.67, 7.70), (1.67, 7.91), (1.63, 7.98),
    ], concrete)
    # West is unspecified in the model. +Z in the GLB is the pier approach.
    box("service door frame", (-1.11, 0, 1.36), (0.22, 0.72, 1.89), concrete)
    box("service door", (-1.226, 0, 1.36), (0.035, 0.56, 1.74), metal)
    box("upper wall fixture", (-1.17, 0, 6.89), (0.15, 0.24, 0.36), housing)

    rail_radius = 1.49
    for name, height in [("gallery handrail", 8.9), ("lower rail", 8.29)]:
        round_profile(name, [
            (rail_radius - 0.026, height - 0.022),
            (rail_radius + 0.026, height - 0.022),
            (rail_radius + 0.026, height + 0.022),
            (rail_radius - 0.026, height + 0.022),
        ], metal, closed=True)
    for index in range(32):
        angle = math.tau * index / 32
        width = 0.046 if index % 4 == 0 else 0.029
        post = box("gallery baluster", (
            rail_radius * math.cos(angle), rail_radius * math.sin(angle), 8.44,
        ), (0.046, width, 0.92), metal)
        post.rotation_euler.z = angle

    box("gallery cabinet", (0.65, 0.17, 8.39), (0.35, 0.46, 0.82), housing)
    round_profile("light pedestal", [(0.13, 7.98), (0.13, 8.70)], housing)
    round_profile("navigation optic", [(0.16, 8.70), (0.16, 8.95)], optic)
    round_profile("light cap", [(0.17, 8.95), (0.17, 9.00)], housing)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_texcoords=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    vertices = [
        obj.matrix_world @ vertex.co
        for obj in scene.objects if obj.type == "MESH"
        for vertex in obj.data.vertices
    ]
    assert abs(min(v.z for v in vertices)) < 0.001
    assert abs(max(v.z for v in vertices) - 9.0) < 0.001
    assert abs(max(v.x for v in vertices) - 1.67) < 0.001
    assert abs(min(v.x for v in vertices) + 1.67) < 0.001
    # Confirm the projecting gallery and narrower round shaft on eight radii.
    for index in range(8):
        angle = math.tau * index / 8
        direction = Vector((math.cos(angle), math.sin(angle), 0))
        for height, radius in [(0.18, 1.41), (4, 1.17), (7.8, 1.67)]:
            start = 3 * direction + Vector((0, 0, height))
            hit, point, *_ = scene.ray_cast(depsgraph, start, -direction)
            assert hit and abs(point.xy.length - radius) < 0.005
    # The front baluster hits at mid-height, the neighboring bay is open,
    # and the same bay hits the continuous handrail at its top.
    for angle, height, should_hit in [
        (-math.pi / 2, 8.56, True),
        (-math.pi / 2 + math.pi / 32, 8.56, False),
        (-math.pi / 2 + math.pi / 32, 8.90, True),
    ]:
        direction = Vector((math.cos(angle), math.sin(angle), 0))
        start = 2 * direction + Vector((0, 0, height))
        hit, *_ = scene.ray_cast(depsgraph, start, -direction, distance=0.65)
        assert hit == should_hit

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.36, 0.44, 0.57, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-0.6, 1, -1.3)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.0
    sun.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.context.object.data.materials.append(material("review ground", (0.19, 0.21, 0.22), 0.88))
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens, width, height in [
        ("pier-approach", (3.1, -18.0, 1.65), (0, 0, 4.42), 39, 720, 900),
        ("gallery-oblique", (4.6, -8.3, 6.1), (0, 0, 7.82), 69, 880, 660),
    ]:
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)
    print("Reimport verified: height, gallery span, 24 profile and 3 railing probes.")


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
