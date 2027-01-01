"""Build the Namha-ri pagoda and review the exported GLB with --review."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeungpyeong-namhari-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
SEAT = 1.65
TOP = SEAT + 2.90
# Soffit base, roof shoulder, eave width, neck width, course rise.
ROOFS = (
    (1.26, 1.77, 2.16, .94, .066),
    (2.13, 2.51, 1.85, .72, .050),
    (2.70, 2.84, 1.52, .46, .023),
)
ANGLES = [math.tau * i / 32 - math.pi / 4 for i in range(32)]


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    points, faces, colors = [], [], []
    rng = random.Random(141)

    def stone(rings, color, close_top=True):
        start = len(points)
        count = len(ANGLES)
        points.extend(point for ring in rings for point in ring)
        stone_faces = [tuple(reversed(range(start, start + count)))]
        for i in range(len(rings) - 1):
            lower = start + i * count
            for j in range(count):
                k = (j + 1) % count
                stone_faces.append((lower + j, lower + k, lower + k + count, lower + j + count))
        if close_top:
            stone_faces.append(tuple(range(len(points) - count, len(points))))
        faces.extend(stone_faces)
        for _ in stone_faces:
            shade = rng.uniform(.94, 1.06)
            colors.append(tuple(channel * shade for channel in color) + (1,))

    def square(profile, color):
        rings = []
        for height, span, lift in profile:
            ring = []
            for angle in ANGLES:
                x, y = math.cos(angle), math.sin(angle)
                dominant = max(abs(x), abs(y))
                x, y = x / dominant, y / dominant
                ring.append((x * span / 2, y * span / 2,
                             SEAT + height + lift * min(abs(x), abs(y)) ** 5))
            rings.append(ring)
        stone(rings, color)

    # An irregular natural outcrop with a flattened seat under the shim stones.
    outline = [.93, .99, 1, .96, .89, .84, .91, .96] * 4
    rock = []
    for height, span, relief in [(0, .94, 0), (.37, 1, .20), (.91, .90, .29),
                                 (1.37, .72, .23), (1.56, .48, .04)]:
        ring = []
        for index, angle in enumerate(ANGLES):
            radius = outline[index] * span
            variation = (1 + math.sin(3 * angle + .7) + .3 * math.sin(9 * angle)) / 2.3
            ring.append((2.23 * radius * math.cos(angle), 1.77 * radius * math.sin(angle),
                         height + relief * variation))
        rock.append(ring)
    stone(rock, (.205, .209, .192))
    for x, y, width in [(-.72, -.71, .25), (-.41, -.73, .31), (-.06, -.69, .25),
                        (.40, -.61, .23), (.68, .62, .39), (-.52, .58, .43)]:
        rings = [[(x + width * scale * math.cos(a), y + width * scale * .65 * math.sin(a), z)
                  for a in ANGLES] for z, scale in [(1.53, .47), (1.59, .55), (SEAT, .43)]]
        stone(rings, (.235, .222, .19))

    square([(0, 1.68, 0), (.065, 1.80, 0), (.31, 1.80, 0), (.35, 1.74, 0)],
           (.245, .243, .218))
    square([(.35, 1.23, 0), (.40, 1.27, 0), (1.26, 1.24, 0)], (.40, .374, .314))
    for index, (base, shoulder, width, neck, rise) in enumerate(ROOFS):
        profile = []
        for course, fraction in enumerate((.65, .74, .83)):
            height = base + course * rise
            profile.extend([(height, width * fraction * .98, 0),
                            (height + rise * .26, width * fraction, 0),
                            (height + rise, width * fraction, 0)])
        lip = base + 3 * rise
        lift = .48 if index == 2 else 1
        profile.extend([(lip, width * .98, .022 * lift), (lip + rise, width, .045 * lift),
                        (lip + 1.65 * rise, width * .98, .054 * lift),
                        (shoulder, neck, 0)])
        if index == 0:
            # Continue the same stone through the second body without a horizontal joint.
            profile.append((ROOFS[1][0], neck * .97, 0))
        square(profile, (.325, .312, .263) if index == 0 else (.277, .266, .228))
        if index == 1:
            square([(shoulder, neck, 0), (ROOFS[2][0], neck * .97, 0)],
                   (.365, .339, .288))

    # The model retains the visible hole in the seat above the closed roof.
    cap = []
    for height, radius, round_ring in [(2.84, .23, False), (2.90, .215, False),
                                       (2.90, .0475, True), (2.84, .0475, True)]:
        ring = []
        for angle in ANGLES:
            x, y = math.cos(angle), math.sin(angle)
            scale = radius if round_ring else radius / max(abs(x), abs(y))
            ring.append((x * scale, y * scale, SEAT + height))
        cap.append(ring)
    stone(cap, (.271, .26, .232), close_top=False)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    asset = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(asset)
    attribute = mesh.color_attributes.new(name="stone", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            attribute.data[loop].color = color
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .93
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = attribute.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    asset = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    coords = [asset.matrix_world @ vertex.co for vertex in asset.data.vertices]
    tree = BVHTree.FromPolygons(coords, [tuple(p.vertices) for p in asset.data.polygons])
    assert abs(min(v.z for v in coords)) < .001
    assert abs(max(v.z for v in coords) - TOP) < .001

    def front_depth(height):
        hit = tree.ray_cast(Vector((0, -6, SEAT + height)), Vector((0, 1, 0)))[0]
        assert hit is not None
        return -hit.y

    eaves = []
    for base, shoulder, width, neck, rise in ROOFS:
        for course, fraction in enumerate((.65, .74, .83)):
            observed = 2 * front_depth(base + (course + .6) * rise)
            assert abs(observed - width * fraction) < .002
        eave = 2 * front_depth(base + 4 * rise)
        assert abs(eave - width) < .002
        eaves.append(eave)
    assert eaves[0] > eaves[1] > eaves[2]
    # Sample just above and below the continuous transition on the first stone.
    shoulder = ROOFS[0][1]
    assert abs(front_depth(shoulder - .001) - front_depth(shoulder + .001)) < .003
    print("Verified 4.55 m overall height, ground datum, stepped and narrowing roofs, and first roof neck.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.34, .34, .34, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.72, -.37, .22))
    bpy.context.object.data.energy = 2.15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in [
        ("approach", (6, -10, 3.05), (0, 0, 2.26), 5.6),
        ("first-roof", (2.8, -9, 2.40), (0, 0, 2.90), 3.0),
    ]:
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
