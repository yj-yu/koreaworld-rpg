"""Build the Seongbuk-ri pagoda. Pass -- --review to verify and render the exported GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "seocheon-seongbukri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 6.20
FOUNDATION = 2.62
# Spring height, mid-eave span, corner rise, thickness multiplier.
EAVES = ((2.46, 2.91, .115, 1), (3.62, 2.25, .089, .88),
         (4.74, 1.74, .112, .87), (5.68, .86, .029, .55))


def stone(name, profile, tone, position=(0, 0), samples=(-1,)):
    """Create a closed rectangular loft with optional curved eave corners."""
    vertices = []
    for z, width, depth, lift in profile:
        for side in range(4):
            for u in samples:
                x, y = ((u, -1), (1, u), (-u, 1), (-1, -u))[side]
                vertices.append((position[0] + x * width / 2,
                                 position[1] + y * depth / 2, z + lift * abs(u)**6))
    count = 4 * len(samples)
    faces = [tuple(reversed(range(count)))]
    for offset in range(0, len(vertices) - count, count):
        for i in range(count):
            a = offset + i
            b = offset + (i + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["tone"] = tone
    return obj


def dressed(name, bottom, top, width, depth, tone, position=(0, 0), taper=0, bevel=.012):
    return stone(name, (
        (bottom, width - 2 * bevel, depth - 2 * bevel, 0),
        (bottom + bevel, width, depth, 0),
        (top - bevel, width - taper, depth - taper, 0),
        (top, width - taper - 2 * bevel, depth - taper - 2 * bevel, 0),
    ), tone, position)


def framed_body(name, bottom, top, width, post, taper):
    centers = (width - post) / 2
    # The independent wall panels are set just behind the corner posts.
    panel_depth = .19
    wall_center = width / 2 - .024 - panel_depth / 2
    dressed(f"{name} backing behind joints", bottom + .01, top - .01,
            width - .14, width - .14, .82, taper=taper)
    for sign in (-1, 1):
        for across in (-1, 1):
            dressed(f"{name} corner post", bottom, top, post, post, 1.02,
                    (sign * centers, across * centers), taper)
        span = width - 2 * post + taper - .009
        dressed(f"{name} face slab", bottom, top, panel_depth, span, .91,
                (sign * wall_center, 0), taper)
        dressed(f"{name} face slab", bottom, top, span, panel_depth, .94,
                (0, sign * wall_center), taper)


def four_blocks(name, bottom, top, width, top_width, tone):
    piece = width / 2 - .008
    centers = width / 4
    for x in (-1, 1):
        for y in (-1, 1):
            dressed(name, bottom, top, piece, piece, tone, (x * centers, y * centers),
                    (width - top_width) / 2, bevel=.009)


def cut_face_joints(stone_object, offsets, distance, z, height, depth):
    for axis in (0, 1):
        for sign in (-1, 1):
            for offset in offsets:
                center = (offset, distance * sign) if axis == 0 else (distance * sign, offset)
                bpy.ops.mesh.primitive_cube_add(size=1, location=(*center, z))
                cutter = bpy.context.object
                cutter.dimensions = (.014, depth, height) if axis == 0 else (depth, .014, height)
                bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
                bpy.context.view_layer.objects.active = stone_object
                cut = stone_object.modifiers.new("Stone joint", "BOOLEAN")
                cut.operation = "DIFFERENCE"
                cut.object = cutter
                bpy.ops.object.modifier_apply(modifier=cut.name)
                bpy.data.objects.remove(cutter, do_unlink=True)


def build():
    foundation = dressed("Ground slab", 0, .13, FOUNDATION, FOUNDATION, .87)
    four_blocks("Lower plinth course", .12, .32, 2.12, 2.10, .96)
    framed_body("Pedestal", .315, .75, 1.88, .37, 0)
    four_blocks("Pedestal cap", .745, .94, 1.99, 1.96, 1.03)
    framed_body("First body", .933, 2.035, 1.54, .36, .075)

    dressed("Core behind bearing joints", 2.03, 2.224, 1.55, 1.55, .93)
    four_blocks("First roof square bearing", 2.03, 2.224, 1.63, 1.63, .92)
    bearing = stone("First roof flared bearing", (
        (2.215, 1.65, 1.65, 0), (2.27, 1.87, 1.87, 0), (2.463, 2.08, 2.08, 0),
    ), 1.00)
    cut_face_joints(bearing, (0,), 1.16, 2.34, .30, .65)

    for level, (z, span, lift, thickness) in enumerate(EAVES, 1):
        shoulder = span * (.52 if level < 4 else .61)
        roof = stone(f"Surviving roof {level}", (
            (z - .02, span * .71, span * .71, lift * .1),
            (z + .065 * thickness, span * .98, span * .98, lift * .66),
            (z + .125 * thickness, span, span, lift),
            (z + .205 * thickness, span * .992, span * .992, lift),
            (z + .244 * thickness, span * .87, span * .87, lift * .62),
            (z + .284 * thickness, shoulder, shoulder, 0),
        ), 1.015, samples=(-1, -.86, -.65, -.35, 0, .35, .65, .86))
        # Visible roof joints are shallow exterior scores. Concealed joints are unknown.
        if level < 4:
            offsets = (-.36, .36) if level == 1 else (0,)
            cut_face_joints(roof, offsets, span / 2, z + .16, .36, .23)

    for level, (bottom, top, body, low, high, width) in enumerate((
        (2.736, 3.295, .85, 3.295, 3.46, 1.00),
        (3.862, 4.444, .61, 4.444, 4.59, .78),
    ), 2):
        dressed(f"Level {level} seat slab", bottom, bottom + .142, body + .18, body + .18, 1.02)
        dressed(f"Level {level} body stone", bottom + .136, top, body, body, .92, taper=.036)
        dressed(f"Level {level} square bearing", low, high, width, width, .93)
        spring = EAVES[level - 1][0]
        stone(f"Level {level} flared bearing", (
            (high - .008, width + .015, width + .015, 0),
            (high + .05, width * 1.15, width * 1.15, 0),
            (spring, width * 1.32, width * 1.32, 0),
        ), .99)

    dressed("Upper square stone", 4.98, 5.267, .57, .57, .98)
    dressed("Upper plate", 5.26, 5.39, .62, .62, 1.03)
    dressed("Upper neck", 5.385, 5.67, .43, .43, .92)
    dressed("Square block above top plate", 5.827, 6.031, .48, .48, 1.04, bevel=.022)
    stone("Worn crown", ((6.02, .49, .49, 0), (6.09, .43, .43, 0),
                         (6.155, .30, .30, 0), (HEIGHT, .135, .135, 0)), .97)

    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        obj.data.materials.clear()
        colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for vertex, entry in zip(obj.data.vertices, colors.data):
            p = obj.matrix_world @ vertex.co
            shade = obj["tone"] * (1 + .20 * noise_vector(p * 5).x + .09 * noise_vector(p * 23).y)
            entry.color = (.42 * shade, .407 * shade, .374 * shade, 1)
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = foundation
    bpy.ops.object.join()
    bpy.context.object.name = "Seongbuk-ri pagoda"


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + EAVES[0][1] / 2) < .001
        assert abs(max(p[axis] for p in points) - EAVES[0][1] / 2) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        across = Vector((-outward.y, outward.x, 0))

        def reach(z, offset=0):
            start = 3 * outward + offset * across + Vector((0, 0, z))
            hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
            assert hit, (outward, z, offset)
            return point.dot(outward)

        for z in (1.22, 1.75):
            for offset in (-.57, .57):
                assert reach(z, offset) - reach(z) > .015, (outward, z, offset, reach(z, offset), reach(z))
        assert reach(2.19, .20) - reach(2.19) > .008
        assert reach(2.41, .20) - reach(2.41) > .07
        assert reach(2.41, .20) - reach(2.15, .20) > .14
        spans = []
        for z, span, lift, thickness in EAVES:
            middle = reach(z + .125 * thickness, .06)
            assert abs(middle * 2 - span) < .003
            # Shoot down onto the outside lip at mid-face and near the corner.
            top_hits = []
            for offset in (.06, .46 * span):
                start = .485 * span * outward + offset * across + Vector((0, 0, z + .40))
                hit, point, *_ = scene.ray_cast(depsgraph, start, Vector((0, 0, -1)))
                assert hit and z < point.z < z + .40
                top_hits.append(point.z)
            assert top_hits[1] - top_hits[0] > .5 * lift
            spans.append(middle * 2)
        assert spans == sorted(spans, reverse=True) and spans[0] > FOUNDATION

    print("Reimport verified centered level base, four narrowing eaves, upturned corners, "
          "projecting first-body posts and both jointed bearing courses on all faces.", flush=True)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .42

    bpy.ops.object.light_add(type="AREA", location=(-4, -6, 8))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2.4)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 880
    light.data.size = 4
    bpy.ops.object.light_add(type="AREA", location=(4, 1, 5))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((0, 0, 1.8)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = 290
    fill.data.size = 5
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (.18, -12, 2.9), (0, 0, 3.05), 6.85),
        ("first-body-oblique", (4.1, -8, 1.55), (0, 0, 1.53), 4.33),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
