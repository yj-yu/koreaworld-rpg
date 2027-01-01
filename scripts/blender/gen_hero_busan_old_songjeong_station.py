"""Former Songjeong Station exterior. Blender -Y faces the street."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts

ASSET = "busan-old-songjeong-station"
ROOT = Path(__file__).resolve().parents[2]
HALF_LENGTH = 9.0
HALF_DEPTH = 3.4
EAVE = 3.26
MAIN_RISE = 1.18
CROSS_RISE = 1.71
CROSS_X = 4.85
CROSS_HALF = 3.65
ROOF_DEPTH = 3.82
STREET_GABLE = -3.88
PLATFORM_EDGE = 5.56
POSTS = (-5.80, -1.22, 3.22, 7.80)

PALETTE.update(
    plaster=(0.58, 0.57, 0.52), masonry=(0.34, 0.32, 0.26),
    fascia=(0.235, 0.237, 0.223), framing=(0.31, 0.34, 0.33),
    glass=(0.16, 0.21, 0.21), roof=(0.084, 0.109, 0.143),
    seams=(0.095, 0.122, 0.155), concrete=(0.31, 0.30, 0.27),
)


def block(color, center, size):
    box(ASSET, color, center, size)


def panel(color, points, reverse=False):
    order = tuple(range(len(points)))
    mesh(ASSET, color, points, [order[::-1] if reverse else order])


def timber(color, start, end, width, depth):
    start, end = Vector(start), Vector(end)
    cross = Vector((0, 1, 0))
    normal = (end - start).normalized().cross(cross)
    points = [tuple(point + a * cross * depth / 2 + b * normal * width / 2)
              for point in (start, end) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh(ASSET, color, points, [(3, 2, 1, 0), (4, 5, 6, 7),
                               (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def opening(x, wall, bottom, top, width, columns, rows, door=False):
    """Sash and infill sit above the plaster face on each elevation."""
    side = 1 if wall > 0 else -1
    mid = (bottom + top) / 2
    block("framing", (x, wall + side * 0.02, mid), (width, 0.08, top - bottom))
    glazing_bottom = bottom + 0.78 if door else bottom + 0.075
    left = x - width / 2 + 0.075
    pitch = (width - 0.15) / columns
    rise = (top - 0.075 - glazing_bottom) / rows
    for i in range(columns):
        for j in range(rows):
            block("glass", (left + (i + 0.5) * pitch, wall + side * 0.067,
                            glazing_bottom + (j + 0.5) * rise),
                  (pitch - 0.035, 0.02, rise - 0.028))
    if not door:
        block("fascia", (x, wall + side * 0.06, bottom), (width + 0.09, 0.15, 0.055))


def roof_surface(point, reverse, rows, bays):
    panel("roof", [point(0, 0), point(1, 0), point(1, 1), point(0, 1)], reverse)
    for row in range(rows):
        low, high = row / rows, (row + 0.965) / rows
        for bay in range(bays):
            left, right = (bay + 0.042) / bays, (bay + 0.958) / bays
            panel("seams", [point(left, low, 0.010), point(right, low, 0.010),
                            point(right, high, 0.006), point(left, high, 0.006)], reverse)


def roof():
    """Trim the two roof volumes at their shared valleys."""
    end = HALF_LENGTH + 0.40
    for side, cross_edge in ((-1, -4.18), (1, 4.03)):
        for wing, outer_x in ((-1, -end), (1, end)):
            def main(u, t, lift=0):
                seam = CROSS_X + wing * CROSS_HALF * (1 - t * MAIN_RISE / CROSS_RISE)
                return (outer_x + u * (seam - outer_x), side * ROOF_DEPTH * (1 - t),
                        EAVE + MAIN_RISE * t + lift)

            roof_surface(main, wing * side < 0, 11, 38 if wing < 0 else 8)
            a, b = main(0, 0), main(1, 0)
            block("fascia", ((a[0] + b[0]) / 2, a[1], a[2] - 0.04),
                  (abs(a[0] - b[0]), 0.13, 0.11))

            def cross(u, t, lift=0):
                inner = side * ROOF_DEPTH * max(0, 1 - t * CROSS_RISE / MAIN_RISE)
                return (CROSS_X + wing * CROSS_HALF * (1 - t),
                        cross_edge + (inner - cross_edge) * u, EAVE + CROSS_RISE * t + lift)

            split = MAIN_RISE / CROSS_RISE
            for start, stop, rows in ((0, split, 8), (split, 1, 4)):
                roof_surface(lambda u, t, lift=0: cross(u, start + (stop-start)*t, lift),
                             wing * side > 0, rows, 12)
            a, b = cross(0, 0), cross(0, 1)
            timber("fascia", a, b, 0.16, 0.16)
        # Timber-lined gables fill the gap between the wall plate and each roof.
        y = STREET_GABLE if side < 0 else HALF_DEPTH
        panel("plaster", [(CROSS_X - CROSS_HALF, y, 3.23),
                          (CROSS_X + CROSS_HALF, y, 3.23),
                          (CROSS_X, y, EAVE + CROSS_RISE)], side > 0)
    for side in (-1, 1):
        x = side * HALF_LENGTH
        panel("plaster", [(x, -HALF_DEPTH, 3.23), (x, HALF_DEPTH, 3.23),
                          (x, HALF_DEPTH, EAVE + MAIN_RISE * (1 - HALF_DEPTH / ROOF_DEPTH)), (x, 0, EAVE + MAIN_RISE),
                          (x, -HALF_DEPTH, EAVE + MAIN_RISE * (1 - HALF_DEPTH / ROOF_DEPTH))], side < 0)
        for y in (-ROOF_DEPTH, ROOF_DEPTH):
            timber("fascia", (side * end, y, EAVE), (side * end, 0, EAVE + MAIN_RISE), 0.145, 0.17)
    for left, right in ((-end, CROSS_X - CROSS_HALF * (1 - MAIN_RISE / CROSS_RISE)),
                        (CROSS_X + CROSS_HALF * (1 - MAIN_RISE / CROSS_RISE), end)):
        block("roof", ((left + right) / 2, 0, EAVE + MAIN_RISE + 0.025),
              (right - left, 0.15, 0.075))
    block("roof", (CROSS_X, -0.075, EAVE + CROSS_RISE + 0.025), (0.14, 8.21, 0.075))


def lean_to(left, right, inner, outer, high, low):
    side = 1 if outer > inner else -1
    roof_surface(lambda u, t, lift=0: (left + (right-left)*u, outer + (inner-outer)*t,
                                      low + (high-low)*t + lift),
                 side > 0, 5, max(8, round((right-left)*2.5)))
    panel("framing", [(left, outer, low - 0.08), (right, outer, low - 0.08),
                      (right, inner, high - 0.08), (left, inner, high - 0.08)], side < 0)
    block("fascia", ((left + right) / 2, outer, low - 0.043),
          (right - left, 0.13, 0.12))


def build():
    block("masonry", (0, 0, 0.38), (18.0, 6.8, 0.76))
    block("plaster", (0, 0, 1.995), (18.0, 6.8, 2.47))
    block("masonry", (CROSS_X, -3.60, 0.38), (6.85, 0.56, 0.76))
    block("plaster", (CROSS_X, -3.60, 1.995), (6.85, 0.56, 2.47))
    for x, wall, width in ((-3.25, -HALF_DEPTH, 4.02), (-7.55, -HALF_DEPTH, 1.46),
                           (-7.40, 4.48, 2.5)):
        opening(x, wall, 0.91, 2.75, width, 3, 3)
    opening(CROSS_X, STREET_GABLE, 0.27, 2.85, 1.77, 2, 4, door=True)
    opening(CROSS_X, STREET_GABLE, 3.09, 3.49, 0.98, 3, 1)
    opening(CROSS_X, STREET_GABLE, 4.25, 4.65, 0.33, 1, 3)
    opening(CROSS_X, HALF_DEPTH, 0.13, 2.72, 1.85, 2, 4, door=True)
    opening(0.30, HALF_DEPTH, 0.13, 2.53, 0.87, 1, 3, door=True)
    # Thin joints between courses on the rendered masonry skirt.
    for left, right, y in ((-8.98, 1.39, -3.4), (8.29, 8.98, -3.4),
                           (1.43, 3.95, STREET_GABLE), (5.75, 8.26, STREET_GABLE),
                           (-8.98, -0.2, 3.4), (0.8, 3.88, 3.4), (5.82, 8.98, 3.4)):
        for z in (0.20, 0.40, 0.59):
            block("concrete", ((left + right) / 2, y, z), (right - left, 0.023, 0.016))
    block("concrete", (CROSS_X, -4.43, 0.073), (6.57, 1.10, 0.146))
    block("concrete", (CROSS_X, -4.28, 0.165), (6.57, 0.80, 0.132))
    lean_to(3.13, 6.57, STREET_GABLE, -4.75, 3.04, 2.90)
    block("masonry", (0.95, -0.62, 4.28), (0.72, 0.59, 1.05))
    block("concrete", (0.95, -0.62, 4.81), (0.79, 0.65, 0.09))
    roof()

    # Projecting glazed bay at the end of the trackside canopy.
    block("masonry", (-7.50, 3.93, 0.38), (3.0, 1.10, 0.76))
    block("plaster", (-7.50, 3.93, 1.835), (3.0, 1.10, 2.17))
    lean_to(-9.17, -5.91, 3.37, 4.65, 3.27, 2.94)

    # The four track-facing uprights carry paired braces in the plane of the beam.
    lean_to(-6.15, 8.87, 3.35, PLATFORM_EDGE, 3.27, 2.87)
    block("concrete", (1.24, 4.48, 0.043), (15.53, 2.16, 0.086))
    block("framing", (1.36, 5.40, 2.73), (15.02, 0.17, 0.18))
    for x in POSTS:
        block("concrete", (x, 5.40, 0.135), (0.31, 0.31, 0.12))
        block("framing", (x, 5.40, 1.43), (0.16, 0.17, 2.49))
        for direction in (-1, 1):
            timber("framing", (x, 5.40, 2.13), (x + direction * 0.47, 5.40, 2.66),
                   0.105, 0.12)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    vertices, faces, colors, _ = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, colors):
        for loop in polygon.loop_indices:
            layer.data[loop].color = color
    material = bpy.data.materials.new("Station exterior")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    tint = nodes.new("ShaderNodeVertexColor")
    tint.layer_name = layer.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.79
    material.node_tree.links.new(tint.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/models/heroes" / f"{ASSET}.glb"),
                             export_format="GLB", export_yup=True, export_animations=False)


if __name__ == "__main__":
    export()
