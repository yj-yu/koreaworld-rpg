"""Generate the Bocheonsa stupa and review its exported geometry in Blender."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, stone

ASSET = "uiryeong-bocheonsa-stupa"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.35
PLINTH = 2.12
SIDES = 8
HALF_ANGLE = pi / SIDES
FACET_SAMPLES = 16


def facet_point(side, across, radius, height):
    angle = side * 2 * HALF_ANGLE
    tangent = across * radius * sin(HALF_ANGLE)
    depth = radius * cos(HALF_ANGLE)
    return (tangent * cos(angle) + depth * sin(angle),
            tangent * sin(angle) - depth * cos(angle), height)


def octagon(name, courses, material, shade=1):
    stone(name, [[facet_point(side, -1, radius, height) for side in range(SIDES)]
                 for height, radius in courses], material, shade)


def petal_cap(material):
    rings = []
    for z, radius, petal_depth, phase in (
        (1.42, .43, 0, 0), (1.47, .53, .014, 0), (1.52, .61, .031, 0),
        (1.56, .66, .010, 0), (1.59, .685, .011, pi),
        (1.625, .713, .025, pi), (1.665, .729, 0, pi),
    ):
        points = []
        for index in range(128):
            angle = index * pi / 64
            r = radius + petal_depth * (.5 + .5 * cos(16 * angle + phase))**2
            points.append((r * sin(angle), -r * cos(angle), z))
        rings.append(points)
    stone("Two overlapping lotus relief rows", rings, material)


def facet_relief(name, side, polygon, reach, material, radius=.46):
    rings = []
    center_u = sum(point[0] for point in polygon) / len(polygon)
    center_z = sum(point[1] for point in polygon) / len(polygon)
    angle = side * 2 * HALF_ANGLE
    for outward, scale in ((-.012, 1), (reach * .58, 1), (reach, .85)):
        ring = []
        for u, z in polygon:
            tangent = center_u + (u - center_u) * scale
            depth = radius * cos(HALF_ANGLE) + outward
            ring.append((tangent * cos(angle) + depth * sin(angle),
                         tangent * sin(angle) - depth * cos(angle),
                         center_z + (z - center_z) * scale))
        rings.append(ring)
    stone(name, rings, material, .97)


def roof(material):
    rings = []
    for z, radius, rise, rib in (
        (2.46, .48, 0, 0), (2.49, .55, 0, 0), (2.53, .61, 0, 0),
        (2.65, .91, .02, 0), (2.72, .94, .045, .155),
        (2.754, .81, .026, .162), (2.82, .63, .015, .154),
        (2.92, .46, .006, .136), (3.075, .30, 0, .073),
        (3.22, .235, 0, 0), (3.24, .235, 0, 0),
    ):
        rings.append([
            facet_point(side, across, radius, z + rise * across**2 + rib * across**14)
            for side in range(SIDES)
            for across in (2 * i / FACET_SAMPLES - 1 for i in range(FACET_SAMPLES))
        ])
    stone("Heavy roof with eight raised hips", rings, material)
    octagon("Surviving octagonal crown seat",
            ((3.24, .211), (3.32, .208), (HEIGHT, .19)), material, .91)

    # The ends are eroded floral reliefs. Use a shallow lobed approximation
    # on each hip, following the outward face rather than adding a finial.
    for side in range(SIDES):
        corner = side - .5
        polygon = []
        for index in range(40):
            theta = index * pi / 20
            lobes = .92 + .08 * cos(theta * 5)
            polygon.append((.064 * cos(theta) * lobes, 2.83 + .117 * sin(theta) * lobes))
        facet_relief("Lobed hip-end carving", corner, polygon, .018, material,
                     radius=.936 / cos(HALF_ANGLE))
        for lobe in range(5):
            angle = lobe * 2 * pi / 5
            petal = []
            for index in range(12):
                theta = index * pi / 6
                u = .030 + .023 * cos(theta)
                v = .010 * sin(theta)
                petal.append((u * cos(angle) - v * sin(angle),
                              2.83 + 1.6 * (u * sin(angle) + v * cos(angle))))
            facet_relief("Shallow petal on hip-end carving", corner, petal, .005, material,
                         radius=.953 / cos(HALF_ANGLE))


def build(material):
    stone("Square ground slab", [
        [(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)]
        for z, h in ((0, 1.035), (.035, PLINTH / 2), (.188, 1.04), (.22, 1.012))
    ], material, .91)
    octagon("Lower octagonal platform",
            ((.22, .71), (.258, .76), (.465, .77), (.51, .795)), material, .89)
    octagon("Dividing belt and bowed lower pedestal",
            ((.51, .795), (.55, .805), (.585, .760), (.63, .75),
             (.79, .695), (.95, .67), (.986, .598), (1.02, .53),
             (1.052, .495)), material, .97)
    octagon("Faceted middle support with molded feet",
            ((1.052, .47), (1.081, .47), (1.106, .486), (1.145, .477),
             (1.182, .44), (1.30, .421), (1.397, .432), (1.42, .443)), material)
    petal_cap(material)
    octagon("Three bearing ledges above the lotus",
            ((1.665, .728), (1.69, .72), (1.695, .67), (1.74, .65),
             (1.744, .596), (1.788, .57), (1.792, .505), (1.826, .48)), material)
    octagon("Octagonal body beneath the roof",
            ((1.826, .46), (1.875, .46), (2.12, .447),
             (2.40, .458), (2.46, .48)), material, 1.03)

    for side in range(SIDES):
        for x in (-.138, .138):
            facet_relief("Body pilaster", side,
                         [(x - .012, 1.84), (x + .012, 1.84),
                          (x + .012, 2.448), (x - .012, 2.448)],
                         .013, material)
    for left, low, right, high in (
        (-.093, 1.872, -.080, 2.245), (.080, 1.872, .093, 2.245),
        (-.093, 2.245, .093, 2.26), (-.093, 1.866, .093, 1.881),
        (-.024, 2.028, .024, 2.064),
    ):
        facet_relief("Single false door and lock", 0,
                     [(left, low), (right, low), (right, high), (left, high)],
                     .010, material)
    roof(material)


def verify(scene):
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, expected in enumerate((PLINTH, PLINTH, HEIGHT)):
        values = [p[axis] for p in points]
        assert abs(max(values) - min(values) - expected) < 1e-5
        assert abs(min(values) - (-PLINTH / 2 if axis < 2 else 0)) < 1e-5

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in range(SIDES):
        for across, expected in ((-1, 2.942), (0, 2.754)):
            x, y, _ = facet_point(side, across, .81, 0)
            hit, position, *_ = scene.ray_cast(depsgraph, (x, y, 4), (0, 0, -1))
            assert hit and abs(position.z - expected) < .001, (side, across, position)
        # All eight tips carry relief beyond the corresponding octagon vertex.
        x, y, _ = facet_point(side - .5, 0, 1.20, 0)
        inward = -Vector((x, y, 0)).normalized()
        hit, position, *_ = scene.ray_cast(depsgraph, (x, y, 2.83), inward)
        assert hit and position.dot(-inward) > .944, (side, position)
    print("GLB checks passed: centered base, height, eight raised hips and eight projecting end carvings.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.38, .43, .50, 1)
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 470
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, location, target, lens in (
        ("approach", (-1.6, -5.8, 1.66), (0, 0, 1.70), 49),
        ("roof-detail", (2.0, -2.9, 3.13), (0, 0, 2.81), 50),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Square ground slab"]
    bpy.ops.object.join()
    bpy.context.object.name = "Bocheonsa stupa"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
