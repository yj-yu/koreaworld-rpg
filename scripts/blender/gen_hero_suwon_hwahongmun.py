"""Build Hwahongmun in meters. Pass --review after Blender's -- for checks and renders."""
import math
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import box, mesh, parts, post, roof_face, tube, PALETTE

ROOT = Path(__file__).resolve().parents[2]
ID = "suwon-hwahongmun"
DEST = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Historical aperture dimensions. The pitches and the rest of the envelope are estimates.
CHEOK = 0.3085
PITCH = 3.50
HALF_SPAN = 13.35
HALF_DEPTH = 3.50
DECK = 3.48
PAVILION_Y = 0.63
POST_X = (-5.35, -1.78, 1.78, 5.35)
UPSTREAM_POST_Y = PAVILION_Y + 2.05
UPSTREAM_LEAF_Y = UPSTREAM_POST_Y + 0.23
ARCHES = [(i * PITCH, CHEOK * (9 if i == 0 else 8), CHEOK * (8.3 if i == 0 else 7.8))
          for i in range(-3, 4)]

PALETTE.update({
    "granite": (0.48, 0.43, 0.34), "joint": (0.30, 0.27, 0.22),
    "voussoir": (0.56, 0.50, 0.40), "brick": (0.16, 0.15, 0.135),
    "lime": (0.76, 0.72, 0.61), "shutter": (0.105, 0.36, 0.30),
    "shutter-frame": (0.14, 0.44, 0.38),
})


def prism(group, color, profile, y0, y1, variation=0):
    """Extrude a closed X/Z profile along the stream."""
    count = len(profile)
    points = [(x, y, z) for y in (y0, y1) for x, z in profile]
    faces = [tuple(range(count)), tuple(reversed(range(count, count * 2)))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((j, i, i + count, j + count))
    mesh(group, color, points, faces, variation)


def build_bridge():
    group = "bridge"
    ring = 0.27
    masonry_top = 3.27
    for x, width, crown in ARCHES:
        radius = width / 2
        spring = crown - radius

        def arc(theta, offset=0):
            return (x + (radius + offset) * math.cos(theta),
                    spring + (radius + offset) * math.sin(theta))

        left, right = x-radius, x+radius
        angles = [math.pi * i / 24 for i in range(25)]
        for a, b in zip(angles, angles[1:]):
            pa, pb = arc(a), arc(b)
            prism(group, "granite", [pa, (pa[0], masonry_top), (pb[0], masonry_top), pb],
                  -HALF_DEPTH, HALF_DEPTH, 0.035)

        for side in (-1, 1):
            y0, y1 = sorted((side*HALF_DEPTH, side*(HALF_DEPTH+0.045)))
            # Place visible radial masonry on both fronts. The vault continues behind it.
            for i in range(12):
                a, mid, b = angles[2*i:2*i+3]
                arc_angles = (a+0.008, mid, b-0.008)
                profile = [arc(t, 0.007) for t in arc_angles]
                profile += [arc(t, ring) for t in reversed(arc_angles)]
                prism(group, "voussoir", profile, y0, y1, 0.16)
            for jamb in (left, right):
                outward = -1 if jamb == left else 1
                for course in range(3):
                    h = spring/3
                    box(group, "voussoir", (jamb+outward*ring/2, side*(HALF_DEPTH+0.02), (course+0.5)*h),
                        (ring-0.012, 0.068, h-0.019), 0.16)

    # Full-height masonry between the barrels, plus the abutments.
    edges = [(-HALF_SPAN, -HALF_SPAN)]
    edges += [(x-width/2, x+width/2) for x, width, _ in ARCHES]
    edges.append((HALF_SPAN, HALF_SPAN))
    for i, ((_, a), (b, _)) in enumerate(zip(edges, edges[1:])):
        box(group, "joint", ((a+b)/2, 0, masonry_top/2), (b-a, 2*HALF_DEPTH-0.03, masonry_top))
        for side in (-1, 1):
            for course in range(6):
                count = max(1, math.ceil((b-a)/0.65))
                for j in range(count):
                    step = (b-a)/count
                    box(group, "granite", (a+(j+0.5)*step, side*(HALF_DEPTH-0.006), (course+0.5)*masonry_top/6),
                        (step-0.022, 0.041, masonry_top/6-0.013), 0.12)
        if 0 < i < len(edges)-2:
            # Upstream pointed noses on the six internal piers.
            x = (a+b)/2
            points = [(a+0.06, HALF_DEPTH-0.06), (b-0.06, HALF_DEPTH-0.06),
                      (x, HALF_DEPTH+0.57)]
            for course in range(4):
                height = 0.30
                vertices = [(px, py, z) for z in (course*height, (course+1)*height-0.012)
                            for px, py in points]
                mesh(group, "granite", vertices,
                     [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 0.09)

    for i in range(34):
        pitch = 2*HALF_SPAN/34
        box(group, "granite", ((i-16.5)*pitch, 0, (masonry_top+DECK)/2),
            (pitch-0.012, 2*HALF_DEPTH+0.13, DECK-masonry_top), 0.12)
    for side in (-1, 1):
        for sign in (-1, 1):
            for i in range(6):
                box(group, "granite", (sign*(5.66+i*1.27), side*3.29, DECK+0.34),
                    (1.254, 0.35, 0.68), 0.12)
        # Octagonal terminal pillars, with simplified caps.
        for x in (-6.72, 6.72):
            post(group, "granite", x, side*3.18, [(DECK, 0.26, 0.26), (DECK+1.03, 0.23, 0.23),
                 (DECK+1.10, 0.29, 0.29), (DECK+1.18, 0.22, 0.22)], 8)


def downstream_shutter(x, y, bottom):
    """Frame an open lattice over the solid lower panel of a restored leaf."""
    group = "pavilion"
    width = 0.62
    rail = 0.055
    height = 1.55
    panel_height = 0.37
    for side in (-1, 1):
        box(group, "shutter-frame", (x+side*(width-rail)/2, y, bottom+height/2),
            (rail, 0.073, height))
    for z in (bottom+rail/2, bottom+panel_height, bottom+height-rail/2):
        box(group, "shutter-frame", (x, y, z), (width-2*rail, 0.073, rail))
    box(group, "shutter", (x, y, bottom+panel_height/2),
        (width-2*rail, 0.040, panel_height))

    # Flat, double-faced strips keep the lattice open within the existing mesh budget.
    left, right = x-width/2+rail, x+width/2-rail
    low, high = bottom+panel_height+rail/2, bottom+height-rail
    vertices, faces = [], []

    def strip(x0, x1, z0, z1, depth):
        i = len(vertices)
        vertices.extend(((x0, depth, z0), (x1, depth, z0),
                         (x1, depth, z1), (x0, depth, z1)))
        vertices.extend(((x0, depth+0.001, z0), (x1, depth+0.001, z0),
                         (x1, depth+0.001, z1), (x0, depth+0.001, z1)))
        faces.extend(((i, i+1, i+2, i+3), (i+7, i+6, i+5, i+4)))

    for i in range(1, 6):
        center = left+(right-left)*i/6
        strip(center-0.008, center+0.008, low, high, y)
    for i in range(1, 11):
        center = low+(high-low)*i/11
        strip(left, right, center-0.007, center+0.007, y-0.004)
    mesh(group, "shutter-frame", vertices, faces)


def upstream_shutter_stack(x, floor):
    """Show the solid face and exposed folds parked against an upstream post."""
    group = "pavilion"
    height = 1.91
    z = floor+0.09+height/2
    box(group, "shutter", (x+0.06, UPSTREAM_LEAF_Y, z), (0.62, 0.065, height))
    for index in range(3):
        box(group, "shutter-frame", (x-0.29+0.085*index, UPSTREAM_LEAF_Y+0.07-0.025*index, z),
            (0.059, 0.05, height))


def build_pavilion():
    group = "pavilion"
    xs = POST_X
    ys = (PAVILION_Y-2.05, PAVILION_Y, UPSTREAM_POST_Y)
    floor = DECK+1.03
    beam = floor+2.25
    box(group, "wood", (0, PAVILION_Y, floor-0.115), (11.03, 4.27, 0.23))
    for x in xs:
        for y in ys:
            if y == ys[1] and x not in (xs[0], xs[-1]):
                continue
            post(group, "granite", x, y, [(DECK, 0.30, 0.30), (DECK+0.43, 0.23, 0.23)], 4)
            post(group, "wood", x, y, [(DECK+0.43, 0.218, 0.218), (beam, 0.18, 0.18)], 10)
            box(group, "jade", (x, y, beam-0.03), (0.59, 0.65, 0.19))
    for y in (ys[0], ys[-1]):
        box(group, "jade", (0, y, beam), (11.23, 0.29, 0.32))
        box(group, "wood", (0, y, beam-0.25), (11.15, 0.25, 0.18))
        for a, b in zip(xs, xs[1:]):
            box(group, "wood", ((a+b)/2, y, floor+0.56), (b-a, 0.13, 0.14))
            for i in range(10):
                x = a+(i+0.5)*(b-a)/10
                post(group, "wood", x, y, [(floor, 0.057, 0.057),
                     (floor+0.32, 0.085, 0.08), (floor+0.55, 0.055, 0.055)], 6)
            if y == ys[0]:
                for x in (a+0.53, b-0.53):
                    downstream_shutter(x, y, floor+0.60)
    for x in xs:
        upstream_shutter_stack(x, floor)
    for x in (xs[0], xs[-1]):
        box(group, "jade", (x, PAVILION_Y, beam), (0.30, 4.53, 0.33))
        for y in (PAVILION_Y-1.02, PAVILION_Y+1.02):
            box(group, "wood", (x, y, floor+0.55), (0.16, 1.96, 0.12))
            for i in range(6):
                box(group, "wood", (x, y+(i-2.5)*0.29, floor+0.25), (0.09, 0.081, 0.50))
    for x in (-3.57, 3.57):
        box(group, "brick", (x, ys[0]+0.045, (DECK+floor)/2), (3.14, 0.29, floor-DECK))
        for row in range(7):
            box(group, "granite", (x, ys[0]-0.106, DECK+0.10+row*0.132), (3.04, 0.015, 0.016))
    for side in (-1, 1):
        for i in range(5):
            z = DECK+(i+1)*(floor-DECK)/5
            box(group, "granite", (side*(6.54-i*0.27), PAVILION_Y-0.98, (DECK+z)/2),
                (0.27, 1.55, z-DECK))
        box(group, "granite", (side*5.37, PAVILION_Y-0.98, (DECK+floor)/2),
            (0.28, 1.55, floor-DECK))

    edge_x, edge_y = 7.08, 3.42
    gable_x, gable_y = 5.08, 1.73
    eave, shoulder, ridge = beam+0.37, beam+1.26, beam+2.83

    def hip(u, t):
        return (edge_x+(gable_x-edge_x)*t, edge_y+(gable_y-edge_y)*t,
                eave+(shoulder-eave)*t**1.65+u**8*(0.34-0.20*t))

    def long_slope(u, t, side):
        if t <= 0.5:
            x, y, z = hip(u, 2*t)
            return u*x, PAVILION_Y+side*y, z
        s = 2*t-1
        z = shoulder+(ridge-shoulder)*s**1.60+0.14*u**8*(1-s)+0.18*u**2*s
        return u*gable_x, PAVILION_Y+side*gable_y*(1-s), z

    def end_slope(u, t, side):
        x, y, z = hip(u, t)
        return side*x, PAVILION_Y+u*y, z

    for side in (-1, 1):
        roof_face("roof", lambda u, t: long_slope(u, t, side), 2*edge_x, beam_height=beam+0.15)
        roof_face("roof", lambda u, t: end_slope(u, t, side), 2*edge_y, hip=True, beam_height=beam+0.15)
        rake = [long_slope(side, i/16, -1) for i in range(8, 17)]
        rake += [long_slope(side, i/16, 1) for i in range(15, 7, -1)]
        gable = rake + [end_slope(i/8, 1, side) for i in range(7, -8, -1)]
        mesh("gable", "brick", gable, [tuple(range(len(gable)))])
        tube("ridge", "lime", [(x, y, z+0.071) for x, y, z in rake], 0.11)
        for face in (-1, 1):
            seam = [long_slope(side, i/20, face) for i in range(11)]
            tube("ridge", "lime", [(x, y, z+0.07) for x, y, z in seam], 0.10)
    crest = [long_slope(i/12, 1, 1) for i in range(-12, 13)]
    for (x0, y, z0), (x1, _, z1) in zip(crest, crest[1:]):
        prism("ridge", "lime", [(x0, z0-0.05), (x1, z1-0.05), (x1, z1+0.27), (x0, z0+0.27)],
              y-0.12, y+0.12)
    tube("ridge", "ridge", [(x, y, z+0.28) for x, y, z in crest], 0.095)
    for x, y, z in (crest[0], crest[-1]):
        box("ridge", "ridge", (x, y, z+0.39), (0.34, 0.28, 0.29))


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build_bridge()
    build_pavilion()
    material = bpy.data.materials.new("Stone, timber and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.86
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])

    for group, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(group)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(group, data)
        bpy.context.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.object.name = ID
    with TemporaryDirectory() as temp:
        raw = Path(temp) / DEST.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                 export_yup=True, export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(DEST), "-noq", "-kn", "-km", "-ke"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(DEST))
    scene = bpy.context.scene
    vertices, faces = [], []
    for obj in scene.objects:
        if obj.type == "MESH":
            offset = len(vertices)
            vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
            faces.extend(tuple(offset+i for i in p.vertices) for p in obj.data.polygons)
    tree = BVHTree.FromPolygons(vertices, faces)

    def hit(start, direction, distance=40):
        return tree.ray_cast(Vector(start), Vector(direction), distance)[0]

    for x, width, crown in ARCHES:
        radius = width/2
        for start_y, direction in [(-10, 1), (10, -1)]:
            for side in (-1, 1):
                assert hit((x+side*(radius-0.04), start_y, 0.65), (0, direction, 0)) is None
                assert hit((x+side*(radius+0.04), start_y, 0.65), (0, direction, 0)) is not None
            assert hit((x, start_y, crown-0.04), (0, direction, 0)) is None
            assert hit((x, start_y, crown+0.04), (0, direction, 0)) is not None
    assert abs(min(v.z for v in vertices)) < 0.001
    assert abs(min(v.x for v in vertices)+max(v.x for v in vertices)) < 0.001
    ridge = hit((0, PAVILION_Y, 15), (0, 0, -1))
    eave = hit((0, PAVILION_Y-3.30, 15), (0, 0, -1))
    assert ridge and eave and 2.4 < ridge.z-eave.z < 2.9
    print("Verified seven open barrels, widths and crowns from both sides, centered base and roof rise.")

    floor = DECK+1.03
    leaf_bottom = floor+0.60
    for a, b in zip((-5.35, -1.78, 1.78), (-1.78, 1.78, 5.35)):
        for x in (a+0.53, b-0.53):
            assert hit((x, -2, leaf_bottom+0.18), (0, 1, 0), 1)
            assert hit((x, -2, leaf_bottom+0.73), (0, 1, 0), 1)
            assert hit((x+0.035, -2, leaf_bottom+0.73), (0, 1, 0), 1) is None
        assert hit(((a+b)/2, -2, leaf_bottom+0.73), (0, 1, 0), 1) is None
    print("Verified six framed downstream leaves, solid lower panels, open lattice and three open bays.")

    for x in POST_X:
        for z in (floor+0.30, floor+1.60):
            face = hit((x+0.18, UPSTREAM_LEAF_Y+0.5, z), (0, -1, 0), 0.6)
            fold = hit((x-0.29, UPSTREAM_LEAF_Y+0.5, z), (0, -1, 0), 0.6)
            assert face and fold and fold.y-face.y > 0.05
    for a, b in zip(POST_X, POST_X[1:]):
        assert hit(((a+b)/2, UPSTREAM_LEAF_Y+0.5, floor+1.4), (0, -1, 0)) is None
    print("Verified four solid upstream shutter faces, projecting folds and three clear bay centers.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes.get("Background")
    sky.inputs["Color"].default_value = (0.62, 0.70, 0.80, 1)
    sky.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.50, -0.48, 0.1))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.22, 0.24, 0.24, 1)
    bpy.context.object.data.materials.append(ground)
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 650
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("upstream-shutters", (-16, 32, 8), (0, 2.6, 5.7), 14.0),
        ("upstream-full", (-8, 38, 9), (0, 0, 4.75), 30.8),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--")+1:]:
        review()
    run(["node", str(ROOT / "scripts/finish-hwahongmun.mjs")], cwd=ROOT, check=True)
