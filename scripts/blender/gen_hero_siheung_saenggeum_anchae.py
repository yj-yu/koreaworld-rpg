"""Original Saenggeum anchae exterior in meters, with the courtyard at Blender -Y."""

from math import ceil
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, parts, box, mesh, post, tube

ROOT = Path(__file__).resolve().parents[2]
ASSET = "siheung-saenggeum-anchae"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
GROUP = "Anchae"
WEST, EAST = -6.155, 6.155
SOUTH, NORTH, FRONT = -5.0725, 5.0725, 1.2225
KITCHEN = -1.005
DECK, BEAM = 0.60, 2.57
POSTS = (KITCHEN, 1.115, 3.615, EAST)


def beam(color, a, b, width, height, z):
    x0, y0 = a
    x1, y1 = b
    box(GROUP, color, ((x0 + x1)/2, (y0 + y1)/2, z),
        (abs(x1 - x0) + width, abs(y1 - y0) + width, height), 0.1)


def wall(a, b, door=None, lattice=True, base=DECK):
    x0, y0 = a
    x1, y1 = b
    start, end = Vector(a), Vector(b)

    def horizontal(color, low, high, z, height, width=0.13):
        beam(color, start.lerp(end, low), start.lerp(end, high), width, height, z)

    def infill(low, high, bottom, top, color):
        horizontal(color, low, high, (bottom + top)/2, top - bottom)

    if door is None:
        infill(0, 1, base, BEAM, "plaster")
        horizontal("wood", 0, 1, 1.26, 0.12, 0.195)
        return

    horizontal("wood", 0, 1, 2.18, 0.11, 0.19)
    infill(0, 1, 2.23, BEAM, "plaster")
    for low, high in ((0, door[0]), (door[1], 1)):
        if high > low:
            infill(low, high, base, 2.13, "plaster")
    low, high = door
    infill(low, high, base, 2.13, "door")
    for t in (low, (low+high)/2, high):
        infill(t, t, base, 2.13, "wood")
    for z in (base+0.13, 1.11, 1.92):
        horizontal("wood", low, high, z, 0.055, 0.17)
    if lattice:
        for i in range(1, 10):
            x, y = start.lerp(end, low+(high-low)*i/10)
            size = (0.027, 0.16, 0.78) if y0 == y1 else (0.16, 0.027, 0.78)
            box(GROUP, "lattice", (x, y, 1.51), size, 0.1)


def building():
    # The two platforms meet at the re-entrant courtyard corner.
    for x0, x1, y0, y1 in ((WEST, EAST, FRONT, NORTH), (WEST, KITCHEN, SOUTH, FRONT)):
        box(GROUP, "mortar", ((x0+x1)/2, (y0+y1)/2, 0.12),
            (x1-x0+0.40, y1-y0+0.40, 0.24))
    for axis, fixed, lo, hi in ((0, FRONT-0.19, KITCHEN, EAST+0.2),
                                  (1, KITCHEN+0.19, SOUTH, FRONT),
                                  (0, SOUTH-0.19, WEST, KITCHEN),
                                  (1, EAST+0.19, FRONT, NORTH)):
        count = ceil((hi-lo)/0.47)
        pitch = (hi-lo)/count
        for i in range(count):
            along = lo+(i+0.5)*pitch
            x, y = (along, fixed) if axis == 0 else (fixed, along)
            w, d = (pitch*0.51, 0.10) if axis == 0 else (0.10, pitch*0.51)
            post(GROUP, "stone", x, y, [(0.015,w,d), (0.15,w,d), (0.238,w*0.72,d*0.8)],
                 sides=7, roughness=0.17)

    for i in range(30):
        x = KITCHEN + (EAST - KITCHEN)*(i+0.5)/30
        box(GROUP, "deck", (x, 2.03, DECK-0.07), (0.233, 1.82, 0.14), 0.19)
    box(GROUP, "wood", (2.57, 1.25, DECK-0.12), (7.31, 0.15, 0.15), 0.12)
    box(GROUP, "stone", (4.45, 0.87, 0.14), (1.15, 0.48, 0.28), 0.14)

    runs = (
        ([(WEST, NORTH), (-2.675, NORTH), (1.115, NORTH), (3.615, NORTH), (EAST, NORTH)],
         [None, (0.23, 0.77), None, None], DECK),
        ([(EAST, FRONT), (EAST, 2.52), (EAST, NORTH)], [None, None], DECK),
        ([(WEST, SOUTH), (WEST, -2.53), (WEST, 0.53), (WEST, NORTH)],
         [None, (0.24, 0.78), None], 0.24),
        ([(WEST, SOUTH), (-3.575, SOUTH), (KITCHEN, SOUTH)], [None, None], 0.24),
        ([(KITCHEN, SOUTH), (KITCHEN, -2.53), (KITCHEN, 0.01), (KITCHEN, FRONT)],
         [None, (0.12, 0.88), None], 0.24),
        ([(KITCHEN, 2.77), (1.115, 2.77), (3.615, 2.77), (EAST, 2.77)],
         [None, (0.06, 0.94), (0.19, 0.87)], DECK),
    )
    # Solid infill below the rear and end walls; the courtyard deck stays open.
    for a, b in (((WEST, NORTH), (EAST, NORTH)),
                 ((EAST, 2.52), (EAST, NORTH)),
                 ((KITCHEN, 2.77), (KITCHEN, NORTH))):
        beam("mortar", a, b, 0.16, DECK-0.24, (DECK+0.24)/2)
    beam("plaster", (KITCHEN,2.77), (KITCHEN,NORTH), 0.14, BEAM-DECK, (BEAM+DECK)/2)

    points = {(x, FRONT) for x in POSTS}
    for line, doors, base in runs:
        points.update(line)
        for a, b, door in zip(line, line[1:], doors):
            if a != (KITCHEN, 2.77):
                wall(a, b, door, lattice=base == DECK, base=base)
            beam("wood", a, b, 0.18, 0.18, BEAM)
    box(GROUP, "deck", (-0.03, 3.81, 0.53), (2.05, 2.08, 0.14), 0.15)
    beam("wood", (KITCHEN, FRONT), (EAST, FRONT), 0.22, 0.21, BEAM)
    for x, y in sorted(points):
        box(GROUP, "stone", (x,y,0.29), (0.31,0.31,0.14), 0.13)
        box(GROUP, "wood", (x,y,1.49), (0.17,0.18,2.29), 0.18)


def roof():
    # Outside hip and inside valley share the elbow where the ridges meet.
    a = (WEST-0.72, SOUTH-0.75, 2.98)
    b = (KITCHEN+0.72, SOUTH-0.75, 2.98)
    c = (KITCHEN+0.72, FRONT-0.72, 2.68)
    d = (EAST+0.72, FRONT-0.72, 2.98)
    e = (EAST+0.72, NORTH+0.72, 2.98)
    f = (WEST-0.72, NORTH+0.72, 2.98)
    elbow = ((WEST+KITCHEN)/2, (FRONT+NORTH)/2, 4.59)
    south_tip = (elbow[0], SOUTH+0.12, 4.74)
    east_tip = (EAST-0.22, elbow[1], 4.83)

    for start, end, top_start, top_end in (
        (a,b,south_tip,south_tip), (b,c,south_tip,elbow), (c,d,elbow,east_tip),
        (d,e,east_tip,east_tip), (e,f,east_tip,elbow), (f,a,elbow,south_tip),
    ):
        start, end, top_start, top_end = map(Vector, (start,end,top_start,top_end))
        gable = top_start == top_end

        def surface(u, v):
            bottom = start.lerp(end, u)
            bottom.z -= 0.20 * 4*u*(1-u)
            top = top_start.lerp(top_end, u)
            if gable:
                # The end hip stops at a shoulder, below a steep boarded gable.
                shoulder = bottom.lerp(top, 0.54)
                shoulder.z = bottom.z + (top.z-bottom.z)*0.28
                point = bottom.lerp(shoulder, v/0.7) if v <= 0.7 else shoulder.lerp(top,(v-0.7)/0.3)
            else:
                point = bottom.lerp(top, v)
                point.z -= 0.43*4*v*(1-v)
                # Match the adjoining end hip's profile at the hip edges.
                end_weight = ((1-u)**5 if top_start != Vector(elbow) else 0)
                end_weight += (u**5 if top_end != Vector(elbow) else 0)
                hip_mix = min(1.0, end_weight)
                if hip_mix:
                    shoulder = bottom.lerp(top, 0.54)
                    shoulder.z = bottom.z+(top.z-bottom.z)*0.28
                    hip = bottom.lerp(shoulder,v/0.7) if v <= 0.7 else shoulder.lerp(top,(v-0.7)/0.3)
                    point = point.lerp(hip, hip_mix)
            return point

        columns = ceil((end-start).length/0.23)
        levels = (0, 0.14, 0.30, 0.48, 0.61, 0.70, 0.84, 1)
        for row, (low, high) in enumerate(zip(levels, levels[1:])):
            color = "wood" if gable and low >= 0.70 else "tile"
            for i in range(columns):
                if row == len(levels)-2 and gable:
                    face = [surface(i/columns,low), surface((i+1)/columns,low), top_start]
                else:
                    face = [surface(i/columns,low), surface((i+1)/columns,low),
                            surface((i+1)/columns,high), surface(i/columns,high)]
                mesh(GROUP, color, face, [tuple(range(len(face)))], 0.07)
        for i in range(columns):
            u = (i+0.5)/columns
            path = [surface(u,v)+Vector((0,0,0.033)) for v in levels if not gable or v <= 0.70]
            tube(GROUP, "tile", path, 0.058, sides=5, variation=0.15)
            tube(GROUP, "cap", (path[0],path[0].lerp(path[1],0.22)), 0.059, sides=6, variation=0.12)
            rafter = surface(u,0)-Vector((0,0,0.15))
            tube(GROUP, "wood", (rafter,surface(u,0.23)-Vector((0,0,0.19))), 0.058)
        fascia = [surface(i/20,0)-Vector((0,0,0.09)) for i in range(21)]
        tube(GROUP, "wood", fascia, 0.10, sides=6, variation=0.09)
    for tip in (east_tip,south_tip):
        start, end = Vector(elbow), Vector(tip)
        for height, radius in ((0.03,0.14),(0.14,0.094)):
            path = [start.lerp(end,i/12)+Vector((0,0,height-0.14*4*(i/12)*(1-i/12)))
                    for i in range(13)]
            tube(GROUP, "ridge", path, radius, sides=8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(wood=(0.117,0.069,0.041), deck=(0.16,0.098,0.060),
                   stone=(0.34,0.28,0.20), mortar=(0.42,0.35,0.27),
                   plaster=(0.69,0.60,0.45), door=(0.095,0.060,0.037),
                   lattice=(0.24,0.16,0.093), tile=(0.092,0.092,0.094),
                   ridge=(0.105,0.103,0.099), cap=(0.27,0.24,0.20))
    building()
    roof()
    points, faces, colors, _ = parts[GROUP]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(points, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    material = bpy.data.materials.new("Clay tile timber and stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.87
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, rgba in zip(data.polygons, colors):
        for index in polygon.loop_indices:
            layer.data[index].color = rgba
    with TemporaryDirectory() as directory:
        draft = Path(directory)/OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(draft), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT/"node_modules/.bin/gltfpack"), "-i", str(draft),
             "-o", str(OUTPUT), "-vp", "14"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction, distance):
        found, location, *_ = scene.ray_cast(graph, origin, direction, distance=distance)
        return location if found else None

    # The two perpendicular roof spans join above the kitchen and hall, leaving courtyard open.
    assert hit((-3.58,-3,6),(0,0,-1),4).z > 4.2
    assert hit((4,3.15,6),(0,0,-1),4).z > 4.4
    assert hit((-3.58,3.15,6),(0,0,-1),4).z > 4.4
    assert hit((2,-1,6),(0,0,-1),6) is None
    # At the veranda the separate column, raised deck and recessed wall survive packing.
    assert hit((3.615,-1,1.6),(0,1,0),2.3) is not None
    assert hit((2.3,-1,0.35),(0,1,0),2.9) is None
    assert hit((2.3,-1,0.56),(0,1,0),2.5) is not None
    assert hit((2.3,-1,1.6),(0,1,0),4).y > 2.60
    print("Reimport verified two roof ridges, open courtyard and recessed wall above veranda gap.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1120, 720
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.58,0.65,0.77,1)
    background.inputs["Strength"].default_value = 0.75
    bpy.ops.object.light_add(type="SUN", rotation=(0.79,-0.36,-0.27))
    bpy.context.object.data.energy = 2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for name, position, target, scale in (
        ("courtyard", (7,-17,7), (0,0,2.4), 19.1),
        ("veranda", (8,-9,3.6), (0.7,1.25,1.7), 10.8),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT/"audit/regional-landmarks"/f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()
