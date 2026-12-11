"""Build the standing Anguksa pagoda. Add -- --review to reimport and render."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_hadong_tapri_pagoda import PagodaMesh

ROOT = Path(__file__).resolve().parents[2]
ASSET = "dangjin-anguksa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.30  # Rounded model datum between the two 2017 survey sections.
BODY = .68
STONE = (.32, .285, .23)
# Rounded spans and stack heights read from the survey elevations and sections.
ROOFS = ((1.63, 2.03, 1.38), (2.03, 2.46, 1.19),
         (2.46, 2.76, .99), (2.76, 3.06, .91))
RIM = (-1, -.91, -.62, -.31, 0, .31, .62, .91)


def roof_ring(z, width, lift, phase):
    points = []
    for side in range(4):
        angle = side * math.pi / 2
        for index, t in enumerate(RIM):
            x = t * width / 2
            y = -width / 2
            wear = .005 * math.sin(7 * t + side * 3 + phase) * math.sin(math.pi * index / len(RIM))
            points.append((x * math.cos(angle) - y * math.sin(angle),
                           x * math.sin(angle) + y * math.cos(angle),
                           z + lift * abs(t) ** 2.4 + wear))
    return points


def add_roof(mesh, bottom, top, width, phase):
    rise = top - bottom
    rings = []
    # The four support courses end well inboard of the upturned eave.
    for course in range(4):
        z = bottom + course * rise * .078
        span = width * (.50 + course * .065)
        rings.extend(roof_ring(z + delta * rise, span, 0, phase)
                     for delta in (0, .078))
    for z, span, lift in ((.39, .94, .055), (.48, 1, .086), (.64, .99, .089),
                          (.72, .92, .068), (.91, .67, .023), (1, .53, 0)):
        rings.append(roof_ring(bottom + rise * z, span * width, lift * width, phase))
    mesh.profile(rings, STONE)


def relief(mesh, side, x, z, half_width, half_height, depth, center=.338, tilt=0):
    """Embed a shallow ellipsoid in the face, using a common stone material."""
    angle = side * math.pi / 2
    rings = []
    for latitude in range(1, 8):
        polar = math.pi * latitude / 8
        level = 1.00 + (z - half_height * math.cos(polar) - .765) * .91
        ring = []
        for longitude in range(16):
            azimuth = math.tau * longitude / 16
            across = x + tilt * (level - z) + half_width * math.sin(polar) * math.cos(azimuth)
            outward = center + depth * math.sin(polar) * math.sin(azimuth)
            ring.append((across * math.cos(angle) + outward * math.sin(angle),
                         across * math.sin(angle) - outward * math.cos(angle), level))
        rings.append(ring[::-1])
    mesh.profile(rings, (.35, .316, .26))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    mesh = PagodaMesh()
    for direction in (-1, 1):
        mesh.square(((0, 1.017), (.105, 1.017), (.205, .967)),
                    (.28, .253, .208), (direction * .5115, 0), depth_scale=1.81)
    mesh.square(((.195, 1.04), (.24, 1.10), (.71, 1.06), (.76, 1.01)),
                (.30, .264, .207), depth_scale=.96)
    for direction in (-1, 1):
        mesh.square(((.745, .827), (.81, .906), (.954, .914), (1.005, .861)),
                    STONE, (direction * .458, 0), depth_scale=1.65)
    mesh.square(((1.0, BODY), (1.04, BODY), (1.63, BODY)),
                (.30, .274, .224))
    mesh.pilasters(BODY, 1.0, 1.63)
    for side in (1, 2, 3):
        relief(mesh, side, 0, 1.231, .119, .151, .015)  # halo
        relief(mesh, side, 0, 1.237, .069, .082, .035)  # head
        relief(mesh, side, 0, 1.095, .100, .125, .034)  # torso
        relief(mesh, side, 0, .946, .159, .064, .032)   # folded legs
        for direction in (-1, 1):
            relief(mesh, side, direction * .090, 1.077, .029, .089, .030,
                   tilt=direction * -.34)

    # Local +Z in glTF is the face with the false door.
    mesh.square(((1.105, .292), (1.126, .320), (1.513, .320), (1.533, .295)),
                (.325, .292, .238), (0, -.339), depth_scale=.088)
    relief(mesh, 0, 0, 1.108, .033, .042, .019, center=.35)
    for phase, roof in enumerate(ROOFS):
        add_roof(mesh, *roof, phase)
    # An irregular stone is visible above the fourth roof in the modern views.
    mesh.square(((3.05, .35), (3.135, .277), (3.245, .157), (HEIGHT, .042)),
                (.39, .344, .277), (-.040, .047), depth_scale=.79, angle=.33)

    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(mesh.vertices, [], mesh.faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .91
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Color"
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    colors = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, mesh.colors):
        variation = .037 * math.sin(polygon.center.x * 37 + polygon.center.z * 44)
        for index in polygon.loop_indices:
            colors.data[index].color = (*(channel + variation for channel in color), 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, low, high in ((0, -1.02, 1.02), (1, -.920385, .920385), (2, 0, HEIGHT)):
        assert abs(min(vertex[axis] for vertex in vertices) - low) < 1e-5
        assert abs(max(vertex[axis] for vertex in vertices) - high) < 1e-5
    graph = bpy.context.evaluated_depsgraph_get()

    def front_at(x, z):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -3, z)), Vector((0, 1, 0)))
        assert hit, (x, z)
        return -point.y

    for bottom, top, width in ROOFS:
        rise = top - bottom
        for course in range(4):
            depth = front_at(0, bottom + rise * (.039 + .078 * course))
            assert abs(depth - width * (.50 + course * .065) / 2) < 1e-5
        assert front_at(0, bottom + .56 * rise) > .49 * width
        tip = [v for v in vertices if abs(v.x - width / 2) < 1e-5
               and abs(v.y + width / 2) < 1e-5]
        assert any(abs(v.z - (bottom + .48 * rise + .086 * width)) < 1e-5 for v in tip)
    assert front_at(0, 1.312) > front_at(.09, 1.312) + .012
    print("Verified reimported bounds, four eave spans and tips, 16 support courses and projecting door hardware.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.use_nodes = True
    ground.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.23, .21, .17, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.78, .85, .93, 1)
    background.inputs[1].default_value = .66
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.60, .42, -.80)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.0, .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 760, 920
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("approach", (4.4, -6.9, 1.90), (0, 0, 1.65), 64),
        ("soffits", (1.86, -2.85, 1.29), (0, 0, 1.88), 60),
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
