"""Build the Jisan-dong pagoda. Pass --review to check and render the exported GLB."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yangsan_tongdosa_pagoda import (
    connect_rings,
    granite_material,
    pilastered_stone,
    rotate,
    shade_stone,
    square,
)

ROOT = Path(__file__).resolve().parents[2]
NAME = "gwangju-jisandong-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
HEIGHT = 7.24  # Academy of Korean Studies, 724 cm.
FOOTPRINT = 3.38

# Body base, body width, roof underside, roof seat height, eave span, seat width.
# All component measurements are estimates from the KHS front and oblique views.
STORIES = (
    (1.92, 1.14, 3.05, 3.80, 2.08, 1.02),
    (3.80, 0.99, 4.21, 4.72, 1.77, 0.88),
    (4.72, 0.85, 5.10, 5.62, 1.63, 0.76),
    (5.62, 0.73, 5.95, 6.36, 1.43, 0.68),
    (6.36, 0.64, 6.62, 6.92, 1.28, 0.53),
)


def pedestal_wall(name, low, high, width, relief):
    half = width / 2
    face = [(-half, 0), (-half + width * 0.15, 0),
            (-half + width * 0.15 + 0.01, relief)]
    for center in (-width / 6, width / 6):
        face.extend([(center - 0.064, relief), (center - 0.054, 0),
                     (center + 0.054, 0), (center + 0.064, relief)])
    face.extend([(half - width * 0.15 - 0.01, relief), (half - width * 0.15, 0)])
    return connect_rings(name, [
        [(*rotate(x, inset - half, side), z) for side in range(4) for x, inset in face]
        for z in (low, high)
    ])


def roof_profile(tier, underside, top, span, seat, body):
    count = 5 if tier == 1 else 4
    rise = (0.23 if tier == 1 else (top - underside) * 0.35) / count
    first = body + (span - body) * 0.10
    last = span * 0.91
    treads = [(underside, first, 0)]
    checks = []
    for step in range(count):
        z = underside + step * rise
        width = first + (last - first) * step / (count - 1)
        if step:
            treads.append((z, width, 0))
        treads.append((z + rise, width, 0))
        checks.append((z + rise / 2, width))
    eave = underside + count * rise
    lift = 0.065 if tier == 1 else 0.056
    return treads + [
        (eave, span, 0),
        (eave + 0.055, span, lift),
        (eave + 0.075, span * 0.97, lift),
        (top - 0.035, seat + 0.14, 0),
        (top - 0.016, seat, 0),
        (top, seat, 0),
    ], checks


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = granite_material()
    footing = pedestal_wall("Lower pedestal stones", 0, 0.34, 3.31, 0.024)
    stones = [
        (footing, 0.89),
        (square("Lower cap", [(0.34, 3.30, 0), (0.374, FOOTPRINT, 0),
                              (0.47, FOOTPRINT, 0), (0.52, 3.02, 0),
                              (0.57, 2.57, 0), (0.63, 2.49, 0)]), 0.99),
        (pedestal_wall("Upper pedestal stones", 0.63, 1.70, 2.48, 0.030), 1.0),
        (square("Upper cap", [(1.70, 2.49, 0), (1.74, 2.59, 0),
                              (1.78, 2.59, 0), (1.78, 2.69, 0),
                              (1.86, 2.69, 0), (1.90, 1.39, 0),
                              (1.92, 1.24, 0)]), 1.06),
    ]
    for tier, (bottom, body, underside, top, span, seat) in enumerate(STORIES, 1):
        stones.append((pilastered_stone(f"Body {tier}", bottom, underside, body,
                                       body * 0.20, 0.023), 1.03 + 0.013 * tier))
        profile, _ = roof_profile(tier, underside, top, span, seat, body)
        stones.append((square(f"Roof {tier}", profile), 0.93 + 0.013 * tier))

    crown = STORIES[-1][3]
    stones.append((square("Square finial base", [(crown, 0.55, 0),
                                                (crown + 0.065, 0.51, 0)]), 0.91))
    rings = []
    for z, radius in [(crown + 0.064, 0.19), (7.03, 0.235),
                      (7.09, 0.213), (7.125, 0.125)]:
        ring = []
        for index in range(16):
            angle = math.tau * index / 16
            edge = radius * (1 + 0.10 * math.cos(angle * 3) + 0.07 * math.sin(angle * 5))
            ring.append((edge * math.cos(angle), edge * math.sin(angle), z))
        rings.append(ring)
    stones.append((connect_rings("Rounded finial remnant", rings), 0.79))
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.012, depth=HEIGHT - 7.11,
                                       location=(0, 0, (HEIGHT + 7.11) / 2))
    pin = bpy.context.object
    pin.name = "Exposed finial stem"
    stones.append((pin, 0.37))
    for obj, tint in stones:
        shade_stone(obj, granite, tint)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = NAME


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    bounds = [(-FOOTPRINT / 2, FOOTPRINT / 2)] * 2 + [(0, HEIGHT)]
    for axis, (minimum, maximum) in enumerate(bounds):
        assert abs(min(p[axis] for p in points) - minimum) < 0.001
        assert abs(max(p[axis] for p in points) - maximum) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for tier, (_, body, underside, top, span, seat) in enumerate(STORIES, 1):
        band = [p for p in points if underside < p.z < top]
        assert abs(max(abs(p.x) for p in band) * 2 - span) < 0.001
        assert abs(max(abs(p.y) for p in band) * 2 - span) < 0.001
        _, treads = roof_profile(tier, underside, top, span, seat, body)
        assert len(treads) == (5 if tier == 1 else 4)
        for z, width in treads:
            for side in (-1, 1):
                hit, location, *_ = scene.ray_cast(depsgraph, (0, side * 4, z), (0, -side, 0))
                assert hit and abs(location.y - side * width / 2) < 0.001
    print("Verified centered bounds, all five eave widths and 42 soffit riser hits.")


def render():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Daylight")
    world.use_nodes = True
    sky = world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.72, 0.80, 0.92, 1)
    sky.inputs[1].default_value = 0.85
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    ground = bpy.data.materials.new("Ground preview")
    ground.diffuse_color = (0.21, 0.25, 0.16, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.36, -0.64, -0.50))
    bpy.context.object.data.energy = 2.1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for name, location, target, lens, frame in [
        ("front", (0, -21, 1.66), (0, 0, 3.56), 88, (640, 840)),
        ("oblique", (-6.5, -14, 1.64), (0, 0, 3.54), 64, (640, 840)),
        ("soffits", (-2.6, -5.2, 2.05), (0, 0, 3.92), 70, (760, 720)),
    ]:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = frame
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        verify()
        render()
