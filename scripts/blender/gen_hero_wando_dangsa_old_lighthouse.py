"""Build the retired Dangsa tower. Add -- --review to check and render its GLB."""
from math import cos, radians, sin, tau
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_palmido_old_lighthouse import (
    AUDIT, ROOT, WHITE, block, mesh_part, profile, rod, round_point,
)

ASSET = "wando-dangsa-old-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 7.80
GALLERY_RADIUS = 1.77
GALLERY_RAIL_SEGMENTS = 47
LADDER_RADIUS = 1.37
LADDER_ANGLES = tuple(radians(-76) + offset for offset in (-.104, .104))
LADDER_RETURN_HEIGHT = 6.70
LADDER_TIP_RADIUS = 1.12
PAINTED_METAL = (.60, .62, .60)
DOOR = (.085, .045, .026)


def entrance():
    block("Entrance plinth", -.94, .94, -2.29, -1.34, 0, .14, WHITE)
    for side in (-1, 1):
        left, right = sorted((side * .60, side * .92))
        block("Projecting entrance jamb", left, right, -2.20, -1.38, .14, 2.13, WHITE)
        left, right = sorted((side * .63, side * .86))
        block("Jamb foot", left, right, -2.25, -2.19, .14, .46, WHITE)
    block("Recessed dark doorway", -.60, .60, -2.03, -1.45, .14, 2.11, DOOR)
    for side in (-1, 1):
        left, right = sorted((side * .51, side * .60))
        block("Timber door frame", left, right, -2.11, -2.02, .14, 2.08, DOOR)
    block("Timber door head", -.60, .60, -2.11, -2.02, 1.99, 2.08, DOOR)
    block("Projecting horizontal cornice", -.97, .97, -2.25, -1.36, 2.08, 2.23, WHITE)

    # Vault through the depth of the hood. Inner and outer arcs meet the cornice.
    segments = 24
    points = [(radius * cos(i * tau / (2 * segments)), depth,
               2.20 + radius * sin(i * tau / (2 * segments)))
              for depth in (-2.20, -1.38) for radius in (.67, .87)
              for i in range(segments + 1)]
    stride = segments + 1
    faces = []
    for i in range(segments):
        a, b, c, d = (i + ring * stride for ring in range(4))
        faces.extend(((a, b, b + 1, a + 1), (b, d, d + 1, b + 1),
                      (d, c, c + 1, d + 1), (c, a, a + 1, c + 1)))
    mesh_part("Semicircular entrance hood", points, faces, WHITE)
    inset = [(0, -1.94, 2.19)] + [
        (.69 * cos(i * tau / (2 * segments)), -1.94, 2.19 + .69 * sin(i * tau / (2 * segments)))
        for i in range(segments + 1)
    ]
    mesh_part("Recessed semicircular tympanum", inset,
              [(0, i + 1, i + 2) for i in range(segments)], WHITE)


def build():
    profile("Splayed ground ring", [(0, 1.91), (.09, 1.91), (.19, 1.76)], WHITE)
    profile("Tapered shaft", [(.12, 1.66), (3.40, 1.43)], WHITE)
    entrance()
    profile("Stacked gallery mouldings", [
        (3.22, 1.44), (3.27, 1.53), (3.34, 1.55), (3.39, 1.64),
        (3.48, 1.65), (3.51, 1.74), (3.57, GALLERY_RADIUS), (3.75, GALLERY_RADIUS),
    ], WHITE)
    for i in range(16):
        angle = tau * i / 16
        rod("Gallery stanchion", round_point(1.69, angle, 3.72),
            round_point(1.69, angle, 4.66), .018, PAINTED_METAL)
    for z in (3.99, 4.31, 4.65):
        for i in range(GALLERY_RAIL_SEGMENTS):
            rod("Gallery rail", round_point(1.69, tau * i / GALLERY_RAIL_SEGMENTS, z),
                round_point(1.69, tau * (i + 1) / GALLERY_RAIL_SEGMENTS, z), .017, PAINTED_METAL)

    profile("Lantern drum and sill", [
        (3.72, 1.11), (4.77, 1.11), (4.81, 1.24), (4.98, 1.24), (5.02, 1.17),
    ], WHITE)
    for i in range(12):
        angle = tau * i / 12
        rod("Lantern mullion", round_point(1.135, angle, 4.99),
            round_point(1.135, angle, 6.33), .024, PAINTED_METAL)
    profile("Unlit lamp support", [(5.00, .23), (5.10, .19), (5.45, .12)],
            (.20, .22, .21))
    profile("Unlit lantern optic", [(5.45, .18), (5.69, .18), (5.74, .11)],
            (.39, .48, .48))
    dome = [(6.28, 1.17), (6.34, 1.24), (6.41, 1.23)]
    dome.extend((6.42 + .94 * sin(radians(angle)), 1.20 * cos(radians(angle)))
                for angle in range(0, 86, 10))
    dome.extend(((7.36, .18), (7.43, .12), (7.52, .15), (7.62, .115), (7.66, .035)))
    profile("Domed lantern cap and finial", dome, WHITE)
    rod("Vane spindle", (0, 0, 7.61), (0, 0, HEIGHT - .017), .017, PAINTED_METAL)
    rod("Vane crossbar", (-.20, 0, 7.73), (.23, 0, 7.73), .012, PAINTED_METAL)

    for angle in LADDER_ANGLES:
        elbow = round_point(LADDER_RADIUS, angle, LADDER_RETURN_HEIGHT)
        rod("External ladder stile", round_point(LADDER_RADIUS, angle, 3.75),
            elbow, .019, PAINTED_METAL)
        rod("Ladder return toward cap", elbow,
            round_point(LADDER_TIP_RADIUS, angle, LADDER_RETURN_HEIGHT + .06),
            .019, PAINTED_METAL)
    for i in range(10):
        z = 3.91 + .27 * i
        rod("Ladder rung", round_point(LADDER_RADIUS, LADDER_ANGLES[0], z),
            round_point(LADDER_RADIUS, LADDER_ANGLES[1], z), .017, PAINTED_METAL)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    surface = bpy.data.materials.new("Tower surfaces")
    surface.use_nodes = True
    nodes = surface.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Surface"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .74
    surface.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Tapered shaft"]
    bpy.ops.object.join()
    bpy.context.object.name = "Retired Dangsa tower"
    bpy.context.object.data.name = "Retired Dangsa tower"

    profile("Lantern glass", [(5.02, 1.12), (6.30, 1.12)], WHITE, caps=False)
    glass = bpy.data.materials.new("Tinted lantern glass")
    glass.use_nodes = True
    shader = glass.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (.19, .35, .44, 1)
    shader.inputs["Alpha"].default_value = .27
    shader.inputs["Roughness"].default_value = .24
    glass.surface_render_method = "BLENDED"
    bpy.data.objects["Lantern glass"].data.materials[0] = glass
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    from mathutils import Vector

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    tower = bpy.data.objects["Retired Dangsa tower"]
    heights = [(tower.matrix_world @ v.co).z for v in tower.data.vertices]
    assert abs(min(heights)) < .001 and abs(max(heights) - HEIGHT) < .02
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def front(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -8, z), (0, 1, 0))
        assert hit, (x, z)
        return -point.y

    assert abs(front(0, 3.66) - GALLERY_RADIUS) < .002
    assert front(0, .55) > front(0, 3.10) + .15  # shaft tapers beneath projecting gallery
    assert front(0, .93) - front(0, 3.10) > .45  # projecting entry beneath the shaft
    assert front(.75, 1.3) - front(0, 1.3) > .15  # recessed door between jambs
    assert front(0, 2.99) - front(0, 2.57) > .24  # hood projects ahead of the tympanum
    assert front(0, 6.60) > front(0, 7.25) + .35  # dome curves toward finial
    for angle in LADDER_ANGLES:
        # Probe the return midway and near its inner end, above the dome surface.
        for radius, expected in ((1.29, 6.74), (1.15, 6.77)):
            hit, point, *_ = scene.ray_cast(
                depsgraph, round_point(radius, angle, 8), (0, 0, -1),
            )
            assert hit and abs(point.z - expected) < .02, (angle, radius, point)
    print("GLB geometry passed: tower silhouette, arched entry and both inward ladder returns.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Coastal sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.48, .62, .78, 1)
    background.inputs["Strength"].default_value = .55
    bpy.ops.object.light_add(type="SUN", rotation=(-.75, -.45, -.26))
    bpy.context.object.data.energy = 2.1
    bpy.context.object.data.angle = .10
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 680, 850
    for label, position, target, lens in (
        ("ladder-side", (-10, 10.1, 1.65), (0, 0, 3.94), 54),
        ("ladder-returns", (-5, 7.2, 3.7), (-.72, -.36, 6.33), 96),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
