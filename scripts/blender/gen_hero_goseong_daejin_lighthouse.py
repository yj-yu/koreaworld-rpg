"""Daejin light exterior in meters. Blender -Y is the entrance direction."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ASSET = "goseong-daejin-lighthouse"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 31.0


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)


def polar(radius, height, index, sides=8):
    angle = -pi / 2 + (index - .5) * 2 * pi / sides
    return (radius * cos(angle), radius * sin(angle), height)


def shell(name, profile, mat, sides=8):
    vertices = [polar(r, h, j, sides) for r, h in profile for j in range(sides)]
    faces = []
    for i in range(len(profile) - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((i*sides+j, i*sides+k, (i+1)*sides+k, (i+1)*sides+j))
    faces.extend((tuple(reversed(range(sides))),
                  tuple(range(len(vertices) - sides, len(vertices)))))
    mesh(name, vertices, faces, mat)


def panel(name, face, low, high, left, right, mat):
    vertices = []
    for (radius, height), fraction in ((low, left), (low, right),
                                       (high, right), (high, left)):
        start = Vector(polar(radius, height, face))
        end = Vector(polar(radius, height, face + 1))
        vertices.append(start.lerp(end, fraction))
    mesh(name, vertices, [(0, 1, 2, 3)], mat)


def belt(name, low, high, mat):
    for face in range(8):
        panel(name, face, low, high, 0, 1, mat)


def frame_rib(name, start, end, width, depth, mat):
    # Rectangular ribs, oriented on the radial plane of each octagon corner.
    tangent = Vector((-start[1], start[0], 0)).normalized()
    axis = Vector(end) - Vector(start)
    outward = tangent.cross(axis).normalized()
    vertices = [Vector(point) + offset * tangent * width / 2 + step * outward * depth
                for point in (start, end)
                for offset, step in ((-1, -.15), (1, -.15), (1, .85), (-1, .85))]
    mesh(name, vertices, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0),
                          (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], mat)


def build():
    white = material("Painted concrete", (.79, .82, .81), .78)
    trim = material("Light coping and frames", (.91, .91, .85), .55)
    roof = material("Red base roof", (.34, .13, .106), .82)
    glass = material("Blue gray glazing", (.065, .19, .23), .29)
    metal = material("Dark metal", (.14, .16, .16), .52)

    # The outward splay and low red roof surround the foot of the tall shaft.
    shell("Splayed octagonal base", [(6.45, 0), (5.63, 4.60)], white)
    shell("Eaves", [(5.68, 4.48), (5.65, 4.74)], trim)
    shell("Low pitched roof", [(5.61, 4.74), (2.41, 5.82)], roof)
    for face in range(8):
        frame_rib("Base corner pier", polar(6.44, .01, face),
                  polar(5.63, 4.74, face), .23, .18, trim)
        frame_rib("Hip coping", polar(5.61, 4.76, face),
                  polar(2.43, 5.83, face), .18, .08, trim)

    def base_wall(height, offset):
        return (6.45 - .82 * height / 4.60 + offset, height)

    panel("Entry surround", 0, base_wall(.14, .022), base_wall(3.55, .022),
          .29, .71, trim)
    panel("Glazed double entry", 0, base_wall(.22, .032), base_wall(3.26, .032),
          .33, .67, glass)
    panel("Entry mullion", 0, base_wall(.22, .045), base_wall(3.26, .045),
          .488, .512, metal)
    # Short canopy above the entry, extending out past the splayed wall.
    panel("Entry canopy fascia", 0, base_wall(3.65, .52), base_wall(3.82, .52),
          .25, .75, trim)
    panel("Entry canopy top", 0, base_wall(3.82, .52), base_wall(3.84, 0),
          .25, .75, trim)
    panel("Entry canopy underside", 0, base_wall(3.65, 0), base_wall(3.65, .52),
          .25, .75, trim)
    for face in (1, 2, 4, 6, 7):
        for left, right in ((.23, .36), (.64, .77)):
            panel("Base window", face, base_wall(1.86, .025), base_wall(3.02, .025),
                  left, right, glass)

    shell("Tapered shaft", [(2.42, 4.66), (1.98, 20.07)], white)
    for low, high in ((8.04, 9.02), (15.15, 16.08)):
        radii = [(2.42 - .44 * (z - 4.66) / (20.07 - 4.66), z)
                 for z in (low, high)]
        panel("Small shaft window trim", 0,
              (radii[0][0] + .026, low - .10),
              (radii[1][0] + .026, high + .10), .33, .67, trim)
        panel("Small shaft glazing", 0, (radii[0][0] + .034, low),
              (radii[1][0] + .034, high), .39, .61, glass)

    # Broad inverted octagonal soffit. Corner ribs follow the sloping surface.
    shell("Observation room splayed soffit", [(1.97, 19.56), (4.65, 22.68)], white)
    for face in range(8):
        frame_rib("Observation soffit rib", polar(1.98, 19.56, face),
                  polar(4.65, 22.68, face), .16, .17, trim)
    shell("Observation room lower wall", [(4.65, 22.68), (4.65, 24.00)], white)
    for face in range(8):
        panel("Observation room recessed strip", face, (4.52, 24.0),
              (4.52, 24.92), .06, .94, glass)
        for left, right in ((0, .14), (.385, .405), (.595, .615), (.86, 1)):
            panel("Observation room piers and mullions", face, (4.65, 24.0),
                  (4.65, 24.92), left, right, trim)
        for height in (24.0, 24.92):
            panel("Window reveal", face, (4.52, height - .006),
                  (4.65, height + .006), .14, .86, trim)
    shell("Observation room coping", [(4.65, 24.92), (4.65, 25.45),
                                      (4.73, 25.50), (4.73, 25.68)], trim)
    shell("Upper shoulder", [(4.69, 25.68), (2.06, 27.61)], white)
    shell("Lantern gallery", [(2.06, 27.61), (2.94, 27.88), (2.94, 28.14)], trim)
    shell("Lantern sill", [(1.43, 28.14), (1.43, 28.65)], white, 24)
    shell("Lantern glazing proxy", [(1.34, 28.65), (1.34, 29.83)], glass, 24)
    shell("Lantern cap", [(1.49, 29.83), (1.53, 29.91),
                         (1.26, 30.20), (.54, 30.57), (.12, 30.66)], trim, 24)
    shell("Finial", [(.09, 30.66), (.09, HEIGHT)], metal, 12)
    for index in range(16):
        foot = polar(2.79, 28.14, index, 16)
        top = polar(2.79, 29.02, index, 16)
        frame_rib("Gallery stanchion", foot, top, .05, .05, trim)
        frame_rib("Gallery handrail", top, polar(2.79, 29.02, index + 1, 16),
                  .045, .055, trim)


def export():
    for mat in bpy.data.materials:
        parts = [obj for obj in bpy.context.scene.objects if obj.data.materials[0] == mat]
        bpy.ops.object.select_all(action="DESELECT")
        for part in parts:
            part.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        obj = bpy.context.object
        obj.name = obj.data.name = mat.name
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ vertex.co for obj in scene.objects
              for vertex in obj.data.vertices]
    assert abs(min(point.z for point in points)) < .001
    assert abs(max(point.z for point in points) - HEIGHT) < .001

    for face in range(8):
        angle = -pi / 2 + face * pi / 4
        normal = Vector((cos(angle), sin(angle), 0))
        for height, radius in ((13, 2.42 - .44 * (13 - 4.66) / (20.07 - 4.66)),
                               (22.2, 1.97 + (4.65 - 1.97) * (22.2 - 19.56) / 3.12),
                               (23, 4.65), (24.5, 4.52)):
            hit, point, *_ = scene.ray_cast(
                depsgraph, 8 * normal + Vector((0, 0, height)), -normal)
            assert hit and abs(point.dot(normal) - radius * cos(pi / 8)) < .012, point
        # At the sloping soffit, the corner rib hangs below the adjacent panel.
        radius = 3.75
        corner = polar(radius, 10, face)
        offset = Vector((-corner[1], corner[0], 0)).normalized() * .24
        hit_rib, rib, *_ = scene.ray_cast(depsgraph, corner, (0, 0, 1))
        hit_panel, field, *_ = scene.ray_cast(
            depsgraph, Vector(corner) + offset, (0, 0, 1))
        assert hit_rib and hit_panel and field.z - rib.z > .07, (rib, field)
    print("Verified 31 m height, octagonal shaft and observation room, recessed strip and eight soffit ribs.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 660
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.36, .52, .75, 1)
    background.inputs["Strength"].default_value = .66
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.1
    sun.data.angle = .15
    sun.rotation_euler = Vector((.38, .69, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("approach", (9, -35, 1.65), (0, 0, 14.5), 38),
        ("observation-soffit", (14, -19, 9.5), (0, 0, 23.35), 70),
    ):
        camera.data.lens = lens
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    export()
    if "--review" in sys.argv:
        review()
