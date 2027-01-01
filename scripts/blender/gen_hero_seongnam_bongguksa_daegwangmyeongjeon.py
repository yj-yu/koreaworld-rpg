"""Original Bongguksa hall exterior in meters, with the courtyard at Blender -Y."""
import sys
from math import ceil
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, ROOT, box, bracket, mesh, parts, post, random, roof_face, tube,
)

ID = "seongnam-bongguksa-daegwangmyeongjeon"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
XS = (-4.5, -1.65, 1.65, 4.5)
YS = (-3.45, -1.25, 1.1, 3.45)
PLINTH = 1.48


def foundation():
    box("stonework", "mortar", (0, 0, PLINTH / 2), (11.2, 8.7, PLINTH))
    for course in range(4):
        height = (course + 0.5) * 0.36
        for side in (-1, 1):
            for index in range(18):
                x = (index - 8.5) * 0.60 + (course % 2 - 0.5) * 0.25
                box("stonework", "stone", (x, side * 4.34, height),
                    (random.uniform(0.49, 0.61), 0.24, random.uniform(0.29, 0.36)), 0.24)
            for index in range(14):
                y = (index - 6.5) * 0.59 + (course % 2 - 0.5) * 0.22
                box("stonework", "stone", (side * 5.57, y, height),
                    (0.23, random.uniform(0.48, 0.60), random.uniform(0.29, 0.36)), 0.22)
    box("stonework", "stone", (0, 0, 1.46), (11.38, 8.9, 0.12))
    for x, width, count in ((0, 1.67, 8), (4.6, 1.12, 7)):
        for step in range(count):
            height = 1.50 * (step + 1) / count
            box("steps", "stone", (x, -4.47 - (count - step - 0.5) * 0.27, height / 2),
                (width, 0.28, height), 0.18)


def screens(left, right, fixed, leaves=4, side=False):
    width = (right - left) / leaves
    for leaf in range(leaves):
        center = left + (leaf + 0.5) * width

        def member(along, level, span, height, color, depth=0.055, offset=0):
            if side:
                box("screens", color, (fixed + offset, along, level), (depth, span, height))
            else:
                box("screens", color, (along, fixed - offset, level), (span, depth, height))

        member(center, 2.77, width - 0.012, 2.14, "shadow")
        member(center, 1.87, width - 0.015, 0.32, "ochre", offset=0.035)
        member(center, 2.03, width - 0.01, 0.08, "trim", offset=0.054)
        member(center, 3.81, width - 0.01, 0.10, "trim", offset=0.054)
        for fraction in (-0.47, -0.30, -0.15, 0, 0.15, 0.30, 0.47):
            member(center + width * fraction, 2.92, 0.032, 1.76, "lattice", offset=0.062)
        for row in range(13):
            member(center, 2.11 + row * 0.13, width - 0.07, 0.027, "lattice", offset=0.064)


def walls_and_posts():
    for x in XS:
        for y in YS:
            if x not in (XS[0], XS[-1]) and y not in (YS[0], YS[-1]):
                continue
            post("feet", "stone", x, y, [(1.51, 0.27, 0.27), (1.62, 0.28, 0.28),
                 (1.76, 0.21, 0.21)], 12, 0.05)
            post("posts", "wood", x, y, [(1.75, 0.177, 0.177), (3.9, 0.15, 0.15)], 12)
            if y in (YS[0], YS[-1]):
                bracket("column brackets", x, y, 3.95, -1 if y < 0 else 1, 1, 2)
    for a, b in zip(XS, XS[1:]):
        screens(a + 0.14, b - 0.14, YS[0])
        for y in (YS[0], YS[-1]):
            box("frame", "wood", ((a + b) / 2, y, 1.69), (b - a, 0.18, 0.16))
        box("rear wall", "plaster", ((a + b) / 2, YS[-1], 2.8), (b - a, 0.15, 2.37))
    for x in (XS[0], XS[-1]):
        for index, (a, b) in enumerate(zip(YS, YS[1:])):
            if x == XS[-1] and index == 0:
                # One side entrance in a framed infill bay.
                box("side infill", "plaster", (x, b - 0.32, 2.80), (0.16, 0.64, 2.35))
                screens(a + 0.14, b - 0.64, x, leaves=1, side=True)
                continue
            for color, low, high in (("plaster", 1.60, 2.88), ("paint", 2.88, 3.96)):
                box("side infill", color, (x, (a + b) / 2, (low + high) / 2),
                    (0.16, b - a - 0.09, high - low))
            box("frame", "wood", (x, (a + b) / 2, 2.88), (0.25, b - a, 0.12))
        box("frame", "wood", (x, 0, 3.99), (0.22, 7.25, 0.24))
    for y in (YS[0], YS[-1]):
        box("frame", "jade", (0, y, 4.22), (9.48, 0.47, 0.29))
        box("frame", "wood", (0, y, 3.98), (9.48, 0.38, 0.16))
        for x in (-3.08, -0.58, 0.58, 3.08):
            post("flower blocks", "ochre", x, y, [(4.00, 0.10, 0.12),
                 (4.13, 0.19, 0.16), (4.22, 0.12, 0.12)], 8)
    box("plaque", "wood", (0, -3.81, 4.06), (1.48, 0.15, 0.36))
    box("plaque", "shadow", (0, -3.90, 4.06), (1.36, 0.035, 0.25))


def roof_point(u, t, side):
    return (5.74 * u, side * (5.13 + 0.10 * u ** 4) * (1 - t),
            4.74 + 2.94 * t ** 1.43 + (0.29 + 0.17 * t) * u ** 4)


def roof():
    width = 11.48
    columns = ceil(width / 0.36)
    for side in (-1, 1):
        roof_face("gable roof", lambda u, t: roof_point(u, t, side), width)
        for index in range(columns):
            u = -1 + (2 * index + 1) / columns
            x, y, z = roof_point(u, 0, side)
            tube("round tile ends", "tile",
                 [(x, y + side * 0.09, z + 0.008), (x, y - side * 0.20, z + 0.069)],
                 0.083, 10, 0.15)
        for x_side in (-1, 1):
            verge = [roof_point(x_side, i / 12, side) for i in range(13)]
            tube("verges", "lime", [(x, y, z + 0.09) for x, y, z in verge], 0.069, 8)
            tube("verges", "tile", [(x, y, z + 0.17) for x, y, z in verge], 0.065, 8)

    for side in (-1, 1):
        x = side * 5.63
        # Vertical timber boards under each continuous gable verge.
        for index in range(48):
            a = (index - 24) * 0.214
            b = a + 0.209
            def underside(y):
                return roof_point(x / 5.74, 1 - abs(y) / 5.23, 1)[2] - 0.14
            points = [(x, a, 4.50), (x, b, 4.50), (x, b, underside(b)), (x, a, underside(a))]
            mesh("gable boards", "wood", points, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], 0.26)
        box("verges", "wood", (side * 5.62, 0, 4.52), (0.21, 10.32, 0.14))
        box("gable closure", "shadow", (side * 4.51, 0, 4.25), (0.14, 7.05, 0.61))

    ridge = [roof_point(i / 12, 1, 1) for i in range(-12, 13)]
    for color, offset, radius in (("lime", 0.052, 0.099), ("tile", 0.17, 0.108)):
        tube("ridge", color, [(x, y, z + offset) for x, y, z in ridge], radius, 8)
    for side in (-1, 1):
        end = ridge[-1][2]
        tube("ridge tip", "tile", [(side * 5.24, 0, end + 0.11),
             (side * 5.52, 0, end + 0.20), (side * 5.65, 0, end + 0.36),
             (side * 5.72, 0, end + 0.38)], 0.092, 8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    PALETTE.update(wood=(0.26, 0.082, 0.053), jade=(0.07, 0.22, 0.16),
                   tile=(0.108, 0.121, 0.131), lime=(0.62, 0.60, 0.54),
                   stone=(0.42, 0.38, 0.31), mortar=(0.25, 0.23, 0.19),
                   plaster=(0.48, 0.25, 0.085), paint=(0.24, 0.24, 0.17),
                   shadow=(0.060, 0.085, 0.068), lattice=(0.19, 0.35, 0.26))
    random.seed(2206)
    parts.clear()
    foundation()
    walls_and_posts()
    roof()

    material = bpy.data.materials.new("Stone, timber and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.86
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, tint, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = tint
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    bpy.ops.object.join()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.object.name = ID
    bpy.context.object.data.name = ID
    with TemporaryDirectory() as directory:
        raw = Path(directory) / DEST.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(DEST),
             "-vp", "15", "-kn", "-km"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(DEST))
    obj, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
    inverse = obj.matrix_world.inverted()

    def hit(position, direction):
        point, *_ = tree.ray_cast(inverse @ Vector(position), inverse.to_3x3() @ Vector(direction))
        assert point is not None, position
        return obj.matrix_world @ point

    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(point.z for point in points)) < 0.001
    center_ridge = hit((0, 0, 10), (0, 0, -1)).z
    for x in (-5.49, 5.49):
        assert hit((x, 0, 10), (0, 0, -1)).z > center_ridge + 0.32
    for y in (-4.9, 4.9):
        center = hit((0, y, 10), (0, 0, -1)).z
        assert center < center_ridge - 2.6
        for x in (-5.49, 5.49):
            assert hit((x, y, 10), (0, 0, -1)).z > center + 0.20
    for y in (-3.4, 0, 3.4):
        for side in (-1, 1):
            assert abs(hit((side * 7, y, 4.95), (-side, 0, 0)).x - side * 5.63) < 0.02
    for x in XS:
        lower = hit((x, -8, 4.17), (0, 1, 0)).y
        upper = hit((x, -8, 4.34), (0, 1, 0)).y
        assert lower < -3.78 and upper < lower - 0.10, (x, lower, upper)
    print("Verified ground datum, twin lifted gable ends, and two projecting bracket arms at all four front columns.", flush=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.56, 0.64, 0.73, 1)
    background.inputs["Strength"].default_value = 0.65
    bpy.ops.object.light_add(type="SUN", rotation=(0.35, -0.4, 0.1))
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = 0.13
    bpy.ops.mesh.primitive_plane_add(size=150, location=(0, 0, -0.015))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 660
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, lens in (
        ("courtyard", (1.8, -24, 2.1), (0, 0, 4.1), 52),
        ("gable-oblique", (-13, -18, 3.9), (0, 0, 4.0), 43),
    ):
        camera.location = position
        camera.data.lens = lens
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str((ROOT / "audit/regional-landmarks") / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
