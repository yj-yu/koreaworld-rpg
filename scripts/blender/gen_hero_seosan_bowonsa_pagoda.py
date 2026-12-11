"""Build the Bowonsa pagoda GLB. Add -- --render to render the reimported export."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
NAME = "seosan-bowonsa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def material(name, color):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Roughness"].default_value = 0.86
    return result


def stone_profile(name, rings, stone):
    """Loft square sections with optional corner rise in each section."""
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    steps = 8 if any(rise for _, _, rise in rings) else 1
    vertices = []
    for height, width, rise in rings:
        for index, start in enumerate(corners):
            end = corners[(index + 1) % 4]
            for step in range(steps):
                t = step / steps
                x, y = (a + (b - a) * t for a, b in zip(start, end))
                vertices.append((x * width / 2, y * width / 2,
                                 height + rise * (2 * t - 1) ** 4))
    stride = 4 * steps
    last = (len(rings) - 1) * stride
    faces = [tuple(reversed(range(stride))), tuple(range(last, last + stride))]
    for lower in range(0, last, stride):
        for i in range(stride):
            a, b = lower + i, lower + (i + 1) % stride
            faces.append((a, b, b + stride, a + stride))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(stone)
    return obj


def incise_first_story(body):
    # Proportions from the four 2016 elevations. Fit them to the existing
    # first-story stone. Width and depth of the weathered cuts are estimates.
    for side, half_width in enumerate((0.20, 0.17, 0.18, 0.19)):
        angle = side * math.pi / 2
        vertices = []
        for inset, depth in ((0, -0.05), (0, 0.016), (0.019, 0.016), (0.019, -0.05)):
            for x, z in ((-half_width + inset, 2.28 + inset),
                         (half_width - inset, 2.28 + inset),
                         (half_width - inset, 3.01 - inset),
                         (-half_width + inset, 3.01 - inset)):
                y = depth - first_story_face(z)
                vertices.append((x * math.cos(angle) - y * math.sin(angle),
                                 x * math.sin(angle) + y * math.cos(angle), z))
        faces = []
        for ring in range(4):
            for edge in range(4):
                next_ring, next_edge = (ring + 1) % 4, (edge + 1) % 4
                faces.append((ring * 4 + edge, next_ring * 4 + edge,
                              next_ring * 4 + next_edge, ring * 4 + next_edge))
        mesh = bpy.data.meshes.new("Door groove cutter")
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        cutter = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(cutter)
        cut(body, cutter)

        # The elevations show small clusters near the upper middle. The
        # surviving sockets have irregular edges and incomplete depth evidence.
        sockets = [(-0.047, 2.86), (0.043, 2.86), (-0.008, 2.74)]
        if side in (1, 3):
            sockets.append((0.066, 2.75))
        for x, z in sockets:
            y = 0.008 - first_story_face(z)
            bpy.ops.mesh.primitive_cube_add(size=1, location=(
                x * math.cos(angle) - y * math.sin(angle),
                x * math.sin(angle) + y * math.cos(angle), z))
            cutter = bpy.context.object
            cutter.rotation_euler.z = angle
            cutter.scale = (0.025, 0.076, 0.033)
            cut(body, cutter)


def first_story_face(z):
    # Half-width of the tapered story at height z.
    return 0.60 - 0.024 * (z - 2.24) / (3.205 - 2.24)


def cut(body, cutter):
    modifier = body.modifiers.new("Carve stone", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.solver = "EXACT"
    modifier.object = cutter
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def relief(name, side, face, across, height, size, stone):
    # Flattened solid contours give the eroded carvings a shallow stone relief.
    angle = side * math.pi / 2
    size = (size[0], size[1] * 0.56, size[2])
    x = across * math.cos(angle) + face * math.sin(angle)
    y = across * math.sin(angle) - face * math.cos(angle)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=(x, y, height))
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler.z = angle
    obj.scale = size
    obj.data.materials.append(stone)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def build():
    granite = material("Weathered granite", (0.40, 0.36, 0.30))
    iron = material("Dark iron", (0.13, 0.095, 0.072))
    stone_profile("Lower stylobate and cap", [
        (0, 3.60, 0), (0.18, 3.57, 0), (0.22, 3.23, 0),
        (0.48, 3.23, 0), (0.50, 3.60, 0), (0.65, 3.60, 0),
        (0.73, 3.35, 0),
    ], granite)
    stone_profile("Upper stylobate", [
        (0.72, 2.66, 0), (1.81, 2.64, 0), (1.85, 2.79, 0),
        (1.90, 2.83, 0), (2.02, 2.83, 0), (2.04, 2.72, 0),
    ], granite)

    for side in range(4):
        for offset in (-0.59, 0.59):
            for dx, z, radius in (
                (-0.08, 1.19, (0.19, 0.035, 0.27)),
                (-0.04, 1.58, (0.09, 0.049, 0.11)),
                (0.02, 1.52, (0.16, 0.025, 0.19)),
                (0.07, 0.96, (0.19, 0.029, 0.11)),
            ):
                relief("Upper guardian relief", side, 1.32, offset + dx, z, radius, granite)
        for dx, z, radius in (
            (-0.08, 0.34, (0.23, 0.033, 0.10)),
            (0.12, 0.39, (0.10, 0.042, 0.081)),
            (0.17, 0.285, (0.095, 0.029, 0.042)),
            (-0.18, 0.27, (0.075, 0.026, 0.040)),
        ):
            relief("Lower lion relief", side, 1.61, dx, z, radius, granite)

    stone_profile("First body bedding", [(2.04, 1.50, 0), (2.18, 1.56, 0),
                                       (2.25, 1.43, 0)], granite)
    # Estimated from facade proportions. Each wide eave has stepped corbels
    # below a thin lip, with lift restricted to the outer corners.
    courses = [
        (2.25, 3.19, 1.20, 2.19, 0.39),
        (3.58, 3.98, 0.98, 1.96, 0.32),
        (4.30, 4.70, 0.84, 1.78, 0.28),
        (4.98, 5.36, 0.72, 1.55, 0.26),
        (5.62, 5.94, 0.59, 1.38, 0.23),
    ]
    for tier, (base, eave, body, width, depth) in enumerate(courses, 1):
        story = stone_profile(f"Story {tier} body", [(base - 0.01, body, 0),
                                                     (eave + 0.015, body * 0.96, 0)], granite)
        if tier == 1:
            incise_first_story(story)
        stone_profile(f"Story {tier} roof stone", [
            (eave, body + 0.12, 0),
            (eave + 0.04, body + 0.12, 0),
            (eave + 0.04, body + 0.25, 0),
            (eave + 0.08, body + 0.25, 0),
            (eave + 0.08, body + 0.39, 0),
            (eave + depth * 0.36, width * 0.91, 0.04),
            (eave + depth * 0.52, width, 0.08),
            (eave + depth * 0.60, width, 0.09),
            (eave + depth * 0.79, width * 0.72, 0.03),
            (eave + depth, body * 0.88, 0),
        ], granite)
    stone_profile("Square finial seat", [
        (6.16, 0.42, 0), (6.23, 0.45, 0), (6.28, 0.43, 0),
        (6.39, 0.44, 0), (6.43, 0.53, 0), (6.48, 0.53, 0),
    ], granite)
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.021, radius2=0.004,
                                   depth=2.025, location=(0, 0, 7.4875))
    rod = bpy.context.object
    rod.name = "Exposed iron finial rod"
    rod.data.materials.append(iron)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = rod
    bpy.ops.object.join()
    rod.name = "Bowonsa five-story stone pagoda"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    ground = material("Neutral ground", (0.20, 0.22, 0.19))
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.68, -0.45))
    bpy.context.object.data.energy = 2.3
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Overcast fill")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.65, 0.72, 0.83, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.48
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    scene.render.resolution_percentage = 100
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 53
    for label, location, target, resolution in (
        ("revision-approach", (4.6, -16.8, 2.45), (0, 0, 4.2), (680, 900)),
        ("revision-door-oblique", (2.4, -4.3, 1.75), (0, -0.1, 2.72), (1000, 700)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--" in sys.argv and "--render" in sys.argv[sys.argv.index("--") + 1:]:
        render()
