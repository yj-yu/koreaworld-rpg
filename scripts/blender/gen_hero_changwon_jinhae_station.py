"""Build Jinhae Station. Pass -- --review to check and render the exported GLB."""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "changwon-jinhae-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
PLASTER = (.71, .69, .64)
BASE = (.28, .27, .25)
WOOD = (.37, .20, .083)
TRIM = (.135, .084, .056)
ROOF = (.078, .091, .105)
GLASS = (.052, .076, .081)
SHADOW = (.035, .029, .023)
COLOR_ATTRIBUTE = "Station colors"


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    points, faces, colors = [], [], []

    def prism(outline, start, end, axis, tint):
        """Extrude a closed section along Blender X or Y."""
        first = len(points)
        count = len(outline)
        for depth in (start, end):
            for u, z in outline:
                points.append((u, depth, z) if axis == "y" else (depth, u, z))
                colors.append((*tint, 1))
        faces.append(tuple(range(first, first + count)))
        faces.append(tuple(range(first + count, first + 2 * count)))
        for i in range(count):
            j = (i + 1) % count
            faces.append((first + i, first + j, first + count + j, first + count + i))

    def box(x0, x1, y0, y1, z0, z1, tint):
        prism(((x0, z0), (x1, z0), (x1, z1), (x0, z1)), y0, y1, "y", tint)

    def gable(center, half, eave, ridge, start, end, axis, tint):
        prism(((center - half, eave), (center + half, eave), (center, ridge)),
              start, end, axis, tint)

    def roof(center, half, eave, ridge, start, end, axis):
        prism(((center-half, eave-.19), (center, ridge-.19), (center+half, eave-.19),
               (center+half, eave), (center, ridge), (center-half, eave)),
              start, end, axis, ROOF)

    def window(x, y, side, width, bottom, top, columns=2, rows=4):
        left, right = x-width/2, x+width/2
        inside, outside = sorted((y, y + side*.075))
        box(left, right, inside, outside, bottom, top, GLASS)
        inside, outside = sorted((y, y + side*.12))
        for i in range(columns + 1):
            post = left + i*width/columns
            box(post-.037, post+.037, inside, outside, bottom, top, WOOD)
        inside, outside = sorted((y, y + side*.127))
        for i in range(rows + 1):
            rail = bottom + i*(top-bottom)/rows
            box(left, right, inside, outside, rail-.037, rail+.037, WOOD)
        inside, outside = sorted((y, y + side*.19))
        box(left-.09, right+.09, inside, outside, bottom-.085, bottom-.025, WOOD)

    def awning(x, half, wall, depth, height, brackets):
        edge = wall-depth
        box(x-half, x+half, edge, wall+.04, height, height+.16, WOOD)
        box(x-half-.04, x+half+.04, edge-.045, wall+.05, height+.16, height+.215, ROOF)
        for offset in brackets:
            center = x + offset
            box(center-.07, center+.07, wall-.15, wall+.04, height-1.04, height, WOOD)
            prism(((wall-.10, height-.96), (wall-.10, height-.78),
                   (edge+.18, height), (edge+.02, height)),
                  center-.065, center+.065, "x", WOOD)
            box(center-.045, center+.045, wall-depth*.54, wall-depth*.54+.09,
                height-.47, height, WOOD)

    # The building front faces local +Z after Blender's Y-up export.
    left, right, front, back = -14.05, 14.05, -4.25, 4.25
    entry, bay = 5.25, 4.05
    face = -5.28
    box(left, right, front, back, 0, .16, BASE)
    box(entry-bay, entry+bay, face, front, 0, .16, BASE)
    box(left, right, front, back, .16, 4.31, PLASTER)
    # The independent entry bay wall leaves a shallow shaded doorway reveal.
    opening = 1.30
    box(entry-bay, entry-opening, face, front, .16, 4.32, PLASTER)
    box(entry+opening, entry+bay, face, front, .16, 4.32, PLASTER)
    box(entry-opening, entry+opening, face, front, 3.04, 4.32, PLASTER)
    box(entry-opening, entry+opening, face+.31, face+.35, .17, 3.04, SHADOW)
    # Keep the gray skirt band clear of the open doorway.
    faces_at_grade = ((left, entry-bay, front), (entry+bay, right, front),
                      (entry-bay, entry-opening, face-.032),
                      (entry+opening, entry+bay, face-.032))
    for x0, x1, y in faces_at_grade:
        box(x0, x1, y-.024, y+.005, 1.08, 1.25, BASE)
    box(left, right, back, back+.024, 1.08, 1.25, BASE)
    box(left-.024, left, front, back, 1.08, 1.25, BASE)
    box(right, right+.024, front, back, 1.08, 1.25, BASE)

    gable(0, 4.25, 4.24, 8.10, left, right, "x", PLASTER)
    roof(0, 4.88, 4.36, 8.44, -14.62, 14.62, "x")

    # Cross gables meet the main ridge with matching slope at the valley.
    for start, end in ((face, 0), (0, back+.10)):
        gable(entry, bay, 4.32, 8.06, start, end, "y", PLASTER)
    roof(entry, 4.51, 4.48, 8.69, face-.52, back+.54, "y")
    # Horizontal timber courses in the upper part of the forecourt gable.
    for i in range(12):
        z = 5.91 + i*.174
        span = bay*(8.06-z-.10)/(8.06-4.32)
        box(entry-span, entry+span, face-.046, face-.008, z, z+.16,
            tuple(value*(.89+.035*(i % 4)) for value in WOOD))
    window(entry, face-.048, -1, .36, 5.36, 6.38, 1, 5)

    # Two pairs of short, clipped-head dormers sit below the ridge.
    for side in (-1, 1):
        outer, inner = side*3.29, side*1.60
        start, end = sorted((outer, inner))
        for x in (-8.45, -2.91):
            section = ((x-.94, 5.50), (x+.94, 5.50), (x+.58, 6.43),
                       (x+.28, 6.70), (x-.28, 6.70), (x-.58, 6.43))
            prism(section, start, end, "y", TRIM)
            start_face, end_face = sorted((outer, outer+side*.04))
            plate = ((x-.73, 5.71), (x+.73, 5.71), (x+.44, 6.35),
                     (x+.23, 6.53), (x-.23, 6.53), (x-.44, 6.35))
            prism(plate, start_face, end_face, "y", PLASTER)
            window(x, outer+side*.044, side, .60, 5.84, 6.29, 2, 3)

    for x, y, bottom, top in ((-5.45, .95, 7.05, 9.22), (13.64, .06, .16, 9.32)):
        box(x-.50, x+.50, y-.58, y+.58, bottom, top-.24, PLASTER)
        box(x-.57, x+.57, y-.64, y+.64, top-.24, top-.10, PLASTER)
        box(x-.61, x+.61, y-.67, y+.67, top-.10, top, ROOF)

    for x, width in ((-8.2, 1.42), (-4.50, 2.28), (11.47, 1.50)):
        window(x, front, -1, width, 1.26, 3.65, 4 if width > 2 else 2)
    for x in (entry-2.18, entry+2.18):
        window(x, face, -1, 1.12, 1.26, 3.36)
    for x in (-10.8, -6.0, -1.9, 2.7, 7.8, 11.3):
        window(x, back, 1, 1.42, 1.26, 3.59)
    for y in (-2.4, 2.4):
        for x, side in ((left, -1), (right, 1)):
            start, end = sorted((x, x+side*.086))
            prism(((y-.61, 1.28), (y+.61, 1.28), (y+.61, 3.56), (y-.61, 3.56)),
                  start, end, "x", WOOD)
            start, end = sorted((x+side*.086, x+side*.12))
            for shift in (-.25, .25):
                prism(((y+shift-.21, 1.38), (y+shift+.21, 1.38),
                       (y+shift+.21, 3.45), (y+shift-.21, 3.45)), start, end, "x", GLASS)

    box(-11.46, -9.86, front-.09, front, .16, 2.77, WOOD)
    for x in (-11.34, -10.92, -10.46, -10.04):
        box(x, x+.035, front-.104, front-.09, .23, 2.66, TRIM)
    for x in (entry-opening, entry+opening):
        box(x-.062, x+.062, face-.11, face+.025, .16, 3.45, WOOD)
    window(entry, face, -1, 2.60, 3.04, 3.51, 6, 1)
    awning(entry, 3.77, face, 1.37, 3.66, (-1.49, 1.49))
    awning(-10.65, 2.13, front, .91, 3.02, (-1.25, 1.25))

    for x in (-13.34, -.76, 12.92):
        box(x-.046, x+.046, front-.144, front-.042, .18, 3.53, TRIM)
        prism(((front-.144, 3.51), (front-.046, 3.51),
               (-4.765, 4.15), (-4.864, 4.15)), x-.046, x+.046, "x", TRIM)

    # Open passage shelter beside the chimney end. The archival close-up
    # shows a shallow ridge with paired knee braces at the timber posts.
    roof(.04, 2.60, 2.91, 3.57, right-.02, 22.09, "x")
    for x in (14.32, 17.82, 21.53):
        box(x-.10, x+.10, -2.27, 2.35, 2.71, 2.89, WOOD)
        for y in (-2.23, 2.31):
            box(x-.12, x+.12, y-.115, y+.115, 0, 2.84, WOOD)
            for direction in ((-1, 1) if x < 21 else (-1,)):
                prism(((x, 2.13), (x, 2.36), (x+direction*.59, 2.78),
                       (x+direction*.80, 2.78)), y-.068, y+.068, "y", WOOD)
    for y in (-2.23, 2.31):
        box(right, 21.88, y-.10, y+.10, 2.75, 2.92, WOOD)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name=COLOR_ATTRIBUTE, type="BYTE_COLOR", domain="POINT")
    for entry, tint in zip(color.data, colors, strict=True):
        entry.color = tint
    editable = bmesh.new()
    editable.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.to_mesh(mesh)
    editable.free()

    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    material = bpy.data.materials.new("station finishes")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .84
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = COLOR_ATTRIBUTE
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_vertex_color="NAME", export_vertex_color_name=COLOR_ATTRIBUTE)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    assert model.data.color_attributes.active_color is not None
    points = [model.matrix_world @ v.co for v in model.data.vertices]
    for axis, lo, hi in ((0, -14.62, 22.09), (1, -6.695, 4.88), (2, 0, 9.32)):
        assert math.isclose(min(v[axis] for v in points), lo, abs_tol=.002)
        assert math.isclose(max(v[axis] for v in points), hi, abs_tol=.002)
    graph = bpy.context.evaluated_depsgraph_get()

    def roof_height(x, y):
        hit, point, *_ = scene.ray_cast(graph, (x, y, 12), (0, 0, -1))
        assert hit, (x, y)
        return point.z

    assert math.isclose(roof_height(-11, 0), 8.44, abs_tol=.002)
    assert math.isclose(roof_height(5.25, -4.5), 8.69, abs_tol=.002)
    for side in (-1, 1):
        for x in (-8.45, -2.91):
            assert math.isclose(roof_height(x, side*3.06), 6.70, abs_tol=.002)
        assert roof_height(-10, side*3.06) < 6.1

    def front_hit(x, z):
        hit, point, *_ = scene.ray_cast(graph, (x, -10, z), (0, 1, 0))
        assert hit, (x, z)
        return point.y

    assert math.isclose(front_hit(5.25, 2.1), -4.97, abs_tol=.002)
    for x in (5.25-1.49, 5.25+1.49):
        assert -6.5 < front_hit(x, 3.25) < -5.50
    print("Reimport verified grade, bounds, two ridge heights, four dormers, door recess and both canopy braces.")

    bpy.ops.mesh.primitive_plane_add(size=500, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review ground")
    ground.diffuse_color = (.29, .27, .235, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.63, .72, .84, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .38
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.42, .64, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.5, .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1040, 620
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("forecourt", (19.5, -38, 4.2), (3.5, 0, 4.1), 34),
        ("entry-braces", (12, -16, 1.8), (5.0, -5.4, 3.9), 45),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
