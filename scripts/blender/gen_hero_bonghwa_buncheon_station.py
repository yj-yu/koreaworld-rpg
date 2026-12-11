"""Build Buncheon station house from original geometry. Blender -Y faces the forecourt."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "bonghwa-buncheon-station"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

PLASTER = (0.74, 0.70, 0.63)
BASE = (0.56, 0.48, 0.36)
FASCIA = (0.81, 0.77, 0.69)
ROOF = (0.48, 0.043, 0.035)
EDGE = (0.20, 0.027, 0.024)
WOOD = (0.37, 0.18, 0.065)
GLASS = (0.060, 0.083, 0.092)
CONCRETE = (0.49, 0.46, 0.40)
RAIL = (0.40, 0.42, 0.41)
EAVE = 3.36
RIDGE = 5.53
GABLE_AXIS = 4.75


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

    def roof(points):
        prism(points, tuple((x, y, z - 0.20) for x, y, z in points), ROOF, FASCIA)

    def panel(x0, x1, y, z0, z1, color):
        if x1 > x0 and z1 > z0:
            face(((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)), color)

    def elevation(x0, x1, y, openings):
        def wall(left, right, low, high):
            panel(left, right, y, low, min(high, 0.66), BASE)
            panel(left, right, y, max(low, 0.66), high, PLASTER)

        last = x0
        for left, right, low, high, cols, rows in openings:
            wall(last, left, 0.16, EAVE)
            wall(left, right, 0.16, low)
            wall(left, right, high, EAVE)
            last = right
            panel(left, right, y + 0.12, low, high, GLASS)
            # Recessed glazing and frame deep enough to read from the approach.
            for i in range(cols + 1):
                x = left + (right - left) * i / cols
                box(x - 0.035, x + 0.035, y - 0.035, y + 0.124, low, high, WOOD)
            for i in range(rows + 1):
                z = low + (high - low) * i / rows
                box(left, right, y - 0.036, y + 0.124, z - 0.033, z + 0.033, WOOD)
        wall(last, x1, 0.16, EAVE)

    # Forecourt approach, left to right: small window, two taller windows,
    # then the projecting entrance with sidelights set apart from the doors.
    elevation(-8.6, 1.7, -4.0, [
        (-4.40, -3.54, 1.67, 2.22, 2, 1),
        (-2.40, -1.15, 0.86, 2.65, 2, 3),
        (-0.50, 0.75, 0.86, 2.65, 2, 3),
    ])
    elevation(1.7, 7.8, -5.0, [
        (2.40, 2.69, 0.75, 2.62, 1, 3),
        (3.74, 5.76, 0.16, 2.74, 2, 4),
        (6.81, 7.10, 0.75, 2.62, 1, 3),
    ])
    box(3.74, 5.76, -4.99, -4.94, 0.16, 0.94, WOOD)
    box(3.46, 6.04, -5.56, -4.98, 2.90, 3.04, CONCRETE)
    box(2.85, 6.65, -5.70, -5.00, 0, 0.16, CONCRETE)

    # The approach ramp climbs from the left and joins the entry landing.
    ramp = ((0.35, -5.70, 0.02), (2.85, -5.70, 0.16),
            (2.85, -5.01, 0.16), (0.35, -5.01, 0.02))
    prism(ramp, tuple((x, y, 0) for x, y, _ in ramp), CONCRETE)
    for y in (-5.66, -5.05):
        for x in (0.43, 1.56, 2.76):
            deck = 0.02 + (x - 0.35) * 0.14 / 2.5
            box(x - 0.022, x + 0.022, y - 0.022, y + 0.022, deck, deck + 0.79, RAIL)
        top = ((0.40, y - 0.022, 0.81), (2.79, y - 0.022, 0.944),
               (2.79, y + 0.022, 0.944), (0.40, y + 0.022, 0.81))
        prism(top, tuple((x, y, z - 0.044) for x, y, z in top), RAIL)

    # Ground band and rendered walls close the footprint beneath the roof.
    rim = [(-8.6, -4), (1.7, -4), (1.7, -5), (7.8, -5), (7.8, 4), (-8.6, 4)]
    for index, (x0, y0) in enumerate(rim):
        x1, y1 = rim[(index + 1) % len(rim)]
        for lo, hi, color in ((0, 0.16, BASE), (0.16, 0.66, BASE), (0.66, EAVE, PLASTER)):
            if hi > 0.16 and index in (0, 2):
                continue
            face(((x0, y0, lo), (x1, y1, lo), (x1, y1, hi), (x0, y0, hi)), color)
    face(tuple((x, y, 0) for x, y in rim[::-1]), BASE)

    # Both roof slopes meet the entrance gable along open, shared valleys.
    # The front eave is interrupted at each valley foot.
    left, right = -9.0, 8.2
    front, back = -5.4, 4.4
    valley_y = -4.4
    half_cross = 3.44
    west, east = GABLE_AXIS - half_cross, GABLE_AXIS + half_cross
    peak = (GABLE_AXIS, 0.0, RIDGE)
    roof(((left, valley_y, EAVE), (west, valley_y, EAVE), peak, (left, 0, RIDGE)))
    roof(((east, valley_y, EAVE), (right, valley_y, EAVE), (right, 0, RIDGE), peak))
    roof(((left, 0, RIDGE), (right, 0, RIDGE), (right, back, EAVE), (left, back, EAVE)))
    roof(((west, front, EAVE), (GABLE_AXIS, front, RIDGE), peak, (west, valley_y, EAVE)))
    roof(((GABLE_AXIS, front, RIDGE), (east, front, EAVE), (east, valley_y, EAVE), peak))
    # Wall heads follow the roof underside where the cross gable cuts in.
    main_pitch = (RIDGE - EAVE) / back
    cross_pitch = (RIDGE - EAVE) / half_cross

    def soffit(x, y):
        main = EAVE + (back - abs(y)) * main_pitch
        cross = RIDGE - abs(x - GABLE_AXIS) * cross_pitch
        return max(main, cross) - 0.20

    def end_wall(x, front_y, breaks, reverse=False):
        profile = [(x, y, soffit(x, y)) for y in breaks]
        points = [(x, front_y, EAVE - 0.005), (x, 4.0, EAVE - 0.005), *profile[::-1]]
        face(points[::-1] if reverse else points, PLASTER)

    end_wall(-8.6, -4.0, (-4.0, 0, 4.0), reverse=True)
    east_valley = -abs(7.8 - GABLE_AXIS) * cross_pitch / main_pitch
    end_wall(7.8, -5.0, (-5.0, east_valley, 0, 4.0))
    face(((1.7, -5.0, EAVE), (7.8, -5.0, EAVE), (7.8, -5.0, soffit(7.8, -5.0)),
          (GABLE_AXIS, -5.0, soffit(GABLE_AXIS, -5.0)), (1.7, -5.0, soffit(1.7, -5.0))),
         PLASTER)
    # Raised ridge caps return into the transverse ridge at their T-junction.
    box(left, right, -0.065, 0.065, RIDGE - 0.035, RIDGE + 0.025, EDGE)
    box(GABLE_AXIS - 0.065, GABLE_AXIS + 0.065, front, 0.0,
        RIDGE - 0.035, RIDGE + 0.025, EDGE)

    # Center the roof envelope over the model origin for local review.
    vertices = [(x + 0.4, y + 0.65, z) for x, y, z in vertices]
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
    obj = bpy.data.objects.new("Buncheon station house", mesh)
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
        ("forecourt", (-8, -28, 3.55), (0, -0.2, 2.25), 50),
        ("entrance", (13, -21, 5.6), (3.3, -2.75, 2.55), 51),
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
