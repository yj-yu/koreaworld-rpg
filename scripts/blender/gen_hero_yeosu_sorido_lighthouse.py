"""Build the Sorido tower exterior. Blender -Y is the GLB +Z entrance axis."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ASSET = "yeosu-sorido-lighthouse"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 9.2


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color[:3], 1)
    shader.inputs["Alpha"].default_value = color[3] if len(color) == 4 else 1
    shader.inputs["Roughness"].default_value = roughness
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    return obj


def rings(name, profile, sides, mat, closed=True):
    vertices = [
        (radius * cos(angle), radius * sin(angle), height)
        for radius, height in profile
        for angle in [-2 * pi / 3 + 2 * pi * j / sides for j in range(sides)]
    ]
    faces = [
        (row * sides + j, row * sides + (j + 1) % sides,
         (row + 1) * sides + (j + 1) % sides, (row + 1) * sides + j)
        for row in range(len(profile) - 1) for j in range(sides)
    ]
    if closed:
        faces += [tuple(reversed(range(sides))),
                  tuple(range(len(vertices) - sides, len(vertices)))]
    obj = mesh(name, vertices, faces, mat)
    if sides > 6:
        for polygon in list(obj.data.polygons)[:sides * (len(profile) - 1)]:
            polygon.use_smooth = True
    return obj


def box(name, center, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    obj.data.materials.append(mat)
    return obj


def rod(name, start, end, radius, mat):
    axis = Vector(end) - Vector(start)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=axis.length,
                                        location=(Vector(start) + Vector(end)) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(mat)


def build():
    white = material("Warm white concrete", (.78, .77, .70), .88)
    cap = material("Painted white coping", (.85, .85, .79), .62)
    metal = material("Gallery and lantern metal", (.31, .35, .34), .39)
    glass = material("Lantern glazing", (.50, .68, .74, .28), .18)
    dark = material("Door and window depth", (.19, .22, .21), .73)

    # Shallow horizontal reveals catch the light on the painted hexagonal shaft.
    shaft = [(1.94, 0), (1.94, .10)]
    for height in (.56, 1.16, 1.76, 2.36, 2.96, 3.56, 4.16, 4.76, 5.36):
        radius = 1.94 - .025 * height / 5.6
        shaft += [(radius, height - .008), (radius - .007, height),
                  (radius, height + .008)]
    shaft += [(1.915, 5.60), (2.04, 5.71), (2.04, 5.80),
              (2.27, 5.92), (2.27, 6.21)]
    rings("Six sided shaft and corbelled gallery", shaft, 6, white)
    rings("Gallery coping", [(2.27, 6.21), (2.27, 6.28)], 6, cap)

    # Two square piers carry the projecting gable with a shadowed entry behind.
    for x in (-.69, .69):
        box("Entrance pier", (x, -1.96, .84), (.37, .61, 1.68), white)
    box("Entrance threshold", (0, -1.97, .045), (1.77, .63, .09), cap)
    box("Recessed door", (0, -1.70, .865), (1.07, .08, 1.59), dark)
    box("Porch cornice", (0, -1.98, 1.70), (1.86, .68, .13), cap)
    gable = [(-.90, 1.76), (.90, 1.76), (.90, 2.21),
             (.84, 2.19), (0, 2.53), (-.84, 2.19), (-.90, 2.21)]
    mesh("Entrance pediment",
         [(x, y, z) for y in (-2.30, -1.57) for x, z in gable],
         [tuple(range(7)), tuple(reversed(range(7, 14)))]
         + [(j, j + 7, (j + 1) % 7 + 7, (j + 1) % 7) for j in range(7)], white)
    # Slight lift at the ends of the tile-like gable edge.
    rake = [(-.99, 2.235), (-.83, 2.23), (0, 2.575), (.83, 2.23), (.99, 2.235)]
    vertices = [(x, y, z + lift) for x, z in rake
                for y, lift in ((-2.34, -.038), (-2.34, .038),
                                (-1.57, .038), (-1.57, -.038))]
    mesh("Raised gable trim", vertices,
         [(0, 1, 2, 3), (19, 18, 17, 16)]
         + [(4 * row + j, 4 * (row + 1) + j,
             4 * (row + 1) + (j + 1) % 4, 4 * row + (j + 1) % 4)
            for row in range(4) for j in range(4)], cap)

    # Fanlight on the same facet as the entrance.
    spring, radius = 4.72, .32
    arc = [(radius * cos(i * pi / 12), -1.674, spring + radius * sin(i * pi / 12))
           for i in range(13)]
    mesh("Arched window", [(-radius, -1.674, 4.43), (radius, -1.674, 4.43), *arc],
         [tuple(range(15))], dark)
    frame = [(-radius, -1.681, 4.43), (radius, -1.681, 4.43), *arc,
             (-radius, -1.681, 4.43)]
    for start, end in zip(frame, frame[1:]):
        rod("Fanlight frame", start, end, .015, cap)
    rod("Fanlight transom", (-radius, -1.688, spring), (radius, -1.688, spring), .014, cap)
    rod("Window center bar", (0, -1.688, 4.43), (0, -1.688, spring + radius), .013, cap)
    for sign in (-1, 1):
        rod("Fanlight spoke", (0, -1.688, spring),
            (sign * radius * cos(pi / 4), -1.688, spring + radius * sin(pi / 4)), .011, cap)

    corners = [Vector((2.17 * cos(angle), 2.17 * sin(angle)))
               for angle in [-2 * pi / 3 + i * pi / 3 for i in range(6)]]
    for i, start in enumerate(corners):
        end = corners[(i + 1) % 6]
        rod("Gallery rail", (*start, 7.12), (*end, 7.12), .023, metal)
        for index in range(8):
            position = start.lerp(end, index / 8)
            rod("Gallery baluster", (*position, 6.28), (*position, 7.12),
                .019 if index == 0 else .012, metal)

    rings("Lantern base", [(1.02, 6.28), (1.02, 6.69), (.98, 6.75)], 48, cap)
    rings("Lantern glazing", [(.971, 6.73), (.971, 7.82)], 48, glass, closed=False)
    for i in range(12):
        angle = 2 * pi * i / 12
        x, y = .98 * cos(angle), .98 * sin(angle)
        rod("Lantern mullion", (x, y, 6.72), (x, y, 7.83), .021, cap)
    rings("Optic housing proxy", [(.30, 6.65), (.30, 7.06),
                                 (.39, 7.10), (.39, 7.45)], 32, metal)

    dome = [(1.02, 7.81), (1.07, 7.86), (1.03, 7.92)]
    dome += [(1.025 * cos(a), 7.92 + .77 * sin(a))
             for a in [i * pi / 24 for i in range(11)]]
    dome += [(.19, 8.69), (.18, 8.75), (.20, 8.80), (.20, 8.87),
             (.15, 8.93), (.075, 8.97)]
    rings("White lantern dome and ball", dome, 48, cap)
    rod("Finial pin", (0, 0, 8.96), (0, 0, HEIGHT), .017, metal)
    rod("Finial tip", (-.055, 0, 9.179), (.055, 0, 9.179), .014, metal)

    for y in (.32, .57):
        rod("Lantern access ladder stile", (1.03, y, 6.30), (1.03, y, 8.15), .018, cap)
    for index in range(9):
        height = 6.41 + .19 * index
        rod("Lantern access ladder rung", (1.03, .32, height),
            (1.03, .57, height), .014, cap)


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
    points = [obj.matrix_world @ vertex.co for obj in scene.objects
              if obj.type == "MESH" for vertex in obj.data.vertices]
    assert abs(min(point.z for point in points)) < .001
    assert abs(max(point.z for point in points) - HEIGHT) < .001

    # Sample all six planar faces at the shaft and projecting gallery.
    for height, radius in ((3.3, 1.925), (6.1, 2.27)):
        for face in range(6):
            angle = -pi / 2 + face * pi / 3
            normal = Vector((cos(angle), sin(angle), 0))
            hit, point, _, _, _, _ = scene.ray_cast(
                depsgraph, 5 * normal + Vector((0, 0, height)), -normal)
            assert hit and abs(point.dot(normal) - radius * cos(pi / 6)) < .015, point

    # Probe the projection of both piers, the setback and the sloping pediment.
    for x, height, depth in ((-.69, 1, -2.265), (.69, 1, -2.265), (0, 1, -1.74),
                             (0, 2.48, -2.30), (.60, 2.48, -1.672)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -5, height), (0, 1, 0))
        assert hit and abs(point.y - depth) < .02, (x, height, point)
    print("Reimport verified grade, 9.2 m height, twelve shaft and gallery face samples, and five entry probes.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 740
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Coastal light")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.30, .47, .68, 1)
    background.inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.2
    sun.data.angle = .15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 48
    scene.camera = camera
    for label, position, target in (
        ("approach", (12, -15, 2.0), (0, 0, 4.55)),
        ("reverse", (-16, 9, 2.2), (0, 0, 4.55)),
        ("entrance", (-3.6, -7.4, 1.76), (0, -1.62, 1.55)),
    ):
        if label == "reverse":
            sun.rotation_euler = Vector((.55, -.6, -1)).to_track_quat("-Z", "Y").to_euler()
        else:
            sun.rotation_euler = Vector((.45, .65, -1)).to_track_quat("-Z", "Y").to_euler()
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
