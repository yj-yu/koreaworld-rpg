"""Build Former Bangok Station in meters. Blender -Y faces the platform."""
from pathlib import Path

import bpy
from mathutils import Vector

OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes/wonju-bangok-station.glb"

PLASTER = (0.63, 0.56, 0.44)
BASE = (0.39, 0.30, 0.28)
STONE = (0.25, 0.23, 0.19)
TRIM = (0.37, 0.34, 0.30)
WOOD = (0.14, 0.11, 0.085)
BLUE = (0.045, 0.135, 0.27)
GREEN = (0.23, 0.36, 0.31)
GLASS = (0.055, 0.087, 0.084)
EAVE = 3.58


def build():
    vertices, faces, colors = [], [], []

    def face(points, color):
        first = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(first, len(vertices))))
        colors.append(color)

    def prism(outline, offset, color):
        back = [tuple(Vector(point) + Vector(offset)) for point in outline]
        face(outline, color)
        face(back[::-1], color)
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            face([outline[j], outline[i], back[i], back[j]], color)

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1),
               (x0, y1, z1)], (0, 0, z0 - z1), color)

    def wall(start, end, openings, height=EAVE, bottom=0.16):
        start, end = Vector(start), Vector(end)
        length = (end - start).length
        along = (end - start).normalized()
        inward = Vector((-along.y, along.x))

        def point(u, z, depth):
            xy = start + along * u + inward * depth
            return (xy.x, xy.y, z)

        def panel(a, b, low, high, color, depth=0):
            if b > a and high > low:
                face([point(u, z, depth) for u, z in
                      ((a, low), (b, low), (b, high), (a, high))], color)

        def plaster(a, b, low, high):
            panel(a, b, low, min(0.81, high), BASE)
            panel(a, b, max(0.81, low), high, PLASTER)

        cursor = 0
        for a, b, low, high, columns, rows, door in openings:
            plaster(cursor, a, bottom, height)
            plaster(a, b, bottom, low)
            plaster(a, b, high, height)
            cursor = b
            corners = [(a, low), (b, low), (b, high), (a, high)]
            for i, corner in enumerate(corners):
                previous = corners[i - 1]
                face([point(*corner, 0), point(*previous, 0),
                      point(*previous, 0.14), point(*corner, 0.14)], TRIM)
            panel(a, b, low, high, GREEN if door else WOOD, 0.14)
            sill = low + 0.55 if door else low
            for column in range(columns):
                x0 = a + column * (b - a) / columns
                x1 = a + (column + 1) * (b - a) / columns
                for row in range(rows):
                    z0 = sill + row * (high - sill) / rows
                    z1 = sill + (row + 1) * (high - sill) / rows
                    panel(x0 + 0.029, x1 - 0.029, z0 + 0.035, z1 - 0.035, GLASS, 0.135)
        plaster(cursor, length, bottom, height)

    def roof_slope(u0, u1, high_v, low_v, high, low, transpose=False):
        """Tile rolls and lap edges are mesh detail in the same material."""
        def point(u, v, z):
            return (v, -u, z) if transpose else (u, v, z)

        def surface(u, t, rise):
            return point(u, high_v + (low_v - high_v) * t, high + (low - high) * t + rise)

        rolls = round((u1 - u0) / 0.29)
        courses = round(abs(low_v - high_v) / 0.36)
        waves = (0.005, 0.019, 0.037, 0.019)
        for row in range(courses):
            t0, t1 = row / courses, (row + 1) / courses
            for i in range(rolls * 4):
                a = u0 + (u1 - u0) * i / (rolls * 4)
                b = u0 + (u1 - u0) * (i + 1) / (rolls * 4)
                ra, rb = waves[i % 4], waves[(i + 1) % 4]
                shade = (0.90 + 0.025 * ((row * 11 + i // 4 * 7) % 7))
                points = [surface(a, t0, ra), surface(b, t0, rb),
                          surface(b, t1, rb + 0.016), surface(a, t1, ra + 0.016)]
                face(points if low_v > high_v else points[::-1],
                     tuple(channel * shade for channel in BLUE))
        points = [surface(u0, 0, 0.01), surface(u1, 0, 0.01),
                  surface(u1, 1, 0.03), surface(u0, 1, 0.03)]
        if low_v < high_v:
            points.reverse()
        # Eaves and verge boards are visible from below the canopy.
        under = [(x, y, z - 0.14) for x, y, z in points]
        face([(x, y, z - 0.037) for x, y, z in points], BLUE)
        face(under[::-1], WOOD)
        for i, point_on_edge in enumerate(points):
            j = (i + 1) % len(points)
            face([points[j], point_on_edge, under[i], under[j]], TRIM)

    def gable(x, half, front, back, eave, ridge):
        for direction in (-1, 1):
            roof_slope(-back, -front, x, x + direction * half, ridge, eave, True)
        box(x - 0.062, x + 0.062, front, back, ridge - 0.02, ridge + 0.08, BLUE)

    def gable_wall(x, half, y, direction, eave, ridge):
        points = [(x - half, y, eave), (x + half, y, eave), (x, y, ridge)]
        face(points if direction < 0 else points[::-1], PLASTER)

    # The wall footprint is scaled using the registered 138.8 m² as a guide.
    # The lower office projection and through waiting room break the rectangle.
    x0, x1 = -9.0, 9.0
    platform, court = -2.95, 4.05
    waiting_left, waiting_right = -8.25, -1.95
    waiting_front, waiting_back = -3.55, 4.90
    office_left, office_right = 3.35, 7.60
    office_front = -3.80
    box(x0, x1, platform, court, 0, 0.16, STONE)
    box(waiting_left, waiting_right, waiting_front, waiting_back, 0, 0.16, STONE)
    box(office_left, office_right, office_front, platform, 0, 0.16, STONE)

    wall((x0, platform), (waiting_left, platform), [])
    wall((waiting_left, platform), (waiting_left, waiting_front), [])
    wall((waiting_left, waiting_front), (waiting_right, waiting_front),
         [(2.05, 4.08, 0.16, 2.53, 2, 3, True)], 4.06)
    wall((waiting_right, waiting_front), (waiting_right, platform), [])
    wall((waiting_right, platform), (office_left, platform),
         [(2.46, 4.12, 0.16, 2.46, 2, 3, True)])
    wall((office_left, platform), (office_left, office_front),
         [(0.14, 0.69, 1.31, 2.30, 1, 2, False)])
    wall((office_left, office_front), (office_right, office_front),
         [(0.48, 3.78, 1.00, 2.43, 3, 2, False)])
    wall((office_right, office_front), (office_right, platform), [])
    wall((office_right, platform), (x1, platform), [])
    wall((x1, platform), (x1, court),
         [(2.40, 3.62, 1.20, 2.64, 2, 2, False)])
    wall((x1, court), (waiting_right, court),
         [(1.01, 2.33, 1.36, 2.39, 2, 2, False),
          (4.00, 5.46, 1.04, 2.54, 2, 2, False),
          (6.74, 8.20, 1.04, 2.54, 2, 2, False),
          (8.41, 9.87, 1.04, 2.54, 2, 2, False)])
    wall((waiting_right, court), (waiting_right, waiting_back), [])
    wall((waiting_right, waiting_back), (waiting_left, waiting_back),
         [(2.01, 4.24, 0.16, 2.55, 2, 3, True)], 2.62)
    wall((waiting_right, waiting_back), (waiting_left, waiting_back),
         [(2.01, 4.24, 2.84, 4.03, 2, 3, False)], 4.06, bottom=2.62)
    wall((waiting_left, waiting_back), (waiting_left, court), [])
    wall((waiting_left, court), (x0, court), [])
    wall((x0, court), (x0, platform),
         [(1.63, 3.20, 1.00, 2.69, 2, 2, False),
          (3.46, 5.03, 1.00, 2.69, 2, 2, False)])

    # Two separate high window frames sit just above the canopy.
    front = waiting_front
    for center in (-5.69, -4.51):
        box(center - 0.52, center + 0.52, front - 0.045, front, 3.72, 4.02, TRIM)
        box(center - 0.47, center + 0.47, front - 0.050, front - 0.044, 3.77, 3.97, GLASS)
        box(center - 0.016, center + 0.016, front - 0.059, front - 0.047, 3.77, 3.97, TRIM)

    for y, direction in ((front, -1), (waiting_back, 1)):
        gable_wall(-5.10, 3.15, y, direction, 4.16, 6.52)
        box(-8.25, -1.95, min(y, y - direction * 0.035),
            max(y, y - direction * 0.035), 4.06, 4.16, PLASTER)
    gable_wall(5.475, 2.125, office_front, -1, EAVE, 4.86)
    for y in (-3.42, 4.45):
        roof_slope(-1.84, 9.34, 0.51, y, 4.69, 3.49)
    box(-1.87, 9.37, 0.45, 0.57, 4.67, 4.77, BLUE)
    face([(x1, platform, 3.49), (x1, court, 3.49), (x1, 0.51, 4.67)], PLASTER)
    gable(-5.10, 3.52, -3.90, 5.22, 4.02, 6.56)
    gable(5.475, 2.48, -4.08, -0.56, 3.52, 4.93)
    # The tall waiting-room wing has its own side eaves above the lower roof.
    box(-8.26, -8.21, waiting_front, waiting_back, EAVE, 4.04, PLASTER)
    box(-1.98, -1.93, waiting_front, waiting_back, EAVE, 4.04, PLASTER)
    roof_slope(-4.36, 3.43, -8.23, -9.25, 3.77, 3.54, True)

    # A shallow roof shelters the paved platform. Three timber posts carry
    # its outside beam with diagonal knee braces under the open edge.
    roof_slope(-9.06, 3.84, -2.79, -5.71, 3.72, 2.83)
    box(-9.06, 3.84, -5.60, -5.43, 2.57, 2.80, WOOD)
    box(-9.06, 3.84, -5.72, -2.95, 0, 0.14, STONE)
    for x in (-8.64, -5.62, -1.48):
        box(x - 0.14, x + 0.14, -5.64, -5.36, 0.14, 0.29, STONE)
        box(x - 0.063, x + 0.063, -5.57, -5.43, 0.29, 2.66, WOOD)
        for sign in (-1, 1):
            a, b = sorted((x, x + 0.56 * sign))
            outline = [(a, -5.57, 2.27 if sign > 0 else 2.60),
                       (b, -5.57, 2.60 if sign > 0 else 2.27),
                       (b, -5.57, 2.70 if sign > 0 else 2.37),
                       (a, -5.57, 2.37 if sign > 0 else 2.70)]
            prism(outline, (0, 0.14, 0), WOOD)
    box(-6.42, -3.78, 4.90, 5.55, 0, 0.11, STONE)
    box(-6.34, -3.86, 4.90, 5.29, 0.11, 0.20, STONE)
    box(-6.44, -3.76, 4.88, 5.43, 2.63, 2.76, TRIM)
    box(-6.06, -4.14, front - 0.057, front, 4.63, 5.35, BLUE)
    box(5.39, 5.56, office_front - 0.081, office_front, 4.34, 4.56, WOOD)

    # Center the full ground contact envelope. The glTF exporter converts
    # Blender Z-up to glTF Y-up and Blender -Y to glTF +Z.
    center_y = (-5.72 + 5.55) / 2
    vertices = [(x + 0.03, y - center_y, z) for x, y, z in vertices]
    mesh = bpy.data.meshes.new("Bangok station exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            finish.data[index].color = (*color, 1)
    mesh.color_attributes.active_color = finish
    material = bpy.data.materials.new("Station finishes")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.85
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = finish.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Former Bangok Station", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
