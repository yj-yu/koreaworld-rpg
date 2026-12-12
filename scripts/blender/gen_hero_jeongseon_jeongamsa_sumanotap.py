"""Build Sumanotap. Pass -- --review to check and render the exported GLB."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeongseon-jeongamsa-sumanotap"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
# Body width, body top, eave width, lower course pitch, upper course pitch.
TIERS = (
    (1.78, 1.87, 2.76, .062, .050),
    (1.57, 3.41, 2.46, .056, .052),
    (1.38, 4.59, 2.16, .053, .050),
    (1.19, 5.55, 1.86, .050, .049),
    (1.00, 6.32, 1.56, .049, .047),
    (.83, 6.95, 1.28, .047, .045),
    (.67, 7.43, 1.02, .044, .044),
)
GRANITE = (.33, .30, .235)
STONE = (.22, .216, .173)
METAL = (.053, .061, .049)
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
BODY_BASE = .84


class Geometry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(332)

    def rings(self, rings, color):
        offset = len(self.vertices)
        count = len(rings[0])
        self.vertices.extend(point for ring in rings for point in ring)
        tint = self.random.uniform(.89, 1.11)
        self.colors.extend([(*[c * tint for c in color], 1)] * (count * len(rings)))
        self.faces.append(tuple(offset + j for j in reversed(range(count))))
        for level in range(len(rings) - 1):
            a = offset + level * count
            b = a + count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((a + i, a + j, b + j, b + i))
        self.faces.append(tuple(len(self.vertices) - count + j for j in range(count)))

    def block(self, width, low, high, color, *, x=0, y=0, depth=None, bevel=.004):
        depth = width if depth is None else depth
        profile = ((low, 0), (high, 0))
        if bevel:
            profile = ((low, bevel), (low + bevel, 0), (high - bevel, 0), (high, bevel))
        self.rings([
            [(x + sx * (width / 2 - inset), y + sy * (depth / 2 - inset), z)
             for sx, sy in CORNERS] for z, inset in profile
        ], color)

    def lathe(self, x, y, profile, count=10):
        self.rings([
            [(x + r * cos(2 * pi * j / count), y + r * sin(2 * pi * j / count), z)
             for j in range(count)] for z, r in profile
        ], METAL)

    def metal_rod(self, start, end, radius):
        origin, target = Vector(start), Vector(end)
        axis = (target - origin).normalized()
        u = axis.cross(Vector((0, 1, 0))).normalized()
        v = axis.cross(u)
        self.rings([
            [p + radius * (u * cos(i * pi / 3) + v * sin(i * pi / 3)) for i in range(6)]
            for p in (origin, target)
        ], METAL)

    def masonry(self, width, low, high, rows, south_door=False):
        half = width / 2
        mortar = tuple(c * .76 for c in STONE)
        self.block(width - .012, low, high, mortar, bevel=.001)
        pitch = (high - low) / rows
        columns = max(2, round(width / .34))
        for row in range(rows):
            z = low + row * pitch
            offsets = (0, .5) if row % 2 else (.17, .67)
            for side, phase in enumerate(offsets * 2):
                joints = [-half, half] + [
                    -half + (j + phase) * width / columns for j in range(1, columns)
                ]
                joints.sort()
                for left, right in zip(joints, joints[1:]):
                    center = (left + right) / 2
                    if south_door and side == 0 and row < 9 and left < .23 and right > -.23:
                        self.stone_strip(side, left, min(right, -.23), z, pitch, half)
                        self.stone_strip(side, max(left, .23), right, z, pitch, half)
                    else:
                        self.stone_strip(side, left, right, z, pitch, half)

    def stone_strip(self, side, left, right, z, pitch, half):
        if right - left < .012:
            return
        center = (left + right) / 2
        offset = half - .009
        x, y = ((center, -offset), (offset, -center), (-center, offset), (-offset, center))[side]
        span = right - left - .003
        width, depth = (span, .018) if side % 2 == 0 else (.018, span)
        self.block(width, z + .001, z + pitch - .001, STONE,
                   x=x, y=y, depth=depth, bevel=0)

    def roof_course(self, span, low, high, course):
        self.block(span, low, high, STONE, bevel=.003)
        half = span / 2 + .0003
        count = max(2, round(span / .36))
        for side in range(4):
            for joint in range(1, count):
                u = -span / 2 + span * (joint + (.18 if course % 2 else -.16)) / count
                u += self.random.uniform(-.034, .034)
                offset = len(self.vertices)
                for v, z in ((u - .002, low + .004), (u + .002, low + .004),
                             (u + .002, high - .004), (u - .002, high - .004)):
                    x, y = ((v, -half), (half, v), (-v, half), (-half, -v))[side]
                    self.vertices.append((x, y, z))
                    self.colors.append((.125, .124, .105, 1))
                self.faces.append(tuple(offset + i for i in range(4)))

    def object(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Stone and bronze", type="BYTE_COLOR", domain="POINT")
        colors.data.foreach_set("color", [value for rgba in self.colors for value in rgba])
        material = bpy.data.materials.new("Colored masonry and patinated bronze")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = colors.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .78
        material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        asset = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(asset)
        return asset


def add_door(mesh):
    y = -.901
    mesh.block(.29, .855, 1.402, (.115, .106, .085), y=-.888, depth=.021)
    for x in (-.175, .175):
        mesh.block(.078, .844, 1.445, GRANITE, x=x, y=y, depth=.095)
    mesh.block(.46, 1.398, 1.474, GRANITE, y=y, depth=.102)
    mesh.block(.46, .836, .885, GRANITE, y=y, depth=.102)
    mesh.block(.018, .885, 1.397, (.16, .147, .116), y=-.906, depth=.023)
    for index in range(12):
        a, b = index * pi / 6, (index + 1) * pi / 6
        mesh.metal_rod((.035 + .022 * cos(a), -.916, 1.12 + .022 * sin(a)),
                       (.035 + .022 * cos(b), -.916, 1.12 + .022 * sin(b)), .0035)


def add_bell(mesh, x, y, z, size):
    mesh.metal_rod((x, y, z), (x, y, z - size), .004)
    mesh.lathe(x, y, [(z - size * ratio, size * radius) for ratio, radius in
                      ((2, .42), (1.85, .42), (1.15, .22), (1, .085))], 8)


def add_finial(mesh, z, eave_heights):
    mesh.block(.43, z, z + .102, GRANITE)
    mesh.block(.35, z + .102, z + .162, STONE)
    mesh.block(.28, z + .162, 7.98, STONE)
    mesh.lathe(0, 0, [(7.98, .16), (8.01, .19), (8.04, .12), (8.84, .022)])
    # Open rings leave gaps between the stylized bronze scroll supports.
    for i, radius in enumerate((.181, .155, .132, .108, .084)):
        level = 8.07 + i * .089
        mesh.lathe(0, 0, [(level, radius * .78), (level + .014, radius),
                           (level + .034, radius * .83)])
        for sx, sy in CORNERS:
            mesh.metal_rod((sx * .035, sy * .035, level + .065),
                           (sx * radius * .64, sy * radius * .64, level + .025), .008)
    mesh.lathe(0, 0, [(8.5, .083), (8.54, .097), (8.58, .046), (8.63, .071),
                      (8.68, .031), (8.93, .017), (9, .003)])
    for sx, sy in CORNERS:
        mesh.metal_rod((0, 0, 8.72), (sx * .09, sy * .09, 8.80), .008)
        mesh.metal_rod((sx * .09, sy * .09, 8.80), (sx * .14, sy * .14, 8.92), .006)
        mesh.metal_rod((sx * .052, sy * .052, 8.65),
                       (sx * .65, sy * .65, eave_heights[3] + .09), .004)
        add_bell(mesh, sx * .077, sy * .077, 8.675, .029)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = Geometry()
    for i in range(6):
        mesh.block(3.04 - .215 * i, i * .125, (i + 1) * .125, GRANITE, bevel=.014)
    mesh.block(1.96, .75, .797, STONE)
    mesh.block(1.87, .797, BODY_BASE, STONE)
    eave_heights = []
    z = BODY_BASE
    for i, (width, top, eave, lower_pitch, upper_pitch) in enumerate(TIERS):
        mesh.masonry(width, z, top, 15 if i == 0 else round((top - z) / .061), i == 0)
        z = top
        lower_steps = 7 - i
        for step in range(lower_steps):
            span = width + (eave - width) * (step + 1) / lower_steps
            mesh.roof_course(span, z, z + lower_pitch, step)
            z += lower_pitch
        eave_heights.append(z - lower_pitch / 2)
        for step in range(9 - i):
            span = eave - (eave - width + .06) * (step + 1) / (9 - i)
            mesh.roof_course(span, z, z + upper_pitch, step + lower_steps)
            z += upper_pitch
        for sx, sy in CORNERS:
            add_bell(mesh, sx * (eave / 2 - .022), sy * (eave / 2 - .022),
                     eave_heights[-1], .064 - .004 * i)
    add_door(mesh)
    add_finial(mesh, z, eave_heights)
    return mesh.object(), eave_heights


def review(eave_heights):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ Vector(corner) for obj in scene.objects
              if obj.type == "MESH" for corner in obj.bound_box]
    for axis, expected in enumerate(((-1.52, 1.52), (-1.52, 1.52), (0, 9))):
        assert abs(min(point[axis] for point in points) - expected[0]) < .001
        assert abs(max(point[axis] for point in points) - expected[1]) < .001

    def side_hit(z, x=0, direction=1):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -4 * direction, z), (0, direction, 0))
        assert hit, (x, z, direction)
        return abs(point.y)

    for i, (width, top, eave, pitch, upper_pitch) in enumerate(TIERS):
        assert abs(side_hit(top - .025) - width / 2) < .012
        lip = eave_heights[i]
        assert abs(side_hit(lip) - eave / 2) < .001
        lower_steps = 7 - i
        for step in range(lower_steps):
            z = top + (step + .5) * pitch
            span = width + (eave - width) * (step + 1) / lower_steps
            assert abs(side_hit(z) - span / 2) < .001
        for step in range(9 - i):
            z = lip + pitch / 2 + (step + .5) * upper_pitch
            span = eave - (eave - width + .06) * (step + 1) / (9 - i)
            assert abs(side_hit(z) - span / 2) < .001
    jamb = side_hit(1.21, x=.175)
    door = side_hit(1.21, x=.085)
    assert jamb - door > .045
    assert abs(side_hit(1.21, x=.175, direction=-1) - .89) < .012
    print("Reimport verified: 3.04 m base, 9.00 m height, seven roof profiles with 28 soffit"
          " and 42 upper steps, and one recessed door behind its south jambs.", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Overcast ambient")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.76, .80, .88, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .62
    bpy.ops.object.light_add(type="SUN", rotation=(.53, -.65, -1.9))
    bpy.context.object.data.energy = 2.0
    bpy.context.object.data.angle = .18
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.012))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.24, .22, .18, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for suffix, location, look, scale, resolution in (
        ("approach", (9, -16, 4.1), (0, 0, 4.4), 10.25, (780, 980)),
        ("door-and-soffit", (3.9, -8, 2.28), (0, -.58, 1.44), 3.8, (900, 780)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(look) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    asset, eave_heights = build()
    asset.select_set(True)
    bpy.context.view_layer.objects.active = asset
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True,
                              export_yup=True, export_normals=True)
    if "--review" in sys.argv:
        review(eave_heights)


if __name__ == "__main__":
    main()
