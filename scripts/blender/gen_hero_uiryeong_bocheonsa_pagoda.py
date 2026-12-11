"""Generate the Bocheonsa pagoda. Use -- --review to check and render the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "uiryeong-bocheonsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# KHS catalogue dimensions in meters. The transverse span is estimated equal.
DEPTH = 2.43
HEIGHT = 4.34
STEP = .032
# Soffit base, body span, eave span, top elevation, roof seat span.
ROOFS = (
    (2.45, .80, 1.35, 2.94, .69),
    (3.25, .64, 1.15, 3.67, .51),
    (3.91, .50, .93, 4.22, .32),
)


def stone(name, rings, material, shade=1):
    count = len(rings[0])
    points = [p for ring in rings for p in ring]
    faces = [tuple(reversed(range(count)))]
    for start in range(0, len(points) - count, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + i, start + j, start + count + j, start + count + i))
    faces.append(tuple(range(len(points) - count, len(points))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        p = vertex.co
        tone = shade * (1 + .23 * noise_vector(p * 3.7)[0] + .14 * noise_vector(p * 25)[1])
        color.color = (.39 * tone, .365 * tone, .33 * tone, 1)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)


def square(z, span, lift=0, recess=0, middle=False):
    half = span / 2
    points = []
    for side in range(4):
        for u in (-1, -.90, -.87, -.68, -.22, -.15, -.11, 0, .11, .15, .22, .68, .87, .90):
            relief = abs(u) >= .90 or (middle and abs(u) <= .11)
            t = u * half
            n = half - (0 if relief else recess)
            x, y = ((t, -n), (n, t), (-t, n), (-n, -t))[side]
            points.append((x, y, z + lift * u**6))
    return points


def slab(name, bounds, bottom, top, material, shade=1):
    x0, x1, y0, y1 = bounds
    bevel = .012
    rings = []
    for z, inset in ((bottom, bevel), (bottom + bevel, 0), (top - bevel, 0), (top, bevel)):
        rings.append([(x0 + inset, y0 + inset, z), (x1 - inset, y0 + inset, z),
                      (x1 - inset, y1 - inset, z), (x0 + inset, y1 - inset, z)])
    stone(name, rings, material, shade)


def course_span(body, eave, course):
    return body + .035 + (eave - body - .13) * course / 4


def build(material):
    half = DEPTH / 2
    for x in (-1, 1):
        for y in (-1, 1):
            x0, x1 = sorted((x * .92, x * half))
            y0, y1 = sorted((y * .92, y * half))
            slab("Corner footing block", (x0, x1, y0, y1), 0, .15, material, .82)
    stone("Lower pedestal with center pilasters", [
        square(.042, 2.29), square(.18, 2.35),
        square(.205, 2.27, recess=.023, middle=True),
        square(.39, 2.27, recess=.023, middle=True),
    ], material, .94)

    # Two full-length side slabs hold two shorter inserts between them.
    for label, bounds, shade in (
        ("Left strip", (-half, -.61, -half, half), .94),
        ("Right strip", (.61, half, -half, half), .99),
        ("Front insert", (-.606, .606, -half, -.004), .91),
        ("Back insert", (-.606, .606, .004, half), .96),
    ):
        slab(label, bounds, .39, .58, material, shade)

    stone("Lower cap seats and upper pedestal", [
        square(.58, 1.65), square(.606, 1.65),
        square(.606, 1.55), square(.637, 1.55),
        square(.637, 1.51, recess=.023), square(1.56, 1.51, recess=.023),
    ], material)
    stone("Upper pedestal cap", [square(z, span) for z, span in (
        (1.56, 1.58), (1.598, 1.58), (1.598, 1.75), (1.714, 1.75),
        (1.728, 1.71), (1.728, .93), (1.754, .93), (1.754, .85), (1.778, .85),
    )], material, .92)

    bottom = 1.778
    for index, (base, body, eave, top, seat) in enumerate(ROOFS, 1):
        stone(f"Body stone {index}", [
            square(bottom, body, recess=.017), square(base, body, recess=.017),
        ], material)
        profile = []
        for course in range(5):
            z = base + course * STEP
            span = course_span(body, eave, course)
            profile.extend((square(z, span), square(z + STEP, span)))
        lip = base + 5 * STEP
        profile.extend((
            square(lip, eave - .036, .031),
            square(lip + .021, eave, .047),
            square(lip + .075, eave - .014, .046),
            square(lip + .088, eave * .87, .022),
            square(lip + .108, eave * .73, .009),
            square(top - .031, seat + .05),
            square(top - .031, seat),
            square(top, seat),
        ))
        stone(f"Roof stone {index}", profile, material, .88)
        bottom = top

    stone("Surviving square finial base", [
        square(z, span) for z, span in ((4.22, .268), (4.25, .274), (4.326, .26), (HEIGHT, .234))
    ], material, .93)


def verify(scene):
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-DEPTH / 2, DEPTH / 2), (-DEPTH / 2, DEPTH / 2), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def edge(direction, z, offset=0):
        tangent = Vector((-direction.y, direction.x, 0))
        start = 2 * direction + offset * tangent + Vector((0, 0, z))
        hit, point, *_ = scene.ray_cast(depsgraph, start, -direction)
        assert hit
        return point.dot(direction)

    for direction in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        for base, body, eave, *_ in ROOFS:
            for course in range(5):
                extent = edge(direction, base + (course + .5) * STEP)
                assert abs(extent - course_span(body, eave, course) / 2) < .001
            assert abs(edge(direction, base + 5 * STEP + .021) - eave / 2) < .001
        assert edge(direction, .30) > edge(direction, .30, .45) + .02
        assert abs(edge(direction, 1.10) - edge(direction, 1.10, .45)) < .001

    for x, y, cap_height in ((0, -.9, .58), (0, .9, .58), (-.9, 0, .58),
                             (.9, 0, .58), (.608, -.9, .39)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, .8), (0, 0, -1))
        assert hit and abs(point.z - cap_height) < .001, (x, y, point.z)
    print("Reimport passed: bounds, 60 soffit levels, 12 eave extents, pilasters and cap seam.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.54, .59, .65, 1)
    background.inputs["Strength"].default_value = .5

    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 570
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (3.6, -8, 3), (0, 0, 2.16), 4.96),
        ("soffits", (3.6, -5.8, 1.35), (0, 0, 3.30), 2.38),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal with center pilasters"]
    bpy.ops.object.join()
    bpy.context.object.name = "Bocheonsa pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
