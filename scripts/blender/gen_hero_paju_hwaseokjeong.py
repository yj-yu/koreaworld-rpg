"""Build the standing Hwaseokjeong pavilion. Blender -b -P this file -- --review."""

from math import ceil
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, mesh, parts, roof_face, tube,
)

ROOT = Path(__file__).resolve().parents[2]
ASSET = "paju-hwaseokjeong"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
BAY = 2.27
XS = tuple(BAY * index for index in (-1.5, -0.5, 0.5, 1.5))
YS = (-BAY, 0, BAY)
FRET_POSITIONS = (0.24, 0.50, 0.76)
EAVE_X, EAVE_Y, EAVE_Z = 4.81, 3.57, 3.19
GABLE_X, GABLE_Y, SHOULDER, RIDGE = 2.98, 1.48, 3.98, 5.07


def foundation():
    box("base", "stone", (0, 0, 0.13), (8.69, 6.55, 0.26))
    box("base", "stone", (0, 0, 0.34), (8.57, 6.48, 0.25))
    for i in range(10):
        x = (i - 4.5) * 0.869
        for y in (-3.22, 3.22):
            box("base", "stone", (x, y, 0.32), (0.867, 0.15, 0.31), 0.10)
        box("base", "stone", (x, 0, 0.451), (0.867, 6.30, 0.048), 0.07)
    for i in range(7):
        for x in (-4.28, 4.28):
            box("base", "stone", (x, (i - 3) * 0.9, 0.32), (0.17, 0.898, 0.31), 0.08)
    for x in (-2.23, 0, 2.23):
        box("base", "stone", (x, -3.40, 0.084), (1.98, 0.40, 0.168), 0.07)
    box("floor", "deck", (0, 0, 0.59), (7.14, 4.91, 0.20))
    for i in range(33):
        box("floor", "deck", ((i - 16) * 0.214, 0, 0.693),
            (0.211, 4.87, 0.018), 0.17)


def apron(start, end, fixed, along_x):
    """Low rectangular infill leaves the upper bays open to the river."""
    def member(color, at, z, length, thickness, height):
        coords = (at, fixed) if along_x else (fixed, at)
        size = (length, thickness) if along_x else (thickness, length)
        box("aprons", color, (*coords, z), (*size, height))

    center = (start + end) / 2
    member("wood", center, 0.887, BAY - 0.12, 0.14, 0.37)
    member("wood", center, 1.095, BAY - 0.12, 0.18, 0.085)
    for index in (-1.5, -0.5, 0.5, 1.5):
        member("jade", center + index * 0.42, 1.005, 0.329, 0.163, 0.094)


def front_eave_panel(start):
    """Three tapered ornaments bridge the open gap above the lower rail."""
    y = YS[0]
    center = start + BAY / 2
    for fraction in FRET_POSITIONS:
        x = start + BAY * fraction
        outline = ((-0.09, 2.485), (0.09, 2.485),
                   (0.19, 2.69), (-0.19, 2.69))
        vertices = [(x + offset, y + depth, z)
                    for depth in (-0.13, 0.13) for offset, z in outline]
        faces = [(0, 1, 2, 3), (7, 6, 5, 4), (1, 0, 4, 5),
                 (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)]
        mesh("frame", "jade", vertices, faces)
    box("frame", "trim", (center, y, 2.425), (BAY, 0.235, 0.15))
    for z in (2.36, 2.49):
        box("frame", "ochre", (center, y, z), (BAY - 0.25, 0.243, 0.015))


def structure():
    def beam(color, start, end, width, height, level):
        a, b = Vector(start), Vector(end)
        center = (a + b) / 2
        length = (b - a).length
        plan = (length, width) if a.y == b.y else (width, length)
        box("frame", color, (*center, level), (*plan, height))

    for x in XS:
        for y in YS:
            if x in (XS[0], XS[-1]) or y != 0:
                box("frame", "stone", (x, y, 0.565), (0.40, 0.40, 0.18), 0.10)
                box("frame", "wood", (x, y, 1.799), (0.265, 0.265, 2.288), 0.10)
    for start, end in (
        ((XS[0]-0.27, YS[0]), (XS[-1]+0.27, YS[0])),
        ((XS[0]-0.27, YS[-1]), (XS[-1]+0.27, YS[-1])),
        ((XS[0], YS[0]-0.23), (XS[0], YS[-1]+0.23)),
        ((XS[-1], YS[0]-0.23), (XS[-1], YS[-1]+0.23)),
    ):
        beam("jade", start, end, 0.31, 0.23, 2.79)
        beam("ochre", start, end, 0.326, 0.044, 2.895)
        beam("trim", start, end, 0.26, 0.30, 3.045)

    # The broad longitudinal member lands directly on the square post heads.
    # The front eave panels are decorative members between the posts.
    for y in (YS[0], YS[-1]):
        for index, (start, end) in enumerate(zip(XS, XS[1:])):
            if y > 0 or index != 1:
                apron(start, end, y, True)
            if y < 0 and index != 1:
                front_eave_panel(start)
                continue
            for fraction in FRET_POSITIONS:
                x = start + BAY * fraction
                box("frame", "trim", (x, y, 2.67), (0.19, 0.335, 0.15))
                box("frame", "ochre", (x, y, 2.70), (0.106, 0.35, 0.045))
    for x in (XS[0], XS[-1]):
        for start, end in zip(YS, YS[1:]):
            apron(start, end, x, False)
    for x in XS:
        box("frame", "jade", (x, 0, 3.03), (0.23, 4.81, 0.21))
    box("plaque", "plaque", (0, -2.48, 2.593), (1.46, 0.072, 0.41))
    for z in (2.39, 2.80):
        box("plaque", "ochre", (0, -2.53, z), (1.51, 0.065, 0.037))


def roof():
    def shoulder_slope_adjustment(u):
        lower = (1.62 * (SHOULDER - EAVE_Z) - 0.34 * u**8) / (EAVE_Y - GABLE_Y)
        upper = (0.32 * (RIDGE - SHOULDER) + 0.28 * u**4 - 0.12 * u**8) / GABLE_Y
        # The tile skin samples three spans on either side of the shoulder.
        return (upper - lower) / 4

    def hip_height(u, t):
        return EAVE_Z + (SHOULDER - EAVE_Z) * t**1.62 + u**8 * (0.46 - 0.34*t)

    def hip(u, t, side):
        return (side * (EAVE_X + (GABLE_X-EAVE_X)*t),
                u * (EAVE_Y + (GABLE_Y-EAVE_Y)*t), hip_height(u, t))

    def main(u, t, side):
        if t <= 0.5:
            s = 2*t
            ease = shoulder_slope_adjustment(u) * (EAVE_Y - GABLE_Y) * s**2 * (s-1)
            return (u * (EAVE_X + (GABLE_X-EAVE_X)*s),
                    side * (EAVE_Y + (GABLE_Y-EAVE_Y)*s), hip_height(u, s) + ease)
        s = 2*t-1
        lift = (1-s)*0.12*u**8 + s*0.28*u**4
        ease = -shoulder_slope_adjustment(u) * GABLE_Y * s * (1-s)**2
        return (u*GABLE_X, side*GABLE_Y*(1-s),
                SHOULDER + (RIDGE-SHOULDER)*(0.32*s+0.68*s**1.7) + lift + ease)

    for sign in (-1, 1):
        def long_slope(u, t):
            return main(u, t, sign)

        def end_slope(u, t):
            return hip(u, t, sign)

        for slope, width in ((long_slope, EAVE_X*2), (end_slope, EAVE_Y*2)):
            columns = ceil(width / 0.36)
            roof_face("roof", slope, width)
            for index in range(columns):
                u = -1 + (2*index+1)/columns
                x, y, z = slope(u, 0)
                a, b, c = slope(u, 0.07)
                vector = Vector((a-x, b-y, c-z)).normalized()
                tip = Vector((x, y, z+0.026))
                tube("roof", "ridge", [tip-0.061*vector, tip+0.08*vector], 0.064, 8, 0.12)
        front = [main(sign, t/24, -1) for t in range(12, 25)]
        back = [main(sign, t/24, 1) for t in range(23, 11, -1)]
        sill = [hip(i/12, 1, sign) for i in range(11, -12, -1)]
        panel = front + back + sill
        face = tuple(range(len(panel)))
        mesh("roof", "wood", panel, [face if sign < 0 else face[::-1]])
        for side in (-1, 1):
            tube("roof", "ridge", [main(sign, t/24, side) for t in range(25)], 0.085)
    tube("roof", "ridge", [main(i/15, 1, 1) for i in range(-15, 16)], 0.102)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(stone=(0.53, 0.46, 0.36), wood=(0.25, 0.062, 0.038),
                   jade=(0.075, 0.31, 0.204), trim=(0.095, 0.25, 0.163),
                   tile=(0.126, 0.122, 0.113), ridge=(0.15, 0.144, 0.128))
    foundation()
    structure()
    roof()
    material = bpy.data.materials.new("Painted timber and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.87
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.context.object.data.name = ASSET
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             export_animations=False)


def review(baseline=None, roof_baseline=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(roof_baseline or baseline or GLB))
    scene = bpy.context.scene
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    bounds = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    assert abs(min(point.z for point in bounds)) < 0.001
    for axis in (0, 1):
        assert abs(min(point[axis] for point in bounds) + max(point[axis] for point in bounds)) < 0.001
    assert abs(max(point.z for point in bounds) - 5.45) < 0.04
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(x, y, z, direction=(0, 1, 0), distance=2):
        return scene.ray_cast(graph, (x, y, z), direction, distance=distance)[0]

    # Four front columns, three open upper bays, and a clear central entrance.
    for x in XS:
        assert hit(x, -4, 1.8)
    for start in XS[:-1]:
        assert not hit(start+BAY/2, -4, 1.8)
    assert not hit(0, -4, 0.98)
    assert all(hit(x, -4, 0.98) for x in (-BAY, BAY))
    # Two side bays, both open above the infill and fitted with low panels.
    for y in (-BAY/2, BAY/2):
        assert not hit(5, y, 1.8, (-1, 0, 0), 3)
        assert hit(5, y, 0.98, (-1, 0, 0), 3)
    # Raised hip corners at the same fore-aft station as the lower eave center.
    def roof_height(x, y=-3.44):
        found, location, *_ = scene.ray_cast(graph, (x, y, 7), (0, 0, -1))
        assert found
        return location.z

    assert roof_height(4.42) - roof_height(0) > 0.21
    print("Reimport passed: centered envelope, raised eave corners, front and side bays, apron and open entry.")
    for start in (XS[0], XS[2]):
        for fraction in FRET_POSITIONS:
            x = start + BAY * fraction
            assert hit(x, -4, 2.53) != bool(baseline)
            assert hit(x + 0.135, -4, 2.66) != bool(baseline)
            assert not hit(x + 0.135, -4, 2.53)
        for fraction in (0.37, 0.63):
            x = start + BAY * fraction
            assert not hit(x, -4, 2.58)
            assert hit(x, -4, 2.42) != bool(baseline)
    assert not hit(0, -4, 2.32)
    print("Reimport passed: taper, open gaps, lower rail and clear center entry.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 690
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.47, 0.54, 0.64, 1)
    bg.inputs["Strength"].default_value = 0.62
    bpy.ops.object.light_add(type="SUN", rotation=(0.49, -0.37, -0.37))
    bpy.context.object.data.energy = 2
    bpy.ops.object.light_add(type="AREA", location=(0, -8, 3.8), rotation=(1.35, 0, 0))
    bpy.context.object.data.energy = 500
    bpy.context.object.data.size = 7
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    if baseline:
        views = [("eave-frame-baseline", (5, -14, 1.9), (1.9, -2.27, 2.67), 4.4)]
    else:
        label = "roof-profile-baseline" if roof_baseline else "roof-profile-revision"
        views = [(label, (8, -24, 3.7), (0, 0, 2.64), 12.8)]
        if not roof_baseline:
            views.append(("roof-profile-gable", (14, -11, 5.3), (1.25, 0, 4.1), 8))
        outer = roof_height(0, -(GABLE_Y + (EAVE_Y - GABLE_Y) / 3))
        joint = roof_height(0, -GABLE_Y)
        inner = roof_height(0, -2 * GABLE_Y / 3)
        lower_slope = (joint - outer) / ((EAVE_Y - GABLE_Y) / 3)
        upper_slope = (inner - joint) / (GABLE_Y / 3)
        print(f"Roof shoulder rise per meter: {lower_slope:.3f} below, {upper_slope:.3f} above.")
        if not roof_baseline:
            assert abs(lower_slope - upper_slope) < 0.05
    for label, position, target, scale in views:
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
