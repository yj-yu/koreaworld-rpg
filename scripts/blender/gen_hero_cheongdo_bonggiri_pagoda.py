"""Build the Bonggi-ri pagoda. Use -- --review to check and render its exported GLB."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ASSET_ID = "cheongdo-bonggiri-pagoda"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Representative NRICH 2010 dimensions, pp. 149-152. Body height, span,
# corner relief width/depth, roof height and span, and support rise/run.
STORIES = (
    (1.106, 1.154, .228, .028, .622, 2.023, .052, .061),
    (.382, .905, .186, .018, .561, 1.733, .046, .060),
    (.331, .721, .158, .020, .540, 1.420, .040, .050),
)
BASE_SPAN = 3.590
HEIGHT = 5.522
BODY_START = 1.980
UPPER_PANEL_START = .670
SQUARE = ((-1, -1), (1, -1), (1, 1), (-1, 1))
EAVE_EDGE = [(u, -1) for u in (-1, -.83, -.60, -.32, 0, .32, .60, .83)]


def around(edge):
    return edge + [(-y, x) for x, y in edge] + [
        (-x, -y) for x, y in edge
    ] + [(y, -x) for x, y in edge]


def stone(name, profile, outline=SQUARE):
    """Loft closed square rings with optional local uplift at the eave corners."""
    vertices = [
        (x * span / 2, y * span / 2, z + lift * min(abs(x), abs(y)) ** 6)
        for z, span, lift in profile for x, y in outline
    ]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for ring in range(len(profile) - 1):
        start = ring * count
        for index in range(count):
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


def pilastered_edge(span, corner, depth, centers=(), pillar_width=0, joints=()):
    half = span / 2
    shoulder = half - corner
    bevel = .008
    edge = [(-half, 0), (-shoulder, 0), (-shoulder + bevel, depth)]
    for center in centers:
        left, right = center - pillar_width / 2, center + pillar_width / 2
        edge.extend([(left - bevel, depth), (left, 0), (right, 0), (right + bevel, depth)])
    for joint in joints:
        edge.extend([(joint - .007, depth), (joint, depth + .009), (joint + .007, depth)])
    edge.extend([(shoulder - bevel, depth), (shoulder, 0)])
    return [(x / half, -1 + inset / half) for x, inset in sorted(edge)]


def pedestal_panel(name, bottom, height, span, corner, depth, center, pillar_width,
                   *, surveyed_east=False):
    joints = (-center - .17, center + .17)
    edge = pilastered_edge(span, corner, depth, (-center, center), pillar_width, joints)
    outline = around(edge)
    if surveyed_east:
        # NRICH p. 167. East edge runs south to north. The northern pilaster
        # sits on the corner block, above the joint in plan.
        east = pilastered_edge(span, corner, depth, (-.318, .337), pillar_width,
                               (-.470, .215))
        outline[len(edge):2 * len(edge)] = [(-y, x) for x, y in east]
    flat_stone(name, [(bottom, span), (bottom + height, span)], outline)


def add_roof(index, bottom, body_span, height, eave, rise, run, seat):
    # The survey shows level undersides, five corbels, a broad eave and two seats.
    first = body_span + .12
    rings = [(bottom, first, 0)]
    for step in range(5):
        width = first + step * 2 * run
        if step:
            rings.append((bottom + step * rise, width, 0))
        rings.append((bottom + (step + 1) * rise, width, 0))
    lip = eave - .064
    rings.extend([
        (bottom + 5 * rise, lip, 0),
        (bottom + height * .65, eave, .036),
        (bottom + height * .70, eave - .080, .025),
        (bottom + height * .76, lip * .70 + seat * .30, .012),
        (bottom + height * .84, seat + .145, 0),
        (bottom + height * .92, seat + .145, 0),
        (bottom + height * .92, seat, 0),
        (bottom + height, seat, 0),
    ])
    stone(f"roof-{index}", rings, around(EAVE_EDGE))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    base = flat_stone("footing", [(0, BASE_SPAN), (.139, BASE_SPAN), (.154, 3.576)])
    pedestal_panel("lower-pedestal", .154, .230, 3.488, .249, .025, .648, .218)
    flat_stone("lower-cap", [
        (.384, 3.579), (.396, 3.590), (.505, 3.590), (.527, 3.560),
        (.550, 2.545), (.579, 2.533), (.612, 2.457), (.612, 2.370),
        (.670, 2.370),
    ])
    pedestal_panel("upper-pedestal", UPPER_PANEL_START, .935, 2.288, .218,
                    .051, .453, .221, surveyed_east=True)
    flat_stone("upper-cap", [
        (1.605, 2.352), (1.711, 2.352), (1.711, 2.483), (1.830, 2.483),
        (1.846, 2.461), (1.856, 1.395), (1.931, 1.395), (1.931, 1.236),
        (BODY_START, 1.236),
    ])

    bottom = BODY_START
    for index, (body_height, span, corner, depth, roof_height, eave, rise, run) in enumerate(STORIES, 1):
        roof_bottom = bottom + body_height
        flat_stone(f"body-{index}", [(bottom, span), (roof_bottom, span)],
                   around(pilastered_edge(span, corner, depth)))
        add_roof(index, roof_bottom, span, roof_height, eave, rise, run,
                 (1.000, .815, .506)[index - 1])
        bottom = roof_bottom + roof_height

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = ASSET_ID
    colors = base.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(base.data.vertices, colors.data):
        grain = noise_vector(vertex.co * 9).x
        weathering = noise_vector(vertex.co * 2.6).y
        tone = .285 + .043 * grain + .060 * weathering
        color.color = (tone * 1.08, tone, tone * .85, 1)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color_input = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_input.layer_name = colors.name
    material.node_tree.links.new(color_input.outputs["Color"], shader.inputs["Base Color"])
    base.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def check_geometry(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    half = BASE_SPAN / 2
    for axis, (low, high) in enumerate(((-half, half), (-half, half), (0, HEIGHT))):
        assert abs(min(co[axis] for co in vertices) - low) < 1e-4
        assert abs(max(co[axis] for co in vertices) - high) < 1e-4

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def check_face(x, z, span, inset=0):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -4, z), (0, 1, 0))
        assert hit and abs(point.y - (-span / 2 + inset)) < 1e-4, point

    bottom = BODY_START
    for body_height, span, _, depth, roof_height, eave, rise, run in STORIES:
        check_face(0, bottom + .5 * body_height, span, depth)
        roof_bottom = bottom + body_height
        for step in range(5):
            check_face(0, roof_bottom + (step + .5) * rise, span + .12 + step * 2 * run)
        check_face(0, roof_bottom + .65 * roof_height, eave)
        bottom = roof_bottom + roof_height
    for span, center, relief, z in (
        (3.488, .648, .025, .269),
        (2.288, .453, .051, 1.137),
    ):
        for x in (-center, center):
            check_face(x, z, span)
        check_face(0, z, span, relief)
    for turn in range(4):
        centers = (-.318, .337) if turn == 1 else (-.453, .453)
        for along in centers:
            start, direction = Vector((along, -4, 1.137)), Vector((0, 1, 0))
            for _ in range(turn):
                start = Vector((-start.y, start.x, start.z))
                direction = Vector((-direction.y, direction.x, 0))
            hit, point, *_ = scene.ray_cast(depsgraph, start, direction)
            assert hit and abs((point - start).length - (4 - 1.144)) < 1e-4
    for along in (-.470, .215):
        hit, point, *_ = scene.ray_cast(depsgraph, (4, along, 1.137), (-1, 0, 0))
        assert hit and abs(point.x - (1.144 - .051 - .009)) < 1e-4
    print("Verified bounds, three body widths and eaves, 15 corbel steps, eight upper pilasters, and two east joints.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    check_geometry(scene)

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.001))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.19, .21, .15, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.66, .75, .90, 1)
    background.inputs[1].default_value = .40
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.75, .39, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.0
    sun.data.angle = .12
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 850, 920
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("revision-approach", (-7.6, -10, 3.72), (0, 0, 2.74), 6.34),
        ("revision-east-pedestal", (7.8, -2.4, 2.05), (0, 0, 1.14), 4.1),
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
