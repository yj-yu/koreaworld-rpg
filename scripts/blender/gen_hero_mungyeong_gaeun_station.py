"""Build the exterior of Former Gaeun Station. Blender -Y faces the forecourt."""
from math import cos, pi
from pathlib import Path

import bpy

ASSET = Path(__file__).resolve().parents[2] / "public/models/heroes/mungyeong-gaeun-station.glb"
CREAM = (0.72, 0.73, 0.59)
BASE = (0.46, 0.47, 0.43)
MINT = (0.38, 0.56, 0.47)
GREEN = (0.17, 0.33, 0.24)
WOOD = (0.14, 0.10, 0.065)
CEDAR = (0.36, 0.16, 0.062)
GLASS = (0.066, 0.11, 0.096)
FASCIA = (0.50, 0.48, 0.40)
CANOPY_PANEL = (0.24, 0.30, 0.30)
CANOPY_SEAM = (0.075, 0.095, 0.088)
EAVES = 3.14


def build():
    vertices, faces, colors = [], [], []

    def face(points, color):
        first = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(first, len(vertices))))
        colors.append(color)

    def solid(front, back, color):
        face(front, color)
        face(back[::-1], color)
        for i in range(len(front)):
            j = (i + 1) % len(front)
            face((front[j], front[i], back[i], back[j]), color)

    def box(x0, x1, y0, y1, z0, z1, color):
        top = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        solid(top, [(x, y, z0) for x, y, _ in top], color)

    def wall(start, end, openings, height=EAVES):
        length = ((end[0] - start[0]) ** 2 + (end[1] - start[1]) ** 2) ** 0.5
        ux, uy = (end[0] - start[0]) / length, (end[1] - start[1]) / length

        def panel(left, right, bottom, top, color, inset=0):
            if right <= left or top <= bottom:
                return
            face([(start[0] + u * ux - inset * uy, start[1] + u * uy + inset * ux, z)
                  for u, z in ((left, bottom), (right, bottom), (right, top), (left, top))], color)

        def masonry(left, right, bottom, top):
            courses = [(0.16, 0.30, BASE), (0.30, 0.316, FASCIA),
                       (0.316, 0.48, BASE), (0.48, 0.497, FASCIA),
                       (0.497, 0.64, BASE), (0.64, height, CREAM)]
            for low, high, color in courses:
                panel(left, right, max(bottom, low), min(top, high), color)

        previous = 0
        for left, right, low, high, cols, rows, is_door in openings:
            masonry(previous, left, 0.16, height)
            masonry(left, right, 0.16, low)
            masonry(left, right, high, height)
            previous = right
            # Segmented returns preserve the reveal around the recessed insert.
            def point(u, z, d):
                return (start[0] + u * ux - d * uy, start[1] + u * uy + d * ux, z)

            corners = [(left, low), (right, low), (right, high), (left, high)]
            for i, a in enumerate(corners):
                b = corners[i - 1]
                face([point(*a, 0), point(*b, 0), point(*b, 0.11), point(*a, 0.11)], FASCIA)
            frame = MINT if is_door else FASCIA
            panel(left, right, low, high, frame, 0.11)
            sill = low + 0.70 if is_door else low
            for col in range(cols):
                a = left + (right - left) * col / cols
                b = left + (right - left) * (col + 1) / cols
                for row in range(rows):
                    c = sill + (high - sill) * row / rows
                    d = sill + (high - sill) * (row + 1) / rows
                    panel(a + 0.025, b - 0.025, c + 0.021, d - 0.021, GLASS, 0.105)
        masonry(previous, length, 0.16, height)

    def roof(axis, start, end, center, half, eave, ridge, into_cross_gable=False, tile_pitch=0.36):
        """Two roof planes with shallow repeated tile rolls and overlapping courses."""
        def point(u, v, z):
            if into_cross_gable:
                # Taper the last portion of each course to the roof valley.
                # At the eave the join is near the cross-gable's outer fascia.
                valley_end = end - 2.14 * abs(v) / half
                u -= max(0, (u - (end - 3)) / 3) * (end - valley_end)
            return (u, center + v, z) if axis == "x" else (center - v, u, z)

        repeats = round((end - start) / tile_pitch)
        segments = repeats * 4
        courses = round(half / 0.39)
        for sign in (-1, 1):
            for row in range(courses):
                inner = half * row / courses
                outer = half * (row + 1) / courses
                for i in range(segments):
                    patch = []
                    for j, distance, lip in ((i, inner, 0), (i + 1, inner, 0),
                                             (i + 1, outer, 0.025), (i, outer, 0.025)):
                        u = start + (end - start) * j / segments
                        wave = 0.025 * (1 - cos(pi * j / 2))
                        z = ridge + (eave - ridge) * distance / half + wave + lip
                        patch.append(point(u, sign * distance, z))
                    shade = (0.79, 0.91, 1.04, 0.91)[i % 4] * (0.94 if row % 3 == 1 else 1)
                    face(patch if sign > 0 else patch[::-1], tuple(c * shade for c in GREEN))
            lower = [point(start, 0, ridge - 0.15), point(end, 0, ridge - 0.15),
                     point(end, sign * half, eave - 0.15), point(start, sign * half, eave - 0.15)]
            face(lower if sign < 0 else lower[::-1], WOOD)
            edge = [point(start, sign * half, eave - 0.15), point(end, sign * half, eave - 0.15),
                    point(end, sign * half, eave + 0.04), point(start, sign * half, eave + 0.04)]
            face(edge if sign < 0 else edge[::-1], WOOD)
            verge_ends = [(start, -1)] if into_cross_gable else [(start, -1), (end, 1)]
            for u, direction in verge_ends:
                fascia = [point(u, 0, ridge + 0.05), point(u, sign * half, eave + 0.055),
                          point(u, sign * half, eave - 0.12), point(u, 0, ridge - 0.12)]
                if sign != direction:
                    fascia.reverse()
                solid(fascia, [(x - 0.04 * direction, y, z) if axis == "x"
                              else (x, y - 0.04 * direction, z) for x, y, z in fascia], FASCIA)
        if axis == "x":
            box(start - 0.05, end + 0.05, center - 0.08, center + 0.08, ridge, ridge + 0.08, GREEN)
        else:
            box(center - 0.08, center + 0.08, start - 0.05, end + 0.05, ridge, ridge + 0.08, GREEN)

    # Main wall outline follows the mapped station rectangle. Each window group
    # is read along the exterior wall in counterclockwise order.
    box(-11.30, 11.30, -3.30, 3.30, 0, 0.16, BASE)
    wall((-11.30, -3.30), (11.30, -3.30), [
        (1.15, 2.24, 1.05, 2.40, 2, 3, False),
        (4.30, 5.55, 1.58, 2.43, 2, 1, False),
        (7.00, 11.36, 0.76, 2.67, 8, 4, False),
        (16.61, 16.93, 0.77, 2.60, 1, 5, False),
        (18.32, 20.26, 0.16, 2.64, 2, 2, True),
        (21.65, 21.97, 0.77, 2.60, 1, 5, False),
    ])
    wall((11.30, -3.30), (11.30, 3.30), [(0.90, 5.65, 0.73, 2.66, 8, 5, False)])
    wall((11.30, 3.30), (-11.30, 3.30), [
        (0.85, 3.15, 0.16, 2.59, 4, 3, True),
        (4.20, 6.92, 0.79, 2.46, 6, 4, False),
        (9.95, 12.30, 0.96, 2.23, 4, 3, False),
        (13.00, 13.95, 0.16, 2.18, 1, 1, True),
        (17.98, 18.98, 0.16, 2.17, 1, 1, True),
        (20.00, 21.67, 0.98, 2.23, 3, 3, False),
    ])
    wall((-11.30, 3.30), (-11.30, -3.30), [(2.72, 4.34, 1.03, 2.37, 3, 3, False)])
    for y, sign in ((-3.30, -1), (3.30, 1)):
        triangle = [(4.68, y, EAVES), (11.30, y, EAVES), (7.99, y, 5.25)]
        face(triangle if sign < 0 else triangle[::-1], CREAM)
    face([(-11.30, 3.30, EAVES), (-11.30, -3.30, EAVES), (-11.30, 0, 4.17)], CREAM)

    roof("x", -6.45, 6.65, 0, 3.64, 3.08, 4.48, into_cross_gable=True)
    roof("x", -11.62, -6.30, 0, 3.62, 3.05, 4.25, tile_pitch=0.41)
    # Close the short transverse riser where the service wing roof steps down.
    face([(-6.43, 2.95, 3.28), (-6.43, -2.95, 3.28), (-6.43, 0, 4.42)], CREAM)
    roof("y", -3.71, 3.75, 7.99, 3.64, 3.04, 5.42)
    box(4.28, 5.00, 0.99, 1.63, 3.73, 5.23, CREAM)
    box(4.23, 5.05, 0.94, 1.68, 5.20, 5.30, CREAM)

    # Forecourt gable, louver, nameboard backing and bracketed entry hood.
    box(7.70, 8.28, -3.345, -3.30, 4.49, 4.87, WOOD)
    for i in range(6):
        z = 4.51 + 0.057 * i
        box(7.72, 8.26, -3.368, -3.345, z, z + 0.022, FASCIA)
    box(7.06, 8.92, -3.405, -3.30, 3.56, 4.38, MINT)
    box(7.13, 8.85, -3.419, -3.405, 3.61, 4.33, CREAM)
    box(7.06, 8.92, 3.30, 3.405, 3.56, 4.38, MINT)
    box(7.13, 8.85, 3.405, 3.419, 3.61, 4.33, CREAM)
    # Plain Korean station lettering in original stroke geometry.
    glyphs = [
        [(0.05, 0.86, 0.43, 0.86), (0.43, 0.86, 0.43, 0.24),
         (0.62, 0.11, 0.62, 0.92), (0.62, 0.55, 0.92, 0.55)],
        [(0.30, 0.89, 0.70, 0.89), (0.70, 0.89, 0.76, 0.78),
         (0.76, 0.78, 0.70, 0.67), (0.70, 0.67, 0.30, 0.67),
         (0.30, 0.67, 0.24, 0.78), (0.24, 0.78, 0.30, 0.89),
         (0.09, 0.51, 0.91, 0.51), (0.21, 0.34, 0.21, 0.13),
         (0.21, 0.13, 0.86, 0.13)],
        [(0.16, 0.91, 0.42, 0.91), (0.42, 0.91, 0.48, 0.77),
         (0.48, 0.77, 0.42, 0.63), (0.42, 0.63, 0.16, 0.63),
         (0.16, 0.63, 0.10, 0.77), (0.10, 0.77, 0.16, 0.91),
         (0.52, 0.84, 0.79, 0.84), (0.52, 0.69, 0.79, 0.69),
         (0.79, 0.55, 0.79, 0.94), (0.22, 0.40, 0.79, 0.40),
         (0.79, 0.40, 0.79, 0.11)],
    ]
    for i, glyph in enumerate(glyphs):
        for x0, z0, x1, z1 in glyph:
            x = 7.28 + 0.50 * i
            dx, dz = x1 - x0, z1 - z0
            length = (dx * dx + dz * dz) ** 0.5
            ox, oz = -dz * 0.038 / length, dx * 0.038 / length
            stroke = [(x + 0.41 * u, -3.421, 3.76 + 0.42 * v)
                      for u, v in ((x0 + ox, z0 + oz), (x0 - ox, z0 - oz),
                                   (x1 - ox, z1 - oz), (x1 + ox, z1 + oz))]
            face(stroke, WOOD)
            face([(15.98 - sx, -sy, sz) for sx, sy, sz in stroke], WOOD)
    hood = [(6.60, -4.08, 2.84), (9.38, -4.08, 2.84),
            (9.38, -3.29, 3.00), (6.60, -3.29, 3.00)]
    solid(hood, [(x, y, z - 0.10) for x, y, z in hood], WOOD)
    for x in (6.85, 9.06):
        bracket = [(x, -3.32, 2.34), (x, -3.32, 2.48),
                   (x, -3.92, 2.75), (x, -4.02, 2.75)]
        solid(bracket, [(x - 0.09, y, z) for _, y, z in bracket], WOOD)
    box(6.85, 9.10, -3.71, -3.30, 0, 0.10, BASE)
    # Two outward-folded timber shutters flank the inset doors.
    for x in (6.69, 9.29):
        box(x - 0.43, x + 0.43, -3.40, -3.34, 0.17, 2.25, MINT)
        box(x - 0.32, x + 0.32, -3.412, -3.40, 1.21, 2.11, GLASS)

    # Trackside lean-to reconstructed in its glazed, post-renovation form.
    canopy_left, canopy_right = -1.52, 11.57
    canopy_wall, canopy_edge = 3.23, 5.03
    canopy_high, canopy_low = 2.98, 2.58

    def canopy_strip(left, right, top_offset):
        return [(left, canopy_wall, canopy_high + top_offset),
                (right, canopy_wall, canopy_high + top_offset),
                (right, canopy_edge, canopy_low + top_offset),
                (left, canopy_edge, canopy_low + top_offset)]

    panel = canopy_strip(canopy_left, canopy_right, 0)
    solid(panel, canopy_strip(canopy_left, canopy_right, -0.09), CANOPY_PANEL)
    # The raised caps end at the eave lip. The side return is a plain fascia.
    panel_count = 23
    pitch = (canopy_right - canopy_left) / panel_count
    for i in range(1, panel_count):
        x = canopy_left + i * pitch
        solid(canopy_strip(x - 0.021, x + 0.021, 0.045),
              canopy_strip(x - 0.027, x + 0.027, -0.005), CANOPY_SEAM)
    box(1.74, 11.30, 3.30, 4.92, 0, 0.16, BASE)
    box(1.74, 11.30, 4.86, 4.89, 0.34, 2.50, GLASS)
    box(1.74, 11.30, 4.84, 4.94, 0.16, 0.35, CEDAR)
    for i in range(13):
        x = 1.78 + 0.79 * i
        box(x - 0.045, x + 0.045, 4.83, 4.94, 0.16, 2.55, CEDAR)
    for x0, x1 in ((1.74, 1.80), (11.25, 11.30)):
        box(x0, x1, 3.30, 4.87, 0.34, 2.52, GLASS)
        box(x0, x1, 3.30, 4.87, 0.16, 0.34, CEDAR)
        for y in (3.37, 4.10, 4.84):
            box(x0 - 0.018, x1 + 0.018, y - 0.045, y + 0.045, 0.16, 2.57, CEDAR)
    for x in (-1.18, 1.54):
        box(x - 0.055, x + 0.055, 4.85, 4.96, 0.0, 2.54, FASCIA)

    mesh = bpy.data.meshes.new("station-exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    layer = mesh.color_attributes.new(name="finish", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            layer.data[loop].color = (*color, 1)
    material = bpy.data.materials.new("station-finishes")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.78
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = layer.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new("station-exterior", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              use_selection=True, export_materials="EXPORT")
