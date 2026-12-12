"""Build and review the Sintan-ri station exterior, with the forecourt at local +Z in glTF."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeoncheon-sintanri-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
BRICK = (.29, .068, .046)
MORTAR = (.205, .068, .053)
BASE = (.32, .29, .23)
BLUE = (.035, .26, .54)
METAL = (.40, .47, .46)
GLASS = (.087, .14, .155)
ROOF = (.083, .091, .084)
EAVE = 3.25
RIDGE = 4.85
GABLE_X = -2.4


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, colors = [], [], []

    def prism(outline, offset, color):
        start = len(vertices)
        count = len(outline)
        vertices.extend(outline)
        vertices.extend(tuple(Vector(point) + Vector(offset)) for point in outline)
        front = list(range(start, start + count))
        back = [index + count for index in front]
        if (Vector(outline[1]) - Vector(outline[0])).cross(
                Vector(outline[2]) - Vector(outline[0])).dot(Vector(offset)) > 0:
            front.reverse()
            back.reverse()
        faces.extend((front, back[::-1]))
        for index in range(count):
            following = (index + 1) % count
            faces.append((front[following], front[index], back[index], back[following]))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
              (0, 0, z0 - z1), color)

    def facade(start, end, openings, band):
        origin = Vector(start)
        edge = Vector(end) - origin
        tangent = edge.normalized()
        outward = Vector((tangent.y, -tangent.x, 0))

        def panel(left, right, low, high, color, lip=0, depth=.20):
            if right <= left or high <= low:
                return
            outline = [tuple(origin + u * tangent + lip * outward + Vector((0, 0, z)))
                       for u, z in ((left, low), (right, low), (right, high), (left, high))]
            prism(outline, -depth * outward, color)

        def masonry(left, right, low, high):
            panel(left, right, low, min(high, .44), BASE)
            panel(left, right, max(low, .44), high, MORTAR)
            for row in range(26):
                bottom = .44 + .106 * row
                top = bottom + .096
                shade = .96 + .02 * (row % 5)
                panel(left, right, max(low, bottom), min(high, top),
                      tuple(shade * value for value in BRICK), .008, .012)
            if band:
                panel(left, right, max(low, .93), min(high, 1.21), BLUE, .02, .022)

        cursor = 0
        for left, right, low, high, panes in openings:
            masonry(cursor, left, 0, EAVE)
            masonry(left, right, 0, low)
            masonry(left, right, high, EAVE)
            panel(left, right, low, high, GLASS, -.12, .04)
            for i in range(panes + 1):
                center = left + i * (right - left) / panes
                panel(center - .026, center + .026, low, high, METAL, .012, .15)
            for z in (low + .036, high - .31, high - .03):
                panel(left, right, z - .023, z + .023, METAL, .016, .15)
            cursor = right
        masonry(cursor, edge.length, 0, EAVE)

    front, back = -3.7, 3.05
    left, right = -17.1, 17.1
    facade((left, front, 0), (right, front, 0), [
        (2.1, 3.7, 1.05, 2.37, 2), (8.7, 10.5, 1.05, 2.39, 2),
        (13.75, 15.65, .08, 2.63, 2), (18.25, 20.08, 1.03, 2.39, 2),
        (22.0, 23.05, .08, 2.46, 1), (24.1, 25.62, 1.02, 2.37, 2),
        (27.7, 29.2, 1.02, 2.37, 2), (30.6, 31.45, .08, 2.38, 1),
        (32.1, 33.30, 1.02, 2.35, 2),
    ], True)
    facade((right, back, 0), (left, back, 0), [
        (3.2, 5.2, .95, 2.38, 2), (9.5, 11.55, .95, 2.38, 2),
        (14.2, 16.25, .95, 2.38, 2), (18.52, 20.48, .08, 2.62, 2),
        (21.0, 22.8, .95, 2.38, 2), (27.1, 29.1, .95, 2.38, 2),
    ], False)
    facade((right, front, 0), (right, back, 0), [(2.38, 4.40, 1.03, 2.39, 2)], False)
    facade((left, back, 0), (left, front, 0), [(2.28, 4.40, 1.03, 2.39, 2)], False)
    box(left, right, -3.82, 4.4, 0, .08, BASE)
    box(GABLE_X - 1.28, GABLE_X + 1.28, -4.03, -3.82, 0, .06, BASE)

    rafter_low = 3.36
    ridge_y = -.29
    for edge, fascia in ((-4.32, -.06), (4.95, .06)):
        prism([(-17.38, ridge_y, RIDGE), (17.38, ridge_y, RIDGE),
               (17.38, edge, rafter_low), (-17.38, edge, rafter_low)],
              (0, 0, -.12), ROOF)
        box(-17.38, 17.38, min(edge, edge + fascia), max(edge, edge + fascia),
            rafter_low - .17, rafter_low, BLUE)
    for x, dx in ((left, .20), (right, -.20)):
        prism([(x, front, EAVE), (x, back, EAVE), (x, ridge_y, RIDGE - .15)],
              (dx, 0, 0), BRICK)

    # The opposed entrance gables rise out of the main roof slopes.
    for face, end, wall, plaque in ((-4.04, -4.41, front, BLUE), (4.70, 5.02, back, (.08, .24, .18))):
        peak = 5.16
        prism([(GABLE_X - 3.60, face, 3.42), (GABLE_X + 3.60, face, 3.42),
               (GABLE_X, face, peak - .08)], (0, wall - face, 0), BRICK)
        for direction in (-1, 1):
            tip = GABLE_X + direction * 3.79
            prism([(GABLE_X, end, peak), (GABLE_X, ridge_y, peak),
                   (tip, ridge_y, 3.49), (tip, end, 3.49)], (0, 0, -.10), ROOF)
            prism([(GABLE_X, end, peak), (tip, end, 3.49),
                   (tip, end, 3.33), (GABLE_X, end, peak - .16)],
                  (0, .10 if end < 0 else -.10, 0), BLUE)
        plaque_edge = face + (-.06 if face < 0 else .06)
        box(GABLE_X - .96, GABLE_X + .96, min(face, plaque_edge), max(face, plaque_edge),
            3.90, 4.49, METAL)
        plaque_face = plaque_edge + (-.022 if face < 0 else .022)
        box(GABLE_X - .87, GABLE_X + .87, min(plaque_edge, plaque_face),
            max(plaque_edge, plaque_face), 3.97, 4.42, plaque)

    for x in (-14.8, -10.6, -6.5, -3.67, 1.7, 5.8, 9.9, 14.0):
        box(x - .055, x + .055, 4.30, 4.41, .08, 3.26, (.093, .22, .25))
    box(-17.38, 17.38, 4.25, 4.46, 3.23, 3.47, (.091, .17, .19))

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    assert not mesh.validate()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    bpy.context.view_layer.objects.active = model
    model.select_set(True)
    vertex_color = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for corner in polygon.loop_indices:
            vertex_color.data[corner].color_srgb = (*color, 1)

    material = bpy.data.materials.new("Station surfaces")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .86
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = vertex_color.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model = next(obj for obj in scene.objects if obj.type == "MESH")
    positions = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate(((-17.38, 17.38), (-4.41, 5.02), (0, 5.16))):
        assert abs(min(point[axis] for point in positions) - low) < .0001
        assert abs(max(point[axis] for point in positions) - high) < .0001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, z, target_y in ((GABLE_X + .45, -8, 1.60, -3.58), (-3.67, 8, 1.60, 4.41),
                               (GABLE_X + .45, 8, 1.60, 2.93)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, z), (0, -1 if y > 0 else 1, 0))
        assert hit and abs(point.y - target_y) < .001, point

    print("Verified reimported envelope, recessed forecourt doors and separate trackside eave post.")
    bpy.ops.mesh.primitive_plane_add(size=180, location=(0, 0, -.003))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.24, .26, .24, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.69, .79, 1, 1)
    background.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.0
    sun.rotation_euler = Vector((.34, .70, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 600
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("forecourt", (-9, -44, 4.6), (0, 0, 2.3), 41),
        ("trackside-entry", (4, 26, 4.3), (GABLE_X, 3.3, 2.6), 17),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / f"audit/regional-landmarks/{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
