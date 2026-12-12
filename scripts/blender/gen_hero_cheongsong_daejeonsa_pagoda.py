"""Build the standing Daejeonsa pagoda. Pass -- --review to check the exported mesh."""

from math import exp
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_geoje_ajudong_pagoda import masonry, side_point, solid

ROOT = Path(__file__).resolve().parents[2]
ASSET = "cheongsong-daejeonsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.60
FOOTING = 2.50
# Estimated body base, soffit base, roof seat, body span and eave span in meters.
STORIES = (
    (1.52, 2.01, 2.34, .84, 1.54),
    (2.34, 2.60, 2.88, .69, 1.29),
    (2.88, 3.08, 3.31, .55, 1.06),
)
SOFFIT_SPANS = (.64, .72, .80, .88)
COURSE_HEIGHT = .031


def level(name, section):
    return masonry(name, [(z, span, 0, 0) for z, span in section])


def roof(index, bottom, seat, span):
    profiles = []
    for step, fraction in enumerate(SOFFIT_SPANS):
        z = bottom + step * COURSE_HEIGHT
        width = span * fraction
        profiles.extend(((z, width - .012, 0, 0),
                         (z + .006, width, 0, 0),
                         (z + COURSE_HEIGHT, width, 0, 0)))
    fascia = bottom + len(SOFFIT_SPANS) * COURSE_HEIGHT
    profiles.extend(((fascia, span * .98, .021, 0),
                     (fascia + .011, span, .023, 0),
                     (fascia + .038, span * .994, .025, 0),
                     (fascia + .052, span * .96, .022, 0),
                     (seat - .025, span * .64, .006, 0),
                     (seat, span * .58, 0, 0)))
    masonry(f"Eave and four soffit steps {index}", profiles)


def carved_panel(side, center, variation):
    # Procedural low relief of the standing figure's mass. The historic
    # iconography and the worn surface are generalized.
    width, height, bottom = .54, .68, .65
    cols, rows = 18, 24
    points = []
    for j in range(rows + 1):
        v = j / rows
        for i in range(cols + 1):
            u = i / cols
            x = (u - .5) * 2
            lean = variation * (v - .27)
            head = exp(-((x - lean)**2 / .040 + (v - .77)**2 / .006))
            torso = exp(-((x - lean)**2 / .13 + (v - .53)**2 / .020))
            skirt = exp(-((x + lean)**2 / .18 + (v - .29)**2 / .023))
            arms = exp(-((abs(x - lean) - .32 - .26 * (v - .46))**2 / .040
                         + (v - .52)**2 / .013))
            edge = min(1, u * 12, (1 - u) * 12, v * 12, (1 - v) * 12)
            relief = edge * (.032 * head + .027 * torso + .020 * skirt + .013 * arms)
            along, z = center + (u - .5) * width, bottom + v * height
            grain = noise(Vector(side_point(side, along, .730, z)) * 23)
            points.append(side_point(side, along, .730 + relief + .003 * grain, z))

    stride = cols + 1
    faces = [(j * stride + i, j * stride + i + 1,
              (j + 1) * stride + i + 1, (j + 1) * stride + i)
             for j in range(rows) for i in range(cols)]
    name = f"Historic relief panel {side + 1}"
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    panel = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(panel)
    for polygon in mesh.polygons:
        polygon.use_smooth = True


def build():
    footing = level("Chamfered lower footing", (
        (0, FOOTING), (.041, FOOTING), (.13, 2.37), (.18, 2.33)))
    level("Lower pedestal panels", ((.17, 2.32), (.40, 2.32)))
    for side in range(4):
        for offset in (-.40, .40):
            solid("Lower pedestal pilaster", [
                [side_point(side, offset - .058, 1.15, z),
                 side_point(side, offset - .058, 1.174, z),
                 side_point(side, offset + .058, 1.174, z),
                 side_point(side, offset + .058, 1.15, z)]
                for z in (.18, .40)])
    level("Lower pedestal cap", ((.385, 2.35), (.45, 2.35), (.62, 1.64), (.65, 1.54)))
    level("Upper pedestal backing", ((.642, 1.455), (1.348, 1.455)))
    masonry("Upper pedestal corner piers", (
        (.642, 1.49, 0, .031), (1.348, 1.49, 0, .031)))
    for side in range(4):
        for center in (-.279, .279):
            carved_panel(side, center, (.20 + side * .07) * (1 if center < 0 else -1))
    level("Upper pedestal cap", (
        (1.333, 1.61), (1.387, 1.80), (1.444, 1.80), (1.495, 1.62),
        (1.506, 1.04), (1.526, .96)))

    for index, (bottom, soffit, seat, width, span) in enumerate(STORIES, 1):
        masonry(f"Body with corner pilasters {index}", (
            (bottom, width, 0, 0), (bottom + .016, width, 0, .009),
            (soffit - .012, width * .97, 0, .009), (soffit + .005, width * .97, 0, 0)))
        roof(index, soffit, seat, span)
    level("Square finial seat", ((3.31, .39), (3.36, .39), (3.39, .31)))
    level("Stacked finial", ((3.39, .25), (3.418, .29), (3.448, .23),
                            (3.475, .24), (3.498, .17), (3.532, .18),
                            (3.565, .13), (HEIGHT, .06)))

    stone = bpy.data.materials.new("Granite")
    stone.use_nodes = True
    shader = stone.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    vertex_color = stone.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = "Stone"
    stone.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        aged = obj.name.startswith("Historic")
        rgb = (.39, .355, .275) if aged else (.53, .516, .475)
        colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for vertex, color in zip(obj.data.vertices, colors.data):
            p = vertex.co
            strength = .57 if aged else .23
            tone = 1 + strength * noise(p * 4) + .12 * noise(p * 37)
            color.color = tuple(channel * tone for channel in rgb) + (1,)
        obj.data.materials.append(stone)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = "Daejeonsa three-story pagoda"


def verify(scene):
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + FOOTING / 2) < .001
        assert abs(max(p[axis] for p in points) - FOOTING / 2) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in range(4):
        direction = Vector(side_point(side, 0, -1, 0))

        def reach(z, offset=0):
            origin = Vector(side_point(side, offset, 3, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit, (side, z, offset)
            return -point.dot(direction)

        for _, soffit, _, _, span in STORIES:
            for step, fraction in enumerate(SOFFIT_SPANS):
                z = soffit + step * COURSE_HEIGHT + .015
                assert abs(reach(z) - span * fraction / 2) < .002
            assert abs(reach(soffit + 4 * COURSE_HEIGHT + .032) - span / 2) < .005
        for center in (-.279, .279):
            z = .65 + .68 * .53
            assert reach(z, center) - reach(z, center + .25) > .014

    print("Verified centered base, height, three eave spans, four soffit steps "
          "per roof on all four faces and measurable relief on all eight panels.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 700
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Courtyard ambient")
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .40
    bpy.ops.object.light_add(type="AREA", location=(-3.5, -4, 4.5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 580
    light.data.size = 2.8
    bpy.ops.object.light_add(type="AREA", location=(4, -1, 3))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((0, 0, 1.3)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = 110
    fill.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("courtyard", (3.2, -7, 3), (0, 0, 1.8), 4.35),
        ("soffits-and-panels", (-3, -6, 1.2), (0, 0, 1.95), 3.03),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
