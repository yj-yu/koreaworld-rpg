"""Ulsan Museum, Taehwasa stupa. Run in Blender with -- --review for GLB views."""
import sys
import subprocess
from math import atan2, cos, sin, pi, exp, hypot
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "ulsan-taehwasa-stupa"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SLAB = .25
# Heights relative to the slab top and estimated radial sections.
PROFILE = [(0, .389), (.018, .412), (.07, .424), (.24, .435), (.42, .432),
           (.57, .415), (.68, .395), (.77, .365), (.85, .325), (.92, .266),
           (.97, .201), (1.015, .119), (1.057, .043), (1.07, .012)]


def radius(h):
    for (a, r), (b, s) in zip(PROFILE, PROFILE[1:]):
        if h <= b:
            return r + (s-r) * (h-a) / (b-a)


def relief(angle, h):
    # Soft volumes in the stone surface. Poses stand in for worn carvings.
    sector = round(angle * 6 / pi)
    x = (angle - sector * pi / 6) * .43
    if not .025 < h < .54:
        return 0

    def mound(u, v, w, t):
        return exp(-((x-u)/w)**2 - ((h-v)/t)**2)

    depth = .022*mound(0, .463, .033, .038) + .014*mound(0, .373, .05, .067)
    depth += .009*mound(0, .235, .041, .087)
    for side in (-1, 1):
        depth += .01*mound(side*.023, .491, .012, .019)
        depth += .009*mound(side*.025, .142, .018, .084)
        depth += .014*mound(side*.058, .401, .026, .026)
        depth += .015*mound(side*.074, .362, .016, .042)
        rise = .06 if sector % 3 == side + 1 else 0
        for j in range(5):
            depth += .006*mound(side*(.066-.013*j), .336+(.012+rise/4)*j, .016, .016)
    return depth


def solid(name, rows):
    size = len(rows[0])
    verts = [p for row in rows for p in row]
    faces = [tuple(reversed(range(size)))]
    for start in range(0, len(verts)-size, size):
        for i in range(size):
            a, b = start+i, start+(i+1) % size
            faces.append((a, b, b+size, a+size))
    faces.append(tuple(range(len(verts)-size, len(verts))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def slab():
    # Rear fracture on the viewer's left when looking at the back.
    rim = [(-.895, -.625), (.895, -.625), (.895, .345), (.58, .434),
           (.355, .514), (-.27, .625), (-.895, .625)]
    rows = []
    for j in range(17):
        z = SLAB*j/16
        row = []
        for edge, (a, b) in enumerate(zip(rim, rim[1:]+rim[:1])):
            bays = (3, 2, 0, 0, 0, 0, 2)[edge]
            for k in range(32*bays or 16):
                t = k/(32*bays or 16)
                x, y = (a[i]*(1-t)+b[i]*t for i in (0, 1))
                d = .012 if j in (0, 16) else 0
                if bays:
                    u = abs((k % 32)/16-1)
                    arch = .158+.033*cos(u*pi)-.014*sin(u*3*pi)
                    if u < .87 and .055 < z < arch:
                        d += .011
                d += .006*abs(noise.noise(Vector((x, y, z))*28)) if k else 0
                row.append((x*(1-d), y*(1-d), z))
        rows.append(row)
    return solid("Fractured slab", rows)


def build():
    base = slab()
    rows = []
    levels = sorted({h for h, _ in PROFILE} | {i*.01 for i in range(1, 54)}
                    | {.54+i*.015 for i in range(35)})
    for h in levels:
        row = []
        for i in range(216):
            a = 2*pi*i/216
            r = radius(h)
            x, y = sin(a)*r, -cos(a)*r
            r += relief(a, h) + .0035*noise.fractal(Vector((x, y, h))*16, 1, 2, 3)
            # Shallow rain channel follows the rounded head of the recess.
            if y < 0 and .57 < h < .957:
                distance = hypot(x, max(0, h-.745))
                r -= .012*exp(-((distance-.165)/.012)**2)
            row.append((sin(a)*r, -cos(a)*r, SLAB+h))
        rows.append(row)
    body = solid("Taehwasa", rows)
    # Extrude the arch toward the viewer. Depth datum is the center of the sill.
    arch = [(-.135, .58), (.135, .58)]
    arch.extend((.135*cos(i*pi/24), .745+.135*sin(i*pi/24)) for i in range(25))
    cutter = solid("Niche", [[(x, y, SLAB+h) for x, h in arch]
                             for y in (.29-radius(.58), -.65)])
    bpy.context.view_layer.objects.active = body
    mod = body.modifiers.new("Recess", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    for obj in (base, body):
        obj.select_set(True)
    bpy.ops.object.join()
    mesh = body.data
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4 and abs(face.normal.z) < .98
    color = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, vert in zip(color.data, mesh.vertices):
        p = vert.co
        v = .41 + .095*noise.fractal(p*37, 1, 2, 3) + .033*noise.noise(p*6)
        if p.z < .25 or .25 < p.z < .315:
            v *= .78
        if p.z > .8 and -.32 < p.y < -.1 and abs(p.x) < .136:
            v *= .58
        # Darken the hollows around the surviving raised stone.
        h = p.z-SLAB
        if .03 < h < .54:
            a = atan2(p.x, -p.y)
            neighbors = sum(relief(a+da, h+dh) for da, dh in
                            ((.05, 0), (-.05, 0), (0, .022), (0, -.022)))
            v *= 1 + max(-.36, min(.13, 26*(relief(a, h)-neighbors/4)))
        if .05 < p.z < .20:
            if (.60 < abs(p.y) < .621 and p.y < 0) or .87 < abs(p.x) < .889:
                v *= .75
        datum.color = (v*1.07, v*.97, v*.84, 1)
    mesh.color_attributes.active_color = color
    material = bpy.data.materials.new("Weathered granite")
    if bpy.app.version < (5, 0, 0):
        material.use_nodes = True
    nodes = material.node_tree.nodes
    surface = nodes.get("Principled BSDF")
    surface.inputs["Roughness"].default_value = 0.93
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], surface.inputs["Base Color"])
    mesh.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, bounds in enumerate(((-.895, .895), (-.625, .625), (0, 1.32))):
        for fn, limit in zip((min, max), bounds):
            assert abs(fn(p[axis] for p in points)-limit) < .0001

    def probe(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit
        return point

    for h, expected in ((.24, .435), (.68, .395), (.92, .266), (1.015, .119)):
        for sign in (-1, 1):
            direction = Vector((sign*cos(pi/12), sin(pi/12), 0))
            point = probe(direction+Vector((0, 0, SLAB+h)), -direction)
            assert abs(point.dot(direction)-expected) < .009
    for i in range(12):
        a = i*pi/6
        direction = Vector((sin(a), -cos(a), 0))
        point = probe(direction+Vector((0, 0, SLAB+.46)), -direction)
        assert point.dot(direction) > .44

    def front(x, h):
        return probe((x, -1, SLAB+h), (0, 1, 0)).y

    for sign in (-1, 1):
        assert front(sign*.133, .67) > -.15 and front(sign*.137, .67) < -.33
    assert front(0, .878) > -.15 and front(0, .882) < -.27
    assert front(0, .582) > -.15 and front(0, .578) < -.39
    depth = front(0, .67)-front(0, .578)
    assert abs(depth-.29) < .005
    print("Profile, 12 reliefs, niche edges and sill depth passed", depth)
    if "--verify-only" in sys.argv:
        return
    scene.world = bpy.data.worlds.new("Sky")
    if bpy.app.version < (5, 0, 0):
        scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.73, 0.81, 0.95, 1)
    sky.inputs[1].default_value = 0.32
    bpy.ops.mesh.primitive_plane_add(size=5000, location=(0, 0, -0.005))
    bpy.ops.object.light_add(type="SUN", rotation=(0.51, -1.03, 0.28))
    bpy.context.object.data.energy = 3.7
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 800
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("approach", (0, -3.8, 1.54), (0, 0, .6), 58),
        ("niche", (.89, -1.91, 1.13), (0, -.33, .78), 56),
        ("rear", (.47, 3.7, 1.44), (0, 0, .6), 56),
    ):
        sun = next(obj for obj in scene.objects if obj.type == "LIGHT")
        sun.rotation_euler.z = -.13 + (pi if label == "rear" else 0)
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if "--verify-only" in sys.argv:
        review()
        sys.exit(0)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(ASSET)], cwd=ROOT, check=True)
    if "--review" in sys.argv:
        review()
