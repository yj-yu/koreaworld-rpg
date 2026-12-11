"""Generate Tongdosa's three-story stone pagoda. Pass -- --review for GLB checks and renders."""

import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, noise


ROOT = Path(__file__).resolve().parents[2]
NAME = "yangsan-tongdosa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
CORNERS = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
PANEL_CENTERS = (-0.586, 0, 0.586)
# Body height and width, corner pilaster width and relief, roof height and span,
# tread rises and per-face offsets, and approximate corner lift. See audit.
STORIES = [
    (0.582, 0.677, 0.132, 0.012, 0.342, 1.164, (0.031, 0.035, 0.033, 0.032), (0.036, 0.037, 0.038), 0.030),
    (0.245, 0.590, 0.122, 0.012, 0.338, 1.051, (0.033, 0.031, 0.025, 0.034), (0.038, 0.030, 0.033), 0.046),
    (0.203, 0.493, 0.117, 0.010, 0.301, 0.895, (0.029, 0.033, 0.029, 0.024), (0.028, 0.029, 0.028), 0.013),
]


def mesh_object(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def connect_rings(name, rings):
    stride = len(rings[0])
    last = (len(rings) - 1) * stride
    faces = [tuple(reversed(range(stride))), tuple(range(last, last + stride))]
    for lower in range(0, last, stride):
        for i in range(stride):
            a, b = lower + i, lower + (i + 1) % stride
            faces.append((a, b, b + stride, a + stride))
    return mesh_object(name, [v for ring in rings for v in ring], faces)


def square(name, sections, depth_ratio=1.0):
    """Loft (height, span, corner lift) sections."""
    segments = 8 if any(lift for _, _, lift in sections) else 1
    rings = []
    for z, width, lift in sections:
        ring = []
        for (x0, y0), (x1, y1) in zip(CORNERS, CORNERS[1:] + CORNERS[:1]):
            for step in range(segments):
                t = step / segments
                ring.append(((x0 + (x1 - x0) * t) * width / 2,
                             (y0 + (y1 - y0) * t) * width * depth_ratio / 2,
                             z + lift * (2 * t - 1) ** 4))
        rings.append(ring)
    return connect_rings(name, rings)


def pilastered_stone(name, bottom, top, width, corner, relief, center=0):
    half = width / 2
    face = [(-half, 0), (-half + corner, 0), (-half + corner + 0.004, relief)]
    if center:
        face.extend([(-center / 2 - 0.004, relief), (-center / 2, 0),
                     (center / 2, 0), (center / 2 + 0.004, relief)])
    face.extend([(half - corner - 0.004, relief), (half - corner, 0)])
    return connect_rings(name, [
        [(*rotate(x, inset - half, side), z) for side in range(4) for x, inset in face]
        for z in (bottom, top)
    ])


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def carve_ansang(stone):
    # Simplified scallops and broad, almost flat sill from printed p. 358.
    outline = [
        (-0.223, -0.081), (0.223, -0.081), (0.246, -0.038), (0.252, 0.020),
        (0.232, 0.058), (0.193, 0.071), (0.148, 0.068), (0.128, 0.049),
        (0.098, 0.072), (0.049, 0.075), (0.023, 0.059), (0, 0.085),
        (-0.023, 0.059), (-0.049, 0.075), (-0.098, 0.072), (-0.128, 0.049),
        (-0.148, 0.068), (-0.193, 0.071), (-0.232, 0.058),
        (-0.252, 0.020), (-0.246, -0.038),
    ]
    bpy.context.view_layer.objects.active = stone
    for side in range(4):
        for offset in PANEL_CENTERS:
            cutter = connect_rings("Ansang cutter", [
                [(*rotate(offset + x * scale, depth - 0.894, side), 0.337 + z * scale)
                 for x, z in outline]
                for depth, scale in [(-0.018, 1.02), (0, 1), (0.012, 0.92), (0.015, 0.80)]
            ])
            cut = stone.modifiers.new("Recessed ansang", "BOOLEAN")
            cut.object = cutter
            cut.operation = "DIFFERENCE"
            bpy.ops.object.modifier_apply(modifier=cut.name)
            bpy.data.objects.remove(cutter, do_unlink=True)


def build_roof(tier, z, height, span, rises, offsets, lift, seat):
    # Build the four soffit treads from the outer landing inward.
    largest_tread = span - (0.146 if tier < 3 else 0.112)
    first_tread = largest_tread - 2 * sum(offsets)
    treads = [(z, first_tread, 0)]
    for index, rise in enumerate(rises):
        z += rise
        width = treads[-1][1]
        treads.append((z, width, 0))
        if index < len(offsets):
            treads.append((z, width + 2 * offsets[index], 0))

    bottom = treads[0][0]
    cap = bottom + height
    # Small drip groove recessed into the outer soffit. Its section is estimated.
    treads.extend([
        (z - 0.004, span - 0.085, lift * 0.35),
        (z - 0.005, span - 0.068, lift * 0.60),
        (z + 0.003, span - 0.064, lift * 0.69),
        (z + 0.003, span - 0.045, lift * 0.76),
        (z - 0.005, span - 0.041, lift * 0.78),
        (z + 0.008, span - 0.020, lift * 0.93),
        (z + 0.027, span, lift),
        (z + 0.045, span - 0.010, lift),
        (z + 0.065, span * 0.88, lift * 0.59),
        (cap - 0.055, seat + 0.16, lift * 0.22),
        (cap - 0.031, seat + 0.09, 0),
        (cap - 0.020, seat + 0.09, 0),
        (cap - 0.020, seat + 0.035, 0),
        (cap - 0.010, seat + 0.035, 0),
        (cap - 0.010, seat, 0),
        (cap, seat, 0),
    ])
    obj = square(f"Roof {tier}", treads)
    return obj, cap, first_tread


def granite_material():
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Granite tone"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 0.89
    return material


def shade_stone(obj, stone, tint):
    obj.data.materials.clear()
    obj.data.materials.append(stone)
    colors = obj.data.color_attributes.new(name="Granite tone", type="BYTE_COLOR", domain="POINT")
    for vertex, entry in zip(obj.data.vertices, colors.data):
        coarse = noise.noise(vertex.co * 3.1 + Vector((2, 5, 7)))
        fine = noise.noise(vertex.co * 27.0)
        shade = tint + 0.10 * coarse + 0.045 * fine
        entry.color = (0.43 * shade, 0.39 * shade, 0.32 * shade, 1)


def build():
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    stone = granite_material()
    footing = square("Foundation", [(0, 2.285, 0), (0.113, 2.285, 0),
                                     (0.125, 2.270, 0)], 2.29 / 2.285)
    lower = square("Lower platform", [
        (0.125, 1.825, 0), (0.215, 1.825, 0), (0.234, 1.788, 0), (0.427, 1.788, 0),
    ])
    carve_ansang(lower)
    lower_cap = square("Lower capstone", [
        (0.427, 1.874, 0), (0.434, 1.880, 0), (0.530, 1.880, 0),
        (0.573, 1.376, 0), (0.584, 1.334, 0), (0.601, 1.286, 0), (0.607, 1.256, 0),
    ])
    upper = pilastered_stone("Upper platform", 0.607, 1.219, 1.246, 0.146, 0.013, 0.153)
    upper_cap = square("Upper capstone", [
        (1.219, 1.300, 0), (1.253, 1.300, 0), (1.258, 1.505, 0),
        (1.338, 1.505, 0), (1.379, 0.812, 0), (1.400, 0.734, 0), (1.405, 0.707, 0),
    ])
    stones = [(footing, 0.84), (lower, 0.94), (lower_cap, 1.02),
              (upper, 1.04), (upper_cap, 1.03)]
    z = 1.405
    reviews = []
    for tier, (height, width, corner, relief, roof_height, span, rises, offsets, lift) in enumerate(STORIES, 1):
        body = pilastered_stone(f"Story {tier}", z, z + height, width, corner, relief)
        roof_base = z + height
        seat = STORIES[tier][1] + 0.025 if tier < 3 else 0.396
        roof, z, first_tread = build_roof(tier, roof_base, roof_height, span, rises, offsets, lift, seat)
        stones.extend([(body, 1.0 + tier * 0.016), (roof, 0.99 + tier * 0.026)])
        reviews.append((roof_base, span, first_tread, rises, offsets))

    crown = square("Square crown seat", [
        (z, 0.383, 0), (z + 0.092, 0.383, 0), (z + 0.120, 0.423, 0),
        (z + 0.158, 0.488, 0), (z + 0.179, 0.519, 0), (z + 0.195, 0.492, 0),
    ])
    finial = connect_rings("Surviving upper stone", [
        [(radius * math.cos(i * math.tau / 16), radius * math.sin(i * math.tau / 16), height)
         for i in range(16)]
        for height, radius in [(z + 0.195, 0.125), (z + 0.233, 0.146), (z + 0.264, 0.129),
                               (z + 0.280, 0.114), (z + 0.291, 0.118), (z + 0.328, 0.098),
                               (z + 0.358, 0.082), (3.803, 0.067)]
    ])
    stones.extend([(crown, 0.95), (finial, 0.88)])
    for obj, tint in stones:
        shade_stone(obj, stone, tint)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = NAME
    return reviews


def review(reviews):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    mesh = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = bpy.context.scene.ray_cast(depsgraph, Vector(origin), Vector(direction))
        assert found, (origin, direction)
        return point

    coords = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
    for axis, low, high in [(0, -1.1425, 1.1425), (1, -1.145, 1.145), (2, 0, 3.803)]:
        assert abs(min(v[axis] for v in coords) - low) < 0.0001
        assert abs(max(v[axis] for v in coords) - high) < 0.0001

    for side in range(4):
        for center in PANEL_CENTERS:
            direction = (*rotate(0, 1, side), 0)
            for z, expected in [(0.337, 0.879), (0.244, 0.894), (0.424, 0.894)]:
                start = (*rotate(center, -2, side), z)
                distance = -hit(start, direction).dot(Vector(direction))
                assert abs(distance - expected) < 0.001, (side, center, z, distance, expected)
    for z, span, first, rises, offsets in reviews:
        # Sample a line parallel to the central axis below the eave.
        boundaries = [first / 2]
        for offset in offsets:
            boundaries.append(boundaries[-1] + offset)
        samples = [first / 2 - 0.011]
        samples += [(a + b) / 2 for a, b in zip(boundaries, boundaries[1:])]
        expected = z
        for index, radius in enumerate(samples):
            assert abs(hit((0, -radius, z - 0.018), (0, 0, 1)).z - expected) < 0.001
            expected += rises[index]
        band = [max(abs(v.x), abs(v.y)) for v in coords if z <= v.z < z + 0.25]
        assert abs(max(band) * 2 - span) < 0.0001
    print("Tongdosa review: bounds, 12 recessed ansang, 12 soffit treads and three eave spans verified")

    scene = bpy.context.scene
    world = bpy.data.worlds.new("Daylight")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.76, 0.84, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.48
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.003))
    ground = bpy.data.materials.new("Courtyard preview")
    ground.diffuse_color = (0.27, 0.25, 0.21, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.54, -0.67, -0.46))
    sun = bpy.context.object
    sun.data.energy = 2.25
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    for label, location, target, scale, resolution in [
        ("southwest", (-4.2, -8, 2.75), (0, 0, 1.90), 4.47, (730, 900)),
        ("base-detail", (-2.7, -6, 0.82), (0, 0, 0.42), 2.83, (920, 490)),
    ]:
        if label == "base-detail":
            sun.rotation_euler = Vector((-3.5, 5.5, -1.2)).to_track_quat("-Z", "Y").to_euler()
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    review_data = build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review(review_data)
