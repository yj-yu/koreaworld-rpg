"""Generate the Yeonjuam pagoda. Pass -- --review to reimport, check and render."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gwacheon-yeonjuam-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.20
COURSE = .030
# Soffit start, successively wider courses, eave span, top seat, corner lift.
ROOFS = (
    (1.63, (.56, .61, .67, .73), .91, 1.96, .031),
    (2.10, (.48, .54, .61), .80, 2.38, .028),
    (2.52, (.42, .48, .55), .68, 2.80, .026),
)
SIDE_SAMPLES = (-1, -.86, -.60, -.30, 0, .30, .60, .86)


def square_ring(z, width, lift=0):
    points = []
    for side in range(4):
        for position in SIDE_SAMPLES:
            normal = 1 - .035 * abs(position)**8
            along = position * normal
            x, y = ((along, -normal), (normal, along),
                    (-along, normal), (-normal, -along))[side]
            points.append((x * width / 2, y * width / 2, z + lift * abs(position)**6))
    return points


def solid(name, rings, tone):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for offset in range(0, len(vertices) - count, count):
        for index in range(count):
            a = offset + index
            b = offset + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["tone"] = tone
    return obj


def stone(name, profile, tone=1):
    return solid(name, [square_ring(*section) for section in profile], tone)


def wall(name, bottom, top, width, panel_depth, tone):
    # Integral corner pilasters are suggested by a slight recess in each face.
    contour = []
    half = width / 2
    corners = (-half, -half + width * .17, -half + width * .19,
               half - width * .19, half - width * .17)
    for side in range(4):
        for index, along in enumerate(corners):
            face = half - panel_depth if index in (2, 3) else half
            contour.append(((along, -face), (face, along),
                            (-along, face), (-face, -along))[side])
    return solid(name, [
        [(x * scale, y * scale, z) for x, y in contour]
        for z, scale in ((bottom, .98), (bottom + .014, 1),
                         (top - .014, 1), (top, .98))
    ], tone)


def build():
    foundation = stone("Foundation slab", [
        (0, 1.27), (.037, 1.32), (.12, 1.30), (.175, 1.19), (.20, 1.12),
    ], .92)
    stone("Stepped foundation seat", [
        (.19, 1.075), (.22, 1.075), (.225, 1.035), (.248, 1.035),
        (.253, .99), (.276, .99),
    ], .94)
    # Six shallow single petals per face, with weathered relief reduced to a broad fold.
    for side in range(4):
        for index in range(6):
            center = (index - 2.5) * .16
            rings = []
            for z, width, outer in ((.137, .018, .629), (.153, .089, .627),
                                     (.178, .126, .614), (.199, .074, .568)):
                rings.append([
                    ((x, y, z), (-y, x, z), (-x, -y, z), (y, -x, z))[side]
                    for x, y in ((center - width / 2, -outer + .035),
                                 (center + width / 2, -outer + .035),
                                 (center + width / 2, -outer + .011),
                                 (center, -outer), (center - width / 2, -outer + .011))[::-1]
                ])
            solid("Worn lotus petal", rings, .94)

    wall("Single pedestal", .273, .895, .91, .014, 1.04)
    stone("Pedestal coping and body seat", [
        (.89, .99), (.925, .99), (.95, 1.29), (1.018, 1.36),
        (1.053, 1.32), (1.107, .81), (1.144, .72), (1.149, .67),
        (1.175, .67), (1.185, .62), (1.211, .60),
    ], .96)

    for level, (start, widths, eave, seat, lift) in enumerate(ROOFS, 1):
        profile = []
        for index, width in enumerate(widths):
            low = start + COURSE * index
            profile.extend(((low, width), (low + COURSE - .006, width)))
        lip = start + COURSE * len(widths)
        profile.extend((
            (lip, widths[-1] + .018), (lip + .057, eave - .024, lift * .8),
            (lip + .083, eave, lift), (lip + .109, eave - .017, lift),
            (lip + .140, eave * .83, lift * .43), (seat - .032, widths[0] * .97),
            (seat - .016, widths[0] * .91), (seat, widths[0] * .86),
        ))
        stone(f"Roof {level}", profile, .97)

    for level, (bottom, top, width) in enumerate(
        ((1.209, 1.634, .565), (1.957, 2.104, .475), (2.377, 2.524, .415)), 1
    ):
        wall(f"Body {level}", bottom, top, width, .008, 1.07)

    stone("Squared crown seat", [
        (2.798, .35), (2.826, .37), (2.886, .39), (2.904, .38),
        (2.924, .395), (2.953, .39), (2.984, .30), (2.999, .22),
    ], .97)
    angles = tuple(index * pi / 8 for index in range(16))
    solid("Worn crown", [
        [(offset + radius * cos(angle) * (1 + .09 * sin(3 * angle)),
          radius * sin(angle), z) for angle in angles]
        for z, radius, offset in ((2.996, .109, 0), (3.031, .108, 0),
                                  (3.047, .086, .003), (3.082, .10, .013),
                                  (3.12, .12, .009), (3.154, .09, -.013),
                                  (3.185, .058, -.017), (HEIGHT, .006, -.023))
    ], .93)

    granite = bpy.data.materials.new("Granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for vertex, color in zip(obj.data.vertices, colors.data):
            variation = .18 * noise_vector(vertex.co * 9).x + .11 * noise_vector(vertex.co * 38).y
            tone = obj["tone"] * (1 + variation)
            color.color = (.42 * tone, .375 * tone, .309 * tone, 1)
        obj.data.materials.append(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = foundation
    bpy.ops.object.join()
    bpy.context.object.name = "Yeonjuam pagoda"


def verify(scene):
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + .68) < .001
        assert abs(max(p[axis] for p in points) - .68) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in (Vector((1, 0, 0)), Vector((-1, 0, 0)),
                    Vector((0, 1, 0)), Vector((0, -1, 0))):
        def reach(z, offset=0):
            tangent = Vector((-outward.y, outward.x, 0))
            origin = outward * 3 + tangent * offset + Vector((0, 0, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, -outward)
            assert hit, (z, offset)
            return point.dot(outward)

        assert reach(.98) > reach(.60) + .18  # Coping projects beyond the single pedestal.
        for index in range(6):
            center = (index - 2.5) * .16
            assert reach(.177, center) - reach(.177, center + .08) > .009
        for start, widths, eave, _, lift in ROOFS:
            for index, width in enumerate(widths):
                assert abs(reach(start + (index + .5) * COURSE) - width / 2) < .002
            lip = start + len(widths) * COURSE
            assert abs(reach(lip + .083) - eave / 2) < .002
            assert reach(lip + .109 + lift * .45, eave * .451) > reach(lip + .109 + lift * .45)

    print("Reimport verified centered ground origin, total height, projecting coping, six foundation petals per face, diminishing upturned eaves and 4/3/3 soffit courses on all sides.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 600
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .4

    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 510
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (-.83, -8, 2.02), (0, 0, 1.58), 3.62),
        ("soffits", (3.4, -6, .82), (0, 0, 2.21), 1.70),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
