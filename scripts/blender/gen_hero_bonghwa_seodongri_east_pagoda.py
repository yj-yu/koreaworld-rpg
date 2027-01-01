"""Seodong-ri east pagoda, Bonghwa, metres. Add -- --review for exported mesh tests and views."""
import math
import random
import sys
from pathlib import Path
from subprocess import run

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "bonghwa-seodongri-east-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Body width, eave span, underside, top seat, corbel count
ROOFS = ((.71, 1.24, 2.43, 2.76, 4), (.58, 1.06, 2.98, 3.29, 4),
         (.48, .88, 3.46, 3.72, 4))
rng = random.Random(52)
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


def shaft(w, lo, hi, tone, pedestal=False):
    # Recess the fields between the carved corner strips and pedestal centre strip.
    r = w/2
    p = r - (.145 if pedestal else .104)
    stops = [(-r,0), (-p,0), (-p+.006,.014)]
    if pedestal:
        stops += [(-.075,.014), (-.07,0), (.07,0), (.075,.014)]
    stops += [(p-.006,.014), (p,0)]
    rings = []
    for z, scale in ((lo,.994), (lo+.012,1), (hi-.012,1), (hi,.994)):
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
        slab(w+.074*(i+1), lo+i*.032, lo+(i+1)*.032, .78+i*.025)
    rim = lo+count*.032
    # Broad diagonal ribs stand proud of shallow fields. Only the tips turn up.
    rings = []
    for width, z, lift, rib in (
            (span-.035, rim, 0, 0), (span, rim+.014, .005, 0),
            (span-.012, rim+.050, .019, .007), (span-.04, rim+.061, .021, .009),
            (span*.81, rim+.079, .008, .014), (w-.042, top-.032, 0, .009),
            (w-.066, top-.02, 0, 0)):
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
    slab(w-.082, top-.02, top, .82)




def moulding(w, z):
    # Round lower roll and a short square fillet.
    rings = []
    for offset, dz in ((0, 0), (.012, .008), (.016, .021), (.009, .033), (0, .04)):
        a = w/2 + offset
        rings.append([(-a,-a,z+dz), (a,-a,z+dz), (a,a,z+dz), (-a,a,z+dz)])
    shell(rings, .9)
    slab(w-.04, z+.04, z+.07, .97)


def lower_cap():
    # Two long stones. A diagonal loss exposes the ledge at the near right.
    for side in (-1, 1):
        rings = []
        for b, z in ((.014,.66), (0,.676), (0,.744), (.016,.76), (.23,.80)):
            a = 1.065-b
            cut = max(.035, .46-b*1.38) if side < 0 else .024
            edge = .002 + min(b,.009)
            outline = [(-a,edge), (a,edge), (a,a-cut), (a-cut,a), (-a,a)]
            if side < 0:
                outline.reverse()
            rings.append([(x,side*y,z) for x,y in outline])
        shell(rings, .84 if side < 0 else .94)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    slab(2.82, 0, .18, .81, 2)
    slab(2.41, .18, .36, .98, 2)
    shaft(1.99, .36, .66, .84, True)
    lower_cap()
    moulding(1.50, .80)
    shaft(1.36, .87, 1.59, .98, True)
    slab(1.44, 1.59, 1.635, .81)
    slab(1.62, 1.635, 1.72, .96)
    shell([[(-a,-a,z), (a,-a,z), (a,a,z), (-a,a,z)]
           for a,z in ((.8,1.72), (.48,1.76))], .98)
    moulding(.83, 1.76)
    for i, row in enumerate(ROOFS):
        shaft(row[0], ROOFS[i-1][3] if i else 1.83, row[2], .9)
        roof(*row)
    # Visible in the AKS east photograph. Original status unresolved.
    slab(.36, 3.72, 3.81, .81)
    slab(.42, 3.81, 3.85, .91)
    mesh = bpy.data.meshes.new("Seodong-ri granite")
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
    assert (obj.dimensions-Vector((2.82,2.82,3.85))).length < .001
    def depth(x, z):
        hit, pos, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(),
                                     (x,-4,z), (0,1,0))
        assert hit
        return -pos.y
    for w, span, lo, top, count in ROOFS:
        for i in range(count):
            assert abs(depth(0,lo+.032*i+.016) - (w+.074*(i+1))/2) < .001
        assert abs(depth(0,lo+.032*count+.022)-span/2) < .005
    for z in (.52, 1.14):
        assert abs(depth(0,z)-depth(.24,z)-.014) < .001
    assert depth(.32,2.1)-depth(0,2.1) > .012
    assert depth(0,.71)-depth(.92,.71) > .30
    assert abs(depth(0,3.83)-.21) < .001
    print("Verified envelope, 12 corbels, three eaves, pedestal relief, broken cap and top.")
    if "--review" in sys.argv:
        render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.53, .61, .72, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.36, .52, -.91)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 3.4, .11
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.render.resolution_x, scene.render.resolution_y = 700, 880
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (-4.1, -13.8, 2.12), (0, 0, 1.86), 98),
        ("cap", (3.2, -4.8, 2.03), (0, 0, 1.32), 48),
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
