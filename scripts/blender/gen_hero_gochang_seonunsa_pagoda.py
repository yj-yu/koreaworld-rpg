"""Build the Seonunsa pagoda and check the exported GLB with --review."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gochang-seonunsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 6.20
# Height to underside of roof, body span, roof span, height to next stone,
# support rise per course and eave corner lift, all in meters.
STORIES = (
    (2.54, .98, 1.65, 2.96, .026, .082),
    (3.24, .69, 1.41, 3.55, .021, .065),
    (3.79, .61, 1.15, 4.04, .017, .054),
    (4.23, .50, .92, 4.44, .015, .042),
    (4.62, .41, .74, 4.80, .012, .032),
    (4.96, .34, .62, 5.13, .010, .027),
)
SUPPORT_COUNT = 5


def square_ring(z, span, lift=0, inset=0):
    if inset:
        face = [(-1, 0), (-.78, 0), (-.74, inset), (.74, inset), (.78, 0)]
    else:
        face = [(i / 4, 0) for i in range(-4, 4)]
    half = span / 2
    ring = []
    for side in range(4):
        for t, recess in face:
            x, y = half * t, -half + recess
            xy = ((x, y), (-y, x), (-x, -y), (y, -x))[side]
            ring.append((*xy, z + lift * abs(t) ** 4))
    return ring


def radial_ring(z, span, lobes=0):
    ring = []
    for i in range(32):
        angle = math.tau * i / 32
        flower = math.cos(8 * angle) if lobes else 0
        radius = span / 2 * (1 + lobes * flower)
        ring.append((radius * math.cos(angle), radius * math.sin(angle),
                     z + .14 * lobes * flower))
    return ring


def course_span(body, eave, course):
    return body + (eave * .89 - body) * (course + 1) / SUPPORT_COUNT


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def stone(rings, shade):
        start, count = len(vertices), len(rings[0])
        vertices.extend(point for ring in rings for point in ring)
        shell = [tuple(reversed(range(start, start + count)))]
        for lower in range(start, len(vertices) - count, count):
            for i in range(count):
                a, b = lower + i, lower + (i + 1) % count
                shell.append((a, b, b + count, a + count))
        shell.append(tuple(range(len(vertices) - count, len(vertices))))
        faces.extend(shell)
        shades.extend(shade * (1 + (n * 17 % 23 - 11) * .0012) for n in range(len(shell)))

    stone([square_ring(z, span) for z, span in
           [(0, 2.25), (.20, 2.25), (.27, 2.15), (.32, 1.78)]], .246)
    stone([square_ring(z, span) for z, span in
           [(.32, 1.61), (.39, 1.63), (.52, 1.51), (.57, 1.23)]], .34)
    stone([square_ring(z, span, inset=.032) for z, span in
           [(.57, 1.20), (.61, 1.23), (1.43, 1.20)]], .274)
    stone([square_ring(z, span) for z, span in
           [(1.43, 1.81), (1.47, 1.89), (1.65, 1.90), (1.69, 1.86),
            (1.78, 1.32), (1.88, 1.03)]], .303)

    foot = 1.88
    for index, (base, body, eave, top, rise, lift) in enumerate(STORIES):
        stone([square_ring(z, span, inset=.024 * body) for z, span in
               [(foot, body * 1.02), (foot + .023, body), (base, body * .98)]],
              .275 + index % 3 * .018)
        profile = []
        for course in range(SUPPORT_COUNT):
            span = course_span(body, eave, course)
            z = base + course * rise
            profile.extend([(z, span - .012), (z + rise * .22, span), (z + rise, span)])
        lip = base + SUPPORT_COUNT * rise
        thickness = eave * .048
        neck = STORIES[index + 1][1] if index + 1 < len(STORIES) else .33
        profile.extend([(lip, eave * .958, lift * .75),
                        (lip + thickness * .32, eave, lift),
                        (lip + thickness, eave * .985, lift),
                        (lip + thickness * 1.12, eave * .90, lift * .6),
                        (top - .022, neck * 1.13), (top, neck * 1.04)])
        stone([square_ring(*row) for row in profile], .329 - index * .006)
        foot = top

    # Inverted bowl, octagonal canopy with raised corner flowers, and tall finial.
    stone([radial_ring(z, span) for z, span in
           [(5.13, .29), (5.16, .37), (5.25, .38), (5.33, .29)]], .277)
    stone([radial_ring(*row) for row in
           [(5.33, .28), (5.40, .42), (5.46, .55, .11), (5.53, .55, .19),
            (5.55, .41, .25), (5.54, .28)]], .31)
    stone([radial_ring(z, span) for z, span in
           [(5.54, .19), (5.59, .25), (5.68, .26), (5.90, .21),
            (6.03, .17), (6.07, .22), (6.14, .19), (HEIGHT, .102)]], .267)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    colors = mesh.color_attributes.new(name="stone", type="BYTE_COLOR", domain="CORNER")
    for polygon, shade in zip(mesh.polygons, shades):
        for index in polygon.loop_indices:
            colors.data[index].color = (shade, shade * .96, shade * .87, 1)
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = colors.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    coords = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    tree = BVHTree.FromPolygons(coords, [tuple(p.vertices) for p in obj.data.polygons])

    def depth(z, x=0):
        hit = tree.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))[0]
        assert hit is not None
        return -hit.y

    for axis in ("x", "y"):
        assert abs(max(getattr(v, axis) for v in coords) - 1.125) < .001
        assert abs(min(getattr(v, axis) for v in coords) + 1.125) < .001
    assert abs(min(v.z for v in coords)) < .001
    assert abs(max(v.z for v in coords) - HEIGHT) < .001
    assert depth(2.22) > 1.35 * depth(3.08)
    assert depth(.98, .54) - depth(.98) > .025

    eaves = []
    for base, body, eave, _, rise, lift in STORIES:
        for course in range(SUPPORT_COUNT):
            actual_span = 2 * depth(base + (course + .65) * rise)
            assert abs(actual_span - course_span(body, eave, course)) < .002
        lip = base + SUPPORT_COUNT * rise
        eaves.append(depth(lip + .023 * eave))
        edge = eave * .464
        mid = tree.ray_cast(Vector((0, -edge, lip - .04)), Vector((0, 0, 1)))[0]
        corner = tree.ray_cast(Vector((edge, -edge, lip - .04)), Vector((0, 0, 1)))[0]
        assert mid is not None and corner is not None
        assert corner.z - mid.z > lift * .35
    assert eaves == sorted(eaves, reverse=True) and len(set(eaves)) == 6
    assert depth(5.51) > 1.8 * depth(5.80)
    print("Verified 6 contracting eaves, 30 support spans, corner lift, recessed pedestal and canopy flare.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.36, .39, .43, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.68, -.49, -.25))
    bpy.context.object.data.energy = 2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 760
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in [
        ("courtyard", (4.0, -11, 2.7), (0, 0, 3.10), 7.0),
        ("soffits", (3.4, -8, .95), (0, 0, 3.13), 2.9),
    ]:
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
