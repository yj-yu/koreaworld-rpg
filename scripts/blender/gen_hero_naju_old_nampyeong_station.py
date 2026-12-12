"""Build the 1956 Nampyeong station house. Blender -Y faces the forecourt."""
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "naju-old-nampyeong-station"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

RENDER = (0.78, 0.76, 0.65)
BASE = (0.43, 0.50, 0.41)
MINT = (0.31, 0.51, 0.46)
TRACK_TRIM = (0.15, 0.38, 0.39)
GLASS = (0.045, 0.083, 0.079)
ROOF = (0.38, 0.37, 0.35)
FASCIA = (0.12, 0.115, 0.10)
CANOPY = (0.20, 0.31, 0.35)
STONE = (0.40, 0.36, 0.28)


class StationMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def prism(self, front, back, color, trim=None):
        start = len(self.vertices)
        self.vertices.extend((*front, *back))
        count = len(front)
        end = start + count
        self.faces.extend((tuple(range(start, end)), tuple(reversed(range(end, end + count)))))
        self.colors.extend((color, trim or color))
        for i in range(count):
            next_i = (i + 1) % count
            self.faces.append((start + i, end + i, end + next_i, start + next_i))
            self.colors.append(trim or color)

    def box(self, x0, x1, y0, y1, z0, z1, color):
        if x1 <= x0 or y1 <= y0 or z1 <= z0:
            return
        top = ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))
        self.prism(top, tuple((x, y, z0) for x, y, z in top), color)

    def panel(self, polygon, thickness, color, trim=None):
        self.prism(polygon, tuple((x, y, z - thickness) for x, y, z in polygon), color, trim)

    def beam(self, start, end, width, color):
        axis = (Vector(end) - Vector(start)).normalized()
        cross = Vector((1, 0, 0)) if abs(axis.x) < 0.8 else Vector((0, 1, 0))
        side = axis.cross(cross).normalized() * width / 2
        depth = axis.cross(side)
        offsets = (side + depth, -side + depth, -side - depth, side - depth)
        self.prism(tuple(Vector(start) + offset for offset in offsets),
                   tuple(Vector(end) + offset for offset in offsets), color)

    def object(self):
        mesh = bpy.data.meshes.new("Station exterior")
        mesh.from_pydata(self.vertices, [], self.faces)
        colors = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
        for face, rgb in zip(mesh.polygons, self.colors):
            for corner in face.loop_indices:
                colors.data[corner].color = (*rgb, 1)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        material = bpy.data.materials.new("Exterior")
        material.use_nodes = True
        mat_nodes = material.node_tree.nodes
        vertex = mat_nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = "Color"
        shader = mat_nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = 0.86
        material.node_tree.links.new(vertex.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def facade(mesh, x0, x1, y, eave, openings, outward):
    """Wall courses and actual reveals around the glazing and closed door panels."""
    inner = y - outward * 0.20
    wall_y = sorted((y, inner))
    frame_y = sorted((y - outward * 0.085, y + outward * 0.025))
    bar_y = sorted((y - outward * 0.085, y + outward * 0.009))
    glass_y = sorted((y - outward * 0.15, y - outward * 0.135))
    trim = MINT if outward < 0 else TRACK_TRIM

    def wall(left, right, low, high):
        mesh.box(left, right, *wall_y, low, min(high, 0.24), BASE)
        mesh.box(left, right, *wall_y, max(low, 0.24), high, RENDER)

    last = x0
    for x, width, low, high, door in openings:
        left, right = x - width / 2, x + width / 2
        wall(last, left, 0, eave)
        wall(left, right, 0, low)
        wall(left, right, high, eave)
        mesh.box(left, right, *glass_y, low, high, GLASS)
        for vertical in (left, x, right):
            mesh.box(vertical - 0.028, vertical + 0.028, *frame_y, low, high, trim)
        transom = high - 0.28
        rails = (low + 0.83, low + 1.24, low + 1.65) if door else (low + 0.30, low + 0.60, low + 0.90)
        for level in (low, high, transom, *rails):
            mesh.box(left, right, *bar_y, level - 0.024, level + 0.024, trim)
        for column in (x - width / 4, x + width / 4):
            mesh.box(column - 0.018, column + 0.018, *frame_y, transom, high, trim)
        if door:
            mesh.box(left, right, *bar_y, low + 0.025, low + 0.83, trim)
        else:
            sill_y = sorted((y - outward * 0.05, y + outward * 0.10))
            mesh.box(left - 0.05, right + 0.05, *sill_y, low - 0.05, low, BASE)
        last = right
    wall(last, x1, 0, eave)


def build():
    m = StationMesh()
    # Looking from the forecourt, the transverse waiting-room ridge is at right.
    facade(m, -7, 1.45, -3, 3.10, [
        (-5.5, 1.12, 1.03, 2.48, False),
        (-3.06, 1.24, 0.97, 2.48, False),
        (-1.58, 1.24, 0.97, 2.48, False),
    ], -1)
    facade(m, 1.45, 7, -3.45, 3.63, [
        (3.12, 1.40, 0.16, 2.55, True), (5.73, 1.20, 1.05, 2.48, False),
    ], -1)
    facade(m, 1.45, 7, 3.55, 3.63, [
        (2.05, 0.82, 0.15, 2.24, True), (4.05, 1.28, 0.15, 2.34, True),
        (5.69, 0.95, 1.02, 2.33, False),
    ], 1)
    facade(m, -7, -3.48, 3, 3.10, [(-5.25, 1.10, 1.00, 2.44, False)], 1)
    facade(m, -3.48, -1.31, 3.96, 2.67, [], 1)
    facade(m, -1.31, 1.45, 3, 3.10, [(0.55, 0.88, 0.15, 2.22, True)], 1)
    for x, y0, y1, height in (
        (-6.94, -2.8, 2.8, 3.20), (6.94, -3.25, 3.35, 3.72),
        (1.51, -3.25, -3, 3.72), (1.51, 3, 3.35, 3.72),
        (-3.42, 3, 3.76, 2.67), (-1.37, 3, 3.76, 2.67),
    ):
        m.box(x - 0.06, x + 0.06, y0, y1, 0, 0.24, BASE)
        m.box(x - 0.06, x + 0.06, y0, y1, 0.24, height, RENDER)

    # Cross-gable and lower longitudinal roof. Trim the two lower slopes to
    # their valley at the higher roof so the intersection stays clean.
    axis = 4.225
    high_eave, high_ridge, half_span = 3.64, 5.83, 3.08
    for y, direction in ((-3.45, 1), (3.55, -1)):
        gable = ((1.45, y, 3.63), (7, y, 3.63), (axis, y, 5.64))
        m.prism(gable, tuple((x, yy + direction * 0.15, z) for x, yy, z in gable), RENDER)
    m.box(1.45, 1.55, -3.0, 3.0, 3.05, 3.73, RENDER)
    for edge in (axis - half_span, axis + half_span):
        m.panel(((edge, -3.72, high_eave), (axis, -3.72, high_ridge),
                 (axis, 3.82, high_ridge), (edge, 3.82, high_eave)), 0.15, ROOF, FASCIA)
        for index in range(1, 21):
            fraction = index / 21
            x = edge + (axis - edge) * fraction
            z = high_eave + (high_ridge - high_eave) * fraction
            m.beam((x, -3.71, z), (x, 3.81, z), 0.021, ROOF)

    low_eave, low_ridge = 3.17, 4.27
    valley = axis - half_span + half_span * (low_ridge - high_eave) / (high_ridge - high_eave)
    for y in (-3.30, 3.30):
        m.panel(((-7.31, y, low_eave), (axis - half_span, y, low_eave),
                 (valley, 0, low_ridge), (-7.31, 0, low_ridge)), 0.13, ROOF, FASCIA)
        # Standing seams follow the fall of each roof plane.
        for index in range(1, 27):
            x = -7.31 + index * 0.31
            m.beam((x, y, low_eave), (x, 0, low_ridge), 0.018, ROOF)
    left_gable = ((-7, -2.80, 3.20), (-7, 2.80, 3.20), (-7, 0, 4.15))
    m.prism(left_gable, tuple((x + 0.15, y, z) for x, y, z in left_gable), RENDER)

    # Hipped cap above the shallow trackside office projection.
    a, b, c, d = ((-3.66, 2.84, 2.72), (-1.13, 2.84, 2.72),
                  (-1.13, 4.18, 2.72), (-3.66, 4.18, 2.72))
    ridge_a, ridge_b = (-2.98, 3.35, 3.22), (-1.81, 3.35, 3.22)
    for points in ((a, b, ridge_b, ridge_a), (b, c, ridge_b),
                   (c, d, ridge_a, ridge_b), (d, a, ridge_a)):
        m.panel(points, 0.11, ROOF, FASCIA)

    # Short forecourt hood with paired angled downpipes and two steps.
    m.panel(((1.97, -4.26, 2.81), (4.41, -4.26, 2.81),
             (4.41, -3.43, 2.91), (1.97, -3.43, 2.91)), 0.15, FASCIA)
    for x in (2.04, 4.34):
        m.beam((x, -4.22, 2.68), (x, -3.52, 2.36), 0.046, TRACK_TRIM)
        m.beam((x, -3.52, 2.36), (x, -3.52, 0.10), 0.046, TRACK_TRIM)
    m.box(1.83, 4.53, -4.16, -3.45, 0, 0.08, STONE)
    m.box(1.94, 4.42, -3.99, -3.45, 0.08, 0.16, STONE)

    # Trackside lean-to. The inner edge steps where it meets the gabled wall.
    m.panel(((-1.36, 3.00, 2.94), (1.45, 3.00, 2.94),
             (1.45, 5.03, 2.51), (-1.36, 5.03, 2.51)), 0.11, CANOPY)
    m.panel(((1.45, 3.55, 2.94), (7.15, 3.55, 2.94),
             (7.15, 5.03, 2.51), (1.45, 5.03, 2.51)), 0.11, CANOPY)
    m.box(-1.39, 7.20, 4.88, 5.04, 2.36, 2.52, TRACK_TRIM)
    m.box(-1.33, 7.06, 3.55, 5.14, 0, 0.15, STONE)
    m.box(-1.33, 1.45, 3.0, 3.55, 0, 0.15, STONE)
    for x in (-1.12, 2.90, 6.88):
        wall_y = 3.00 if x < 1.45 else 3.55
        m.box(x - 0.105, x + 0.105, 4.84, 5.05, 0.15, 0.26, STONE)
        m.box(x - 0.052, x + 0.052, 4.89, 5.00, 0.26, 2.42, TRACK_TRIM)
        m.beam((x, wall_y, 2.79), (x, 4.94, 2.42), 0.095, MINT)
        m.beam((x, 4.94, 1.94), (x, 4.46, 2.52), 0.073, MINT)
    m.object()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(v.z for v in points)) < 1e-5
    assert abs(max(v.z for v in points) - 5.83) < 0.02
    # Confirm three supports and adjacent open air below the trackside lean-to.
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x in (-1.12, 2.90, 6.88):
        for offset, expected in ((0, True), (0.25, False)):
            hit, *_ = scene.ray_cast(depsgraph, (x + offset, 5.2, 1.55),
                                     (0, -1, 0), distance=0.36)
            assert hit == expected, (x, offset)
    for x in (-1.12, 2.90, 6.88):
        hit, *_ = scene.ray_cast(depsgraph, (x - 0.16, 4.70, 2.23),
                                 (1, 0, 0), distance=0.32)
        assert hit, (x, "diagonal brace")
    for x, y, expected_height in ((4.225, -2.3, 5.83), (-4, 0, 4.27)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 7), (0, 0, -1))
        assert hit and abs(point.z - expected_height) < 0.02, (x, y, point.z)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 610
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.world = bpy.data.worlds.new("Ambient sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.66, 0.74, 0.86, 1)
    background.inputs[1].default_value = 0.64
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.016))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.23, 0.24, 0.21, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.39, -0.47, -0.24))
    bpy.context.object.data.energy = 2
    bpy.context.object.data.angle = 0.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for suffix, position, target, lens in (
        ("forecourt", (-10, -23, 3.4), (0, 0, 2.55), 48),
        ("trackside", (8, 17, 4.0), (0.3, 1.5, 2.6), 36),
        ("canopy-braces", (8.4, 5.98, 1.28), (1.0, 4.30, 2.2), 29),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
