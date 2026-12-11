"""Original exterior, in meters, with the front at Blender -Y.

Run in Blender background mode with the repository npm dependencies installed.
"""

from collections import defaultdict
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ASSET = "jecheon-cheongpung-hanbyeongnu"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public" / "models" / "heroes"
PALETTE = {
    "stone": (0.47, 0.37, 0.27),
    "wood": (0.28, 0.075, 0.052),
    "deck": (0.23, 0.118, 0.064),
    "jade": (0.034, 0.235, 0.169),
    "trim": (0.18, 0.38, 0.304),
    "ochre": (0.64, 0.29, 0.087),
    "tile": (0.117, 0.122, 0.126),
    "ridge": (0.154, 0.151, 0.145),
    "plaque": (0.038, 0.021, 0.014),
}

parts = defaultdict(lambda: ([], [], [], []))
random = Random(528)


def mesh(group, color, vertices, faces, variation=0, smooth=False):
    points, polygons, colors, shading = parts[group]
    offset = len(points)
    multiplier = 1 + random.uniform(-variation, variation)
    points.extend(vertices)
    polygons.extend(tuple(i + offset for i in face) for face in faces)
    shading.extend([smooth] * len(faces))
    colors.extend([(tuple(channel * multiplier for channel in PALETTE[color]) + (1,))] * len(faces))


def box(group, color, center, size, variation=0):
    x, y, z = center
    a, b, c = (value / 2 for value in size)
    points = [(x + sx*a, y + sy*b, z + sz*c) for sz in (-1, 1)
              for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
             (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh(group, color, points, faces, variation)


def ring_faces(sides, rings):
    faces = [tuple(reversed(range(sides)))]
    for ring in range(rings - 1):
        for i in range(sides):
            j = (i + 1) % sides
            k = ring * sides
            faces.append((k+i, k+j, k+j+sides, k+i+sides))
    faces.append(tuple(range((rings - 1) * sides, rings * sides)))
    return faces


def post(group, color, x, y, levels, sides=10, roughness=0, lean=None):
    outline = [random.uniform(1-roughness, 1+roughness) for _ in range(sides)]
    offsets = lean or [(0, 0)] * len(levels)
    points = [(x + dx + rx * outline[i] * cos(2*pi*i/sides),
               y + dy + ry * outline[i] * sin(2*pi*i/sides), z)
              for (z, rx, ry), (dx, dy) in zip(levels, offsets) for i in range(sides)]
    mesh(group, color, points, ring_faces(sides, len(levels)), 0.14)


def tube(group, color, path, radius, sides=6, variation=0):
    path = list(map(Vector, path))
    points = []
    for i, point in enumerate(path):
        axis = (path[min(i+1, len(path)-1)] - path[max(0, i-1)]).normalized()
        normal = axis.cross(Vector((0, 0, 1))).normalized()
        binormal = axis.cross(normal)
        points.extend(point + radius * (normal*cos(2*pi*j/sides) + binormal*sin(2*pi*j/sides))
                      for j in range(sides))
    mesh(group, color, points, ring_faces(sides, len(path)), variation)


def platform(x0, x1, y0, y1, height):
    box("plinth", "stone", ((x0+x1)/2, (y0+y1)/2, height/2),
        (x1-x0-0.29, y1-y0-0.29, height))
    for axis, fixed, start, end in (
        (0, y0+0.12, x0, x1), (0, y1-0.12, x0, x1),
        (1, x0+0.12, y0+0.21, y1-0.21), (1, x1-0.12, y0+0.21, y1-0.21),
    ):
        count = ceil((end-start)/0.74)
        pitch = (end-start)/count
        for i in range(count):
            along = start + (i+0.5)*pitch
            x, y = (along, fixed) if axis == 0 else (fixed, along)
            radii = (pitch*0.57, 0.19) if axis == 0 else (0.19, pitch*0.57)
            post("plinth", "stone", x, y,
                 [(0, *radii),
                  (height+random.uniform(-0.04, 0.02), *(r*0.88 for r in radii))],
                 7, 0.13)


def deck(group, x0, x1, half_depth, level):
    count = ceil((x1-x0)/0.22)
    pitch = (x1-x0)/count
    for i in range(count):
        box(group, "deck", (x0+(i+0.5)*pitch, 0, level-0.06),
            (pitch-0.008, half_depth*2, 0.12), 0.16)
    for side in (-1, 1):
        box(group, "wood", ((x0+x1)/2, side*(half_depth-0.08), level-0.18),
            (x1-x0, 0.19, 0.29))


def rail(group, start, end, level):
    a = Vector((*start, level))
    b = Vector((*end, level))
    span = (b-a).length
    along_x = start[1] == end[1]
    center = (a+b)/2
    base_size = (span+0.05, 0.105) if along_x else (0.105, span+0.05)
    box(group, "trim", (*center.xy, level+0.06), (*base_size, 0.12))
    tube(group, "wood", [a+Vector((0, 0, 0.54)), b+Vector((0, 0, 0.54))], 0.043, 8)
    # The railing shoes swell outward at the deck fascia on each elevation.
    if along_x:
        outward = Vector((0, 1 if start[1] > 0 else -1))
    else:
        outward = Vector((1 if start[0] > 0 else -1, 0))
    count = ceil(span/0.62)
    for i in range(count+1):
        x, y = a.lerp(b, i/count).xy
        post(group, "wood", x, y, [(level-0.15, 0.045, 0.045),
             (level+0.13, 0.079, 0.079), (level+0.48, 0.039, 0.039)], 4,
             lean=[(0, 0), outward * 0.057, (0, 0)])
        post(group, "trim", x, y,
             [(level+0.44, 0.055, 0.055), (level+0.56, 0.079, 0.079)], 6)


def bracket(group, x, y, z, side, axis, tiers):
    """Two projecting arms on the main posts, one on the wing posts."""
    box(group, "ochre", (x, y, z-0.025), (0.42, 0.42, 0.11))
    for tier in range(tiers):
        reach = 0.48 + tier*0.21
        height = z + 0.13 + tier*0.16
        profile = [(-0.18, height-0.095), (0.18, height-0.095),
                   (reach-0.10, height+0.015), (reach, height+0.14),
                   (reach-0.20, height+0.12), (-0.18, height+0.08)]
        vertices = []
        for cross in (-0.12, 0.12):
            for outward, up in profile:
                delta = outward*side
                vertices.append((x+cross, y+delta, up) if axis == 1 else (x+delta, y+cross, up))
        mesh(group, "jade", vertices, ring_faces(6, 2))
        dx, dy = (0, side*(reach-0.21)) if axis == 1 else (side*(reach-0.21), 0)
        box(group, "ochre", (x+dx, y+dy, height+0.10), (0.25, 0.25, 0.043))


def roof_face(group, surface, width):
    """Build the roof skin with integral barrel tile relief above a timber soffit."""
    rows = 6
    columns = ceil(width/0.36)
    pitch = 2/columns

    def point(u, t, dz=0):
        x, y, z = surface(u, t)
        return x, y, z+dz

    across = [-1 + i*pitch for i in range(columns+1)]
    profile = [(u+offset*pitch, height) for u in across[:-1]
               for offset, height in [(0, 0), (0.50, 0.075)]] + [(1, 0)]
    stride = len(profile)
    left, right = (Vector(surface(u, 0)) for u in (-1, 1))
    inward = Vector(surface(-1, 0.1))-left
    flip_top = inward.cross(right-left).z < 0
    for column in range(stride-1):
        shade = 0.22 if column % 2 == 0 else 0.13
        strip = [point(u, row/rows, height) for row in range(rows+1)
                 for u, height in profile[column:column+2]]
        indices = [(i*2, i*2+2, i*2+3, i*2+1) for i in range(rows)]
        mesh(group, "tile", strip, [face[::-1] for face in indices] if flip_top else indices, shade, smooth=True)

    soffit = [point(i/4, row/rows, -0.15) for row in range(rows+1) for i in range(-4, 5)]
    panels = [(9*row+i, 9*(row+1)+i, 9*(row+1)+i+1, 9*row+i+1)
              for row in range(rows) for i in range(8)]
    mesh(group, "wood", soffit, panels if flip_top else [face[::-1] for face in panels])
    # Close the tile ends with a fascia following the same lifted eave.
    for t in (0, 1):
        edge = [point(u, t, height) for u, height in profile]
        edge += [point(u, t, -0.16) for u, _ in profile]
        mesh(group, "tile", edge,
             [(i, i+1, stride+i+1, stride+i) for i in range(stride-1)])
    for color, drop in (("wood", 0.15), ("jade", 0.24)):
        tube(group, color, [point(i/8, 0, -drop) for i in range(-8, 9)], 0.087)
    for u in across[:-1]:
        u += pitch/2
        tube(group, "jade", [point(u, 0, -0.28), point(u, 0.35, -0.54)], 0.068, 4)



def build_main():
    xs = [-5.65, -2.82, 0, 2.82, 5.65]
    ys = [-3.63, -1.82, 0.91, 3.63]
    platform(-6.21, 6.21, -4.23, 4.23, 0.22)
    for x in xs:
        for y in ys:
            if x not in (xs[0], xs[-1]) and y not in (ys[0], ys[-1]):
                continue
            post("main-lower-posts", "stone", x, y,
                 [(0.21, 0.38, 0.33), (0.35, 0.29, 0.27)], 9, 0.18)
            post("main-lower-posts", "wood", x, y,
                 [(0.33, 0.242, 0.242), (1.14, 0.26, 0.26), (2.28, 0.214, 0.214)])
            post("main-upper-posts", "wood", x, y,
                 [(2.33, 0.198, 0.198), (3.32, 0.207, 0.207), (4.56, 0.171, 0.171)])
            if y in (ys[0], ys[-1]):
                bracket("main-double-brackets", x, y, 4.54, -1 if y < 0 else 1, 1, 2)
            if x in (xs[0], xs[-1]):
                bracket("main-double-brackets", x, y, 4.54, -1 if x < 0 else 1, 0, 2)
    for y in (ys[0], ys[-1]):
        box("main-frame", "jade", (0, y, 4.78), (11.68, 0.35, 0.40))
        box("main-frame", "wood", (0, y, 5.02), (12.18, 0.36, 0.15))
        rail("main-rails", (-5.92, y*1.082), (5.92, y*1.082), 2.42)
    for x in (xs[0], xs[-1]):
        box("main-frame", "jade", (x, 0, 4.78), (0.35, 7.60, 0.40))
        box("main-frame", "wood", (x, 0, 5.02), (0.36, 8.05, 0.15))
    rail("main-rails", (5.92, -3.93), (5.92, 3.93), 2.42)
    rail("main-rails", (-5.92, -3.93), (-5.92, -1.07), 2.42)
    rail("main-rails", (-5.92, 1.07), (-5.92, 3.93), 2.42)
    deck("main-deck", -6.01, 6.01, 4.02, 2.42)
    box("main-frame", "wood", (-1.41, -3.88, 4.72), (1.70, 0.16, 0.72))
    box("main-frame", "plaque", (-1.41, -3.97, 4.72), (1.58, 0.04, 0.60))

    edge_x, edge_y = 7.17, 5.16
    gable_x, gable_depth = 4.20, 2.27
    edge_z, break_z, ridge_z = 5.22, 6.21, 8.10
    division = 0.5

    def lower_height(t):
        return edge_z+(break_z-edge_z)*t**1.65

    def long_slope(u, t, side):
        if t <= division:
            s = t/division
            return (u*(edge_x+(gable_x-edge_x)*s),
                    side*(edge_y+(gable_depth-edge_y)*s),
                    lower_height(s)+u**8*(0.46-0.29*s))
        s = (t-division)/(1-division)
        # Blend the corner lift at the hip break into a broad sag at the ridge.
        hip_lift = 0.17*u**8
        ridge_offset = 0.46*u**2 - 0.23
        return (u*gable_x, side*gable_depth*(1-s),
                break_z+(ridge_z-break_z)*(0.22*s+0.78*s**1.55)
                + (1-s)*hip_lift + s*ridge_offset)

    def end_hip(u, t, side):
        return (side*(edge_x+(gable_x-edge_x)*t),
                u*(edge_y+(gable_depth-edge_y)*t),
                lower_height(t)+u**8*(0.46-0.29*t))

    for side in (-1, 1):
        roof_face("main-hip-and-gable-roof", lambda u, t: long_slope(u, t, side), edge_x*2)
        roof_face("main-hip-and-gable-roof", lambda u, t: end_hip(u, t, side), edge_y*2)
        rim = [long_slope(side, i/12, -1) for i in range(6, 13)]
        rim += [long_slope(side, i/12, 1) for i in range(11, 5, -1)]
        gable = rim + [end_hip(i/8, 1, side) for i in range(7, -8, -1)]
        mesh("main-gables", "ridge", gable, [tuple(range(len(gable)))])
        tube("main-gables", "wood", rim, 0.076)
        for long_side in (-1, 1):
            tube("main-hip-and-gable-roof", "ridge",
                 [long_slope(side, i/24, long_side) for i in range(25)], 0.092)
    tube("main-hip-and-gable-roof", "ridge",
         [long_slope(i/8, 1, 1) for i in range(-8, 9)], 0.122)


def build_wing():
    xs = [-11.96, -10.02, -8.00, -5.65]
    levels = [1.14, 1.42, 1.82, 2.42]
    platform(-13.39, -6.21, -1.73, 1.73, 0.19)
    for x, level in zip(xs[:-1], levels):
        for y in (-1.08, 1.08):
            post("wing-posts-and-piers", "stone", x, y,
                 [(0.17, 0.35, 0.33), (0.28, 0.32, 0.30)], 8, 0.17)
            box("wing-posts-and-piers", "stone", (x, y, (level-0.20)/2),
                (0.43, 0.40, level-0.74), 0.14)
            post("wing-posts-and-piers", "wood", x, y,
                 [(level-0.48, 0.14, 0.14), (2.75, 0.131, 0.131), (3.55, 0.12, 0.12)], 8)
            bracket("wing-single-brackets", x, y, 3.52, -1 if y < 0 else 1, 1, 1)
    for i in range(3):
        start = xs[i]-0.18
        end = xs[i+1]-0.18 if i < 2 else -6.00
        level = levels[i]
        rise = levels[i+1]-level
        count = ceil(rise/0.19)
        landing_end = end-0.26*count
        deck("wing-landings", start, landing_end, 1.28, level)
        for step in range(count):
            top = level+rise*(step+1)/count
            x = landing_end+0.26*(step+0.5)
            box("wing-stairs", "deck", (x, 0, (top+level-0.13)/2),
                (0.27, 2.56, top-level+0.13))
        for y in (-1.22, 1.22):
            rail("wing-rails", (start, y), (landing_end, y), level)
            tube("wing-rails", "wood", [(landing_end, y, level+0.54),
                 (end, y, levels[i+1]+0.54)], 0.048, 8)
    for i in range(5):
        top = 0.19+(levels[0]-0.19)*(i+1)/5
        box("wing-stairs", "stone" if i < 2 else "deck",
            (-13.34+(i+0.5)*0.24, 0, (top+0.19)/2), (0.25, 1.55, top-0.19))
    for y in (-1.08, 1.08):
        box("wing-frame", "jade", (-8.87, y, 3.73), (6.79, 0.27, 0.31))
        box("wing-frame", "wood", (-8.87, y, 3.93), (6.79, 0.32, 0.15))

    def slope(u, t, side):
        x = -9.05+3.72*u
        z = 4.03+1.21*(0.26*t+0.74*t**1.6)+0.21*u**8
        return x, side*1.94*(1-t), z

    for side in (-1, 1):
        roof_face("wing-gabled-roof", lambda u, t: slope(u, t, side), 7.44)
        for end in (-1, 1):
            tube("wing-gabled-roof", "wood", [slope(end, i/12, side) for i in range(13)], 0.09)
    tube("wing-gabled-roof", "ridge", [slope(i/12, 1, 1) for i in range(-12, 13)], 0.106)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    build_main()
    build_wing()

    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])

    bpy.ops.object.select_all(action="DESELECT")
    for group, (vertices, faces, face_colors, shading) in parts.items():
        data = bpy.data.meshes.new(group)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(group, data)
        scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color, smooth in zip(data.polygons, face_colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = color
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    # Consistent outward winding for mirrored roof patches and bracket ends.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = ASSET
    obj.data.name = ASSET
    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ASSET}.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False, export_attributes=False)
        run([str(ROOT / "node_modules" / ".bin" / "gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT / raw.name), "-noq", "-kn", "-km", "-ke"], check=True)


if __name__ == "__main__":
    export()
