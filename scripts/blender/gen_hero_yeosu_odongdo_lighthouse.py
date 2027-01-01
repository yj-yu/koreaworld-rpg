"""Odongdo exterior in metres. Run blender -b --python-exit-code 1 -P this_file."""
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import lathe, material, mesh

ID = "yeosu-odongdo-lighthouse"
GLB = ROOT / "public/models/heroes" / (ID + ".glb")
AUDIT = ROOT / "audit/regional-landmarks"
STEP = math.pi / 4
C = math.cos(STEP / 2)
batches = {}


def block(mat, x, y, z, dx, dy, dz, angle=0):
    # Coordinates rotate with the face, including the distance to its plane.
    verts, faces = batches.setdefault(mat, ([], []))
    start = len(verts)
    c, s = math.cos(angle), math.sin(angle)
    for h in (z-dz/2, z+dz/2):
        for u, v in ((-1,-1), (1,-1), (1,1), (-1,1)):
            a, b = x+u*dx/2, y+v*dy/2
            verts.append((a*c-b*s, a*s+b*c, h))
    for f in ((0,3,2,1), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)):
        faces.append(tuple(start+i for i in f))


def octagon(name, profile, mat):
    obj = lathe(name, profile, mat, sides=8)
    obj.rotation_euler.z = STEP/2
    for face in obj.data.polygons:
        face.use_smooth = False
    return obj


def build():
    white = material("Lime white", (.83,.82,.77), .76)
    trim = material("Porcelain", (.94,.94,.91), .48)
    grey = material("Galvanized frame", (.23,.255,.27), .48, .35)
    sill = material("Stone foot", (.135,.119,.10), .81)
    glass = material("Sea glass", (.029,.115,.139), .23, .25)
    dark = material("Lantern panes", (.022,.046,.069), .19, .35)
    tower = octagon("Odongdo", [(0,3.6),(.45,3.6),(.45,3.53),(4.3,2.98),
                               (4.4,2.89),(4.48,2.89),(4.55,2.83),(17.9,2.53)], white)
    octagon("Skirting", [(0,3.63),(.42,3.63),(.5,3.56)], sill)
    # One stack on the facet facing the lift court.
    for z in (6.6,9.25,11.9,14.55):
        r = C*(2.83-.30*(z-4.55)/13.35)
        block(glass,r+.03,0,z,.10,.64,1.0,5*STEP)
        for y in (-.35,.35):
            block(trim,r+.06,y,z,.16,.075,1.12,5*STEP)
        block(trim,r+.08,0,z-.54,.22,.86,.09,5*STEP)
        block(trim,r+.13,0,z+.56,.38,.98,.11,5*STEP)
    # Corner ribs run out to the underside of the polygonal edge beam.
    octagon("Deck", [(17.7,5.05),(17.95,5.05),(18.04,5.17),(18.2,5.17),
                     (18.24,5.04),(18.59,5.04)], white)
    octagon("Observation ribbon", [(18.58,4.96),(20.6,4.96)], glass)
    octagon("Cornice", [(20.59,5.01),(20.97,5.01),(21.02,5.1),(21.15,5.1)], trim)
    for i in range(8):
        a = i*STEP
        block(white,3.65,0,17.55,2.43,.30,.37,a+STEP/2)
        block(trim,4.93,0,19.6,.18,.16,2.1,a+STEP/2)
        for z in (18.62,20.03,20.56):
            block(trim,4.96*C+.025,0,z,.075,3.78,.06,a)
        block(trim,4.96*C+.025,0,19.32,.08,.065,1.44,a)
        for y in (-.94,.94):
            block(trim,4.96*C+.025,y,20.3,.08,.05,.56,a)
    # The lift and tower touch only at the vestibule and enclosed upper link.
    block(white,-7.25,0,9.1,2.48,2.65,18.2)
    block(glass,-8.51,0,9.5,.09,1.9,17.1)
    for y in (-.96,0,.96):
        block(trim,-8.56,y,9.5,.12,.06,17.1)
    for y in (-1.15,1.15):
        block(grey,-4.77,y,10.36,.26,.26,14.68)
        for z in (3.96,6.64,9.32,12,14.68,17.36):
            block(grey,-5.42,y,z,1.45,.28,.30)
            if y > 0:
                block(trim,-8.56,0,z,.14,2.02,.08)
        for z in (5.3,10.66,16.02):
            block(dark,-7.37,y*1.16,z,.39,.06,.51)
    block(white,-5.55,0,1.78,6.16,3.23,3.56)
    block(trim,-5.55,0,3.55,6.32,3.41,.14)
    for side in (-1,1):
        block(glass,-4.56,side*1.62,1.83,.94,.05,1.72)
        block(dark,-7.25,side*1.62,1.25,1.38,.05,2.5)
        block(trim,-7.25,side*1.66,1.25,.06,.08,2.5)
    block(grey,-6.52,0,17.68,4.58,3.38,.19)
    block(white,-6.46,0,19.36,4.47,3.18,3.21)
    block(trim,-6.46,0,21.03,4.61,3.34,.16)
    for side in (-1,1):
        block(dark,-5.87,side*1.60,19.57,2.27,.065,1.6)
        for x in (-6.97,-6.24,-5.51,-4.78):
            block(trim,x,side*1.65,19.57,.065,.06,1.64)
        block(trim,-5.87,side*1.65,20.0,2.28,.07,.06)
        block(glass,-7.92,side*1.60,19.57,.4,.05,.5)
    lathe("Drum", [(21.14,1.94),(21.32,1.94),(21.39,1.82),(23.25,1.82),
                   (23.32,1.98),(23.47,1.98)], white)
    lathe("Optic enclosure", [(23.46,1.56),(24.87,1.56)], dark, sides=24)
    lathe("Dome", [(24.86,1.75),(24.99,1.75),(25.07,1.61),(25.36,1.36),
                   (25.63,.91),(25.8,.44),(25.86,.19),(26.05,.16)], trim)
    lathe("Finial", [(26,.055),(26.88,.055),(26.92,.11),(27,.07)], grey, sides=12)
    for i in range(24):
        a = i*math.tau/24
        block(trim,1.56,0,24.16,.064,.055,1.44,a)
        block(grey,1.92,0,23.94,.035,.035,.96,a)
        for z in (23.91,24.41):
            block(grey,1.904,0,z,.035,.512,.035,a+math.pi/24)
    for mat, (verts, faces) in batches.items():
        mesh(mat.name, verts, faces, mat)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    subprocess.run(["node","scripts/watermark-assets.mjs","--file",str(GLB)],cwd=ROOT,check=True)


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def radius(a,z):
        v = Vector((math.cos(a),math.sin(a),0))
        hit, p, *_ = scene.ray_cast(graph, 4*v+Vector((0,0,z)), -v)
        assert hit
        return p.dot(v)

    for i in range(8):
        assert abs(radius(i*STEP,8)/radius((i+.5)*STEP,8)-C) < .001
    for z,expected in ((.2,3.63*C),(18.4,5.04*C),(22,1.82),(25,1.73)):
        hit,p,*_ = scene.ray_cast(graph,(10,0,z),(-1,0,0))
        assert hit and abs(p.x-expected)<.04
    for z in (6.6,9.25,11.9,14.55):
        assert radius(5*STEP,z+.56)-radius(5*STEP,z)>.21
    for z,solid in ((2,True),(9.32,True),(10,False),(14.68,True),(16,False),(19,True)):
        assert scene.ray_cast(graph,(-5.4,-6,z),(0,1,0))[0] == solid
    print("Octagon, profile, hoods, open lift frame and link passed")


def review():
    from gen_hero_jeju_biyangdo_lighthouse import box
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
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
        ("court", (14,-43,1.6), (-1.9,0,12.8), 50),
        ("link", (-13,23,12), (-2,0,19.3), 48),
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
