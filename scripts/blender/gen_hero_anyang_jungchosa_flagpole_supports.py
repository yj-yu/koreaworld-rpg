"""Build the standing Jungchosa granite pair. Pass --review to test and render it."""

from math import pi
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_goryeong_jisanri_flagpole_supports import solid, subtract

ROOT = Path(__file__).resolve().parents[2]
ASSET = "anyang-jungchosa-flagpole-supports"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.64
GAP = .85
SEAT_DIAMETER = .34
BORE_LEVELS = (.54, 2.76)


def chamfered_ring(x0, x1, depth, z, bevel):
    half = depth / 2
    bevel = min(bevel, (x1 - x0) / 3)
    return [
        (x0, -half + bevel, z), (x0 + bevel, -half, z),
        (x1 - bevel, -half, z), (x1, -half + bevel, z),
        (x1, half - bevel, z), (x1 - bevel, half, z),
        (x0 + bevel, half, z), (x0, half - bevel, z),
    ]


def pillar(side):
    # Recessed outer faces start at the shoulder. The crown drops outward.
    foot = .05 if side == 1 else 0
    top = HEIGHT if side == 1 else HEIGHT - .015
    sections = [
        (.10, foot, .43, .59), (.30, foot - .005, .43, .57),
        (1.40, foot - .019, .421, .56), (2.410, .001, .43, .55),
        (2.430, 0, .37, .543), (3.30, -.019, .378, .527),
        (3.42, -.024, .363, .522), (3.49, -.028, .334, .519),
        (3.55, -.030, .285, .516), (3.59, -.032, .220, .513),
        (top - .01, -.037, .13, .51), (top, -.039, .063, .50),
    ]
    rings = []
    for z, shift, width, depth in sections:
        ring = chamfered_ring(GAP / 2 + shift, GAP / 2 + shift + width, depth, z, .018)
        rings.append([(side * x, y, height) for x, y, height in ring])
    obj = solid("East support" if side == 1 else "West support", rings)
    for level in BORE_LEVELS:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=.075, depth=1.15,
            location=(side * .63, 0, level), rotation=(0, pi / 2, 0),
        )
        subtract(obj, bpy.context.object)
    # The upper rectangular socket opens into the gap but stops inside the stone.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side * .405, 0, 3.60))
    cutter = bpy.context.object
    cutter.dimensions = (.155, .115, .26)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    subtract(obj, cutter)
    if side == 1:
        # Approximate the damaged inner edge on the south side of the east crown.
        outline = ((.33, -.32, 3.11), (.42, -.32, 3.20), (.49, -.32, 3.40),
                   (.51, -.32, 3.67), (.31, -.32, 3.68))
        cutter = solid("Broken crown edge", [outline, [(x, -.105, z) for x, _, z in outline]])
        subtract(obj, cutter)
    return obj


def base_stone(name, x0, x1, depth, height):
    return solid(name, [
        chamfered_ring(x0, x1, depth, 0, .08),
        chamfered_ring(x0 + .016, x1 - .016, depth - .03, height - .034, .10),
        chamfered_ring(x0 + .05, x1 - .052, depth - .112, height, .10),
    ])


def build():
    center = base_stone("Center socket slab", -.46, .46, 1.08, .145)
    bpy.ops.mesh.primitive_torus_add(
        major_segments=48, minor_segments=12, major_radius=.198, minor_radius=.030,
        location=(0, 0, .133),
    )
    rim = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=48, radius=SEAT_DIAMETER / 2, depth=.40, location=(0, 0, .25),
    )
    subtract(center, bpy.context.object)
    # Small, buried extensions join the shafts to their own outer bed stones.
    stones = [
        center, rim,
        base_stone("West bed stone", -1.49, -.408, 1.39, .115),
        base_stone("East bed stone", .408, 1.49, 1.23, .12),
        pillar(-1), pillar(1),
    ]
    bpy.ops.object.select_all(action="DESELECT")
    for stone in stones:
        stone.select_set(True)
    bpy.context.view_layer.objects.active = center
    bpy.ops.object.join()
    center.name = "Jungchosa granite flagpole supports"
    colors = center.data.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    center.data.color_attributes.active_color = colors
    for vertex, color in zip(center.data.vertices, colors.data):
        tone = .31 + .085 * noise.fractal(vertex.co * 9, 1, 2, 3)
        color.color = (tone * 1.08, tone, tone * .87, 1)
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .93
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    center.data.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(point.z for point in points)) < .001
    assert abs(max(point.z for point in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(point[axis] for point in points) + max(point[axis] for point in points)) < .001

    def ray(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        return point if hit else None

    for side in (-1, 1):
        for z in BORE_LEVELS:
            assert ray((0, 0, z), (side, 0, 0)) is None
            assert ray((0, .11, z), (side, 0, 0)) is not None
        assert abs(abs(ray((0, .14, 2.41), (side, 0, 0)).x) - GAP / 2) < .003
        outside = ray((side * .74, .16, 4), (0, 0, -1))
        inside = ray((side * .42, .16, 4), (0, 0, -1))
        assert inside.z - outside.z > .14
        assert ray((0, 0, 3.54), (side, 0, 0)).x * side > .46
    assert abs(ray((0, 0, .40), (0, 0, -1)).z - .05) < .001
    chipped = ray((.434, -.165, 4), (0, 0, -1))
    intact = ray((.434, .165, 4), (0, 0, -1))
    assert intact.z - chipped.z > .20
    assert abs(ray((.19, 0, .40), (0, 0, -1)).z - .162) < .005
    print("Reimport passed: centered base, height, shaft spacing, rounded crowns, through-bores, east crown loss and recessed pole seat.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.52, .58, .67, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.72, -.70, -.48))
    bpy.context.object.data.energy = 2.3
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 720, 800
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("south", (-.8, -7.4, 1.6), (0, 0, 1.68), 60),
        ("bore-oblique", (5.4, -5.2, 2.0), (0, 0, 1.75), 60),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
