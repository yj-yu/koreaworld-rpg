"""Generate the Sokcho observatory exterior and review the reimported GLB.

Blender -Y faces the covered approach. The export maps this to glTF +Z.
"""
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "sokcho-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SIDES = 48


def material(name, color, roughness, metallic=0):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return result


def mesh(name, vertices, faces, surface):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(surface)
    return obj


def revolved(name, profile, surface, *, ring=False, sides=SIDES):
    vertices = [
        (radius * math.cos(math.tau * i / sides),
         radius * math.sin(math.tau * i / sides), height)
        for height, radius in profile for i in range(sides)
    ]
    faces = []
    for row in range(len(profile) if ring else len(profile) - 1):
        start = row * sides
        upper = (row + 1) % len(profile) * sides
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((start + i, start + j, upper + j, upper + i))
    if not ring:
        faces.extend((tuple(reversed(range(sides))),
                      tuple(range(len(vertices) - sides, len(vertices)))))
    return mesh(name, vertices, faces, surface)


def band(name, radius, height, width, surface):
    half = width / 2
    revolved(name, [(height - half, radius - half), (height - half, radius + half),
                    (height + half, radius + half), (height + half, radius - half)],
             surface, ring=True)


def box(name, center, dimensions, surface):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = dimensions
    obj.data.materials.append(surface)
    return obj


def beam(name, a, b, width, depth, surface):
    start, end = Vector(a), Vector(b)
    obj = box(name, (start + end) / 2, (width, depth, (end - start).length), surface)
    obj.rotation_euler = (end - start).to_track_quat("Z", "Y").to_euler()


def rails(radius, height, posts, surface):
    for offset in (0.24, 0.48, 0.72, 0.96, 1.2):
        band("Gallery rail", radius, height + offset, 0.048, surface)
    for i in range(posts):
        angle = math.tau * i / posts
        box("Gallery stanchion", (radius * math.cos(angle), radius * math.sin(angle),
                                  height + 0.60), (0.075, 0.075, 1.2), surface)


def approach(cladding, canopy, metal, tread, glazing):
    # The arch is open at its foot and meets the drum at the upper landing.
    foot, head = -19.4, -8.15
    step_count = 36
    going = (head - foot) / step_count
    section = [(foot, 0)]
    for i in range(step_count):
        rise = (i + 1) * 0.17
        section.extend(((foot + i * going, rise), (foot + (i + 1) * going, rise)))
    section.append((head, 0))
    count = len(section)
    vertices = [(x, y, z) for x in (-1.59, 1.59) for y, z in section]
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((j, i, i + count, j + count))
    mesh("Solid concrete stair", vertices, faces, tread)
    for sign in (-1, 1):
        outer = sign * 1.73
        inner = sign * 1.53
        vertices = [
            (x, y, z) for x in (inner, outer)
            for y, z in ((foot + 0.6, 0), (head, 0), (head, 6.12), (foot + 0.6, 0.38))
        ]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if sign < 0:
            faces = [face[::-1] for face in faces]
        mesh("Sloping clad stair cheek", vertices, faces, cladding)
        for offset in (0.38, 0.72, 1.10):
            beam("Stair guide rail", (outer, foot, offset),
                 (outer, head, 6.12 + offset), 0.055, 0.055, metal)

    def arch(y, angle):
        height = 2.18 + 6.12 * (y - foot) / (head - foot)
        return 1.88 * math.cos(angle), y, height + 1.24 * math.sin(angle)

    arc_segments = 16
    ribs = 10
    vertices = [arch(y, math.pi * i / arc_segments)
                for y in (foot, head) for i in range(arc_segments + 1)]
    stride = arc_segments + 1
    mesh("Blue barrel canopy", vertices,
         [(i + 1, i, i + stride, i + stride + 1) for i in range(arc_segments)], canopy)

    for row in range(ribs):
        fraction = row / (ribs - 1)
        y = foot + (head - foot) * fraction
        points = [arch(y, math.pi * i / arc_segments) for i in range(stride)]
        for a, b in zip(points, points[1:]):
            beam("Canopy rib", a, b, 0.062, 0.062, metal)
        for sign in (-1, 1):
            x = sign * 1.88
            beam("Canopy post", (x, y, fraction * 6.12), arch(y, 0 if sign > 0 else math.pi),
                 0.085, 0.085, metal)
    for angle in (0, math.pi, math.pi / 2):
        beam("Canopy purlin", arch(foot, angle), arch(head, angle), 0.06, 0.06, metal)

    box("Upper landing", (0, -8.48, 5.99), (3.25, 1.30, 0.26), tread)
    for x in (-1.60, 1.60):
        box("Entrance jamb", (x, -8.49, 7.39), (0.18, 0.28, 2.58), metal)
    box("Entrance header", (0, -8.49, 8.68), (3.38, 0.28, 0.10), metal)
    box("Recessed entrance glazing", (0, -8.42, 7.44), (3.03, 0.09, 2.47), glazing)
    for x in (-0.94, 0, 0.94):
        box("Entrance door stile", (x, -8.49, 7.44), (0.065, 0.085, 2.47), metal)


def build():
    cladding = material("Pale silver cladding", (0.66, 0.70, 0.72), 0.57, 0.18)
    tower = material("Off-white concrete", (0.79, 0.79, 0.73), 0.76)
    metal = material("Satin metal", (0.37, 0.43, 0.47), 0.36, 0.45)
    glazing = material("Blue-gray observation glazing", (0.075, 0.16, 0.23), 0.24, 0.30)
    shade = material("Shaded glazing", (0.040, 0.085, 0.12), 0.29, 0.25)
    canopy = material("Blue canopy panels", (0.025, 0.19, 0.37), 0.32, 0.12)
    tread = material("Stone and concrete", (0.43, 0.44, 0.41), 0.82)

    revolved("Observatory drum", [(0, 8.12), (0.24, 8.24), (15.65, 8.24)], cladding)
    revolved("Observation windows", [(9.30, 8.254), (14.35, 8.254)], glazing)
    revolved("Roof fascia", [(14.35, 8.30), (14.45, 8.41), (15.78, 8.41),
                            (15.91, 8.32)], cladding)
    revolved("Stone roof deck", [(15.89, 8.29), (15.96, 8.29)], tread)
    for height in (0.52, 2.1, 3.9, 5.65, 7.5, 9.27, 11.34, 14.37, 15.84):
        band("Horizontal facade seam", 8.248 if height < 14.37 else 8.418,
             height, 0.030, metal)

    for i in range(SIDES):
        angle = math.tau * i / SIDES
        radial = Vector((math.cos(angle), math.sin(angle), 0))
        panel = box("Drum mullion", radial * 8.252 + Vector((0, 0, 7.90)),
                    (0.040, 0.060, 15.74), metal)
        panel.rotation_euler.z = angle
        if i % 7 in (1, 2) and not 33 <= i <= 39:
            offset = angle + math.pi / SIDES
            for height in (2.93, 6.55):
                window = box("Lower inset window", (8.246 * math.cos(offset),
                                                   8.246 * math.sin(offset), height),
                             (0.045, 0.94, 1.44), shade)
                window.rotation_euler.z = offset

    rails(8.12, 15.96, 40, metal)
    revolved("Lantern pedestal and corbel", [(15.96, 2.05), (20.13, 2.05),
             (20.36, 2.37), (20.62, 2.75), (21.12, 2.91), (21.36, 2.91)], tower)
    revolved("Lantern room wall", [(21.35, 2.18), (23.33, 2.18)], tower)
    revolved("Upper lantern housing", [(23.25, 2.09), (25.12, 2.09)], shade, sides=32)
    for i in range(16):
        a = math.tau * i / 16
        box("Lantern mullion", (2.10 * math.cos(a), 2.10 * math.sin(a), 24.18),
            (0.09, 0.09, 1.84), metal)
    rails(2.80, 21.36, 24, metal)
    revolved("Lantern hood and cap", [(23.05, 2.92), (23.22, 3.03), (23.43, 2.95),
                                    (23.60, 2.51)], tower)
    revolved("Lantern cupola", [(25.05, 2.20), (25.21, 2.13), (25.65, 1.69),
                              (26.10, 1.04), (26.45, 0.45), (26.55, 0.18)], tower)
    revolved("Lantern finial", [(26.55, 0.15), (27.65, 0.06), (28, 0.05)], metal, sides=16)

    approach(cladding, canopy, metal, tread, glazing)

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    bpy.context.object.name = "Sokcho lighthouse observatory"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(point, direction, distance):
        found, location, *_ = scene.ray_cast(depsgraph, point, direction, distance=distance)
        assert found, point
        return location

    # The profile narrows above the full-width roof and flares out at the gallery.
    for z, radius in ((12, 8.25), (15.4, 8.41), (18, 2.05), (21.2, 2.91), (24, 2.09)):
        assert abs(hit((12, 0, z), (-1, 0, 0), 12).x - radius) < 0.09
    assert abs(hit((0, 0, 30), (0, 0, -1), 3).z - 28) < 0.01

    # The covered stair rises toward the drum and the barrel crown stays above its eaves.
    samples = (-18.7, -14.1, -9.2)
    crowns = [hit((0, y, 12), (0, 0, -1), 12).z for y in samples]
    assert crowns[0] < crowns[1] < crowns[2]
    for y, crown in zip(samples, crowns):
        hip = hit((1.75, y, 12), (0, 0, -1), 12).z
        assert 0.65 < crown - hip < 1.10
    assert not scene.ray_cast(depsgraph, (0, -20, 1.4), (0, 1, 0), distance=2)[0]
    print("Reimported GLB: drum, crown, lantern profile and open rising barrel canopy verified")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.34, 0.46, 0.65, 1)
    background.inputs["Strength"].default_value = 0.50
    bpy.ops.object.light_add(type="SUN", rotation=(0.55, -0.66, -0.30))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    ground = material("Review ground", (0.23, 0.27, 0.28), 0.95)
    box("Ground for preview only", (0, 0, -0.08), (160, 160, 0.15), ground)
    scene.render.resolution_x = 850
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("approach", (32, -44, 5), (0, -3.4, 13), 50),
        ("seaward", (-30, 46, 3), (0, 0, 13), 51),
        ("canopy", (-15, -26, 5), (0, -14, 5.1), 36),
    ):
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    review()
