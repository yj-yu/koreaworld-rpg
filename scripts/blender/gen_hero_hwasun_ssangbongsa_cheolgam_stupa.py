"""Build the Ssangbongsa stupa and optionally render the reimported GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hwasun-ssangbongsa-cheolgam-stupa"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SIDES = 8
SAMPLES = 40
RIBS = 10
vertices = []
faces = []
tones = []
smooth_faces = []


def point(side, fraction, radius, height):
    angle = (side - 2.5) * math.tau / SIDES
    next_angle = angle + math.tau / SIDES
    return (
        radius * ((1 - fraction) * math.cos(angle) + fraction * math.cos(next_angle)),
        radius * ((1 - fraction) * math.sin(angle) + fraction * math.sin(next_angle)),
        height,
    )


def surface(rows, tone, caps=False, smooth=False):
    start = len(vertices)
    width = len(rows[0])
    for row in rows:
        vertices.extend(row)
        tones.extend([tone] * width)
    first_face = len(faces)
    for level in range(len(rows) - 1):
        for index in range(width):
            a = start + level * width
            right = (index + 1) % width
            faces.append((a + index, a + right, a + width + right, a + width + index))
    if smooth:
        smooth_faces.extend(range(first_face, len(faces)))
    if caps:
        faces.append(tuple(reversed(range(start, start + width))))
        last = start + (len(rows) - 1) * width
        faces.append(tuple(range(last, last + width)))


def moulding(profile, tone):
    surface([[point(side, 0, radius, height) for side in range(SIDES)]
             for height, radius in profile], tone, caps=True)


def relief(side, fraction, radius, height, width, depth, length, tilt, tone):
    center = Vector(point(side, fraction, radius, height))
    tangent = (Vector(point(side, 1, 1, 0)) - Vector(point(side, 0, 1, 0))).normalized()
    normal = Vector((tangent.y, -tangent.x, 0))
    up = Vector((0, 0, 1))
    axis = up * math.cos(tilt) + tangent * math.sin(tilt)
    cross = tangent * math.cos(tilt) - up * math.sin(tilt)
    rows = []
    for latitude in (-1.50, -0.88, -0.32, 0.32, 0.88, 1.50):
        ring = []
        for sample in range(8):
            angle = sample * math.tau / 8
            ring.append(center + axis * (length * math.sin(latitude))
                        + (cross * (width * math.cos(angle)) + normal * (depth * math.sin(angle)))
                        * math.cos(latitude))
        rows.append(ring)
    surface(rows, tone, caps=True, smooth=True)


def roof():
    profile = [
        (1.69, .56), (1.73, .62), (1.78, .73), (1.85, .80),
        (1.89, .79), (1.93, .69), (1.98, .58), (2.04, .49),
        (2.11, .41), (2.18, .34), (2.25, .29), (2.30, .27),
    ]
    rows = []
    for level, (height, radius) in enumerate(profile):
        row = []
        for side in range(SIDES):
            for sample in range(SAMPLES):
                fraction = sample / SAMPLES
                corner = abs(2 * fraction - 1) ** 8
                flutes = (1 + math.cos(math.tau * RIBS * fraction)) / 2
                ridge = 0.024 * corner + 0.017 * flutes
                lip = 0.023 * corner * max(0, 1 - abs(level - 3) / 7)
                tile_height = ridge * (1.0 if 3 <= level <= 9 else 0.0)
                row.append(point(side, fraction, radius, height + lip + tile_height))
        rows.append(row)
    # Preserve the open circular finial socket in the surviving octagonal crown.
    crown_angles = [math.atan2(y, x) for x, y, _ in rows[-1]]
    for height, radius in ((2.30, .061), (2.24, .054)):
        rows.append([
            (radius * math.cos(angle), radius * math.sin(angle), height)
            for angle in crown_angles
        ])
    surface(rows, .91, caps=True)

    # The relief under each eave reads as parallel rafters, with visible gaps.
    for side in range(SIDES):
        tangent = (Vector(point(side, 1, 1, 0)) - Vector(point(side, 0, 1, 0))).normalized()
        for rafter in range(1, RIBS):
            fraction = rafter / RIBS
            rows = []
            for radius, height in ((.60, 1.735), (.71, 1.774), (.79, 1.827)):
                center = Vector(point(side, fraction, radius, height))
                rows.append([
                    center + tangent * (.014 * math.cos(angle))
                    + Vector((0, 0, .017 * math.sin(angle)))
                    for angle in (sample * math.tau / 8 for sample in range(8))
                ])
            surface(rows, .86, caps=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    moulding([(0, .83), (.035, .87), (.104, .87), (.12, .81),
              (.16, .81), (.17, .76), (.40, .73), (.43, .70)], .78)
    moulding([(.42, .67), (.46, .68), (.63, .65), (.66, .62),
              (.71, .59), (.735, .49), (.77, .47)], .88)
    moulding([(.76, .46), (.91, .44), (.94, .49), (.965, .57),
              (1.055, .65), (1.105, .65), (1.12, .62),
              (1.16, .58), (1.26, .58), (1.30, .63),
              (1.35, .60), (1.37, .47)], .97)
    moulding([(1.36, .444), (1.69, .441), (1.715, .46)], 1.04)
    for side in range(SIDES):
        for fraction in (.16, .39, .61, .84):
            relief(side, fraction - .026, .637, 1.042, .034, .031, .038, -.38, 1.01)
            relief(side, fraction + .026, .638, 1.042, .034, .031, .038, .38, 1.03)
        # Shallow scalloped frames suggest the carved panels below the body.
        for fraction, tilt in ((.18, -.14), (.82, .14)):
            relief(side, fraction, .574, 1.20, .019, .021, .055, tilt, 1.00)
        relief(side, 0, .444, 1.53, .023, .034, .18, 0, .98)
    for side in (0, 4):
        for fraction in (.23, .77):
            relief(side, fraction, .444, 1.53, .016, .019, .147, 0, .94)
        relief(side, .50, .449, 1.651, .014, .020, .096, math.pi / 2, .94)
        relief(side, .50, .461, 1.54, .013, .015, .022, 0, .87)
    roof()

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for index in smooth_faces:
        mesh.polygons[index].use_smooth = True
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    color = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for index, vertex in enumerate(mesh.vertices):
        x, y, z = vertex.co
        noise = math.sin(x * 133 + z * 91) * math.cos(y * 179 - z * 107)
        shade = tones[index] + .055 * noise
        color.data[index].color = (.42 * shade, .375 * shade, .305 * shade, 1)
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    stone = nodes.new("ShaderNodeVertexColor")
    stone.layer_name = color.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .88
    material.node_tree.links.new(stone.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    obj, = [item for item in bpy.context.scene.objects if item.type == "MESH"]
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def top(x, y):
        hit, location, *_ = bpy.context.scene.ray_cast(depsgraph, (x, y, 3), (0, 0, -1))
        assert hit, (x, y)
        return location.z

    def underside(side, fraction):
        x, y, _ = point(side, fraction, .773, 0)
        hit, location, *_ = bpy.context.scene.ray_cast(depsgraph, (x, y, 1.45), (0, 0, 1))
        assert hit, (side, fraction)
        return location.z

    bounds = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    assert abs(min(v.z for v in bounds)) < 1e-5
    assert abs(max(v.z for v in bounds) - 2.30) < 1e-5
    assert abs(top(0, 0) - 2.24) < 1e-4
    for side in range(SIDES):
        assert abs(top(*point(side, .5, .12, 0)[:2]) - 2.30) < 1e-4
        assert 1.83 < top(*point(side, .5, .77, 0)[:2]) < 1.95
        assert underside(side, .5) + .008 < underside(side, .55), side
    print("PASS: grounded 2.30 m silhouette, eight eaves, open socket and eight soffit rib/gap pairs")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Studio ambient")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.20, .24, .31, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .45
    for location, energy, size in (((-3, -4, 5), 640, 4), ((3, 1, 3), 380, 3)):
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.data.energy = energy
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (Vector((0, 0, 1.2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 960
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    for name, pos, target, scale in (
        ("approach", (3, -6, 3.1), (0, 0, 1.15), 2.88),
        ("soffit", (1.3, -3, 1.16), (0, -.28, 1.77), 1.20),
    ):
        camera.location = pos
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
