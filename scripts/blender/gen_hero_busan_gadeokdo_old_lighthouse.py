"""Generate and review the preserved 1909 Gadeokdo lighthouse exterior."""

from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "busan-gadeokdo-old-lighthouse"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HALF = 5.14


def material(name, color, roughness):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return result


def mesh(name, vertices, faces, finish):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(finish)
    return obj


def box(name, center, dimensions, finish, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=(0, 0, angle))
    obj = bpy.context.object
    obj.name = name
    obj.scale = dimensions
    obj.data.materials.append(finish)
    return obj


def profile(name, rings, sides, finish, phase=0):
    vertices = [(rx * cos(tau * i / sides + phase), ry * sin(tau * i / sides + phase), z)
                for z, rx, ry in rings for i in range(sides)]
    faces = [tuple(reversed(range(sides)))]
    for base in range(0, len(vertices) - sides, sides):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((base + i, base + j, base + sides + j, base + sides + i))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    obj = mesh(name, vertices, faces, finish)
    if sides > 8:
        for face in obj.data.polygons[1:-1]:
            face.use_smooth = True
    return obj


def beam(name, start, end, width, depth, finish):
    a, b = Vector(start), Vector(end)
    obj = box(name, (a + b) / 2, (width, depth, (b - a).length), finish)
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()


def facade(angle, wall, trim, wood, glass):
    def part(name, x, y, z, width, depth, height, mat):
        box(name, (x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z),
            (width, depth, height), mat, angle)

    for z, depth, height in ((0.22, 0.10, 0.39), (3.15, 0.10, 0.14),
                             (3.31, 0.17, 0.19), (3.50, 0.25, 0.13)):
        part("Foundation or cornice course", 0, -HALF, z, 10.28, depth, height, trim)
    for index in range(41):
        part("Cornice dentil", (index - 20) * 0.246, -HALF - 0.085, 3.02,
             0.125, 0.13, 0.10, trim)
    for x in (-HALF + 0.16, -1.31, 1.31, HALF - 0.16):
        part("Parapet pier", x, -HALF - 0.055, 3.56, 0.34, 0.36, 1.48, wall)
        if x < 4:
            part("Pier cap", x, -HALF - 0.07, 4.29, 0.49, 0.49, 0.13, trim)
        if abs(x) > 4:
            part("Corner buttress", x, -HALF - 0.04, 1.58, 0.39, 0.30, 3.09, wall)
    for z, height in ((3.65, 0.27), (4.02, 0.14), (4.12, 0.08)):
        part("Continuous parapet course", 0, -HALF, z, 10.35, 0.28, height, trim)
    # Two widths for each web leave the characteristic stepped air holes.
    for start, end, cells in ((-4.82, -1.48, 9), (-1.14, 1.14, 6), (1.48, 4.82, 9)):
        pitch = (end - start) / cells
        for index in range(cells + 1):
            x = start + pitch * index
            part("Perforated parapet lower web", x, -HALF, 3.818, pitch * 0.47, 0.23, 0.075, wall)
            part("Perforated parapet upper web", x, -HALF, 3.89, pitch * 0.68, 0.23, 0.076, wall)

    if angle == 0:
        # The open canopy is modeled separately in front of the tall doorway.
        for x in (-0.66, 0.66):
            part("Door jamb", x, -HALF - 0.105, 1.52, 0.19, 0.22, 2.26, trim)
        part("Door lintel", 0, -HALF - 0.105, 2.68, 1.51, 0.22, 0.16, trim)
        part("Double door", 0, -HALF - 0.032, 1.49, 1.18, 0.055, 2.18, wood)
        part("Double door seam", 0, -HALF - 0.064, 1.49, 0.024, 0.012, 2.18, glass)
    else:
        for x in (-2.75, 2.75):
            part("Window casing", x, -HALF - 0.01, 1.85, 1.0, 0.19, 1.51, trim)
            part("Recessed sash", x, -HALF - 0.109, 1.85, 0.73, 0.035, 1.23, glass)
            for offset in (-0.25, 0, 0.25):
                part("Sash crossbar", x, -HALF - 0.133, 1.85 + offset, 0.74, 0.025, 0.055, wood)
            part("Projecting sill", x, -HALF - 0.08, 1.12, 1.11, 0.26, 0.09, trim)


def porch(wood, roof, stone, trim):
    for step in range(3):
        height = 0.14 * (step + 1)
        box("Entry stair tread", (0, -7.02 + step * 0.23, height / 2),
            (1.92, 0.23, height), stone)
    box("Porch landing", (0, -5.7825, 0.21), (1.90, 1.325, 0.42), stone)
    for side in (-1, 1):
        x = side * 0.85
        box("Porch post", (x, -6.51, 1.60), (0.15, 0.15, 2.36), wood)
        box("Porch capital", (x, -6.51, 2.76), (0.24, 0.23, 0.17), wood)
        beam("Porch diagonal brace", (x, -6.51, 2.25), (side * 0.46, -6.51, 2.74),
             0.12, 0.15, wood)
        beam("Canopy side tie", (x, -6.60, 2.76), (x, -5.12, 2.76), 0.14, 0.14, wood)
    box("Gable tie", (0, -6.55, 2.78), (1.95, 0.19, 0.15), wood)
    mesh("Timber gable infill",
         [(-1.03, -6.58, 2.84), (1.03, -6.58, 2.84), (0, -6.58, 3.52)],
         [(0, 1, 2)], wood)
    for index in range(5):
        angle = pi / 2 + index * tau / 5
        petal = profile("Historic plum blossom petal",
                        [(0, 0.053, 0.077), (0.028, 0.045, 0.068)], 10, trim)
        petal.location = (0.074 * cos(angle), -6.586, 3.18 + 0.074 * sin(angle))
        petal.rotation_euler = (pi / 2, angle - pi / 2, 0)

    slope = [(-1.27, 2.91), (0, 3.69), (1.27, 2.91)]
    for left, right in zip(slope, slope[1:]):
        vertices = [(x, y, z + lift) for lift in (0, 0.07)
                    for x, y, z in ((left[0], -6.83, left[1]), (right[0], -6.83, right[1]),
                                    (right[0], -5.10, right[1]), (left[0], -5.10, left[1]))]
        mesh("Pitched porch roof", vertices,
             [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
              (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], roof)

    # Closed zigzag fascia strips follow both rake slopes.
    for side in (-1, 1):
        outline = [(0, 3.70), (side * 1.27, 2.92)]
        for i in range(14, -1, -1):
            t = i / 14
            outline.append((side * 1.27 * t, 3.58 - 0.78 * t - 0.085 * (i % 2)))
        count = len(outline)
        vertices = [(x, y, z) for y in (-6.86, -6.79) for x, z in outline]
        faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
        faces.extend((i, i + count, (i + 1) % count + count, (i + 1) % count)
                     for i in range(count))
        if side > 0:
            faces = [face[::-1] for face in faces]
        mesh("Scalloped gable fascia", vertices, faces, wood)


def build():
    wall = material("Painted masonry", (0.74, 0.71, 0.64), 0.90)
    trim = material("Worked stone", (0.60, 0.57, 0.50), 0.84)
    wood = material("Painted wood and metal", (0.80, 0.79, 0.70), 0.76)
    roof = material("Weathered roof metal", (0.39, 0.36, 0.32), 0.78)
    glass = material("Lantern and sash glazing", (0.034, 0.066, 0.079), 0.28)
    stone = material("Foundation stone", (0.34, 0.32, 0.28), 0.92)

    body = box("Keeper building", (0, 0, 1.76), (2 * HALF, 2 * HALF, 3.52), wall)
    profile("Low hipped keeper roof", [(3.52, 7.13, 7.13), (4.01, 2.12, 2.12)],
            4, roof, pi / 4)
    for index in range(4):
        facade(index * pi / 2, wall, trim, wood, glass)
    box("Side chimney and cap support", (HALF + 0.09, -3.47, 2.43), (0.59, 0.58, 4.86), wall)
    box("Side chimney cap", (HALF + 0.09, -3.47, 4.87), (0.71, 0.71, 0.15), trim)

    profile("Octagonal shaft and projecting solid gallery",
            [(3.70, 1.25, 1.25), (4.61, 1.25, 1.25), (4.66, 1.38, 1.38),
             (4.77, 1.38, 1.38), (4.85, 1.24, 1.24), (5.43, 1.24, 1.24),
             (5.83, 1.69, 1.69), (5.93, 1.77, 1.77), (6.07, 1.77, 1.77),
             (6.15, 1.67, 1.67), (6.85, 1.67, 1.67), (6.92, 1.73, 1.73),
             (7.01, 1.73, 1.73), (7.04, 1.67, 1.67)], 8, wall, pi / 8)
    profile("Lantern sill", [(7.04, 0.93, 0.93), (7.16, 0.93, 0.93)], 36, wood)
    profile("Round lantern glazing", [(7.16, 0.87, 0.87), (7.98, 0.87, 0.87)], 36, glass)
    for index in range(8):
        angle = index * tau / 8
        box("Lantern mullion", (0.871 * cos(angle), 0.871 * sin(angle), 7.57),
            (0.05, 0.062, 0.84), wood, angle)
    profile("Low lantern cap", [(7.97, 0.91, 0.91), (8.01, 1.01, 1.01),
            (8.09, 1.06, 1.06), (8.17, 1.02, 1.02), (8.29, 0.91, 0.91),
            (8.40, 0.70, 0.70), (8.54, 0.24, 0.24), (8.67, 0.19, 0.19),
            (8.72, 0.10, 0.10)], 36, wood)
    box("Finial stem", (0, 0, 8.90), (0.034, 0.034, 0.40), trim)
    box("Vane arms", (0, 0, 8.93), (0.43, 0.036, 0.036), trim)
    porch(wood, roof, stone, trim)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.join()
    body.name = "Gadeokdo historic lighthouse"
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction, distance):
        return scene.ray_cast(depsgraph, Vector(origin), Vector(direction),
                              distance=distance)[0]

    # Short rays distinguish the wide gallery from the lower shaft and inset lantern.
    for i in range(8):
        angle = i * pi / 4
        x, y = cos(angle), sin(angle)
        for z, expected in ((5.25, False), (6.42, True), (7.54, False)):
            assert hit((2 * x, 2 * y, z), (-x, -y, 0), 0.52) == expected, (i, z)
    # At a web edge only the wide upper course hits. The middle of each bay is open.
    pitch = 3.34 / 9
    for index in range(1, 8):
        web = 1.48 + index * pitch
        assert hit((web + 0.105, -5.44, 3.89), (0, 1, 0), 0.46)
        assert not hit((web + 0.105, -5.44, 3.818), (0, 1, 0), 0.46)
        assert not hit((web + pitch / 2, -5.44, 3.89), (0, 1, 0), 0.46)
    assert hit((0.7, -6.3, 4.1), (0, 0, -1), 1.0)
    assert not hit((0.0, -6.7, 1.4), (0, 1, 0), 1.0)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review background")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.32, 0.40, 0.52, 1)
    bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
    light = bpy.context.object
    light.rotation_euler = Vector((-0.5, 1.0, -1.1)).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 2.2
    light.data.angle = 0.14
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.context.object.data.materials.append(material("Review ground", (0.15, 0.18, 0.17), 0.95))
    scene.render.resolution_x = 960
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for suffix, location, target, focal_length in (
        ("approach", (16, -22, 7.7), (0, -0.4, 3.95), 54),
        ("canopy-and-parapet", (3.4, -13.4, 4.8), (0.75, -5.35, 3.62), 44),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = focal_length
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()
