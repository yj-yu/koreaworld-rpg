"""Build the Suljeong-ri East Pagoda in Blender and export a Y-up GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "changnyeong-suljeong-east-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
SAMPLES = 16


def perimeter(z, span, lift=0, setback=0, piers=()):
    """A square ring with optional corner rise and shallow pilaster relief."""
    points = []
    for side, (ax, ay) in enumerate(CORNERS):
        bx, by = CORNERS[(side + 1) % 4]
        for index in range(SAMPLES):
            t = index / SAMPLES
            distance = min(t, 1 - t)
            panel = min(1, max(0, (distance - .125) * SAMPLES))
            for pier in piers:
                panel = min(panel, min(1, max(0, (abs(t - pier) - .045) * SAMPLES)))
            points.append((
                (ax + (bx - ax) * t) * span / 2 + (ay - by) * setback * panel / 2,
                (ay + (by - ay) * t) * span / 2 - (ax - bx) * setback * panel / 2,
                z + lift * abs(2 * t - 1) ** 4,
            ))
    return points


def upper_cap_ring(z, span):
    """Follow the four near-midface joints from the fascia to the body seat."""
    half_width = .009
    depth = .014
    points = []
    for side, (ax, ay) in enumerate(CORNERS):
        bx, by = CORNERS[(side + 1) % 4]
        # Keep a narrow beveled groove in the continuous export mesh.
        samples = (
            (-span / 2, 0), (-span / 4, 0),
            (-half_width, 0), (-half_width / 2, depth),
            (half_width / 2, depth), (half_width, 0), (span / 4, 0),
        )
        for along, inset in samples:
            t = .5 + along / span
            points.append((
                (ax + (bx - ax) * t) * span / 2 + (ay - by) * inset / 2,
                (ay + (by - ay) * t) * span / 2 - (ax - bx) * inset / 2,
                z,
            ))
    return points


def build():
    vertices, faces, colors = [], [], []

    def masonry(rings, tone):
        start = len(vertices)
        count = len(rings[0])
        for ring in rings:
            for coordinate in ring:
                point = Vector(coordinate)
                shade = tone + .07 * noise.fractal(point * 3.5, 1, 2, 3)
                shade += .022 * noise.noise(point * 29)
                vertices.append(coordinate)
                colors.append((shade * 1.08, shade, shade * .87, 1))
        faces.append(tuple(reversed(range(start, start + count))))
        for row in range(len(rings) - 1):
            lower = start + row * count
            for index in range(count):
                nxt = (index + 1) % count
                faces.append((lower + index, lower + nxt,
                              lower + count + nxt, lower + count + index))
        end = start + (len(rings) - 1) * count
        faces.append(tuple(range(end, end + count)))

    def course(profile, tone):
        masonry([perimeter(*ring) for ring in profile], tone)

    def panels(bottom, top, span, setback, tone, piers=()):
        masonry([perimeter(z, span, setback=setback, piers=piers)
                 for z in (bottom, top)], tone)

    # The broad low lower base carries a taller inset upper plinth.
    course([(0, 4.18), (.018, 4.22), (.22, 4.22), (.24, 4.19)], .27)
    panels(.24, .48, 4.01, .038, .30, (.31, .69))
    course([(.48, 4.17), (.50, 4.21), (.65, 4.21), (.77, 3.06),
            (.77, 2.91), (.84, 2.83), (.84, 2.77), (.91, 2.75)], .33)
    panels(.91, 1.97, 2.74, .039, .35, (.32, .68))
    # NRICH 2018, pp. 36-39 and 43: four cap stones with one joint per face.
    cap_profile = [(1.97, 2.85), (2.06, 2.85), (2.06, 2.89), (2.16, 3.00),
                   (2.23, 3.00), (2.27, 1.75), (2.27, 1.65), (2.32, 1.65),
                   (2.32, 1.53), (2.37, 1.53)]
    masonry([upper_cap_ring(*ring) for ring in cap_profile], .33)

    # Body bottom, roof seat, span, eave span, eave midline and ridge.
    stories = (
        (2.37, 3.54, 1.42, 2.37, 3.92, 4.12),
        (4.22, 4.66, 1.08, 1.98, 4.98, 5.14),
        (5.22, 5.41, .85, 1.59, 5.63, 5.75),
    )
    for index, (bottom, seat, span, eave, rim, crown) in enumerate(stories):
        panels(bottom, seat, span, .025 - index * .004, .36)
        lift = .066 - index * .010
        soffit_top = rim - .078
        rings = []
        # Five outward-projecting steps under each turned-up eave.
        for step in range(5):
            width = span + .075 + (eave * .86 - span - .075) * step / 4
            low = seat + (soffit_top - seat) * step / 5
            high = seat + (soffit_top - seat) * (step + 1) / 5
            rings.extend((perimeter(low, width), perimeter(high, width)))
        rings.extend((
            perimeter(soffit_top, eave * .98, lift),
            perimeter(rim, eave, lift),
            perimeter(rim + .034, eave * .91, lift * .62),
            perimeter(rim + (crown - rim) * .56, eave * .75, lift * .30),
        ))
        if index < 2:
            next_bottom, _, next_span, *_ = stories[index + 1]
            rings.extend((
                perimeter(crown, next_span + .27),
                perimeter(crown, next_span + .20),
                perimeter((crown + next_bottom) / 2, next_span + .20),
                perimeter((crown + next_bottom) / 2, next_span + .10),
                perimeter(next_bottom, next_span + .10),
            ))
        else:
            # Surviving top stone has a mast hole where the finial was lost.
            rings.append(perimeter(crown, .58))
            circle = [Vector((x, y)).normalized() * .065
                      for x, y, _ in perimeter(crown, .58)]
            rings.extend(tuple((p.x, p.y, z) for p in circle)
                         for z in (crown, crown - .10))
        masonry(rings, .32 + .012 * index)

    mesh = bpy.data.meshes.new("Granite courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def render_review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.48, .50, .54, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .8
    light = bpy.data.lights.new("Sun", "SUN")
    light.energy = 2.5
    light.color = (1, .91, .79)
    light.angle = .15
    sun = bpy.data.objects.new("Sun", light)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((.6, .5, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 48
    scene.render.resolution_x = 800
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    scene.render.resolution_percentage = 100
    views = (
        ("approach", (7.9, -12, 2.1), (0, 0, 2.83)),
        ("soffit", (2.65, -4.8, 2.1), (0, 0, 4.33)),
    )
    if "--cap-review" in sys.argv:
        views = (
            ("revision-approach", (7.9, -12, 2.1), (0, 0, 2.83)),
            ("revision-cap", (3.7, -5.2, 3.15), (0, 0, 2.17)),
        )
    for label, location, target in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv or "--cap-review" in sys.argv:
        render_review()
