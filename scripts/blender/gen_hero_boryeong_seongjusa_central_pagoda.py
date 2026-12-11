"""Build the central Seongjusa pagoda from original stone profiles in meters."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "boryeong-seongjusa-central-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
STORIES = (
    # Body bottom, roof seat, body width, eave width, eave height, roof shoulder.
    (1.71, 2.32, .88, 1.44, 2.54, 2.66),
    (2.69, 2.94, .74, 1.29, 3.12, 3.23),
    (3.25, 3.46, .65, 1.14, 3.58, 3.63),
)


def square(z, width, lift=0, recess=0, middle_pier=False, corner_loss=None):
    points = []
    for side, (ax, ay) in enumerate(CORNERS):
        bx, by = CORNERS[(side + 1) % 4]
        for sample in range(20):
            t = sample / 20
            field = min(1, max(0, (min(t, 1 - t) - .14) * 30))
            if middle_pier:
                field *= min(1, max(0, (abs(t - .5) - .047) * 35))
            x = (ax + (bx - ax) * t) * width / 2 + (ay - by) * field * recess / 2
            y = (ay + (by - ay) * t) * width / 2 - (ax - bx) * field * recess / 2
            if corner_loss and side in (2, 3):
                rear_span, side_span, depth = corner_loss
                distance = (1 - t if side == 2 else t) * width
                span = rear_span if side == 2 else side_span
                falloff = max(0, 1 - distance / span)
                inset = depth * falloff * falloff * (3 - 2 * falloff)
                x += inset * .83
                y -= inset
            points.append((x, y, z + lift * abs(2 * t - 1) ** 5))
    return points


def build():
    vertices, faces, colors = [], [], []

    def stone(rings, tone, closed=False):
        start = len(vertices)
        count = len(rings[0])
        for ring in rings:
            for coordinate in ring:
                point = Vector(coordinate)
                shade = tone + .095 * noise.fractal(point * 3.2, 1, 2, 3)
                shade += .038 * noise.noise(point * 31)
                vertices.append(coordinate)
                colors.append((shade * 1.06, shade, shade * .92, 1))
        if not closed:
            faces.append(tuple(reversed(range(start, start + count))))
        for row in range(len(rings) if closed else len(rings) - 1):
            lower = start + row * count
            upper = start + (row + 1) % len(rings) * count
            for index in range(count):
                nxt = (index + 1) % count
                faces.append((lower + index, lower + nxt,
                              upper + nxt, upper + index))
        if not closed:
            end = start + (len(rings) - 1) * count
            faces.append(tuple(range(end, end + count)))

    def course(profile, tone=.32):
        stone([square(*ring) for ring in profile], tone)

    def body(bottom, top, width, recess, middle_pier=False):
        rows = max(2, round((top - bottom) / .085))
        stone([square(bottom + (top - bottom) * row / rows, width,
                      recess=recess, middle_pier=middle_pier)
               for row in range(rows + 1)], .34)

    course([(0, 2.44), (.024, 2.50), (.104, 2.50), (.13, 2.39),
            (.185, 2.39), (.21, 2.32)], .29)
    body(.21, .43, 2.30, .012, True)
    course([(.43, 2.41), (.45, 2.47), (.53, 2.47), (.63, 1.81),
            (.64, 1.72), (.68, 1.68)])
    body(.68, 1.32, 1.55, .017, True)
    course([(1.32, 1.68), (1.36, 1.68), (1.36, 1.85), (1.44, 1.85),
            (1.49, 1.36), (1.49, 1.26), (1.53, 1.18),
            (1.56, 1.18), (1.56, 1.08), (1.59, 1.08)])
    # Separate molded support under the first body.
    course([(1.591, 1.07), (1.62, 1.01), (1.64, 1.03), (1.66, 1.10),
            (1.68, 1.08), (1.69, .96), (1.71, .96)], .35)

    for index, (bottom, seat, span, eave, rim, shoulder) in enumerate(STORIES):
        if index == 0:
            # Survey B-003 and B-004 show the loss wrapping from the rear door
            # into the adjoining side. Ring spans and depths are visual estimates.
            profiles = (
                (bottom, .10, .09, .030),
                (1.77, .19, .13, .074),
                (1.85, .26, .16, .091),
                (2.01, .30, .19, .094),
                (2.13, .29, .16, .080),
                (2.22, .23, .11, .049),
                (seat, .12, .06, 0),
            )
            stone([square(z, span, recess=.014, corner_loss=(rear, side, depth))
                   for z, rear, side, depth in profiles], .34)
        else:
            body(bottom, seat, span, .014)
        soffit_top = rim - .062
        lift = .072 - index * .010
        profile = []
        for step in range(4):
            width = span + .09 + (eave * .90 - span - .09) * step / 3
            low = seat + (soffit_top - seat) * step / 4
            high = seat + (soffit_top - seat) * (step + 1) / 4
            profile.extend(((low, width), (high, width)))
        profile.extend(((soffit_top, eave * .98, lift), (rim, eave, lift),
                        (rim + .014, eave * .89, lift * .45),
                        (shoulder - .045, eave * .70, lift * .13)))
        if index < 2:
            next_bottom, _, next_span, *_ = STORIES[index + 1]
            profile.extend(((shoulder, next_span + .13),
                            (shoulder + .012, next_span + .10),
                            (next_bottom, next_span + .05)))
        else:
            profile.append((shoulder, .47))
        course(profile, .31 + .012 * index)

    course([(3.63, .36), (3.65, .33), (3.69, .31), (3.70, .24)], .33)

    # Low-relief false doors. The south detail gives nested frames, a lock,
    # paired ring pulls and raised studs. The rear treatment follows AKS.
    for front in (-1, 1):
        def relief(x, z, width, height, depth, tone=.355, edges=8):
            rings = []
            for y, scale in ((front * .431, 1), (front * (.437 + depth), .77)):
                angles = [2 * pi * n / edges + pi / 4 for n in range(edges)]
                if front == 1:
                    angles.reverse()
                radius = 2 ** -.5 if edges == 4 else 1
                rings.append([(x + width * scale * cos(a) / (2 * radius),
                               y, z + height * scale * sin(a) / (2 * radius))
                              for a in angles])
            stone(rings, tone)

        for width, height in ((.385, .428), (.337, .377)):
            for sign in (-1, 1):
                if front == -1 or sign == 1:
                    relief(sign * width / 2, 2.02, .019, height, .002, edges=4)
                left = -width / 2 - .009 if front == -1 else -.14
                right = width / 2 + .009
                relief((left + right) / 2, 2.02 + sign * height / 2,
                       right - left, .018, .002, edges=4)
        for row in range(5):
            for column in range(6):
                if row in (1, 2, 3) and column in (2, 3):
                    continue
                relief((column - 2.5) * .049, 1.874 + row * .071,
                       .018, .016, .006)
        relief(0, 2.074, .096, .031, .009, edges=4)
        for x in (-.034, .034):
            relief(x, 2.029, .034, .018, .010)
            rings = []
            for segment in range(16):
                angle = segment * 2 * pi / 16
                ring = []
                for point in range(8):
                    tube = point * 2 * pi / 8
                    ring.append((x + (.012 + .003 * cos(tube)) * cos(angle),
                                 front * .442 + .003 * sin(tube),
                                 2.009 + (.009 + .003 * cos(tube)) * sin(angle)))
                rings.append(ring)
            stone(rings, .355, closed=True)

    mesh = bpy.data.meshes.new("Carved stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute
    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def render_review(asset=ASSET, label_prefix="revision"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(asset))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.46, .52, .61, 1)
    background.inputs[1].default_value = .65
    light = bpy.data.lights.new("Sun", "SUN")
    light.energy = 2.2
    light.color = (1, .93, .84)
    light.angle = .12
    sun = bpy.data.objects.new("Sun", light)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((.67, .57, -.72)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 48
    scene.render.resolution_x = 760
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    views = (
        ("south-approach", (-2.8, -6.9, 3.25), (0, 0, 1.86)),
        ("rear-corner", (-1.46, 1.90, 2.23), (-.24, .34, 2.02)),
    )
    for label, location, target in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ID}-{label_prefix}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        render_review()
