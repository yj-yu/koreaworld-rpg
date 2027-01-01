"""Build the former Sillim Station exterior in meters and export Y-up.

Run Blender with -- --review to render the reimported GLB and test geometry.
"""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "wonju-sillim-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def material(name, color, roughness=0.85, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def box(name, center, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def bar(name, start, end, width, mat):
    direction = Vector(end) - Vector(start)
    obj = box(name, (Vector(start) + Vector(end)) / 2,
              (width, width, direction.length), mat)
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()


def wedge(name, section, a, b, along_x, mat):
    def point(run, offset, height):
        return (run, offset, height) if along_x else (offset, -run, height)

    vertices = [point(run, offset, height) for run in (a, b)
                for offset, height in section]
    count = len(section)
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    faces.extend((i, (i + 1) % count, (i + 1) % count + count, i + count)
                 for i in range(count))
    return mesh(name, vertices, faces, mat)


def gable(name, a, b, edges, eave, peak, along_x, roof, trim, plaster):
    lo, hi = edges
    mid = (lo + hi) / 2
    # Closed roof boards make visible fascia depth at each verge.
    for side, edge in enumerate(edges):
        section = [(edge, eave - .13), (mid, peak - .13),
                   (mid, peak), (edge, eave)]
        if side:
            section.reverse()
        wedge(name + " roof slope", section, a, b, along_x, roof)
        for start, end in ((a - .01, a + .09), (b - .09, b + .01)):
            profile = [(offset, height - .065) for offset, height in section]
            wedge(name + " verge fascia", profile, start, end, along_x, trim)

    wedge(name + " gable infill",
          [(lo + .3, eave - .27), (hi - .3, eave - .27), (mid, peak - .14)],
          a + .29, b - .29, along_x, plaster)


def facade(name, left, right, y, height, openings, plaster, trim, glass):
    """Build a shallow reveal behind every opening in the long elevations."""
    base = .18
    sign = math.copysign(1, y)

    def panel(a, b, low, high):
        if high > low:
            box(name, ((a + b) / 2, y - sign * .12, (low + high) / 2),
                (b - a, .24, high - low), plaster)

    cursor = left
    for x, width, sill, lintel, divided in openings:
        a, b = x - width / 2, x + width / 2
        panel(cursor, a, base, height)
        panel(a, b, base, sill)
        panel(a, b, lintel, height)
        glazing = y - sign * .095
        box("Dark glazing", (x, glazing, (sill + lintel) / 2),
            (width, .045, lintel - sill), glass)
        for z in (sill + .03, lintel - .03):
            box("Frame rail", (x, y - sign * .055, z), (width, .085, .06), trim)
        if divided:
            box("Transom", (x, y - sign * .055, lintel - .37),
                (width, .085, .055), trim)
        stiles = (a + .03, x, b - .03) if divided else (a + .03, b - .03)
        for stile in stiles:
            box("Frame stile", (stile, y - sign * .052, (sill + lintel) / 2),
                (.06, .105, lintel - sill), trim)
        cursor = b
    panel(cursor, right, base, height)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plaster = material("Pale painted masonry", (.67, .58, .51))
    concrete = material("Concrete and stone", (.30, .26, .21))
    roof = material("Weathered brown roofing", (.22, .097, .073))
    trim = material("Light painted trim and steel", (.69, .67, .60), .53)
    glass = material("Dark green grey glazing", (.043, .089, .078), .31, .13)
    canopy = material("Oxide red lintel cover", (.31, .075, .036))
    blue = material("Plain blue plaque", (.025, .15, .33), .54)

    # Main footprint 14.2 x 6.0 m plus the 5.4 x 0.9 m entry projection.
    box("Main ground base", (0, -.45, .09), (14.2, 6, .18), concrete)
    box("Entry base", (4.4, 3, .09), (5.4, .9, .18), concrete)
    facade("Forecourt wall", -7.1, 1.7, 2.55, 2.88,
           [(-5.4, 1.02, .99, 2.34, True), (-2.6, 1.13, .92, 2.34, True),
            (-.75, 1.13, .92, 2.34, True)], plaster, trim, glass)
    facade("Projecting entry", 1.7, 7.1, 3.45, 3.22,
           [(2.27, .46, .65, 2.45, False), (4.4, 1.78, .26, 2.71, True),
            (6.45, .48, .65, 2.45, False)], plaster, trim, glass)
    facade("Platform wall", -7.1, 7.1, -3.45, 2.88,
           [(-5.8, 1.05, .86, 2.26, True), (-3.65, 1.02, .86, 2.26, True),
            (-1.7, .95, .86, 2.26, True), (.4, 1, .86, 2.26, True),
            (3.8, 1.35, .24, 2.45, True), (6, .78, .92, 2.33, False)],
           plaster, trim, glass)
    box("West end", (-6.98, -.45, 1.53), (.24, 5.52, 2.7), plaster)
    box("East end", (6.98, 0, 1.64), (.24, 6.42, 2.92), plaster)
    for y in (-1.75, -.52, .7, 1.94):
        box("End window frame", (7.105, y, 1.73), (.055, .60, 1.22), trim)
        box("End window glazing", (7.139, y, 1.73), (.018, .47, 1.07), glass)
    box("Entry return", (1.82, 3, 1.64), (.24, .42, 2.92), plaster)

    gable("Lengthwise gable", -7.43, 7.43, (-3.77, 2.91),
          2.99, 3.91, True, roof, trim, plaster)
    gable("Entry cross gable", -3.8, 2.61, (1.36, 7.44),
          3.30, 4.61, False, roof, trim, plaster)

    box("Entry landing", (4.38, 3.84, .13), (2.55, .72, .26), concrete)
    box("Entry step", (4.38, 4.31, .065), (2.55, .36, .13), concrete)
    wedge("Side access ramp", [(3.48, 0), (4.2, 0), (4.2, .26), (3.48, .26)],
          5.655, 5.74, True, concrete)
    mesh("Sloped concrete ramp",
         [(5.74, 3.48, 0), (9.22, 3.48, 0), (9.22, 4.2, 0),
          (5.74, 4.2, 0), (5.74, 3.48, .26), (5.74, 4.2, .26)],
         [(3, 2, 1, 0), (0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (4, 1, 2, 5)],
         concrete)
    for y in (3.51, 4.16):
        for height in (.52, .86):
            bar("Sloping ramp rail", (5.65, y, .26 + height),
                (9.18, y, height), .035, trim)
        for x in (5.70, 6.54, 7.42, 8.31, 9.14):
            z = .26 * (9.22 - x) / (9.22 - 5.65)
            bar("Ramp baluster", (x, y, z), (x, y, z + .86), .033, trim)

    box("Thin entrance hood", (4.4, 3.62, 2.94), (2.38, .56, .115), canopy)
    plaque = [(-.79, 0), (.79, 0)]
    plaque.extend((.79 * math.cos(i * math.pi / 14), .61 * math.sin(i * math.pi / 14))
                  for i in range(1, 14))
    wedge("Arched station plaque", [(x + 4.4, z + 3.30) for x, z in plaque],
          -3.551, -3.506, False, blue)

    # A low service addition is visible beyond the west end in the aerial views.
    box("Service addition base", (-8.41, -1.79, .08), (2.62, 2.95, .16), concrete)
    box("Service addition walls", (-8.41, -1.79, 1.21), (2.62, 2.95, 2.11), plaster)
    wedge("Service shed roof", [(-3.39, 2.28), (-.16, 2.45),
                               (-.16, 2.55), (-3.39, 2.38)],
          -9.88, -7.03, True, roof)

    # Put the forecourt on Blender -Y so the glTF front faces +Z.
    for obj in bpy.context.scene.objects:
        obj.location.y *= -1
        obj.scale.y *= -1
        obj.rotation_euler.x *= -1
        obj.rotation_euler.z *= -1
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Correct outward winding for closed generated profiles, then batch by material.
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for mat in (plaster, concrete, roof, trim, glass, canopy, blue):
        parts = [obj for obj in bpy.context.scene.objects if obj.data.materials[0] == mat]
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        bpy.context.object.name = mat.name
        bpy.context.object.select_set(False)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ vert.co for obj in scene.objects for vert in obj.data.vertices]
    lower = tuple(min(point[i] for point in points) for i in range(3))
    upper = tuple(max(point[i] for point in points) for i in range(3))
    print(f"Reimported Blender bounds {lower} to {upper}")
    assert abs(lower[2]) < 1e-5 and abs(upper[2] - 4.61) < 1e-5

    def down(x, y):
        hit, loc, _, _, obj, _ = scene.ray_cast(depsgraph, (x, -y, 7), (0, 0, -1))
        assert hit, (x, y)
        return loc.z, obj.name

    entry, _ = down(4.4, 3.65)
    west, _ = down(-4, -.43)
    assert 4.60 < entry < 4.63 and 3.89 < west < 3.93
    low, _ = down(8.7, 3.84)
    high, _ = down(6.1, 3.84)
    assert .02 < low < .06 and .21 < high < .26
    hood, obj = down(4.4, 3.87)
    assert 2.98 < hood < 3.01 and obj == "Oxide red lintel cover"
    print("Cross gable, main ridge, hood and two ramp elevations passed")

    box("Review ground", (0, 0, -.10), (200, 200, .18),
        material("Review gravel", (.23, .21, .17)))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.58, .67, .8, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = .43
    bpy.ops.object.light_add(type="SUN", rotation=(.55, -.37, -.62))
    bpy.context.object.data.energy = 2.5
    bpy.context.object.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("forecourt", (5, -22, 3.1), (0, -.4, 2.02), 31),
        ("platform", (-15, 21, 12), (0, 0, 1.75), 36),
        ("entry-detail", (9, -12.4, 3), (5.35, -3.55, 2), 36),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
