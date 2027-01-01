"""Build the Gaeseonsa stone lantern. Pass -- --review to check and render the GLB."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "damyang-gaeseonsa-lantern"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
vertices, faces = [], []


def stack(rings):
    """Build a closed solid from counterclockwise horizontal sections."""
    start = len(vertices)
    count = len(rings[0])
    for ring in rings:
        vertices.extend(ring)
    faces.append(tuple(reversed(range(start, start + count))))
    for layer in range(len(rings) - 1):
        base = start + layer * count
        for side in range(count):
            nxt = (side + 1) % count
            faces.append((base + side, base + nxt, base + nxt + count, base + side + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))


def profile(rows, sides, *, phase=math.pi / 8, center=(0, 0)):
    stack(profile_rings(rows, sides, phase, center))


def profile_rings(rows, sides, phase, center):
    rings = []
    for height, radius, relief in rows:
        ring = []
        for i in range(sides):
            angle = math.tau * i / sides + phase
            petal = (0.5 + 0.5 * math.cos(8 * (angle - phase))) ** 0.75
            r = radius + relief * petal
            ring.append((center[0] + r * math.cos(angle), center[1] + r * math.sin(angle), height))
        rings.append(ring)
    return rings


def plain(rows, sides=8, **kwargs):
    profile([(height, radius, 0) for height, radius in rows], sides, **kwargs)


plain([(0, 1.43), (0.15, 1.43), (0.16, 1.41)], 4, phase=math.pi / 4)
plain([(0.155, 0.88), (0.20, 0.88), (0.22, 0.84), (0.48, 0.84),
       (0.50, 0.89), (0.57, 0.90), (0.59, 0.87)])
profile([(0.585, 0.57, 0.04), (0.61, 0.60, 0.059), (0.67, 0.603, 0.060),
         (0.74, 0.53, 0.066), (0.795, 0.38, 0.04), (0.81, 0.33, 0)], 64)
plain([(0.80, 0.33), (0.83, 0.38), (0.87, 0.37), (0.92, 0.34), (0.95, 0.28),
       (1.03, 0.27), (1.065, 0.29), (1.09, 0.35), (1.115, 0.37), (1.14, 0.371),
       (1.15, 0.362), (1.163, 0.373), (1.23, 0.372), (1.28, 0.35), (1.33, 0.30),
       (1.36, 0.275), (1.43, 0.27), (1.46, 0.31), (1.495, 0.35), (1.54, 0.35)], 48)
# The upper lotus seat has eight rising petal crests below the straight coping.
upper_seat = profile_rings(
    [(1.535, 0.34, 0.013), (1.58, 0.42, 0.045), (1.62, 0.51, 0.060),
     (1.66, 0.57, 0.058), (1.72, 0.575, 0)], 64, math.pi / 8, (0, 0),
)
for ring, rise in zip(upper_seat, (0, 0.006, 0.016, 0.047, 0)):
    for index, (x, y, z) in enumerate(ring):
        crest = (0.5 + 0.5 * math.cos(math.tau * index / 8)) ** 0.75
        ring[index] = (x, y, z + rise * crest)
stack(upper_seat)
plain([(1.715, 0.63), (1.77, 0.63), (1.79, 0.54), (1.82, 0.53),
       (1.84, 0.55), (1.87, 0.55), (1.89, 0.49)])

# Tessellate the inner and outer octagonal walls around eight real apertures.
# Each wall face shares its corner vertices with the adjoining face.
layers = (1.88, 2.01, 2.48, 2.57)
outer_radius, inner_radius = 0.48, 0.37
base = len(vertices)
for radius in (outer_radius, inner_radius):
    for z in layers:
        for side in range(8):
            angle = math.pi / 8 + math.tau * side / 8
            vertices.append((radius * math.cos(angle), radius * math.sin(angle), z))


def wall_edge(wall, side, height):
    return base + wall * 32 + height * 8 + side % 8


def wall_grid(wall, side):
    grid = []
    for layer in range(4):
        left = wall_edge(wall, side, layer)
        right = wall_edge(wall, side + 1, layer)
        a, b = Vector(vertices[left]), Vector(vertices[right])
        first = len(vertices)
        vertices.extend(tuple(a.lerp(b, t)) for t in (0.20, 0.80))
        grid.append((left, first, first + 1, right))
    return grid


outer_walls = [wall_grid(0, side) for side in range(8)]
inner_walls = [wall_grid(1, side) for side in range(8)]
for outer, inner in zip(outer_walls, inner_walls):
    for row in range(3):
        for col in range(3):
            if (row, col) == (1, 1):
                continue
            for grid in (outer, inner):
                quad = (grid[row][col], grid[row][col + 1],
                        grid[row + 1][col + 1], grid[row + 1][col])
                faces.append(quad if grid is outer else quad[::-1])
    for row in (0, 3):
        for col in range(3):
            quad = (outer[row][col], inner[row][col], inner[row][col + 1], outer[row][col + 1])
            faces.append(quad if row == 0 else quad[::-1])
    aperture = ((1, 1), (1, 2), (2, 2), (2, 1))
    for (i, j), (k, m) in zip(aperture, aperture[1:] + aperture[:1]):
        faces.append((outer[i][j], outer[k][m], inner[k][m], inner[i][j]))

# Alternating major hips and shallow intermediate corners form the 16-point eave.
roof = []
for z, radius, inset, lift in [(2.55, 0.50, 0.03, 0), (2.56, 0.62, 0.03, 0.015),
                               (2.63, 0.81, 0.033, 0.056), (2.70, 0.84, 0.045, 0.082),
                               (2.74, 0.71, 0.030, 0.026), (2.86, 0.49, 0.018, 0.017),
                               (2.99, 0.30, 0.010, 0)]:
    roof.append([((radius - inset * (i % 2)) * math.cos(angle),
                  (radius - inset * (i % 2)) * math.sin(angle),
                  z + lift * (1 - 0.72 * (i % 2)))
                 for i in range(16) for angle in (math.pi / 8 + math.tau * i / 16,)])
stack(roof)
for side, rise in enumerate((0.105, 0.037, 0.061, 0.11, 0.052, 0.074, 0.042, 0.104)):
    angle = math.pi / 8 + math.tau * side / 8
    center = (0.768 * math.cos(angle), 0.768 * math.sin(angle))
    plain([(2.735, 0.05), (2.775, 0.065), (2.78 + rise * 0.6, 0.054),
           (2.78 + rise, 0.018)], 12, center=center)

profile([(2.985, 0.305, 0.03), (3.015, 0.32, 0.027), (3.06, 0.255, 0.021),
         (3.10, 0.20, 0)], 48)
plain([(3.097, 0.195), (3.14, 0.20), (3.185, 0.168), (3.20, 0.119),
       (3.23, 0.109), (3.25, 0.082), (3.28, 0.107), (3.31, 0.108),
       (3.343, 0.065), (3.367, 0.074), (3.393, 0.073), (3.418, 0.059),
       (3.444, 0.076), (3.473, 0.064), (3.493, 0.038), (3.50, 0.016)], 32)

mesh = bpy.data.meshes.new("Lantern stonework")
mesh.from_pydata(vertices, [], faces)
mesh.update()
obj = bpy.data.objects.new("Gaeseonsa stone lantern", mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active = obj

stone = bpy.data.materials.new("Weathered stone")
stone.use_nodes = True
nodes = stone.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = 0.94
colors = mesh.color_attributes.new(name="Stone tint", type="BYTE_COLOR", domain="POINT")
for vertex, color in zip(mesh.vertices, colors.data):
    x, y, z = vertex.co
    tint = 0.030 * math.sin(10 * z + 7 * x) * math.cos(8 * y) + 0.012 * math.sin(45 * x + 29 * y)
    color.color = (0.34 + tint, 0.323 + tint, 0.275 + tint, 1)
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = colors.name
stone.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
mesh.materials.append(stone)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True, use_selection=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 1e-5
    assert abs(max(p.z for p in points) - 3.50) < 1e-5
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in range(8):
        angle = side * math.tau / 8
        out = Vector((math.cos(angle), math.sin(angle), 0))
        for offset in (-0.05, 0, 0.05):
            across = Vector((-out.y, out.x, 0)) * offset
            assert not scene.ray_cast(depsgraph, out + across + Vector((0, 0, 2.23)), -out, distance=2)[0]
        for height in (1.95, 2.53):
            assert scene.ray_cast(depsgraph, out + Vector((0, 0, height)), -out, distance=2)[0]
    for side in range(8):
        heights = []
        for offset in (0, math.pi / 8):
            angle = math.pi / 8 + side * math.tau / 8 + offset
            direction = Vector((math.cos(angle), math.sin(angle), 0))
            hit, point, *_ = scene.ray_cast(
                depsgraph, 0.58 * direction + Vector((0, 0, 1.56)),
                Vector((0, 0, 1)), distance=0.20,
            )
            assert hit
            heights.append(point.z)
        assert heights[1] - heights[0] > 0.015
    print("Verified 3.50 m silhouette, eight open windows, solid sills and lintels, and eight lotus crests.")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Neutral sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.38, 0.46, 0.58, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 6))
    light = bpy.context.object
    light.data.energy = 620
    light.data.size = 3
    light.rotation_euler = (Vector((0, 0, 1.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for label, location, target, lens, resolution in (
        ("lotus-revision-approach", (1.5, -7.4, 1.45), (0, 0, 1.71), 66, (700, 850)),
        ("lotus-revision-seat", (-2.5, -4.7, 1.25), (0, 0, 1.86), 108, (820, 670)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
    review()
