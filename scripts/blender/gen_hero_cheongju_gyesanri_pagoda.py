"""Gyesan-ri pagoda, Cheongju. Run in Blender background mode with -- --review."""
from pathlib import Path
import sys
import subprocess
from math import hypot
from random import Random

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "cheongju-gyesanri-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Estimated body width, roof underside, roof top, eave width, documented step count.
TIERS = ((1.33, 2.04, 2.84, 2.12, 5),
         (1.09, 3.19, 3.86, 1.85, 5),
         (0.89, 4.14, 4.68, 1.58, 4),
         (0.71, 4.89, 5.34, 1.26, 4),
         (0.57, 5.50, 5.90, 1.04, 3))


class Granite:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []
        self.rng = Random(511)

    def stone(self, profile, center=(0, 0), half=0, broken=False, socket=False):
        """Loft rectangular sections. A split roof has a fixed joint at local X=0."""
        shade = self.rng.uniform(-0.04, 0.04)
        previous = None
        for z, w, d, cut in profile:
            left, right = -w / 2, w / 2
            if half < 0:
                right = -0.003
            if half > 0:
                left = 0.003
            a = d / 2
            corners = [(left+cut, -a), (right-cut, -a), (right, -a+cut),
                       (right, a-cut), (right-cut, a), (left+cut, a),
                       (left, a-cut), (left, -a+cut)]
            ring = []
            for i, (x, y) in enumerate(corners):
                u, v = corners[(i+1) % 8]
                steps = 1 if i % 2 else (8 if broken else 5)
                for j in range(steps):
                    p, q = x + (u-x)*j/steps, y + (v-y)*j/steps
                    if broken and q < -0.51:
                        # Unequal losses beside the joint on the exposed second eave.
                        loss = max(0, 1-abs(p+0.025)/0.195)
                        q += loss * (-q-0.51)*0.96
                    p += center[0]
                    q += center[1]
                    r = self.rng.uniform(-0.002, 0.002) if half else self.rng.uniform(-0.004, 0.004)
                    height = z if z in (0, 5.9) else z+r*0.65
                    ring.append(len(self.vertices))
                    self.vertex((p+r, q-r*0.8, height), shade)
            if previous is None:
                self.faces.append(ring[::-1])
            else:
                self.connect(previous, ring)
            previous = ring
        if socket:
            for radius, height in ((0.065, 5.90), (0.060, 5.89), (0.060, 5.81)):
                inner = []
                for index in ring:
                    p, q, _ = self.vertices[index]
                    scale = radius / hypot(p, q)
                    inner.append(len(self.vertices))
                    self.vertex((p*scale, q*scale, height), -0.12)
                self.connect(previous, inner)
                previous = inner
        self.faces.append(previous)

    def connect(self, lower, upper):
        for i in range(len(lower)):
            self.faces.append((lower[i-1], lower[i], upper[i], upper[i-1]))

    def vertex(self, point, shade):
        self.vertices.append(point)
        p = Vector(point)
        stain = noise.noise(p*3.5)*0.15 + noise.noise(p*19)*0.10
        value = 0.355 + shade + stain - max(0, 0.5-p.z)*0.17
        self.colors.append((value*1.07, value, value*0.91, 1))

    def block(self, x, y, w, d, low, high):
        c = min(0.034, (high-low)*0.16)
        self.stone([(low, w-c, d-c, c), (low+c, w, d, c),
                    ((low+high)/2, w, d, c), (high-c, w, d, c),
                    (high, w-c, d-c, c)], (x, y))

    def finish(self):
        mesh = bpy.data.meshes.new("Gyesan-ri granite")
        mesh.from_pydata(self.vertices, [], self.faces)
        assert not mesh.validate()
        obj = bpy.data.objects.new("Five stone roofs", mesh)
        bpy.context.collection.objects.link(obj)
        colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
        for color, value in zip(colors.data, self.colors):
            color.color = value
        material = bpy.data.materials.new("Sandy granite")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.94
        node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = colors.name
        material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)


def build():
    stone = Granite()
    # Ten paving stones, seven bearing stones and four interlocking side slabs.
    for i in range(5):
        for sign in (-1, 1):
            stone.block((i-2)*0.49, sign*0.612, 0.486, 1.22, 0, 0.115)
    for row, count in enumerate((2, 3, 2)):
        pitch = 2.12/count
        for i in range(count):
            stone.block((i-(count-1)/2)*pitch, (row-1)*0.706, pitch-0.006, 0.70, 0.115, 0.32)
    stone.stone([(0.32, 2.06, 2.06, 0.04), (0.365, 1.99, 1.99, 0.038),
                 (0.38, 1.91, 1.91, 0.035), (0.38, 1.84, 1.84, 0.03),
                 (0.414, 1.84, 1.84, 0.03)])
    for sign in (-1, 1):
        stone.block(sign*0.195, -sign*0.65, 1.295, 0.385, 0.414, 1.01)
        stone.block(sign*0.65, sign*0.195, 0.385, 1.295, 0.414, 1.01)
        for side in (-1, 1):
            stone.block(side*0.48, sign*0.48, 0.955, 0.955, 1.01, 1.105)
            stone.stone([(1.105, 0.99, 0.99, 0.03),
                         (1.12, 1.014, 1.014, 0.035), (1.28, 1.014, 1.014, 0.035),
                         (1.33, 0.975, 0.975, 0.04)], (side*0.51, sign*0.51))
    base = 1.33
    for level, (body, bottom, top, width, count) in enumerate(TIERS):
        if level in (0, 2):
            for s in (-1, 1):
                parts = [(s*body*0.34, 0, body*0.316, body),
                         (0, s*body*0.25, body*0.36, body*0.496)]
                for x, y, w, d in parts:
                    if level == 2:
                        x, y, w, d = y, x, d, w
                    stone.block(x, y, w, d, base, bottom)
        else:
            stone.block(0, 0, body, body, base, bottom)
        h = top-bottom
        seat = TIERS[level+1][0]+0.09 if level < 4 else 0.46
        profile = []
        for step in range(count):
            w = body+0.075 + (width-body-0.175)*step/(count-1)
            z = bottom + h*0.46*step/count
            profile.extend([(z, w-0.018), (z+0.012, w), (z+h*0.46/count, w)])
        profile.extend([(bottom+h*0.48, width), (bottom+h*0.60, width),
                        (bottom+h*0.64, width-0.04), (top-0.045, seat+0.05),
                        (top-0.035, seat), (top, seat)])
        for half in ((-1, 1) if level < 2 else (0,)):
            stone.stone([(z, w, w, 0.034) for z, w in profile], half=half,
                        broken=level == 1, socket=level == 4)
        base = top
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    print("Bounds", tuple(mesh.dimensions))
    heights = [(mesh.matrix_world @ v.co).z for v in mesh.data.vertices]
    assert abs(min(heights)) < 0.001 and abs(max(heights)-5.90) < 0.001

    def front(z, x=0.26):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -3, z)), Vector((0, 1, 0)))
        assert hit, (x, z)
        return -point.y

    widths = []
    for body, low, high, width, count in TIERS:
        h = high-low
        widths.append(2*front(low+h*0.54))
        assert abs(widths[-1]-width) < 0.015
        depths = [front(low+h*0.46*(i+0.65)/count) for i in range(count)]
        assert all(b-a > 0.04 for a, b in zip(depths, depths[1:])), depths
        assert depths[0] > front(low-0.06)
    assert all(a > b for a, b in zip(widths, widths[1:]))
    assert front(3.55, 0.39)-front(3.55, -0.045) > 0.20
    for x, expected in ((0, 5.81), (-0.075, 5.90), (0.075, 5.90)):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, 0, 7)), Vector((0, 0, -1)))
        assert hit and abs(point.z-expected) < 0.001
    print("Eave widths", widths, "verified 5/5/4/4/3 steps, second roof loss and socket.")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.41, 0.48, 0.62, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(0.82, -0.62, -0.15))
    bpy.context.object.data.energy = 3.2
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 580, 760
    views = (
        ("approach", (6.2, -11.4, 1.50), (0, 0, 2.90), 66),
        ("soffits", (1.15, -4.7, 2.06), (0, 0, 3.29), 70),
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
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(OUTPUT)], cwd=ROOT, check=True)
    if "--review" in sys.argv:
        review()
