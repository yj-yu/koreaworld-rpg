"""Build and optionally review an original Gwandeokjeong exterior in Blender.

The centered plinth datum is Z=0 in Blender. The plaza is toward Blender -Y.
Run with -- --review to reimport the final GLB, check it and render two views.
"""

from math import ceil
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_jecheon_cheongpung_hanbyeongnu as timber


ASSET = "jeju-gwandeokjeong"
XS = (-8.80, -5.70, -1.90, 1.90, 5.68, 8.80)
YS = (-6.53, -3.46, 0, 3.43, 6.53)
EAVE_X, EAVE_Y = 12.10, 9.83
GABLE_X, GABLE_Y = 4.70, 4.10
FLOOR = 0.91
box, post, mesh, tube = timber.box, timber.post, timber.mesh, timber.tube


def platform(half_x, half_y, bottom, height):
    box("plinth", "basalt", (0, 0, bottom+height/2),
        (2*half_x-0.12, 2*half_y-0.12, height))
    for axis, span, edge in ((0, half_x, half_y), (1, half_y, half_x)):
        count = round(2*span/1.2)
        pitch = 2*span/count
        for side in (-1, 1):
            for i in range(count):
                along = -span+(i+0.5)*pitch
                x, y = (along, side*edge) if axis == 0 else (side*edge, along)
                size = (pitch-0.014, 0.14) if axis == 0 else (0.14, pitch-0.014)
                box("plinth", "basalt", (x, y, bottom+height/2),
                    (*size, height-0.018), 0.17)


def build_plinth():
    platform(10.78, 8.93, 0, 0.27)
    platform(10.70, 8.86, 0.27, 0.24)
    platform(10.56, 8.64, 0.51, 0.24)
    platform(9.04, 6.84, 0.75, 0.16)
    for i in range(3):
        top = 0.25*(i+1)
        box("entry-stairs", "basalt", (0, -9.63+0.42*i, top/2),
            (3.36, 0.44, top), 0.12)
    box("entry-stairs", "basalt", (0, -7.03, FLOOR-0.08),
        (3.36, 0.40, 0.16), 0.12)
    for x0, x1 in zip(XS, XS[1:]):
        for y0, y1 in zip(YS[1:], YS[2:]):
            box("timber-floor", "deck", ((x0+x1)/2, (y0+y1)/2, FLOOR+0.018),
                (x1-x0, y1-y0, 0.045))
            count = round((x1-x0)/0.27)
            pitch = (x1-x0)/count
            for i in range(count):
                box("timber-floor", "deck", (x0+pitch*(i+0.5), (y0+y1)/2, FLOOR+0.043),
                    (pitch-0.012, y1-y0-0.11, 0.012), 0.19)


def column_axes():
    for x in XS:
        for y in YS:
            perimeter = x in (XS[0], XS[-1]) or y in (YS[0], YS[-1])
            tall = not perimeter and y in (YS[1], YS[3])
            if perimeter or tall:
                yield x, y, tall


def build_frame():
    for x, y, tall in column_axes():
        top = 5.49 if tall else 4.18
        post("column-feet", "basalt", x, y,
             [(FLOOR-0.01, 0.33, 0.33), (FLOOR+0.19, 0.265, 0.265)], 9, 0.13)
        post("timber-columns", "redwood", x, y,
             [(FLOOR+0.18, 0.236, 0.236), (2.32, 0.244, 0.244), (top, 0.203, 0.203)], 12)
        if y in (YS[0], YS[-1]):
            timber.bracket("paired-brackets", x, y, top, -1 if y < 0 else 1, 1, 2)
        if x in (XS[0], XS[-1]):
            timber.bracket("paired-brackets", x, y, top, -1 if x < 0 else 1, 0, 2)
    for y in (YS[0], YS[-1]):
        box("eave-beams", "jade", (0, y, 4.57), (18.12, 0.40, 0.38))
        box("eave-beams", "redwood", (0, y, 4.83), (18.35, 0.40, 0.15))
        for x0, x1 in zip(XS, XS[1:]):
            # Three intermediate supports between the bracket sets on each bay.
            for fraction in (0.25, 0.50, 0.75):
                x = x0+(x1-x0)*fraction
                box("intermediate-supports", "jade", (x, y, 4.86), (0.21, 0.34, 0.34))
                box("intermediate-supports", "redwood",
                    (x, y+(0.23 if y > 0 else -0.23), 5.03), (0.28, 0.69, 0.16))
    for x in (XS[0], XS[-1]):
        box("eave-beams", "jade", (x, 0, 4.57), (0.40, 13.38, 0.38))
        box("eave-beams", "redwood", (x, 0, 4.83), (0.40, 13.55, 0.15))
        for y0, y1 in zip(YS, YS[1:]):
            for fraction in (0.25, 0.50, 0.75):
                y = y0+(y1-y0)*fraction
                box("intermediate-supports", "jade", (x, y, 4.86), (0.34, 0.21, 0.34))
                box("intermediate-supports", "redwood",
                    (x+(0.23 if x > 0 else -0.23), y, 5.03), (0.69, 0.28, 0.16))
    for x in XS[1:-1]:
        box("interior-beams", "redwood", (x, 0, 5.48), (0.36, 8.2, 0.40))
        box("interior-beams", "wood", (x, 0, 6.02), (0.32, 0.38, 0.80))
    for y in (YS[1], YS[3]):
        box("interior-beams", "jade", (0, y, 5.50), (17.31, 0.32, 0.29))
    # S01 is a small white signboard above the entrance to the timber floor.
    box("signboard", "white-ridge", (0, -3.68, 4.30), (1.791, 0.10, 0.590))


def lower_width(outer, inner, t):
    return outer+(inner-outer)*t


def lower_height(u, t):
    return 5.18+0.77*t**1.50+u**8*(0.56-0.37*t)


def long_slope(u, t, side):
    if t <= 0.5:
        s = 2*t
        return (u*lower_width(EAVE_X, GABLE_X, s),
                side*lower_width(EAVE_Y, GABLE_Y, s), lower_height(u, s))
    s = 2*t-1
    return (u*GABLE_X, side*GABLE_Y*(1-s),
            5.95+1.41*(0.23*s+0.77*s**1.48)+(1-s)*0.19*u**8+s*0.23*u*u)


def end_hip(u, t, side):
    return (side*lower_width(EAVE_X, GABLE_X, t),
            u*lower_width(EAVE_Y, GABLE_Y, t), lower_height(u, t))


def raised_ridge(path, height):
    wall = [(x, y, z+0.035) for x, y, z in path]
    wall += [(x, y, z+height) for x, y, z in path]
    n = len(path)
    mesh("ridge-plaster", "white-ridge", wall,
         [(i, i+1, i+1+n, i+n) for i in range(n-1)])
    tube("ridge-crest", "white-ridge", [(x, y, z+height) for x, y, z in path], 0.061)
    for at_tip in (path[0], path[-1]):
        x, y, z = at_tip
        box("ridge-end", "tile", (x, y, z+height+0.025), (0.22, 0.23, 0.13))


def tiled_eave(group, surface, width):
    timber.roof_face(group, surface, width)
    # The end tiles sit on the crests of the barrel courses, below the pale ridges.
    count = ceil(width/0.36)
    for i in range(count):
        u = -1+(2*i+1)/count
        face = Vector(surface(u, 0))
        inside = Vector(surface(u, 0.027))
        outward = (face-inside).normalized()
        lift = Vector((0, 0, 0.044))
        tube(group, "tile-end", [face+0.014*outward+lift, inside+lift], 0.102, 8, 0.14)


def build_roof():
    for side in (-1, 1):
        tiled_eave("long-eaves", lambda u, t: long_slope(u, t, side), 2*EAVE_X)
        tiled_eave("end-hips", lambda u, t: end_hip(u, t, side), 2*EAVE_Y)
        for face in (-1, 1):
            raised_ridge([long_slope(side, i/12, face) for i in range(7)], 0.20)
            raised_ridge([long_slope(side, 0.5+i/24, face) for i in range(13)], 0.27)
        for face in (-1, 1):
            rake = [long_slope(side, 0.5+i/24, face) for i in range(13)]
            sill = [end_hip(face*i/12, 1, side) for i in range(12)]
            outline = rake + sill
            mesh("boarded-gable", "deck", outline, [tuple(range(len(outline)))])
    raised_ridge([long_slope(i/12, 1, 1) for i in range(-12, 13)], 0.33)


def export(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    timber.PALETTE.update({
        "tile": (0.093, 0.104, 0.115),
        "tile-end": (0.19, 0.20, 0.20),
        "basalt": (0.21, 0.209, 0.188),
        "redwood": (0.28, 0.088, 0.072),
        "white-ridge": (0.73, 0.70, 0.63),
    })
    build_plinth()
    build_frame()
    build_roof()

    material = bpy.data.materials.new("Painted wood, basalt and roof tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.87
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])

    verts, faces, color_values, smooth_values = [], [], [], []
    for points, polygons, paint, shading in timber.parts.values():
        offset = len(verts)
        faces.extend(tuple(i+offset for i in face) for face in polygons)
        verts.extend(points)
        color_values.extend(paint)
        smooth_values.extend(shading)
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for face, color, smooth in zip(data.polygons, color_values, smooth_values):
        face.use_smooth = smooth
        for index in face.loop_indices:
            layer.data[index].color = color
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    with TemporaryDirectory() as directory:
        raw = Path(directory) / path.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                 export_yup=True, export_animations=False)
        run([str(timber.ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(path), "-vp", "15", "-kn", "-km", "-ke"], check=True)


def review(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(start, direction, distance=12):
        return scene.ray_cast(depsgraph, Vector(start), Vector(direction), distance=distance)

    # Sample the low eave, turned corner, center of ridge and tip after reimport.
    for x, y, expected in ((0.1, -9.65, 5.24), (11.95, -9.64, 5.94),
                           (0.1, 0, 7.75), (4.63, 0, 8.0)):
        hit, location, *_ = ray((x, y, 10), (0, 0, -1))
        assert hit and abs(location.z-expected) < 0.14, (x, y, location)

    # Confirm each perimeter and taller inner post, open bays, and the stone-to-wood break.
    axes = list(column_axes())
    assert len(axes) == 26
    for x, y, tall in axes:
        z = 4.70 if tall else 2.20
        hit, *_ = ray((x, y-0.45, z), (0, 1, 0), 0.43)
        assert hit, (x, y)
    for x0, x1 in zip(XS, XS[1:]):
        for y in (YS[0], YS[-1]):
            hit, *_ = ray(((x0+x1)/2, y-0.45, 2.20), (0, 1, 0), 0.9)
            assert not hit, (x0, x1, y)
    for y in (-5, -2.5, 1, 5):
        hit, location, *_ = ray((0.10, y, 1.35), (0, 0, -1), 0.65)
        assert hit and abs(location.z-(FLOOR if y < -3.46 else FLOOR+0.049)) < 0.008, (y, location)
    for x in XS:
        for height in (4.32, 4.49):
            hit, *_ = ray((x, -7.21, height), (0, 1, 0), 0.41)
            assert hit, (x, height)
    print("Verified four roof heights, 26 posts, ten open bays, four floor samples and 12 bracket probes.", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1050, 630
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.80, 0.95, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.85
    bpy.ops.object.light_add(type="SUN", rotation=(0.44, -0.58, -0.4))
    bpy.context.object.data.energy = 1.9
    for label, eye, aim, lens in (
        ("plaza", (1, -40, 2.6), (0, 0, 3.9), 38),
        ("oblique", (21, -36, 2.6), (0, 0, 3.9), 37),
        ("brackets", (8.2, -13, 2.55), (4.0, -6.15, 4.36), 44),
    ):
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(aim)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
        scene.render.filepath = str(timber.ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    output = timber.OUTPUT / f"{ASSET}.glb"
    export(output)
    if "--review" in sys.argv:
        review(output)
