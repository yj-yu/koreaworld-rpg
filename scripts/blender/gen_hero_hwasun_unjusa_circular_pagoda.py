"""Generate and review the original Unjusa circular pagoda mesh."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ID = "hwasun-unjusa-circular-pagoda"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 5.71
SIDES = 160



# Lower elevation, upper elevation, drum radius, eave radius, eave thickness.
COURSES = [
    (2.11, 2.83, .81, 1.40, .28),
    (2.83, 3.48, .71, 1.16, .33),
    (3.48, 4.13, .66, 1.08, .36),
    (4.13, 4.67, .59, .92, .30),
    (4.67, 5.19, .54, .86, .32),
    (5.19, HEIGHT, .47, .74, .30),
]


def build():
    vertices, faces, colors = [], [], []

    def stone(profile, tone, *, decagon=False, petals=False, aspect=1):
        """Close each stone profile with flat bearing faces."""
        start = len(vertices)
        for z, radius, relief in profile:
            for index in range(SIDES):
                angle = tau * index / SIDES
                x, y = cos(angle), sin(angle)
                if decagon:
                    face, offset = divmod(index, SIDES // 10)
                    a, b = tau * face / 10, tau * (face + 1) / 10
                    t = offset / (SIDES // 10)
                    x = (1 - t) * cos(a) + t * cos(b)
                    y = (1 - t) * sin(a) + t * sin(b)
                wear = .003 * sin(13 * angle + z * 3) + .003 * cos(31 * angle - z)
                engraving = 0
                if petals:
                    phase = 16 * angle + .25 * sin(9 * z)
                    petal_cut = (.5 + .5 * cos(phase)) ** 4
                    engraving = relief * petal_cut
                if decagon:
                    # Five paired slabs meet where every second facet starts.
                    seam = ((1 + cos(5 * angle)) / 2) ** 85
                    engraving = .018 * seam
                span = radius + wear - engraving
                vertices.append((span * x * aspect, span * y, z))
                mottling = 1 + .085 * sin(21 * angle + z * 38) + .043 * cos(53 * angle - z * 13)
                if petals:
                    mottling *= 1 - 5 * engraving
                if decagon:
                    mottling *= 1 - .64 * seam - .13 * (.5 + .5 * cos(3 * angle + z))
                colors.append(tuple(channel * mottling for channel in tone))
        faces.append(tuple(range(start + SIDES - 1, start - 1, -1)))
        for ring in range(len(profile) - 1):
            lower = start + ring * SIDES
            upper = lower + SIDES
            for index in range(SIDES):
                other = (index + 1) % SIDES
                faces.append((lower + index, lower + other, upper + other, upper + index))
        faces.append(tuple(range(upper, upper + SIDES)))

    granite = (.38, .346, .299)
    stone([(0, 1.14, 0), (.038, 1.25, 0), (.085, 1.26, 0), (.12, 1.23, 0),
           (.12, 1.18, 0), (.21, 1.17, 0), (.25, 1.12, 0), (.28, 1.06, 0)],
          (.415, .375, .325), aspect=1.04)
    stone([(.275, .825, 0), (.32, .85, 0), (.48, .854, 0), (.70, .856, 0),
           (.90, .852, 0), (1.12, .847, 0), (1.30, .844, 0), (1.49, .841, 0),
           (1.68, .837, 0), (1.72, .810, 0)], (.385, .353, .317), decagon=True)
    stone([(1.71, .80, 0), (1.745, .87, .012), (1.805, .946, .026),
           (1.90, 1.005, .040), (2.01, 1.044, .039), (2.08, 1.041, .024),
           (2.11, 1.012, 0)], (.37, .327, .273), petals=True)

    for index, (bottom, top, drum, eave, thickness) in enumerate(COURSES):
        soffit = top - thickness
        profile = [(bottom - .006, drum * .995, 0)]
        groove_centers = (.24, .53) if index == 0 else (.52,)
        for fraction in groove_centers:
            z = bottom + (soffit - bottom) * fraction
            profile.extend([(z - .015, drum, 0), (z - .004, drum - .017, 0),
                            (z + .004, drum - .017, 0), (z + .015, drum, 0)])
        profile.append((soffit + .007, drum * .98, 0))
        stone(profile, (.348, .311, .270))
        stone([(soffit, eave * .84, 0), (soffit, eave * .94, 0),
               (soffit + thickness * .12, eave * .985, 0),
               (soffit + thickness * .29, eave, 0),
               (soffit + thickness * .52, eave * .985, 0),
               (soffit + thickness * .74, eave * .945, 0),
               (soffit + thickness * .90, eave * .87, 0),
               (top, eave * (.67 if index == 5 else .71), 0)], granite)

    mesh = bpy.data.meshes.new("carved-granite")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.set_sharp_from_angle(angle=.46)
    layer = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = layer
    for datum, color in zip(layer.data, colors):
        datum.color = (*color, 1)
    material = bpy.data.materials.new("weathered-granite")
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
    scene = bpy.context.scene
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < .001
    assert abs(max(v.z for v in vertices) - HEIGHT) < .001
    tree = BVHTree.FromPolygons(vertices, [list(p.vertices) for p in obj.data.polygons])

    def radius_at(z, angle):
        direction = Vector((cos(angle), sin(angle), 0))
        hit, *_ = tree.ray_cast(3 * direction + Vector((0, 0, z)), -direction)
        assert hit is not None, (z, angle)
        return hit.dot(direction)

    for index, (bottom, top, drum, eave, thickness) in enumerate(COURSES):
        soffit = top - thickness
        for angle in (0, tau / 5, tau / 3):
            assert abs(radius_at(soffit + .29 * thickness, angle) - eave) < .015
            assert radius_at(soffit + .29 * thickness, angle) - drum > .24
            for fraction in ((.24, .53) if index == 0 else (.52,)):
                z = bottom + (soffit - bottom) * fraction
                assert radius_at(z - .02, angle) - radius_at(z, angle) > .01

    for petal in range(16):
        angle = tau * petal / 16
        assert radius_at(1.90, angle + tau / 32) - radius_at(1.90, angle) > .026
    for face in range(10):
        angle = tau * face / 10
        assert radius_at(.70, angle + tau / 20) < radius_at(.70, angle) - .009
    print("Verified six roof projections, incised drum bands, 16 lotus divisions and the ten-sided pedestal.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("review-world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.42, .45, .48, 1)
    background.inputs["Strength"].default_value = .67
    for eye, energy in [((-3, -4, 5), 2.0), ((2, -5, .7), .65)]:
        bpy.ops.object.light_add(type="SUN", location=eye)
        sun = bpy.context.object
        sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
        sun.data.energy = energy
        sun.data.angle = .18
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale, resolution in [
        ("approach", (.4, -14, 2.85), (0, 0, 2.85), 6.4, (680, 840)),
        ("pedestal", (4, -8, 1.72), (0, 0, 1.60), 3.65, (800, 740)),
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
