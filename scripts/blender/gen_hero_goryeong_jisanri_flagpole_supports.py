"""Build the Jisan-ri granite pair. Pass --review to test and render the GLB."""

from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "goryeong-jisanri-flagpole-supports"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
GAP = 0.59
# A-04 ground-line widths and heights, in drawing order. Depth follows A-06.
STONES = ((-1, 0.49, 3.22), (1, 0.51, 3.19))


def solid(name, rings):
    count = len(rings[0])
    faces = [tuple(reversed(range(count)))]
    for start in range(0, (len(rings) - 1) * count, count):
        for edge in range(count):
            following = (edge + 1) % count
            faces.append((start + edge, start + following,
                          start + following + count, start + edge + count))
    faces.append(tuple(range((len(rings) - 1) * count, len(rings) * count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([point for ring in rings for point in ring], [], faces)
    topology = bmesh.new()
    topology.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(topology, faces=list(topology.faces))
    bmesh.ops.triangulate(topology, faces=list(topology.faces))
    topology.to_mesh(mesh)
    topology.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def subtract(stone, cutter):
    bpy.context.view_layer.objects.active = stone
    modifier = stone.modifiers.new(cutter.name, "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def socket(stone, sign, bottom, top, width, depth):
    inner = GAP / 2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(
        sign * (inner + (depth - 0.05) / 2), 0, (top + bottom) / 2))
    cutter = bpy.context.object
    cutter.name = "Rectangular pole socket"
    cutter.dimensions = (depth + 0.05, width, top - bottom)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    subtract(stone, cutter)


def pillar(sign, width, height):
    # Narrow crown rings follow the three outward drops visible in A-04.
    sections = (
        (0, width, 0.680, 0.012),
        (0.12, width - 0.006, 0.660, 0.012),
        (1.04, width - 0.020, 0.624, 0.012),
        (1.07, width - 0.032, 0.622, 0.022),
        (height - 0.36, width - 0.032, 0.590, 0.022),
        (height - 0.33, width - 0.020, 0.588, 0.012),
        (height - 0.24, width - 0.027, 0.580, 0.012),
        (height - 0.16, width - 0.067, 0.570, 0.012),
        (height - 0.09, width - 0.143, 0.565, 0.009),
        (height - 0.04, width - 0.242, 0.560, 0.007),
        (height, 0.120, 0.550, 0.005),
    )
    rings = []
    for z, reach, depth, relief in sections:
        half = depth / 2
        chamfer = min(0.050, reach / 4)
        # The exterior frame and central rib are integral to the stone.
        perimeter = (
            (0, -half + 0.024), (0.024, -half),
            (reach - chamfer, -half), (reach, -half + chamfer),
            (reach, -half + 0.135), (reach - relief, -half + 0.148),
            (reach - relief, -0.097), (reach, -0.09),
            (reach, 0), (reach, 0.09), (reach - relief, 0.097),
            (reach - relief, half - 0.148), (reach, half - 0.135),
            (reach, half - chamfer), (reach - chamfer, half),
            (0.024, half), (0, half - 0.024),
        )
        rings.append([(sign * (GAP / 2 + x), y, z) for x, y in perimeter])

    stone = solid("Granite support", rings)
    socket(stone, sign, height - 0.17, height + 0.06, 0.08, 0.08)
    socket(stone, sign, 0.51, 0.59, 0.06, 0.11)

    # Shallow cusped panel on the two broad faces. Its curvature is estimated.
    outline = (
        (0.108, height - 0.86), (width - 0.112, height - 0.86),
        (width - 0.113, height - 0.43), (width - 0.156, height - 0.36),
        (width - 0.190, height - 0.37), (width / 2, height - 0.306),
        (0.158, height - 0.37), (0.116, height - 0.39),
    )
    for face in (-1, 1):
        rings = [[(sign * (GAP / 2 + x), face * y, z) for x, z in outline]
                 for y in (0.283, 0.39)]
        subtract(stone, solid("Shallow cusped panel", rings))
    return stone


def build():
    stones = [pillar(*spec) for spec in STONES]
    bpy.ops.object.select_all(action="DESELECT")
    for stone in stones:
        stone.select_set(True)
    bpy.context.view_layer.objects.active = stones[0]
    bpy.ops.object.join()
    stone = bpy.context.object
    stone.name = "Jisan-ri granite flagpole supports"

    colors = stone.data.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    stone.data.color_attributes.active_color = colors
    for vertex, entry in zip(stone.data.vertices, colors.data):
        tone = 0.28 + 0.12 * noise.fractal(vertex.co * 5, 1.0, 2.0, 3)
        entry.color = (tone * 1.05, tone, tone * 0.90, 1)
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.94
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    stone.data.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(point.z for point in points)) < 0.001
    assert abs(max(point.x for point in points) - min(point.x for point in points) - 1.59) < 0.001

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        assert hit, (origin, direction)
        return point

    for z in (0.01, 0.55, 1.6, 3.17):
        assert not scene.ray_cast(graph, Vector((0, -2, z)), Vector((0, 1, 0)))[0]
    for sign, width, height in STONES:
        inner = GAP / 2
        assert abs(max(point.z for point in points if sign * point.x > 0) - height) < 0.001
        for z, depth, half_width in ((0.55, 0.11, 0.030), (height - 0.10, 0.08, 0.040)):
            bottom = cast((0, 0, z), (sign, 0, 0))
            jamb = cast((0, half_width + 0.02, z), (sign, 0, 0))
            assert abs(abs(bottom.x) - inner - depth) < 0.001
            assert abs(abs(jamb.x) - inner) < 0.001
        crown = cast((sign * (inner + 0.05), 0.08, height + 0.15), (0, 0, -1))
        shoulder = cast((sign * (inner + width - 0.055), 0.08, height + 0.15), (0, 0, -1))
        assert crown.z - shoulder.z > 0.12
        for face in (-1, 1):
            relief = cast((sign * (inner + width / 2), face, height - 0.55), (0, -face, 0))
            assert abs(abs(relief.y) - 0.283) < 0.001
    print("Verified GLB span, ground contact, separate crown heights, open gap, crown drop, both socket levels and recessed panels.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.58, 0.65, 0.75, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.63, -0.7, -0.37))
    bpy.context.object.data.energy = 2.0
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 650, 800
    views = (
        ("approach", (0.95, -7.9, 1.75), (0, 0, 1.60), 62),
        ("crown-detail", (1.70, -2.9, 3.75), (0, 0, 2.94), 51),
    )
    for name, eye, target, lens in views:
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
