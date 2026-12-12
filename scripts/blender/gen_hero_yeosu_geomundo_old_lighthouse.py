"""Build the preserved 1905 Geomundo tower in meters, with entry toward GLB +Z."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeosu-geomundo-old-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 6.4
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


def revolve(name, profile, mat, start=0, sweep=2 * pi, capped=True):
    # A partial sweep is used for the curved service hatch.
    full_circle = sweep == 2 * pi
    sides = SEGMENTS if full_circle else 12
    samples = sides if full_circle else sides + 1
    vertices = [
        (radius * cos(start + sweep * j / sides),
         radius * sin(start + sweep * j / sides), z)
        for radius, z in profile for j in range(samples)
    ]
    faces = [
        (ring * samples + j, ring * samples + (j + 1) % samples,
         (ring + 1) * samples + (j + 1) % samples, (ring + 1) * samples + j)
        for ring in range(len(profile) - 1) for j in range(sides)
    ]
    if capped:
        faces.extend((tuple(reversed(range(samples))),
                      tuple(range(len(vertices) - samples, len(vertices)))))
    obj = mesh(name, vertices, faces, mat)
    for polygon in list(obj.data.polygons)[:sides * (len(profile) - 1)]:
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


def build():
    masonry = material("Painted masonry", (.79, .78, .73, 1), .88)
    metal = material("Painted metal", (.65, .67, .64, 1), .45)
    recess = material("Shadowed door and lining", (.17, .19, .18, 1), .76)
    glass = material("Lantern glazing", (.51, .65, .72, .22), .19)
    revolve("Lower drum and shoulder courses",
            [(1.43, 0), (1.43, .12), (1.35, .17), (1.33, 1.78),
             (1.37, 1.84), (1.48, 1.90), (1.53, 1.96), (1.53, 2.10)],
            masonry)
    revolve("Upper drum and projecting gallery slab",
            [(1.12, 2.10), (1.09, 3.47), (1.14, 3.51), (1.28, 3.56),
             (1.31, 3.61), (1.31, 3.67)], masonry)

    # The square porch stands proud of the round drum beneath a shallow pediment.
    for x in (-.65, .65):
        box("Porch pier", (x, -1.57, .86), (.23, .62, 1.48), masonry)
    box("Threshold", (0, -1.57, .06), (1.57, .68, .12), masonry)
    box("Recessed entry leaf", (0, -1.365, .86), (1.12, .08, 1.49), recess)
    mesh("Shallow porch pediment",
         [(x, y, z) for y in (-1.94, -1.23)
          for x, z in ((-.79, 1.60), (.79, 1.60), (.79, 1.77),
                       (0, 1.94), (-.79, 1.77))],
         [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)]
         + [(j, j + 5, (j + 1) % 5 + 5, (j + 1) % 5) for j in range(5)],
         masonry)

    revolve("Curved upper hatch", [(1.126, 2.13), (1.103, 3.42)],
            metal, start=-pi / 2 - .34, sweep=.66, capped=False)
    for z in (2.36, 3.17):
        box("Hatch hinge", (.335, -1.081, z), (.075, .047, .037), metal)

    revolve("Lantern glazing", [(.965, 3.68), (.965, 4.92)], glass, capped=False)
    revolve("Lantern sill", [(.99, 3.67), (.99, 3.72)], metal)
    # The rail uses a hollow, round section with no disc across the lantern.
    revolve("Gallery handrail",
            [(1.135, 4.085), (1.144, 4.077), (1.157, 4.085),
             (1.157, 4.105), (1.144, 4.113), (1.135, 4.105),
             (1.135, 4.085)], metal, capped=False)
    for index in range(12):
        angle = 2 * pi * index / 12
        x, y = cos(angle), sin(angle)
        rod("Lantern mullion", (.98 * x, .98 * y, 3.69),
            (.98 * x, .98 * y, 4.95), .021, metal)
        rod("Rail stanchion", (1.144 * x, 1.144 * y, 3.67),
            (1.144 * x, 1.144 * y, 4.10), .013, metal)
        if index % 2 == 0:
            rod("Gallery knee", (1.095 * x, 1.095 * y, 3.43),
                (1.245 * x, 1.245 * y, 3.60), .030, metal)
    revolve("Lantern interior pedestal", [(.28, 3.67), (.23, 3.87), (.24, 4.13)], recess)
    rod("Exhibit optic housing", (0, .19, 4.18), (0, -.29, 4.18), .28, recess, 24)
    rod("Exhibit optic rim", (0, -.29, 4.18), (0, -.31, 4.18), .23, metal, 24)
    rod("Exhibit optic face", (0, -.313, 4.18), (0, -.339, 4.18), .205, glass, 24)

    dome = [(1.07, 4.92), (1.10, 4.965), (1.07, 5.025)]
    dome += [(1.025 * cos(a), 5.025 + .94 * sin(a))
             for a in [index * pi / 24 for index in range(11)]]
    dome += [(.18, 5.99), (.15, 6.04), (.16, 6.11), (.18, 6.17),
             (.16, 6.24), (.09, 6.30), (.025, 6.32)]
    revolve("Lantern dome and finial", dome, metal)
    rod("Finial tip", (0, 0, 6.31), (0, 0, HEIGHT), .013, metal)

    for x in (.40, .64):
        rod("Exterior ladder stile", (x, -1.025, 2.10),
            (x, -1.035, 5.04), .017, metal)
    for index in range(13):
        z = 2.20 + .218 * index
        rod("Exterior ladder rung", (.40, -1.027, z), (.64, -1.027, z), .013, metal)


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
    points = [obj.matrix_world @ vertex.co for obj in scene.objects
              if obj.type == "MESH" for vertex in obj.data.vertices]
    assert abs(min(point.z for point in points)) < .001
    assert abs(max(point.z for point in points) - HEIGHT) < .001

    # Side rays clear the entry and ladder to measure the two drum radii and slab.
    for z, radius in ((1.0, 1.34), (2.8, 1.105), (3.64, 1.31)):
        hit, point, *_ = scene.ray_cast(depsgraph, (3, 0, z), (-1, 0, 0))
        assert hit and abs(point.x - radius) < .012, (z, point)
    # Centerline sees the door behind the outer face of both porch piers.
    for x, front_y in ((-.65, -1.88), (0, -1.405), (.65, -1.88)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -4, 1.1), (0, 1, 0))
        assert hit and abs(point.y - front_y) < .004, (x, point)
    # The narrow open gallery has a rail outside the glazing with clear space below it.
    for z, distance in ((3.97, .965), (4.095, 1.157)):
        direction = Vector((cos(pi / 12), sin(pi / 12), 0))
        hit, point, *_ = scene.ray_cast(
            depsgraph, 3 * direction + Vector((0, 0, z)), -direction)
        assert hit and abs(point.xy.length - distance) < .01, (z, point)
    print("Reimport checks passed for the height, drum and gallery profile, recessed entry and rail clearance.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 580
    scene.render.resolution_y = 740
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Coastal daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.24, .36, .55, 1)
    background.inputs["Strength"].default_value = .60
    bpy.ops.object.light_add(type="SUN", location=(-5, -5, 8))
    bpy.context.object.rotation_euler = Vector((.55, .4, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 50
    scene.camera = camera
    for label, position, target in (
        ("approach", (4.8, -11.5, 2.1), (0, 0, 3.27)),
        ("lantern-detail", (-3.5, -6.6, 3.0), (0, 0, 4.56)),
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
