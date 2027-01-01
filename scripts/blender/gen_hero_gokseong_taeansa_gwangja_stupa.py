"""Build and verify the Gwangja stupa with original stone profiles."""

import math
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gokseong-taeansa-gwangja-stupa"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SIDES = 8
RAFTERS = 12


def point(side, fraction, radius, height, phase=0):
    angle = (side - 2.5) * math.tau / SIDES + phase
    end = angle + math.tau / SIDES
    return (
        radius * ((1 - fraction) * math.cos(angle) + fraction * math.cos(end)),
        radius * ((1 - fraction) * math.sin(angle) + fraction * math.sin(end)),
        height,
    )


class StoneMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.shades = []

    def course(self, profile, shade, samples=1, phase=0):
        """Each profile row describes height, corner radius and optional relief."""
        start = len(self.vertices)
        width = SIDES * samples
        for height, radius, relief in profile:
            for side in range(SIDES):
                for sample in range(samples):
                    fraction = sample / samples
                    dr, dz = relief(fraction) if relief else (0, 0)
                    self.vertices.append(point(side, fraction, radius + dr, height + dz, phase))
                    self.shades.append(shade)
        self.faces.append(tuple(reversed(range(start, start + width))))
        for ring in range(len(profile) - 1):
            lower = start + width * ring
            for j in range(width):
                k = (j + 1) % width
                self.faces.append((lower + j, lower + k, lower + width + k, lower + width + j))
        top = start + width * (len(profile) - 1)
        self.faces.append(tuple(range(top, top + width)))

    def bands(self, profile, shade, phase=0):
        self.course([(z, r, None) for z, r in profile], shade, phase=phase)

    def chamber(self):
        bottom = len(self.vertices)
        top = bottom + SIDES
        for height in (1.269, 1.684):
            for side in range(SIDES):
                self.vertices.append(point(side, 0, .395, height))
                self.shades.append(1.04)
        self.faces.append(tuple(reversed(range(bottom, top))))
        self.faces.append(tuple(range(top, top + SIDES)))
        for side in range(SIDES):
            successor = (side + 1) % SIDES
            rim = (bottom + side, bottom + successor, top + successor, top + side)
            profiles = [(.14, .86, 1.305, 1.650, .395),
                        (.17, .83, 1.314, 1.641, .387)]
            if side in (0, 4):
                profiles.extend([(.28, .72, 1.337, 1.606, .387),
                                 (.31, .69, 1.347, 1.596, .379)])
            for left, right, low, high, radius in profiles:
                inset = len(self.vertices)
                for fraction, height in ((left, low), (right, low), (right, high), (left, high)):
                    self.vertices.append(point(side, fraction, radius, height))
                    self.shades.append(1.01)
                for j in range(4):
                    k = (j + 1) % 4
                    self.faces.append((rim[j], rim[k], inset + k, inset + j))
                rim = tuple(range(inset, inset + 4))
            self.faces.append(rim)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)

        color = mesh.color_attributes.new(name="Granite color", type="FLOAT_COLOR", domain="POINT")
        for i, vertex in enumerate(mesh.vertices):
            x, y, z = vertex.co
            coarse = math.sin(18 * x + 31 * z) * math.cos(22 * y - 8 * z)
            grain = math.sin(155 * x - 77 * z) * math.cos(220 * y + 49 * z)
            shade = self.shades[i] + .14 * coarse + .09 * grain
            color.data[i].color = (.36 * shade, .338 * shade, .278 * shade, 1)

        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        stone = nodes.new("ShaderNodeVertexColor")
        stone.layer_name = color.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .92
        material.node_tree.links.new(stone.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        with TemporaryDirectory() as directory:
            raw = Path(directory) / GLB.name
            bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                     export_animations=False)
            run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(GLB),
                 "-vp", "16", "-vn", "12", "-kn", "-km"], check=True)


def petals(depth, count_per_face=2):
    def relief(fraction):
        lobe = (1 + math.cos(math.tau * count_per_face * fraction)) / 2
        return depth * lobe ** .7, 0

    return relief


def roof_profile(corner_rise, rafter_depth=0, tile_rise=0):
    def relief(fraction):
        corner = abs(2 * fraction - 1) ** 6
        flute = (1 + math.cos(math.tau * RAFTERS * fraction)) / 2
        return 0, corner_rise * corner - rafter_depth * flute ** 2 + tile_rise * flute

    return relief


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = StoneMesh()
    stone.bands([(0, .93), (.027, .96), (.135, .96), (.17, .91), (.181, .86)], .85)
    stone.bands([(.177, .83), (.21, .84), (.235, .79), (.25, .79), (.271, .75)], .89, math.pi / 8)
    stone.bands([(.25, .727), (.279, .785), (.308, .785), (.32, .761),
                 (.48, .758), (.5, .734), (.552, .718), (.57, .72)], .92)
    stone.course([
        (.556, .712, None), (.60, .696, petals(.022)),
        (.648, .627, petals(.035)), (.694, .515, petals(.025)), (.722, .444, None),
    ], .93, samples=16)
    stone.bands([(.717, .44), (.735, .44), (.749, .406), (.805, .397), (.824, .424)], .84)
    stone.course([
        (.818, .427, None), (.843, .453, petals(.012)), (.875, .486, petals(.027)),
        (.912, .511, None), (.955, .558, petals(.025)), (1.005, .58, petals(.026)),
        (1.038, .586, None), (1.061, .569, None),
    ], .97, samples=16)
    stone.bands([(1.055, .562), (1.082, .568), (1.107, .537), (1.155, .536),
                 (1.169, .557), (1.201, .554), (1.239, .48), (1.267, .405)], 1.00)
    stone.chamber()

    # Continuous octagonal roof stone with a break between the two soffit rows.
    stone.course([
        (1.676, .398, None), (1.688, .448, None),
        (1.716, .48, roof_profile(.013, .004)),
        (1.754, .535, roof_profile(.023, .017)),
        (1.792, .579, roof_profile(.038, .020)),
        (1.811, .586, roof_profile(.044)),
        (1.821, .604, roof_profile(.049, .016)),
        (1.86, .645, roof_profile(.065, .016)),
        (1.889, .656, roof_profile(.074, .005)),
        (1.904, .651, roof_profile(.074, tile_rise=.022)),
        (1.891, .545, roof_profile(.061, tile_rise=.023)),
        (1.911, .448, roof_profile(.046, tile_rise=.023)),
        (1.952, .363, roof_profile(.03, tile_rise=.022)),
        (2.019, .294, roof_profile(.019, tile_rise=.019)),
        (2.103, .248, roof_profile(.008, tile_rise=.013)),
        (2.147, .22, None),
    ], .98, samples=RAFTERS * 4)

    stone.bands([(2.143, .217), (2.164, .191), (2.181, .191), (2.198, .153),
                 (2.217, .167), (2.235, .18), (2.258, .186), (2.281, .183),
                 (2.303, .169), (2.328, .14), (2.354, .122)], 1.01)
    stone.course([
        (2.35, .115, None), (2.377, .141, petals(.009)), (2.407, .112, None),
        (2.443, .126, None), (2.47, .162, petals(.009)), (2.5, .134, None),
    ], .92, samples=16)
    stone.course([
        (2.496, .114, None), (2.516, .155, roof_profile(.023)),
        (2.556, .196, roof_profile(.062)), (2.581, .193, roof_profile(.067)),
        (2.579, .155, roof_profile(.05)), (2.622, .103, roof_profile(.015)),
        (2.646, .087, None),
    ], .98, samples=12)
    stone.bands([(2.642, .09), (2.673, .098), (2.698, .085), (2.713, .089),
                 (2.742, .099), (2.77, .084), (2.8, .037)], 1.02)
    stone.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = [obj for obj in scene.objects if obj.type == "MESH"]
    bounds = [model.matrix_world @ Vector(v) for v in model.bound_box]
    assert abs(min(v.z for v in bounds)) < 1e-6
    assert abs(max(v.z for v in bounds) - 2.8) < 1e-5
    for axis in (0, 1):
        assert abs(max(v[axis] for v in bounds) + min(v[axis] for v in bounds)) < .0001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def soffit(side, fraction, radius):
        x, y, _ = point(side, fraction, radius, 0)
        hit, location, *_ = scene.ray_cast(depsgraph, (x, y, 1.68), (0, 0, 1))
        assert hit, (side, fraction, radius)
        return location.z

    for side in range(SIDES):
        # Sample the same rib and neighboring valley on each side of the seam.
        for radius in (.545, .625):
            assert soffit(side, .5, radius) + .009 < soffit(side, .5 + .5 / RAFTERS, radius)
        assert soffit(side, 0, .625) > soffit(side, .5, .625) + .05
        assert soffit(side, .5, .625) > soffit(side, .5, .545) + .04
    print("PASS: centered base, 2.80 m top, eight turned eaves and two soffit rows on every face")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Overcast daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.40, .46, .54, 1)
    background.inputs[1].default_value = .45

    for position, power, size in (((-3, -4, 5), 500, 3), ((3, 2, 4), 300, 3)):
        bpy.ops.object.light_add(type="AREA", location=position)
        light = bpy.context.object
        light.data.energy = power
        light.data.size = size
        light.rotation_euler = (Vector((0, 0, 1.4)) - light.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.resolution_x = 820
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    for name, position, target, scale in (
        ("approach", (2.0, -7.0, 2.28), (0, 0, 1.39), 3.2),
        ("soffit", (1.4, -3.2, .94), (0, -.16, 1.93), 1.76),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
