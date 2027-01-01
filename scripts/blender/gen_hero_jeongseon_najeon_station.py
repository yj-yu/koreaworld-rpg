"""Build Najeon Station in meters, with Blender -Y toward the forecourt."""
from pathlib import Path

import bpy

ASSET = Path(__file__).resolve().parents[2] / "public/models/heroes/jeongseon-najeon-station.glb"

SIDING = (0.77, 0.80, 0.71)
SEAM = (0.49, 0.54, 0.47)
MINT = (0.29, 0.53, 0.40)
GLASS = (0.035, 0.076, 0.078)
BASE = (0.24, 0.28, 0.29)
FASCIA = (0.33, 0.055, 0.061)
ROOF = (0.34, 0.075, 0.087)
FINIAL = (0.078, 0.082, 0.065)
SOFFIT = (0.78, 0.76, 0.68)
SOFFIT_JOINT = (0.37, 0.35, 0.30)


def build():
    vertices, faces, colors = [], [], []

    def face(points, color):
        first = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(first, len(vertices))))
        colors.append(color)

    def prism(front, back, color, close_back=True):
        face(front, color)
        if close_back:
            face(back[::-1], color)
        for index in range(len(front)):
            following = (index + 1) % len(front)
            face((front[following], front[index], back[index], back[following]), color)

    def box(x0, x1, y0, y1, z0, z1, color):
        top = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        prism(top, [(x, y, z0) for x, y, _ in top], color)

    def elevation(x, y, dx, dy, width, openings):
        # Walk counterclockwise so the right-hand normal points outside.
        def point(u, z, offset):
            return (x + u * dx + offset * dy, y + u * dy - offset * dx, z)

        def panel(left, right, low, high, color, offset=0, thickness=0):
            if high <= low or right <= left:
                return
            corners = [(left, low), (right, low), (right, high), (left, high)]
            outer = [point(u, z, offset) for u, z in corners]
            if thickness:
                prism(outer, [point(u, z, offset - thickness) for u, z in corners], color)
            else:
                face(outer, color)

        def clad(left, right, low, high):
            panel(left, right, low, min(high, 0.24), BASE)
            # Horizontal lap siding continues at the same heights past each opening.
            for row in range(18):
                bottom = 0.24 + row * 0.18
                panel(left, right, max(low, bottom), min(high, bottom + 0.169),
                      SIDING, 0.014)
                panel(left, right, max(low, bottom + 0.169), min(high, bottom + 0.18),
                      SEAM, 0.014)

        previous = 0
        for left, right, low, high, columns, rows, entry in openings:
            clad(previous, left, 0, 3.45)
            clad(left, right, 0, low)
            clad(left, right, high, 3.45)
            previous = right
            panel(left, right, low, high, GLASS, -0.20 if entry else -0.065, 0.04)
            for edge in (left, right):
                panel(edge - 0.047, edge + 0.047, low, high, MINT, 0.055, 0.26)
            for edge in (low, high):
                panel(left - 0.045, right + 0.045, edge - 0.04, edge + 0.04,
                      MINT, 0.061, 0.26)

            if entry:
                # Four-light transom over double leaves between fixed sidelights.
                transom = high - 0.44
                span = right - left
                panel(left, right, transom - 0.033, transom + 0.033, MINT, 0.043, 0.26)
                panel(left, right, low, low + 0.61, MINT, -0.13, 0.08)
                for fraction in (0.21, 0.50, 0.79):
                    u = left + span * fraction
                    panel(u - 0.031, u + 0.031, low, high, MINT, 0.025, 0.25)
                for height in (low + 0.99, low + 1.35, low + 1.70):
                    panel(left, right, height - 0.021, height + 0.021, MINT, -0.12, 0.09)
            else:
                for division in range(1, columns):
                    u = left + (right - left) * division / columns
                    panel(u - 0.035, u + 0.035, low, high, MINT, 0.032, 0.12)
                for division in range(1, rows):
                    z = low + (high - low) * division / rows
                    panel(left, right, z - 0.026, z + 0.026, MINT, 0.031, 0.12)
        clad(previous, width, 0, 3.45)

    def gable(center, half, roof_half, roof_eave, ridge, end, normal, wall_top=3.45):
        # Successively narrower courses follow the triangular verge.
        eave = wall_top
        for row in range(12):
            low = eave + (ridge - eave) * row / 12
            for start, finish, color in ((0, 0.94, SIDING), (0.94, 1, SEAM)):
                z0 = low + (ridge - eave) * start / 12
                z1 = low + (ridge - eave) * finish / 12
                w0 = min(half, roof_half * (ridge - z0) / (ridge - roof_eave))
                w1 = min(half, roof_half * (ridge - z1) / (ridge - roof_eave))

                def point(across, z):
                    return (center + across, end, z) if normal[1] else (end, center + across, z)

                points = [point(-w0, z0), point(w0, z0), point(w1, z1)]
                if w1 > 1e-6:
                    points.append(point(-w1, z1))
                if normal in ((0, 1), (-1, 0)):
                    points.reverse()
                face(points, color)

    def sheet(start, end, across0, across1, z0, z1, long_axis, fall=(0, 0),
              lining_end=None, rib_pitch=0.16):
        # Standing ribs run down each pitch above the fascia backing.
        def point(u, across, z):
            fraction = (u - start) / (end - start)
            z -= fall[0] * (1 - fraction) + fall[1] * fraction
            return (u, across, z) if long_axis else (across, u, z)

        def strip(u0, u1, lift0, lift1, a0=across0, a1=across1,
                  h0=z0, h1=z1):
            points = [point(u0, a0, h0 + lift0), point(u1, a0, h0 + lift1),
                      point(u1, a1, h1 + lift1), point(u0, a1, h1 + lift0)]
            return points if long_axis else points[::-1]

        outline = strip(start, end, -0.008, -0.008)
        prism(outline, [(x, y, z - 0.14) for x, y, z in outline],
              FASCIA, close_back=lining_end is None)
        if lining_end is not None:
            # The photographed joints run across the overhang, from wall to verge.
            face(strip(lining_end, end, -0.148, -0.148)[::-1], FASCIA)
            for board in range(14):
                first = board / 14
                last = (board + 1) / 14
                joint = last - 0.0016 if board < 13 else last
                for a, b, color in ((first, joint, SOFFIT), (joint, last, SOFFIT_JOINT)):
                    if a == b:
                        continue
                    face(strip(start, lining_end, -0.148, -0.148,
                               across0 + (across1 - across0) * a,
                               across0 + (across1 - across0) * b,
                               z0 + (z1 - z0) * a, z0 + (z1 - z0) * b)[::-1], color)
        count = round((end - start) / rib_pitch)
        for index in range(count):
            a = start + (end - start) * index / count
            b = start + (end - start) * (index + 1) / count
            face(strip(a, a + 0.018, 0, 0.028), ROOF)
            face(strip(a + 0.018, a + 0.036, 0.028, 0), ROOF)
            face(strip(a + 0.036, b, 0, 0), ROOF)

    def pitched_roof(start, end, half, eave, ridge, long_axis, rib_pitch=0.16):
        sheet(start, end, -half, 0, eave, ridge, long_axis, rib_pitch=rib_pitch)
        sheet(start, end, 0, half, ridge, eave, long_axis, rib_pitch=rib_pitch)

    # Centered base and shallow projections at the two gabled entrances.
    box(-7.98, 7.98, -3.03, 3.03, 0, 0.24, BASE)
    box(-2.58, 2.58, -3.61, -3.03, 0, 0.24, BASE)
    box(-2.26, 2.26, 3.03, 3.61, 0, 0.24, BASE)

    broad = [(0.85, 4.5, 0.91, 2.89, 4, 4, False)]
    front = [(0.60, 1.10, 0.91, 2.76, 1, 5, False),
             (1.37, 3.83, 0.27, 2.79, 0, 0, True),
             (4.10, 4.60, 0.91, 2.76, 1, 5, False)]
    office = [(0.82, 1.90, 0.96, 2.78, 1, 4, False),
              (2.54, 4.20, 1.05, 2.70, 2, 3, False)]
    elevation(-8, -3.05, 1, 0, 5.4, broad)
    elevation(-2.6, -3.05, 0, -1, 0.58, [])
    elevation(-2.6, -3.63, 1, 0, 5.2, front)
    elevation(2.6, -3.63, 0, 1, 0.58, [])
    elevation(2.6, -3.05, 1, 0, 5.4, office)
    elevation(8, -3.05, 0, 1, 6.1, [(2.05, 3.73, 1.08, 2.69, 2, 3, False)])
    elevation(8, 3.05, -1, 0, 5.72, broad)
    elevation(2.28, 3.05, 0, 1, 0.58, [])
    elevation(2.28, 3.63, -1, 0, 4.56, [(1.12, 3.44, 0.27, 2.79, 0, 0, True)])
    elevation(-2.28, 3.63, 0, -1, 0.58, [])
    elevation(-2.28, 3.05, -1, 0, 5.72, office)
    elevation(-8, 3.05, 0, -1, 6.1, [(1.82, 3.98, 0.98, 2.68, 2, 3, False)])

    gable(0, 2.6, 2.94, 3.40, 5.20, -3.63, (0, -1))
    gable(0, 2.28, 2.63, 3.40, 4.95, 3.63, (0, 1))
    gable(0, 3.05, 3.46, 3.39, 4.90, -8, (-1, 0))
    gable(0, 3.05, 3.46, 3.39, 4.90, 8, (1, 0))
    # Slightly wider rib spacing offsets the added gable lining geometry.
    pitched_roof(-8.38, 8.38, 3.46, 3.43, 4.94, True, rib_pitch=0.177)
    sheet(-3.99, -0.78, -2.94, 0, 3.44, 5.24, False, lining_end=-3.63)
    sheet(-3.99, -0.78, 0, 2.94, 5.24, 3.44, False, lining_end=-3.63)
    sheet(-0.78, 0.24, -2.94, 0, 3.44, 5.24, False, (0, 0.51))
    sheet(-0.78, 0.24, 0, 2.94, 5.24, 3.44, False, (0, 0.51))
    pitched_roof(0.83, 3.99, 2.63, 3.44, 4.99, False)
    sheet(0.13, 0.83, -2.63, 0, 3.44, 4.99, False, (0.24, 0))
    sheet(0.13, 0.83, 0, 2.63, 4.99, 3.44, False, (0.24, 0))
    sheet(-1.68, 1.68, -4.42, -3.59, 2.97, 3.12, True)

    # The narrower west projection is mapped and its low red roof is visible
    # at the edge of the 2025 forecourt view. Its obscured walls are simplified.
    box(-12.60, -7.96, -1.93, 1.15, 0, 0.24, BASE)
    box(-12.60, -7.96, -1.93, 1.15, 0.24, 2.62, SIDING)
    sheet(-12.87, -7.95, -2.17, -0.39, 2.68, 3.37, True)
    sheet(-12.87, -7.95, -0.39, 1.39, 3.37, 2.68, True)
    gable(-0.39, 1.54, 1.78, 2.64, 3.33, -12.60, (-1, 0), wall_top=2.62)

    # Gable vent and plain station-board backing, with no printed graphics.
    box(-0.25, 0.25, -3.69, -3.63, 4.40, 4.54, GLASS)
    box(-0.023, 0.023, -3.72, -3.68, 4.39, 4.55, SIDING)
    box(-0.69, 0.69, -3.71, -3.63, 3.74, 4.33, (0.87, 0.89, 0.85))
    box(5.71, 6.27, -0.96, -0.41, 4.35, 5.44, SIDING)
    box(5.66, 6.32, -1.00, -0.37, 5.40, 5.49, BASE)
    for x, y, z in ((0, -3.92, 5.24), (0, 3.93, 4.99), (-8.30, 0, 4.94), (8.30, 0, 4.94)):
        box(x - 0.052, x + 0.052, y - 0.052, y + 0.052, z, z + 0.15, FINIAL)
        square = [(x - 0.071, y - 0.071, z + 0.16), (x + 0.071, y - 0.071, z + 0.16),
                  (x + 0.071, y + 0.071, z + 0.16), (x - 0.071, y + 0.071, z + 0.16)]
        for index in range(4):
            face((square[index], square[(index + 1) % 4], (x, y, z + 0.29)), FINIAL)

    mesh = bpy.data.meshes.new("station-house")
    # Fit the main rectangle to the mapped 20.67 x 10.25 m wall envelope.
    # Keep the photographed entrance projections and eave dimensions as estimates.
    footprint = [(x * (20.67 / 16), y * (10.25 / 6.10), z) for x, y, z in vertices]
    mesh.from_pydata(footprint, [], faces)
    mesh.update()
    finish = mesh.color_attributes.new(name="finish", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            finish.data[loop].color = (*color, 1)

    material = bpy.data.materials.new("station-finishes")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.76
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = finish.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)

    station = bpy.data.objects.new("station-house", mesh)
    bpy.context.collection.objects.link(station)
    bpy.context.view_layer.objects.active = station
    station.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, use_selection=True)
