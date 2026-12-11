"""Build the Biroam pagoda with Blender: blender -b -P this_script.py."""

from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy
from mathutils.noise import noise_vector


ASSET_ID = "daegu-biroam-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"
PUBLISHED_HEIGHT = 3.71
PROFILE_HEIGHT = 4.11

# Each face runs counterclockwise from one corner to the next.
# Interior stations allow recessed stone panels and gently rising eave corners.
STATIONS = (-1.0, -0.94, -0.78, -0.72, -0.12, -0.07, 0.07, 0.12, 0.72, 0.78, 0.94)


def square_ring(height, span, rise=0, relief=None):
    ring = []
    for side in range(4):
        for station in STATIONS:
            recess = 0
            if relief == "center" and 0.12 <= abs(station) <= 0.72:
                recess = 0.019
            if relief == "corner" and abs(station) <= 0.72:
                recess = 0.015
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

    def square(self, profile, tone):
        self.add([square_ring(*row) for row in profile], tone)

    def panel(self, bottom, top, span, relief, tone):
        self.square([
            (bottom, span - 0.014, 0, relief),
            (bottom + 0.014, span, 0, relief),
            (top - 0.015, span - 0.008, 0, relief),
            (top, span - 0.024, 0, relief),
        ], tone)

    def roof(self, bottom, top, width, seat, rise, tone):
        # Four underside steps share the roof stone's continuous mesh.
        profile = []
        for index in range(4):
            step_width = width * (0.64 + 0.073 * index)
            level = bottom + index * 0.029
            profile.extend(((level, step_width), (level + 0.029, step_width)))
        eave = bottom + 4 * 0.029
        profile.extend([
            (eave, width * 0.974, rise * 0.68),
            (eave + 0.044, width, rise),
            (eave + 0.067, width * 0.94, rise * 0.90),
            (top - 0.027, seat * 1.09, 0),
            (top - 0.026, seat, 0),
            (top, seat, 0),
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

    # Footing spans and all subdivisions of the published overall height are
    # estimates based on the 2004 conservation elevations.
    stone.square([(0, 2.66), (0.12, 2.66), (0.16, 2.57)], 0.24)
    stone.panel(0.155, 0.37, 2.30, "center", 0.27)
    stone.square([
        (0.36, 2.35), (0.38, 2.46), (0.49, 2.46), (0.53, 2.38),
        (0.57, 1.92), (0.61, 1.92), (0.62, 1.59), (0.66, 1.59),
    ], 0.28)
    stone.panel(0.65, 1.48, 1.54, "center", 0.32)
    stone.square([
        (1.47, 1.65), (1.54, 1.65), (1.55, 1.86), (1.63, 1.86),
        (1.65, 1.80), (1.67, 1.08), (1.70, 1.04), (1.72, 1.04),
        (1.73, 0.91), (1.76, 0.91),
    ], 0.31)

    for bottom, body_top, roof_top, body_width, roof_width, seat, rise in (
        (1.75, 2.43, 2.80, 0.79, 1.56, 0.73, 0.038),
        (2.79, 3.06, 3.34, 0.63, 1.30, 0.61, 0.034),
        (3.33, 3.49, 3.72, 0.54, 1.07, 0.44, 0.029),
    ):
        stone.panel(bottom, body_top, body_width, "corner", 0.36)
        stone.roof(body_top - 0.01, roof_top, roof_width, seat, rise, 0.30)

    stone.square([(3.71, 0.36), (3.84, 0.35), (3.87, 0.29)], 0.29)
    stone.round([(3.86, 0.143), (3.90, 0.145), (3.955, 0.118), (3.98, 0.084)], 0.28)
    stone.round([(3.975, 0.077), (4.02, 0.084), (4.065, 0.058), (PROFILE_HEIGHT, 0.009)], 0.30)

    # Scale the estimated elevation profile to the surveyed total height.
    vertices = [(x, y, z * PUBLISHED_HEIGHT / PROFILE_HEIGHT) for x, y, z in stone.vertices]
    mesh = bpy.data.meshes.new("carved-granite-masonry")
    mesh.from_pydata(vertices, [], stone.faces)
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
            (1.63, 1.74), (2.56, 2.79), (3.20, 3.33), (3.63, 3.71),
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
