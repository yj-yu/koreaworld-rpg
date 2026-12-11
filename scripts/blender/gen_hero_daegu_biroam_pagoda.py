"""Build the Biroam pagoda with Blender: blender -b -P this_script.py."""

from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy
from mathutils.noise import noise_vector


ASSET_ID = "daegu-biroam-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"
SURVEY_HEIGHT = 3.849

# Each face runs counterclockwise from one corner to the next.
# Interior stations allow recessed stone panels and gently rising eave corners.
STATIONS = (-1.0, -0.94, -0.78, -0.72, -0.12, -0.07, 0.07, 0.12, 0.72, 0.78, 0.94)


def square_ring(height, span, rise=0, relief=None):
    ring = []
    stations = STATIONS
    if relief is not None:
        corner_width, center_width, setback = relief
        corner = 1 - 2 * corner_width / span
        center = center_width / span
        bevel = 0.010 / span
        if center_width:
            stations = (-1, -corner, -corner + bevel, -center - bevel, -center,
                        center, center + bevel, corner - bevel, corner)
        else:
            stations = (-1, -corner, -corner + bevel, 0, corner - bevel, corner)
    for side in range(4):
        for station in stations:
            recess = 0
            if relief is not None and abs(station) < corner and (
                not center_width or abs(station) > center
            ):
                recess = setback
            x = station * span / 2
            y = -span / 2 + recess
            for _ in range(side):
                x, y = -y, x
            z = height + rise * max(0, (abs(station) - 0.72) / 0.28) ** 2
            ring.append((x, y, z))
    return ring


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(863)

    def add(self, rings, tone):
        start = len(self.vertices)
        count = len(rings[0])
        top = start + (len(rings) - 1) * count
        self.faces.extend((
            tuple(reversed(range(start, start + count))),
            tuple(range(top, top + count)),
        ))
        for lower in range(start, top, count):
            for index in range(count):
                nxt = (index + 1) % count
                self.faces.append((lower + index, lower + nxt,
                                   lower + nxt + count, lower + index + count))
        for ring in rings:
            for x, y, z in ring:
                self.vertices.append((x, y, z))
                shade = tone + self.random.uniform(-0.025, 0.025)
                self.colors.append((shade, shade * 0.97, shade * 0.92, 1))

    def square(self, profile, tone, depth_ratio=1):
        rings = [square_ring(*row) for row in profile]
        self.add([[(x, y * depth_ratio, z) for x, y, z in ring] for ring in rings], tone)

    def panel(self, bottom, top, span, relief, tone):
        self.square([
            (bottom, span - 0.014, 0, relief),
            (bottom + 0.014, span, 0, relief),
            (top - 0.015, span - 0.008, 0, relief),
            (top, span - 0.024, 0, relief),
        ], tone)

    def roof(self, bottom, top, width, seats, rise, step_height, drip_groove, tone):
        # Four underside steps share the roof stone's continuous mesh.
        profile = []
        for index in range(4):
            step_width = width * (0.66 + 0.065 * index)
            level = bottom + index * step_height
            profile.extend(((level, step_width), (level + step_height, step_width)))
        eave = bottom + 4 * step_height
        # Offset is measured in from the eave tip to the outer lip of the groove.
        inset, groove_width, groove_depth = drip_groove
        outer_lip = width - 2 * inset
        inner_lip = outer_lip - 2 * groove_width
        underside_rise = rise * 0.68
        # The upper surface carries two stacked square seats.
        (lower_span, lower_height), (upper_span, upper_height) = seats
        shoulder = top - upper_height
        profile.extend([
            (eave, inner_lip, underside_rise),
            (eave + groove_depth, inner_lip, underside_rise),
            (eave + groove_depth, outer_lip, underside_rise),
            (eave, outer_lip, underside_rise),
            (eave, width * 0.974, underside_rise),
            (eave + 0.044, width, rise),
            (eave + 0.067, width * 0.94, rise * 0.90),
            (shoulder - lower_height, lower_span, 0),
            (shoulder, lower_span, 0),
            (shoulder, upper_span, 0),
            (top, upper_span, 0),
        ])
        self.square(profile, tone)

    def round(self, profile, tone):
        self.add([
            [(radius * cos(i * pi / 12), radius * sin(i * pi / 12), z)
             for i in range(24)]
            for z, radius in profile
        ], tone)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Masonry()

    # Representative dimensions from the 2009 survey (2010 report, pp. 14-18).
    # Side-to-side variation is averaged. Intermediate profiles are approximate.
    stone.square([(0, 2.34), (0.135, 2.34), (0.15, 2.33)], 0.24, depth_ratio=2.36 / 2.34)
    stone.square([(0.149, 1.99), (0.249, 1.99), (0.257, 1.93)], 0.27)
    stone.panel(0.256, 0.396, 1.93, (0.17, 0.187, 0.015), 0.27)
    stone.square([
        (0.395, 1.96), (0.401, 2.00), (0.495, 2.00), (0.503, 1.98),
        (0.525, 1.50), (0.541, 1.47), (0.557, 1.41), (0.571, 1.41),
        (0.588, 1.31), (0.605, 1.27), (0.626, 1.22),
    ], 0.28)
    stone.panel(0.625, 1.253, 1.205, (0.132, 0.134, 0.019), 0.32)
    stone.square([
        (1.252, 1.27), (1.310, 1.27), (1.314, 1.42), (1.379, 1.42),
        (1.392, 1.40), (1.405, 0.96), (1.432, 0.91), (1.458, 0.78),
        (1.468, 0.74), (1.476, 0.71),
    ], 0.31)

    # Survey pp. 17-18: groove inset, width and depth in meters.
    # The middle roof's 3 mm groove depth and highest roof's seat spans are estimated.
    # Lower roofs use representative survey projections per side and seat heights.
    for bottom, body_top, roof_top, body_width, pilaster, roof_width, seats, rise, step_height, groove in (
        (1.475, 2.026, 2.399, 0.636, (0.103, 0, 0.013), 1.10,
         ((0.665, 0.022), (0.611, 0.027)), 0.036, 0.035,
         (0.030, 0.010, 0.004)),
        (2.398, 2.631, 2.946, 0.549, (0.080, 0, 0.008), 0.942,
         ((0.530, 0.020), (0.482, 0.010)), 0.032, 0.028,
         (0.027, 0.008, 0.003)),
        (2.945, 3.116, 3.399, 0.442, (0.072, 0, 0.008), 0.809,
         ((0.414, 0.019), (0.383, 0.012)), 0.028, 0.026,
         (0.022, 0.008, 0.0025)),
    ):
        stone.panel(bottom, body_top, body_width, pilaster, 0.36)
        stone.roof(body_top - 0.001, roof_top, roof_width, seats, rise, step_height, groove, 0.30)

    stone.square([
        (3.398, 0.36), (3.528, 0.35), (3.536, 0.31), (3.551, 0.29),
    ], 0.29)
    stone.round([
        (3.550, 0.086), (3.576, 0.113), (3.603, 0.121), (3.614, 0.125),
        (3.630, 0.125), (3.641, 0.121), (3.665, 0.110), (3.682, 0.080),
    ], 0.28)
    stone.round([
        (3.681, 0.061), (3.700, 0.068), (3.743, 0.083), (3.777, 0.070),
        (3.818, 0.040), (SURVEY_HEIGHT, 0.008),
    ], 0.30)

    mesh = bpy.data.meshes.new("carved-granite-masonry")
    mesh.from_pydata(stone.vertices, [], stone.faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET_ID, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    colors = mesh.color_attributes.new(name="granite", type="BYTE_COLOR", domain="POINT")
    for attribute, (x, y, z), (red, green, blue, alpha) in zip(
        colors.data, stone.vertices, stone.colors
    ):
        # The survey records dark and green growth around the base and roofs.
        ledge = z < 0.68 or any(low < z < high for low, high in (
            (1.38, 1.47), (2.18, 2.39), (2.75, 2.94), (3.23, 3.39),
        ))
        growth = noise_vector((x * 2.7, y * 2.7, z * 3.9))[0]
        weathering = 0.55 * max(0, growth + 0.14) if ledge else 0
        attribute.color = (red * (1 - weathering), green * (1 - weathering * 0.76),
                           blue * (1 - weathering * 1.25), alpha)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.95
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)

    # Blender -Y is the modeled courtyard face, exported to local glTF +Z.
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()
