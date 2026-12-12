"""Build the Seojeong-ri pagoda in meters. Pass -- --review for Blender checks."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ID = "cheongyang-seojeongri-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
SIDES = [(0, -1), (1, 0), (0, 1), (-1, 0)]
# Top of body, top of roof, body span, eave span. All are visual estimates.
STORIES = [
    (2.18, 2.50, 1.17, 1.97),
    (2.74, 3.05, 1.07, 1.72),
    (3.25, 3.57, .96, 1.63),
    (3.76, 4.05, .87, 1.45),
    (4.23, 4.50, .77, 1.29),
    (4.69, 4.92, .68, 1.16),
    (5.09, 5.31, .58, 1.00),
    (5.48, 5.68, .54, .94),
    (5.84, 6.00, .49, .89),
]


def build():
    vertices, faces, tones = [], [], []

    def point(x, y, z, tone):
        p = Vector((x, y, z))
        mottling = noise.fractal(p * 4, 1, 2, 3) * .16 + noise.noise(p * 26) * .06
        tones.append(tuple(channel * (1 + mottling) for channel in tone))
        vertices.append(tuple(p))
        return len(vertices) - 1

    def rings(profile, tone, *, relief=0, center_pier=False):
        layers = []
        samples = (-1, -.94, -.81, -.77, -.66, -.22, -.15, -.11, 0,
                   .11, .15, .22, .66, .77, .81, .94)
        for z, span, lift in profile:
            layer = []
            for nx, ny in SIDES:
                for u in samples:
                    recessed = abs(u) <= .77 and (not center_pier or abs(u) >= .15)
                    depth = span / 2 - (relief if recessed else 0)
                    across = u * span / 2
                    h = z + lift * max(0, (abs(u) - .60) / .40) ** 1.6
                    layer.append(point(nx * depth - ny * across, ny * depth + nx * across, h, tone))
            layers.append(layer)
        faces.append(tuple(reversed(layers[0])))
        for low, high in zip(layers, layers[1:]):
            for i in range(len(low)):
                j = (i + 1) % len(low)
                faces.append((low[i], low[j], high[j], high[i]))
        faces.append(tuple(layers[-1]))

    gray = (.34, .32, .287)
    roof_gray = (.295, .277, .254)
    lower_gray = (.37, .346, .307)
    rings([(0, 2.68, 0), (.049, 2.68, 0), (.073, 2.59, 0)], lower_gray)
    rings([(.073, 2.58, 0), (.104, 2.55, 0)], lower_gray)
    rings([(.265, 2.55, 0), (.326, 2.57, 0), (.352, 2.49, 0)], lower_gray)

    # Two broad, low ansang per face, with a center cusp and a shallow cut.
    outline = [(-.48, .124), (.48, .124), (.45, .161), (.38, .194),
               (.25, .206), (.12, .209), (0, .238), (-.12, .209),
               (-.25, .206), (-.38, .194), (-.45, .161)]
    for nx, ny in SIDES:
        for center in (-.6375, .6375):
            def panel_point(x, z, inset=0):
                across = center + x
                depth = 1.275 - inset
                return point(nx * depth - ny * across, ny * depth + nx * across,
                             z, lower_gray)

            corners = [panel_point(x, z) for x, z in
                       [(-.6375, .104), (.6375, .104), (.6375, .265), (-.6375, .265)]]
            boundary = [corners[i] for i in (0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 0)]
            lip = [panel_point(x, z) for x, z in outline]
            floor = [panel_point(x * .97, .18 + (z - .18) * .83, .022)
                     for x, z in outline]
            for outside, inside in ((boundary, lip), (lip, floor)):
                for i in range(len(outside)):
                    j = (i + 1) % len(outside)
                    faces.append(tuple(dict.fromkeys((outside[i], outside[j], inside[j], inside[i]))))
            faces.append(tuple(floor))

    rings([(.352, 2.10, 0), (1.15, 2.03, 0)], gray, relief=.029, center_pier=True)
    rings([(1.15, 2.12, 0), (1.19, 2.12, 0), (1.19, 2.33, 0), (1.22, 2.39, 0),
           (1.30, 2.39, 0), (1.35, 2.29, 0), (1.35, 1.39, 0), (1.40, 1.36, 0)], lower_gray)

    bottom = 1.40
    for index, (body_top, roof_top, body, eave) in enumerate(STORIES):
        rings([(bottom, body, 0), (body_top, body * .977, 0)], gray, relief=.016)
        rise = roof_top - body_top
        steps = 5 if index == 0 else 3
        profile = []
        for step in range(steps):
            t = step / (steps - 1)
            width = body + .045 + (eave * .86 - body - .045) * t
            z = body_top + step * rise * .28 / steps
            profile.extend([(z, width, 0), (z + rise * .28 / steps, width, 0)])
        lift = .075 - .004 * index
        profile.extend([(body_top + rise * .36, eave, lift),
                        (body_top + rise * .53, eave * .995, lift),
                        (body_top + rise * .67, eave * .81, lift * .48),
                        (roof_top, body * .95, 0)])
        rings(profile, roof_gray)
        bottom = roof_top

    mesh = bpy.data.meshes.new("stone-courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = color
    for tone, datum in zip(tones, color.data):
        datum.color = (*tone, 1)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = color.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    obj = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < .001
    assert abs(max(v.z for v in vertices) - 6) < .001
    assert abs(max(v.x for v in vertices) - 1.34) < .001
    assert abs(min(v.y for v in vertices) + 1.34) < .001
    tree = BVHTree.FromPolygons(vertices, [list(p.vertices) for p in obj.data.polygons])

    def surface(nx, ny, across, height):
        origin = Vector((nx * 2 - ny * across, ny * 2 + nx * across, height))
        hit, _, _, _ = tree.ray_cast(origin, Vector((-nx, -ny, 0)))
        assert hit is not None
        return hit.x * nx + hit.y * ny

    for nx, ny in SIDES:
        for across in (-.6375, .6375):
            assert abs(surface(nx, ny, across, .18) - 1.253) < .001
        assert abs(surface(nx, ny, 0, .18) - 1.275) < .001
    assert all(surface(0, -1, 0, z + (top - z) * .45) >
               surface(0, -1, 0, z - .015) + .12
               for z, top, _, _ in STORIES)
    print("Reimport verified nine eave projections, eight ansang floors and four solid dividers.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.world = bpy.data.worlds.new("review-world")
    scene.world.color = (.20, .20, .20)
    bpy.ops.object.light_add(type="SUN", location=(-4, -5, 8))
    sun = bpy.context.object
    sun.rotation_euler = (Vector((0, 0, 2)) - sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2
    sun.data.angle = .15
    bpy.ops.object.light_add(type="SUN", location=(6, -1, 5))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((0, 0, 2)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = .65
    fill.data.angle = .25
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale, resolution in [
        ("approach", (6, -10, 4.3), (0, 0, 3), 6.9, (720, 850)),
        ("pedestal", (3.5, -7, 1.21), (0, 0, .51), 4.05, (850, 500)),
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
