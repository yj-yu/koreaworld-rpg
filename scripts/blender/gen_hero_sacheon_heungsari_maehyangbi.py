"""Original low-poly stone loft, with optional review of the exported GLB."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sacheon-heungsari-maehyangbi"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Approximate the exposed survey envelope. Blender -Y is the inscription approach.
WIDTH, DEPTH, HEIGHT = 1.40, 1.47, 1.39
# Counterclockwise plan landmarks, starting at the left shoulder of the front face.
PLAN = (
    (-.54, -.47), (-.34, -.67), (-.02, -.72), (.32, -.69),
    (.49, -.52), (.58, -.20), (.69, .21), (.58, .59),
    (.29, .71), (-.13, .73), (-.48, .61), (-.65, .38),
    (-.67, .02), (-.65, -.28),
)
SUBDIVISIONS = 14
RIM_COUNT = len(PLAN) * SUBDIVISIONS
FRACTURE = ((-.60, .79), (-.44, .81), (-.31, .84), (-.20, .82),
            (-.04, .87), (.11, .88), (.23, .93), (.35, .92), (.51, .87))


def fracture_height(x):
    for (left_x, left_z), (right_x, right_z) in zip(FRACTURE, FRACTURE[1:]):
        if x <= right_x:
            t = max(0, (x - left_x) / (right_x - left_x))
            return left_z + t * (right_z - left_z)
    return FRACTURE[-1][1]


def plan_point(index):
    section, offset = divmod(index, SUBDIVISIONS)
    t = offset / SUBDIVISIONS
    a, b, c, d = [Vector(PLAN[(section + i) % len(PLAN)]) for i in (-1, 0, 1, 2)]
    return .5 * (2 * b + (c - a) * t + (2*a - 5*b + 4*c - d) * t*t
                 + (d - a + 3*(b - c)) * t*t*t)


def side_point(plan, fraction, fracture_offset, inset):
    x, y = plan
    # Broader near grade, receding towards the rear of the crown.
    scale_x = .91 + .09 * math.sin(math.pi * fraction) - .17 * fraction**3
    scale_y = .91 + .09 * math.sin(math.pi * fraction) - .27 * fraction**2
    px = x * scale_x - .064 * fraction**2
    py = y * scale_y - .105 * fraction**2
    shoulder = 1.31 + .24 * px + .035 * math.sin(px * 9) + .035 * y
    seam = fracture_height(px)
    if fracture_offset is not None:
        z = seam + fracture_offset
    elif fraction <= .6:
        z = seam * fraction / .6
    else:
        z = seam + (shoulder - seam) * (fraction - .6) / .4
    p = Vector((px, py, z))
    radial = Vector((x, y, 0)).normalized()
    relief = .024 * noise(p * 5.5) + .011 * noise(p * 13) + .004 * noise(p * 43)
    # Leave the broad front relatively smooth, with a jagged incised fracture.
    front = max(0, min(1, (-y - .29) / .26))
    relief *= 1 - .36 * front
    # The right oblique exposes a long spalled strip next to the front face.
    if x > .35:
        spall_center = -.44 + .13 * fraction + .028 * math.sin(19 * fraction)
        spall = math.exp(-((y - spall_center) / .10)**2)
        relief -= .058 * spall * math.sin(math.pi * fraction)**.7
    if fracture_offset == 0:
        relief -= inset * front
    p += radial * relief
    return p


def build():
    rows = [(i * .57 / 34, None, 0) for i in range(35)]
    rows += [(.6 + offset * .25, offset, .011) for offset in (-.025, -.009, 0, .011, .024)]
    rows += [(.633 + i * .367 / 31, None, 0) for i in range(32)]
    plan = [plan_point(i) for i in range(RIM_COUNT)]
    vertices = [side_point(point, *row) for row in rows for point in plan]
    # Close the uneven crown with concentric loops. The rim rolls into the crown.
    crown = vertices[-RIM_COUNT:]
    center = Vector((.16, -.13, 1.375))
    for step in range(1, 12):
        t = step / 12
        for point in crown:
            p = point.lerp(center, t)
            p.z += .067 * math.sin(math.pi * t) + .012 * math.sin(math.pi * t) * noise(p * 18)
            vertices.append(p)
    top = len(vertices)
    vertices.append(center)
    bottom = len(vertices)
    vertices.append(Vector((0, 0, 0)))

    faces = []
    for start in range(0, top - RIM_COUNT, RIM_COUNT):
        for i in range(RIM_COUNT):
            j = (i + 1) % RIM_COUNT
            faces.append((start + i, start + j, start + j + RIM_COUNT, start + i + RIM_COUNT))
    for i in range(RIM_COUNT):
        j = (i + 1) % RIM_COUNT
        faces.extend(((top - RIM_COUNT + i, top - RIM_COUNT + j, top), (j, i, bottom)))

    mins = [min(v[axis] for v in vertices) for axis in range(3)]
    maxs = [max(v[axis] for v in vertices) for axis in range(3)]
    vertices = [tuple((v[a] - (mins[a] + maxs[a]) / 2) * dim / (maxs[a] - mins[a])
                      if a < 2 else v.z * HEIGHT / maxs[2]
                      for a, dim in enumerate((WIDTH, DEPTH, HEIGHT))) for v in vertices]

    mesh = bpy.data.meshes.new("Weathered monolith")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True

    material = bpy.data.materials.new("Weathered gray stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    layer = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for vertex in mesh.vertices:
        p = vertex.co
        weather = .88 + .29 * noise(p * 5) + .23 * noise(p * 29) + .17 * noise(p * 101)
        weather -= .14 * max(0, 1 - p.z * 4)
        warm = .025 * noise(p * 9)
        layer.data[vertex.index].color = (.33 * weather + warm, .32 * weather,
                                          .30 * weather - warm, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-WIDTH/2, WIDTH/2), (-DEPTH/2, DEPTH/2), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()
    # Right shoulder rises above the left in the survey's inscription elevation.
    def crown(x):
        hits = (scene.ray_cast(depsgraph, (x, y / 100, 2), (0, 0, -1))
                for y in range(-60, 50, 2))
        return max(point.z for hit, point, *_ in hits if hit)

    assert crown(.27) - crown(-.43) > .12
    # Find the narrow groove relative to the stone immediately above and below it.
    for x in (-.34, -.10, .13, .31):
        depths = []
        for mm in range(690, 940):
            hit, point, *_ = scene.ray_cast(depsgraph, (x, -2, mm / 1000), (0, 1, 0))
            assert hit
            depths.append(-point.y)
        assert max(min(depths[i-17], depths[i+17]) - depths[i]
                   for i in range(17, len(depths)-17)) > .005
    print("Reimport passed: centered ground contact, survey envelope, rising crown and four fracture sections.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.46, .49, .53, 1)
    sky.inputs["Strength"].default_value = .44
    bpy.ops.object.light_add(type="AREA", location=(-2.3, -2.6, 3.8))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, .65)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 235
    light.data.size = 1.5
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    views = (
        ("front", (0, -5, .71), (0, 0, .71), 1.77, (720, 720)),
        ("right-oblique", (3.2, -4.8, 1.6), (0, 0, .68), 1.98, (760, 720)),
    )
    for label, location, target, scale, resolution in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    if "--review" in sys.argv:
        review()
