"""Build Gunsan Eocheongdo Lighthouse in meters, with entry toward GLB +Z."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gunsan-eocheongdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 14.7
SEGMENTS = 48


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Alpha"].default_value = color[3]
    shader.inputs["Roughness"].default_value = roughness
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def revolve(name, profile, mat, capped=True):
    vertices = [
        (radius * cos(angle), radius * sin(angle), z)
        for radius, z in profile
        for angle in (2 * pi * j / SEGMENTS for j in range(SEGMENTS))
    ]
    faces = [
        (ring * SEGMENTS + j, ring * SEGMENTS + (j + 1) % SEGMENTS,
         (ring + 1) * SEGMENTS + (j + 1) % SEGMENTS, (ring + 1) * SEGMENTS + j)
        for ring in range(len(profile) - 1) for j in range(SEGMENTS)
    ]
    obj = mesh(name, vertices, faces + ([
        tuple(reversed(range(SEGMENTS))),
        tuple(range(len(vertices) - SEGMENTS, len(vertices))),
    ] if capped else []), mat)
    for polygon in list(obj.data.polygons)[:len(faces)]:
        polygon.use_smooth = True
    return obj


def box(name, center, dimensions, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    obj.data.materials.append(mat)
    return obj


def rod(name, start, end, radius, mat, sides=8):
    axis = Vector(end) - Vector(start)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=sides, radius=radius, depth=axis.length,
        location=(Vector(start) + Vector(end)) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(mat)


def radial_bracket(angle, stone):
    # The drop below the gallery reads as discrete tapered rafter ends.
    section = [(1.36, 7.20), (1.54, 7.20), (1.94, 7.91),
               (1.91, 8.02), (1.41, 8.02)]
    width = .105
    vertices = [
        (radius * cos(angle) - tangent * sin(angle),
         radius * sin(angle) + tangent * cos(angle), z)
        for tangent in (-width, width) for radius, z in section
    ]
    faces = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)]
    faces += [(j, j + 5, (j + 1) % 5 + 5, (j + 1) % 5) for j in range(5)]
    mesh("Gallery rafter end", vertices, faces, stone)


def entry(stone, iron, glazing):
    # The dark face sits behind the jambs and the projecting cornice.
    for x in (-.65, .65):
        box("Entry jamb", (x, -1.69, 1.88), (.20, .48, 2.65), stone)
        box("Jamb foot", (x, -1.80, .56), (.34, .40, .28), stone)
    for step in range(3):
        box("Entry stair", (0, -1.8, .075 + .15 * step),
            (1.64 - .07 * step, 1.36 - .27 * step, .15), stone)
    box("Pediment cornice", (0, -1.67, 3.28), (1.85, .97, .16), stone)
    mesh("Pediment", [(x, y, z) for y in (-2.01, -1.29)
                     for x, z in ((-.81, 3.35), (.81, 3.35), (0, 3.72))],
         [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], stone)
    rod("Simplified central pediment bud", (0, -2.03, 3.44), (0, -2.03, 3.60), .048, stone)
    box("Entry leaf", (0, -1.61, 1.25), (1.12, .12, 1.62), iron)
    box("Entry glazing", (0, -1.68, 1.81), (.86, .03, .69), glazing)
    for x in (-.29, 0, .29):
        box("Entry window upright", (x, -1.709, 1.81), (.028, .03, .69), stone)
    for z in (1.69, 1.92):
        box("Entry window crossbar", (0, -1.709, z), (.86, .03, .027), stone)
    fan = [(.53 * cos(pi * i / 16), 2.20 + .53 * sin(pi * i / 16)) for i in range(17)]
    mesh("Fanlight glass", [(x, -1.68, z) for x, z in fan] +
         [(0, -1.68, 2.20)], [(17, j, j + 1) for j in range(16)], glazing)
    for left, right in zip(fan, fan[1:]):
        rod("Fanlight arch rim", (left[0], -1.715, left[1]),
            (right[0], -1.715, right[1]), .038, stone)
    for x, z in fan[2:-1:2]:
        rod("Fanlight spoke", (0, -1.716, 2.20), (x, -1.716, z), .015, stone)
    box("Fanlight transom", (0, -1.718, 2.20), (1.06, .065, .066), stone)


def build():
    stone = material("Warm white concrete", (.80, .79, .74, 1), .82)
    red = material("Red lantern paint", (.37, .025, .043, 1), .45)
    iron = material("Dark painted metal", (.048, .058, .059, 1), .55)
    glass = material("Lantern glazing", (.49, .67, .73, .24), .20)
    dark_glass = material("Door and tower window glazing", (.055, .088, .10, 1), .32)

    revolve("Tapered tower and white gallery", [
        (1.73, 0), (1.73, .16), (1.67, .24), (1.65, .42), (1.61, .48),
        (1.48, 3.8), (1.41, 7.17), (1.45, 7.48), (1.52, 7.77),
        (1.94, 7.96), (1.98, 8.09), (1.98, 8.24), (1.93, 8.30),
        (1.10, 8.30), (1.07, 10.66)], stone)
    for index in range(28):
        radial_bracket(2 * pi * index / 28, stone)
    for index in range(64):
        angle = 2 * pi * index / 64
        x, y = 1.92 * cos(angle), 1.92 * sin(angle)
        rod("White gallery baluster", (x, y, 8.29), (x, y, 9.21),
            .018 if index % 4 == 0 else .010, stone, 6)
    revolve("Gallery handrail", [(1.905, 9.19), (1.94, 9.19), (1.94, 9.23),
                                 (1.905, 9.23), (1.905, 9.19)], stone, capped=False)

    entry(stone, iron, dark_glass)
    box("Tower window surround", (0, -1.44, 6.05), (.81, .20, 1.38), stone)
    box("Tower window glass", (0, -1.546, 6.05), (.59, .02, 1.14), dark_glass)
    box("Tower window upright", (0, -1.57, 6.05), (.041, .037, 1.14), stone)
    for z in (5.77, 6.05, 6.33):
        box("Tower window crossbar", (0, -1.57, z), (.59, .034, .038), stone)

    revolve("Red lantern sill", [(1.13, 10.63), (1.39, 10.70),
                                (1.39, 10.79), (1.18, 10.83)], red)
    revolve("Lantern panes", [(1.18, 10.83), (1.18, 12.54)], glass, capped=False)
    for index in range(12):
        angle = 2 * pi * index / 12
        x, y = 1.19 * cos(angle), 1.19 * sin(angle)
        rod("Lantern mullion", (x, y, 10.82), (x, y, 12.59), .033, iron)
    revolve("Lantern waist band", [(1.174, 11.66), (1.21, 11.66), (1.21, 11.70),
                                   (1.174, 11.70), (1.174, 11.66)], iron, capped=False)
    revolve("Simplified optic", [(.44, 10.80), (.35, 11.08), (.57, 11.19),
                                 (.57, 11.82), (.38, 12.10)], iron)
    dome = [(1.31, 12.53), (1.31, 12.61)] + [
        (1.22 * cos(a), 12.65 + 1.16 * sin(a))
        for a in (index * pi / 22 for index in range(11))
    ]
    dome += [(.19, 13.82), (.21, 13.91), (.15, 14.02), (.23, 14.18),
             (.22, 14.31), (.10, 14.42), (.022, 14.45)]
    revolve("Red dome and finial", dome, red)
    rod("Finial tip", (0, 0, 14.43), (0, 0, HEIGHT), .017, iron)

    # The 2021 approach shows a slender external ladder between gallery and dome.
    for x in (-.97, -.74):
        rod("Lantern ladder stile", (x, -.94, 8.30), (x * .85, -.94, 12.94), .018, stone)
    for index in range(16):
        z = 8.44 + .29 * index
        scale = 1 - .15 * (z - 8.30) / 4.64
        rod("Lantern ladder rung", (-.97 * scale, -.94, z),
            (-.74 * scale, -.94, z), .013, stone, 6)


def export():
    for mat in bpy.data.materials:
        parts = [obj for obj in bpy.context.scene.objects
                 if obj.type == "MESH" and obj.data.materials[0] == mat]
        bpy.ops.object.select_all(action="DESELECT")
        for part in parts:
            part.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        obj = bpy.context.object
        obj.name = mat.name
        obj.data.name = mat.name
        # Join leaves repeated slots, even when the material is shared.
        for polygon in obj.data.polygons:
            polygon.material_index = 0
        while len(obj.data.materials) > 1:
            obj.data.materials.pop(index=len(obj.data.materials) - 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    vertices = [obj.matrix_world @ vertex.co for obj in scene.objects
                if obj.type == "MESH" for vertex in obj.data.vertices]
    assert abs(min(vertex.z for vertex in vertices)) < .001
    assert abs(max(vertex.z for vertex in vertices) - HEIGHT) < .001

    def radius_at(angle, z):
        radial = Vector((cos(angle), sin(angle), 0))
        hit, point, *_ = scene.ray_cast(
            depsgraph, 3 * radial + Vector((0, 0, z)), -radial)
        assert hit
        return point.xy.length

    assert 1.57 < radius_at(0, 1.0) < 1.61
    assert 1.39 < radius_at(0, 7.1) < 1.44
    assert 1.95 < radius_at(0, 8.15) < 2.00
    assert 1.25 < radius_at(0, 12.57) < 1.33
    assert radius_at(0, 7.68) - radius_at(pi / 28, 7.68) > .22
    print("Reimport checks passed for height, taper, gallery, lantern cap and an open rafter gap.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 580
    scene.render.resolution_y = 740
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Island daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.30, .45, .66, 1)
    background.inputs["Strength"].default_value = .78
    bpy.ops.object.light_add(type="SUN", location=(-5, -5, 8))
    bpy.context.object.rotation_euler = Vector((.35, .65, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 50
    scene.camera = camera
    for label, position, target in (
        ("approach", (7.2, -29.0, 8.5), (0, 0, 7.15)),
        ("gallery-detail", (-6.0, -12.0, 6.0), (0, 0, 8.24)),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    export()
    if "--review" in sys.argv:
        review()
