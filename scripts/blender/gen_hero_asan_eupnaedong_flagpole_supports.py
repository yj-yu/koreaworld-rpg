"""Model the Asan stone pair in meters. Pass --review to verify the GLB in Blender."""

from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "asan-eupnaedong-flagpole-supports"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WIDTH, DEPTH, HEIGHT = 0.55, 0.39, 4.10
GAP = 0.86
INNER = GAP / 2


def pillar(side):
    height = HEIGHT if side == -1 else 4.04
    # Local X runs from the inward face toward the rounded outside of the stone.
    # The crown pullback, chamfers and slight asymmetry are visual estimates.
    sections = (
        (0.00, WIDTH, DEPTH, 0.00),
        (0.16, 0.549, 0.388, 0.00),
        (1.15, 0.535, 0.381, 0.008),
        (2.10, 0.525, 0.375, 0.015),
        (3.13, 0.519, 0.365, 0.017),
        (height - 0.31, 0.514, 0.360, 0.019),
        (height - 0.18, 0.477, 0.351, 0.019),
        (height - 0.09, 0.399, 0.340, 0.020),
        (height - 0.03, 0.293, 0.333, 0.021),
        (height, 0.182, 0.323, 0.023),
    )
    vertices = []
    faces = [tuple(reversed(range(8)))]
    for z, width, depth, inset in sections:
        half = depth / 2
        ring = (
            (inset + 0.021, -half), (width - 0.055, -half),
            (width, -half + 0.055), (width, half - 0.053),
            (width - 0.052, half), (inset + 0.019, half),
            (inset, half - 0.021), (inset, -half + 0.022),
        )
        vertices.extend((side * (INNER + x), y, z) for x, y in ring)
    for level in range(len(sections) - 1):
        lower = level * 8
        for edge in range(8):
            next_edge = (edge + 1) % 8
            faces.append((lower + edge, lower + next_edge,
                          lower + 8 + next_edge, lower + 8 + edge))
    faces.append(tuple(range(len(vertices) - 8, len(vertices))))
    if side == -1:
        faces = [tuple(reversed(face)) for face in faces]
    mesh = bpy.data.meshes.new("Granite pillar")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    # Resolve the subtly non-planar shaft faces before cutting the sockets.
    topology = bmesh.new()
    topology.from_mesh(mesh)
    bmesh.ops.triangulate(topology, faces=list(topology.faces))
    topology.to_mesh(mesh)
    topology.free()
    obj = bpy.data.objects.new("West pillar" if side == -1 else "East pillar", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj

    # Each rectangular socket opens through the inward face and the crown.
    cut_socket(obj, side, height, half_width=0.078, depth=0.140, drop=0.175)
    if side == 1:
        cut_socket(obj, side, height, half_width=0.054, depth=0.105, drop=0.088, offset=0.096)

    bevel = obj.modifiers.new("Weathered edges", "BEVEL")
    bevel.width = 0.009
    bevel.segments = 2
    bevel.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    return obj


def cut_socket(obj, side, height, half_width, depth, drop, offset=0):
    start = INNER - 0.10
    stop = INNER + depth
    bottom = height - drop
    top = height + 0.10
    bpy.ops.mesh.primitive_cube_add(
        size=1, location=(side * (start + stop) / 2, offset, (bottom + top) / 2)
    )
    cutter = bpy.context.object
    cutter.dimensions = (stop - start, 2 * half_width, top - bottom)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("Pole socket", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def build():
    west, east = pillar(-1), pillar(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in (west, east):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = west
    bpy.ops.object.join()
    west.name = "Eupnae-dong granite flagpole supports"

    colors = west.data.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    west.data.color_attributes.active_color = colors
    for vertex, color in zip(west.data.vertices, colors.data):
        point = vertex.co
        tone = 0.36 + 0.10 * noise.fractal(point * 3.5, 1.0, 2.0, 3)
        tone -= 0.025 * (1 - min(point.z, 0.6) / 0.6)
        color.color = (tone * 1.04, tone, tone * 0.89, 1)
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    west.data.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        assert hit, (origin, direction)
        return point

    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(point.z for point in points)) < 0.001
    assert abs(max(point.z for point in points) - HEIGHT) < 0.002
    for z in (0.10, 1.60, 3.60, 4.09):
        assert not scene.ray_cast(graph, Vector((0, -2, z)), Vector((0, 1, 0)))[0]

    for side, height in ((-1, HEIGHT), (1, 4.04)):
        near = cast((0, -0.12, height - 0.11), (side, 0, 0))
        socket = cast((0, 0, height - 0.11), (side, 0, 0))
        seat = cast((side * (INNER + 0.075), 0, height + 0.1), (0, 0, -1))
        outer = cast((side * (INNER + 0.46), 0, height + 0.1), (0, 0, -1))
        assert abs(socket.x) > abs(near.x) + 0.10
        assert abs(seat.z - (height - 0.175)) < 0.006
        assert outer.z < height - 0.13
    broken_edge = cast((0, 0.12, 3.995), (1, 0, 0))
    intact_edge = cast((0, -0.12, 3.995), (1, 0, 0))
    assert broken_edge.x > intact_edge.x + 0.06
    print("Verified reimported GLB ground contact, height, open gap, crown curves and sockets.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.59, 0.68, 0.82, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.68, -0.65, -0.43))
    bpy.context.object.data.energy = 2
    bpy.context.object.data.color = (1.0, 0.88, 0.73)
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 650, 800
    views = (
        ("approach", (0.5, -9.5, 1.65), (0, 0, 2.05), 60),
        ("crown-sockets", (1.09, -3.25, 4.75), (0, 0, 3.83), 50),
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
