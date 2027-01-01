"""Build the Jabangnu exterior in meters. Blender -Y faces the outer approach."""
import math
import sys
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, ROOT, box, bracket, mesh, parts, post, roof_face, tube,
)

ID = "goseong-okcheonsa-jabangnu"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
XS = (-8.8, -6.45, -4.05, -1.30, 1.30, 4.05, 6.45, 8.8)
YS = (-3.55, -1.02, 1.02, 3.55)
PLINTH = 2.18
POST_HEAD = 5.32
EAVE = 6.22
SHOULDER = 7.39
RIDGE = 8.52


def foundation():
    box("retaining wall core", "mortar", (0, 0, 0.79), (23.3, 9.10, 1.58))
    rng = Random(2205)
    for axis, span, edge in ((0, 23.3, 4.51), (1, 9.02, 11.61)):
        count = round(span/0.66)
        pitch = span/count
        for side in (-1, 1):
            for row in range(3):
                for i in range(count):
                    along = -span/2+(i+0.5+0.22*(row%2))*pitch
                    along += pitch*rng.uniform(-0.20, 0.12)
                    x, y = (along, side*edge) if axis == 0 else (side*edge, along)
                    radius = pitch*rng.uniform(0.43, 0.56)
                    radii = (radius, 0.19) if axis == 0 else (0.19, radius)
                    bottom = max(0, row*0.51-rng.uniform(0.035, 0.10))
                    top = min(1.59, (row+1)*0.53+rng.uniform(0.02, 0.16))
                    post("rubble facing", "stone", x, y,
                         [(bottom, radii[0]*0.73, radii[1]*0.73), (bottom+0.18, *radii),
                          (top, radii[0]*0.75, radii[1]*0.75)], 6, 0.26)
    box("dressed stone plinth", "cap", (0, 0, 1.86), (21.5, 8.72, 0.56))
    box("dressed stone coping", "cap", (0, 0, 2.15), (21.7, 8.84, 0.06))
    for i in range(21):
        x = i - 10
        box("plinth facing blocks", "cap", (x, -4.36, 1.86),
            (0.982, 0.08, 0.55), 0.15)


def timber():
    for x in XS:
        for y in YS:
            if x not in (XS[0], XS[-1]) and y not in (YS[0], YS[-1]):
                continue
            post("footings", "cap", x, y, [(PLINTH, 0.38, 0.33), (2.36, 0.30, 0.27)], 8, 0.14)
            post("perimeter posts", "wood", x, y,
                 [(2.34, 0.255, 0.24), (2.59, 0.23, 0.22), (POST_HEAD, 0.20, 0.20)], 12, 0.06)
            if y in (YS[0], YS[-1]):
                bracket("column-top arms", x, y, POST_HEAD, math.copysign(1, y), 1, 2)
            if x in (XS[0], XS[-1]):
                bracket("column-top arms", x, y, POST_HEAD, math.copysign(1, x), 0, 2)
    for y in (YS[0], YS[-1]):
        box("longitudinal eave beams", "ochre", (0, y, 5.82), (18.3, 0.37, 0.27))
    for x in (XS[0], XS[-1]):
        box("end eave beams", "ochre", (x, 0, 5.82), (0.37, 7.4, 0.27))
    for x in XS[1:-1]:
        post("inner tall posts", "wood", x, 0, [(2.27, 0.22, 0.22), (6.53, 0.18, 0.18)], 12)
    for x in XS:
        tube("transverse ties", "wood", [(x, -3.60, 5.74), (x, 3.60, 5.74)], 0.16, 8)
    box("inner tie", "wood", (0, 0, 6.53), (17.7, 0.33, 0.38))
    box("raised timber floor", "deck", (0, -1.265, 2.26), (17.6, 4.57, 0.16))
    for x in XS:
        box("courtyard balusters", "wood", (x, YS[2], 2.68), (0.17, 0.17, 0.74))
    for a, b in zip(XS, XS[1:]):
        for z in (2.48, 2.99):
            box("courtyard rails", "wood", ((a+b)/2, YS[2], z), (b-a, 0.12, 0.13))
        for fraction in (0.25, 0.50, 0.75):
            box("courtyard balusters", "deck", (a+(b-a)*fraction, YS[2], 2.72), (0.09, 0.10, 0.48))


def vent_panel(left, right, y):
    """A sill panel with one circular aperture per half bay."""
    for a, b in ((left, (left+right)/2), ((left+right)/2, right)):
        center = (a+b)/2
        inner = [(center+0.062*math.cos(i*math.pi/4), 2.64+0.062*math.sin(i*math.pi/4))
                 for i in range(8)]
        outer = [(b, 2.64), (b, 3.09), (center, 3.09), (a, 3.09),
                 (a, 2.64), (a, PLINTH), (center, PLINTH), (b, PLINTH)]
        vertices = [(x, y+offset, z) for offset in (0, 0.19) for ring in (outer, inner)
                    for x, z in ring]
        faces = []
        for i in range(8):
            j = (i+1) % 8
            faces.extend([(i, j, j+8, i+8), (i+16, i+24, j+24, j+16),
                          (i+8, j+8, j+24, i+24), (i, i+16, j+16, j)])
        mesh("perforated ochre sill", "plaster", vertices, faces)


def enclosure():
    front = YS[0]
    for bay, (a, b) in enumerate(zip(XS, XS[1:])):
        width = b-a
        center = (a+b)/2
        vent_panel(a, b, front-0.13)
        box("window sill beam", "wood", (center, front, 3.11), (width, 0.28, 0.19))
        box("front lintel", "wood", (center, front, 4.62), (width, 0.28, 0.17))
        box("pale transom", "lime", (center, front, 4.89), (width-0.34, 0.13, 0.41))
        for side in (-1, 1):
            x = a+0.29 if side < 0 else b-0.29
            box("shutter jambs", "wood", (x, front, 3.88), (0.19, 0.24, 1.48))
            leaf = width/2-0.30
            closed = bay in (0, 3)
            for i in range(5):
                along = (i+0.5)*leaf/5
                if closed:
                    point = (center+side*along, front-0.18, 3.88)
                    sizes = (leaf/5-0.008, 0.09, 1.33)
                else:
                    point = (x, front-0.15-along, 3.88)
                    sizes = (0.09, leaf/5-0.008, 1.33)
                box("weathered board shutters", "shutter", point, sizes, 0.19)
            for z in (3.45, 4.32):
                if closed:
                    point, sizes = (center+side*leaf/2, front-0.23, z), (leaf, 0.04, 0.071)
                else:
                    point, sizes = (x-side*0.055, front-0.15-leaf/2, z), (0.04, leaf, 0.071)
                box("shutter battens", "deck", point, sizes)
    for x in (XS[0], XS[-1]):
        for a, b in zip(YS[:2], YS[1:3]):
            box("side infill", "plaster", (x, (a+b)/2, 3.67), (0.17, b-a, 2.96))
            for z in (3.12, 4.55):
                box("side cross beams", "wood", (x, (a+b)/2, z), (0.26, b-a, 0.16))
    box("front plaque", "plaque", (0, front-0.39, 5.48), (1.68, 0.11, 0.49))


def roof():
    outer_x, outer_y = 11.05, 4.98
    inner_x, inner_y = 6.15, 2.42

    def hip(u, t, side, end=False):
        x = outer_x+(inner_x-outer_x)*t
        y = outer_y+(inner_y-outer_y)*t
        z = EAVE+(SHOULDER-EAVE)*t**1.6 + u**8*(0.42*(1-t)) + u**2*0.14*t
        return (side*x, u*y, z) if end else (u*x, side*y, z)

    def long_slope(u, t, side):
        if t <= 0.5:
            return hip(u, t*2, side)
        s = t*2-1
        rise = (RIDGE-SHOULDER)*(0.37*s+0.63*s**1.58)
        return u*inner_x, side*inner_y*(1-s), SHOULDER+rise+u**2*(0.14+0.22*s)

    def coping(path):
        tube("ridge cap", "cap", [(x, y, z+0.069) for x, y, z in path], 0.088, 6)
        tube("ridge cap", "ridge", [(x, y, z+0.16) for x, y, z in path], 0.10, 8)

    for side in (-1, 1):
        roof_face("roof tiles", lambda u, t: long_slope(u, t, side), outer_x*2)
        roof_face("roof tiles", lambda u, t: hip(u, t, side, end=True), outer_y*2)
        for front in (-1, 1):
            coping([hip(side, i/12, front) for i in range(13)])
            coping([long_slope(side, 0.5+i/24, front) for i in range(13)])
        rim = [long_slope(side, 0.5+i/24, -1) for i in range(13)]
        rim += [long_slope(side, 0.5+i/24, 1) for i in range(11, -1, -1)]
        rim += [hip(i/8, 1, side, end=True) for i in range(7, -8, -1)]
        face = tuple(range(len(rim)))
        mesh("end gables", "shutter", rim, [face if side < 0 else face[::-1]])
    coping([long_slope(i/18, 1, 1) for i in range(-18, 19)])


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    PALETTE.update(
        wood=(0.245, 0.106, 0.058), ochre=(0.46, 0.25, 0.098),
        jade=(0.208, 0.145, 0.069), tile=(0.129, 0.155, 0.176),
        plaster=(0.65, 0.34, 0.135), lime=(0.74, 0.71, 0.61),
        stone=(0.34, 0.30, 0.23), mortar=(0.19, 0.17, 0.14), cap=(0.45, 0.42, 0.33),
        shutter=(0.37, 0.29, 0.20),
    )
    parts.clear()
    foundation()
    timber()
    enclosure()
    roof()

    material = bpy.data.materials.new("Stone, timber and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.86
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, tint, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = tint
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    bpy.ops.object.join()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.object.name = ID
    bpy.context.object.data.name = ID
    with TemporaryDirectory() as directory:
        raw = Path(directory) / DEST.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(DEST),
             "-vp", "15", "-kn", "-km"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(DEST))
    obj, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
    inverse = obj.matrix_world.inverted()
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 0.001
    assert 9.15 > max(p.z for p in points) > 9.10

    def hit(position, direction):
        point, *_ = tree.ray_cast(inverse @ Vector(position), inverse.to_3x3() @ Vector(direction))
        return None if point is None else obj.matrix_world @ point

    for a, b in zip(XS, XS[1:]):
        for fraction in (0.25, 0.75):
            x = a+(b-a)*fraction
            opening = hit((x, -6, 2.64), (0, 1, 0))
            solid = hit((x, -6, 2.77), (0, 1, 0))
            assert opening is None or opening.y > -3.2
            assert -3.69 < solid.y < -3.66
        x = (a+b)/2
        upper = hit((x, 6, 4.0), (0, -1, 0))
        rail = hit((x, 6, 2.99), (0, -1, 0))
        assert upper is None or upper.y < 0.8
        assert 1.05 < rail.y < 1.10
    center = hit((0, 0, 10), (0, 0, -1))
    shoulders = [hit((x, 0, 10), (0, 0, -1)) for x in (-6.0, 6.0)]
    eaves = [hit((x, -4.85, 10), (0, 0, -1)) for x in (0, -10.5, 10.5)]
    assert all(p.z > center.z+0.25 for p in shoulders)
    assert all(p.z > eaves[0].z+0.15 for p in eaves[1:])
    print("Verified ridge and eave lift, fourteen sill vents and seven open railed courtyard bays.", flush=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.56, 0.64, 0.73, 1)
    background.inputs["Strength"].default_value = 0.65
    bpy.ops.object.light_add(type="SUN", rotation=(0.35, -0.4, 0.1))
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = 0.13
    bpy.ops.mesh.primitive_plane_add(size=150, location=(0, 0, -0.015))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 660
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, lens in (
        ("approach", (0, -35, 1.7), (0, 0, 4.30), 43),
        ("front-oblique", (-17, -29, 3.6), (0, 0, 4.35), 44),
        ("courtyard", (10, 14, 3.9), (0, 0.40, 3.95), 28),
    ):
        camera.location = position
        camera.data.lens = lens
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
