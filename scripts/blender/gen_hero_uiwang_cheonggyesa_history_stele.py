"""Build the Cheonggyesa history stele. Pass -- --review to check and render the GLB."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "uiwang-cheonggyesa-history-stele"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
FOOT_TOP = .12
SLAB_WIDTH, SLAB_DEPTH, SLAB_HEIGHT = .92, .27, 1.76
CAP_SEAT = FOOT_TOP + SLAB_HEIGHT
CAP_TOP = 2.18


def rounded_ring(z, width, depth, radius, wear=0):
    """Counterclockwise section with rounded corners and a slightly uneven edge."""
    points = []
    for corner, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for step in range(7):
            angle = (corner + step / 6) * math.pi / 2
            x = sx * (width / 2 - radius) + radius * math.cos(angle)
            y = sy * (depth / 2 - radius) + radius * math.sin(angle)
            points.append((x, y, z + wear * math.sin(angle * 3 + .5)))
    return points


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def add_stone(rings, color):
        start, count = len(vertices), len(rings[0])
        vertices.extend(point for ring in rings for point in ring)
        shades.extend([color] * (count * len(rings)))
        faces.append(tuple(reversed(range(start, start + count))))
        for layer in range(len(rings) - 1):
            lower = start + layer * count
            upper = lower + count
            for i in range(count):
                j = (i + 1) % count
                faces.append((lower + i, lower + j, upper + j, upper + i))
        faces.append(tuple(range(len(vertices) - count, len(vertices))))

    footing = []
    for z, scale, roughness in ((0, .86, 0), (.045, 1, .012), (.105, .96, .016),
                                (FOOT_TOP + .008, .58, .007)):
        ring = []
        for i in range(36):
            angle = math.tau * i / 36
            irregularity = 1 + .07 * math.sin(3 * angle) + .036 * math.cos(7 * angle)
            ring.append((.78 * scale * irregularity * math.cos(angle),
                         .49 * scale * irregularity * math.sin(angle),
                         z + roughness * math.sin(5 * angle + .7)))
        footing.append(ring)
    add_stone(footing, (.17, .16, .14))

    add_stone([
        rounded_ring(FOOT_TOP, .902, .254, .015),
        rounded_ring(FOOT_TOP + .015, SLAB_WIDTH, SLAB_DEPTH, .012),
        rounded_ring(FOOT_TOP + .085, SLAB_WIDTH, SLAB_DEPTH, .012),
        rounded_ring(CAP_SEAT - .01, SLAB_WIDTH, SLAB_DEPTH, .012),
        rounded_ring(CAP_SEAT, .908, .258, .012),
    ], (.38, .374, .353))

    # The cap is one continuous stone, with a rolled perimeter and a raised ridge.
    cap_bottom_face = len(faces)
    add_stone([
        rounded_ring(CAP_SEAT - .01, .96, .39, .045),
        rounded_ring(1.91, 1.10, .50, .085, .008),
        rounded_ring(1.975, 1.20, .60, .095, .010),
        rounded_ring(2.025, 1.19, .60, .095, .008),
        rounded_ring(2.068, 1.05, .48, .086, .006),
        rounded_ring(2.105, .64, .16, .048, .004),
        rounded_ring(2.161, .64, .15, .042, .004),
        rounded_ring(CAP_TOP, .60, .112, .038),
    ], (.23, .224, .203))

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for face in mesh.polygons[cap_bottom_face + 1:-1]:
        face.use_smooth = True
    bpy.context.collection.objects.link(bpy.data.objects.new(ASSET, mesh))
    stone = bpy.data.materials.new("weathered-stone")
    stone.use_nodes = True
    shader = stone.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .93
    color = stone.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Stone"
    stone.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(stone)
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    rng = random.Random(1689)
    for entry, vertex, tint in zip(colors.data, mesh.vertices, shades, strict=True):
        shade = 1 + rng.uniform(-.07, .07)
        if tint[0] == .38 and vertex.co.z < FOOT_TOP + .016:
            shade *= .78
        entry.color = (*(channel * shade for channel in tint), 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    heights = [(model.matrix_world @ v.co).z for v in model.data.vertices]
    assert math.isclose(min(heights), 0, abs_tol=1e-5)
    assert math.isclose(max(heights), CAP_TOP, abs_tol=1e-5)
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction, axis):
        found, location, *_ = scene.ray_cast(graph, origin, direction)
        assert found, (origin, direction)
        return location[axis]

    assert math.isclose(hit((2, 0, 1), (-1, 0, 0), 0), SLAB_WIDTH / 2, abs_tol=1e-5)
    assert math.isclose(hit((0, -2, 1), (0, 1, 0), 1), -SLAB_DEPTH / 2, abs_tol=1e-5)
    assert hit((2, 0, 2), (-1, 0, 0), 0) > .59
    assert hit((0, -2, 2), (0, 1, 0), 1) < -.29
    assert hit((0, 0, 3), (0, 0, -1), 2) - hit((0, -.19, 3), (0, 0, -1), 2) > .09
    print("GLB verified: ground, overall height, slab section, cap overhangs and raised ridge.")

    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.006))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.27, .261, .237, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.74, .80, .88, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.60, .70, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("front", (.03, -5, 1.32), (0, 0, 1.08), 62),
        ("cap-oblique", (2.0, -1.8, 1.56), (0, 0, 1.80), 54),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
