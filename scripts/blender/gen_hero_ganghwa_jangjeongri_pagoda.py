"""Build the surviving Jangjeong-ri pagoda. Pass --review for GLB checks and renders."""

from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "ganghwa-jangjeongri-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.50  # Academy of Korean Studies. Remaining dimensions are estimates.
# Bottom, bearing width, course count, eave width, upper bearing width, top.
ROOFS = (
    (2.18, 0.79, 4, 1.39, 0.55, 2.58),
    (2.91, 0.50, 3, 0.99, 0.53, 3.15),
    (3.15, 0.53, 3, 0.87, 0.51, 3.34),
    (3.34, 0.51, 3, 0.75, 0.55, HEIGHT),
)


class Masonry:
    def __init__(self):
        self.points = []
        self.faces = []
        self.tones = []
        self.random = Random(731)

    def stone(self, profile, *, center=(0, 0), wear=0.02, tone=0):
        """Stack chamfered rectangular rings from (elevation, width, depth, chamfer)."""
        start = len(self.points)
        segments = 16
        offsets = [(self.random.uniform(-wear, wear), self.random.uniform(-wear, wear))
                   for _ in range(segments)]
        for z, width, depth, cut in profile:
            x, y = width / 2, depth / 2
            corners = (
                (-x + cut, -y), (x - cut, -y), (x, -y + cut), (x, y - cut),
                (x - cut, y), (-x + cut, y), (-x, y - cut), (-x, -y + cut),
            )
            ring = []
            for index, (u, v) in enumerate(corners):
                next_u, next_v = corners[(index + 1) % len(corners)]
                ring.extend(((u, v), ((u + next_u) / 2, (v + next_v) / 2)))
            for index, ((u, v), (dx, dy)) in enumerate(zip(ring, offsets)):
                # Keep face midpoints stable so course widths can be probed after export.
                if index % 4 == 1:
                    dx = dy = 0
                self.points.append((center[0] + u + dx, center[1] + v + dy, z))
                self.tones.append(tone)
        self.faces.append(tuple(range(start + segments - 1, start - 1, -1)))
        for level in range(len(profile) - 1):
            lower = start + level * segments
            for index in range(segments):
                following = (index + 1) % segments
                self.faces.append((lower + index, lower + following,
                                   lower + segments + following, lower + segments + index))
        top = start + (len(profile) - 1) * segments
        self.faces.append(tuple(range(top, top + segments)))

    def block(self, center, bottom, top, width, depth, cut, tone):
        self.stone((
            (bottom, width - 0.025, depth - 0.025, cut),
            (bottom + 0.032, width, depth, cut),
            (top - 0.040, width * 0.98, depth * 0.98, cut),
            (top, width * 0.96, depth * 0.96, cut),
        ), center=center, wear=min(cut / 3, 0.018), tone=tone)

    def roof(self, bottom, bearing, courses, eave, seat, top):
        step = (eave - bearing) * 0.63 / (courses - 1)
        course_height = (top - bottom) * 0.27 / courses
        profile = []
        for index in range(courses):
            width = bearing + index * step
            z = bottom + index * course_height
            profile.extend(((z, width, width, 0.047),
                            (z + course_height * 0.80, width, width, 0.047)))
        height = top - bottom
        profile.extend((
            (bottom + height * 0.46, eave * 0.96, eave * 0.96, eave * 0.12),
            (bottom + height * 0.59, eave, eave, eave * 0.13),
            (bottom + height * 0.72, eave * 0.96, eave * 0.96, eave * 0.15),
            (top - height * 0.10, seat + 0.08, seat + 0.08, 0.065),
            (top, seat, seat, 0.042),
        ))
        self.stone(profile, wear=0.025, tone=-0.015)

    def finish(self):
        mesh = bpy.data.meshes.new("Granite masonry")
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new("Jangjeong-ri pagoda", mesh)
        bpy.context.collection.objects.link(obj)
        colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
        for index, (point, tone) in enumerate(zip(self.points, self.tones)):
            p = Vector(point)
            variation = 0.045 * noise.noise(p * 8) + 0.08 * noise.noise(p * 2)
            value = 0.33 + tone + variation
            colors.data[index].color = (value * 1.04, value, value * 0.89, 1)
        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.94
        node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = colors.name
        material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)


def build():
    masonry = Masonry()
    masonry.stone(((0, 1.91, 1.87, 0.25), (0.07, 2.06, 2.00, 0.22),
                   (0.16, 1.88, 1.84, 0.21)), wear=0.055, tone=-0.018)
    # The side slabs return at the corners, slightly proud of the inset panels.
    masonry.block((-0.55, 0.01), 0.15, 1.03, 0.24, 1.26, 0.034, -0.023)
    masonry.block((0.55, -0.01), 0.15, 1.03, 0.23, 1.24, 0.039, -0.018)
    masonry.block((0.004, -0.48), 0.15, 1.03, 0.86, 0.19, 0.032, 0.016)
    masonry.block((0.004, 0.48), 0.15, 1.03, 0.86, 0.19, 0.032, 0.005)
    masonry.stone(((1.02, 1.67, 1.64, 0.16), (1.08, 1.88, 1.80, 0.19),
                   (1.23, 1.86, 1.82, 0.18), (1.31, 1.67, 1.62, 0.19),
                   (1.34, 0.88, 0.88, 0.07)), wear=0.04)
    masonry.block((-0.207, 0.01), 1.34, 2.18, 0.38, 0.81, 0.044, 0.009)
    masonry.block((0.214, -0.01), 1.34, 2.18, 0.40, 0.79, 0.038, -0.004)
    masonry.block((0.015, 0.012), 2.58, 2.91, 0.54, 0.50, 0.042, 0.016)
    for roof in ROOFS:
        masonry.roof(*roof)
    masonry.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(point.z for point in points)) < 0.001
    assert abs(max(point.z for point in points) - HEIGHT) < 0.001

    def front_depth(x, z):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -3, z)), Vector((0, 1, 0)))
        assert hit, (x, z)
        return -point.y

    eaves = [front_depth(0, bottom + (top - bottom) * 0.59)
             for bottom, _, _, _, _, top in ROOFS]
    assert all(a > b for a, b in zip(eaves, eaves[1:])), eaves
    assert front_depth(0, 2.72) < eaves[1] * 0.65
    assert front_depth(-0.18, 1.75) > 0.35 and front_depth(0.18, 1.75) > 0.35
    assert not scene.ray_cast(graph, Vector((-0.002, -2, 1.75)), Vector((0, 1, 0)))[0]
    for bottom, bearing, courses, eave, _, top in ROOFS:
        for index in range(courses):
            z = bottom + (index + 0.4) * (top - bottom) * 0.27 / courses
            expected = (bearing + index * (eave - bearing) * 0.63 / (courses - 1)) / 2
            assert abs(front_depth(0, z) - expected) < 0.004
    print("Verified ground, 3.50 m height, four tapering eaves, split first body and 4/3/3/3 soffits.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.63, 0.75, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.55, -0.35))
    bpy.context.object.data.energy = 2.1
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 580, 760
    views = (
        ("approach", (0.18, -7.4, 1.34), (0, 0, 1.73), 63),
        ("soffits", (1.75, -4.3, 1.70), (0, 0, 2.66), 71),
    )
    for name, eye, target, lens in views:
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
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
