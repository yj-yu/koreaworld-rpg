"""Original Sueojangdae exterior. Blender -Y is the courtyard front."""
import sys
from math import cos, pi, sin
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

ID = "gwangju-gyeonggi-sueojangdae"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
XS = (-5.65, -3.64, -1.25, 1.25, 3.64, 5.65)
YS = (-4.65, -2.55, 0, 2.55, 4.65)

PALETTE.update({
    "stone": (0.40, 0.36, 0.29),
    "wood": (0.29, 0.065, 0.043),
    "tile": (0.104, 0.127, 0.14),
    "lime": (0.65, 0.59, 0.46),
    "shutter": (0.047, 0.225, 0.22),
    "blue": (0.032, 0.15, 0.30),
})


def platform():
    random = Random(2153)
    box("terrace", "stone", (0, 0, 0.52), (14.55, 11.62, 1.04))
    for axis, span, edge, count in [(0, 14.7, 5.89, 16), (1, 11.65, 7.34, 13)]:
        for sign in (-1, 1):
            for row in range(3):
                pitch = span / count
                for i in range(count):
                    along = -span/2 + (i+0.5)*pitch
                    if i not in (0, count-1):
                        along += pitch * (0.24 * (row % 2) + random.uniform(-0.16, 0.16))
                    x, y = (along, sign*edge) if axis == 0 else (sign*edge, along)
                    radii = (pitch*0.53, 0.21) if axis == 0 else (0.21, pitch*0.53)
                    bottom = 0.34 * row
                    top = bottom + random.uniform(0.34, 0.39)
                    post("terrace", "stone", x, y, [
                        (bottom, *radii),
                        (top, radii[0]*0.92, radii[1]*0.92),
                    ], 6, 0.14)
    box("terrace", "lime", (0, 0, 1.10), (14.45, 11.65, 0.16), 0.14)
    for step in range(7):
        height = (step+1)*1.18/7
        box("steps", "stone", (0, -7.40+step*0.25, height/2),
            (2.50, 0.28, height), 0.17)


def fixtures(xs, ys, lower):
    foot = 1.18 if lower else 4.95
    head = 3.37 if lower else 6.22
    for x in xs:
        for y in ys:
            on_x = x in (xs[0], xs[-1])
            on_y = y in (ys[0], ys[-1])
            if not (on_x or on_y):
                continue
            if lower:
                post("long octagonal footings", "stone", x, y,
                     [(foot, 0.244, 0.244), (foot+0.60, 0.176, 0.176)], 8)
            base = foot+0.60 if lower else foot
            radius = 0.172 if lower else 0.143
            post("round columns", "wood", x, y, [
                (base, radius, radius), (base+0.35, radius*1.04, radius*1.04),
                (head, radius*0.87, radius*0.87),
            ], 12)
            if on_y:
                bracket("eave brackets", x, y, head, 1 if y > 0 else -1, 1, 1 if lower else 2)
            if on_x:
                bracket("eave brackets", x, y, head, 1 if x > 0 else -1, 0, 1 if lower else 2)
    for color, height in [("jade", head+0.21), ("trim", head+0.34), ("wood", head+0.43)]:
        for side in (ys[0], ys[-1]):
            box("eave beams", color, (0, side, height), (xs[-1]-xs[0]+0.45, 0.24, 0.12))
        for side in (xs[0], xs[-1]):
            box("eave beams", color, (side, 0, height), (0.24, ys[-1]-ys[0]+0.45, 0.12))


def core():
    for x in XS[1:-1]:
        for y in (-2.55, 2.55):
            post("inner columns", "stone", x, y, [(1.18, 0.23, 0.23), (1.32, 0.19, 0.19)])
            post("inner columns", "wood", x, y, [(1.31, 0.16, 0.16), (4.97, 0.14, 0.14)])
    for i in range(24):
        box("inner deck", "deck", ((i-11.5)*0.30, 0, 1.35), (0.296, 5.1, 0.16), 0.10)
    for side in (-1, 1):
        box("low inner railing", "wood", (0, side*2.52, 1.78), (7.35, 0.12, 0.10))
        box("low inner railing", "wood", (side*3.66, 0, 1.78), (0.12, 5.1, 0.10))
        for x in (-3.37, -2.95, 2.95, 3.37):
            box("low inner railing", "wood", (x, side*2.52, 1.60), (0.14, 0.12, 0.36))
    # The rear of the inner enclosure is solid above the open perimeter walk.
    for a, b in zip(XS[1:-2], XS[2:-1]):
        box("rear board wall", "deck", ((a+b)/2, 2.54, 2.62), (b-a, 0.10, 2.37), 0.16)
    for x in (-3.64, 3.64):
        box("inner railing infill", "wood", (x, 0, 1.58), (0.08, 5.05, 0.32))
    box("upper floor", "deck", (0, 0, 4.97), (7.36, 5.20, 0.20))


def shutters():
    for axis, stations, edge in [(0, XS[1:-1], 2.55), (1, (-2.55, 0, 2.55), 3.64)]:
        for sign in (-1, 1):
            for a, b in zip(stations, stations[1:]):
                width = (b-a)/2 - 0.06
                for fraction in (0.25, 0.75):
                    along = a + (b-a)*fraction
                    x, y = (along, sign*edge) if axis == 0 else (sign*edge, along)
                    size = (width, 0.11) if axis == 0 else (0.11, width)
                    box("paired board shutters", "shutter", (x, y, 5.63), (*size, 1.23), 0.06)
                    for stripe in (-1, 1):
                        box("shutter rails", "jade", (x, y, 5.63+stripe*0.43),
                            (*size, 0.075))
                    # Three simple colored sectors keep the painted disks legible at game distance.
                    def point(u, v):
                        return (x+u, y+sign*0.058, 5.55+v) if axis == 0 else (
                            x+sign*0.058, y+u, 5.55+v)
                    for sector, color in enumerate(("wood", "ochre", "blue")):
                        angles = [2*pi*(sector + i/6)/3 for i in range(7)]
                        rim = [point(0.22*cos(t), 0.22*sin(t)) for t in angles]
                        fan = [(0, i, i+1) for i in range(1, 7)]
                        if (axis == 0 and sign > 0) or (axis == 1 and sign < 0):
                            fan = [face[::-1] for face in fan]
                        mesh("shutter medallions", color, [point(0, 0), *rim], fan)
    box("front plaque frame", "wood", (0, -2.78, 6.06), (2.85, 0.17, 0.50))
    box("front plaque face", "lime", (0, -2.875, 6.06), (2.63, 0.035, 0.37))


def roof(name, outer, inner, eave, shoulder, ridge=None):
    ox, oy = outer
    ix, iy = inner

    def hip(u, t, side, end=False):
        x = ox+(ix-ox)*t
        y = oy+(iy-oy)*t
        z = eave+(shoulder-eave)*t**1.60 + u**8*(0.47-0.35*t)
        return (side*x, u*y, z) if end else (u*x, side*y, z)

    def slope(u, t, side):
        if ridge is None:
            return hip(u, t, side)
        if t <= 0.5:
            return hip(u, t*2, side)
        s = t*2-1
        z = shoulder+(ridge-shoulder)*(0.27*s+0.73*s**1.55)
        return (u*ix, side*iy*(1-s), z+u**2*(0.12*(1-s)+0.16*s))

    def coping(path, height):
        points = [Vector(p) for p in path]
        verts = [p+Vector((dx, 0, dz)) for p in points
                 for dx, dz in [(-0.035, 0), (0.035, 0), (-0.035, height), (0.035, height)]]
        faces = []
        across_x = abs(points[-1].x-points[0].x) > abs(points[-1].y-points[0].y)
        if across_x:
            verts = [p+Vector((0, dy, dz)) for p in points
                     for dy, dz in [(-0.035, 0), (0.035, 0), (-0.035, height), (0.035, height)]]
        for i in range(0, len(verts)-4, 4):
            faces.extend([(i, i+4, i+6, i+2), (i+1, i+3, i+7, i+5),
                          (i+2, i+6, i+7, i+3)])
        mesh(name, "lime", verts, faces)
        tube(name, "tile", [p+Vector((0, 0, height)) for p in points], 0.065)

    for side in (-1, 1):
        roof_face(name, lambda u, t: slope(u, t, side), ox*2)
        roof_face(name, lambda u, t: hip(u, t, side, end=True), oy*2)
        for front in (-1, 1):
            coping([hip(side, i/12, front) for i in range(13)], 0.17)
        if ridge is not None:
            rim = [slope(side, 0.5+i/24, -1) for i in range(13)]
            rim += [slope(side, 0.5+i/24, 1) for i in range(11, -1, -1)]
            rim += [hip(i/8, 1, side, end=True) for i in range(7, -8, -1)]
            face = tuple(range(len(rim)))
            mesh("gable masonry", "stone", rim, [face if side < 0 else face[::-1]])
            coping(rim[:13], 0.16)
            coping(rim[12:25], 0.16)
    if ridge is not None:
        coping([slope(i/12, 1, 1) for i in range(-12, 13)], 0.18)
        for side in (-1, 1):
            tube(name, "tile", [(side*ix, 0, 9.02), (side*(ix-0.23), 0, 9.26)],
                 0.06, 6)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    platform()
    fixtures(XS, YS, lower=True)
    core()
    fixtures(XS[1:-1], (-2.55, 0, 2.55), lower=False)
    shutters()
    roof("lower wraparound roof", (7.75, 6.54), (3.78, 2.63), 3.99, 5.10)
    roof("upper hip-and-gable roof", (5.47, 4.25), (2.64, 1.60), 6.98, 7.77, 8.88)

    material = bpy.data.materials.new("Stone, painted timber and tile")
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
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(DEST), "-noq", "-kn", "-km", "-ke"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(DEST))
    obj, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    depsgraph = bpy.context.evaluated_depsgraph_get()
    tree = BVHTree.FromObject(obj, depsgraph)
    to_local = obj.matrix_world.inverted()
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 0.001
    assert abs(max(p.z for p in points)-9.30) < 0.02, max(p.z for p in points)

    def hit(point, direction):
        location, *_ = tree.ray_cast(to_local @ Vector(point),
                                     to_local.to_3x3() @ Vector(direction))
        return None if location is None else obj.matrix_world @ location

    for x in XS:
        base = hit((x, -5.6, 1.22), (0, 1, 0))
        top = hit((x, -5.6, 1.75), (0, 1, 0))
        assert -4.90 < base.y < -4.88 and -4.84 < top.y < -4.81
        diagonal = hit((x+0.7, -5.35, 1.22), (-1, 1, 0))
        assert 0.16 < diagonal.x-x < 0.18
    for a, b in zip(XS, XS[1:]):
        gap = hit(((a+b)/2, -5.6, 1.65), (0, 1, 0))
        assert gap is None or gap.y > -4.5
    outer = hit((0, -5.5, 11), (0, 0, -1))
    inner = hit((0, -3.35, 11), (0, 0, -1))
    assert 3.9 < outer.z < 4.5 and 6.9 < inner.z < 7.5
    print("Verified two roof levels and six tapered octagonal front footings on reimport.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes.get("Background")
    sky.inputs["Color"].default_value = (0.54, 0.63, 0.73, 1)
    sky.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.46, -0.52, 0.1))
    bpy.context.object.data.energy = 2.5
    bpy.context.object.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.34, 0.31, 0.25, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 52
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 710
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for name, location, target, lens in [
        ("courtyard", (0, -36, 1.8), (0, 0, 4.43), 56),
        ("footings-oblique", (11, -25, 2.7), (0, -1.0, 4.0), 43),
    ]:
        camera.location = location
        camera.data.lens = lens
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
