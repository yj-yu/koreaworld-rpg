"""Build Former Dogyeong-ri station house from original geometry. Blender -Y faces the forecourt."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "samcheok-dogyeongri-station"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

PLASTER = (0.72, 0.70, 0.62)
BASE = (0.32, 0.37, 0.39)
FASCIA = (0.79, 0.77, 0.68)
TILE = (0.105, 0.23, 0.19)
TILE_EDGE = (0.08, 0.17, 0.14)
METAL = (0.17, 0.31, 0.28)
POST = (0.13, 0.23, 0.18)
FRAME = (0.044, 0.108, 0.145)
GLASS = (0.034, 0.058, 0.070)
STONE = (0.42, 0.42, 0.38)
EAVE, RIDGE = 3.23, 4.96
WALL_TOP = 3.33
HALF_DEPTH = 3.45
ROOF_END, ROOF_DEPTH = 7.36, 3.82
# (side, center, facade half-width, wall projection)
GABLES = ((-1, 4.1, 2.0, 0.75), (1, -2.4, 1.75, 0.80))


def build():
    vertices, faces, colors = [], [], []

    def face(points, color):
        start = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(start, len(vertices))))
        colors.append(color)

    def prism(top, bottom, color, edge=None):
        face(top, color)
        face(bottom[::-1], edge or color)
        for i, point in enumerate(top):
            j = (i + 1) % len(top)
            face((point, bottom[i], bottom[j], top[j]), edge or color)

    def box(x0, x1, y0, y1, z0, z1, color):
        top = ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))
        prism(top, tuple((x, y, z0) for x, y, _ in top), color)

    def sheet(points, color, edge):
        prism(points, tuple((x, y, z - 0.14) for x, y, z in points), color, edge)

    def elevation(x0, x1, y, outward, openings):
        def panel(left, right, low, high, depth, color):
            if left >= right or low >= high:
                return
            points = ((left, depth, low), (right, depth, low),
                      (right, depth, high), (left, depth, high))
            face(points if outward == -1 else points[::-1], color)

        def wall(left, right, low, high):
            panel(left, right, low, min(high, 0.23), y, BASE)
            panel(left, right, max(low, 0.23), high, y, PLASTER)

        previous = x0
        for left, right, low, high, cols, rows in openings:
            wall(previous, left, 0.08, WALL_TOP)
            wall(left, right, 0.08, low)
            wall(left, right, high, WALL_TOP)
            previous = right
            recess = y - outward * 0.10
            ymin, ymax = sorted((y + outward * 0.026, recess))
            panel(left, right, low, high, recess, GLASS)
            for i in range(cols + 1):
                x = left + (right - left) * i / cols
                box(x - 0.024, x + 0.024, ymin, ymax, low, high, FRAME)
            for i in range(rows + 1):
                z = low + (high - low) * i / rows
                box(left, right, ymin, ymax, z - 0.025, z + 0.025, FRAME)
            if low < 0.25:
                box(left, right, ymin, ymax, low, low + 0.64, FRAME)
        wall(previous, x1, 0.08, WALL_TOP)

    def front_profile(x0, x1, y, outward, center, half):
        def top(x):
            return RIDGE - (RIDGE - EAVE) * abs(x - center) / half - 0.14

        points = ((x0, y, WALL_TOP - 0.003), (x1, y, WALL_TOP - 0.003),
                  (x1, y, top(x1)), (center, y, top(center)), (x0, y, top(x0)))
        face(points if outward == -1 else points[::-1], PLASTER)

    def roof_plane(points):
        a, b, c = map(Vector, points[:3])
        if (b - a).cross(c - a).z < 0:
            points = points[::-1]
        sheet(points, TILE, FASCIA)

    box(-7, 7, -3.45, 3.45, 0, 0.10, STONE)
    elevation(-7, 2.1, -3.45, -1, [
        (-5.1, -4.23, 0.10, 2.02, 1, 4),
        (-2.58, -1.78, 0.95, 2.80, 2, 5),
        (-1.14, -0.34, 0.95, 2.80, 2, 5),
        (0.30, 1.10, 0.95, 2.80, 2, 5),
    ])
    elevation(2.1, 6.1, -4.20, -1, [
        (3.17, 5.03, 0.10, 2.34, 2, 5),
    ])
    box(3.14, 5.06, -4.225, -4.210, 2.91, 3.21, FRAME)
    for x in (3.76, 4.41):
        box(x - 0.025, x + 0.025, -4.24, -4.22, 2.92, 3.20, BASE)
    elevation(6.1, 7, -3.45, -1, [])
    for x0, x1, y, z, depth in [
        (2.60, 5.60, -4.20, 2.60, 0.53),
        (-5.48, -3.85, -3.45, 2.30, 0.32),
    ]:
        sheet(((x0, y-depth, z), (x1, y-depth, z),
               (x1-0.14, y, z+0.13), (x0+0.14, y, z+0.13)), METAL, FASCIA)

    # Rear elevation is read from the opposite direction. Its office bay sits
    # toward the other end of the main ridge from the forecourt entrance.
    elevation(-7, -4.15, 3.45, 1, [
        (-6.54, -5.13, 1.21, 2.63, 4, 3),
    ])
    elevation(-4.15, -0.65, 4.25, 1, [
        (-3.91, -0.90, 1.00, 2.66, 7, 4),
    ])
    elevation(-0.65, 7, 3.45, 1, [
        (-0.10, 0.77, 0.10, 2.46, 2, 5),
        (2.31, 3.74, 0.10, 2.46, 2, 5),
    ])

    for side, center, wall_half, projection in GABLES:
        wall_face = side * (HALF_DEPTH + projection)
        roof_face = side * (HALF_DEPTH + projection + 0.37)
        # The transverse pitch puts the valleys inside the main eaves while
        # keeping the roof underside above the projecting wall heads.
        half = wall_half + 0.58
        left, right = center - half, center + half
        front_profile(center-wall_half, center+wall_half, wall_face, side, center, half)
        for x, normal in ((center-wall_half, -1), (center+wall_half, 1)):
            y0, y1 = sorted((side * HALF_DEPTH, wall_face))
            top = RIDGE - (RIDGE - EAVE) * wall_half / half - 0.14
            points = ((x, y0, 0.08), (x, y1, 0.08), (x, y1, top), (x, y0, top))
            face(points if normal == 1 else points[::-1], PLASTER)
        y0, y1 = sorted((side * HALF_DEPTH, wall_face))
        box(center-wall_half, center+wall_half, y0, y1, 0, 0.10, STONE)

        eave_y = side * ROOF_DEPTH
        roof_plane(((-ROOF_END, 0, RIDGE), (center, 0, RIDGE),
                    (left, eave_y, EAVE), (-ROOF_END, eave_y, EAVE)))
        roof_plane(((center, 0, RIDGE), (ROOF_END, 0, RIDGE),
                    (ROOF_END, eave_y, EAVE), (right, eave_y, EAVE)))
        roof_plane(((center, 0, RIDGE), (left, eave_y, EAVE),
                    (left, roof_face, EAVE), (center, roof_face, RIDGE)))
        roof_plane(((center, 0, RIDGE), (center, roof_face, RIDGE),
                    (right, roof_face, EAVE), (right, eave_y, EAVE)))
        y0, y1 = sorted((0, roof_face))
        box(center-0.065, center+0.065, y0, y1, RIDGE-0.025, RIDGE+0.05, TILE_EDGE)
        # Shallow tile courses terminate at the gable valleys.
        for row in range(1, 13):
            t = row / 13
            y = eave_y * t
            z = RIDGE + (EAVE - RIDGE) * t
            for x0, x1 in ((-ROOF_END, center-half*t), (center+half*t, ROOF_END)):
                box(x0, x1, y-0.021, y+0.021, z-0.018, z+0.018, TILE_EDGE)
            for x in (center-half*t, center+half*t):
                y0, y1 = sorted((y, roof_face))
                box(x-0.021, x+0.021, y0, y1, z-0.018, z+0.018, TILE_EDGE)

    for x in (-7, 7):
        points = ((x, -3.45, 0.08), (x, 3.45, 0.08),
                  (x, 3.45, WALL_TOP), (x, 0, RIDGE-0.14), (x, -3.45, WALL_TOP))
        face(points if x > 0 else points[::-1], PLASTER)
    box(-ROOF_END, ROOF_END, -0.075, 0.075, RIDGE-0.03, RIDGE+0.06, TILE_EDGE)
    box(1.53, 2.11, -0.50, 0.04, 4.55, 5.49, PLASTER)
    box(1.49, 2.15, -0.54, 0.08, 5.49, 5.56, FASCIA)
    box(1.68, 1.97, -0.39, -0.07, 5.56, 5.69, TILE_EDGE)

    # Platform-side lean-to stops beside the office bay. Square posts sit
    # on individual stone pads and carry short diagonal timber braces.
    sheet(((-0.68, 3.37, 3.14), (8.0, 3.37, 3.14),
           (8.0, 5.7, 2.68), (-0.68, 5.7, 2.68)), METAL, TILE_EDGE)
    box(-0.68, 8.0, 5.49, 5.61, 2.43, 2.60, POST)
    for i in range(15):
        x = -0.64 + 0.61 * i
        sheet(((x, 3.37, 3.165), (x+0.024, 3.37, 3.165),
               (x+0.024, 5.7, 2.705), (x, 5.7, 2.705)), TILE_EDGE, METAL)
    for x, direction in ((-0.39, 1), (2.4, 1), (5.2, 1), (7.70, -1)):
        box(x-0.16, x+0.16, 5.40, 5.70, 0, 0.24, STONE)
        box(x-0.055, x+0.055, 5.495, 5.605, 0.24, 2.51, POST)
        brace = [(x, 5.49, 2.04), (x+direction*0.54, 5.49, 2.47),
                 (x+direction*0.42, 5.49, 2.51), (x, 5.49, 2.19)]
        if direction < 0:
            brace.reverse()
        prism(tuple((bx, 5.60, bz) for bx, _, bz in brace), tuple(brace), POST)

    mesh = bpy.data.meshes.new("station house")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    layer = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
    for poly, color in zip(mesh.polygons, colors):
        for loop in poly.loop_indices:
            layer.data[loop].color = (*color, 1.0)
    material = bpy.data.materials.new("painted station exterior")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.82
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = layer.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new("Former Dogyeong-ri station house", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    scene.world = bpy.data.worlds.new("Overcast ambient")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.65, 0.75, 0.86, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.50, -0.50, -0.35))
    bpy.context.object.data.energy = 2.0
    bpy.context.object.data.angle = 0.15
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.012))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.26, 0.28, 0.24, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for suffix, position, target, lens in (
        ("forecourt", (-3.0, -25, 2.6), (0, 0, 2.2), 48),
        ("platform", (10.8, 19.5, 3.8), (0, 1.15, 2.35), 42),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
build()
bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
if "--review" in sys.argv:
    review()
