"""Build the standing Anguksa pagoda. Use -- --baseline before rebuilding and -- --review to build and verify."""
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


def relief(mesh, side, x, z, half_width, half_height, depth, center=.338, slant=0):
    """Place a shallow carved form in one face of the first body stone."""
    angle = side * math.pi / 2
    rings = []
    for latitude in range(1, 7):
        polar = math.pi * latitude / 7
        level = z - half_height * math.cos(polar)
        ring = []
        for longitude in range(10):
            azimuth = math.tau * longitude / 10
            across = x + slant * (level - z) + half_width * math.sin(polar) * math.cos(azimuth)
            outward = center + depth * math.sin(polar) * math.sin(azimuth)
            ring.append((across * math.cos(angle) + outward * math.sin(angle),
                         across * math.sin(angle) - outward * math.cos(angle), level))
        rings.append(ring[::-1])
    mesh.profile(rings, (.32, .285, .234))


def add_seated_figures(mesh):
    # In clockwise model order: west, south, east of the false-door face.
    # Survey proportions are approximate. Projection depths are visual estimates.
    for side, head_x, halo_width, seat_width, seat_z in (
        (1, -.012, .117, .145, 1.143),
        (2, .010, .114, .132, 1.130),
        (3, -.015, .111, .150, 1.166),
    ):
        relief(mesh, side, head_x, 1.475, halo_width, .128, .019)
        relief(mesh, side, head_x, 1.467, .061, .070, .040, center=.350)
        relief(mesh, side, head_x + .006, 1.331, .104, .094, .033, center=.345)
        relief(mesh, side, head_x, seat_z + .049, seat_width, .048, .045, center=.350)
        relief(mesh, side, head_x, seat_z, seat_width * .91, .040, .031, center=.345)
        relief(mesh, side, head_x, 1.083, .030, .048, .016)
        relief(mesh, side, head_x, 1.049, .083, .024, .022)

    # The elevations show a narrower upright center on the east figure and
    # asymmetrical inner contours on the west and south figures.
    for side, x, z, width, height, slant in (
        (1, -.038, 1.305, .025, .069, .39),
        (1, .039, 1.291, .025, .065, -.43),
        (2, -.057, 1.320, .024, .062, .45),
        (2, .037, 1.289, .028, .073, -.13),
        (3, -.012, 1.316, .027, .078, .04),
        (3, .055, 1.296, .020, .050, .30),
    ):
        relief(mesh, side, x, z, width, height, .024, center=.365, slant=slant)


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
    add_seated_figures(mesh)

    # Local +Z in glTF is the face with the false door.
    mesh.square(((1.105, .292), (1.126, .320), (1.513, .320), (1.533, .295)),
                (.325, .292, .238), (0, -.339), depth_scale=.088)
    relief(mesh, 0, 0, 1.312, .033, .042, .019, center=.35)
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


def review(baseline=False):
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
    if not baseline:
        seat_samples = []
        for side in (1, 2, 3):
            angle = side * math.pi / 2
            outward = Vector((math.sin(angle), -math.cos(angle), 0))
            across = Vector((math.cos(angle), math.sin(angle), 0))

            def depth_at(x, z):
                ray = outward * 3 + across * x + Vector((0, 0, z))
                hit, point, *_ = scene.ray_cast(graph, ray, -outward)
                assert hit, (side, x, z)
                return point.dot(outward)

            assert depth_at(0, 1.05) > depth_at(.13, 1.05) + .012
            assert depth_at(0, 1.18) > depth_at(.20, 1.18) + .018
            seat_samples.append(depth_at(.085, 1.16))
        assert len({round(depth, 3) for depth in seat_samples}) == 3
        print("Verified three carved feet and distinct seat profiles after reimport.")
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
    views = [("approach", (4.4, -6.9, 1.90), (0, 0, 1.65), 64)]
    for name, eye in (("west", (1.93, .38, 1.40)), ("south", (-.38, 1.93, 1.40)),
                      ("east", (-1.93, -.38, 1.40))):
        views.append((name, eye, (0, 0, 1.32), 78))
    phase = "baseline" if baseline else "revision"
    for name, eye, target, lens in views:
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{phase}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if "--baseline" in sys.argv:
        review(baseline=True)
    else:
        build()
        if "--review" in sys.argv:
            review()
