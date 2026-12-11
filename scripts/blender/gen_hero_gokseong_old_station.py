"""Build the former Gokseong station house. Blender uses Z up and -Y streetward."""
from pathlib import Path
from random import Random
from math import hypot

import bpy

ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / "public/models/heroes/gokseong-old-station.glb"

# Exterior dimensions are estimates. See the regional landmark audit.
HALF_LENGTH = 12.25
WALL_Y = 4.125
EAVES = 3.40
RIDGE = 6.05
PLINTH = 0.48

IVORY = (0.77, 0.75, 0.68)
SAGE = (0.50, 0.60, 0.50)
WOOD = (0.115, 0.071, 0.047)
FRAME = (0.63, 0.58, 0.47)
GLASS = (0.088, 0.134, 0.143)
STONE = (0.32, 0.30, 0.26)
ROOF = (0.096, 0.111, 0.119)
BRICK = (0.49, 0.44, 0.36)


def build():
    vertices, faces, colors = [], [], []
    rng = Random(122)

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

    def elevation(start, end, openings, plaster, base):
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
            panel(left, right, bottom, min(top, PLINTH), base, thickness=0)
            panel(left, right, max(bottom, PLINTH), top, plaster, thickness=0)

        previous = 0
        for center, width, low, high, style in openings:
            left, right = center - width / 2, center + width / 2
            masonry(previous, left, 0, EAVES)
            masonry(left, right, 0, low)
            masonry(left, right, high, EAVES)
            previous = right
            if style == "open":
                for edge in (left, right):
                    panel(edge - 0.085, edge + 0.085, 0, high, WOOD, 0.065)
                panel(left - 0.08, right + 0.08, high - 0.06, high + 0.10, WOOD, 0.065)
                continue

            count = {"window": 1, "pair": 2, "triple": 3, "door": 1}[style]
            door = style == "door"
            trim = WOOD if door else FRAME
            for z in (low, high):
                panel(left - 0.085, right + 0.085, max(0, z - 0.065), z + 0.065,
                      trim, 0.065, 0.12)
            panel(left, right, low, high, GLASS, -0.12, 0.035)
            if door:
                panel(left, right, low, low + 0.78, WOOD, -0.085, 0.04)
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
                panel(left - 0.12, right + 0.12, low - 0.09, low - 0.035, base, 0.095, 0.18)
        masonry(previous, length, 0, EAVES)

    def roof(start, end, half_span, eave, ridge, axis):
        # Axis X for the long roof, Y for transverse gables. Tile colors are
        # original per-face variation, written in one vertex-colored mesh.
        def point(along, across, height):
            return (along, across, height) if axis == "x" else (across, along, height)

        center = 0 if axis == "x" else axis
        # Use slightly wider surface-color cells on the main roof to fund
        # the platform braces without increasing the original mesh budget.
        tile_span = 0.40 if axis == "x" else 0.38
        profile = [(center - half_span, eave), (center, ridge), (center + half_span, eave)]
        for (a, ah), (b, bh) in zip(profile, profile[1:]):
            outline = [point(start, a, ah), point(end, a, ah),
                       point(end, b, bh), point(start, b, bh)]
            if axis != "x":
                outline.reverse()
            solid(outline, [(x, y, z - 0.15) for x, y, z in outline], WOOD)
            rows = round(half_span / 0.26)
            for row in range(rows):
                f0, f1 = row / rows, (row + 1) / rows
                aa, bb = a + (b - a) * f0, a + (b - a) * f1
                za, zb = ah + (bh - ah) * f0 + 0.005, ah + (bh - ah) * f1 + 0.005
                u = start
                span = tile_span / 2 if row % 2 else tile_span
                while u < end - 0.001:
                    v = min(end, u + span)
                    tone = rng.uniform(0.83, 1.18)
                    tile = (point(u, aa, za), point(v, aa, za),
                            point(v, bb, zb), point(u, bb, zb))
                    face(tile if axis == "x" else tile[::-1], tuple(c * tone for c in ROOF))
                    u, span = v, tile_span

    def tympanum(left, right, bottom, peak, y, toward_street, color):
        points = [(left, y, bottom), (right, y, bottom), ((left + right) / 2, y, peak)]
        if not toward_street:
            points.reverse()
        inset = 0.22 if toward_street else -0.22
        solid(points, [(x, y + inset, z) for x, y, z in points], color)

    # Street elevation turns out around the entrance. The long ridge continues
    # behind the entrance gable and terminates in fully exposed end gables.
    front_x, front_half, front_y = 3.1, 2.25, -5.175
    rear_x, rear_half, rear_y = -5.9, 2.4, 6.025
    lx, rx = -HALF_LENGTH, HALF_LENGTH
    fy, ry = -WALL_Y, WALL_Y
    fl, fr = front_x - front_half, front_x + front_half
    rl, rr = rear_x - rear_half, rear_x + rear_half
    elevation((lx, fy), (fl, fy),
              [(3.1, 0.80, 0.78, 2.67, "window"), (6.1, 1.66, 0.78, 2.67, "pair")],
              IVORY, WOOD)
    elevation((fl, fy), (fl, front_y), [], IVORY, STONE)
    elevation((fl, front_y), (fr, front_y), [(2.25, 2.45, 0, 2.67, "open")], IVORY, STONE)
    elevation((fr, front_y), (fr, fy), [], IVORY, STONE)
    elevation((fr, fy), (rx, fy), [(3.6, 3.25, 0.80, 2.71, "triple")], IVORY, STONE)
    elevation((rx, fy), (rx, ry), [(3.1, 3.33, 0.81, 2.67, "triple")], IVORY, STONE)
    elevation((rx, ry), (rr, ry),
              [(2.25, 0.80, 0.86, 2.65, "window"), (5.18, 0.85, 0.86, 2.65, "window"),
               (7.45, 0.84, 0.86, 2.65, "window"), (10.65, 2.18, 0, 2.74, "open"),
               (14.45, 0.90, 0, 2.58, "door")], SAGE, WOOD)
    elevation((rr, ry), (rr, rear_y), [], SAGE, WOOD)
    elevation((rr, rear_y), (rl, rear_y), [(2.25, 2.55, 0.76, 2.64, "triple")], SAGE, WOOD)
    elevation((rl, rear_y), (rl, ry), [], SAGE, WOOD)
    elevation((rl, ry), (lx, ry), [(1.82, 0.91, 0, 2.60, "door")], SAGE, WOOD)
    elevation((lx, ry), (lx, fy), [(4.1, 1.65, 0.86, 2.65, "pair")], IVORY, STONE)

    # Model a continuous threshold and floor behind the open doorways.
    box(0, 0, 0.055, 24.45, 8.21, 0.11, STONE)
    box(front_x, (front_y + fy) / 2 + 0.025, 0.055, 2 * front_half - 0.04, fy - front_y, 0.11, STONE)
    box(rear_x, (rear_y + ry) / 2 - 0.025, 0.055, 2 * rear_half - 0.04, rear_y - ry, 0.11, STONE)

    tympanum(fl, fr, EAVES, 5.56, front_y, True, IVORY)
    tympanum(rl, rr, EAVES, 5.70, rear_y, False, SAGE)
    for x, sign in ((lx, -1), (rx, 1)):
        points = [(x, fy, EAVES), (x, ry, EAVES), (x, 0, 5.88)]
        if sign < 0:
            points.reverse()
        solid(points, [(a - sign * 0.22, b, z) for a, b, z in points], IVORY)

    # A thin soffit closure keeps the unmodeled roof space dark from the doors.
    box(0, 0, 3.385, 24.48, 8.22, 0.03, WOOD)
    roof(-12.65, 12.65, 4.62, 3.27, RIDGE, "x")
    roof(front_y - 0.44, -0.25, front_half + 0.30, 3.27, 5.80, front_x)
    roof(0.08, rear_y + 0.38, rear_half + 0.34, 3.32, 5.95, rear_x)

    # Exposed platform-eave knees on the long run beside the office gable.
    # Positions follow the photographed wall piers. Sections are estimated.
    for center in (11.96, 8.95, 4.01, 2.43, -0.25, -2.92):
        x = center - 0.065
        profile = [
            (x, ry - 0.012, 2.48),
            (x, ry - 0.012, 3.43),
            (x, 4.57, 3.19),
            (x, 4.57, 3.11),
            (x, ry + 0.09, 2.62),
            (x, ry + 0.09, 2.48),
        ]
        solid(profile, [(a + 0.13, b, z) for a, b, z in profile], WOOD)

    # The shallow entry hood and side braces sit under the taller cross-gable.
    solid([(fl - 0.08, front_y - 0.84, 2.83), (fr + 0.08, front_y - 0.84, 2.83),
           (fr + 0.08, front_y, 3.10), (fl - 0.08, front_y, 3.10)],
          [(fl - 0.08, front_y - 0.84, 2.73), (fr + 0.08, front_y - 0.84, 2.73),
           (fr + 0.08, front_y, 3.00), (fl - 0.08, front_y, 3.00)], ROOF)
    for x in (fl + 0.34, fr - 0.34):
        profile = [(x, front_y, 2.04), (x, front_y, 2.22),
                   (x, front_y - 0.71, 2.80), (x, front_y - 0.91, 2.80)]
        solid(profile, [(a - 0.11, b, z) for a, b, z in profile], WOOD)

    # Masonry chimney between the waiting room and office.
    box(-1.02, 0.40, 6.02, 0.63, 0.55, 1.16, BRICK)
    box(-1.02, 0.40, 6.64, 0.75, 0.65, 0.12, BRICK)
    roof(0.025, 0.775, 0.45, 6.74, 7.02, -1.02)
    for x in (-1.26, -0.78):
        box(x, 0.40, 6.71, 0.09, 0.42, 0.20, BRICK)

    mesh = bpy.data.meshes.new("station-house")
    mesh.from_pydata(vertices, [], faces)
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

    obj = bpy.data.objects.new("station-house", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              use_selection=True, export_materials="EXPORT")
