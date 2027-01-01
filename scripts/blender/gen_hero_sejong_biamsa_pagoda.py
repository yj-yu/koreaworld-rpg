"""Build the Biamsa pagoda and check the exported GLB with --review."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sejong-biamsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.05
# Soffit start, roof shoulder, eave span, neck span, support rise, corner lift.
ROOFS = (
    (1.91, 2.49, 1.99, .86, .054, .099),
    (2.75, 3.23, 1.58, .62, .042, .111),
    (3.40, 3.77, 1.32, .31, .031, .094),
)
SUPPORT_FRACTIONS = (.59, .67, .75, .83)


def square_ring(z, span, lift=0, relief=0, center_pillar=False):
    if relief:
        face = [(-1, 0), (-.78, 0), (-.75, relief)]
        if center_pillar:
            face += [(-.15, relief), (-.125, 0), (.125, 0), (.15, relief)]
        face += [(.75, relief), (.78, 0)]
    else:
        face = [(i / 6, 0) for i in range(-6, 6)]
    half = span / 2
    ring = []
    for side in range(4):
        for t, inset in face:
            x, y = half * t, -half + inset
            xy = ((x, y), (-y, x), (-x, -y), (y, -x))[side]
            ring.append((*xy, z + lift * abs(t) ** 5))
    return ring


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def stone(profile, shade, relief=0, center_pillar=False, round_finial=False):
        if round_finial:
            angles = [math.tau * i / 24 for i in range(24)]
            rings = [[(span / 2 * math.cos(a), span / 2 * math.sin(a), z) for a in angles]
                     for z, span in profile]
        else:
            rings = [square_ring(*row, relief=relief, center_pillar=center_pillar)
                     for row in profile]
        start, count = len(vertices), len(rings[0])
        vertices.extend(point for ring in rings for point in ring)
        shell = [tuple(reversed(range(start, start + count)))]
        for lower in range(start, len(vertices) - count, count):
            for i in range(count):
                a, b = lower + i, lower + (i + 1) % count
                shell.append((a, b, b + count, a + count))
        shell.append(tuple(range(len(vertices) - count, len(vertices))))
        faces.extend(shell)
        shades.extend(shade * (1 + n % 11 * .0018) for n in range(len(shell)))

    stone([(0, 2.12), (.11, 2.12), (.14, 2.04), (.22, 2.04)], .29)
    stone([(.22, 1.94), (.96, 1.92)], .35, relief=.029, center_pillar=True)
    stone([(.96, 1.93), (.99, 2.09), (1.10, 2.12), (1.15, 2.02), (1.19, 1.66)], .32)
    for (foot, top, body), (base, shoulder, span, neck, rise, lift) in zip(
        [(1.19, 1.91, 1.12), (2.49, 2.75, .86), (3.23, 3.40, .62)], ROOFS
    ):
        stone([(foot, body * 1.015), (foot + .045, body), (top, body * .99)],
              .33, relief=.020)
        profile = []
        for course, fraction in enumerate(SUPPORT_FRACTIONS):
            z = base + course * rise
            profile.extend([(z, span * fraction * .98), (z + .008, span * fraction),
                            (z + rise, span * fraction)])
        lip = base + 4 * rise
        profile.extend([(lip, span * .97, lift * .64), (lip + .089, span, lift),
                        (lip + .157, span * .95, lift), (shoulder - .03, neck * 1.11),
                        (shoulder, neck)])
        stone(profile, .31)

    stone([(3.77, .34), (3.82, .53), (3.90, .56), (3.93, .48)], .30)
    stone([(3.93, .28), (3.96, .27), (4.00, .22), (4.04, .11), (HEIGHT, .044)], .31, round_finial=True)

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

    assert abs(min(v.z for v in coords)) < .001
    assert abs(max(v.z for v in coords) - HEIGHT) < .001
    assert abs(max(v.x for v in coords) + min(v.x for v in coords)) < .001
    assert depth(1.58) > depth(2.59) > depth(3.30)
    assert depth(.55) - depth(.55, .35) > .025
    assert depth(.55, .86) - depth(.55, .35) > .025
    for base, _, span, _, rise, lift in ROOFS:
        for index, fraction in enumerate(SUPPORT_FRACTIONS):
            assert abs(2 * depth(base + (index + .65) * rise) - span * fraction) < .002
        lip = base + 4 * rise
        assert abs(2 * depth(lip + .089) - span) < .002
        def underside(x, y):
            hit = tree.ray_cast(Vector((x, y, lip - .08)), Vector((0, 0, 1)))[0]
            assert hit is not None
            return hit.z

        # Both samples are outside the support bands and beneath the same lip.
        edge_y = -span * .46
        assert underside(span * .45, edge_y) - underside(0, edge_y) > lift * .30
    print("Verified grounded 4.05 m silhouette, narrowing stories, four supports per roof, raised corners and pedestal pillars.")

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
        ("courtyard", (5, -8, 3.0), (0, 0, 2.02), 4.85),
        ("soffits", (2.3, -8, 1.35), (0, 0, 2.63), 3.0),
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
