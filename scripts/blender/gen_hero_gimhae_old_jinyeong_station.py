"""Build the former Jinyeong station exterior in meters, trackside at Blender -Y."""
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gimhae-old-jinyeong-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

WALL = (.89, .90, .87)
BASE = (.52, .57, .59)
MINT = (.43, .71, .65)
FRAME = (.33, .62, .56)
GLASS = (.32, .40, .42)
ROOF = (.39, .23, .19)
EAVE = 3.48
MAIN_RIDGE = 5.54
CROSS_RIDGE = 6.05
POSTS = (-7.65, -4.05, -.45, 3.15, 6.75)


def build():
    vertices, faces, colors = [], [], []

    def prism(face, offset, color):
        start = len(vertices)
        count = len(face)
        vertices.extend(face)
        vertices.extend(tuple(Vector(p) + Vector(offset)) for p in face)
        front = tuple(range(start, start + count))
        back = tuple(range(start + count, start + 2 * count))
        faces.extend((front, back[::-1]))
        for i in range(count):
            j = (i + 1) % count
            faces.append((front[j], front[i], back[i], back[j]))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
              (0, 0, z0 - z1), color)

    def facade(start, end, openings):
        tangent = Vector(end) - Vector(start)
        width = tangent.length
        tangent.normalize()
        outward = Vector((tangent.y, -tangent.x, 0))

        def panel(left, right, low, high, color, lip=0, depth=.15):
            if right <= left or high <= low:
                return
            points = [tuple(Vector(start) + tangent * u + outward * lip + Vector((0, 0, z)))
                      for u, z in ((left, low), (right, low), (right, high), (left, high))]
            prism(points, -outward * depth, color)

        def plaster(left, right, low, high):
            panel(left, right, low, min(high, .57), BASE)
            panel(left, right, max(low, .57), high, WALL)

        cursor = 0
        for left, right, low, high, columns, rows in openings:
            plaster(cursor, left, 0, EAVE)
            plaster(left, right, 0, low)
            plaster(left, right, high, EAVE)
            panel(left, right, low, high, GLASS, -.09, .05)
            for i in range(columns + 1):
                u = left + (right - left) * i / columns
                panel(u - .026, u + .026, low, high, FRAME, .027, .14)
            for i in range(rows + 1):
                z = low + (high - low) * i / rows
                panel(left - .026, right + .026, max(0, z - .025), z + .025, FRAME, .025, .14)
            cursor = right
        plaster(cursor, width, 0, EAVE)

    def roof_plane(points, courses):
        if (Vector(points[1]) - Vector(points[0])).cross(
                Vector(points[2]) - Vector(points[0])).z < 0:
            winding = points[::-1]
        else:
            winding = points
        prism(winding, (0, 0, -.105), ROOF)
        # Low relief suggests the shingle courses.
        a, b, c, d = map(Vector, points)
        for index in range(1, courses + 1):
            t = index / (courses + 1)
            upper = a.lerp(d, t), b.lerp(c, t)
            lower = a.lerp(d, t + .012), b.lerp(c, t + .012)
            row = [tuple(p + Vector((0, 0, .009))) for p in (*upper, *lower[::-1])]
            if winding is not points:
                row.reverse()
            prism(row, (0, 0, -.009), (.40, .24, .20))

    def gable(center, half, low, high, start, end, across_x):
        def point(u, v, z):
            return (center + u, v, z) if across_x else (v, center + u, z)

        for sign in (-1, 1):
            edge = sign * half
            roof_plane([point(0, start, high), point(0, end, high),
                        point(edge, end, low), point(edge, start, low)], 14)
            for v in (start, end):
                p, q = Vector(point(0, v, high)), Vector(point(edge, v, low))
                # Board follows the rake of the gable and returns under the roof.
                trim = [tuple(r + Vector((0, 0, z))) for r, z in
                        ((p, 0), (q, 0), (q, -.18), (p, -.18))]
                inside = .067 if v == start else -.067
                if (Vector(trim[1]) - Vector(trim[0])).cross(
                        Vector(trim[2]) - Vector(trim[0])).dot(
                        Vector((0, inside, 0) if across_x else (inside, 0, 0))) > 0:
                    trim.reverse()
                prism(trim, (0, inside, 0) if across_x else (inside, 0, 0), MINT)

    def gable_wall(center, half, y, peak, front, ventilator=False):
        # Separate panels keep the high divided window visibly inside the gable.
        if ventilator:
            def top(x):
                return peak - (peak - EAVE) * abs(x) / half

            for start, end in ((-half, -.95), (.95, half)):
                outline = [(start, EAVE), (end, EAVE), (end, top(end)), (start, top(start))]
                prism([(center + x, y, z) for x, z in (outline if front else outline[::-1])],
                      (0, .13 if front else -.13, 0), WALL)
            for z0, z1, color in ((EAVE, 3.67, WALL), (3.67, 4.30, GLASS), (4.30, 5.18, WALL)):
                wall_back = y + (.13 if front else -.13)
                inset = y + (.025 if front else -.025) if color == GLASS else y
                box(center-.95, center+.95, min(inset, wall_back), max(inset, wall_back),
                    z0, z1, color)
            box(center-.95, center+.95, y-.08, y+.08, 3.66, 3.71, MINT)
            box(center-.95, center+.95, y-.08, y+.08, 4.27, 4.32, MINT)
            for dx in (-.95, -.475, 0, .475, .95):
                box(center+dx-.026, center+dx+.026, y-.08, y+.08, 3.67, 4.30, MINT)
            triangle_base = 5.18
            half = .95
        else:
            triangle_base = EAVE
        outline = [(center-half, y, triangle_base), (center+half, y, triangle_base),
                   (center, y, peak)]
        prism(outline if front else outline[::-1], (0, .13 if front else -.13, 0), WALL)

    def hood(x0, x1, wall, edge, high, low):
        roof_plane([(x0, wall, high), (x1, wall, high), (x1, edge, low),
                    (x0, edge, low)], 8)
        box(x0, x1, edge-.055, edge+.055, low-.13, low-.01, MINT)

    def brace(x, sign):
        y = -7.55
        outline = [(x, y-.045, 1.86), (x+sign*.58, y-.045, 2.54),
                   (x+sign*.49, y-.045, 2.54), (x, y-.045, 1.99)]
        prism(outline if sign > 0 else outline[::-1], (0, .09, 0), MINT)

    # The track elevation steps out at the cross gables. The plaza wall is straight.
    facade((-15.45, -4.65, 0), (15.45, -4.65, 0), [
        (1.15, 3.10, .77, 2.55, 2, 4), (5.2, 7.28, .70, 2.50, 3, 4),
        (8.30, 10.40, .70, 2.50, 3, 4), (13.0, 14.70, .04, 2.49, 2, 3),
        (15.15, 16.75, .72, 2.48, 2, 4), (17.30, 18.85, .72, 2.48, 2, 4),
        (19.45, 21.03, .72, 2.48, 2, 4), (22.45, 23.78, .04, 2.48, 1, 3),
        (25.05, 28.3, .77, 2.53, 4, 4)])
    facade((15.45, 4.65, 0), (-15.45, 4.65, 0), [
        (1.25, 4.25, .81, 2.59, 4, 5), (5.36, 8.62, .81, 2.59, 4, 5),
        (9.28, 11.12, .76, 2.56, 2, 4), (12.78, 14.30, .76, 2.56, 2, 4),
        (14.85, 16.65, .04, 2.54, 2, 2), (17.50, 19.36, .81, 2.60, 2, 5),
        (20.4, 25.63, .81, 2.60, 6, 5), (26.5, 28.65, .81, 2.60, 2, 5)])
    facade((-15.45, 4.65, 0), (-15.45, -4.65, 0), [])
    facade((15.45, -4.65, 0), (15.45, 4.65, 0), [])

    for x in (-15.45, 15.45):
        profile = [(x, -4.65, EAVE), (x, 4.65, EAVE), (x, 0, MAIN_RIDGE-.11)]
        prism(profile if x > 0 else profile[::-1], (-.13 if x > 0 else .13, 0, 0), WALL)
    gable(0, 5.04, EAVE+.10, MAIN_RIDGE, -15.82, 15.82, across_x=False)
    for y, spans in ((-5.04, ((-15.82, -3.66), (3.06, 8.37), (12.73, 15.82))),
                     (5.04, ((-15.82, -3.66), (3.06, 15.82)))):
        for left, right in spans:
            box(left, right, y-.035, y+.035, EAVE-.08, EAVE+.09, MINT)

    main_center = -.30
    gable(main_center, 3.36, EAVE+.13, CROSS_RIDGE, -5.49, 5.13, across_x=True)
    gable_wall(main_center, 3.17, -5.15, CROSS_RIDGE-.13, True, ventilator=True)
    gable_wall(main_center, 3.17, 5.045, CROSS_RIDGE-.13, False, ventilator=True)
    box(-3.47, 2.87, 4.64, 5.045, EAVE-.075, EAVE, WALL)
    facade((-3.47, -5.15, 0), (2.87, -5.15, 0), [
        (.18, 1.34, .73, 2.56, 2, 4), (1.63, 3.39, .04, 2.56, 2, 3),
        (3.77, 5.91, .73, 2.56, 3, 4)])
    facade((-3.47, -4.65, 0), (-3.47, -5.15, 0), [])
    facade((2.87, -5.15, 0), (2.87, -4.65, 0), [])
    gable(10.55, 2.18, EAVE+.09, 4.98, -5.28, -1.05, across_x=True)
    gable_wall(10.55, 2.00, -4.91, 4.84, True)
    facade((8.55, -4.91, 0), (12.55, -4.91, 0), [(.45, 3.50, .76, 2.53, 4, 4)])
    facade((8.55, -4.65, 0), (8.55, -4.91, 0), [])
    facade((12.55, -4.91, 0), (12.55, -4.65, 0), [])

    hood(-8.25, 8.18, -4.58, -7.65, 3.29, 2.68)
    for x in POSTS:
        box(x-.061, x+.061, -7.62, -7.48, 0, 2.62, FRAME)
        for sign in (-1, 1):
            brace(x, sign)
    hood(-2.0, 1.62, 4.63, 5.49, 2.93, 2.71)
    box(-1.34, .96, 4.64, 5.25, 0, .11, BASE)
    # Plain plaque blanks preserve the sign positions in the two cross gables.
    for y in (-5.15, 5.045):
        box(-.91, .31, y-.07, y+.07, 4.54, 4.94, (.95, .94, .88))

    mesh = bpy.data.meshes.new("Station exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    # Normalize winding on each closed solid before glTF export.
    editable = bmesh.new()
    editable.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.to_mesh(mesh)
    editable.free()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            finish.data[index].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Painted station finishes")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .85
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = finish.name
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    station = bpy.data.objects.new("Former Jinyeong station", mesh)
    bpy.context.collection.objects.link(station)
    bpy.context.view_layer.objects.active = station
    station.select_set(True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, expected_z in ((-.3, 0, CROSS_RIDGE), (-10, 0, MAIN_RIDGE),
                             (10.55, -5.1, 4.98), (0, -7.55, 2.70),
                             (0, 5.35, 2.75)):
        hit, position, *_ = scene.ray_cast(depsgraph, Vector((x, y, 8)), Vector((0, 0, -1)))
        assert hit and abs(position.z - expected_z) < .06, (x, y, position.z)
    for x in POSTS:
        for dx, z in ((0, .85), (-.29, 2.22), (.29, 2.22)):
            hit, position, *_ = scene.ray_cast(
                depsgraph, Vector((x+dx, -8.5, z)), Vector((0, 1, 0)))
            assert hit and abs(position.y + 7.57) < .07, (x, dx, z, position.y)
        hit, position, *_ = scene.ray_cast(
            depsgraph, Vector((x+.29, -8.5, .85)), Vector((0, 1, 0)))
        assert hit and position.y > -5.3, (x, position.y)
    print("GLB checks passed: three ridge heights, two canopy depths, ten braces and open space beside each of five posts.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 610
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.65, .72, .83, 1)
    background.inputs["Strength"].default_value = .7
    bpy.ops.object.light_add(type="SUN", location=(-7, -5, 12))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 1.75
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, width in (
        ("trackside", (-19, -31, 6.5), (0, -.6, 2.8), 37),
        ("plaza", (-10, 30, 8), (0, 0, 2.8), 37),
        ("canopy", (-10, -14, 2.2), (-2.6, -5.5, 2.15), 14),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = width
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, use_selection=True)
    if "--review" in sys.argv:
        review()
