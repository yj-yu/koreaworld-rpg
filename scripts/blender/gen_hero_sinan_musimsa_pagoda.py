"""Heuksando, Musimsa site. Run with blender -b --python-exit-code 1 -P this_file.
Use -- --review to check and render the existing GLB without rebuilding it.
"""
from math import cos, sin, pi
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "sinan-musimsa-pagoda"
GLB = ROOT / "public/models/heroes" / (ID + ".glb")
# Soffit height, roof thickness, full eave width, center drift, plan twist.
ROOFS = [(.50, .32, .84, 0, 0), (.995, .245, .635, .011, -.035),
         (1.425, .22, .465, .016, .04)]


def build():
    verts, faces, colors = [], [], []
    # Extra samples at the worn corners and the two margins of each carved post.
    samples = [-1, -.97, -.91, -.83, -.74, -.71, -.68, -.54, -.36, -.18,
               0, .18, .36, .54, .68, .71, .74, .83, .91, .97]
    count = 4 * len(samples)

    def stone(z, height, profile, shift=0, turn=0, tone=1, posts=False, exponent=16):
        # Each row gives relative elevation, half span in meters, corner rise and shade.
        start = len(verts)
        for level, radius, lift, shade in profile:
            for side in range(4):
                a = side * pi / 2 + turn
                for t in samples:
                    relief = .009 if posts and abs(t) >= .71 else 0
                    # Superellipse keeps the worn corner convex even on the round cap.
                    scale = (1 + abs(t)**exponent)**(-1/exponent)
                    r = (radius + relief) * scale
                    u = t * (radius + (.009 if posts else 0)) * scale
                    x = shift + u*cos(a) + r*sin(a)
                    y = u*sin(a) - r*cos(a)
                    h = z + level*height + lift * t**4
                    p = Vector((x, y, h))
                    wear = noise.noise(p*13)*.007 + noise.noise(p*44)*.002
                    p.x += wear*(sin(a)+t*cos(a))
                    p.y += wear*(t*sin(a)-cos(a))
                    if 0 < level < 1:
                        p.z += wear*.55
                    verts.append(tuple(p))
                    grain = noise.noise(p*9)*.24 + noise.noise(p*47)*.21
                    light = tone * shade * (1 + grain)
                    colors.append((.39*light, .365*light, .329*light, 1))
        end = len(verts)-count
        faces.append(tuple(reversed(range(start, start+count))))
        for i in range(start, end):
            j = i+1 if (i-start+1) % count else i-count+1
            faces.append((i, j, j+count, i+count))
        faces.append(tuple(range(end, end+count)))

    stone(0, .09, [(0,.352,0,.54),(.62,.36,0,.77),(.88,.354,0,.92),(1,.325,0,1)])
    for i, (base, height, width, dx, angle) in enumerate(ROOFS):
        bottom = (.09, .82, 1.24)[i]
        r = (.192, .198, .139)[i]
        body = [(0,r-.014,0,.66),(.04,r-.004,0,.87),(.10,r,0,1),
                (.30,r,0,1),(.53,r,0,1),(.78,r,0,1),(.94,r-.003,0,.91),(1,r-.013,0,.72)]
        stone(bottom, base-bottom, body, dx-.006, -angle, (.94,1.04,.9)[i], True)
        w = width/2
        roof = []
        for k in range(3):
            s = .092*k
            b = w*(.64+.088*k)
            roof.extend([(s,b-.006,0,.66),(s+.026,b,0,.81),(s+.084,b,0,.94)])
        roof.extend([(.28,.96*w,.011,.75),(.315,w,.013,.88),(.45,w,.017,1),
                     (.52,.97*w,.021,1),(.63,.85*w,.012,.99),(.81,.67*w,.005,.92),
                     (.96,.54*w,0,.9),(1,.52*w,0,.75)])
        stone(base, height, roof, dx, angle, (1,.93,.87)[i], exponent=10)
    stone(1.645,.10,[(0,.094,0,.66),(.18,.106,0,.87),(.85,.105,0,1),(1,.122,0,.9)],.018)
    # Blunt stone visible above the neck. No reconstructed spire.
    stone(1.745,.155,[(0,.112,0,.75),(.16,.135,0,.84),(.47,.141,0,.91),
                      (.76,.13,0,.95),(.93,.101,0,1),(1,.069,0,.96)],.012,.09,.81,exponent=2.4)

    mesh = bpy.data.meshes.new("Weathered granite")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.set_sharp_from_angle(angle=.72)
    for poly in mesh.polygons:
        poly.use_smooth = True
    attr = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for item, color in zip(attr.data, colors):
        item.color = color
    obj = bpy.data.objects.new("Musimsa pagoda", mesh)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.new("Island granite")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    # A repeating mineral grain at roughly 1 mm per texel, independent of
    # the broader discoloration in vertex colors. No photographic inputs.
    uv = mesh.uv_layers.new(name="Granite")
    for face in mesh.polygons:
        axis = max(range(3), key=lambda k: abs(face.normal[k]))
        for loop in face.loop_indices:
            v = mesh.vertices[mesh.loops[loop].vertex_index].co
            uv.data[loop].uv = (4*v[(axis+1)%3], 4*v[(axis+2)%3])
    rng = np.random.default_rng(193)
    flecks = rng.standard_normal((256,256))
    for axis in (0,1):
        flecks += .4*np.roll(flecks, 1, axis)
    grain = np.clip(.77 + .165*flecks, .19, 1)
    pixels = np.ones((256,256,4), dtype=np.float32)
    pixels[:,:,:3] = grain[:,:,None]
    tile = bpy.data.images.new("Granite grain", width=256, height=256, alpha=False)
    tile.pixels.foreach_set(pixels.ravel())
    tile.pack()
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = tile
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    mat.use_backface_culling = True
    mesh.materials.append(mat)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_vertex_color="ACTIVE", export_image_format="JPEG",
                              export_jpeg_quality=90)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    obj, = [ob for ob in scene.objects if ob.type == "MESH"]
    zs = [(obj.matrix_world @ v.co).z for v in obj.data.vertices]
    assert abs(min(zs)) < .001 and abs(max(zs)-1.9) < .001
    for base, height, width, dx, angle in ROOFS:
        for side in range(4):
            a = side*pi/2 + angle
            normal = Vector((sin(a), -cos(a), 0))
            depths = []
            for level in (.05,.142,.234,.39):
                center = Vector((dx,0,base+level*height))
                hit, pt, *_ = scene.ray_cast(dg, center+normal, -normal)
                assert hit
                depths.append((pt-center).dot(normal))
            assert all(b-a > .009 for a,b in zip(depths,depths[1:])), depths
            assert abs(2*depths[-1]-width) < .014
    print("GLB verified: grade, height, 12 eave faces and 36 stepped bearings")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 600, 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes.get("Background").inputs["Color"]
    sky.default_value = (.32,.41,.55,1)
    bpy.ops.object.light_add(type="SUN", rotation=(.62,-.58,-.24))
    sun = bpy.context.object
    sun.data.angle = .18
    bpy.ops.mesh.primitive_plane_add(size=100)
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.16,.17,.14,1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    scene.camera = cam = bpy.context.object
    for name, eye, target, lens, energy in (
        ("approach",(.44,-3.95,1.31),(0,0,.95),62,3.2),
        ("soffit",(-1.26,-1.82,.26),(0,0,.81),66,2.6),
        ("night",(-2.3,-3.5,1.61),(0,0,.95),64,.18)):
        cam.location = eye
        cam.rotation_euler = (Vector(target)-Vector(eye)).to_track_quat("-Z","Y").to_euler()
        cam.data.lens = lens
        sun.data.energy = energy
        if name == "night":
            sky.default_value = (.026,.047,.095,1)
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "--review" not in sys.argv:
        build()
    review()
