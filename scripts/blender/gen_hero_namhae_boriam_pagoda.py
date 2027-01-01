"""Build the Boriam pagoda. Pass -- --review to inspect the exported GLB."""

from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, colored_mesh, square, stone

ASSET = "namhae-boriam-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.30
BASE = 1.28
STEP = .018
# Body top, body span, eave span, roof seat elevation and span, corner lift.
ROOFS = (
    (1.24, .40, .71, 1.52, .32, .018),
    (1.68, .30, .57, 1.89, .275, .025),
    (1.99, .26, .49, 2.164, .17, .021),
)


def molding(name, profile, material, shade=1):
    stone(name, [square(z, width) for z, width in profile], material, shade)


def lower_pedestal(material):
    # The low slab faces have two shallow ansang recesses per side.
    # The relief is usually obscured by the rail in public approach views.
    face = BASE / 2
    outline = ((-.122, .047), (-.118, .076), (-.075, .091),
               (-.045, .089), (0, .112), (.045, .089), (.075, .091),
               (.118, .076), (.122, .047))
    # Split each slab face into two rectangular panels, each surrounding a recess.
    # Subdivide the top edge to correspond to the arch's shoulder and peak.
    border = ((-.32, .024), (-.32, .15), (-.20, .15), (-.11, .15),
              (0, .15), (.11, .15), (.20, .15), (.32, .15), (.32, .024))

    for side in range(4):
        points, faces = [], []
        for center in (-.32, .32):
            start = len(points)
            for loop, depth in ((border, 0), (outline, 0), (outline, .008)):
                for x, z in loop:
                    t, n = x + center, face - depth
                    px, py = ((t, -n), (n, t), (-t, n), (-n, -t))[side]
                    points.append((px, py, z))
            count = len(outline)
            for layer in range(2):
                a = start + layer * count
                for i in range(count):
                    j = (i + 1) % count
                    faces.append((a + j, a + i, a + i + count, a + j + count))
            faces.append(tuple(reversed(range(start + 2 * count, start + 3 * count))))
        colored_mesh("Lower pedestal relief face", points, faces, material, .94)

    molding("Lower pedestal foot", ((0, 1.23), (.024, BASE)), material, .92)
    molding("Lower pedestal cap", ((.15, BASE), (.182, 1.25), (.27, 1.14),
                                  (.286, .79), (.30, .71)), material)


def roof(story, dimensions, material):
    soffit, body, eave, top, seat, lift = dimensions
    rings = []
    for course in range(3):
        span = body + .024 + course * (eave - body - .11) / 2
        height = soffit + course * STEP
        rings.extend((square(height, span), square(height + STEP, span)))

    lip = soffit + 3 * STEP
    for height, span, rise in (
        (lip, eave - .045, .18 * lift),
        (lip + .018, eave, .46 * lift),
        (lip + .063, eave - .01, lift),
        (lip + .092, eave - .070, .68 * lift),
    ):
        ring = square(height, span, lift=rise)
        # Small original irregularities in the weathered outer edges.
        rings.append([(x * (1 - .009 * sin(i * 1.7 + story)**2),
                       y * (1 - .009 * sin(i * 1.7 + story)**2), z)
                      for i, (x, y, z) in enumerate(ring)])
    rings.extend((square(top - .023, seat + .036), square(top, seat)))
    stone(f"Roof stone {story} with three stepped supports", rings, material, .99)


def build(material):
    lower_pedestal(material)
    stone("Tall upper pedestal with corner pilasters", [
        square(.30, .65, recess=.012), square(.71, .65, recess=.012),
    ], material)
    molding("Upper cap", ((.71, .70), (.732, .83), (.76, .89),
                         (.805, .89), (.835, .79), (.853, .50)), material, 1.02)
    bottom = .853
    for story, dimensions in enumerate(ROOFS, 1):
        soffit, body, _, top, _, _ = dimensions
        stone(f"Body stone {story} with corner pilasters",
              [square(bottom, body, recess=.010), square(soffit, body, recess=.010)],
              material, .97)
        roof(story, dimensions, material)
        bottom = top

    crown = []
    for z, radius in ((2.164, .054), (2.18, .064), (2.218, .067),
                      (2.256, .052), (2.284, .032), (HEIGHT, .010)):
        crown.append([(radius * cos(i * tau / 20), radius * sin(i * tau / 20), z)
                      for i in range(20)])
    stone("Single rounded crown stone", crown, material, 1.02)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, limits in enumerate(((-BASE / 2, BASE / 2), (-BASE / 2, BASE / 2), (0, HEIGHT))):
        low, high = limits
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert found, origin
        return point

    for soffit, body, eave, _, _, lift in ROOFS:
        for course in range(3):
            z = soffit + (course + .5) * STEP
            expected = (body + .024 + course * (eave - body - .11) / 2) / 2
            assert abs(hit((0, -2, z), (0, 1, 0)).y + expected) < .001
        lip = soffit + 3 * STEP
        center_z = max(z for x, y, z in points if abs(x) < .001 and y < -eave / 2 + .014
                       and lip < z < lip + .1)
        for x_sign, y_sign in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            corner_z = max(z for x, y, z in points if x * x_sign > eave / 2 - .014
                           and y * y_sign > eave / 2 - .014 and lip < z < lip + .1)
            assert corner_z - center_z > .75 * lift

    for side in range(4):
        angle = side * pi / 2
        normal = Vector((sin(angle), -cos(angle), 0))
        tangent = Vector((cos(angle), sin(angle), 0))
        for x, depth in ((-.32, .008), (0, 0), (.32, .008)):
            origin = normal * 1.5 + tangent * x + Vector((0, 0, .068))
            assert abs(hit(origin, -normal).dot(normal) - (BASE / 2 - depth)) < .001
    print("GLB verified: centered bounds, nine soffit widths, 12 lifted corners and eight recessed panels.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Terrace sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.52, .58, .66, 1)
    background.inputs["Strength"].default_value = .52
    bpy.ops.object.light_add(type="AREA", location=(-3.2, -3.6, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 360
    light.data.size = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, location, target, lens in (
        ("approach", (-.25, -4.65, 1.29), (0, 0, 1.16), 55),
        ("soffits", (1.47, -2.65, .80), (0, 0, 1.71), 60),
        ("pedestal", (.99, -1.92, .33), (0, 0, .32), 35),
    ):
        camera.data.lens = lens
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Warm granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .91
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal foot"]
    bpy.ops.object.join()
    bpy.context.object.name = "Boriam three-story stone pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
