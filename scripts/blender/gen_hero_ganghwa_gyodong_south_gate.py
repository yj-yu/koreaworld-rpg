"""Unplaced Gyodong Eupseong south gate.
Use -- --check for geometry only or -- --review to also render.
"""
import sys
from math import cos, sin, pi
from pathlib import Path
from subprocess import run

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_namwon_gwanghallu import roof
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, random, ring_faces, tube,
)

ROOT = Path(__file__).resolve().parents[2]
ASSET = "ganghwa-gyodong-south-gate"
GLB = ROOT / "public/models/heroes" / (ASSET + ".glb")
PALETTE.update(granite=(.60, .57, .52), old=(.34, .26, .18), ash=(.39, .36, .33),
               wood=(.30, .044, .028), tile=(.073, .079, .093))
SPRING = 1.39
DECK = 4.78
XS = (-3.82, -1.80, 1.80, 3.82)
YS = (-1.24, 0, 1.24)


def prism(profile, depth, color, y=0):
    # Counterclockwise in elevation. Extrude toward the viewer.
    # Recess the joints at both ends without opening cracks through the wall.
    center = sum((Vector(p) for p in profile), Vector((0, 0))) / len(profile)
    inset = [Vector(p) + (center-Vector(p)).normalized()*.014 for p in profile]
    rings = ((depth, inset), (depth-.014, profile),
             (.014-depth, profile), (-depth, inset))
    vertices = [(x, y+v, z) for v, section in rings for x, z in section]
    mesh("stonework", color, vertices, ring_faces(len(profile), 4), .14)


def arch(t, outer):
    return ((2.19 if outer else 1.72)*cos(t),
            SPRING + (2.84 if outer else 2.46)*sin(t))


def gate():
    # Ten radial blocks on each face, with a separate inner vault.
    for i in range(10):
        a, b = i*pi/10, (i+1)*pi/10
        for y in (-1.30, 0, 1.30):
            prism([arch(a, False), arch(a, True), arch(b, True), arch(b, False)],
                  1.03 if not y else .27, "ash" if i % 3 else "old", y)
    for side in (-1, 1):
        for level in range(2):
            box("stonework", "old", (side*2.05, 0, (level+.5)*SPRING/2),
                (.66, 3.14, SPRING/2), .21)
        # Fit staggered courses to the exact polygonal extrados.
        edge = [(2.38, 0), (2.38, .49), (2.38, .94), (2.38, SPRING)]
        for i in range(5):
            a, b = arch(i*pi/10, True), arch((i+1)*pi/10, True)
            if not i:
                edge.append(a)
            if i < 3:
                edge.append(tuple((u+v)/2 for u, v in zip(a, b)))
            edge.append(b)
        edge += [(0, 4.50), (0, DECK)]
        for (a, z), (b, top) in zip(edge, edge[1:]):
            if top == z:
                continue
            end = 6.10 if top <= 3.1 else 5.48
            cut = max(a, b) + random.uniform(.56, 1.08)
            while True:
                if end-cut < .55:
                    cut = end
                old = top <= .5 or (side < 0 and cut > 3.85 + z*.53 and top < 3.8)
                profile = [(a, z), (cut, z), (cut, top), (b, top)]
                prism([(side*x, h) for x, h in profile[::side]],
                      1.53+random.uniform(-.012, .012), "old" if old else "granite")
                if cut == end:
                    break
                a = b = cut
                cut += random.uniform(.79, 1.36)
        # Two projecting scuppers with open channels.
        x = side*2.78
        box("stonework", "granite", (x, -1.75, 4.31), (.34, .56, .15))
        for offset in (-.116, .116):
            box("stonework", "granite", (x+offset, -1.75, 4.44), (.108, .56, .13))
        # Short wall returns carry the exposed flight to the bank cut.
        bank = arch(pi/5, True)[1]
        for row in range(8):
            left = 6.10
            for right in (6.62+.32*(row % 2), 7.36+.20*(row % 2), 7.96):
                box("stonework", random.choice(("old", "ash")),
                    (side*(left+right)/2, 0, bank*(row+.5)/8),
                    (right-left, 3.14+random.uniform(-.08, .10), bank/8), .28)
                left = right
        for j in range(7):
            h = DECK-.18*(j+1)
            box("stonework", "granite", (side*(5.65+.34*j), 0, (h+bank)/2),
                (.34, 3.04, h-bank), .12)


def pavilion():
    group = "timber"
    for x in XS:
        for y in YS:
            if y == 0 and x in XS[1:3]:
                continue
            post(group, "wood", x, y, [(DECK, .183, .183), (6.58, .157, .157)], 16)
            if y:
                bracket(group, x, y, 6.49, 1 if y > 0 else -1, 1, 2, fitted=True)
            if abs(x) == XS[-1]:
                bracket(group, x, y, 6.49, 1 if x > 0 else -1, 0, 2,
                        shared_cap=bool(y), fitted=True)
        box(group, "jade", (x, 0, 6.86), (.24, 3.56, .26))
    for side in (-1, 1):
        for z, h, color in ((6.36, .055, "ochre"), (6.52, .28, "jade"),
                            (6.70, .065, "trim"), (6.90, .24, "jade")):
            box(group, color, (0, side*1.24, z), (8.10, .26, h))
            box(group, color, (side*3.82, 0, z), (.26, 2.64, h))
        for x in XS:
            for dx in (-.35, .35):
                box(group, "trim", (x+dx, side*1.24, 6.76), (.15, .48, .23))
        # Rafter tails tie the bracket tips to the curved eave.
        for i in range(36):
            u = (i+.5)/18-1
            tube(group, "jade", [(u*4.03, side*1.20, 6.99),
                                 (u*5.32, side*2.71, 7.10+.26*u**8)], .079, 6)
    box(group, "jade", (0, 0, 7.016), (8.19, 3.58, .12))
    box(group, "deck", (0, -1.438, 6.61), (1.78, .11, .53))
    box(group, "plaque", (0, -1.50, 6.61), (1.68, .024, .445))
    # Hand-built right-to-left name board, without a font or copied artwork.
    glyphs = (
        ("4051", "1191", "111609", "43233686", "638386", "2444", "6484", "52565829", "5689"),
        ("4051", "1191", "23838424", "2324", "16059596", "376777788898", "373819"),
        ("2029", "0333", "2306", "2335", "41918242", "4142", "326292", "43939444",
         "4344", "6065", "356595", "55754899", "857839"),
    )
    for x, strokes in zip((.43, 0, -.43), glyphs):
        for stroke in strokes:
            path = [(x+(int(a)-4.5)*.032, -1.518, 6.76-int(b)*.033)
                    for a, b in zip(stroke[::2], stroke[1::2])]
            for a, b in zip(path, path[1:]):
                dx, dz = b[0]-a[0], b[2]-a[2]
                scale = .010/(dx*dx+dz*dz)**.5
                mesh(group, "lime", [(u-sign*dz*scale, v, w+sign*dx*scale)
                     for (u,v,w), sign in ((a,-1),(b,-1),(b,1),(a,1))], [(0,1,2,3)])
    # Use the shared paljak surface at a finer pitch for this small gate.
    roof("roof", (0, 0), 10.8, 5.6, 6.52, 2.45, 0, 1.18, 2.78)
    points = parts["roof"][0]
    points[:] = [(x/2, y/2, 7.24+z*.58) for x, y, z in points]

    for side in (-1, 1):
        for i in range(40):
            u = (i+.5)/20-1
            z = 7.24+.58*(.47*u**8+.068)
            tube(group, "lime", [(5.4*u, side*y, z) for y in (2.77, 2.83)], .062, 8)
        for i in range(21):
            u = (i+.5)/10.5-1
            z = 7.24+.58*(.47*u**8+.068)
            tube(group, "lime", [(side*x, 2.8*u, z) for x in (5.37, 5.43)], .062, 8)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    gate()
    pavilion()
    mat = bpy.data.materials.new("Stone, timber and tile")
    mat.use_nodes = True
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .86
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, smooth) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(mat)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, shade in zip(data.polygons, colors, smooth):
            polygon.use_smooth = shade
            for idx in polygon.loop_indices:
                layer.data[idx].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    obj.name = obj.data.name = ASSET
    GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction):
        hit, p, *_ = scene.ray_cast(graph, origin, direction)
        return p if hit else None

    for side in (-1, 1):
        for i in range(10):
            # Each dressed face reaches the front plane between recessed joints.
            a, b = i*pi/10, (i+1)*pi/10
            x, z = (sum(v)/4 for v in zip(arch(a, True), arch(a, False),
                                          arch(b, True), arch(b, False)))
            p = ray((x, 3*side, z), (0, -side, 0))
            assert abs(p.y-side*1.57) < .001
            if i:
                x, z = (sum(v)/2 for v in zip(arch(a, True), arch(a, False)))
                assert abs(ray((x, 3*side, z), (0, -side, 0)).y) < 1.562
    for y in (-1.4, 0, 1.4):
        for side in (-1, 1):
            assert abs(ray((0, y, 1), (side, 0, 0)).x - side*1.72) < .001
        assert abs(ray((0, y, 1), (0, 0, 1)).z - 3.85) < .001
    for x in (-1.70, 0, 1.70):
        assert ray((x, -4, 1.5), (0, 1, 0)) is None
    for side in (-1, 1):
        assert abs(ray((2, 4*side, 1), (0, -side, 0)).y-side*1.57) < .001
        for dx in (-.116, 0, .116):
            p = ray((2.78*side+dx, -1.95, 5), (0, 0, -1))
            assert abs(p.z - (4.505 if dx else 4.385)) < .001
    for x in XS:
        assert ray((x, -4, 5.5), (0, 1, 0))
    for x in (-2.8, 0, 2.8):
        assert ray((x, -4, 5.5), (0, 1, 0)) is None
    assert ray((3.24, 0, 12), (0, 0, -1)).z > ray((0, 0, 12), (0, 0, -1)).z+.26
    print("Verified passage, jambs, crown, scuppers, three bays and lifted ridge")
    if "--check" in sys.argv:
        print("Geometry checks passed", flush=True)
        return
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.39, .44, .54, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.64, .37, -.70)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 3.3, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.render.resolution_x, scene.render.resolution_y = 1000, 560
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (.12, -23, 1.55), (0, 0, 4.54), 43),
        ("bank", (15, 20, 5.45), (0, 0, 4.45), 41),
        ("arch", (6.5, -10, 1.62), (0, 0, 2.94), 34),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv or "--check" in sys.argv:
        review()
