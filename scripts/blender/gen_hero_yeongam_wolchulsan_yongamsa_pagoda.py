"""Wolchulsan Yongamsa, metres. Add -- --review for exported mesh tests and views."""
import math
import random
import sys
from pathlib import Path
from subprocess import run

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongam-wolchulsan-yongamsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Body width, eave span, underside, top seat, corbel count
ROOFS = ((1.05, 2.08, 2.29, 2.86, 5), (.92, 1.79, 3.23, 3.76, 4),
         (.78, 1.51, 4.05, 4.49, 3))
rng = random.Random(1283)
verts, faces, tones = [], [], []


def shell(rings, tone, closed=False):
    start = len(verts)
    n = len(rings[0])
    for ring in rings:
        assert len(ring) == n
        verts.extend(ring)
        tones.extend(tone * rng.uniform(.84, 1.11) for _ in ring)
    for k in range(len(rings) if closed else len(rings) - 1):
        a = start + k*n
        b = start + (k+1) % len(rings)*n
        for i in range(n):
            j = (i+1) % n
            faces.append((a+i, a+j, b+j, b+i))
    if not closed:
        faces.extend((tuple(reversed(range(start, start+n))), tuple(range(len(verts)-n, len(verts)))))


def block(x, y, w, d, lo, hi, tone, bevel=.012):
    rings = []
    for inset, z in ((bevel, lo), (0, lo+bevel), (0, hi-bevel), (bevel, hi)):
        a, b = w/2-inset, d/2-inset
        c = bevel*.7
        rings.append([(x+u, y+v, z) for u, v in (
            (-a+c,-b), (a-c,-b), (a,-b+c), (a,b-c),
            (a-c,b), (-a+c,b), (-a,b-c), (-a,-b+c))])
    shell(rings, tone)


def slab(w, lo, hi, tone, pieces=1):
    for i in range(pieces):
        for j in range(pieces):
            side = w/pieces
            block((i+.5)*side-w/2, (j+.5)*side-w/2, side, side, lo, hi,
                  tone*rng.uniform(.92, 1.04), min(.016, (hi-lo)*.19))


def seat(width, lo, hi):
    # The front oblique shows a cut-back corner and a broken joint near the right end.
    r = width/2
    cut = .21
    split = .30 + (lo-1.2)*.21
    for left, right in ((-r, split-.016), (split+.016, r)):
        rings = []
        for b, z in ((.015, lo), (0, lo+.017), (0, hi-.018), (.019, hi)):
            x0, x1 = left+b, right-b
            a = r-b
            points = [(x0+cut if left == -r else x0, -a),
                      (x1-cut if right == r else x1, -a)]
            if right == r:
                points.extend([(a,-a+cut), (a,a-cut), (a-cut,a)])
            else:
                points.append((x1,a))
            if left == -r:
                points.extend([(-a+cut,a), (-a,a-cut), (-a,-a+cut)])
            else:
                points.append((x0,a))
            rings.append([(x,y,z) for x,y in points])
        shell(rings, .88 if left == -r else .77)


def shaft(w, lo, hi, tone, pedestal=False):
    # Recess the fields between the carved corner strips and pedestal centre strip.
    r = w/2
    p = r*.61
    stops = [(-r,0), (-p,0), (-p+.006,.028)]
    if pedestal:
        for sign in (-1, 1):
            x = sign*.33
            stops.extend([(x-.011,.028), (x,.047), (x+.011,.028)])
        stops += [(-.075,.028), (-.07,0), (.07,0), (.075,.028)]
        stops.sort()
    stops += [(p-.006,.028), (p,0)]
    rings = []
    for z, scale in ((lo,.975), (lo+.012,1), (hi-.012,1), (hi,.976)):
        ring = []
        for side in range(4):
            for x, relief in stops:
                u, v = x, relief-r
                for _ in range(side):
                    u, v = -v, u
                ring.append((u*scale, v*scale, z))
        rings.append(ring)
    shell(rings, tone)


def roof(w, span, lo, top, count):
    for i in range(count):
        slab(w+.086*(i+1), lo+i*.04, lo+(i+1)*.04, .78+i*.025)
    rim = lo+count*.04
    # Broad diagonal ribs stand proud of shallow fields. Only the tips turn up.
    rings = []
    for width, z, lift, rib in (
            (span-.04, rim, 0, 0), (span, rim+.018, .009, 0),
            (span-.018, rim+.103, .041, .017), (span-.055, rim+.118, .042, .021),
            (span*.83, rim+.147, .016, .034), (span*.65, top-.105, .003, .034),
            (w-.065, top-.044, 0, .012), (w-.08, top-.034, 0, 0)):
        ring = []
        for side in range(4):
            for t in (-1,-.965,-.90,-.86,-.68,-.42,0,.42,.68,.86,.90,.965):
                u, v = t*width/2, -width/2
                for _ in range(side):
                    u, v = -v, u
                h = z + lift*abs(t)**6 + rib*max(0, min(1, (abs(t)-.86)/.09))
                ring.append((u, v, h))
        rings.append(ring)
    shell(rings, .99)
    slab(w-.10, top-.034, top, .82)


def crown():
    # Square noban with an open central socket, no conjectural spire.
    rings = []
    for width, z, circular in ((.56,4.49,False), (.56,4.61,False), (.67,4.62,False),
                               (.67,4.68,False), (.63,4.70,False), (.12,4.70,True),
                               (.10,4.68,True), (.10,4.49,True)):
        ring = []
        for i in range(32):
            a = i*math.pi/16
            x, y = math.cos(a), math.sin(a)
            r = width/2 if circular else width/(2*max(abs(x), abs(y)))
            ring.append((r*x,r*y,z))
        rings.append(ring)
    shell(rings, .81, True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    slab(2.48, 0, .085, .84, 2)
    slab(2.29, .085, .19, .94, 2)
    shaft(1.92, .19, 1.01, .87, True)
    slab(2.14, 1.01, 1.075, .75, 2)
    slab(2.37, 1.075, 1.20, 1.05, 2)
    seat(1.57, 1.20, 1.31)
    seat(1.43, 1.31, 1.39)
    shaft(1.05, 1.39, 2.015, .79)
    shaft(1.05, 2.015, 2.29, .61)
    for i, row in enumerate(ROOFS):
        if i:
            shaft(row[0], ROOFS[i-1][3], row[2], .86)
        roof(*row)
    crown()
    mesh = bpy.data.meshes.new("Wolchulsan stonework")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    stone = bpy.data.materials.new("Weathered granite")
    stone.use_nodes = True
    shader = stone.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    color = stone.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Stone"
    stone.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(stone)
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for entry, t in zip(colors.data, tones, strict=True):
        entry.color = (.43*t, .397*t, .35*t, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


    run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    obj, = [o for o in scene.objects if o.type == "MESH"]
    assert (obj.dimensions-Vector((2.48,2.48,4.7))).length < .001
    def depth(x, z):
        hit, pos, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(),
                                     (x,-4,z), (0,1,0))
        assert hit
        return -pos.y
    for w, span, lo, top, count in ROOFS:
        for i in range(count):
            assert abs(depth(0,lo+.04*i+.02) - (w+.086*(i+1))/2) < .001
        assert abs(depth(0,lo+.04*count+.04)-span/2) < .005
    assert depth(0,.6)-depth(.3,.6) > .025
    assert depth(0,1.25)-depth(.75,1.25) > .15
    assert depth(.45,1.8)-depth(.2,1.8) > .025
    assert depth(.2,2.015) < depth(.2,1.95)-.008
    print("Verified 4.70 m envelope, three eaves, 5/4/3 courses, relief and shaft seam.")
    if "--review" in sys.argv:
        render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.72, .78, .88, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.46, .54, -.70)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.render.resolution_x, scene.render.resolution_y = 700, 880
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (4.9, -5.4, 4.28), (0, 0, 2.18), 39),
        ("eaves", (-2.2, -4.4, 1.48), (0, 0, 3.12), 55),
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
