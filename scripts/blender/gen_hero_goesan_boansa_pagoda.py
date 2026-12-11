"""Build the Boansa pagoda. Pass -- --review to check and render its export."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "goesan-boansa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

HEIGHT = 3.25
BASE = (1.54, 1.86)
FIRST_BODY = (.60, .61)
NICHE_CENTER = 1.40
# Soffit base, course widths, eave width, next stone's seat.
ROOFS = (
    (1.67, (.65, .75, .85), 1.07, 1.98),
    (2.23, (.53, .65), .90, 2.49),
    (2.70, (.45, .56), .76, 2.95),
)
COURSE_HEIGHT = .043
SIDE_SAMPLES = (-1, -.88, -.65, -.32, 0, .32, .65, .88)


def stone(name, profile, tone, wear=.008):
    """Make a closed stone from horizontal sections with softened corners."""
    vertices = []
    for z, width, depth, lift in profile:
        for side in range(4):
            for u in SIDE_SAMPLES:
                # Chamfer the corners and raise the outer ends of the eaves.
                tangent = u * (1 - .030 * abs(u)**12)
                normal = 1 - .030 * abs(u)**12
                x, y = ((tangent, -normal), (normal, tangent),
                        (-tangent, normal), (-normal, -tangent))[side]
                point = Vector((x * width / 2, y * depth / 2, z + lift * abs(u)**6))
                drift = noise_vector(point * 8)
                # Keep section elevations exact at mid-face for profile checks.
                point.x += wear * drift.x * abs(u)
                point.y += wear * drift.y * abs(u)
                point.z += wear * drift.z * abs(u) if 0 < z < HEIGHT else 0
                vertices.append(point)
    ring_size = 4 * len(SIDE_SAMPLES)
    faces = [tuple(reversed(range(ring_size)))]
    for start in range(0, len(vertices) - ring_size, ring_size):
        for offset in range(ring_size):
            a = start + offset
            b = start + (offset + 1) % ring_size
            faces.append((a, b, b + ring_size, a + ring_size))
    faces.append(tuple(range(len(vertices) - ring_size, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["tone"] = tone
    return obj


def block(name, bottom, top, width, depth, tone, bevel=.016, wear=.008):
    return stone(name, [
        (bottom, width - bevel * 2, depth - bevel * 2, 0),
        (bottom + bevel, width, depth, 0),
        (top - bevel, width, depth, 0),
        (top, width - bevel * 2, depth - bevel * 2, 0),
    ], tone, wear)


def carve_niche(body):
    # Blender -Y is the approach side and exports to local glTF +Z.
    for width, height, back in ((.11, .11, -.282), (.07, .10, -.240)):
        front = -.42
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, (front + back) / 2, NICHE_CENTER))
        cutter = bpy.context.object
        cutter.dimensions = (width, back - front, height)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bevel = cutter.modifiers.new("Worn niche corners", "BEVEL")
        bevel.width = .005
        bevel.segments = 2
        bpy.context.view_layer.objects.active = body
        recess = body.modifiers.new("Cut niche step", "BOOLEAN")
        recess.operation = "DIFFERENCE"
        recess.object = cutter
        bpy.ops.object.modifier_apply(modifier=recess.name)
        bpy.data.objects.remove(cutter, do_unlink=True)


def build(material):
    block("Natural foundation stone", 0, .17, *BASE, .88, .036, .02)
    # Four slabs with south and north overlapping the ends of the side slabs.
    for sign in (-1, 1):
        panel = block("End panel", .168, .87, 1.03, .17, .95, .026)
        panel.location.y = sign * .481
        side = block("Side panel", .168, .87, .15, .784, .96, .020)
        side.location.x = sign * .439
        for x in (-.433, .433):
            pilaster = block("Corner pilaster relief", .18, .85, .117, .043, 1, .013)
            pilaster.location.x = x
            pilaster.location.y = sign * .562

    block("Pedestal cap", .865, 1.015, 1.19, 1.25, .85, .023, .014)
    body = block("First body", 1.011, 1.675, *FIRST_BODY, 1.04, .025)
    carve_niche(body)
    block("Second body", 1.975, 2.235, .50, .50, 1.06, .022)
    block("Third body", 2.485, 2.705, .414, .42, .98, .023)

    for level, (bottom, widths, eave, top) in enumerate(ROOFS, 1):
        profile = []
        for course, width in enumerate(widths):
            z = bottom + course * COURSE_HEIGHT
            profile.extend([(z, width - .012, width - .012, 0),
                            (z + .009, width, width, 0),
                            (z + COURSE_HEIGHT, width, width, 0)])
        z = bottom + len(widths) * COURSE_HEIGHT
        profile.extend([(z + .030, eave - .06, eave - .06, .014),
                        (z + .058, eave, eave, .034),
                        (z + .086, eave - .026, eave - .026, .035),
                        (top - .017, widths[0] + .025, widths[0] + .025, .004),
                        (top, widths[0] + .008, widths[0] + .008, 0)])
        stone(f"Roof {level}", profile, .91, .014)

    stone("Crown base", [
        (2.947, .31, .32, 0), (2.972, .32, .33, 0),
        (3.16, .324, .334, 0), (3.19, .38, .38, 0),
        (3.224, .39, .39, 0), (HEIGHT, .34, .35, 0),
    ], .86, .010)

    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
        for vertex, color in zip(obj.data.vertices, colors.data):
            position = vertex.co + obj.location
            variation = .20 * noise_vector(position * 5).x + .11 * noise_vector(position * 29).y
            tone = obj["tone"] * (1 + variation)
            color.color = (.43 * tone, .384 * tone, .327 * tone, 1)
        obj.data.materials.clear()
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    bpy.context.object.name = "Boansa pagoda"


def verify(scene):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis, span in enumerate(BASE):
        assert abs(max(p[axis] for p in points) - span / 2) < .015
        assert abs(min(p[axis] for p in points) + span / 2) < .015

    def surface(x, z, direction=-1):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, direction * 2, z), (0, -direction, 0))
        assert hit, (x, z, direction)
        return direction * point.y

    assert abs(surface(0, NICHE_CENTER) - .240) < .002
    assert abs(surface(.044, NICHE_CENTER) - .282) < .002
    assert abs(surface(.080, NICHE_CENTER) - .305) < .010
    assert abs(surface(0, NICHE_CENTER, 1) - .305) < .010
    for bottom, widths, eave, _ in ROOFS:
        for course, width in enumerate(widths):
            z = bottom + (course + .5) * COURSE_HEIGHT
            assert abs(surface(0, z) - width / 2) < .002
        eave_z = bottom + len(widths) * COURSE_HEIGHT + .058
        assert abs(surface(0, eave_z) - eave / 2) < .002
    print("Reimport verified ground origin, envelope, three diminishing eaves, 3/2/2 soffits and two-stage front recess.")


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
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .35

    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 650
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("southwest", (-3.7, -8, 2.45), (0, 0, 1.62), 3.85),
        ("niche", (-.34, -1.6, 1.62), (0, -.305, NICHE_CENTER), .41),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
