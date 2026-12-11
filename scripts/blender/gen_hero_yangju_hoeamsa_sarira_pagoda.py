"""Build the Hoeamsa Temple Site sarira pagoda. Use --review to check the exported GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yangju-hoeamsa-sarira-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 6.0  # Approximate published height, used to set scale.
SIDES = 8
SEGMENTS = 64


def flat_radius(angle):
    """Radial distance to a unit-circumradius octagon with a face toward -Y."""
    half_sector = pi / SIDES
    return cos(half_sector) / cos((angle + half_sector) % (2 * half_sector) - half_sector)


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.tones = []
        self.smooth_faces = []

    def rings(self, profile, *, octagonal=False, smooth=False, tone=0, shape=None):
        start = len(self.vertices)
        for level, (height, radius) in enumerate(profile):
            for index in range(SEGMENTS):
                angle = -pi / 2 + index * 2 * pi / SEGMENTS
                distance = radius * (flat_radius(angle) if octagonal else 1)
                dz, dr = shape(level, angle) if shape else (0, 0)
                self.vertices.append(((distance + dr) * cos(angle),
                                      (distance + dr) * sin(angle), height + dz))
                self.tones.append(tone)
        self.faces.append(tuple(start + i for i in reversed(range(SEGMENTS))))
        for level in range(len(profile) - 1):
            lower = start + level * SEGMENTS
            for index in range(SEGMENTS):
                following = (index + 1) % SEGMENTS
                if smooth:
                    self.smooth_faces.append(len(self.faces))
                self.faces.append((lower + index, lower + following,
                                   lower + SEGMENTS + following, lower + SEGMENTS + index))
        top = start + (len(profile) - 1) * SEGMENTS
        self.faces.append(tuple(top + i for i in range(SEGMENTS)))

    def course(self, bottom, top, radius, bevel, tone=0):
        self.rings(((bottom, radius - bevel), (bottom + bevel, radius),
                    (top - bevel, radius), (top, radius - bevel)),
                   octagonal=True, tone=tone)

    def carved_cap(self, bottom, top, radius):
        # Shallow rhythmic relief suggests the foliate band seen on both caps.
        # The individual scrolls and figures are outside the modeled detail.
        bevel = 0.055
        profile = ((bottom, radius - bevel), (bottom + bevel, radius),
                   (bottom + 0.10, radius), ((bottom + top) / 2, radius),
                   (top - 0.10, radius), (top - bevel, radius), (top, radius - bevel))

        def band(level, angle):
            weight = (0, 0, 0.36, 1, 0.36, 0, 0)[level]
            wave = cos(24 * angle + (level - 3) * pi / 3)
            return 0, 0.018 * weight * wave

        self.rings(profile, octagonal=True, shape=band)

    def pedestal_drum(self, bottom, top, radius):
        def pilasters(level, angle):
            corner = ((1 - cos(8 * angle)) / 2) ** 4
            return 0, (0.027 * corner if level in (1, 2) else 0)

        self.rings(((bottom, radius - 0.026), (bottom + 0.035, radius),
                    (top - 0.035, radius * 0.99), (top, radius - 0.030)),
                   octagonal=True, tone=-0.012, shape=pilasters)

    def lotus(self, bottom, top, radius, petals):
        profile = ((bottom, radius * 0.90), (bottom + (top - bottom) * 0.23, radius),
                   (bottom + (top - bottom) * 0.74, radius * 0.97),
                   (top, radius * 0.85))

        def relief(level, angle):
            petal = ((1 + cos(petals * angle)) / 2) ** 0.65
            return 0, (0, 0.025, 0.051, 0)[level] * petal

        self.rings(profile, smooth=True, tone=0.01, shape=relief)

    def roof(self):
        # Each raised arris follows the stone hip from the upturned eave to the neck.
        profile = ((4.30, 0.43), (4.34, 0.55), (4.38, 0.62), (4.46, 0.63),
                   (4.49, 0.55), (4.54, 0.45), (4.64, 0.35), (4.80, 0.27),
                   (4.96, 0.22), (5.04, 0.19), (5.07, 0.18))
        lift = (0, 0.030, 0.075, 0.113, 0.105, 0.094, 0.079, 0.065, 0.051, 0.028, 0)
        rib = (0, 0, 0.008, 0.012, 0.022, 0.031, 0.038, 0.034, 0.022, 0.013, 0)

        def hips(level, angle):
            corner = (1 - cos(8 * angle)) / 2
            return lift[level] * corner ** 2, rib[level] * corner ** 5

        self.rings(profile, octagonal=True, smooth=True, tone=-0.025, shape=hips)

    def finish(self):
        mesh = bpy.data.meshes.new("Granite courses")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for index in self.smooth_faces:
            mesh.polygons[index].use_smooth = True
        obj = bpy.data.objects.new("Hoeamsa sarira pagoda", mesh)
        bpy.context.collection.objects.link(obj)

        colors = mesh.color_attributes.new(name="Stone color", type="BYTE_COLOR", domain="POINT")
        for index, position in enumerate(self.vertices):
            point = Vector(position)
            value = 0.32 + self.tones[index] + 0.105 * noise.noise(point * 2.1)
            value += 0.041 * noise.noise(point * 12)
            colors.data[index].color = (value * 1.08, value, value * 0.84, 1)

        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.92
        color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = colors.name
        material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)


def build():
    stone = Stonework()
    stone.course(0, 0.24, 1.51, 0.042, -0.035)
    stone.course(0.23, 0.76, 1.29, 0.072)
    stone.pedestal_drum(0.75, 1.44, 0.98)
    stone.carved_cap(1.43, 1.84, 1.17)
    stone.pedestal_drum(1.83, 2.49, 0.82)
    stone.carved_cap(2.48, 2.87, 0.98)
    stone.course(2.86, 3.11, 0.74, 0.050)
    stone.course(3.10, 3.24, 0.59, 0.035)
    stone.lotus(3.23, 3.52, 0.53, 16)
    stone.rings(((3.48, 0.39), (3.54, 0.46), (3.64, 0.53), (3.77, 0.57),
                 (3.91, 0.59), (4.04, 0.58), (4.17, 0.54), (4.26, 0.47),
                 (4.33, 0.41)), smooth=True)
    stone.roof()
    stone.lotus(5.06, 5.40, 0.24, 16)
    stone.rings(((5.38, 0.21), (5.47, 0.22), (5.51, 0.20), (5.56, 0.20),
                 (5.59, 0.19), (5.65, 0.19), (5.68, 0.18), (5.76, 0.18),
                 (5.80, 0.19), (5.84, 0.17), (5.86, 0.13), (5.92, 0.13),
                 (5.97, 0.10), (HEIGHT, 0.035)), smooth=True)
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    heights = [(mesh.matrix_world @ vertex.co).z for vertex in mesh.data.vertices]
    assert abs(min(heights)) < 0.001 and abs(max(heights) - HEIGHT) < 0.001

    def radius_at(height, angle):
        direction = Vector((cos(angle), sin(angle), 0))
        start = 2 * direction + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(graph, start, -direction)
        assert hit, (height, angle)
        return point.xy.length

    # Both capstones project past the drum below. The round body swells beyond its seats.
    sections = (0.12, 1.12, 1.63, 2.18, 2.67, 3.52, 3.91, 4.30, 5.65)
    base, lower, lower_cap, upper, upper_cap, seat, belly, shoulder, finial = [
        radius_at(z, 0) for z in sections
    ]
    assert base > lower_cap > upper_cap > belly > finial
    assert lower_cap > lower and upper_cap > upper
    assert belly > seat and belly > shoulder
    assert abs(belly - radius_at(3.91, pi / 8)) < 0.004
    for index in range(SIDES):
        angle = index * pi / 4
        assert radius_at(1.485, angle + pi / 8) > radius_at(1.485, angle) + 0.07
        assert radius_at(4.51, angle + pi / 8) > radius_at(4.51, angle) + 0.09
    print("Verified ground, rounded body, two projecting octagonal caps and eight raised roof hips.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.58, 0.65, 0.76, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.58, -0.60, -0.32))
    bpy.context.object.data.energy = 2.3
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    views = (
        ("approach", (1.7, -12.2, 2.1), (0, 0, 2.98), 55),
        ("roof-hips", (2.75, -5.5, 3.32), (0, 0, 4.46), 91),
    )
    for name, eye, target, lens in views:
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()
