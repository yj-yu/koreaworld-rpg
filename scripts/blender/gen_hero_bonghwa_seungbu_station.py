"""Build the Seungbu station house. Pass --review to check and render the GLB."""
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "bonghwa-seungbu-station"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
# Blender uses Z up. Export maps the trackside front (-Y) to glTF +Z.
WIDTH, DEPTH = 20.60, 6.97
FACADE_SCALE = WIDTH / 14.4
FRONT = -DEPTH / 2
BASE, EAVE, RIDGE = 0.24, 2.97, 3.65
CANOPY_LEFT, CANOPY_RIGHT = (x*FACADE_SCALE for x in (.13, 6.83))
rng = random.Random(219)

vertices, faces, colors = [], [], []
BRICK = (0.30, 0.102, 0.059)
MORTAR = (0.127, 0.081, 0.064)
CONCRETE = (0.46, 0.425, 0.34)
FASCIA = (0.48, 0.62, 0.52)
ROOF = (0.155, 0.088, 0.069)
FRAME = (0.27, 0.28, 0.25)
GLASS = (0.054, 0.086, 0.085)
METAL = (0.46, 0.44, 0.37)
GREEN = (0.085, 0.16, 0.095)
BLUE = (0.044, 0.102, 0.245)
CANOPY_TRIM = (0.64, 0.69, 0.72)


def face(points, color):
    start = len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(start, len(vertices))))
    colors.append((*color, 1))


def box(x1, x2, y1, y2, z1, z2, color):
    corners = [
        (x1, y1, z1), (x2, y1, z1), (x2, y2, z1), (x1, y2, z1),
        (x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2),
    ]
    for side in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        face([corners[index] for index in side], color)


def quad_on_wall(start, end, slope, u0, u1, z0, z1, color, offset=0):
    dx = (end[0] - start[0]) / slope
    dy = (end[1] - start[1]) / slope
    face([(start[0] + dx*u + dy*offset, start[1] + dy*u - dx*offset, z)
          for u, z in ((u0, z0), (u1, z0), (u1, z1), (u0, z1))], color)


def brick_wall(start, end, openings=()):
    """Build the wall around recessed openings, then lay staggered brick faces."""
    length = math.dist(start, end)
    cuts = sorted({0, length, *(side for x1, x2, _, _ in openings for side in (x1, x2))})
    cells = []
    for u0, u1 in zip(cuts, cuts[1:]):
        opening = next((o for o in openings if o[0] <= u0 and u1 <= o[1]), None)
        heights = ((BASE, opening[2]), (opening[3], EAVE)) if opening else ((BASE, EAVE),)
        cells.extend((u0, u1, z0, z1) for z0, z1 in heights if z1 > z0)
    for u0, u1, z0, z1 in cells:
        quad_on_wall(start, end, length, u0, u1, z0, z1, MORTAR)
        for row in range(math.floor((z0-BASE)/0.078), math.ceil((z1-BASE)/0.078)):
            low = max(z0, BASE + row*.078 + .003)
            high = min(z1, BASE + (row+1)*.078 - .003)
            if high <= low:
                continue
            shift = (row % 2)*.114
            for column in range(math.floor((u0-shift)/.228), math.ceil((u1-shift)/.228)):
                left = max(u0, column*.228 + shift + .004)
                right = min(u1, (column+1)*.228 + shift - .004)
                if right > left:
                    shade = rng.uniform(.83, 1.15)
                    quad_on_wall(start, end, length, left, right, low, high,
                                 tuple(shade*v for v in BRICK), .0025)


def front_fixture(left, right, low, high, kind):
    """Return brick reveals to a recessed assembly with divided glazing."""
    inner = FRONT + .115
    frame = .048
    box(left, left+frame, FRONT, inner+.034, low, high, FRAME)
    box(right-frame, right, FRONT, inner+.034, low, high, FRAME)
    box(left+frame, right-frame, FRONT, inner+.034, high-frame, high, FRAME)
    box(left-.060, right+.060, FRONT-.050, FRONT+.015, high+.025, high+.105, CONCRETE)
    if kind == "service":
        box(left+frame, right-frame, inner, inner+.025, low, high-frame, METAL)
        return
    box(left+frame, right-frame, inner, inner+.025, low+frame, high-frame, GLASS)
    split = low + .65*(high-low)
    box(left+frame, right-frame, inner-.035, inner, split-.03, split+.03, FRAME)
    if kind in ("window", "bars"):
        center = (left+right)/2
        box(center-.025, center+.025, inner-.04, inner, low+frame, high-frame, FRAME)
        box(left, right, FRONT-.027, inner+.025, low, low+frame, CONCRETE)
        if kind == "bars":
            for index in range(1, 10):
                x = left + (right-left)*index/10
                box(x-.008, x+.008, FRONT-.044, FRONT-.021, low+.04, high-.04, METAL)
            for z in (low+.13, high-.14):
                box(left, right, FRONT-.047, FRONT-.028, z, z+.022, FRAME)
    else:
        box(left+frame, right-frame, inner-.009, inner+.02, low, low+.65, METAL)
        box(right-.15, right-.123, inner-.054, inner, low+.86, low+1.03, METAL)


def roof():
    x, y = WIDTH/2+.38, DEPTH/2+.36
    box(-x, x, -y, y, EAVE-.076, EAVE+.014, FASCIA)
    lower = [(-x, -y, EAVE+.014), (x, -y, EAVE+.014),
             (x, y, EAVE+.014), (-x, y, EAVE+.014)]
    # A shallow hipped band wraps the end walls. The upper surface is inferred.
    cap = [(-x+.58, -y+.81, RIDGE), (x-.58, -y+.81, RIDGE),
           (x-.58, y-.81, RIDGE), (-x+.58, y-.81, RIDGE)]
    for side in range(4):
        count = 44 if side % 2 == 0 else 16
        after = (side+1) % 4
        face([lower[side], lower[after], cap[after], cap[side]], ROOF)
        for row in range(6):
            for part in range(-1, count):
                offset = (row % 2)*.5
                left = max(0, (part+offset)/count)
                right = min(1, (part+offset+.98)/count)
                if right <= left:
                    continue
                points = []
                for u, v in ((left, row/6), (right, row/6),
                             (right, (row+.91)/6), (left, (row+.91)/6)):
                    foot = Vector(lower[side]).lerp(Vector(lower[after]), u)
                    top = Vector(cap[side]).lerp(Vector(cap[after]), u)
                    point = foot.lerp(top, v)
                    point.z += .004
                    points.append(point)
                shade = rng.uniform(.94, 1.19)
                face(points, tuple(shade*value for value in ROOF))
    face(cap, ROOF)


def canopy_point(x, step):
    angle = step*math.pi/18
    return (x, FRONT+.02-1.26*math.sin(angle), 2.56+.49*math.cos(angle)-.10)


def canopy():
    for step in range(9):
        color = tuple(value*(1 + .025*step) for value in BLUE)
        for scale, material in ((0, color), (-.018, BLUE)):
            points = [Vector(canopy_point(x, v)) + Vector((0, 0, scale))
                      for x, v in ((CANOPY_LEFT, step), (CANOPY_RIGHT, step),
                                   (CANOPY_RIGHT, step+1), (CANOPY_LEFT, step+1))]
            face(points if scale else points[::-1], material)
        for index in range(10):
            x = CANOPY_LEFT + (CANOPY_RIGHT-CANOPY_LEFT)*index/9
            points = [Vector(canopy_point(x+offset, v)) + Vector((0, 0, .008))
                      for offset, v in ((-.018, step), (.018, step),
                                        (.018, step+1), (-.018, step+1))]
            face(points[::-1], CANOPY_TRIM)
    lip = canopy_point(0, 9)
    box(CANOPY_LEFT-.026, CANOPY_RIGHT+.026, lip[1]-.025, lip[1]+.013,
        lip[2]-.045, lip[2]+.012, CANOPY_TRIM)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    half = WIDTH/2
    box(-half-.23, half+.23, FRONT-.72, -FRONT+.20, 0, .12, CONCRETE)
    box(-half-.20, half+.20, FRONT-.51, -FRONT+.18, .12, BASE, CONCRETE)
    fixtures = [
        (-6.36, -5.79, BASE, 2.41, "door"),
        (-5.06, -4.03, BASE, 2.40, "service"),
        (-2.96, -1.98, .94, 2.37, "bars"),
        (-.96, .20, .97, 2.38, "window"),
        (.81, 1.61, BASE, 2.45, "door"),
        (2.21, 3.64, .90, 2.47, "window"),
        (4.52, 5.46, BASE, 2.46, "door"),
    ]
    fixtures = [(a*FACADE_SCALE, b*FACADE_SCALE, c, d, kind)
                for a, b, c, d, kind in fixtures]
    brick_wall((-half, FRONT), (half, FRONT),
               [(a+half, b+half, c, d) for a, b, c, d, _ in fixtures])
    for fixture in fixtures:
        front_fixture(*fixture)

    for start, end in (((half, FRONT), (half, -FRONT)),
                       ((half, -FRONT), (-half, -FRONT)),
                       ((-half, -FRONT), (-half, FRONT))):
        brick_wall(start, end)
    # Small vent and taller glazed opening on the end visible in the 2016 oblique.
    for y, width, low, high in ((-1.63, .48, 1.86, 2.45), (.30, .72, .86, 2.47)):
        box(half, half+.026, y-width/2-.04, y+width/2+.04, low-.045, high+.045, CONCRETE)
        box(half+.026, half+.035, y-width/2, y+width/2, low, high, GLASS)
        box(half+.035, half+.045, y-width/2, y+width/2, (low+high)/2-.020,
            (low+high)/2+.020, METAL)
    for position in (-1.55, 6.4):
        x = position*FACADE_SCALE
        box(x-.031, x+.031, FRONT-.071, FRONT-.011, BASE, EAVE, GREEN)
    roof()
    canopy()

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color_layer = mesh.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='CORNER')
    for poly, color in zip(mesh.polygons, colors):
        for loop in poly.loop_indices:
            color_layer.data[loop].color = color

    material = bpy.data.materials.new("Station exterior")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .83
    attribute = nodes.new('ShaderNodeVertexColor')
    attribute.layer_name = color_layer.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    model.select_set(True)
    bpy.context.view_layer.objects.active = model
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format='GLB', use_selection=True,
                              export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(start, direction):
        found, point, *_ = scene.ray_cast(depsgraph, start, direction)
        assert found, (start, direction)
        return point

    # Test high crown, sloping end, and center of each eave on the exported mesh.
    for x, y, expected in ((0, 0, RIDGE), (0, FRONT+.02, 3.30), (0, -FRONT-.02, 3.30),
                           (WIDTH/2+.15, 0, 3.25), (-WIDTH/2-.15, 0, 3.25)):
        assert abs(hit((x, y, 5), (0, 0, -1)).z - expected) < .045, (x, y)
    # Both the attached end and the trackside lip must be present across the canopy.
    for x in (.4, 4.5, 9.0):
        for y, expected in ((FRONT-.62, 2.89), (FRONT-1.17, 2.62)):
            assert abs(hit((x, y, 2.96), (0, 0, -1)).z - expected) < .06, (x, y)
    lip = canopy_point(0, 9)
    for index in range(19):
        x = CANOPY_LEFT + (CANOPY_RIGHT-CANOPY_LEFT)*index/18
        found, point, _, polygon, obj, _ = scene.ray_cast(
            depsgraph, (x, lip[1]-.5, lip[2]-.02), (0, 1, 0))
        assert found and abs(point.y - (lip[1]-.025)) < .003, x
        color = obj.data.color_attributes.active_color
        loops = obj.data.polygons[polygon].loop_indices
        indices = obj.data.polygons[polygon].vertices if color.domain == 'POINT' else loops
        for vertex_or_loop in indices:
            assert all(abs(actual-expected) < .01 for actual, expected in
                       zip(color.data[vertex_or_loop].color, CANOPY_TRIM)), x
    # Low ray sees projecting grille at one position and recessed glass between bars.
    assert hit((-2.47*FACADE_SCALE, -6, 1.53), (0, 1, 0)).y < FRONT-.04
    assert abs(hit((-2.42*FACADE_SCALE, -6, 1.53), (0, 1, 0)).y - (FRONT+.115)) < .008
    print("Seungbu GLB: crown, four roof slopes, canopy section, pale lip and recessed grille verified")

    bpy.ops.mesh.primitive_plane_add(size=200)
    plane = bpy.context.object
    material = bpy.data.materials.new("Review ground")
    material.diffuse_color = (.25, .235, .19, 1)
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = material.diffuse_color
    plane.data.materials.append(material)
    plane.location.z = -.006
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .64, .78, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .35
    bpy.ops.object.light_add(type='SUN', rotation=(.53, -.46, -.42))
    bpy.context.object.data.energy = 2.10
    bpy.context.object.data.angle = .14
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 91
    views = (
        ("trim-revision-trackside", (19, -30, 5.0), (0, 0, 1.58), 49),
        ("trim-revision-canopy", (12.4, -14.8, 2.60), (3.5, -3.30, 1.94), 49),
    )
    for name, location, target, lens in views:
        scene.camera.location = location
        scene.camera.rotation_euler = (Vector(target)-Vector(location)).to_track_quat('-Z', 'Y').to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
