"""Build the historic Namchang station house, with Blender -Y toward the street."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "ulsan-old-namchang-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
WALL = (0.76, 0.75, 0.66)
BASE = (0.54, 0.57, 0.55)
BAND = (0.23, 0.30, 0.30)
ROOF = (0.25, 0.088, 0.071)
TRIM = (0.23, 0.29, 0.27)
FRAMES = (0.36, 0.068, 0.055)
GLASS = (0.038, 0.085, 0.083)
EAVE = 3.25
RIDGE = 5.18


def build():
    vertices, faces, colors = [], [], []

    def prism(outer, inner, color):
        start = len(vertices)
        count = len(outer)
        vertices.extend(outer + inner)
        front = tuple(range(start, start + count))
        back = tuple(range(start + count, start + count * 2))
        faces.extend((front, back[::-1]))
        for i in range(count):
            j = (i + 1) % count
            faces.append((front[j], front[i], back[i], back[j]))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        top = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        prism(top, [(x, y, z0) for x, y, _ in top], color)

    def elevation(origin, tangent, width, openings):
        direction = Vector(tangent)
        normal = Vector((direction.y, -direction.x, 0))

        def point(u, z, offset):
            return tuple(Vector(origin) + direction * u + normal * offset + Vector((0, 0, z)))

        def panel(a, b, low, high, color, offset=0, depth=0.12):
            if b <= a or high <= low:
                return
            outline = ((a, low), (b, low), (b, high), (a, high))
            inset = min(0.012, (b - a) / 4)
            inner = ((a + inset, low), (b - inset, low), (b - inset, high), (a + inset, high))
            prism([point(u, z, offset) for u, z in outline],
                  [point(u, z, offset - depth) for u, z in inner], color)

        def plaster(a, b, low, high):
            for z0, z1, color in ((0, 0.49, BASE), (0.49, 0.62, BAND), (0.62, EAVE, WALL)):
                panel(a, b, max(low, z0), min(high, z1), color)

        end = 0
        for a, b, low, high in openings:
            plaster(end, a, 0, EAVE)
            plaster(a, b, 0, low)
            plaster(a, b, high, EAVE)
            panel(a, b, low, high, GLASS, -0.092)
            for u in (a, b, (a + b) / 2):
                panel(u - 0.033, u + 0.033, low, high, FRAMES, 0.033, 0.15)
            for z in (low, high, high - 0.39):
                panel(a - 0.033, b + 0.033, z - 0.027, z + 0.027, FRAMES, 0.03, 0.15)
            end = b
        plaster(end, width, 0, EAVE)

    def gable(center, span, low, high, start, end, across_x, wall_inset):
        def point(u, v, z):
            return (center + u, v, z) if across_x else (v, center + u, z)

        half = span / 2
        profile = [(-half, low), (half, low), (0, high)]
        if not across_x:
            profile.reverse()
        prism([point(u, start + wall_inset, z) for u, z in profile],
              [point(u, end - wall_inset, z) for u, z in profile], WALL)

        for side in (-1, 1):
            edge = side * half
            outer = [point(0, start, high + 0.1), point(edge, start, low + 0.1),
                     point(edge, end, low + 0.1), point(0, end, high + 0.1)]
            if (side < 0) == across_x:
                outer.reverse()
            prism(outer, [(x, y, z - 0.14) for x, y, z in outer], ROOF)
            # Narrow raised shingle courses catch the light without a texture.
            for index in range(1, 17):
                a = index / 17
                b = a + 0.013
                z0 = high + 0.108 - (high - low) * a
                z1 = high + 0.108 - (high - low) * b
                row = [point(edge * a, start + (end-start)*0.014, z0),
                       point(edge * b, start + (end-start)*0.014, z1),
                       point(edge * b, end - (end-start)*0.014, z1),
                       point(edge * a, end - (end-start)*0.014, z0)]
                if (side < 0) == across_x:
                    row.reverse()
                prism(row, [(x, y, z - 0.018) for x, y, z in row], ROOF)

    # Main block and the two visibly unequal gabled elevations.
    elevation((-7, -3.38, 0), (1, 0, 0), 14, [
        (0.96, 2.28, 0.87, 2.56), (3.39, 5.06, 0.87, 2.61),
        (5.15, 6.68, 0.87, 2.61), (8.88, 11.15, 0.08, 2.61),
        (11.86, 13.18, 0.87, 2.52)])
    elevation((7, 3.38, 0), (-1, 0, 0), 14, [
        (1.13, 2.36, 0.82, 2.45), (3.75, 5.49, 0.08, 2.49),
        (6.06, 7.19, 0.78, 2.38), (11.88, 13.34, 0.83, 2.32)])
    elevation((-7, 3.38, 0), (0, -1, 0), 6.76,
              [(2.23, 3.58, 0.85, 2.44), (3.93, 5.29, 0.85, 2.44)])
    elevation((7, -3.38, 0), (0, 1, 0), 6.76, [(2.11, 3.63, 0.88, 2.45)])
    gable(0, 7.54, EAVE, RIDGE, -7.43, 7.43, across_x=False, wall_inset=0.43)
    gable(-1.08, 5.54, EAVE, 6.02, -3.86, 3.91, across_x=True, wall_inset=0.47)

    # The track-facing lower gable projects separately beyond the higher verge.
    box(-3.9, -0.38, 3.36, 4.56, 0, 0.49, BASE)
    box(-3.9, -0.38, 3.36, 4.56, 0.49, 0.62, BAND)
    box(-3.9, -0.38, 3.36, 4.56, 0.62, 3.11, WALL)
    box(-3.12, -1.07, 4.55, 4.62, 0.87, 2.57, FRAMES)
    for left, right in ((-3.03, -2.14), (-2.07, -1.16)):
        box(left, right, 4.61, 4.64, 0.96, 2.29, GLASS)
        box(left, right, 4.61, 4.64, 2.35, 2.50, GLASS)
    gable(-2.14, 4.02, 3.10, 4.98, 3.37, 4.85, across_x=True, wall_inset=0.29)
    box(-7.26, -3.93, 3.36, 4.13, 0, 3.02, WALL)
    box(-7.44, -3.90, 3.36, 4.32, 2.97, 3.14, TRIM)
    box(-6.73, -4.57, 4.10, 4.17, 0.86, 2.45, FRAMES)
    for left, right in ((-6.62, -5.73), (-5.65, -4.67)):
        box(left, right, 4.16, 4.19, 0.95, 2.34, GLASS)

    # Trackside waiting-room eave and the smaller street door hood.
    canopy = [(-0.30, 3.06, 3.62), (7.42, 3.06, 3.62),
              (7.42, 4.61, 2.99), (-0.30, 4.61, 2.99)]
    prism(canopy, [(x, y, z - 0.16) for x, y, z in canopy], ROOF)
    box(7.24, 7.34, 4.43, 4.54, 0, 2.79, TRIM)
    box(1.67, 4.70, -4.24, -3.31, 2.77, 2.88, TRIM)
    box(1.67, 4.70, -4.24, -3.31, 2.88, 2.96, ROOF)
    for x in (1.96, 4.39):
        brace = [(x - 0.045, -3.39, 2.43), (x - 0.045, -4.04, 2.77),
                 (x - 0.045, -3.90, 2.77), (x - 0.045, -3.39, 2.55)]
        prism(brace, [(x + 0.045, y, z) for _, y, z in brace], TRIM)

    # Round end-wall vent and plain backing under the street gable.
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.29, depth=0.055,
                                        location=(-7.02, 0, 4.51), rotation=(0, 1.5707963, 0))
    vent = bpy.context.object
    # Main gable fills the volume from the overhanging verge. Seat the vent
    # on its plaster above the end-wall windows.
    bpy.context.view_layer.update()
    for polygon in vent.data.polygons:
        faces.append(tuple(len(vertices) + v for v in polygon.vertices))
        colors.append(TRIM)
    vertices.extend(tuple(vent.matrix_world @ v.co) for v in vent.data.vertices)
    bpy.data.objects.remove(vent, do_unlink=True)
    box(-1.68, -0.48, -3.43, -3.38, 4.30, 5.02, BASE)

    mesh = bpy.data.meshes.new("station-exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            finish.data[index].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.88
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = finish.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    station = bpy.data.objects.new("station-house", mesh)
    bpy.context.collection.objects.link(station)
    bpy.context.view_layer.objects.active = station
    station.select_set(True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, z, expected_y in ((-1.08, 5.80, -3.39), (-1.08, 5.75, 3.44),
                             (-2.14, 4.65, 4.56), (-2.14, 4.05, 4.56),
                             (3.2, 2.90, -4.24), (4.5, 2.98, 4.61)):
        direction = Vector((0, -1 if expected_y > 0 else 1, 0))
        start = Vector((x, 9 if expected_y > 0 else -9, z))
        hit, location, *_ = scene.ray_cast(depsgraph, start, direction)
        assert hit and abs(location.y - expected_y) < 0.022, (start, location, expected_y)
    print("Verified gable hierarchy and both canopy projections with six GLB ray checks.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.65, 0.72, 0.83, 1)
    background.inputs["Strength"].default_value = 0.65
    bpy.ops.object.light_add(type="SUN", location=(-6, -9, 13))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.25

    for label, location, target, scale in (
        ("street", (-16, -24, 4.4), (0, 0, 2.91), 18.6),
        ("trackside", (2.7, 24, 10), (0, 0, 2.91), 17.8),
    ):
        bpy.ops.object.camera_add(location=location)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.type = "ORTHO"
        camera.data.ortho_scale = scale
        scene.camera = camera
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, use_selection=True)
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()
