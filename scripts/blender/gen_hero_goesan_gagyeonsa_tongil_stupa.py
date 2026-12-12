"""Build the restored Tongil stupa from original geometry and optionally review the GLB."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ID = "goesan-gagyeonsa-tongil-stupa"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
SAMPLES_PER_FACE = 16
SAMPLES = 8 * SAMPLES_PER_FACE
HEIGHT = 2.30


def build():
    vertices, faces, colors = [], [], []
    step = math.tau / 8
    phase = -math.pi / 2 - step / 2

    def course(profile, tone, petal_direction=0):
        """Join octagonal rings with optional relief on faces and roof hips."""
        start = len(vertices)
        for height, radius, petals, hips in profile:
            for i in range(SAMPLES):
                side, offset = divmod(i, SAMPLES_PER_FACE)
                fraction = offset / SAMPLES_PER_FACE
                a = phase + step * side
                b = a + step
                x = math.cos(a) * (1 - fraction) + math.cos(b) * fraction
                y = math.sin(a) * (1 - fraction) + math.sin(b) * fraction
                lobe = abs(math.sin(2 * math.pi * fraction)) ** 1.8
                corner = max(0, 1 - min(fraction, 1 - fraction) / .27) ** 2
                hip = side if fraction < .5 else (side + 1) % 8
                lift = hips * corner * (1 if hip in (0, 3, 4, 6) else .40)
                r = radius + petals * lobe
                petal_tip = petal_direction * petals * .58 * lobe
                vertices.append((r * x, r * y, height + lift + petal_tip))
                mottling = 1 + .045 * math.sin(i * 2.71 + height * 59)
                colors.append(tuple(channel * mottling for channel in tone))
        faces.append(tuple(range(start + SAMPLES - 1, start - 1, -1)))
        for ring in range(len(profile) - 1):
            lower = start + ring * SAMPLES
            upper = lower + SAMPLES
            for i in range(SAMPLES):
                j = (i + 1) % SAMPLES
                faces.append((lower + i, lower + j, upper + j, upper + i))
        faces.append(tuple(range(upper, upper + SAMPLES)))

    def plain(points, tone):
        course([(z, r, 0, 0) for z, r in points], tone)

    granite = (.32, .34, .334)
    base = (.245, .263, .25)
    lotus = (.29, .31, .306)
    roof = (.278, .30, .297)
    # The footing and lower pedestal are treated as one visible stone assembly.
    plain([(0, .86), (.045, .86), (.072, .835), (.077, .71), (.251, .70)], base)
    course([(.249, .675, 0, 0), (.270, .684, .012, 0),
            (.310, .699, .027, 0), (.362, .688, .034, 0),
            (.399, .650, .024, 0), (.420, .595, .009, 0),
            (.453, .485, 0, 0)], lotus, petal_direction=-1)
    plain([(.451, .479), (.477, .445), (.509, .426), (.520, .427),
           (.529, .445), (.564, .441), (.578, .396)], granite)
    plain([(.575, .383), (.591, .375), (.901, .378), (.916, .392)], granite)
    plain([(.914, .402), (.930, .434), (.944, .434), (.944, .469),
           (.960, .469), (.960, .502), (.979, .508)], roof)
    course([(.976, .505, 0, 0), (.997, .544, .014, 0),
            (1.037, .590, .026, 0), (1.088, .600, .036, 0),
            (1.136, .603, .026, 0), (1.159, .608, .008, 0),
            (1.163, .626, 0, 0), (1.200, .626, 0, 0),
            (1.209, .614, 0, 0)], lotus, petal_direction=1)
    plain([(1.207, .373), (1.224, .368), (1.640, .370), (1.655, .385)], granite)
    course([(1.653, .390, 0, 0), (1.664, .425, 0, 0),
            (1.679, .425, 0, 0), (1.679, .467, 0, 0),
            (1.694, .467, 0, 0), (1.694, .515, 0, 0),
            (1.710, .515, 0, 0), (1.744, .690, 0, .037),
            (1.783, .786, 0, .077), (1.841, .790, 0, .162),
            (1.865, .766, 0, .172), (1.884, .665, 0, .134),
            (1.929, .548, 0, .049), (2.002, .459, 0, .026),
            (2.099, .372, 0, .017), (2.186, .285, 0, .006),
            (2.215, .221, 0, 0), (2.217, .154, 0, 0)], roof)
    # The cap folds inward and down to form the empty mast socket.
    course([(2.215, .128, 0, 0), (2.239, .143, .008, 0),
            (2.275, .143, .012, 0), (HEIGHT, .133, .010, 0),
            (HEIGHT, .068, 0, 0), (2.276, .046, 0, 0),
            (2.229, .046, 0, 0)], granite)

    def ornament(angle, across, z, width, height, depth):
        """Raised edges mark simplified incised-door surrounds and corner posts."""
        normal = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))
        center = normal * depth + tangent * across + Vector((0, 0, z))
        start = len(vertices)
        for dz in (-height / 2, height / 2):
            for dt, dr in ((-width / 2, -.010), (-width / 2, .002),
                           (width / 2, .002), (width / 2, -.010)):
                vertices.append(tuple(center + tangent * dt + normal * dr + Vector((0, 0, dz))))
                colors.append((.265, .283, .276))
        for face in ((3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5),
                     (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)):
            faces.append(tuple(start + i for i in face))

    for side in range(8):
        angle = phase + side * step
        ornament(angle, 0, .750, .032, .298, .378)
        ornament(angle, 0, 1.435, .032, .392, .369)
    for angle in (-math.pi / 2, math.pi / 2):
        for across in (-.085, .085):
            ornament(angle, across, 1.437, .009, .248, .341)
        for z in (1.317, 1.557):
            ornament(angle, 0, z, .167, .009, .341)

    mesh = bpy.data.meshes.new("granite-courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.set_sharp_from_angle(angle=.46)
    layer = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = layer
    for datum, color in zip(layer.data, colors):
        datum.color = (*color, 1)
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .93
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = layer.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < .001
    assert abs(max(v.z for v in vertices) - HEIGHT) < .001
    tree = BVHTree.FromPolygons(vertices, [list(p.vertices) for p in obj.data.polygons])
    for i in range(8):
        angle = -math.pi / 2 + i * math.tau / 8
        normal = Vector((math.cos(angle), math.sin(angle), 0))

        def reach(height, across=0):
            tangent = Vector((-normal.y, normal.x, 0))
            hit, *_ = tree.ray_cast(2 * normal + across * tangent + Vector((0, 0, height)), -normal)
            assert hit is not None
            return hit.dot(normal)

        assert reach(1.85) - reach(1.49) > .35
        for height in (.340, 1.105):
            assert all(reach(height, across) - reach(height) > .020 for across in (-.115, .115))
    for x, expected in [(0, 2.229), (.09, HEIGHT)]:
        hit, *_ = tree.ray_cast(Vector((x, 0, 3)), Vector((0, 0, -1)))
        assert hit is not None and abs(hit.z - expected) < .001
    print("Verified eight eave projections, 32 lotus relief peaks and open mast socket.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.world = bpy.data.worlds.new("review-world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.48, .51, .55, 1)
    background.inputs["Strength"].default_value = .65
    for eye, energy in [((-3, -4, 6), 2.1), ((4, -5, 1), .65)]:
        bpy.ops.object.light_add(type="SUN", location=eye)
        sun = bpy.context.object
        sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
        sun.data.energy = energy
        sun.data.angle = .16
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale, resolution in [
        ("approach", (2.3, -7, 1.9), (0, 0, 1.14), 2.76, (700, 850)),
        ("lotus-bands", (2, -6, 1.45), (0, 0, .66), 1.95, (840, 590)),
    ]:
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()
