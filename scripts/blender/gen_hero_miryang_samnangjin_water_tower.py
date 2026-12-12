"""Build and check the Samnangjin tower. Pass --review after -- for Blender renders."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ASSET = "miryang-samnangjin-water-tower"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# KHS survey A-03 elevations above grade, in meters.
TANK_BASE = 7.811
EAVE = 12.093
TOP = 13.317
# A-02 gives the maximum width of the supporting cornice.
CORNICE_RADIUS = 6.317 / 2
PLINTH = (0.42, 0.385, 0.30)
CONCRETE = (0.35, 0.32, 0.25)
TANK = (0.24, 0.215, 0.18)
ROOF = (0.105, 0.094, 0.08)
TRIM = (0.27, 0.18, 0.102)
PORCH = (0.148, 0.145, 0.114)


class Surface:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def face(self, points, color):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.extend([(*color, 1)] * len(points))

    def box(self, left, right, front, back, bottom, top, color):
        p = [(x, y, z) for z in (bottom, top) for x, y in
             ((left, front), (right, front), (right, back), (left, back))]
        for face in ((3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5),
                     (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)):
            self.face([p[i] for i in face], color)

    def build(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        material = bpy.data.materials.new("tower finishes")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.87
        vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(material)


def radial(radius, angle, height):
    return radius * math.cos(angle), radius * math.sin(angle), height


def band(surface, bottom, top, sides, color, variation=0, phase=0):
    for i in range(sides):
        a, b = (phase + math.tau * j / sides for j in (i, i + 1))
        tone = 1 + variation * math.sin(i * 34.43 + bottom[0] * 7)
        surface.face([radial(bottom[1], a, bottom[0]), radial(bottom[1], b, bottom[0]),
                      radial(top[1], b, top[0]), radial(top[1], a, top[0])],
                     tuple(tone * value for value in color))


def build_tower(surface):
    # Shaft courses have shallow, staggered joints. Their spacing is estimated.
    bands = [(0, 3.06), (1.82, 2.99), (1.93, 2.91), (6.62, 2.72), (6.88, 2.73),
             (7.13, 2.82), (7.32, 2.93), (7.48, 3.05), (7.55, CORNICE_RADIUS),
             (TANK_BASE, CORNICE_RADIUS)]
    surface.face([radial(3.06, math.tau * i / 96, 0)
                  for i in reversed(range(96))], PLINTH)
    for index, (bottom, top) in enumerate(zip(bands, bands[1:])):
        if index in (0, 2):
            rows = (4 if index == 0 else 10)
            for row in range(rows):
                z1 = bottom[0] + (top[0] - bottom[0]) * row / rows
                z2 = bottom[0] + (top[0] - bottom[0]) * (row + 1) / rows
                shaft_course(surface, z1, z2, bottom, top, row,
                             PLINTH if index == 0 else CONCRETE)
        else:
            band(surface, bottom, top, 96, CONCRETE, 0.08)
    band(surface, (TANK_BASE, CORNICE_RADIUS), (TANK_BASE, 2.88), 96, CONCRETE)
    # Dated photos show vertical corrugations and two horizontal tank seams.
    sides = 192
    for row, (bottom, top) in enumerate(zip((TANK_BASE, 9.43, 11.04), (9.43, 11.04, EAVE))):
        for i in range(sides):
            def corrugation(j, z):
                return radial(2.89 + (0.028 if j % 2 else 0), math.tau * j / sides, z)
            tone = 0.88 + 0.15 * math.sin(i * 0.72) + 0.07 * math.sin(i * 1.91 + row)
            surface.face([corrugation(i, bottom), corrugation(i + 1, bottom),
                          corrugation(i + 1, top), corrugation(i, top)],
                         tuple(value * tone for value in TANK))
        if row < 2:
            band(surface, (top - 0.026, 2.94), (top + 0.026, 2.94), 96, ROOF, 0.1)
    roof_profile = [(EAVE, 2.88), (EAVE, 3.31), (EAVE + 0.12, 3.36),
                    (EAVE + 0.20, 3.36), (13.15, 0.22), (TOP, 0)]
    for index, (bottom, top) in enumerate(zip(roof_profile, roof_profile[1:])):
        if top[1] == 0:
            for i in range(12):
                a, b = (math.tau * j / 12 for j in (i, i + 1))
                surface.face([radial(bottom[1], a, bottom[0]),
                              radial(bottom[1], b, bottom[0]), (0, 0, TOP)], ROOF)
        else:
            band(surface, bottom, top, 12, TRIM if index == 1 else ROOF, 0.14)


def shaft_course(surface, z1, z2, bottom, top, row, color):
    def radius(z):
        return bottom[1] + (top[1] - bottom[1]) * (z - bottom[0]) / (top[0] - bottom[0])

    phase = (row % 2) * math.tau / 48
    band(surface, (z1, radius(z1)), (z1 + 0.014, radius(z1 + 0.014)), 96,
         tuple(value * 0.75 for value in color), phase=phase)
    for i in range(96):
        a = phase + math.tau * i / 96
        b = phase + math.tau * (i + 1) / 96
        # Mortar breaks every four facets, without flattening the courses.
        tone = 0.94 + 0.09 * math.sin((i // 4) * 7.17 + row * 2.17)
        if i % 4 == 0:
            middle = a + 0.004
            surface.face([radial(radius(z1), a, z1 + 0.014),
                          radial(radius(z1), middle, z1 + 0.014),
                          radial(radius(z2), middle, z2), radial(radius(z2), a, z2)],
                         tuple(value * 0.75 for value in color))
            a = middle
        surface.face([radial(radius(z1), a, z1 + 0.014),
                      radial(radius(z1), b, z1 + 0.014),
                      radial(radius(z2), b, z2), radial(radius(z2), a, z2)],
                     tuple(value * tone for value in color))


def build_porch(surface):
    # The A-02 plan gives 3.30 m outer span. Portal framing and profile were
    # estimated from A-04 and A-06. Only the part above survey grade is built.
    outer_end = -11.1
    roof_start = -8.22
    for x in (-1.58, 1.58):
        profile = [(-2.62, 0), (outer_end, 0), (outer_end, 2.07),
                   (-9.88, 2.07), (-7.69, 0.72), (-2.62, 0.72)]
        for side in (x - 0.07, x + 0.07):
            points = [(side, y, z) for y, z in profile]
            surface.face(points if side < x else points[::-1], PORCH)
        for i, (y, z) in enumerate(profile):
            next_y, next_z = profile[(i + 1) % len(profile)]
            surface.face([(x + 0.07, y, z), (x + 0.07, next_y, next_z),
                          (x - 0.07, next_y, next_z), (x - 0.07, y, z)], PORCH)
    surface.box(-1.65, 1.65, outer_end - 0.15, outer_end + 0.14, 0, 0.12, CONCRETE)
    for left, right in ((-1.40, -0.02), (0.02, 0.68), (0.72, 1.40)):
        surface.box(left, right, outer_end + 0.01, outer_end + 0.09, 0.13, 2.05, PORCH)
    for x in (-1.43, 0, 0.70, 1.43):
        surface.box(x - 0.035, x + 0.035, outer_end - 0.02, outer_end + 0.10, 0.12, 2.06, TRIM)
    for z in (0.15, 1.10, 2.05):
        surface.box(-1.46, 1.46, outer_end - 0.025, outer_end + 0.10,
                    z - 0.026, z + 0.026, TRIM)
    for x in (-1.48, 1.48):
        surface.box(x - 0.049, x + 0.049, outer_end, -9.85, 2.02, 2.20, TRIM)
    # Two pitches with thin corrugations running along the entrance canopy.
    for i in range(56):
        def roof_point(j, y, lift):
            x = -1.73 + j * 3.46 / 56
            return x, y, 2.08 + (1 - abs(x) / 1.73) * 0.53 + lift + (j % 2) * 0.023
        surface.face([roof_point(i, outer_end - 0.17, 0.045),
                      roof_point(i + 1, outer_end - 0.17, 0.045),
                      roof_point(i + 1, roof_start, 0.045), roof_point(i, roof_start, 0.045)], ROOF)
        surface.face([roof_point(i, roof_start, 0), roof_point(i + 1, roof_start, 0),
                      roof_point(i + 1, outer_end - 0.17, 0),
                      roof_point(i, outer_end - 0.17, 0)], PORCH)
        for y in (outer_end - 0.17, roof_start):
            p = [roof_point(i, y, 0), roof_point(i + 1, y, 0),
                 roof_point(i + 1, y, 0.045), roof_point(i, y, 0.045)]
            surface.face(p if y < roof_start else p[::-1], TRIM)
    surface.face([(-1.48, outer_end, 2.06), (1.48, outer_end, 2.06),
                  (0, outer_end, 2.61)], TRIM)


def build_ivy(surface):
    rng = random.Random(51)
    # An uneven contiguous mat follows the shaft, with individual leaf
    # silhouettes over it. The modeled growth represents a leafy season.
    def lower_edge(angle):
        return 1.48 + 0.43 * math.sin(4 * angle) + 0.24 * math.cos(9 * angle)

    def upper_edge(angle):
        return 7.49 + 0.07 * math.sin(7 * angle) + 0.06 * math.cos(11 * angle)

    def cover_radius(height):
        if height < 1.93:
            return 3.09
        if height < 6.62:
            return 2.99 - (height - 1.93) * (0.17 / 4.69)
        return 2.82 + (height - 6.62) * 0.38

    def cover_point(angle, height_fraction):
        low, high = lower_edge(angle), upper_edge(angle)
        height = low + (high - low) * height_fraction
        radius = cover_radius(height) + 0.026 * math.sin(angle * 31 + height * 10)
        return radial(radius, angle, height)

    for row in range(22):
        for i in range(96):
            a, b = (math.tau * j / 96 for j in (i, i + 1))
            bottom, top = row / 22, (row + 1) / 22
            green = rng.uniform(0.055, 0.10)
            surface.face([cover_point(a, bottom), cover_point(b, bottom),
                          cover_point(b, top), cover_point(a, top)],
                         (green * 0.47, green, green * 0.21))
    for _ in range(2600):
        angle = rng.random() * math.tau
        height = rng.uniform(lower_edge(angle) - 0.09, upper_edge(angle) + 0.07)
        radius = cover_radius(height) + rng.uniform(0.025, 0.082)
        size = rng.uniform(0.045, 0.105)
        green = rng.uniform(0.053, 0.145)
        surface.face([radial(radius, angle - size / radius, height),
                      radial(radius + size * 0.25, angle, height - size * 0.85),
                      radial(radius, angle + size / radius, height),
                      radial(radius + size * 0.14, angle, height + size)],
                     (green * 0.52, green, green * 0.18))


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def verify_and_render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vert.co for vert in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < 1e-5
    assert abs(max(v.z for v in vertices) - TOP) < 1e-5
    tree = BVHTree.FromPolygons(vertices, [p.vertices[:] for p in obj.data.polygons])
    for z, radius in ((TANK_BASE + 0.02, 2.918), (TANK_BASE - 0.02, CORNICE_RADIUS),
                      (EAVE - 0.02, 2.918), (EAVE + 0.15, 3.36)):
        for axis in (Vector((1, 0, 0)), Vector((-1, 0, 0))):
            hit, *_ = tree.ray_cast(axis * 10 + Vector((0, 0, z)), -axis)
            assert hit is not None and abs(abs(hit.x) - radius) < 0.045, (z, hit)
    for x in (-1.2, 0, 1.2):
        hit, *_ = tree.ray_cast(Vector((x, -10, 4)), Vector((0, 0, -1)))
        assert hit is not None and abs(hit.z - (2.655 - abs(x) * 0.53 / 1.73)) < 0.04
    print("Verified reimported base, apex, tank, cornice, roof eave and porch pitches.")
    if "--review" not in sys.argv:
        return
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("overcast sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.55, 0.65, 0.8, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.45
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("review ground")
    ground.diffuse_color = (0.16, 0.18, 0.12, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", location=(8, -8, 18))
    sun = bpy.context.object
    sun.data.energy = 2.4
    sun.data.angle = 0.12
    aim(sun, (0, 0, 4))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.resolution_x = 960
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, location, target, lens in (
        ("oblique", (11, 23, 2.3), (0, -0.4, 6.5), 45),
        ("entrance-detail", (7.2, -15.8, 3.4), (0, -7.5, 1.76), 45),
    ):
        camera.location = location
        camera.data.lens = lens
        aim(camera, target)
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    surface = Surface()
    build_tower(surface)
    build_porch(surface)
    build_ivy(surface)
    surface.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    verify_and_render()


if __name__ == "__main__":
    main()
