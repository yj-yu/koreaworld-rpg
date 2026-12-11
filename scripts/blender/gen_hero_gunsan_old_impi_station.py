"""Build the former Impi station house in Blender. Local -Y faces the forecourt."""
from math import hypot
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / "public/models/heroes/gunsan-old-impi-station.glb"

# Local proportions. The mesh conversion below sets the surveyed overall spans.
EAVES = 3.10
HEIGHT_SCALE = 1.32
RIDGE = 6.582 / HEIGHT_SCALE
CROSS_RIDGE = 7.532 / HEIGHT_SCALE
PLINTH = 0.69
WALL_X = 7.60
WALL_Y = 2.70
IVORY = (0.77, 0.74, 0.66)
MINT = (0.27, 0.59, 0.56)
FRAME = (0.25, 0.43, 0.37)
WOOD = (0.20, 0.13, 0.09)
GLASS = (0.075, 0.12, 0.115)
STONE = (0.29, 0.29, 0.26)
ROOF = (0.16, 0.23, 0.22)
SEAM = (0.105, 0.155, 0.151)
RAIN_PIPE = (0.12, 0.085, 0.065)


def build():
    vertices, faces, colors = [], [], []

    def face(points, color):
        start = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(start, len(vertices))))
        colors.append(color)

    def solid(outline, back, color):
        face(outline, color)
        face(back[::-1], color)
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            face((outline[j], outline[i], back[i], back[j]), color)

    def box(x, y, z, width, depth, height, color):
        x0, x1 = x - width / 2, x + width / 2
        y0, y1 = y - depth / 2, y + depth / 2
        z0, z1 = z - height / 2, z + height / 2
        outline = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        solid(outline, [(a, b, z0) for a, b, _ in outline], color)

    def elevation(start, end, openings):
        # Runs counterclockwise around the building. Openings are distances
        # along the wall, measured from the start of the run.
        dx, dy = end[0] - start[0], end[1] - start[1]
        length = hypot(dx, dy)
        ux, uy = dx / length, dy / length

        def point(u, z, outset):
            return (start[0] + u * ux + outset * uy,
                    start[1] + u * uy - outset * ux, z)

        def panel(left, right, bottom, top, color, outset=0, thickness=0.23):
            if right <= left or top <= bottom:
                return
            corners = [(left, bottom), (right, bottom), (right, top), (left, top)]
            outer = [point(u, z, outset) for u, z in corners]
            if thickness:
                solid(outer, [point(u, z, outset - thickness) for u, z in corners], color)
            else:
                face(outer, color)

        def masonry(left, right, bottom, top):
            # Exterior sheets meet edge to edge at corners. Solid trim adds
            # the visible depth at openings without overlapping wall end caps.
            panel(left, right, bottom, min(top, PLINTH), MINT, thickness=0)
            panel(left, right, max(bottom, PLINTH), top, IVORY, thickness=0)

        previous = 0
        for center, width, low, high, style in openings:
            left, right = center - width / 2, center + width / 2
            masonry(previous, left, 0, EAVES)
            masonry(left, right, 0, low)
            masonry(left, right, high, EAVES)
            previous = right
            count = {"window": 1, "pair": 2, "triple": 3, "door": 2}[style]
            door = style == "door"
            trim = FRAME
            for z in (low, high):
                panel(left - 0.085, right + 0.085, max(0, z - 0.065), z + 0.065,
                      trim, 0.065, 0.12)
            panel(left, right, low, high, GLASS, -0.12, 0.035)
            if door:
                panel(left, right, low, low + 0.78, FRAME, -0.085, 0.04)
            for i in range(count + 1):
                u = left + width * i / count
                half = 0.065 if i in (0, count) else 0.080
                panel(u - half, u + half, low, high, trim, 0.045, 0.19)
            for i in range(count):
                u = left + width * (i + 0.5) / count
                panel(u - 0.023, u + 0.023, low + (0.78 if door else 0), high,
                      trim, -0.028, 0.075)
            for fraction in ((0.68,) if door else (0.32, 0.62)):
                z = low + (high - low) * fraction
                panel(left, right, z - 0.025, z + 0.025, trim, -0.026, 0.075)
            if not door:
                panel(left - 0.12, right + 0.12, low - 0.09, low - 0.035, FRAME, 0.095, 0.18)
        masonry(previous, length, 0, EAVES)


    def beam(start, end, width, color):
        # Square timber or metal member with its width measured normal to the run.
        axis = (Vector(end) - Vector(start)).normalized()
        side = axis.cross(Vector((0, 0, 1)))
        if side.length < 1e-6:
            side = Vector((1, 0, 0))
        side = side.normalized() * width / 2
        up = axis.cross(side)
        corners = [-side - up, -side + up, side + up, side - up]
        solid([Vector(start) + v for v in corners], [Vector(end) + v for v in corners], color)

    def roof_seam(start, end):
        # A folded joint has two exposed faces and a base seated in the roof.
        sideways = (end - start).cross(Vector((0, 0, 1))).normalized() * 0.0055
        base = Vector((0, 0, -0.004))
        profile = [base - sideways, base + sideways, Vector((0, 0, 0.011))]
        solid([start + v for v in profile], [end + v for v in profile], SEAM)

    def rain_pipe(path):
        # Sweep a square section through the elbow using shared corner rings.
        centers = list(map(Vector, path))
        edges = [(end - start).normalized() for start, end in zip(centers, centers[1:])]
        tangents = [edges[0], *((a + b).normalized() for a, b in zip(edges, edges[1:])), edges[-1]]
        rings = []
        for center, tangent in zip(centers, tangents):
            side = Vector((1, 0, 0)) * 0.037
            cross = tangent.cross(side).normalized() * 0.037
            rings.append([center + offset for offset in (-side - cross, -side + cross, side + cross, side - cross)])
        face(rings[0], RAIN_PIPE)
        for upper, lower in zip(rings, rings[1:]):
            for index in range(4):
                following = (index + 1) % 4
                face((upper[following], upper[index], lower[index], lower[following]), RAIN_PIPE)
        face(rings[-1][::-1], RAIN_PIPE)

    def roof_panel(points, tile_grid=None):
        solid(points, [(x, y, z - 0.11) for x, y, z in points], ROOF)
        if tile_grid is None:
            return

        # Standing diagonal joints in the surveyed copper sheets. Clip each
        # joint to the four edges of the roof panel in its own plane.
        low_left, low_right, high_right, high_left = map(Vector, points)
        columns, rows = tile_grid
        for slope in (-1, 1):
            for intercept in range(-rows, columns + rows + 1):
                ends = [(u, v) for u, v in (
                    (intercept, 0), (intercept + slope * rows, rows),
                    (0, -intercept / slope), (columns, (columns - intercept) / slope),
                ) if 0 <= u <= columns and 0 <= v <= rows]
                ends = list(dict.fromkeys(ends))
                if len(ends) == 2:
                    run = [low_left.lerp(low_right, u / columns).lerp(
                        high_left.lerp(high_right, u / columns), v / rows
                    ) for u, v in ends]
                    roof_seam(*run)

    def triangular_wall(points, offset):
        solid(points, [(x + offset[0], y + offset[1], z) for x, y, z in points], IVORY)

    def window(center, width=0.60):
        return center, width, 0.79, 2.55, "window"

    def door(center, width=1.52):
        return center, width, 0.10, 2.55, "door"

    lx, rx = -WALL_X, WALL_X
    fy, ry = -WALL_Y, WALL_Y
    x_scale = 17.140 / (2 * WALL_X)
    y_scale = 5.740 / (2 * WALL_Y)
    office_l = lx + 2.842 / x_scale
    office_r = office_l + 3.077 / x_scale
    office_y = ry + 1.900 / y_scale
    entrance = 2.65
    elevation((lx, fy), (rx, fy), [
        *[window(x) for x in (1.30, 3.86, 5.07, 6.24, 8.02)],
        door(entrance - lx),
        window(12.10, 0.47), window(13.56, 0.74),
    ])
    for x, start, end, sign, sash in (
        (rx, fy, ry, 1, (1.46, 2.70, 3.94)),
        (lx, ry, fy, -1, (2.72, 4.49)),
    ):
        elevation((x, start), (x, end), [window(y) for y in sash])
        gable = [(x, start, EAVES), (x, end, EAVES), (x, 0, RIDGE - 0.13)]
        triangular_wall(gable, (-sign * 0.17, 0))
        box(x + sign * 0.035, 0, 3.92, 0.08, 0.42, 0.64, FRAME)
        for z in (3.70, 3.79, 3.88, 3.97, 4.06, 4.15):
            box(x + sign * 0.082, 0, z, 0.026, 0.30, 0.024, SEAM)
    elevation((rx, ry), (office_r, ry), [
        window(1.18), window(2.67), door(rx - entrance), window(6.60),
        door(rx - office_r - 0.47, 0.80),
    ])
    elevation((office_r, ry), (office_r, office_y), [window(0.67, 0.60)])
    elevation((office_r, office_y), (office_l, office_y), [
        (0.68, 1.13, 0.79, 2.16, "pair"),
        (2.05, 1.13, 0.79, 2.16, "pair"),
    ])
    elevation((office_l, office_y), (office_l, ry), [window(0.66, 0.60)])
    elevation((office_l, ry), (lx, ry), [door(0.96, 0.95)])

    box(0, 0, 0.045, 15.20, 5.40, 0.09, STONE)
    box((office_l + office_r) / 2, (ry + office_y) / 2, 0.045,
        office_r - office_l, office_y - ry, 0.09, STONE)
    box(entrance, fy - 0.29, 0.045, 1.96, 0.58, 0.09, STONE)
    box((office_r + rx) / 2, (ry + office_y) / 2, 0.040, rx - office_r, office_y - ry, 0.08, STONE)

    # Long gable and two opposing cross-gables over the waiting room doors.
    eave_x, eave_y, roof_edge = rx + 0.59 / x_scale, 3.18, 2.97
    lip, half, low = 3.28, 3.00, roof_edge
    # A-007 and the forecourt oblique show drops at both end walls and
    # immediately left of the cross-gable valley on the north elevation.
    for x in (lx + 0.05, entrance - half - 0.08, rx - 0.05):
        rain_pipe([
            (x, -eave_y + 0.025, low - 0.065),
            (x, -eave_y + 0.025, low - 0.29),
            (x, fy - 0.06, low - 0.46),
            (x, fy - 0.06, 0.13),
            (x, fy - 0.15, 0.05),
        ])
    ridge_cut = half * (CROSS_RIDGE - RIDGE) / (CROSS_RIDGE - low)
    for sign in (-1, 1):
        for side in (-1, 1):
            # Stop the long roof at the valley so its eaves cannot cut across
            # either entrance gable.
            outside = side * eave_x
            inner_eave = entrance + side * half
            inner_ridge = entrance + side * ridge_cut
            points = [(outside, sign * eave_y, low), (inner_eave, sign * eave_y, low),
                      (inner_ridge, 0, RIDGE), (outside, 0, RIDGE)]
            if side * sign < 0:
                points = [points[1], points[0], points[3], points[2]]
            roof_panel(points, (16 if side < 0 else 9, 7))

    # The taller transverse ridge is continuous through the main roof.
    for side in (-1, 1):
        edge = entrance + side * half
        points = [(edge, -lip, low), (edge, lip, low),
                  (entrance, lip, CROSS_RIDGE), (entrance, -lip, CROSS_RIDGE)]
        roof_panel(points if side > 0 else points[::-1], (12, 7))

    for sign in (-1, 1):
        y = sign * WALL_Y
        gable = [(entrance - 2.74, y, EAVES), (entrance + 2.74, y, EAVES),
                 (entrance, y, CROSS_RIDGE - 0.11)]
        if sign > 0:
            gable.reverse()
        triangular_wall(gable, (0, -sign * 0.10))
        for side in (-1, 1):
            edge = entrance + side * half
            beam((edge, sign * lip, low - 0.055),
                 (entrance, sign * lip, CROSS_RIDGE - 0.055), 0.11, FRAME)
        box(entrance, y + sign * 0.047, 3.91, 1.80, 0.065, 0.64, IVORY)
        if sign < 0:
            box(entrance, y - 0.045, 4.65, 0.30, 0.085, 0.40, FRAME)
            box(entrance, y - 0.093, 4.65, 0.19, 0.024, 0.28, SEAM)

    # Trackside office hip rises into the main roof. Its outer edge stays low.
    ol, ore = office_l - 0.23, office_r + 0.23
    oh, oz, outer_y = 3.01, 4.25, office_y + 0.26
    peak = ((ol + ore) / 2, 2.72, oz)
    roof_panel([(ore, outer_y, oh), (ol, outer_y, oh), peak])
    roof_panel([(ol, outer_y, oh), (ol, 1.43, oh), peak])
    roof_panel([(ore, 1.43, oh), (ore, outer_y, oh), peak])
    roof_panel([(ol, 1.43, oh), (ore, 1.43, oh), peak])

    # Forecourt has a short boxed hood. Platform has a long shed canopy on
    # independent posts, with diagonal braces into the outer fascia.
    roof_panel([(entrance - 1.75, fy - 0.84, 2.74), (entrance + 1.75, fy - 0.84, 2.74),
                (entrance + 1.75, fy, 2.88), (entrance - 1.75, fy, 2.88)])
    beam((entrance - 1.75, fy - 0.84, 2.68), (entrance + 1.75, fy - 0.84, 2.68), 0.15, FRAME)
    cl, cr, cy = office_r, rx + 0.06, office_y + 0.10
    roof_panel([(cr, cy, 2.61), (cl, cy, 2.61), (cl, ry, 2.94), (cr, ry, 2.94)], (19, 4))
    beam((cl, cy, 2.51), (cr, cy, 2.51), 0.16, WOOD)
    for i in range(12):
        x = cl + i * (cr - cl) / 11
        beam((x, cy - 0.045, 2.48), (x, ry, 2.80), 0.085, FRAME)
    for x in (1.045 / x_scale, 5.150 / x_scale, 8.365 / x_scale):
        box(x, cy - 0.095, 0.10, 0.24, 0.26, 0.20, STONE)
        box(x, cy - 0.095, 1.33, 0.146, 0.16, 2.34, FRAME)
        beam((x, cy - 0.095, 2.08), (x, ry + 0.05, 2.80), 0.11, FRAME)
        for direction in (-1, 1):
            beam((x, cy - 0.095, 2.09), (x + direction * 0.37, cy - 0.095, 2.49), 0.086, FRAME)

    roof_panel([(office_l, office_y, 2.57), (lx, office_y, 2.57),
                (lx, ry, 2.83), (office_l, ry, 2.83)])
    box(-0.94, 0.32, 5.23, 0.61, 0.57, 1.52, IVORY)
    box(-0.94, 0.32, 6.00, 0.67, 0.64, 0.09, STONE)

    mesh = bpy.data.meshes.new("impi-station-house")
    mesh.from_pydata([(x * x_scale, y * y_scale, z * HEIGHT_SCALE) for x, y, z in vertices], [], faces)
    mesh.update()
    color_layer = mesh.color_attributes.new(name="finish", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            color_layer.data[loop].color = (*color, 1)

    material = bpy.data.materials.new("station-finishes")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color_layer.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)

    obj = bpy.data.objects.new("impi-station-house", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              use_selection=True, export_materials="EXPORT")
