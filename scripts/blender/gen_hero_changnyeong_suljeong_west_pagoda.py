"""Build the Suljeong-ri West Pagoda in meters and review the Y-up GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_changnyeong_suljeong_east_pagoda import CORNERS, perimeter

ROOT = Path(__file__).resolve().parents[2]
ID = "changnyeong-suljeong-west-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def build():
    vertices, faces, colors = [], [], []

    def add_points(points, tone):
        start = len(vertices)
        for point in points:
            position = Vector(point)
            shade = tone + .045 * noise.fractal(position * 4, 1, 2, 3)
            shade += .012 * noise.noise(position * 24)
            vertices.append(point)
            colors.append((shade * 1.10, shade, shade * .83, 1))
        return start

    def bridge(lower, upper, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((lower + i, lower + j, upper + j, upper + i))

    def masonry(rings, tone):
        count = len(rings[0])
        starts = [add_points(ring, tone) for ring in rings]
        faces.append(tuple(reversed(range(starts[0], starts[0] + count))))
        for lower, upper in zip(starts, starts[1:]):
            bridge(lower, upper, count)
        faces.append(tuple(range(starts[-1], starts[-1] + count)))

    def course(profile, tone):
        masonry([perimeter(*ring) for ring in profile], tone)

    def carved_face(side, left, right, bottom, top, motif, depth):
        """Inset a shallow lobed ansang into the face of one pedestal stone."""
        ax, ay = CORNERS[side]
        bx, by = CORNERS[(side + 1) % 4]
        tx, ty = (bx - ax) / 2, (by - ay) / 2
        nx, ny = ty, -tx

        def face_points(outline, depth):
            return [
                (tx * (left + x * (right - left)) + nx * (1.0 - depth),
                 ty * (left + x * (right - left)) + ny * (1.0 - depth),
                 bottom + z * (top - bottom))
                for x, z in outline
            ]

        border = ((0, 0), (.22, 0), (.78, 0), (1, 0), (1, .25), (1, 1),
                  (.73, 1), (.57, 1), (.50, 1), (.43, 1), (.27, 1),
                  (0, 1), (0, .25))
        edge = add_points(face_points(border, .008), .34)
        face = add_points(face_points([(x * .97 + .015, z * .98 + .01)
                                       for x, z in border], 0), .35)
        # Bridge a planar ring from the outer boundary toward the face center.
        bridge(edge, face, len(border))
        if motif:
            rim = add_points(face_points(motif, 0), .35)
            bed = add_points(face_points([(x * .92 + .04, z * .94 + .03)
                                          for x, z in motif], depth), .32)
            bridge(face, rim, len(border))
            bridge(rim, bed, len(border))
            face = bed
        faces.append(tuple(range(face, face + len(border))))

    # NRICH 2018 pp. 56-59. Horizontal spans regularize the measured faces.
    course([(0, 3.246), (.018, 3.246), (.045, 3.246), (.050, 3.19)], .29)
    masonry([perimeter(z, 3.19, setback=.016, piers=(.34, .66))
             for z in (.050, .219)], .31)
    course([(.219, 3.25), (.232, 3.28), (.349, 3.28), (.359, 3.25),
            (.384, 2.25), (.406, 2.20), (.439, 2.12),
            (.439, 2.055), (.485, 2.055)], .36)
    course([(.485, 1.981), (1.285, 1.981)], .27)
    ansang = ((.16, .14), (.28, .09), (.72, .09), (.84, .14),
                 (.89, .29), (.87, .64), (.72, .76), (.57, .78),
                 (.50, .85), (.43, .78), (.28, .76), (.13, .64), (.11, .29))
    # The south central slab carries an irregular, unfinished door incision.
    door = ((.23, .17), (.32, .15), (.70, .15), (.77, .19), (.78, .32),
            (.77, .69), (.71, .68), (.60, .63), (.50, .59),
            (.40, .57), (.29, .55), (.22, .52), (.22, .30))
    for side in range(4):
        carved_face(side, -1, -.286, .485, 1.285, ansang, .009)
        carved_face(side, -.283, .280, .485, 1.285, door if side == 0 else (), .006)
        carved_face(side, .283, 1, .485, 1.285, ansang, .009)
    course([(1.285, 2.11), (1.37, 2.11), (1.37, 2.23), (1.38, 2.244),
            (1.462, 2.244), (1.47, 2.224), (1.492, 1.223),
            (1.492, 1.17), (1.543, 1.17), (1.543, 1.07),
            (1.594, 1.07)], .37)

    # Body span and height, then roof span, rise, corner lift and top seat width.
    stories = (
        (1.007, .942, 1.840, .564, .042, .96),
        (.850, .475, 1.506, .494, .053, .73),
        (.639, .358, 1.218, .406, .033, .44),
    )
    z = 1.594
    for index, (body, height, eave, rise, lift, seat) in enumerate(stories):
        masonry([perimeter(h, body, setback=.023 if index == 0 else .015)
                 for h in (z, z + height)], .36)
        z += height
        soffit = (.20, .171, .137)[index]
        fascia = (.078, .066, .055)[index]
        overhang = (.09, .08, .06)[index]
        rings = []
        for step in range(5):
            width = body + .07 + (eave - 2 * overhang - body - .07) * step / 4
            rings.extend(((z + soffit * step / 5, width),
                          (z + soffit * (step + 1) / 5, width)))
        rim = z + soffit
        ridge = z + rise - .052
        rings.extend(((rim, eave - .025), (rim + fascia * .2, eave),
                      (rim + fascia, eave, lift),
                      (rim + fascia + (ridge - rim - fascia) * .38,
                       eave * .82, lift * .53),
                      (ridge, seat + .12), (ridge, seat + .08),
                      (ridge + .025, seat + .08), (ridge + .025, seat),
                      (z + rise, seat)))
        course(rings, .34 + index * .016)
        z += rise

    course([(z, .383), (z + .133, .383), (z + .161, .52),
            (z + .207, .52), (z + .221, .47), (z + .250, .47)], .38)
    crown_base = z + .250
    crown = ((0, .182), (.032, .205), (.085, .199), (.138, .168),
             (.163, .126), (.192, .135), (.236, .132), (.276, .151),
             (.311, .118), (.345, .067), (5.463 - crown_base, .008))
    masonry([[(radius * cos(2 * pi * i / 32), radius * sin(2 * pi * i / 32),
               crown_base + height) for i in range(32)] for height, radius in crown], .39)

    mesh = bpy.data.meshes.new("Granite courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = tuple((min(p[i] for p in points), max(p[i] for p in points)) for i in range(3))
    expected = ((-1.64, 1.64), (-1.64, 1.64), (0.0, 5.463))
    assert all(abs(a - b) < 1e-5 for pair, target in zip(bounds, expected)
               for a, b in zip(pair, target)), bounds

    # Sample the bed of each flanking recess and the center stone on all faces.
    tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
    inverse = obj.matrix_world.inverted()
    for side in range(4):
        ax, ay = CORNERS[side]
        bx, by = CORNERS[(side + 1) % 4]
        tangent = Vector(((bx - ax) / 2, (by - ay) / 2, 0))
        normal = Vector((tangent.y, -tangent.x, 0))
        for offset, depth in ((-.64, .009), (0, .006 if side == 0 else 0), (.64, .009)):
            start = tangent * offset + normal * 2 + Vector((0, 0, .90))
            point, _, _, distance = tree.ray_cast(inverse @ start,
                                                  inverse.to_3x3() @ -normal)
            assert point is not None and abs(distance - (1 + depth)) < .0002, (side, offset, distance)
    print("Reimport verified bounds and eight pedestal recesses and the incised south door.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.46, .52, .61, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .65
    light = bpy.data.lights.new("Sun", "SUN")
    light.energy = 2.8
    light.angle = .12
    sun = bpy.data.objects.new("Sun", light)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((.68, .40, -.60)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 48
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    views = (
        ("southeast", (7.1, -10.4, 2.2), (0, 0, 2.7), (720, 840)),
        ("south-pedestal", (1.1, -4.7, 1.37), (0, 0, 1.0), (840, 600)),
    )
    for label, location, target, resolution in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
