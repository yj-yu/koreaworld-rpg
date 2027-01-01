"""Budo tower in metres. Run with blender -b --python-exit-code 1 -P this_file."""
import math
import random
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, lathe, material, mesh

ID = "ongjin-budo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def radius(z):
    return 1.83 - .033*z


def masonry(stone):
    # Recessed mortar behind individually battered faces. Half bond on alternate rows.
    rng = random.Random(1904)
    verts, faces = [], []
    pitch = math.tau/20
    for row in range(42):
        base = .10 + row*.23
        for i in range(20):
            angle = pitch*(i+.5*(row % 2))
            start = len(verts)
            relief = rng.uniform(.040, .056)
            for inset, depth in ((0, -.026), (.004, relief-.015), (.021, relief)):
                for side, top in ((-1,False),(1,False),(1,True),(-1,True)):
                    z = base + (.23-inset if top else inset)
                    r = radius(z) + depth
                    a = angle + side*(pitch/2-inset/r)
                    verts.append((r*math.sin(a), -r*math.cos(a), z))
            # The back lies inside the opaque core.
            for k in (start,start+4):
                for j in range(4):
                    n = (j+1)%4
                    faces.append((k+j,k+n,k+n+4,k+j+4))
            faces.append(tuple(range(start+8,start+12)))
    mesh("Whitewashed courses", verts, faces, stone)


def entrance(trim, glass, metal):
    for x in (-.78,.78):
        box("Jamb", (x,-1.79,1.08), (.35,.63,2.16), trim,.018)
        for z,w in ((.11,.41),(2.06,.42)):
            box("Return", (x,-1.79,z), (w,.67,.16), trim,.012)
    box("Threshold", (0,-1.91,.052), (1.95,.52,.104), metal,.01)
    box("Door backing", (0,-1.79,1.18), (1.26,.25,2.22), trim)
    box("Transom", (0,-1.924,2.045), (1.26,.08,.29), glass)
    for x in (-.30,.30):
        box("Door light", (x,-1.92,1.12), (.60,.075,1.54), glass)
        box("Kick plate", (x,-1.94,.285), (.60,.08,.37), trim)
        box("Pull", (x*.26,-2.017,1.09), (.027,.135,.25), metal,.009)
    for x in (-.57,0,.57):
        box("Stile", (x,-1.97,1), (.064,.065,1.81), trim)
    for z in (.46,1.87):
        box("Cross rail", (0,-1.97,z), (1.2,.08,.067), trim)
    # Low segmental hood with a projecting centre key and a small relief above.
    for i in range(-3,4):
        x = i*.294
        segment = box("Lintel", (x,-1.83,2.30-.145*x*x),
                      (.30,.82 if i==0 else .76,.24), trim,.009)
        segment.rotation_euler.y = math.atan(.29*x)
    for i in range(-3,4):
        a = i*.39
        leaf = lathe("Crest", [(-.14,.026),(.06,.072),(.115,.046),(.135,.01)],metal,sides=10)
        leaf.location = (.225*math.sin(a),-1.83,2.36+.225*math.cos(a))
        leaf.rotation_euler.y = a
    box("Paired upper lights", (0,-1.575,8.12), (.52,.199,.70), glass)
    for x in (-.28,0,.28):
        box("Window bars", (x,-1.666,8.12), (.055,.18,.76), trim)
    for z in (7.74,8.50):
        box("Window trim", (0,-1.66,z), (.74,.31,.085), trim,.009)


def lantern(trim, metal, frame, glass):
    lathe("Gallery", [(9.70,1.53),(9.81,1.62),(9.97,1.62),(10.04,1.78),
                      (10.17,2.22),(10.24,2.31),(10.61,2.31),(10.65,2.34),
                      (10.71,2.34)],trim)
    for i in range(32):
        a = i*math.tau/32
        lathe("Guard", [(10.69,.021),(11.31,.021)],metal,
              (2.25*math.cos(a),2.25*math.sin(a)),8)
    for h in (10.98,11.31):
        bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=6,
                                       major_radius=2.25,minor_radius=.023,location=(0,0,h))
        bpy.context.object.data.materials.append(metal)
    lathe("Lantern seat", [(10.7,1.36),(11.22,1.36),(11.27,1.40),(11.32,1.40)],trim)
    panes = lathe("Lantern", [(11.30,1.29),(12.94,1.29)],glass,sides=16)
    for face in panes.data.polygons:
        face.use_smooth = False
    for i in range(16):
        a = i*math.tau/16
        lathe("Mullion", [(11.29,.041),(12.95,.041)],frame,
              (1.29*math.cos(a),1.29*math.sin(a)),8)
    lathe("Drip edge", [(12.88,1.40),(12.96,1.44)],frame)
    dome = [(12.95+1.28*math.sin(i*.12),1.42*math.cos(i*.12)) for i in range(12)]
    lathe("Dome", dome+[(14.29,.27),(14.32,.21),(14.47,.21)],trim)
    lathe("Finial", [(14.81+.39*math.sin(i*.15),.36*math.cos(i*.15))
                      for i in range(-10,11)]+[(15.20,.024)],trim,sides=32)


def build():
    stone = material("Limewash",(.80,.795,.755),.88)
    mortar = material("Joints",(.62,.60,.54),.91)
    trim = material("Paint",(.91,.91,.87),.53)
    metal = material("Weathered metal",(.35,.38,.38),.48,.35)
    frame = material("Dark framing",(.04,.053,.057),.4,.45)
    glass = material("Blue grey glazing",(.044,.098,.124),.18,.32)
    tower = lathe("Budo",[(0,1.84),(.105,1.84),(.106,radius(.106)),(9.76,radius(9.76))],mortar)
    masonry(stone)
    entrance(trim,glass,metal)
    lantern(trim,metal,frame,glass)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format="GLB",export_yup=True,export_texcoords=False)
    subprocess.run(["node","scripts/watermark-assets.mjs","--file",str(GLB)],cwd=ROOT,check=True)


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def front(x,z):
        hit,p,*_ = scene.ray_cast(graph,(x,-5,z),(0,1,0))
        assert hit
        return -p.y

    for z,r in ((3,1.76),(9,1.56),(10.4,2.31),(11.31,2.27),(12,1.33),
                (13.5,1.28),(14.4,.21),(14.81,.36)):
        assert abs(front(0,z)-r)<.04, (z,front(0,z))
    for side in (-1,1):
        assert abs(front(side*.30,1.2)-1.9575)<.002
        assert front(side*.78,1.2)-front(side*.30,1.2)>.14
        assert front(side*.88,2.16)>2.19
        assert front(side*.15,8.12)<front(0,8.12)-.04
    assert front(0,2.36)>2.23 and front(0,2.60)>1.83
    assert front(0,4.355)>front(0,4.24)+.01
    print("GLB profile, entrance recesses, lintel, crest, window and course relief passed")
def review():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
    if bpy.app.version < (5, 0, 0):
        scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.23, 0.31, 0.42, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.68, 0.54, 0.19))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    scene.view_settings.exposure = 0.55
    floor = material("Review floor", (0.22, 0.25, 0.29), 0.97)
    box("Review ground", (0, 0, -0.05), (200, 200, 0.10), floor)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("court", (4,-32,3.5), (0,0,7.55), 65),
        ("entrance", (2.55,-6.9,1.63), (0,-1.76,1.49), 57),
    ):
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    verify()
    review()
