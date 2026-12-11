"""Build the Magoksa pagoda from original profiles in meters."""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = Path(__file__).resolve().parents[2] / "public/models/heroes/gongju-magoksa-pagoda.glb"
STONE = (0.32, 0.29, 0.24)
PLINTH = (0.27, 0.27, 0.245)
BRONZE = (0.085, 0.096, 0.079)

# Counterclockwise square perimeter, with extra samples near the eave tips.
CORNERS = ((1, 1), (-1, 1), (-1, -1), (1, -1))
SAMPLES = (0, 0.08, 0.19, 0.32, 0.5, 0.68, 0.81, 0.92)
SQUARE = tuple((ax + (bx - ax) * t, ay + (by - ay) * t)
               for (ax, ay), (bx, by) in zip(CORNERS, CORNERS[1:] + CORNERS[:1])
               for t in SAMPLES)
# The stone seat and bronze pedestal have projecting central panels on four sides.
CROSS = ((1, .58), (.58, .58), (.58, 1), (-.58, 1), (-.58, .58), (-1, .58),
         (-1, -.58), (-.58, -.58), (-.58, -1), (.58, -1), (.58, -.58), (1, -.58))
CIRCLE = tuple((cos(i * pi / 16), sin(i * pi / 16)) for i in range(32))


class Sculpture:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def profile(self, perimeter, levels, tone, center=(0, 0)):
        start = len(self.vertices)
        stride = len(perimeter)
        for z, width, lift in levels:
            for x, y in perimeter:
                point = Vector((center[0] + x * width / 2, center[1] + y * width / 2,
                                z + lift * min(abs(x), abs(y)) ** 4))
                grain = 1 + 0.13 * noise.noise(point * 8) + 0.07 * noise.noise(point * 34)
                self.vertices.append(tuple(point))
                self.colors.append(tuple(channel * grain for channel in tone))
        self.faces.append(tuple(reversed(range(start, start + stride))))
        for level in range(len(levels) - 1):
            ring = start + level * stride
            for index in range(stride):
                a = ring + index
                b = ring + (index + 1) % stride
                self.faces.append((a, b, b + stride, a + stride))
        end = len(self.vertices)
        self.faces.append(tuple(range(end - stride, end)))

    def course(self, tone, *levels, perimeter=SQUARE, center=(0, 0)):
        self.profile(perimeter, [(z, width, 0) for z, width in levels], tone, center)

    def roof(self, z, rise, body, eave, shoulder, lift):
        self.profile(SQUARE, [
            (z, body, 0),
            (z + rise * .16, body * 1.09, 0),
            (z + rise * .33, eave * .84, lift * .42),
            (z + rise * .52, eave, lift),
            (z + rise * .70, eave * .99, lift),
            (z + rise, shoulder, 0),
        ], STONE)

    def build_object(self, name, metallic):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="POINT")
        mesh.color_attributes.active_color = colors
        for value, datum in zip(self.colors, colors.data):
            datum.color = (*value, 1)
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Metallic"].default_value = metallic
        shader.inputs["Roughness"].default_value = .78 if metallic else .92
        paint = material.node_tree.nodes.new("ShaderNodeVertexColor")
        paint.layer_name = colors.name
        material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))


def build():
    stone = Sculpture()
    stone.course(PLINTH, (0, 2.70), (.12, 2.70), (.23, 2.54), (.33, 2.47))
    stone.course(PLINTH, (.33, 2.43), (.66, 2.40))
    stone.course(STONE, (.66, 2.53), (.94, 2.52), (.98, 2.39))
    stone.course(PLINTH, (.98, 2.12), (1.51, 2.10))
    # Shallow posts divide the upper plinth faces without changing the outline.
    for x, y in ((1.045, 0), (-1.045, 0), (0, 1.045), (0, -1.045),
                 (1.015, 1.015), (-1.015, 1.015), (-1.015, -1.015), (1.015, -1.015)):
        stone.course(PLINTH, (.98, .14), (1.51, .13), center=(x, y))
    stone.course(STONE, (1.51, 2.54), (1.77, 2.54), (1.82, 2.40))
    stone.course(PLINTH, (1.82, 1.81), (2.04, 1.76))

    # Each row gives the roof base, total roof rise, body width, eave, shoulder and tip lift.
    floor = 2.04
    for z, rise, body, eave, shoulder, lift in (
        (2.92, .43, 1.43, 2.06, 1.38, .14),
        (3.91, .42, 1.20, 1.87, 1.20, .13),
        (4.88, .40, 1.04, 1.64, 1.03, .12),
        (5.75, .38, .93, 1.48, .91, .10),
        (6.35, .31, .78, 1.32, .82, .09),
    ):
        stone.course(STONE, (floor, body), (z, body * .96))
        stone.roof(z, rise, body, eave, shoulder, lift)
        floor = z + rise

    stone.course(STONE, (6.66, 1.14), (6.72, 1.14), (6.76, 1.01), (6.80, 1.01),
                 perimeter=CROSS)
    stone.build_object("Magoksa stone courses", 0)

    bronze = Sculpture()
    for z, top, width in ((6.80, 7.02, .98), (7.02, 7.22, .91), (7.22, 7.40, .82)):
        bronze.course(BRONZE, (z, width), (z + .045, width),
                      (z + .052, width * .92), (top, width * .91), perimeter=CROSS)
    bronze.course(BRONZE, (7.40, .65), (7.47, .58), (7.56, .64), (7.74, .70),
                  (7.83, .67), (7.95, .52), (8.00, .40), perimeter=CIRCLE)
    # The documentary description counts thirteen disks on the tapered neck.
    for index in range(13):
        z = 8.00 + .019 * index
        width = .44 - .014 * index
        bronze.course(BRONZE, (z, width), (z + .009, width),
                      (z + .019, width * .85), perimeter=CIRCLE)
    bronze.course(BRONZE, (8.247, .25), (8.30, .25), (8.33, .43), (8.42, .43),
                  (8.47, .33), (8.48, .19), perimeter=CIRCLE)
    for z, width in ((8.48, .18), (8.52, .13), (8.56, .082)):
        bronze.course(BRONZE, (z, width * .55), (z + .017, width),
                      (z + .04, width * .45), perimeter=CIRCLE)
    bronze.build_object("Magoksa gilt bronze stupa", .65)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
