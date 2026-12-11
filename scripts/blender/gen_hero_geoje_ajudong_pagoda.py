"""Build the present Aju-dong pagoda. Pass -- --review to check the exported mesh."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "geoje-ajudong-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.03
# Body base, roof underside, roof seat, body span, eave span, upturn.
STORIES = (
    (.018, .64, 1.075, .67, 1.30, .036),
    (1.074, 1.54, 1.94, .455, 1.07, .031),
    (1.939, 2.32, 2.52, .38, .78, .027),
)
SAMPLES = (-1, -.91, -.77, -.57, -.34, -.20, -.10, 0, .10, .20, .34, .57, .77, .91)
STEP = .023


def side_point(side, along, outward, z):
    x, y = ((along, -outward), (outward, along),
            (-along, outward), (-outward, -along))[side]
    return x, y, z


def solid(name, rings):
    size = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(size)))]
    for start in range(0, len(vertices) - size, size):
        for i in range(size):
            a = start + i
            b = start + (i + 1) % size
            faces.append((a, b, b + size, a + size))
    faces.append(tuple(range(len(vertices) - size, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def masonry(name, profiles):
    # Profile entries are elevation, span, upturn, and inward face relief.
    rings = []
    for z, span, lift, relief in profiles:
        half = span / 2
        rings.append([
            side_point(side, t * half, half - relief * max(0, 1 - (abs(t) / .77)**8),
                       z + lift * t**6)
            for side in range(4) for t in SAMPLES
        ])
    return solid(name, rings)


def roof(level, z, seat, span, lift):
    # Four progressively projecting soffit courses beneath the eave fascia.
    profiles = []
    for step, fraction in enumerate((.61, .70, .79, .88)):
        low = z + step * STEP
        profiles.extend(((low, span * fraction - .009, 0, 0),
                         (low + .004, span * fraction, 0, 0),
                         (low + STEP - .004, span * fraction, 0, 0),
                         (low + STEP, span * fraction - .009, 0, 0)))

    fascia = z + 4 * STEP
    profiles.extend((
        (fascia, span * .98, lift, 0),
        (fascia + .015, span, lift, 0),
        (fascia + .049, span * .992, lift, 0),
        (fascia + .062, span * .964, lift * .87, 0),
        (fascia + .062 + .42 * (seat - fascia - .086), span * .77, lift * .48, 0),
        (seat - .024, span * .57, lift * .12, 0),
        (seat, span * .46, 0, 0),
    ))
    obj = masonry(f"Roof stone {level}", profiles)
    if level == 1:
        # Rear photo shows a shallow scallop interrupting the lowest fascia.
        for ring in (16, 17, 18, 19):
            for i, t in enumerate(SAMPLES):
                weight = max(0, 1 - abs(t) / .30)**1.4
                point = obj.data.vertices[ring * 4 * len(SAMPLES) + 2 * len(SAMPLES) + i].co
                point.y -= (.042 if ring in (16, 17) else .019) * weight
                point.z += (.027 if ring in (16, 17) else .010) * weight


def build():
    footing = masonry("Low setting stone", ((0, .79, 0, 0), (.027, .79, 0, 0)))
    for level, (bottom, z, seat, width, eave, lift) in enumerate(STORIES, 1):
        masonry(f"Body stone {level}", (
            (bottom, width * .98, 0, 0),
            (bottom + .018, width, 0, .012),
            (z - .019, width * .965, 0, .012),
            (z + .003, width * .956, 0, 0),
        ))
        roof(level, z, seat, eave, lift)

    solid("Rounded replacement crown", [
        [(radius * cos(angle) * (1 + .045 * cos(3 * angle + z * 4)) + offset,
          radius * .88 * sin(angle), z)
         for i in range(40) for angle in (i * pi / 20,)]
        for z, radius, offset in (
            (2.518, .112, 0), (2.553, .132, 0), (2.584, .143, .001),
            (2.62, .159, .004), (2.69, .170, .006), (2.77, .165, .011),
            (2.85, .144, .017), (2.93, .106, .023), (2.99, .070, .024),
            (3.018, .040, .024), (HEIGHT, .019, .020),
        )
    ])

    granite = bpy.data.materials.new("Granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Stone"
    granite.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        crown = obj.name.startswith("Rounded")
        for vertex, color in zip(obj.data.vertices, colors.data):
            p = vertex.co
            tone = 1 + .23 * noise(p * 8) + .14 * noise(p * 39)
            rgb = (.29, .303, .247) if crown else (.43, .424, .396)
            color.color = tuple(channel * tone for channel in rgb) + (1,)
        obj.data.materials.append(granite)
        if crown:
            for polygon in obj.data.polygons:
                polygon.use_smooth = True

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = "Aju-dong three-story pagoda"


def verify(scene):
    points = [o.matrix_world @ v.co for o in scene.objects for v in o.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + .65) < .001
        assert abs(max(p[axis] for p in points) - .65) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in range(4):
        direction = Vector(side_point(side, 0, -1, 0))

        def reach(z, offset=0):
            origin = Vector(side_point(side, offset, 3, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit, (side, z)
            return -point.dot(direction)

        for bottom, z, _, body_span, eave, _ in STORIES:
            for step, fraction in enumerate((.61, .70, .79, .88)):
                assert abs(reach(z + step * STEP + .011) - eave * fraction / 2) < .002
            center = reach((bottom + z) / 2)
            corner_zone = reach((bottom + z) / 2, body_span * .445)
            assert corner_zone - center > .009
            assert abs(reach(z + 4 * STEP + .033, eave * .17) - eave / 2) < .007

        if side == 2:
            z = STORIES[0][1] + 4 * STEP + .037
            assert reach(z, .23) - reach(z) > .018

    print("Reimport verified 3.03 m height, centered base, three eave spans, "
          "four soffit steps per roof and face, recessed bodies and rear fascia notch.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .45

    bpy.ops.object.light_add(type="AREA", location=(-3, -3.4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 480
    light.data.size = 3
    bpy.ops.object.light_add(type="AREA", location=(-1.7, 4, 2.2))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((0, 0, 1.3)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = 210
    fill.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (3.4, -7, 2.6), (0, 0, 1.52), 3.55),
        ("rear-soffits", (-2.4, 6, 1.34), (0, 0, 1.42), 2.32),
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
