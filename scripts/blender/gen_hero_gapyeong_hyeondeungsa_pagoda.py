"""Generate the Hyeondeungsa pagoda. Use -- --review to verify the exported GLB."""

from math import cos, isclose, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, square, stone

ASSET = "gapyeong-hyeondeungsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.70
# Body base and span, then soffit elevation, eave span, roof top and seat span.
STORIES = (
    (1.76, .63, 2.12, 1.08, 2.43, .56),
    (2.43, .48, 2.67, .93, 2.95, .44),
    (2.95, .37, 3.13, .76, 3.39, .33),
)


def course(name, profile, material, shade=1):
    stone(name, [square(z, span) for z, span in profile], material, shade)


def canopy(name, soffit, span, top, seat, lift, material, body=0, steps=0):
    # Thick eaves rise at the corners. The rise falls away toward the roof seat.
    lower = [(soffit, seat + .06, 0), (soffit + .04, seat + .13, .01)]
    if steps:
        lower = []
        for step in range(steps):
            width = corbel_width(body, span, step, steps)
            level = soffit + step * .016
            lower.extend(((level, width, 0), (level + .016, width, 0)))
    profile = lower + [
        (soffit + .073, span - .12, lift * .70),
        (soffit + .101, span, lift),
        (soffit + .158, span - .026, lift),
        (top - .035, seat + .14, lift * .15),
        (top, seat, 0),
    ]
    stone(name, [square(z, width, rise) for z, width, rise in profile], material, .94)


def corbel_width(body, span, step, steps):
    return body + .035 + (span - body - .20) * step / (steps - 1)


def build(material):
    # The low, irregular bedrock slab is visible beneath the square pedestal.
    outline = ((-.86, -.65), (-.60, -.81), (.63, -.80), (.88, -.60),
               (.86, .62), (.58, .80), (-.66, .76), (-.87, .51))
    stone("Bedrock footing", [[(x*s, y*s, z) for x, y in outline]
                              for z, s in ((0, .96), (.045, 1), (.15, .98), (.18, .92))],
          material, .86)
    course("Lower pedestal and cornice", (
        (.17, 1.03), (.23, 1.10), (.41, 1.08), (.48, 1.00),
        (.50, .88), (.65, .87), (.67, 1.06), (.76, 1.12),
        (.91, 1.10), (.95, 1.03),
    ), material)
    course("Upper pedestal", ((.94, .87), (1.02, .86), (1.39, .83),
                              (1.43, .89)), material)
    canopy("Broad upper pedestal cover", 1.42, 1.40, 1.76, .71, .093, material)
    for level, (base, body, soffit, span, top, seat) in enumerate(STORIES, 1):
        course(f"Plain body stone {level}", ((base-.005, body), (soffit+.01, body)),
               material, 1.02)
        canopy(f"Lifted roof stone {level}", soffit, span, top, seat,
               .086 - .010*(level-1), material, body=body,
               steps=3 if level == 3 else 4)

    crown = ((3.38, .113), (3.42, .154), (3.47, .147), (3.505, .111),
             (3.52, .105), (3.55, .124), (3.61, .128), (3.66, .110),
             (3.69, .075), (HEIGHT, .036))
    stone("Rounded stone finial", [[(r*cos(tau*i/24), r*sin(tau*i/24), z)
                                    for i in range(24)] for z, r in crown],
          material, .90)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ v.co for v in model.data.vertices]
    assert isclose(min(p.z for p in points), 0, abs_tol=1e-5)
    assert isclose(max(p.z for p in points), HEIGHT, abs_tol=1e-5)
    graph = bpy.context.evaluated_depsgraph_get()
    for soffit, width in [(1.42, 1.40)] + [(row[2], row[3]) for row in STORIES]:
        edge = width / 2 - .018
        hits = [scene.ray_cast(graph, (x, y, soffit), (0, 0, 1), distance=.26)
                for x, y in ((edge, 0), (edge, edge), (-edge, edge),
                             (-edge, -edge), (edge, -edge))]
        assert all(hit[0] for hit in hits), (soffit, hits)
        assert min(hit[1].z for hit in hits[1:]) > hits[0][1].z + .04
    for (_, body, soffit, span, _, _), steps in zip(STORIES, (4, 4, 3)):
        previous = body
        for step in range(steps):
            width = corbel_width(body, span, step, steps)
            radius = (previous + width) / 4
            hit, point, *_ = scene.ray_cast(graph, (radius, 0, soffit - .03), (0, 0, 1))
            assert hit and isclose(point.z, soffit + step * .016, abs_tol=.002)
            previous = width
    print("GLB reimport verified grade, height, lift at all four overhangs and 4/4/3 corbel courses.")

    scene.world = bpy.data.worlds.new("Courtyard sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (.74, .82, 1, 1)
    sky.inputs[1].default_value = .68
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -.006))
    bpy.ops.object.light_add(type="SUN", rotation=(.52, -.56, -.38))
    bpy.context.object.data.energy = 2.0
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, eye, target, lens in (
        ("courtyard", (.48, -7.1, 2.20), (0, 0, 1.81), 51),
        ("roof-corners", (2.26, -3.44, 1.90), (0, 0, 2.33), 51),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    attribute = nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = "Granite"
    surface = nodes["Principled BSDF"]
    surface.inputs["Roughness"].default_value = .93
    granite.node_tree.links.new(attribute.outputs["Color"], surface.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Bedrock footing"]
    bpy.ops.object.join()
    bpy.context.object.name = "Hyeondeungsa three-story pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()
