"""Build the Gageodo tower and optionally verify and render the exported GLB."""

from math import radians, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_palmido_old_lighthouse import (
    AUDIT, ROOT, WHITE, block, mesh_part, profile, rod, round_point,
)

ASSET = "sinan-gageodo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
IRON = (.035, .044, .047)
GLAZING = (.052, .088, .113)
HEIGHT = 7.60
GALLERY_RADIUS = 1.53
CORBELS = 18
LADDER_ANGLE = radians(115)


def entrance():
    panel = (.61, .63, .61)
    block("Porch side walls and backing", -.88, .88, -1.58, -.68, 0, 2.59, WHITE)
    for side in (-1, 1):
        x0, x1 = sorted((side * .55, side * .89))
        block("Porch side return", x0, x1, -1.91, -1.555, 0, 2.59, WHITE)
        x0, x1 = sorted((side * .65, side * .85))
        block("Pilaster", x0, x1, -1.98, -1.895, .16, 2.80, WHITE)
        for z, height in ((.04, .21), (2.67, .10), (2.80, .10)):
            block("Pilaster trim", x0 - .04, x1 + .04, -2.01, -1.90, z, z + height, WHITE)
    block("Sill", -.57, .57, -1.91, -1.56, 0, .07, WHITE)
    block("Recessed door backing", -.55, .55, -1.68, -1.56, .07, 2.59, panel)
    for left, right in ((-.46, -.035), (.035, .46)):
        block("Door light", left, right, -1.705, -1.679, 1.20, 2.12, GLAZING)
        block("Transom light", left, right, -1.705, -1.679, 2.25, 2.39, GLAZING)
    block("Door meeting stile", -.029, .029, -1.72, -1.67, .07, 2.43, WHITE)
    block("Door lintel", -.58, .58, -1.79, -1.55, 2.43, 2.60, WHITE)
    for z, width, depth, thickness in (
        (2.59, .88, 1.91, .25), (2.84, .94, 2.025, .09),
        (2.93, .98, 2.04, .075), (3.005, .90, 1.97, .07),
    ):
        block("Porch parapet and cornice", -width, width, -depth, -.70,
              z, z + thickness, WHITE)
    block("Raised center of parapet", -.23, .23, -1.98, -1.83, 3.06, 3.15, WHITE)


def build():
    profile("Circular base and shaft", [
        (0, 1.24), (.07, 1.24), (.11, 1.21), (.70, 1.21),
        (.76, 1.17), (3.42, 1.15), (3.56, 1.16),
    ], WHITE)
    entrance()
    profile("Gallery mouldings and deck", [
        (3.46, 1.15), (3.51, 1.21), (3.57, 1.21), (3.64, 1.25),
        (3.70, 1.29), (3.95, 1.33), (4.02, 1.43), (4.06, GALLERY_RADIUS),
        (4.20, GALLERY_RADIUS), (4.24, 1.49),
    ], WHITE)

    # Radial stone blocks project through the curved fascia below the slab.
    for index in range(CORBELS):
        angle = tau * index / CORBELS
        normal = Vector(round_point(1, angle, 0))
        tangent = Vector((-normal.y, normal.x, 0))
        points = [tuple(normal * radius + tangent * offset + Vector((0, 0, z)))
                  for z, outer in ((3.73, 1.335), (4.08, 1.50))
                  for radius, offset in ((1.23, -.093), (outer, -.093),
                                         (outer, .093), (1.23, .093))]
        mesh_part("Gallery corbel", points,
                  [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                   (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], WHITE)
    rail_radius = 1.47
    for height in (4.62, 4.93):
        profile("Gallery rail", [(height - .016, rail_radius - .018),
                                 (height - .016, rail_radius + .018),
                                 (height + .016, rail_radius + .018),
                                 (height + .016, rail_radius - .018),
                                 (height - .016, rail_radius - .018)], IRON, caps=False)
    for index in range(28):
        angle = tau * index / 28
        rod("Gallery picket", round_point(rail_radius, angle, 4.22),
            round_point(rail_radius, angle, 4.94), .017, IRON)
    profile("Lantern drum and sill", [
        (4.20, .94), (5.11, .89), (5.17, .97), (5.26, .97), (5.32, .90),
    ], WHITE)
    profile("Blue grey lantern glazing", [(5.30, .87), (6.54, .87)], GLAZING)
    for index in range(12):
        angle = tau * (index + .5) / 12
        rod("Lantern mullion", round_point(.878, angle, 5.30),
            round_point(.878, angle, 6.58), .023, IRON)
    profile("Conical lantern cap and finial", [
        (6.52, .90), (6.56, .96), (6.63, .95), (6.68, .88),
        (6.92, .70), (7.18, .49), (7.36, .27), (7.41, .12),
        (7.44, .12), (7.47, .155), (7.54, .155), (7.60, .085),
    ], WHITE)
    rod("Weather vane spindle", (0, 0, 7.54), (0, 0, 7.79), .014, IRON)
    rod("Weather vane crossbar", (-.18, 0, 7.71), (.18, 0, 7.71), .011, IRON)

    angles = [LADDER_ANGLE + offset for offset in (-.165, .165)]
    for angle in angles:
        rod("External lantern ladder stile", round_point(1.13, angle, 4.23),
            round_point(1.04, angle, 6.75), .022, IRON)
    for index in range(10):
        height = 4.41 + .25 * index
        radius = 1.13 - (height - 4.23) * .09 / 2.52
        rod("External lantern ladder rung", round_point(radius, angles[0], height),
            round_point(radius, angles[1], height), .017, IRON)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Tower surfaces")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Surface"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .75
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Circular base and shaft"]
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    tower = bpy.data.objects[ASSET]
    positions = [tower.matrix_world @ vertex.co for vertex in tower.data.vertices]
    assert abs(min(point.z for point in positions)) < .001
    assert abs(max(point.z for point in positions) - 7.79) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def reach(angle, height, across=0):
        outward = Vector(round_point(1, angle, 0))
        tangent = Vector((-outward.y, outward.x, 0))
        origin = 8 * outward + across * tangent + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(depsgraph, origin, -outward)
        assert hit, (angle, height, across)
        return point.dot(outward)

    assert abs(reach(0, 4.15) - GALLERY_RADIUS) < .002
    assert reach(0, 4.15) - reach(0, 3.32) > .35
    assert reach(0, 6.60) - reach(0, 7.23) > .45
    assert reach(0, 1.80, .74) - reach(0, 1.80, .23) > .23
    for index in range(CORBELS):
        angle = tau * index / CORBELS
        assert reach(angle, 3.92) - reach(angle + tau / (2 * CORBELS), 3.92) > .08
    print("Verified tower silhouette, recessed door and all 18 projecting gallery corbels.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Coastal sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.47, .58, .75, 1)
    background.inputs["Strength"].default_value = .58
    for position, energy in (((-4, -6, 8), 2.15), ((4, 1, 2), .55)):
        bpy.ops.object.light_add(type="SUN")
        sun = bpy.context.object
        sun.rotation_euler = Vector(tuple(-value for value in position)).to_track_quat("-Z", "Y").to_euler()
        sun.data.energy = energy
        sun.data.angle = .13
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for label, eye, target, lens, resolution in (
        ("approach", (6, -14, 1.05), (0, -.16, 3.87), 50, (680, 850)),
        ("gallery-detail", (7.3, 5.3, 2.84), (0, 0, 4.60), 77, (820, 660)),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
