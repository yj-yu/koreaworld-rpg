"""Build and verify the surviving hexagonal slate pagoda at Geumsansa."""

import math
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gimje-geumsansa-hexagonal-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
ROOFS = (
    (.785, .377), (.891, .363), (.983, .350), (1.069, .338),
    (1.156, .327), (1.240, .316), (1.323, .304), (1.405, .291),
    (1.487, .278), (1.633, .255), (1.784, .235),
)
GRANITE = (.45, .409, .344)
SLATE = (.060, .065, .075)


def perimeter(side, t, radius, z):
    a = -2 * math.pi / 3 + side * math.pi / 3
    b = a + math.pi / 3
    return (radius * ((1 - t) * math.cos(a) + t * math.cos(b)),
            radius * ((1 - t) * math.sin(a) + t * math.sin(b)), z)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def course(self, profile, color, samples=12, rounded=False):
        start = len(self.vertices)
        width = 6 * samples
        for z, radius, lift, lobe in profile:
            for i in range(width):
                face, sample = divmod(i, samples)
                t = sample / samples
                petal = math.sin(math.pi * (2 if rounded else 6) * t) ** 4
                x, y, height = perimeter(face, t, radius + lobe * petal,
                                         z + lift * abs(2 * t - 1) ** 5)
                if rounded:
                    angle = math.tau * i / width
                    x = (radius + lobe * petal) * math.cos(angle)
                    y = (radius + lobe * petal) * math.sin(angle)
                self.vertices.append((x, y, height))
                grain = math.sin(92 * x + 38 * height) * math.cos(77 * y - 116 * height)
                mottle = math.sin(19 * x - 31 * y + 24 * height)
                shade = 1 + .15 * grain + .11 * mottle + 4 * lobe * petal
                self.colors.append(tuple(shade * channel for channel in color) + (1,))
        self.faces.append(tuple(reversed(range(start, start + width))))
        for row in range(len(profile) - 1):
            offset = start + row * width
            for i in range(width):
                j = (i + 1) % width
                self.faces.append((offset + i, offset + j, offset + j + width, offset + i + width))
        self.faces.append(tuple(range(len(self.vertices) - width, len(self.vertices))))

    def block(self, profile, color):
        self.course([(z, r, 0, 0) for z, r in profile], color)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        color = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for layer, rgba in zip(color.data, self.colors):
            layer.color = rgba
        material = bpy.data.materials.new("Slate and granite")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        attribute = nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = color.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .9
        material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        with TemporaryDirectory() as directory:
            raw = Path(directory) / GLB.name
            bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                     export_animations=False)
            run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(GLB),
                 "-vp", "16", "-vn", "12", "-kn", "-km"], check=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stones = Masonry()
    stones.block([(0, .562), (.025, .585), (.090, .565), (.103, .535)], GRANITE)
    stones.block([(.100, .518), (.119, .545), (.281, .545), (.303, .520)], GRANITE)
    stones.block([(.300, .472), (.319, .505), (.468, .498), (.490, .473)], GRANITE)
    # The two lotus stones face opposite ways. A narrow seat is visible between them.
    stones.course([(.488, .430, 0, 0), (.509, .458, 0, 0), (.535, .451, 0, .004), (.552, .439, 0, .012),
                   (.576, .423, 0, .020), (.593, .398, 0, .015), (.606, .380, 0, .005), (.618, .341, 0, 0)],
                  SLATE, samples=36)
    stones.block([(.617, .308), (.636, .306)], SLATE)
    stones.course([(.634, .336, 0, 0), (.653, .357, 0, .008), (.670, .383, 0, .016), (.688, .412, 0, .022), (.705, .432, 0, .016),
                   (.719, .443, 0, .009), (.737, .448, 0, 0), (.755, .418, 0, 0)],
                  SLATE, samples=36)
    for i, (z, radius) in enumerate(ROOFS):
        if i in (9, 10):
            bottom = ROOFS[i - 1][0] + .065
            stones.block([(bottom, radius * .67), (bottom + .012, radius * .71),
                          (z, radius * .70)], SLATE)
        stones.course([(z - .030, radius * .63, 0, 0),
                       (z - .018, radius * .84, 0, 0),
                       (z, radius * .97, .016, 0),
                       (z + .026, radius, .031, 0),
                       (z + .036, radius * .96, .035, 0),
                       (z + .032, radius * .78, .017, 0),
                       (z + .054, radius * .61, 0, 0),
                       (z + .067, radius * .55, 0, 0)], SLATE)
    stones.course([(1.849, .071, 0, 0), (1.870, .102, 0, .005),
                   (1.934, .122, 0, .008), (1.989, .109, 0, .005),
                   (2.000, .096, 0, 0), (2.058, .091, 0, 0), (2.113, .076, 0, 0),
                   (2.155, .048, 0, 0), (2.178, .012, 0, 0), (2.180, .003, 0, 0)],
                  GRANITE, samples=12, rounded=True)
    stones.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = [obj for obj in scene.objects if obj.type == "MESH"]
    bounds = [model.matrix_world @ Vector(v) for v in model.bound_box]
    assert abs(min(v.z for v in bounds)) < 1e-6
    assert abs(max(v.z for v in bounds) - 2.18) < 1e-5
    for axis in (0, 1):
        assert abs(max(v[axis] for v in bounds) + min(v[axis] for v in bounds)) < 1e-4
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def radius_hit(side, t, z):
        x, y, _ = perimeter(side, t, 1, z)
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, z), (-x, -y, 0))
        assert hit, (side, t, z)
        return math.hypot(point.x, point.y) / math.hypot(x, y)

    for side in range(6):
        for z, radius in ROOFS:
            assert abs(radius_hit(side, .5, z + .028) - radius) < .012
            assert radius_hit(side, .04, z + .049) > radius_hit(side, .5, z + .049) + .10 * radius
        for z in (.576, .688):
            assert radius_hit(side, .25, z) > radius_hit(side, 1 / 6, z) + .012
        assert radius_hit(side, .5, .626) < min(radius_hit(side, .5, .54),
                                               radius_hit(side, .5, .719)) - .12
    print("Verified eleven eaves, corner uplift and opposed lotus courses on six faces")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Fill")
    scene.world.color = (.22, .22, .22)
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 6))
    light = bpy.context.object
    light.data.energy = 400
    light.data.shape = "DISK"
    light.data.size = 3
    light.rotation_euler = (Vector((0, 0, .9)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA", location=(3, -4, 2.5))
    fill = bpy.context.object
    fill.data.energy = 140
    fill.data.size = 4
    fill.rotation_euler = (Vector((0, 0, .9)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    views = (
        ("courtyard", (1.7, -6, 2.9), (0, 0, 1.09), 2.48, (760, 1000)),
        ("lotus-courses", (.5, -3, .81), (0, 0, .65), 1.13, (1000, 650)),
    )
    for name, location, target, scale, size in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
