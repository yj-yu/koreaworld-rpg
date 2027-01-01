"""Build the relocated Seokbul waiting room. Pass --review to reimport and render."""

from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
NAME = "yangpyeong-seokbul-station"
OUTPUT = ROOT / "public/models/heroes" / f"{NAME}.glb"
BLUE = (.022, .142, .32)
RED = (.53, .043, .04)
CREAM = (.78, .72, .60)
WOOD = (.51, .27, .088)
GLASS = (.05, .109, .114)


def closed_mesh(name, vertices, faces, material):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    part = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(part)
    part.data.materials.append(material)
    return part


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = bpy.data.materials.new("Paint and joinery")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .66
    vertices, faces, colors = [], [], []

    def solid(points, surface, tone):
        start = len(vertices)
        vertices.extend(points)
        colors.extend([(*tone, 1)] * len(points))
        faces.extend(tuple(start + index for index in face) for face in surface)

    def prism(section, start, end, tone, cross=False):
        points = [(a, b, z) if cross else (b, a, z)
                  for a in (start, end) for b, z in section]
        count = len(section)
        caps = [tuple(range(count)), tuple(range(count, 2 * count))]
        sides = [(i, (i + 1) % count, (i + 1) % count + count, i + count)
                 for i in range(count)]
        solid(points, caps + sides, tone)

    def box(x0, x1, y0, y1, z0, z1, tone):
        prism([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, tone)

    def gable(lo, hi, front, rear, eave, ridge, cross=False):
        mid = (lo + hi) / 2
        prism([(lo, .12), (hi, .12), (hi, eave), (mid, ridge),
               (lo, eave)], front, rear, BLUE, cross)
        for edge in (lo - .24, hi + .24):
            edge_height = eave - (ridge - eave) * .24 / ((hi - lo) / 2)
            roof = [(edge, edge_height), (mid, ridge), (mid, ridge + .14),
                    (edge, edge_height + .14)]
            prism(roof, front - .25, rear + .25, RED, cross)
            fascia = [(x, z - .055) for x, z in roof]
            prism(fascia, front - .28, front - .23, (.61, .052, .044), cross)
            prism(fascia, rear + .23, rear + .28, (.61, .052, .044), cross)
            panels = round((rear - front) / .38)
            for index in range(1, panels):
                row = front + index * (rear - front) / panels
                seam = [(edge, edge_height + .14), (mid, ridge + .14),
                        (mid, ridge + .168), (edge, edge_height + .168)]
                prism(seam, row, row + .025, (.63, .063, .055), cross)

    def window(center, plane, width, bottom, height, cross=False):
        left, right = center - width / 2, center + width / 2
        top = bottom + height

        def panel(a, b, low, high, depth, tone):
            prism([(a, low), (b, low), (b, high), (a, high)],
                  plane - depth, plane + .017, tone, cross)

        panel(left - .11, right + .11, bottom - .1, top + .1, .036, (.092, .074, .051))
        panel(left, right, bottom, top, .047, GLASS)
        for i in range(5):
            x = left + i * width / 4
            panel(x - .025, x + .025, bottom, top, .076, WOOD)
        for i in range(5):
            z = bottom + i * height / 4
            panel(left, right, z - .022, z + .022, .075, WOOD)
        panel(left - .12, right + .12, bottom - .10, bottom - .026, .13, CREAM)
        panel(left - .16, right + .16, top + .045, top + .15, .125, CREAM)

    # Each plinth follows its wall. The front entrance sits below the tall gable.
    box(-4.55, -.90, -3.48, 3.48, 0, .12, CREAM)
    box(-4.84, -4.55, -.87, 2.51, 0, .12, CREAM)
    box(-.90, 4.55, -4.20, 3.48, 0, .12, CREAM)
    gable(-4.55, -.90, -3.48, 3.48, 3.25, 4.24)
    gable(-.08, 4.10, -2.42, 3.48, 4.22, 6.72)
    box(-.91, -.07, -2.42, 3.48, .12, 3.43, BLUE)
    prism([(-1.02, 3.43), (-.03, 3.53), (-.03, 3.64), (-1.02, 3.54)],
          -2.64, 3.70, RED)
    box(4.10, 4.55, -2.42, 3.48, .12, 2.82, BLUE)
    gable(-.87, 2.51, -4.84, -2.79, 3.28, 4.50, cross=True)

    # The annex has real breaks for the entry and lights, with inset panels.
    # Cut the entry all the way to the threshold by building the left and right
    # apron independently of the two glazed door leaves.
    box(-.90, 1.44, -4.20, -2.37, .12, 1.18, CREAM)
    box(3.10, 4.55, -4.20, -2.37, .12, 1.18, CREAM)
    box(-.90, 4.55, -4.20, -2.37, 2.41, 2.65, CREAM)
    for x0, x1 in [(-.90, -.78), (.44, .54), (1.34, 1.44), (3.10, 3.20), (4.43, 4.55)]:
        box(x0, x1, -4.20, -2.37, 1.18, 2.41, CREAM)
    for x0, x1 in [(-.78, .44), (.54, 1.34), (3.20, 4.43)]:
        box(x0, x1, -4.15, -4.10, 1.18, 2.41, GLASS)
    for x0 in (1.44, 2.27):
        box(x0, x0 + .83, -4.15, -4.11, .12, 2.41, GLASS)
        box(x0, x0 + .055, -4.19, -4.14, .12, 2.41, CREAM)
        box(x0, x0 + .83, -4.192, -4.14, .12, .18, CREAM)
    box(3.045, 3.10, -4.19, -4.14, .12, 2.41, CREAM)
    for z in (.31, .51, .71, .91, 1.11):
        for x0, x1 in [(-.89, 1.44), (3.10, 4.54)]:
            box(x0, x1, -4.215, -4.199, z, z + .015, (.60, .55, .447))
    prism([(-4.45, 2.62), (-2.40, 3.65), (-2.40, 3.77), (-4.45, 2.74)],
          -1.15, 4.80, (.29, .075, .057), cross=True)
    box(-1.15, 4.80, -4.49, -4.39, 2.56, 2.74, RED)
    box(-1.16, 4.81, -4.52, -4.45, 2.70, 2.76, (.57, .42, .22))

    window(-2.73, -3.48, .95, 1.06, 1.07)
    window(-2.44, -4.55, 1.01, 1.04, 1.08, cross=True)
    window(.80, -4.84, 1.04, 1.04, 1.08, cross=True)
    box(-4.63, -4.56, -1.06, -1.00, .12, 3.65, (.36, .34, .28))

    # Plain raised Hangul from original stroke outlines.
    letters = [
        [[(.04, .51), (.23, .91), (.40, .51)], [(.48, .71), (.73, .71)],
         [(.73, .48), (.73, .95)], [(.16, .33), (.73, .33), (.73, .04)]],
        [[(.12, .94), (.12, .68), (.72, .68), (.72, .94)], [(.12, .82), (.72, .82)],
         [(.04, .55), (.80, .55)], [(.42, .55), (.42, .43)],
         [(.13, .34), (.72, .34), (.72, .21), (.13, .21), (.13, .07), (.75, .07)]],
        [[(.38, .74), (.33, .88), (.21, .92), (.08, .86), (.045, .73), (.09, .60),
          (.22, .56), (.34, .61), (.38, .74)], [(.41, .81), (.70, .81)],
         [(.41, .64), (.70, .64)], [(.72, .52), (.72, .95)],
         [(.14, .36), (.72, .36), (.72, .06)]],
    ]

    def signage(origin, across, outward, height, scale):
        origin, across, outward = map(Vector, (origin, across, outward))
        for index, paths in enumerate(letters):
            for stroke, path in enumerate(paths):
                for segment, (a, b) in enumerate(zip(path, path[1:])):
                    ax, az = a
                    bx, bz = b
                    normal = Vector((az - bz, bx - ax)).normalized() * .048
                    corners = [Vector(a) + normal, Vector(b) + normal,
                               Vector(b) - normal, Vector(a) - normal]
                    plate = [origin + across * (scale * (x + index * .93))
                             + Vector((0, 0, height + scale * z)) + outward * depth
                             for depth in (.008, .056 + .001 * (segment + 7 * stroke))
                             for x, z in corners]
                    solid(plate, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4),
                                  (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], CREAM)

    signage((.88, -2.42, 0), (1, 0, 0), (0, -1, 0), 4.19, .89)
    signage((-4.84, 2.17, 0), (0, -1, 0), (-1, 0, 0), 2.88, .90)

    obj = closed_mesh(NAME, vertices, faces, material)
    color_data = obj.data.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    for item, tone in zip(color_data.data, colors):
        item.color = tone
    obj.data.color_attributes.active_color = color_data
    # Center on the ground footprint, independent of asymmetric roof projections.
    for vertex in obj.data.vertices:
        vertex.co.x += .145
        vertex.co.y += .36
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    mesh, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    coords = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    tree = BVHTree.FromPolygons(coords, [tuple(p.vertices) for p in mesh.data.polygons])

    def roof_height(x, y):
        location, *_ = tree.ray_cast(Vector((x, y, 10)), Vector((0, 0, -1)))
        assert location is not None
        return location.z

    assert abs(min(point.z for point in coords)) < 1e-4
    assert roof_height(2.155, .4) > 6.8
    assert 4.3 < roof_height(-2.58, -2.8) < 4.5
    assert 4.6 < roof_height(-4.0, 1.18) < 4.8
    assert 2.7 < roof_height(2.2, -4.10) < 2.9
    glass, *_ = tree.ray_cast(Vector((1.82, -9, 1.35)), Vector((0, 1, 0)))
    trim, *_ = tree.ray_cast(Vector((1.61, -9, 1.35)), Vector((0, 1, 0)))
    assert glass and trim and .03 < glass.y - trim.y < .06
    print("Verified base, three ridge profiles, annex canopy and recessed glazing")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Overcast ambient")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.67, .75, .87, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .46
    scene.view_settings.view_transform = "AgX"
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.012))
    ground = bpy.data.materials.new("Neutral ground")
    ground.diffuse_color = (.24, .26, .27, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="AREA", location=(-5, -8, 12))
    light = bpy.context.object
    light.data.energy = 2100
    light.data.shape = "DISK"
    light.data.size = 7
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 940
    scene.render.resolution_y = 680
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for suffix, position, target, scale in [
        ("front", (0, -23, 4.7), (0, 0, 3.15), 12.5),
        ("oblique", (-12, -15, 5.7), (-.2, -.2, 3.05), 13.9),
    ]:
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
