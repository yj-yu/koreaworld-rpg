"""Ongdo Light. Run blender -b --python-exit-code 1 -P this_file."""
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, curved_strip, lathe, material, mesh, subtract

ID = "taean-ongdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
CY = 3.2
PORTS = (7.65, 10.25, 12.85)


def ring(name, r, z, width, height, mat, y=CY, arc=math.pi, count=64):
    if arc == math.pi:
        profile = [(r-width, z), (r, z), (r, z+height), (r-width, z+height)]
        verts = [(rad*math.cos(i*math.tau/count), y+rad*math.sin(i*math.tau/count), h)
                 for i in range(count) for rad, h in profile]
        faces = []
        for i in range(count):
            a, b = 4*i, 4*((i+1) % count)
            for j in range(4):
                k = (j+1) % 4
                faces.append((a+j, b+j, b+k, a+k))
        return mesh(name, verts, faces, mat)
    angles = [-arc + 2*arc*i/count for i in range(count+1)]
    obj = curved_strip(name, angles, [(r-width, z), (r, z), (r, z+height),
                                      (r-width, z+height)], mat)
    for face in obj.data.polygons:
        face.use_smooth = False
    obj.location.y = y
    return obj


def port(x, y, z, sign, radius, metal, glass, wall=None):
    # Local axial distance is positive outwards from the wall.
    def disk(name, profile, mat):
        obj = lathe(name, profile, mat, sides=32)
        obj.rotation_euler.x = -sign*math.pi/2
        obj.location = x, y, z
        return obj

    if wall:
        subtract(wall, disk("Pocket", [(-.18, radius), (.1, radius)], metal))
    depth = -.12 if wall else .025
    disk("Recessed glass", [(depth-.03, radius), (depth, radius)], glass)
    rim = ring("Port collar", radius+.035, depth-.01, .046, .089-depth, metal, 0, count=32)
    rim.rotation_euler.x = -sign*math.pi/2
    rim.location = x, y, z


def podium(white, metal, glass, joint):
    # The approach cuts through both the recessed arcade and the terrace.
    box("Landward block", (0, 4.5, 2.85), (15.6, 6.6, 5.7), white)
    for s in (-1, 1):
        box("Side return", (s*4.7, .6, 2.85), (6.2, 1.2, 5.7), white)
        box("Stair cheek", (s*1.53, -2.6, 2.95), (.14, 7.6, 5.90), white)
        for j in range(7):
            box("Stair post", (s*1.53, -6.32+1.24*j, 6.26), (.05, .05, .68), metal)
        box("Stair rail", (s*1.53, -2.6, 6.59), (.054, 7.6, .054), metal)
        for j in range(3):
            for name, radius, depth, mat in [("Side rim", .45, .06, metal),
                                              ("Side glass", .39, .075, glass)]:
                pane = lathe(name, [(0, radius), (depth, radius)], mat, sides=32)
                pane.rotation_euler.y = s*math.pi/2
                pane.location = (s*7.79, 1.65+2.35*j, 3.31)
        for j in range(1, 9):
            box("Side course", (s*7.8, 3.9, j*.64), (.012, 7.8, .014), joint)
        for j in range(1, 10):
            box("Side seam", (s*7.8, j*.78, 2.85), (.012, .014, 5.7), joint)
            box("Aft seam", (s*j*.78, 7.8, 2.42), (.014, .012, 4.84), joint)
        box("Coping", (s*1.53, -2.6, 5.93), (.2, 7.6, .07), joint)
        for j in range(12):
            a = s*(.27+(j+.5)*(.5*math.pi-.27)/12)
            end = (.5*math.pi-.27)/24
            obj = curved_strip("Curved lobby", [a-end, a+end],
                               [(1.56, 0), (6.48, 0), (6.48, 4.2), (1.56, 4.2)],
                               glass if j in (0, 1, 5, 6, 7, 8, 9) else white)
            for face in obj.data.polygons:
                face.use_smooth = False
            t = a-s*end
            lathe("Mullion", [(0, .047), (4.2, .047)], joint,
                  (6.46*math.sin(t), -6.46*math.cos(t)), 8)
        for j in range(3):
            a = s*(.238+j*.475)
            lathe("Arcade", [(0, .31), (4.2, .31)], white,
                  (7.35*math.sin(a), -7.35*math.cos(a)), 24)
        port(3.55*s, 7.8, 3.31, 1, .82, metal, glass)
        for x in (1.9, 4.8):
            box("Aft corbel", (s*x, 7.99, 4.64), (.38, 1.32, .38), white)
    for j in range(1, 8):
        box("Aft course", (0, 7.8, j*.64), (15.6, .012, .014), joint)
    for z in (1.36, 2.75):
        for s in (-1, 1):
            ring("Glazing bar", 6.49, z, .04, .055, joint, 0, .64, 24).rotation_euler.z = s*.92
    terrace = lathe("Observation deck", [(4.2, 7.8), (5.7, 7.8)], white, sides=96)
    subtract(terrace, box("Stairwell", (0, -2.6, 5), (2.98, 7.61, 2), white))
    # Rear half of the deck overlaps the rectangular block. Remove the buried section.
    subtract(terrace, box("Trim", (0, 5.2, 5), (17, 8, 2), white))
    box("Upper landing", (0, .56, 5.56), (2.96, 1.3, .28), white)
    for i in range(32):
        h = (i+1)*5.7/32
        box("Steps", (0, -7.44+(i+.5)*.23, h/2), (2.92, .231, h), joint)
    for z in (4.22, 4.71, 5.2, 5.67):
        ring("Panel course", 7.809, z, .03, .019, joint, 0, math.pi/2, 48)
    for i in range(-12, 13):
        a = i*math.pi/24
        box("Panel joint", (7.8*math.sin(a), -7.8*math.cos(a), 4.95),
            (.018, .032, 1.5), joint).rotation_euler.z = a
    for i in range(-10, 11):
        a = i*math.pi/20
        lathe("Terrace post", [(5.68, .038), (6.51, .038)], metal,
              (7.62*math.sin(a), -7.62*math.cos(a)), 8)
    for z in (6.04, 6.47):
        ring("Terrace rail", 7.64, z, .043, .04, metal, 0, math.pi/2, 60)
        for s in (-1, 1):
            box("Return rail", (7.62*s, 3.81, z+.02), (.043, 7.62, .04), metal)
    for s in (-1, 1):
        for j in range(1, 7):
            box("Return post", (7.62*s, 1.27*j, 6.09), (.06, .06, .84), metal)
    # Shallow bowed overhang on the opposite elevation.
    for z, h, r, mat in [(4.83, .87, 17, white), (6.45, .045, 16.88, metal)]:
        ring("Stern", r, z, 2.12 if mat == white else .05, h, mat, -8.12, .47, 32).rotation_euler.z = math.pi
    for i in range(-6, 7):
        a = i*.47/6
        box("Stern post", (16.85*math.sin(a), 16.85*math.cos(a)-8.12, 6.08),
            (.05, .05, .82), metal)


def build():
    white = material("White concrete", (.82, .81, .76), .81)
    metal = material("Satin steel", (.29, .33, .36), .34, .55)
    glass = material("Blue green glazing", (.024, .082, .101), .19)
    joint = material("Stone and joints", (.34, .33, .29), .78)
    podium(white, metal, glass, joint)

    def tower(name, profile, mat, sides=64):
        return lathe(name, profile, mat, (0, CY), sides)

    shaft = tower("Drum", [(5.68, 1.8), (15.42, 1.8)], white, 96)
    for sign, levels in [(-1, PORTS), (1, PORTS[1:])]:
        for z in levels:
            port(0, CY+sign*1.8, z, sign, .215, metal, glass, shaft)
    # Split normals at the reveal so the bore cannot shade the entire drum.
    for face in shaft.data.polygons:
        face.use_smooth = all(math.hypot(v.co.x, v.co.y-CY) > 1.798
                              for v in (shaft.data.vertices[k] for k in face.vertices))
    for i in range(24):
        a = (i+.5)*math.tau/24
        box("Vertical rib", (1.8*math.sin(a), CY-1.8*math.cos(a), 10.54),
            (.031, .048, 9.69), white).rotation_euler.z = a
    tower("Gallery", [(15.35, 1.84), (15.48, 2.13), (15.73, 2.6),
                      (15.79, 2.65), (16.15, 2.65), (16.19, 2.61)], white)
    for i in range(48):
        a = math.tau*i/48
        lathe("Baluster", [(16.17, .022), (17.14, .022)], metal,
              (2.55*math.sin(a), CY+2.55*math.cos(a)), 8)
    ring("Top rail", 2.58, 17.1, .058, .05, metal, count=96)
    tower("Lantern sill", [(16.18, 1.62), (16.98, 1.62), (17.24, 1.21)], white)
    tower("Lantern", [(17.22, 1.15), (18.66, 1.15)], glass, 16)
    for i in range(16):
        a = math.tau*i/16
        lathe("Lantern bar", [(17.2, .045), (18.67, .045)], white,
              (1.16*math.sin(a), CY+1.16*math.cos(a)), 8)
    tower("Dome", [(18.62, 1.3), (18.71, 1.3)] +
          [(18.71+.98*math.sin(i*.15), 1.22*math.cos(i*.15)) for i in range(10)], white)
    tower("Finial", [(19.62, .15), (19.84, .11), (19.91, .17),
                     (20.04, .135), (20.13, .04)], white, 24)
    tower("Rod", [(20.1, .023), (21.2, .014)], metal, 12)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def radius(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -12, z), (0, 1, 0))
        assert hit
        return CY-point.y

    for z, r in [(9, 1.8), (15.9, 2.65), (16.7, 2.572), (18.68, 1.3), (21, .02)]:
        assert abs(radius(0, z)-r) < .03, (z, radius(0,z), r)
    assert abs(radius(.12, 16.7)-1.61) < .01
    for z in PORTS:
        assert abs(radius(0, z)-1.68) < .002
        for s in (-1, 1):
            assert abs(radius(0, z+s*.23)-1.879) < .002, (z,s,radius(0,z+s*.23))
            assert abs(radius(0, z+s*.27)-1.8) < .002
    for i in range(32):
        hit, p, *_ = scene.ray_cast(depsgraph, (0, -7.44+(i+.5)*.23, 2.1+(i+1)*5.7/32), (0, 0, -1))
        assert hit and abs(p.z-(i+1)*5.7/32) < .002, (i, p)
    print("Profile, recessed port and stair checks passed")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.23, 0.31, 0.42, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.49, -0.57, -0.40))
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
        ("approach", (2, -35, 1.65), (0, 0, 10.1), 49),
        ("deck", (.46, -5, 7.3), (0, CY, 11.9), 22),
        ("sea", (-19, 36, 1.8), (0, 2, 10), 46),
    ):
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    review()
