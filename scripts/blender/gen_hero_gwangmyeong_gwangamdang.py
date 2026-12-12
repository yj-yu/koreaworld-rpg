"""Build Gwangamdang's exterior in meters. Blender -Y is the courtyard front."""

from math import ceil
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, mesh, parts, tube,
)

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gwangmyeong-gwangamdang"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
XS = (-5.955, -3.575, -1.195, 1.185, 3.555, 5.955)
FRONT, REAR, WEST_REAR = -2.205, 1.405, 2.205
DECK, BEAM = 0.58, 2.81
EAVE_X, EAVE_Y, EAVE_Z = 7.20, 3.17, 3.12
GABLE_X, GABLE_Y, SHOULDER, RIDGE = 5.17, 1.33, 3.62, 4.67
STONE_RANDOM = Random(1916)


def base():
    box("exterior", "stone", (0, 0, 0.12), (13.0, 5.74, 0.24), 0.06)
    for i in range(18):
        x = (i - 8.5) * 0.718
        for y in (-2.85, 2.85):
            box("exterior", "stone", (x, y, 0.144), (0.709, 0.11, 0.195), 0.19)
    # The deck is visible above gaps between separate supports.
    for x in XS:
        for y in (FRONT, REAR):
            box("exterior", "stone", (x, y, 0.34), (0.33, 0.36, 0.20), 0.12)
    for index in range(25):
        x = (index - 12) * 0.48
        depth = WEST_REAR if x < XS[2] else REAR
        deck_front = FRONT + 0.10 if x + 0.237 > XS[-2] else FRONT - 0.26
        deck_back = depth + 0.20
        box("exterior", "deck", (x, (deck_front + deck_back)/2, DECK - 0.063),
            (0.474, deck_back - deck_front, 0.126), 0.13)
    for index in range(12):
        x = -5.78 + index * 0.82
        box("exterior", "wood", (x, FRONT - 0.12, 0.37), (0.11, 0.18, 0.26), 0.16)
    for y in (-1.35, -0.50, 0.35, 1.20):
        box("exterior", "wood", (XS[-1] - 0.055, y, 0.37), (0.14, 0.11, 0.26), 0.18)


def panel(axis, fixed, along, z, length, thickness, height, color, variation=0):
    point = (along, fixed, z) if axis == 0 else (fixed, along, z)
    size = (length, thickness, height) if axis == 0 else (thickness, length, height)
    box("exterior", color, point, size, variation)


def screen(axis, fixed, center, width, low, high, leaves, dense=False):
    """Timber leaf panels with separate lattice and a recessed backing."""
    height = high - low
    pitch = width / leaves
    for i in range(leaves):
        along = center - width/2 + (i + 0.5) * pitch
        panel(axis, fixed, along, (high + low)/2, pitch - 0.016, 0.047, height, "paper", 0.12)
        for boundary in (-1, 1):
            panel(axis, fixed, along + boundary*(pitch/2 - 0.036), (high + low)/2,
                  0.058, 0.095, height, "wood")
        for fraction in (0.03, 0.31, 0.93):
            panel(axis, fixed, along, low + fraction*height, pitch - 0.02, 0.10, 0.067, "wood")
        panel(axis, fixed, along, low + 0.155*height, pitch - 0.09, 0.077, 0.25*height, "deck")
        bars = 8 if dense else 5
        for j in range(1, bars):
            panel(axis, fixed, along + (j/bars - 0.5)*(pitch - 0.071),
                  low + 0.62*height, 0.016, 0.072, 0.60*height, "wood")
        for fraction in (0.37, 0.44, 0.78, 0.86):
            panel(axis, fixed, along, low + fraction*height, pitch - 0.05, 0.074, 0.018, "wood")


def masonry_panel(axis, fixed, start, end, side):
    width = end - start
    center = (start + end)/2
    panel(axis, fixed, center, 0.65, width, 0.124, 0.82, "mortar")
    for row in range(5):
        count = (5, 6, 7, 6, 8)[row]
        pitch = width/count
        for i in range(count):
            along = start + (i + 0.5)*pitch + STONE_RANDOM.uniform(-0.09, 0.09)*pitch
            z = 0.31 + row*0.157 + STONE_RANDOM.uniform(-0.021, 0.021)
            half_w = pitch*STONE_RANDOM.uniform(0.35, 0.45)
            half_h = STONE_RANDOM.uniform(0.046, 0.069)
            outline = [(-0.85, -0.8), (0.65, -1), (1, -0.4), (0.94, 0.67),
                       (0.36, 1), (-0.73, 0.84), (-1, 0.19)]
            vertices = []
            for depth in (0.062, 0.094):
                for u, v in outline:
                    point = along + half_w*u
                    outward = fixed + side*depth
                    vertices.append((point, outward, z + half_h*v) if axis == 0
                                    else (outward, point, z + half_h*v))
            faces = [(7, 8, 9, 10, 11, 12, 13)]
            faces.extend((k, (k+1)%7, (k+1)%7+7, k+7) for k in range(7))
            if side == (1 if axis == 0 else -1):
                faces = [face[::-1] for face in faces]
            mesh("exterior", "rubble", vertices, faces, 0.36)
    panel(axis, fixed + side*0.02, center, 1.07, width + 0.04, 0.20, 0.067, "mortar")


def walls():
    for x in XS:
        box("exterior", "wood", (x, FRONT, 1.63), (0.21, 0.24, 2.42), 0.12)
        rear = WEST_REAR if x <= XS[2] else REAR
        box("exterior", "wood", (x, rear, 1.63), (0.20, 0.22, 2.42), 0.13)
    for y in (FRONT, REAR, WEST_REAR):
        start, end = {FRONT: (XS[0], XS[-1]), REAR: (XS[2], XS[-1]),
                      WEST_REAR: (XS[0], XS[2])}[y]
        panel(0, y, (start + end)/2, BEAM, end - start + 0.25, 0.28, 0.22, "wood")
        panel(0, y, (start + end)/2, 3.005, end - start + 0.21, 0.20, 0.24, "wood")
    for i, (start, end) in enumerate(zip(XS, XS[1:])):
        center = (start + end)/2
        width = end - start - 0.21
        rear = WEST_REAR if i < 2 else REAR
        panel(0, rear, center, 1.675, width, 0.16, 2.19, "plaster", 0.06)
        panel(0, rear + 0.02, center, 1.53, width, 0.19, 0.09, "wood")
        panel(0, FRONT, center, 2.56, width, 0.15, 0.27, "plaster", 0.05)
        panel(0, FRONT, center, 2.39, width, 0.19, 0.085, "wood")
        if i in (2, 3):
            screen(0, FRONT, center, width, 0.59, 2.37, 4)
            continue
        if i == 4:
            masonry_panel(0, FRONT - 0.035, start + 0.10, end - 0.10, -1)
        else:
            panel(0, FRONT, center, 0.695, width, 0.18, 0.22, "deck")
        low = 1.10 if i == 4 else 0.82
        door_width = 0.72 if i == 0 else 1.32
        door_x = center + (0.36 if i == 0 else 0)
        screen(0, FRONT, door_x, door_width, low, 2.35, 1 if i == 0 else 2, dense=True)
        for lo, hi in ((start + 0.10, door_x - door_width/2), (door_x + door_width/2, end - 0.10)):
            panel(0, FRONT, (lo + hi)/2, (low + 2.35)/2, hi - lo, 0.145, 2.35 - low, "plaster")
            if i == 0 and hi - lo > 0.60:
                panel(0, FRONT, (lo + hi)/2, 1.54, hi - lo, 0.18, 0.065, "wood")
    for x, rear in ((XS[0], WEST_REAR), (XS[-1], REAR)):
        center = (FRONT + rear)/2
        panel(1, x, center, BEAM, rear - FRONT + 0.20, 0.27, 0.22, "wood")
        panel(1, x, center, 3.005, rear - FRONT + 0.18, 0.20, 0.24, "wood")
        panel(1, x, center, 2.51, rear - FRONT - 0.17, 0.15, 0.37, "plaster")
        mid = FRONT + 2.45
        panel(1, x, mid, 1.66, 0.16, 0.22, 2.17, "wood")
        screen(1, x, (FRONT + mid)/2, 1.45, 0.88, 2.28, 2, dense=True)
        panel(1, x, (FRONT + mid)/2, 0.73, 2.25, 0.18, 0.27, "deck")
        for y in (FRONT + 0.32, mid - 0.32):
            panel(1, x, y, 1.58, 0.43, 0.15, 1.43, "plaster")
        panel(1, x, (mid + rear)/2, 1.5, rear - mid - 0.16, 0.16, 1.81, "plaster")
        panel(1, x, (mid + rear)/2, 1.53, rear - mid - 0.11, 0.20, 0.09, "wood")
    panel(1, XS[2], (REAR + WEST_REAR)/2, 1.65, WEST_REAR - REAR, 0.16, 2.25, "plaster")
    box("exterior", "plaque", (-2.385, FRONT - 0.17, 2.54), (1.35, 0.09, 0.29))


def roof_skin(surface, columns):
    """Corrugated tile skin and pale infill between exposed timber rafters."""
    rows = 8
    profile = []
    for i in range(columns):
        u = i/columns*2 - 1
        profile.extend(((u, 0), (u + 0.70/columns, 0.061), (u + 1.30/columns, 0.061)))
    profile.append((1, 0))
    width = len(profile)

    def point(u, t, offset):
        x, y, z = surface(u, t)
        return (x, y, z + offset)

    top = [point(u, row/rows, offset) for row in range(rows+1) for u, offset in profile]
    origin = Vector(surface(-1, 0))
    inward = Vector(surface(-1, 0.1)) - origin
    across_eave = Vector(surface(1, 0)) - origin
    flip = inward.cross(across_eave).z < 0
    for phase in range(3):
        faces = [(row*width+i, (row+1)*width+i, (row+1)*width+i+1, row*width+i+1)
                 for row in range(rows) for i in range(phase, width-1, 3)]
        # Reuse the grid indices for each color strip in the single final material.
        used = sorted({i for face in faces for i in face})
        remap = {old: new for new, old in enumerate(used)}
        mesh("roof", "tile" if phase != 1 else "ridge", [top[i] for i in used],
             [tuple(remap[i] for i in (face[::-1] if flip else face)) for face in faces])

    # Separate edge surfaces bridge the tile lips and the white underside.
    for t in (0, 1):
        edge = [point(u, t, offset) for u, offset in profile]
        edge += [point(u, t, -0.133) for u, _ in profile]
        faces = [(i, i+1, width+i+1, width+i) for i in range(width-1)]
        mesh("roof", "tile", edge, [face[::-1] for face in faces] if flip == (t == 1) else faces)
    soffit_width = 17
    soffit = [point(i/8, row/rows, -0.133) for row in range(rows+1) for i in range(-8, 9)]
    faces = [(row*soffit_width+i, (row+1)*soffit_width+i,
              (row+1)*soffit_width+i+1, row*soffit_width+i+1)
             for row in range(rows) for i in range(soffit_width-1)]
    mesh("roof", "plaster", soffit, faces if flip else [face[::-1] for face in faces])


def roof():
    def hip_z(u, t):
        return EAVE_Z + (SHOULDER - EAVE_Z)*t**1.5 + (0.53 - 0.38*t)*u**8

    def end(u, t, side):
        return (side*(EAVE_X + (GABLE_X - EAVE_X)*t),
                u*(EAVE_Y + (GABLE_Y - EAVE_Y)*t), hip_z(u, t))

    def main(u, t, side):
        if t <= 0.5:
            x, _, z = end(u, 2*t, 1)
            return (u*x, side*(EAVE_Y + (GABLE_Y - EAVE_Y)*2*t), z)
        s = 2*t - 1
        return (u*GABLE_X, side*GABLE_Y*(1-s),
                SHOULDER + (RIDGE - SHOULDER)*(0.48*s + 0.52*s**1.5)
                + (1-s)*0.15*u**8 + s*0.10*u**4)

    for side in (-1, 1):
        for surface, width in ((main, EAVE_X*2), (end, EAVE_Y*2)):
            def slope(u, t):
                return surface(u, t, side)

            tile_count = ceil(width/0.32)
            roof_skin(slope, tile_count)
            count = round(width/0.245)
            for i in range(count):
                u = -1 + (2*i + 1)/count
                tip = Vector(slope(u, 0)) - Vector((0, 0, 0.16))
                # Corner rafters fan towards the post instead of running parallel.
                reach = Vector(slope(u*(1 - 0.12*abs(u)**6), 0.46))
                reach.z = tip.z - 0.12 - 0.28*abs(u)**8
                tube("roof", "wood", [tip, reach], 0.045, 6, 0.13)
            for i in range(tile_count):
                u = -1 + (2*i + 1)/tile_count
                cap = Vector(slope(u, 0)) + Vector((0, 0, 0.035))
                inward = (Vector(slope(u, 0.045)) - cap).normalized()
                tube("roof", "ridge", [cap - 0.036*inward, cap + 0.068*inward], 0.052, 6)
        outline = [main(side, i/24, -1) for i in range(12, 25)]
        outline += [main(side, i/24, 1) for i in range(23, 11, -1)]
        outline += [end(i/12, 1, side) for i in range(11, -12, -1)]
        face = tuple(range(len(outline)))
        mesh("roof", "plaster", outline, [face if side < 0 else face[::-1]])
        tube("roof", "wood", [end(i/12, 1, side) for i in range(-12, 13)], 0.075)
        for face_side in (-1, 1):
            tube("roof", "ridge", [main(side, i/24, face_side) for i in range(25)], 0.085)
    tube("roof", "ridge", [main(i/20, 1, 1) for i in range(-20, 21)], 0.11, 8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(wood=(0.115, 0.069, 0.041), deck=(0.17, 0.11, 0.070),
                   stone=(0.43, 0.39, 0.33), plaster=(0.77, 0.70, 0.56),
                   paper=(0.24, 0.16, 0.086), mortar=(0.64, 0.58, 0.47),
                   rubble=(0.27, 0.205, 0.146), tile=(0.073, 0.079, 0.081),
                   ridge=(0.13, 0.128, 0.12))
    base()
    walls()
    roof()

    material = bpy.data.materials.new("Timber plaster stone and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.86
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.context.object.data.name = ASSET
    with TemporaryDirectory() as directory:
        draft = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(draft), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(draft),
             "-o", str(OUTPUT), "-vp", "14"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    bounds = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    assert abs(min(point.z for point in bounds)) < 0.001
    assert 4.8 < max(point.z for point in bounds) < 5.0
    for axis in (0, 1):
        assert abs(min(point[axis] for point in bounds) + max(point[axis] for point in bounds)) < 0.002
    graph = bpy.context.evaluated_depsgraph_get()

    def first_hit(origin, direction, distance):
        found, location, *_ = scene.ray_cast(graph, origin, direction, distance=distance)
        return location if found else None

    for x in XS:
        assert first_hit((x, -4, 1.68), (0, 1, 0), 1.78) is not None
    center_eave = first_hit((0, -3.04, 6), (0, 0, -1), 4).z
    corner_eave = first_hit((6.93, -3.04, 6), (0, 0, -1), 4).z
    assert corner_eave - center_eave > 0.30

    # Sample the panel's staggered stones and mortar at the same elevation.
    row_hits = [first_hit((3.72 + i*0.043, -4, 0.63), (0, 1, 0), 2)
                for i in range(48)]
    assert all(hit is not None for hit in row_hits)
    relief = max(hit.y for hit in row_hits) - min(hit.y for hit in row_hits)
    assert 0.028 < relief < 0.04
    assert first_hit((3.02, -4, 0.41), (0, 1, 0), 1.95) is None
    assert first_hit((4.79, -4, 1.48), (0, 1, 0), 2) is not None
    print(f"Reimport passed: six posts, lifted eave by {corner_eave-center_eave:.3f} m, "
          f"{relief:.3f} m masonry relief, clear veranda gap, centered ground base.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 690
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.52, 0.59, 0.70, 1)
    background.inputs["Strength"].default_value = 0.72
    bpy.ops.object.light_add(type="SUN", rotation=(0.75, -0.48, -0.13))
    bpy.context.object.data.energy = 2.1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, position, target, scale in (
        ("front", (0.8, -25, 2.48), (0, 0, 2.32), 16.3),
        ("courtyard", (12, -22, 3.45), (0, 0, 2.35), 17.0),
        ("masonry-and-eave", (11.8, -11, 1.8), (4.82, -1.85, 1.77), 6.5),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
