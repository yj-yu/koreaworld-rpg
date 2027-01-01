"""Build the Yeongok-ri stele. Pass -- --review or -- --crown-review for Blender QA."""

from math import cos, copysign, pi, sin, sqrt
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jincheon-yeongokri-stele"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
STONE = (0.43, 0.415, 0.378)
CARVING = (0.39, 0.378, 0.346)
# Academy dimensions refer to the blank face inside the relief.
PANEL_HALF_WIDTH = .125
PANEL_BOTTOM = 3.127
PANEL_TOP = 3.397


def mesh_object(name, points, faces, color, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["stone_color"] = color
    for face in mesh.polygons:
        face.use_smooth = smooth
    return obj


def loft(name, rings, color=STONE, smooth=False):
    sides = len(rings[0])
    faces = [tuple(reversed(range(sides)))]
    for lower in range(0, (len(rings) - 1) * sides, sides):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((lower + i, lower + j, lower + sides + j, lower + sides + i))
    faces.append(tuple(range((len(rings) - 1) * sides, len(rings) * sides)))
    return mesh_object(name, [point for ring in rings for point in ring], faces, color, smooth)


def slab(name, sections, color=STONE):
    rings = []
    for z, width, depth, bevel in sections:
        x, y = width / 2, depth / 2
        rings.append([(a, b, z) for a, b in (
            (-x + bevel, -y), (x - bevel, -y), (x, -y + bevel), (x, y - bevel),
            (x - bevel, y), (-x + bevel, y), (-x, y - bevel), (-x, -y + bevel),
        )])
    return loft(name, rings, color)


def oval(name, center, scale, color=STONE):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj["stone_color"] = color
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def tube(name, path, radii, color=CARVING):
    points = list(map(Vector, path))
    rings = []
    for i, (point, radius) in enumerate(zip(points, radii)):
        tangent = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        u = tangent.cross(Vector((0, 1, 0))).normalized()
        v = tangent.cross(u)
        rings.append([point + radius * (u * cos(a * pi / 4) + v * sin(a * pi / 4)) for a in range(8)])
    loft(name, rings, color, True)


def build_base():
    slab("Low rectangular footing", [(0, 1.72, 1.88, .04), (.06, 1.72, 1.88, .04),
                                    (.10, 1.65, 1.82, .06)])
    rings = []
    for j in range(17):
        angle = j * (pi / 2 - .015) / 16
        ring = []
        for i in range(64):
            a = i * pi / 32
            x = .83 * copysign(abs(cos(a)) ** .64, cos(a)) * cos(angle)
            y = .90 * copysign(abs(sin(a)) ** .64, sin(a)) * cos(angle)
            z = .08 + .55 * sin(angle)
            ring.append((x, y, z))
        rings.append(ring)
    loft("Rounded tortoise shell", rings, smooth=True)

    # Faint hexagon outlines on the exposed shoulders of the shell.
    def shell_point(x, y):
        radius = ((abs(x) / .83) ** 3.125 + (abs(y) / .90) ** 3.125) ** .32
        return x, y, .078 + .55 * sqrt(1 - radius * radius)

    for sign in (-1, 1):
        for y in (-.40, .0, .40):
            corners = [(sign * (.565 + .13 * cos(i * pi / 3)),
                        y + .215 * sin(i * pi / 3)) for i in range(6)]
            for i, (x0, y0) in enumerate(corners):
                x1, y1 = corners[(i + 1) % 6]
                path = [shell_point(x0 + (x1 - x0) * t / 8, y0 + (y1 - y0) * t / 8)
                        for t in range(9)]
                tube("Shell pattern", path, [.003] * 9, (.408, .394, .359))
        for y in (-.68, .67):
            oval("Low foot", (sign * .62, y, .092), (.17, .20, .085))

    slab("Raised socket seat", [(.49, .99, .78, .04), (.65, .99, .78, .04),
                              (.69, .94, .74, .035), (.72, .90, .70, .025)])
    # Narrow rising neck tapers into a broad brow. The muzzle hooks outward over the lower jaw.
    rings = []
    for z, cy, x, depth in ((.10, -.79, .24, .12), (.31, -.75, .18, .19),
                            (.51, -.70, .12, .20), (.71, -.63, .10, .18),
                            (.84, -.61, .13, .19), (.97, -.57, .15, .13),
                            (1.005, -.54, .12, .09)):
        rings.append([(x * cos(i * pi / 12), cy + depth * sin(i * pi / 12), z) for i in range(24)])
    loft("Rising horse-like head and neck", rings, smooth=True)
    muzzle = oval("Overhanging muzzle", (0, -.785, .81), (.135, .205, .082))
    muzzle.rotation_euler.x = .38
    jaw = oval("Lower jaw", (0, -.785, .741), (.123, .156, .048), (.414, .400, .362))
    jaw.rotation_euler.x = .24
    for sign in (-1, 1):
        oval("Worn brow ridge", (sign * .134, -.656, .90), (.016, .059, .026))
        oval("Worn eye", (sign * .133, -.678, .875), (.012, .022, .011), CARVING)


def build_crown():
    slab("Broad stepped cap", [(2.79, .84, .64, .025), (2.83, 1.01, .73, .035),
                              (2.87, 1.06, .76, .038), (2.89, 1.06, .76, .038),
                              (2.92, 1.17, .80, .05), (2.96, 1.23, .82, .055),
                              (3.04, 1.26, .82, .06)])
    # A solid carved mass carries the raised relief on both faces.
    slab("Crown core", [(3.00, 1.25, .80, .08), (3.15, 1.21, .77, .13),
                      (3.30, 1.02, .64, .13), (3.43, .72, .49, .14),
                      (3.49, .43, .37, .13)])
    oval("Central upper jewel", (0, 0, 3.49), (.13, .14, .11))
    loft("Blank central cartouche", [
        [(-PANEL_HALF_WIDTH, -.403, z), (PANEL_HALF_WIDTH, -.403, z),
         (.147, -.382, z), (.139, -.285, z), (-.139, -.285, z), (-.147, -.382, z)]
        for z in (PANEL_BOTTOM, PANEL_TOP)
    ])
    for side in (-1, 1):
        for face in (-1, 1):
            path = [(side * x, face * y, z) for x, y, z in (
                (.56, .303, 3.09), (.47, .363, 3.075), (.34, .386, 3.10),
                (.26, .393, 3.18), (.26, .391, 3.26), (.33, .377, 3.30),
                (.40, .354, 3.31), (.39, .328, 3.38), (.32, .302, 3.43),
                (.239, .286, 3.438),
            )]
            tube("Coiled crown relief", path, [.036, .047, .056, .058, .065, .067, .061, .064, .06, .035],
                 STONE)
            oval("Relief snout", (side * .222, face * .302, 3.414), (.067, .066, .038))
            for x, z in ((.52, 3.20), (.49, 3.29), (.42, 3.39), (.17, 3.49)):
                oval("Worn crown crest", (side * x, face * .24, z), (.066, .12, .074))


def build():
    build_base()
    slab("Uninscribed monolith", [(.70, .80, .60, .018), (.73, .80, .60, .018),
                                 (2.77, .79, .596, .014), (2.83, .78, .58, .018)],
         (.399, .389, .361))
    build_crown()
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .91
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        obj.data.materials.append(material)
        layer = obj.data.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        for vertex in obj.data.vertices:
            point = obj.matrix_world @ vertex.co
            wear = 1 + .22 * noise(point * 5) + .095 * noise(point * 47)
            layer.data[vertex.index].color = (*(c * wear for c in obj["stone_color"]), 1)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Low rectangular footing"]
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(point.z for point in points)) < .001
    assert abs(max(point.z for point in points) - 3.6) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def front_depth(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -2, z), (0, 1, 0))
        return -point.y if hit else 0

    # The shoulder on either side of the neck sits below the projected muzzle.
    assert front_depth(0, .79) > .93
    assert front_depth(0, .79) - front_depth(.28, .79) > .60
    assert front_depth(.52, .24) > .65 and front_depth(-.52, .24) > .65
    # Check an uninterrupted face and the cap overhang on both sides.
    for z in (1.05, 1.5, 2.0, 2.5, 2.74):
        for x in (-.30, 0, .30):
            assert abs(front_depth(x, z) - .30) < .003
    assert front_depth(.54, 3.01) > .30 and front_depth(-.54, 3.01) > .30
    # Bracket the four edges of the blank face to within 2 mm on the GLB.
    panel_center = (PANEL_BOTTOM + PANEL_TOP) / 2
    for side in (-1, 1):
        assert abs(front_depth(side * (PANEL_HALF_WIDTH - .001), panel_center) - .403) < .0005
        assert front_depth(side * (PANEL_HALF_WIDTH + .001), panel_center) < .4025
    for edge, inward in ((PANEL_BOTTOM, .001), (PANEL_TOP, -.001)):
        assert abs(front_depth(0, edge + inward) - .403) < .0005
        assert front_depth(0, edge - inward) < .4025
    print("Reimport passed: ground, height, shell, muzzle, blank shaft, cap overhang and 25 x 27 cm crown face.")


def review(crown_only=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.42, .46, .51, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .50
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 490
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    views = (
        ("front", (.2, -7, 2.35), (0, 0, 1.79), 4.05, (640, 760)),
        ("tortoise-oblique", (3.6, -3.8, 2.12), (0, -.05, .53), 2.64, (720, 480)),
    )
    if crown_only:
        views = (
            ("revision-approach", (.2, -7, 2.35), (0, 0, 1.79), 4.05, (640, 760)),
            ("revision-crown", (.10, -4, 2.68), (0, -.34, 3.28), 1.48, (760, 460)),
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
    if "--review" in sys.argv or "--crown-review" in sys.argv:
        review(crown_only="--crown-review" in sys.argv)
