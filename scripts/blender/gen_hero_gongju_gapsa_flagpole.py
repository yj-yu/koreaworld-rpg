"""Gapsa iron flagpole in meters. Pass -- --review for exported mesh tests and views."""
from math import pi, sin, cos
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheongju_yongdusa_flagpole import ROOT, AUDIT, profile, round_ring, slab, stone, aim

ASSET = "gongju-gapsa-flagpole"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
BASE = .46
SEAT = BASE + .07
PITCH = 15 / 24
TIE = SEAT + 4.5 * PITCH


def pedestal(mat):
    for side in (-1, 1):
        lo, hi = sorted((side * .003, side * .82))
        slab("Foot", (-1.38, 1.38, lo, hi), 0, .072, mat, .72)
        slab("Cap", (-1.39, 1.39, lo, hi), .36, BASE, mat)
        slab("Dado", (-1.34, 1.34, lo, hi), .072, .36, mat, .84)
        body = bpy.data.objects["Dado"]
        body.name = "Carved pedestal"
        for x, y, angle in [(-.87, side*.82, 0), (0, side*.82, 0), (.87, side*.82, 0),
                            (-1.34, side*.407, pi/2), (1.34, side*.407, pi/2)]:
            # Shallow ansang recess with a central cusp and paired lobes.
            half = [(0,.313), (.045,.283), (.16,.279), (.205,.261),
                    (.27,.258), (.303,.234), (.32,.19), (.32,.124)]
            outline = half + [(-u, z) for u, z in reversed(half[1:])]
            stone("Cutter", [[(x+u*cos(angle)-v*sin(angle), y+u*sin(angle)+v*cos(angle), z)
                              for u,z in outline] for v in (-.016,.016)], mat, .68)
            tool = bpy.data.objects["Cutter"]
            bpy.context.view_layer.objects.active = body
            mod = body.modifiers.new("Recess", "BOOLEAN")
            mod.operation = "DIFFERENCE"
            mod.object = tool
            bpy.ops.object.modifier_apply(modifier=mod.name)
            bpy.data.objects.remove(tool, do_unlink=True)
        x = side * 1.07
        profile(f"Cramp {side}", [[(x+u,v,z) for u,v in ((-.033,-.13),(.033,-.13),(.033,.13),(-.033,.13))]
                          for z in (BASE-.01, BASE+.012)], mat, .78)
        # Recolor the newly cut vertices after boolean interpolation.
        colors = body.data.color_attributes["Granite"]
        for v, c in zip(body.data.vertices, colors.data):
            shade = .77 if abs(v.co.y) > .80 or abs(v.co.x) > 1.32 else .84
            c.color = (.39*shade, .365*shade, .33*shade, 1)
    stone("Seat", [round_ring(BASE,.313), round_ring(SEAT-.015,.313),
                   round_ring(SEAT,.293)], mat)


def build(mat):
    pedestal(mat)
    for side in (-1, 1):
        rings = []
        for i in range(-1, 11):
            a = max(i, 0) * pi/20
            h = 0 if i < 0 else 2.72 + .28*sin(a)
            outer = .52 + .28*cos(a) - .026*h/3
            d = .296 - .02*h/3
            left, right = sorted((side*.304, side*outer))
            rings.append([(left+.013,-d,BASE+h),(right-.013,-d,BASE+h),
                          (right,-d+.013,BASE+h),(right,d-.013,BASE+h),
                          (right-.013,d,BASE+h),(left+.013,d,BASE+h),
                          (left,d-.013,BASE+h),(left,-d+.013,BASE+h)])
        stone("Rounded outer shoulder", rings, mat)
    for i in range(24):
        z = SEAT + i*PITCH
        profile(f"Cast tube {i}", [round_ring(z+h,r) for h,r in
                ((0,.244),(.009,.25),(PITCH-.045,.25),(PITCH-.032,.263),
                 (PITCH-.019,.264),(PITCH-.007,.257),(PITCH,.244))],
                mat, (.96,1.06,.99,1.03,.94)[i%5])
    for dz in (-.052, 0, .052):
        profile(f"Fifth tube binding {dz}", [round_ring(TIE+dz+h,r) for h,r in
                ((-.014,.249),(-.009,.262),(0,.266),(.009,.262),(.014,.249))], mat, 1.22)
    profile("Upper pin", [[(x,.056*cos(i*pi/10),TIE+.056*sin(i*pi/10))
                          for i in range(20)] for x in (-.749,.749)], mat, .73)


def verify(scene):
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(point, direction=(0,1,0)):
        found, p, *_ = scene.ray_cast(graph, point, direction)
        assert found, point
        return p

    assert abs(hit((0,0,18),(0,0,-1)).z - (SEAT+15)) < .001
    assert abs(hit((0,.2,-1),(0,0,1)).z) < .001
    for s in (-1,1):
        assert abs(hit((s*.39,0,5),(0,0,-1)).z - BASE-3) < .001
        assert hit((s*.72,.14,5),(0,0,-1)).z < BASE+2.91
        for x in (-.87,0,.87):
            assert abs(hit((x,s*2,.2),(0,-s,0)).y*s - .804) < .001
        for y in (-.407,.407):
            assert abs(hit((s*2,y,.2),(-s,0,0)).x*s - 1.324) < .001
    for i in range(24):
        z = SEAT + (i+1)*PITCH
        assert abs(hit((0,-1,z-.15)).y + .25) < .001
        assert hit((0,-1,z-.02)).y < -.262
    for i in range(-2,3):
        depth = -hit((0,-1,TIE+i*.026)).y
        assert abs(depth - (.25 if i%2 else .266)) < .001
    print("Verified grade, heights, rounded shoulders, 24 lips, three ties and ten recesses.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Open sky")
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.48, .61, .76, 1)
    sky.inputs["Strength"].default_value = .72
    bpy.ops.object.light_add(type="SUN", location=(-4, -6, 10))
    light = bpy.context.object
    light.data.energy = 2
    light.data.angle = .15
    aim(light, (0, 0, 3))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, location, target, lens, resolution in (
        ("approach", (4, -19, 1.65), (0, 0, 7.3), 38, (560, 920)),
        ("brace-detail", (1.1, -2.6, 2.52), (0, 0, 3.15), 44, (650, 780)),
        ("pedestal", (3.2, -4.4, 1.35), (0, 0, .59), 52, (800, 440)),
    ):
        camera.location = location
        aim(camera, target)
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite and patinated iron")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .79
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Foot"]
    bpy.ops.object.join()
    bpy.context.object.name = "Gapsa iron flagpole"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
