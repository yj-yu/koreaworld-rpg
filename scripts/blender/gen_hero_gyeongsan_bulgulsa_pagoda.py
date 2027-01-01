"""Build the Bulgulsa pagoda. Pass -- --review to check and render the exported GLB."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ASSET_ID = "gyeongsan-bulgulsa-pagoda"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SQUARE = ((-1, -1), (1, -1), (1, 1), (-1, 1))

# Representative dimensions from the 2011 survey (pp. 88-91, 106).
# Body bottom, body height and width, roof height and span,
# fourth corbel span, and the width of the seat atop the roof.
STORIES = (
    (1.794, .624, .665, .363, 1.233, .976, .730),
    (2.781, .246, .589, .331, 1.031, .786, .658),
    (3.358, .192, .465, .279, .878, .628, .484),
)


def stone(name, profile, outline=SQUARE):
    """Loft closed rings of (height, span, eave-corner rise)."""
    vertices = [
        (x * span / 2, y * span / 2, z + rise * min(abs(x), abs(y)) ** 4)
        for z, span, rise in profile for x, y in outline
    ]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for ring in range(len(profile) - 1):
        for index in range(count):
            start = ring * count
            a, b = start + index, start + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def flat_stone(name, profile, outline=SQUARE):
    return stone(name, [(z, span, 0) for z, span in profile], outline)


def pilastered_stone(name, bottom, top, span, corner, center, depth):
    corner_shoulder = 1 - 2 * corner / span
    center_shoulder = center / span
    bevel = .014
    if center:
        middle = [(-center_shoulder - bevel, 0), (-center_shoulder, depth),
                  (center_shoulder, depth), (center_shoulder + bevel, 0)]
    else:
        middle = [(0, 0)]
    face = [(-1, depth), (-corner_shoulder, depth), (-corner_shoulder + bevel, 0),
            *middle, (corner_shoulder - bevel, 0), (corner_shoulder, depth)]
    outline = [(u, -1 + 2 * (depth - relief) / span) for u, relief in face]
    square = outline + [(-y, x) for x, y in outline]
    square += [(-x, -y) for x, y in square]
    flat_stone(name, [(bottom, span), (top, span)], square)


def roof(index, bottom, height, body, eave, corbel, seat):
    tread = .68 * (corbel - body) / 8
    riser = .48 * height / 4
    first = body / 2 + (corbel - body) / 2 - 3 * tread
    rings = [(bottom, body, 0)]
    for step in range(4):
        width = 2 * (first + step * tread)
        rings.extend([(bottom + step * riser, width, 0),
                      (bottom + (step + 1) * riser, width, 0)])
    lift = (.036, .028, .027)[index - 1]
    rings.extend([
        (bottom + 4 * riser, eave - .044, 0),
        (bottom + height * .63, eave, lift * .35),
        (bottom + height * .74, eave - .028, lift),
        (bottom + height * .78, eave * .79 + seat * .21, lift * .43),
        (bottom + height * .86, eave * .39 + seat * .61, lift * .10),
        (bottom + height * .95, seat + .040, 0),
        (bottom + height, seat, 0),
    ])
    edge = [(u, -1) for u in (-1, -.8, -.55, -.25, 0, .25, .55, .8)]
    outline = edge + [(-y, x) for x, y in edge]
    outline += [(-x, -y) for x, y in outline]
    stone(f"roof-{index}", rings, outline)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    base = flat_stone("footing", [(0, 2.41), (.021, 2.47), (.143, 2.46), (.216, 2.39)])
    flat_stone("lower-pedestal-sill", [(.216, 2.18), (.243, 2.19), (.325, 2.18),
                                       (.338, 2.09)])
    pilastered_stone("lower-pedestal", .338, .560, 2.09, .19, .17, .015)
    flat_stone("lower-pedestal-cap", [
        (.560, 2.17), (.574, 2.20), (.677, 2.20), (.696, 2.18),
        (.738, 1.43), (.756, 1.40), (.762, 1.31),
    ])
    pilastered_stone("upper-pedestal", .762, 1.565, 1.245, .146, .147, .017)
    flat_stone("upper-pedestal-cap", [
        (1.565, 1.32), (1.606, 1.32), (1.607, 1.39), (1.652, 1.57),
        (1.710, 1.57), (1.756, .774), (1.771, .760), (1.794, .708),
    ])
    for index, (bottom, height, body, roof_height, eave, corbel, seat) in enumerate(STORIES, 1):
        corner = (.096, .099, .068)[index - 1]
        pilastered_stone(f"body-{index}", bottom, bottom + height, body, corner, 0, .014)
        roof(index, bottom + height, roof_height, body, eave, corbel, seat)
    flat_stone("finial-base", [(3.829, .365), (3.968, .365), (3.991, .408),
                                (4.008, .425), (4.027, .425)])
    chamfered = ((-.78, -1), (.78, -1), (1, -.78), (1, .78),
                 (.78, 1), (-.78, 1), (-1, .78), (-1, -.78))
    flat_stone("remaining-crown", [(4.027, .268), (4.079, .261), (4.133, .225),
                                  (4.150, .172)], chamfered)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = ASSET_ID
    colors = base.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(base.data.vertices, colors.data):
        variation = noise_vector(vertex.co * 7).x
        warm = noise_vector(vertex.co * 2).y
        tone = .32 + .036 * variation
        color.color = (tone * 1.05 + warm * .012, tone, tone * .91 - warm * .014, 1)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    color_input = nodes.new("ShaderNodeVertexColor")
    color_input.layer_name = colors.name
    material.node_tree.links.new(color_input.outputs["Color"], shader.inputs["Base Color"])
    base.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-1.235, 1.235), (-1.235, 1.235), (0, 4.15))):
        assert abs(min(co[axis] for co in vertices) - low) < 1e-4
        assert abs(max(co[axis] for co in vertices) - high) < 1e-4

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for bottom, height, body, roof_height, eave, corbel, _ in STORIES:
        roof_bottom = bottom + height
        tread = .68 * (corbel - body) / 8
        riser = .48 * roof_height / 4
        for step in range(4):
            width = corbel / 2 - (3 - step) * tread
            z = roof_bottom + (step + .5) * riser
            for sign in (-1, 1):
                hit, point, *_ = scene.ray_cast(depsgraph, (0, sign * 3, z), (0, -sign, 0))
                assert hit and abs(abs(point.y) - width) < 1e-4, (point, width)
        hit, point, *_ = scene.ray_cast(depsgraph, (0, -3, roof_bottom + .63 * roof_height),
                                        (0, 1, 0))
        assert hit and abs(abs(point.y) - eave / 2) < 1e-4
    for x, depth in ((0, .6225), (.27, .6055), (.55, .6225)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -3, 1.1), (0, 1, 0))
        assert hit and abs(abs(point.y) - depth) < 1e-4
    print("Verified export bounds, 24 corbel samples, three eave spans and upper pedestal relief.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.001))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.22, .20, .17, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.66, .75, .90, 1)
    background.inputs[1].default_value = .44
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.45, .68, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.0
    sun.data.angle = .12
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 820, 900
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("approach", (.15, -10, 3.4), (0, 0, 2.08), 4.72),
        ("roof-detail", (1.75, -5, 1.93), (0, 0, 2.70), 1.92),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET_ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
