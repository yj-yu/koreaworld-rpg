"""Build and review the present Seongjusa pagoda in Changwon."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "changwon-seongjusa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 3.10  # Academy of Korean Studies, E0029589
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Estimated bearing start, body span, roof span and eave corner lift in meters.
ROOFS = ((1.64, 0.73, 1.28, 0.076),
         (2.21, 0.62, 1.13, 0.071),
         (2.623, 0.51, 0.94, 0.055))
COURSE_RISE = 0.030
COURSE_GAIN = 0.060


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def solid(self, rings, tone):
        start = len(self.vertices)
        count = len(rings[0])
        for ring in rings:
            for point in ring:
                p = Vector(point)
                shade = tone + 0.065 * noise.noise(p * 8) + 0.075 * noise.noise(p * 31)
                self.vertices.append(point)
                self.colors.append((shade * 1.08, shade, shade * 0.86, 1))
        self.faces.append(tuple(reversed(range(start, start + count))))
        for row in range(len(rings) - 1):
            low = start + row * count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((low + i, low + j, low + count + j, low + count + i))
        end = len(self.vertices)
        self.faces.append(tuple(range(end - count, end)))

    def square(self, profile, tone, center=(0, 0), ratio=1.0, steps=12):
        rings = []
        for height, span, lift in profile:
            ring = []
            for i, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(i + 1) % 4]
                for j in range(steps):
                    t = j / steps
                    x = span * (ax + (bx - ax) * t) / 2
                    y = span * (ay + (by - ay) * t) * ratio / 2
                    z = height + lift * abs(2 * t - 1) ** 4
                    ring.append((center[0] + x, center[1] + y, z))
            rings.append(ring)
        self.solid(rings, tone)

    def bar(self, x, y, bottom, top, width, depth, tone):
        self.square(((bottom, width, 0), (top, width, 0)), tone,
                    center=(x, y), ratio=depth / width, steps=2)

    def pilasters(self, bottom, top, span, central=False):
        for sx, sy in CORNERS:
            offset = span / 2 - 0.035
            self.bar(sx * offset, sy * offset, bottom, top, 0.077, 0.077, 0.34)
        if central:
            for side in (-1, 1):
                offset = side * span / 2
                self.bar(0, offset, bottom, top, 0.076, 0.017, 0.32)
                self.bar(offset, 0, bottom, top, 0.017, 0.076, 0.32)

    def finish(self):
        mesh = bpy.data.meshes.new("Granite courses")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
        for attribute, color in zip(colors.data, self.colors):
            attribute.color = color
        stone = bpy.data.materials.new("Weathered granite")
        stone.use_nodes = True
        nodes = stone.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.86
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        stone.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(stone)
        obj = bpy.data.objects.new(ID, mesh)
        bpy.context.collection.objects.link(obj)


def roof(stone, bottom, body, span, lift):
    profile = []
    for course in range(4):
        z = bottom + course * COURSE_RISE
        width = body + 0.020 + course * COURSE_GAIN
        profile.extend(((z, width - 0.012, 0), (z + 0.008, width, 0),
                        (z + COURSE_RISE, width, 0)))
    eave = bottom + 4 * COURSE_RISE
    profile.extend(((eave + 0.012, span * 0.88, lift * 0.53),
                    (eave + 0.029, span - 0.016, lift * 0.88),
                    (eave + 0.048, span, lift),
                    (eave + 0.087, span - 0.014, lift),
                    (eave + 0.106, span - 0.055, lift * 0.78),
                    (eave + 0.130, span * 0.78, lift * 0.38),
                    (eave + 0.167, body * 1.03, lift * 0.11),
                    (eave + 0.205, body * 0.81, 0)))
    stone.square(profile, 0.34)


def build():
    stone = Stonework()
    stone.square(((0, 1.83, 0), (0.018, 1.88, 0), (0.140, 1.88, 0),
                  (0.157, 1.85, 0)), 0.24)
    stone.square(((0.157, 1.67, 0), (0.178, 1.71, 0), (0.270, 1.70, 0),
                  (0.318, 1.56, 0), (0.337, 1.16, 0)), 0.30)
    stone.square(((0.337, 1.07, 0), (0.359, 1.10, 0), (0.852, 1.10, 0),
                  (0.875, 1.07, 0)), 0.31)
    stone.pilasters(0.352, 0.861, 1.10, central=True)
    stone.square(((0.875, 1.10, 0), (0.899, 1.47, 0), (0.929, 1.54, 0),
                  (1.018, 1.54, 0), (1.041, 1.49, 0), (1.069, 0.81, 0),
                  (1.092, 0.79, 0)), 0.36)
    for foot, (bottom, body, span, lift) in zip((1.092, 1.965, 2.535), ROOFS):
        stone.square(((foot, body - 0.019, 0), (foot + 0.011, body, 0),
                      (bottom - 0.009, body, 0), (bottom, body - 0.010, 0)), 0.35)
        stone.pilasters(foot + 0.011, bottom - 0.009, body)
        roof(stone, bottom, body, span, lift)

    # The shallow false door is on the locally modeled approach face.
    front = -ROOFS[0][1] / 2
    for x in (-0.124, 0, 0.124):
        stone.bar(x, front, 1.214, 1.479, 0.016, 0.013, 0.30)
    for height in (1.200, 1.479):
        stone.bar(0, front, height, height + 0.014, 0.264, 0.013, 0.30)
    stone.bar(0, front - 0.006, 1.329, 1.353, 0.052, 0.013, 0.27)

    # Rounded replacement finial shown in the present courtyard photographs.
    finial = ((2.945, 0.065), (2.974, 0.097), (3.012, 0.112),
              (3.051, 0.106), (3.080, 0.075), (3.092, 0.026), (HEIGHT, 0.008))
    # Recess part of the bulb into the roof top and preserve the published total.
    stone.solid([[(radius * cos(i * pi / 12), radius * sin(i * pi / 12), z)
                  for i in range(24)] for z, radius in finial], 0.34)
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    coords = [obj.matrix_world @ v.co for obj in scene.objects if obj.type == "MESH"
              for v in obj.data.vertices]
    for axis, (low, high) in enumerate(((-0.94, 0.94), (-0.94, 0.94), (0, HEIGHT))):
        assert abs(min(p[axis] for p in coords) - low) < 0.001
        assert abs(max(p[axis] for p in coords) - high) < 0.001

    graph = bpy.context.evaluated_depsgraph_get()
    for bottom, body, span, lift in ROOFS:
        for course in range(4):
            z = bottom + course * COURSE_RISE + 0.016
            hit, point, *_ = scene.ray_cast(graph, (0, -4, z), (0, 1, 0))
            assert hit and abs(point.y + (body + 0.020 + course * COURSE_GAIN) / 2) < 0.001
        eave = bottom + 4 * COURSE_RISE
        hit, point, *_ = scene.ray_cast(graph, (0, -4, eave + 0.065), (0, 1, 0))
        assert hit and abs(point.y + span / 2) < 0.005
        hit, tip, *_ = scene.ray_cast(graph, (span / 2 - 0.008, -4, eave + 0.065 + lift * 0.74),
                                      (0, 1, 0))
        assert hit and tip.y < -span * 0.45
    hit, door, *_ = scene.ray_cast(graph, (0, -4, 1.340), (0, 1, 0))
    assert hit and door.y < -ROOFS[0][1] / 2 - 0.010
    print("Verified bounds, 12 bearing steps, 6 eave samples and false-door relief", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Courtyard daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.46, 0.50, 0.56, 1)
    background.inputs[1].default_value = 0.65
    sun = bpy.data.lights.new("Daylight", "SUN")
    sun.energy = 1.7
    sun.angle = 0.13
    light = bpy.data.objects.new("Daylight", sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (0.55, -0.62, -0.32)
    camera = bpy.data.objects.new("Review camera", bpy.data.cameras.new("Review camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_percentage = 100
    for view, eye, target, scale, width, height in (
        ("approach", (-2.8, -5.8, 2.0), (0, 0, 1.54), 3.67, 750, 950),
        ("roof-bearings", (2.35, -4.0, 0.96), (0, 0, 2.17), 2.04, 850, 920),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
