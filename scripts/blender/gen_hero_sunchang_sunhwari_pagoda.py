"""Build the Sunhwa-ri pagoda. Pass --review to inspect the exported GLB."""

import random
import sys
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sunchang-sunhwari-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
TOP = 4.30
# Soffit datum, course rise, full eave span, roof shoulder, neck span, corner lift.
ROOFS = (
    (1.93, .036, 1.875, 2.53, .70, .085),
    (2.96, .047, 1.57, 3.41, .53, .070),
    (3.70, .036, 1.28, 4.00, .38, .054),
)
COURSES = (.59, .65, .71, .77, .83)
GRANITE = (.31, .292, .254)
CAPSTONE = (.25, .236, .213)
ROOF_STONE = (.235, .226, .204)
SUPPORT = (.279, .267, .234)


class Stonework:
    def __init__(self):
        self.points = []
        self.faces = []
        self.colors = []
        self.random = random.Random(26)

    def stone(self, rings, color):
        start = len(self.points)
        count = len(rings[0])
        self.points.extend(point for ring in rings for point in ring)
        faces = [tuple(reversed(range(start, start + count)))]
        for row in range(len(rings) - 1):
            lower = start + row * count
            for index in range(count):
                following = (index + 1) % count
                faces.append((lower + index, lower + following,
                              lower + following + count, lower + index + count))
        faces.append(tuple(range(len(self.points) - count, len(self.points))))
        self.faces.extend(faces)
        for _ in faces:
            shade = self.random.uniform(.95, 1.05)
            self.colors.append(tuple(channel * shade for channel in color) + (1,))

    def square(self, profile, color, panel_depth=0, center_posts=False):
        rings = []
        for z, span, lift in profile:
            ring = []
            for face in range(4):
                for u in (-1, -.87, -.77, -.53, -.18, -.11, .11, .18, .53, .77, .87):
                    recessed = abs(u) <= .77 and (not center_posts or abs(u) >= .18)
                    x = u * span / 2
                    y = -span / 2 + (panel_depth if recessed else 0)
                    x, y = ((x, y), (-y, x), (-x, -y), (y, -x))[face]
                    ring.append((x, y, z + lift * abs(u) ** 4))
            rings.append(ring)
        self.stone(rings, color)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    model = Stonework()
    square = model.square
    square([(0, 1.60, 0), (.055, 1.66, 0), (.155, 1.64, 0), (.18, 1.58, 0)], CAPSTONE)
    square([(.18, 1.405, 0), (.214, 1.405, 0), (.81, 1.405, 0), (.84, 1.405, 0)],
           GRANITE, .032, center_posts=True)
    # Three neighboring slabs form the documented upper pedestal cap.
    edges = (-1.065, -.39, .35, 1.065)
    for left, right in zip(edges, edges[1:]):
        model.stone([[(left + inset, -1.065 + bevel, z),
                      (right - inset, -1.065 + bevel, z),
                      (right - inset, 1.065 - bevel, z),
                      (left + inset, 1.065 - bevel, z)]
                     for z, inset, bevel in [(.84, .007, .012), (.855, .0015, 0),
                                              (.935, .0015, 0), (.95, .005, .006)]], CAPSTONE)
    square([(.95, 1.04, 0), (.98, .95, 0), (1.02, .95, 0)], GRANITE)
    square([(1.02, .93, 0), (1.93, .93, 0)], GRANITE, .025)

    for tier, (base, rise, width, shoulder, neck, lift) in enumerate(ROOFS):
        profile = []
        for course, fraction in enumerate(COURSES):
            bottom = base + course * rise
            span = width * fraction
            profile.extend([(bottom, span - .014, 0), (bottom + .010, span, 0),
                            (bottom + rise, span, 0)])
        eave = base + len(COURSES) * rise
        lip = eave + (.053 if tier == 0 else .016)
        if tier == 0:
            # The first five-course support is a stone separate from the roof above it.
            model.square(profile, SUPPORT)
            profile = [(eave, width * COURSES[-1] - .028, 0)]
        profile.extend([(lip, width * .96, lift * .84),
                        (lip + .046, width, lift),
                        (lip + .088, width * .99, lift * 1.09),
                        (shoulder - .012, neck * 1.11, 0),
                        (shoulder, neck, 0)])
        square(profile, ROOF_STONE)
        if tier < 2:
            seat_top = shoulder + (.082 if tier == 0 else .077)
            square([(shoulder, neck * 1.02, 0), (seat_top - .031, neck * .94, 0),
                    (seat_top, neck * .91, 0)], SUPPORT)
            square([(seat_top, neck * .90, 0), (ROOFS[tier + 1][0], neck * .88, 0)],
                   GRANITE, .013)

    # The low stacked crown now visible above the third roof.
    crown = []
    for z, radius in [(4.00, .18), (4.036, .19), (4.095, .17), (4.116, .126),
                      (4.155, .151), (4.196, .129), (4.212, .095),
                      (4.255, .113), (4.278, .116), (TOP, .083)]:
        crown.append([(radius * cos(tau * i / 12), radius * sin(tau * i / 12), z)
                      for i in range(12)])
    model.stone(crown, CAPSTONE)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(model.points, [], model.faces)
    mesh.update()
    asset = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(asset)
    color = mesh.color_attributes.new(name="stone", type="BYTE_COLOR", domain="CORNER")
    for polygon, shade in zip(mesh.polygons, model.colors):
        for index in polygon.loop_indices:
            color.data[index].color = shade
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    tree = BVHTree.FromPolygons(points, [tuple(p.vertices) for p in obj.data.polygons])
    assert abs(min(v.z for v in points)) < .001
    assert abs(max(v.z for v in points) - TOP) < .001

    def depth(height, tangent=0, face=0):
        start = [(tangent, -6), (6, tangent), (-tangent, 6), (-6, -tangent)][face]
        direction = [(0, 1), (-1, 0), (0, -1), (1, 0)][face]
        hit = tree.ray_cast(Vector((*start, height)), Vector((*direction, 0)))[0]
        assert hit is not None
        return abs(hit.y if face % 2 == 0 else hit.x)

    spans = []
    for tier, (base, rise, width, _, _, lift) in enumerate(ROOFS):
        lip = base + len(COURSES) * rise + (.053 if tier == 0 else .016)
        for face in range(4):
            for course, fraction in enumerate(COURSES):
                span = 2 * depth(base + (course + .66) * rise, face=face)
                assert abs(span - width * fraction) < .002
            assert abs(2 * depth(lip + .046, face=face) - width) < .002
            assert depth(lip + .046 + lift * .8, width * .47, face) > width * .47
        spans.append(2 * depth(lip + .046))
    assert spans[0] > spans[1] > spans[2]
    for face in range(4):
        assert abs(depth(.50, 0, face) - depth(.50, .37, face) - .032) < .001
        assert abs(depth(.50, .66, face) - depth(.50, .37, face) - .032) < .001
        assert abs(depth(1.40, .43, face) - depth(1.40, 0, face) - .025) < .002
    print("Verified centered grade and height, three narrowing raised-corner eaves, "
          "60 soffit courses and pedestal/body pilaster relief on all four sides.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.37, .37, .37, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.78, -.46, .3))
    bpy.context.object.data.energy = 2.5
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 780
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in [
        ("courtyard", (4.2, -9, 2.25), (0, 0, 2.15), 4.95),
        ("roof-supports", (-3, -6, 1.55), (0, 0, 2.94), 3.15),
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
