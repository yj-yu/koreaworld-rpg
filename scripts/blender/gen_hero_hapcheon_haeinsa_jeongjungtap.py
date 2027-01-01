"""Build the present Haeinsa courtyard pagoda from original metric geometry."""

import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "hapcheon-haeinsa-jeongjungtap"
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Height is recorded by AKS. All component dimensions are visual estimates.
ROOFS = (
    (3.01, 1.23, 2.12, 0.53),
    (3.98, 0.94, 1.74, 0.43),
    (4.78, 0.75, 1.46, 0.38),
)


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = random.Random(42)

    def connect(self, rings, color):
        start = len(self.vertices)
        count = len(rings[0])
        for ring in rings:
            for vertex in ring:
                self.vertices.append(vertex)
                shade = self.random.uniform(0.84, 1.10)
                self.colors.append(tuple(value * shade for value in color) + (1.0,))
        self.faces.append(tuple(start + i for i in reversed(range(count))))
        for ring in range(len(rings) - 1):
            base = start + ring * count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((base + i, base + j, base + count + j, base + count + i))
        top = start + (len(rings) - 1) * count
        self.faces.append(tuple(top + i for i in range(count)))

    def square(self, profile, color, offset=(0, 0), depth_ratio=1):
        perimeter = [(1 - i / 3, 1) for i in range(6)]
        perimeter = [
            (-x, -y) for x, y in perimeter
        ] + [
            (y, -x) for x, y in perimeter
        ] + perimeter + [
            (-y, x) for x, y in perimeter
        ]
        self.connect([
            [(offset[0] + x * width / 2, offset[1] + y * width / 2 * depth_ratio,
              height + lift * (abs(x * y) ** 5))
             for x, y in perimeter]
            for height, width, lift in profile
        ], color)

    def slab(self, bottom, top, width, color, offset=(0, 0), depth_ratio=1, bevel=0.018):
        self.square([
            (bottom, width - 2 * bevel, 0),
            (bottom + bevel, width, 0),
            (top - bevel, width, 0),
            (top, width - 2 * bevel, 0),
        ], color, offset, depth_ratio)

    def turned(self, profile, color, offset=(0, 0), sides=16):
        self.connect([
            [(offset[0] + radius * math.cos(math.tau * i / sides),
              offset[1] + radius * math.sin(math.tau * i / sides), height)
             for i in range(sides)]
            for height, radius in profile
        ], color)

    def pilastered(self, bottom, top, width, color, centers):
        self.slab(bottom, top, width, color)
        margin = 0.09
        for x in (-1, 1):
            for y in (-1, 1):
                position = width / 2 - margin * 0.37
                self.slab(bottom + 0.006, top - 0.006, margin, color,
                          (x * position, y * position), bevel=0.006)
        for fraction in centers:
            across = width * fraction
            edge = width / 2 - 0.014
            for sign in (-1, 1):
                self.slab(bottom, top, 0.10, color, (across, sign * edge), 0.65, 0.006)
                self.slab(bottom, top, 0.065, color, (sign * edge, across), 1.54, 0.006)

    def roof(self, bottom, neck, span, height, color):
        ledges = []
        for course in range(5):
            level = bottom + 0.035 * course
            width = neck + (span - neck) * (0.16 + 0.10 * course)
            ledges.extend([(level, width, 0), (level + 0.035, width, 0)])
        self.square(ledges + [
            (bottom + 0.195, span * 0.91, 0.021),
            (bottom + 0.207, span * 0.90, 0.023),  # underside drainage groove
            (bottom + 0.207, span * 0.94, 0.027),
            (bottom + 0.195, span * 0.95, 0.027),
            (bottom + 0.203, span, 0.039),
            (bottom + 0.282, span, 0.045),
            (bottom + 0.305, span * 0.91, 0.022),
            (bottom + height * 0.77, span * 0.65, 0.007),
            (bottom + height, span * 0.39, 0),
        ], color)
        metal = (0.085, 0.069, 0.049)
        for x in (-1, 1):
            for y in (-1, 1):
                corner = (x * span * 0.495, y * span * 0.495)
                self.turned([(bottom + 0.135, 0.006), (bottom + 0.245, 0.006)],
                            metal, corner, sides=6)
                self.turned([(bottom + 0.057, 0.038), (bottom + 0.069, 0.041),
                             (bottom + 0.124, 0.023), (bottom + 0.139, 0.013)],
                            metal, corner, sides=10)
                self.turned([(bottom + 0.023, 0.003), (bottom + 0.058, 0.003)],
                            metal, corner, sides=6)
                self.slab(bottom + 0.012, bottom + 0.024, 0.050, metal, corner,
                          depth_ratio=0.54, bevel=0.002)

    def build(self):
        base = (0.245, 0.228, 0.198)
        granite = (0.36, 0.32, 0.255)
        roof = (0.29, 0.263, 0.217)
        self.slab(0.00, 0.44, 3.42, base)
        self.slab(0.44, 0.53, 3.48, granite)
        self.slab(0.53, 0.88, 2.93, base)
        self.pilastered(0.88, 1.13, 2.55, base, (-0.165, 0.165))
        self.slab(1.13, 1.29, 2.86, granite)
        self.slab(1.29, 1.38, 2.31, roof)
        self.slab(1.38, 1.44, 2.21, granite)
        self.pilastered(1.44, 2.14, 2.13, granite, (0,))
        self.slab(2.14, 2.21, 2.23, roof)
        self.slab(2.21, 2.35, 2.42, granite)
        self.slab(2.35, 2.41, 1.51, roof)
        self.slab(2.41, 2.47, 1.35, granite)
        for (bottom, neck, span, height), body_base in zip(ROOFS, (2.47, 3.62, 4.47)):
            self.pilastered(body_base, bottom, neck, granite, ())
            self.roof(bottom, neck, span, height, roof)
            roof_top = bottom + height
            self.slab(roof_top, roof_top + 0.045, span * 0.46, roof, bevel=0.009)
            self.slab(roof_top + 0.045, roof_top + 0.08, span * 0.42, granite, bevel=0.007)
        self.turned([
            (5.24, 0.165), (5.29, 0.173), (5.33, 0.225), (5.43, 0.241),
            (5.51, 0.209), (5.55, 0.128), (5.59, 0.141), (5.63, 0.14),
            (5.67, 0.109), (5.71, 0.145), (5.75, 0.144), (5.79, 0.106),
            (5.83, 0.163), (5.87, 0.160), (5.92, 0.095), (5.97, 0.083),
            (6.00, 0.034),
        ], granite)
        mesh = bpy.data.meshes.new("Courtyard pagoda stone and bells")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for point, color in zip(colors.data, self.colors):
            point.color = color
        mesh.color_attributes.active_color = colors
        material = bpy.data.materials.new("Granite and patinated bronze")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.94
        vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Jeongjungtap", mesh))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"


def verify_and_render():
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    positions = [obj.matrix_world @ vertex.co for obj in scene.objects if obj.type == "MESH"
                 for vertex in obj.data.vertices]
    limits = [(min(point[i] for point in positions), max(point[i] for point in positions))
              for i in range(3)]
    for actual, expected in zip(limits, ((-1.74, 1.74), (-1.74, 1.74), (0.0, 6.0))):
        assert all(abs(a - b) < 0.0001 for a, b in zip(actual, expected)), limits
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for bottom, neck, span, _ in ROOFS:
        for axis in (0, 1):
            for sign in (-1, 1):
                direction = Vector((0, 0, 0))
                direction[axis] = -sign
                for course in range(5):
                    start = Vector((0, 0, bottom + 0.035 * course + 0.0175))
                    start[axis] = sign * span
                    hit, point, *_ = scene.ray_cast(depsgraph, start, direction)
                    expected = (neck + (span - neck) * (0.16 + 0.10 * course)) / 2
                    assert hit and abs(sign * point[axis] - expected) < 0.001
    print("Reimport verified 3.48 x 6.00 x 3.48 m and 60 soffit samples")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.50, 0.58, 0.70, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.42, -0.62, -0.43))
    bpy.context.object.data.energy = 2.1
    bpy.context.object.data.angle = 0.16
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 850
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for suffix, position, target, scale in (
        ("courtyard", (6.5, -15, 5.4), (0, 0, 3.0), 7.1),
        ("roof-soffits", (3.8, -12, 0.8), (0, 0, 4.26), 3.70),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    reset_scene()
    Stonework().build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        verify_and_render()
