"""Build the western Mireuksa support pair. Use --review for export checks and renders."""

import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "iksan-mireuksa-west-flagpole-supports"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_GAP = 0.25
SHAFT_BASE = 0.69
SHAFT_HEIGHT = 3.95
EDGE_BAND_FRACTION = 0.25
EDGE_RELIEF = 0.012


def loft(name, rings):
    size = len(rings[0])
    faces = [tuple(reversed(range(size)))]
    for offset in range(0, (len(rings) - 1) * size, size):
        for index in range(size):
            a = offset + index
            b = offset + (index + 1) % size
            faces.append((a, b, b + size, a + size))
    faces.append(tuple(range((len(rings) - 1) * size, len(rings) * size)))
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


def course(name, profile, center=0, row_side=0):
    rings = []
    for z, width, depth in profile:
        x, y = width / 2, depth / 2
        bevel = min(0.012 if row_side else 0.025, width / 8)
        center_y = row_side * (y + 0.003)
        perimeter = ((-x + bevel, -y), (x - bevel, -y), (x, -y + bevel),
                     (x, y - bevel), (x - bevel, y), (-x + bevel, y),
                     (-x, y - bevel), (-x, -y + bevel))
        rings.append([(center + u, center_y + v, z) for u, v in perimeter])
    return loft(name, rings)


def shaft(sign, width, height):
    # Follow the front elevation's nearly parallel sides and outward crown drop.
    rings = []
    sections = ((0, width), (1.96, width - 0.022),
                (3.32, width - 0.036), (height - 0.25, width - 0.048),
                (height - 0.16, width - 0.085), (height - 0.11, width - 0.17),
                (height - 0.083, width - 0.19), (height - 0.037, 0.19),
                (height, 0.072))
    for z, span in sections:
        half_depth = 0.352 - 0.033 * z / height
        # Survey A-215 shows roughly one quarter of each broad face at each
        # edge. Scale the bands through the crown sections shown on A-213.
        relief = min(EDGE_RELIEF, span * 0.05)
        rim = span * EDGE_BAND_FRACTION
        chamfer = min(0.020, span * 0.18)
        section = (
            (0, -half_depth + chamfer), (chamfer, -half_depth),
            (rim, -half_depth), (rim + chamfer / 2, -half_depth + relief),
            (span - rim - chamfer / 2, -half_depth + relief),
            (span - rim, -half_depth), (span - chamfer, -half_depth),
            (span, -half_depth + chamfer), (span, -half_depth + 0.080),
            (span - relief, -half_depth + 0.09), (span - relief, -0.056),
            (span, -0.045), (span, 0.045), (span - relief, 0.056),
            (span - relief, half_depth - 0.09), (span, half_depth - 0.080),
            (span, half_depth - chamfer), (span - chamfer, half_depth),
            (span - rim, half_depth), (span - rim - chamfer / 2, half_depth - relief),
            (rim + chamfer / 2, half_depth - relief), (rim, half_depth),
            (chamfer, half_depth), (0, half_depth - chamfer),
        )
        rings.append([(sign * (HALF_GAP + x), y, SHAFT_BASE + z) for x, y in section])
    stone = loft("Granite upright", rings)
    for bottom, top, opening, depth in (
        (0.24, 0.36, 0.12, 0.10), (2.08, 2.22, 0.14, 0.11),
        (height - 0.105, height + 0.05, 0.115, 0.10),
    ):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(
            sign * (HALF_GAP + (depth - 0.06) / 2), 0, SHAFT_BASE + (bottom + top) / 2))
        cutter = bpy.context.object
        cutter.dimensions = (depth + 0.06, opening, top - bottom)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bpy.context.view_layer.objects.active = stone
        cut = stone.modifiers.new("Pole socket", "BOOLEAN")
        cut.operation = "DIFFERENCE"
        cut.object = cutter
        bpy.ops.object.modifier_apply(modifier=cut.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
    return stone


def build():
    stones = [
        course("Ground slab", ((0, 3.02, 1.98), (0.09, 3.00, 1.96))),
        course("Stone within the gap", ((0.67, 0.49, 0.49), (0.78, 0.49, 0.49),
                                       (0.80, 0.48, 0.47), (0.86, 0.47, 0.46),
                                       (0.90, 0.43, 0.42))),
        shaft(-1, 0.52, SHAFT_HEIGHT),
        shaft(1, 0.51, SHAFT_HEIGHT - 0.035),
    ]
    # Front and rear rows of separate stones reproduce the visible vertical joints.
    edges = (-1.24, -0.89, -0.47, -0.09, 0.31, 0.73, 1.24)
    for side in (-1, 1):
        for index, (left, right) in enumerate(zip(edges, edges[1:])):
            span = right - left - 0.012
            center = (left + right) / 2 + (0.014 * (index % 2) if side == 1 else 0)
            profile = ((0.09, span, 0.77), (0.14, span, 0.77),
                       (0.21, span - 0.010, 0.73), (0.52, span - 0.014, 0.71),
                       (0.59, span, 0.78), (0.65, span, 0.78), (0.69, span - 0.011, 0.75))
            stones.append(course("Jointed pedestal stone", profile, center, side))

    bpy.ops.object.select_all(action="DESELECT")
    for stone in stones:
        stone.select_set(True)
    bpy.context.view_layer.objects.active = stones[0]
    bpy.ops.object.join()
    monument = bpy.context.object
    monument.name = "Mireuksa western flagpole supports"
    colors = monument.data.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for vertex, entry in zip(monument.data.vertices, colors.data):
        tone = 0.27 + 0.073 * noise.fractal(vertex.co * 6.0, 1.0, 2.0, 3)
        entry.color = (tone * 1.04, tone, tone * 0.91, 1)
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    monument.data.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(v.z for v in points)) < 0.001
    assert abs(max(v.z for v in points) - 4.64) < 0.001
    assert abs(max(v.x for v in points) - min(v.x for v in points) - 3.02) < 0.001

    def ray(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        return point if hit else None

    for z in (1.0, 2.0, 3.0, 4.4):
        assert ray((0, -3, z), (0, 1, 0)) is None
    assert abs(ray((0, -3, 0.84), (0, 1, 0)).y) < 0.25
    for sign in (-1, 1):
        height = SHAFT_HEIGHT if sign < 0 else SHAFT_HEIGHT - 0.035
        inner = ray((sign * 0.30, 0.16, 5), (0, 0, -1))
        shoulder = ray((sign * 0.66, 0.16, 5), (0, 0, -1))
        assert inner.z - shoulder.z > 0.13
        crown_shoulder = ray((sign * 0.30, 0, 5), (0, 0, -1))
        assert inner.z - crown_shoulder.z > 0.055
        for z, depth in ((0.99, 0.10), (2.84, 0.11)):
            floor = ray((0, 0, z), (sign, 0, 0))
            jamb = ray((0, 0.15, z), (sign, 0, 0))
            assert abs(abs(floor.x) - HALF_GAP - depth) < 0.001
            assert abs(abs(jamb.x) - HALF_GAP) < 0.001
        # Compare the two edge strips and recessed field on both broad faces.
        for face in (-1, 1):
            for z, offsets in ((1.43, (0.095, 0.25, 0.405)),
                               (SHAFT_BASE + height - 0.25, (0.08, 0.235, 0.39))):
                hits = [ray((sign * (HALF_GAP + x), face * 2, z), (0, -face, 0))
                        for x in offsets]
                assert all(hit is not None for hit in hits), (sign, face, z)
                near, center, far = hits
                for edge in (near, far):
                    assert abs(face * (edge.y - center.y) - EDGE_RELIEF) < 0.001
        outside = ray((sign * 2, 0, 1.43), (-sign, 0, 0))
        field = ray((sign * 2, 0.16, 1.43), (-sign, 0, 0))
        assert abs(sign * (outside.x - field.x) - EDGE_RELIEF) < 0.001
    print("Verified crown drop, paired edge bands, outer ribs, gap, sockets and Y-up envelope.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.63, 0.68, 0.77, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.6, -0.6, -0.2))
    bpy.context.object.data.energy = 2.3
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 680, 820
    views = (
        ("band-revision-approach", (2.8, -9.1, 2.05), (0, 0, 2.22), 59),
        ("band-revision-crowns", (-1.8, -3.8, 4.15), (0, 0, 3.90), 78),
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
