"""Build the Jikjisa Station exterior in meters; --review checks and renders the GLB."""
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
NAME = "gimcheon-jikjisa-station"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"
PLASTER = (.68, .63, .50)
BASE = (.46, .32, .26)
FASCIA = (.66, .66, .58)
TILE = (.072, .119, .135)
TEAL = (.16, .29, .25)
GLASS = (.085, .124, .122)
INK = (.025, .026, .024)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vertices, faces, colors = [], [], []

    def prism(section, start, end, tone, cross=False):
        offset = len(vertices)
        vertices.extend((a, b, z) if cross else (b, a, z)
                        for a in (start, end) for b, z in section)
        count = len(section)
        colors.extend([(*tone, 1)] * (2 * count))
        faces.extend([tuple(range(offset, offset + count)),
                      tuple(range(offset + count, offset + 2 * count))])
        for index in range(count):
            first = offset + index
            next_point = offset + (index + 1) % count
            faces.append((first, next_point, next_point + count, first + count))

    def box(x0, x1, y0, y1, z0, z1, tone):
        prism([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, tone)

    def gable(lo, hi, front, back, eave, ridge, cross=False):
        mid = (lo + hi) / 2
        prism([(lo, .52), (hi, .52), (hi, eave), (mid, ridge), (lo, eave)],
              front, back, PLASTER, cross)
        reach = .33
        for edge, sign in ((lo, -1), (hi, 1)):
            outer = edge + sign * reach
            drop = (ridge - eave) * reach / ((hi - lo) / 2)
            roof = [(outer, eave - drop), (mid, ridge), (mid, ridge + .12),
                    (outer, eave - drop + .12)]
            prism(roof, front - .25, back + .25, TILE, cross)
            for end in (front - .25, back + .20):
                prism([(x, z - .075) for x, z in roof], end, end + .05, FASCIA, cross)

            # Raised cover tiles follow each slope, with overlaps at the courses.
            start, stop = front - .19, back + .19
            channels = round((stop - start) / .22)
            for channel in range(channels):
                across = start + (channel + .5) * (stop - start) / channels
                courses = 8
                for course in range(courses):
                    t0 = course / courses
                    t1 = min(1, (course + 1.12) / courses)
                    x0, x1 = outer + (mid - outer) * t0, outer + (mid - outer) * t1
                    z0 = eave - drop + .115 + (ridge - eave + drop) * t0
                    z1 = eave - drop + .115 + (ridge - eave + drop) * t1
                    profile = [(x0, z0), (x1, z1), (x1, z1 + .025), (x0, z0 + .045)]
                    prism(profile, across - .047, across + .047, (.088, .141, .153), cross)
        prism([(mid - .10, ridge + .1), (mid + .10, ridge + .1),
               (mid + .07, ridge + .19), (mid - .07, ridge + .19)],
              front - .28, back + .28, TILE, cross)

    def window(left, right, plane, sill, head, divisions, cross=False):
        def pane(x0, x1, z0, z1, depth, tone):
            ends = (plane, plane + depth) if cross else (plane - depth, plane)
            prism([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], *ends, tone, cross)

        pane(left, right, sill, head, .028, GLASS)
        for index in range(divisions + 1):
            x = left + index * (right - left) / divisions
            pane(x - .029, x + .029, sill, head, .067, FASCIA)
        for z in (sill, head - .25, head):
            pane(left - .03, right + .03, z - .033, z + .033, .072, FASCIA)

    def vent(center, plane, bottom, cross=False):
        ends = (plane, plane + .025) if cross else (plane - .025, plane)
        left, right = center - .24, center + .24
        prism([(left, bottom), (right, bottom), (right, bottom + .59),
               (left, bottom + .59)], *ends, INK, cross)
        ends = (plane + .025, plane + .054) if cross else (plane - .054, plane - .025)
        for row in range(9):
            z = bottom + .025 + row * .062
            prism([(left, z), (right, z), (right, z + .034), (left, z + .034)],
                  *ends, FASCIA, cross)

    # Main roof runs along the long wall; the higher entrance gable crosses it.
    box(-7.0, 7.0, -2.84, 3.25, 0, .52, BASE)
    box(-.8, 3.9, -3.25, -2.84, 0, .52, BASE)
    gable(-2.84, 3.25, -7.0, 7.0, 3.53, 4.44, cross=True)
    gable(-.8, 3.9, -3.25, .8, 4.63, 5.73)

    window(-6.4, -5.15, -2.84, 1.38, 2.26, 2)
    window(-3.85, -.92, -2.84, .98, 2.48, 3)
    window(-1.58, -.21, 7.0, 1.04, 2.44, 2, cross=True)
    window(.53, 1.36, 7.0, 1.39, 2.31, 1, cross=True)
    vent(1.55, -3.25, 4.77)
    vent(.19, 7.0, 3.63, cross=True)

    # Two layers at the entrance: a low tiled lean-to and a taller outer frame.
    box(.77, 2.32, -3.29, -3.25, .11, 2.08, GLASS)
    box(.78, 2.31, -3.31, -3.29, .13, .65, TEAL)
    for x in (.76, 1.55, 2.31):
        box(x - .035, x + .035, -3.33, -3.28, .12, 2.10, FASCIA)
    for z in (.14, .62, 1.36, 2.08):
        box(.72, 2.36, -3.341, -3.28, z, z + .055, FASCIA)
    box(.63, 2.46, -3.52, -3.25, 0, .12, (.42, .41, .37))
    prism([(-4.32, 2.31), (-3.23, 2.56), (-3.23, 2.68), (-4.32, 2.43)],
          -.16, 3.25, TILE, cross=True)
    for x in (-.04, 3.02):
        box(x, x + .20, -4.44, -4.22, 0, 2.50, TEAL)
        prism([(-4.19, 2.33), (-3.27, 1.95), (-3.27, 2.13), (-4.19, 2.48)],
              x + .04, x + .13, FASCIA, cross=True)
    box(-.04, 3.22, -4.44, -4.22, 2.50, 2.64, TEAL)
    box(.70, 2.40, -3.34, -3.25, 3.76, 4.68, TEAL)
    box(.72, 2.24, -3.38, -3.34, 3.81, 4.63, FASCIA)

    # Plain station name in original stroke geometry, with no operator marks.
    glyphs = (
        [(0, 8, 5, 8), (2, 8, 0, 4), (2, 8, 5, 4), (7, 4, 7, 9),
         (1, 2, 7, 2), (7, 0, 7, 2)],
        [(0, 1, 2, 8), (2, 8, 5, 1), (6, 0, 6, 9), (6, 5, 8, 5)],
        [(0, 7, 5, 7), (2, 7, 0, 2), (2, 7, 5, 2), (7, 0, 7, 9)],
        [(0, 6, 0, 8), (0, 8, 4, 8), (4, 8, 4, 5), (4, 5, 0, 5),
         (0, 5, 0, 6), (4, 7, 7, 7), (4, 5, 7, 5), (7, 4, 7, 9),
         (1, 2, 7, 2), (7, 2, 7, 0)],
    )
    for index, strokes in enumerate(glyphs):
        for x0, z0, x1, z1 in strokes:
            start = Vector((.82 + .36 * index + .034 * x0, 4.01 + .043 * z0))
            end = Vector((.82 + .36 * index + .034 * x1, 4.01 + .043 * z1))
            normal = Vector((start.y - end.y, end.x - start.x)).normalized() * .013
            prism([start + normal, end + normal, end - normal, start - normal],
                  -3.395, -3.38, INK)

    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(NAME, mesh)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new("Station paint and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .76
    mesh.materials.append(material)
    attribute = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    for entry, tone in zip(attribute.data, colors):
        entry.color = tone
    mesh.color_attributes.active_color = attribute
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    obj, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    tree = BVHTree.FromPolygons(points, [tuple(face.vertices) for face in obj.data.polygons])

    def hit(origin, direction):
        location, *_ = tree.ray_cast(Vector(origin), Vector(direction))
        assert location is not None
        return location

    assert abs(min(point.z for point in points)) < .001
    assert abs(hit((1.55, -2.5, 8), (0, 0, -1)).z - 5.92) < .01
    for x in (-4.8, 5.5):
        assert abs(hit((x, .205, 8), (0, 0, -1)).z - 4.63) < .01
    assert hit((.05, -6, 1.4), (0, 1, 0)).y < -4.4
    assert hit((1.38, -6, 1.5), (0, 1, 0)).y > -3.33
    for row in range(9):
        z = 4.77 + row * .062
        slat = hit((1.55, -6, z + .040), (0, 1, 0))
        reveal = hit((1.55, -6, z + .069), (0, 1, 0))
        assert reveal.y - slat.y > .02
    print("Verified reimported ground, main and cross ridges, set-back doorway and nine louver reveals")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.70, .77, .86, 1)
    background.inputs[1].default_value = .52
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.015))
    bpy.ops.object.light_add(type="AREA", location=(-6, -8, 11))
    light = bpy.context.object
    light.data.energy = 2200
    light.data.size = 7
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for suffix, position, target, span in (
        ("forecourt", (0, -22, 4.3), (0, -.2, 2.7), 17.2),
        ("gable-oblique", (13, -20, 6.4), (.45, -.2, 2.7), 17.8),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = span
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
