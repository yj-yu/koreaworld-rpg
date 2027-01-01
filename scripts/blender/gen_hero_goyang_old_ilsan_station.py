"""Build the former Ilsan Station exterior. Blender -Y faces the forecourt."""

from math import ceil
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts

ASSET = "goyang-old-ilsan-station"
ROOT = Path(__file__).resolve().parents[2]
EAVE = 3.15
SKIRT = 0.73
WALL_Y = 3.55
CROSS_X = 3.9
GROUP = ASSET

PALETTE.update(
    plaster=(0.68, 0.58, 0.42), base=(0.29, 0.52, 0.44),
    timber=(0.18, 0.33, 0.23), glass=(0.046, 0.085, 0.074),
    fascia=(0.70, 0.61, 0.46), roof=(0.071, 0.105, 0.147),
    ridge_cap=(0.30, 0.072, 0.034), concrete=(0.38, 0.34, 0.27),
    metal=(0.096, 0.064, 0.049),
)


def block(color, center, size):
    box(GROUP, color, center, size)


def timber_between(color, start, end, width, depth):
    start, end = Vector(start), Vector(end)
    axis = end - start
    forward = axis.normalized()
    across = forward.cross(Vector((0, 1, 0))).normalized()
    thickness = forward.cross(across)
    corners = [tuple(p + a * width / 2 * across + b * depth / 2 * thickness)
               for p in (start, end) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh(GROUP, color, corners, [(3, 2, 1, 0), (4, 5, 6, 7),
                                 (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def elevation(start, end, openings, top=EAVE):
    start, end = Vector(start), Vector(end)
    direction = (end - start).normalized()
    outward = Vector((direction.y, -direction.x, 0))

    def panel(color, left, right, bottom, upper, relief=0):
        if upper <= bottom or right <= left:
            return
        points = [tuple(start + u * direction + relief * outward + Vector((0, 0, z)))
                  for u, z in ((left, bottom), (right, bottom), (right, upper), (left, upper))]
        mesh(GROUP, color, points, [(0, 1, 2, 3)])

    def wall(left, right, bottom, upper):
        panel("base", left, right, bottom, min(upper, SKIRT))
        panel("plaster", left, right, max(bottom, SKIRT), upper)

    previous = 0
    for center, width, low, high, lights in openings:
        left, right = center - width / 2, center + width / 2
        wall(previous, left, 0, top)
        wall(left, right, 0, low)
        wall(left, right, high, top)
        panel("timber", left, right, low, high, -0.014)
        panel("glass", left + 0.09, right - 0.09, low + 0.09, high - 0.09, -0.010)
        for i in range(1, lights):
            x = left + width * i / lights
            panel("timber", x - 0.028, x + 0.028, low, high, 0.008)
        rail = low + (0.68 if low < 0.2 else 0.66 * (high - low))
        panel("timber", left, right, rail - 0.026, rail + 0.026, 0.008)
        if low < 0.2:
            panel("timber", left, right, low, rail, 0.01)
        previous = right
    wall(previous, (end - start).length, 0, top)


def roof_plane(start, end, high_start, high_end, tile_pitch=0.36):
    """Raised tile rolls along the slope, with dark overlapping rows."""
    start, end, high_start, high_end = map(Vector, (start, end, high_start, high_end))
    columns = ceil((end - start).length / tile_pitch)
    rows = ceil((high_start - start).length / 0.43)

    def point(u, t, lift):
        return tuple(start.lerp(end, u).lerp(high_start.lerp(high_end, u), t)
                     + Vector((0, 0, lift)))

    vertices = [point(0, 0, 0), point(1, 0, 0), point(1, 1, 0), point(0, 1, 0)]
    face = (0, 1, 2, 3)
    if (end - start).cross(high_start - start).z < 0:
        face = face[::-1]
    mesh(GROUP, "roof", vertices, [face])
    for row in range(rows):
        low, high = row / rows, (row + 0.94) / rows
        for column in range(columns):
            left, right = column / columns, (column + 1) / columns
            middle = (left + right) / 2
            tile = [point(u, t, lift) for t, peak in ((low, 0.058), (high, 0.037))
                    for u, lift in ((left, 0.015), (middle, peak), (right, 0.015))]
            faces = [(0, 1, 4, 3), (1, 2, 5, 4)]
            if face[0] != 0:
                faces = [f[::-1] for f in faces]
            mesh(GROUP, "roof", tile, faces, 0.23)


def gable_roof(center, half_run, half_span, edge, ridge, cross=False):
    def point(u, v, z):
        return (center + v, u, z) if cross else (u + center, v, z)

    for side in (-1, 1):
        a, b = [point(u, side * half_span, edge) for u in (-half_run, half_run)]
        c, d = [point(u, 0, ridge) for u in (-half_run, half_run)]
        roof_plane(a, b, c, d)
        if not cross:
            block("fascia", (center, side * half_span, edge - 0.08),
                  (2 * half_run, 0.14, 0.17))
        for eaves, peak in ((a, c), (b, d)):
            timber_between("fascia", eaves, peak, 0.15, 0.15)
    ridge_size = (0.19, 2 * half_run, 0.13) if cross else (2 * half_run, 0.19, 0.13)
    ridge_point = (center, 0, ridge + 0.07)
    block("ridge_cap", ridge_point, ridge_size)


def gable_face(center, plane, span, ridge, cross=False):
    side = 1 if plane > 0 else -1
    edge = 3.29 if cross else 3.41
    points = [(center - span, plane, EAVE), (center + span, plane, EAVE),
              (center + span, plane, edge), (center, plane, ridge),
              (center - span, plane, edge)]
    if not cross:
        points = [(y, x, z) for x, y, z in points]
    face = (0, 1, 2, 3, 4)
    mesh(GROUP, "plaster", points, [face if (side < 0) == cross else face[::-1]])


def platform_canopy():
    edge_y = 5.65
    outer, inner = 2.53, 3.03
    left, right = -7.7, 11.45
    roof_plane((left, edge_y, outer), (right, edge_y, outer),
               (left, WALL_Y, inner), (right, WALL_Y, inner), tile_pitch=0.39)
    block("fascia", ((left + right) / 2, edge_y, outer - 0.075),
          (right - left, 0.15, 0.17))
    block("fascia", ((left + right) / 2, edge_y - 0.16, 2.47),
          (right - left, 0.17, 0.15))
    for x in (-6.75, -1.10, 4.55, 10.2):
        block("concrete", (x, edge_y - 0.16, 0.11), (0.29, 0.29, 0.22))
        block("timber", (x, edge_y - 0.16, 1.29), (0.16, 0.16, 2.18))
        timber_between("fascia", (x, edge_y, outer - 0.09),
                       (x, WALL_Y, inner - 0.09), 0.14, 0.15)
        for side in (-1, 1):
            timber_between("timber", (x, edge_y - 0.16, 1.79),
                           (x + side * 0.62, edge_y - 0.16, 2.42), 0.125, 0.13)
    # The archive brace view shows board joints crossing the longitudinal beam.
    count = ceil((right - left) / 0.25)
    spacing = (right - left) / count
    for index in range(count):
        start = left + index * spacing
        end = start + spacing - 0.006
        vertices = [(start, WALL_Y, inner - 0.065), (start, edge_y, outer - 0.065),
                    (end, edge_y, outer - 0.065), (end, WALL_Y, inner - 0.065)]
        mesh(GROUP, "fascia", vertices, [(3, 2, 1, 0)], 0.04)


def build():
    left, right = -10.95, 11.85
    elevation((left, -WALL_Y, 0), (right, -WALL_Y, 0),
              [(2.25, 1.35, 1.17, 2.54, 2), (7.1, 3.45, 0.9, 2.41, 4),
               (12.3, 0.85, 0.89, 2.46, 1), (14.85, 1.8, 0.085, 2.38, 2),
               (17.55, 1.08, 0.87, 2.46, 2)])
    elevation((right, WALL_Y, 0), (left, WALL_Y, 0),
              [(3.1, 1.4, 0.86, 2.33, 2), (7.2, 1.65, 0.09, 2.41, 2),
               (13.6, 2.0, 0.92, 2.42, 3), (20.15, 0.94, 0.07, 2.31, 1)])
    elevation((right, -WALL_Y, 0), (right, WALL_Y, 0), [])
    elevation((left, WALL_Y, 0), (left, -WALL_Y, 0),
              [(2.15, 1.18, 1.05, 2.10, 2), (5.4, 1.17, 1.05, 2.1, 2)])
    for side in (-1, 1):
        block("plaster", (0.45, side * (WALL_Y - 0.04), 3.27),
              (22.8, 0.08, 0.26))
    block("concrete", (0.45, 0, 0.04), (22.8, 7.1, 0.08))
    gable_roof(0.45, 11.97, 4.12, EAVE, 5.04)
    for side in (-1, 1):
        gable_face(0, right if side > 0 else left, WALL_Y, 5.04)
        gable_face(CROSS_X, side * 4.15, 4.55, 5.75, cross=True)
        # The projecting entrance has short return walls between it and the main block.
        block("plaster", (CROSS_X, side * 3.84, 3.32), (8.8, 0.60, 0.40))
        block("timber", (CROSS_X, side * 4.18, 4.31), (2.04, 0.12, 0.96))
        block("fascia", (CROSS_X, side * 4.245, 4.31), (1.81, 0.025, 0.75))
    # The transom below the plaque appears on the forecourt elevation.
    block("timber", (CROSS_X, -4.185, 3.52), (3.03, 0.08, 0.48))
    for offset in (-1.13, -0.38, 0.38, 1.13):
        block("glass", (CROSS_X + offset, -4.232, 3.52), (0.62, 0.026, 0.34))
    gable_roof(CROSS_X, 4.28, 4.88, 3.18, 5.76, cross=True)

    # Lower outshot at the northwest end and short forecourt entry hood.
    block("plaster", (-12.0, 0, 1.40), (2.1, 6.1, 2.8))
    block("base", (-12.0, 0, SKIRT / 2), (2.13, 6.13, SKIRT))
    roof_plane((-13.3, -3.35, 2.76), (-13.3, 3.35, 2.76),
               (left, -3.35, 3.20), (left, 3.35, 3.20))
    roof_plane((1.2, -4.97, 2.62), (6.56, -4.97, 2.62),
               (1.2, -WALL_Y, 2.87), (6.56, -WALL_Y, 2.87))
    block("fascia", (3.88, -4.96, 2.57), (5.36, 0.12, 0.17))
    for x in (2.0, 5.77):
        timber_between("timber", (x, -3.57, 2.12), (x, -4.64, 2.65), 0.105, 0.12)
    block("roof", (-1.20, -0.53, 4.85), (0.65, 0.49, 0.96))
    block("metal", (-1.20, -0.53, 5.34), (0.74, 0.58, 0.08))
    platform_canopy()


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    vertices, faces, colors, _ = parts[GROUP]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, colors):
        for loop in polygon.loop_indices:
            layer.data[loop].color = color
    material = bpy.data.materials.new("Painted timber and plaster")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    tint = nodes.new("ShaderNodeVertexColor")
    tint.layer_name = layer.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.78
    material.node_tree.links.new(tint.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/models/heroes" / f"{ASSET}.glb"),
                             export_format="GLB", export_yup=True, export_animations=False)


if __name__ == "__main__":
    export()
