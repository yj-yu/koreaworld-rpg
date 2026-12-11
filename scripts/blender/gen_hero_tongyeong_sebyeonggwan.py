"""Original Sebyeonggwan hall in meters. Blender -Y faces the entry court."""

from math import cos, pi, sin
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_jecheon_cheongpung_hanbyeongnu as timber


ASSET = "tongyeong-sebyeonggwan"
XS = (-16.8, -13.25, -9.45, -5.65, -1.95, 1.95, 5.65, 9.45, 13.25, 16.8)
YS = (-9.001, -6.15, -2.9, 2.9, 6.15, 9.001)
# KHS plan rows, scaled to the existing model's exterior axes.
INNER_OUTER_Y = (-6.1, 5.98)
REAR_INNER_Y = 2.04
REAR_INNER_X = XS[2:8]
FLOOR = 1.23
EAVE_X, EAVE_Y = 19.70, 11.92
GABLE_X, GABLE_Y = 12.0, 5.65

box, post, mesh, tube = timber.box, timber.post, timber.mesh, timber.tube


def low_front_panel(x0, x1, y):
    """Three round ventilation openings per bay in the low white floor skirt."""
    width = (x1-x0)/3
    bottom, top = 0.77, 1.11
    for index in range(3):
        x = x0 + width*(index+0.5)
        z = (bottom+top)/2
        face = []
        bore = []
        for i in range(8):
            angle = (i+0.5)*pi/4 - pi/8
            u, v = cos(angle), sin(angle)
            edge = max(abs(u), abs(v))
            face.append((x+width*u/(2*edge), y, z+(top-bottom)*v/(2*edge)))
            bore.append((x+0.071*u, y, z+0.071*v))
        # The octagon's cardinal points land on the midpoints of its rectangular surround.
        quads = [(i, (i+1)%8, (i+1)%8+8, i+8) for i in range(8)]
        mesh("floor-edge", "plaster", face+bore, quads, 0.06)
        mesh("floor-edge", "plaster", bore+[(a, b+0.12, c) for a, b, c in bore], quads, 0.06)


def build_base():
    box("foundation", "stone", (0, 0, 0.35), (35.2, 19.8, 0.70), 0.06)
    for side in (-1, 1):
        for row in range(2):
            for i in range(25):
                x = (i-12)*1.42
                box("foundation", "stone", (x, side*9.89, 0.18+0.35*row),
                    (1.40, 0.27, 0.33), 0.24)
            for i in range(14):
                y = (i-6.5)*1.40
                box("foundation", "stone", (side*17.71, y, 0.18+0.35*row),
                    (0.23, 1.38, 0.33), 0.24)
    for step in range(3):
        top = 0.24*(step+1)
        box("foundation", "stone", (0, -10.74+0.36*step, top/2),
            (2.25, 0.39, top), 0.11)
    for i in range(81):
        x = (i-40)*0.412
        box("deck", "deck", (x, 0, FLOOR-0.06), (0.407, 2*YS[-1], 0.12), 0.18)
    for x0, x1 in zip(XS, XS[1:]):
        if x0 < 0 < x1:
            box("entry-step", "stone", (0, -9.33, 0.97), (1.85, 0.63, 0.49), 0.10)
            continue
        low_front_panel(x0, x1, -9.055)
        box("floor-edge", "wood", ((x0+x1)/2, -9.07, 1.17), (x1-x0, 0.15, 0.16))
    for x in (XS[0], XS[-1]):
        box("floor-edge", "wood", (x, 0, 1.10), (0.17, 18.0, 0.25))
    box("floor-edge", "wood", (0, YS[-1], 1.10), (33.6, 0.17, 0.25))
    rear_y = INNER_OUTER_Y[1]
    box("platform", "deck", (0, (rear_y+REAR_INNER_Y)/2, FLOOR+0.17),
        (11.30, rear_y-REAR_INNER_Y, 0.34), 0.09)


def column(x, y, top, radius, sides=14):
    post("columns", "stone", x, y,
         [(0.69, radius+0.19, radius+0.17), (0.96, radius+0.04, radius+0.04)], 9, 0.12)
    post("columns", "wood", x, y,
         [(0.94, radius, radius), (2.58, radius*1.01, radius*1.01),
          (top, radius*0.78, radius*0.78)], sides)
    post("columns", "trim", x, y,
         [(top-0.22, radius*0.84, radius*0.84), (top-0.09, radius*0.83, radius*0.83)], sides)


def ikgong(x, y, axis, side):
    """Two shaped arms and bearing blocks above a perimeter post."""
    box("post-heads", "wood", (x, y, 5.06), (0.68, 0.68, 0.22))
    for tier in range(2):
        z = 5.16 + tier*0.30
        reach = 0.67 + tier*0.30
        profile = [(-0.26, 0), (0.22, 0), (reach-0.18, 0.07),
                   (reach, 0.24), (reach-0.07, 0.29), (0.16, 0.21), (-0.26, 0.20)]
        vertices = []
        for width in (-0.17, 0.17):
            for distance, height in profile:
                outward = side*distance
                vertices.append((x+width, y+outward, z+height) if axis == 1
                                else (x+outward, y+width, z+height))
        mesh("post-heads", "jade", vertices, timber.ring_faces(len(profile), 2), 0.09)
        dx, dy = (0, side*(reach-0.20)) if axis == 1 else (side*(reach-0.20), 0)
        box("post-heads", "ochre", (x+dx, y+dy, z+0.28), (0.32, 0.33, 0.12))


def build_frame():
    for x in XS:
        for y in YS:
            end = x in (XS[0], XS[-1])
            long_edge = y in (YS[0], YS[-1])
            if end or long_edge:
                column(x, y, 5.0, 0.34)
            if long_edge:
                ikgong(x, y, 1, -1 if y < 0 else 1)
            if end:
                ikgong(x, y, 0, -1 if x < 0 else 1)
    for x in XS[1:-1]:
        for y in INNER_OUTER_Y:
            column(x, y, 7.35, 0.32, sides=9)
        box("crossbeams", "wood", (x, 0, 5.90), (0.40, 18.22, 0.45), 0.11)
    for x in REAR_INNER_X:
        column(x, REAR_INNER_Y, 7.35, 0.32, sides=9)
    for y, axes in [(y, XS[1:-1]) for y in INNER_OUTER_Y] + [(REAR_INNER_Y, REAR_INNER_X)]:
        box("interior-beams", "wood", ((axes[0]+axes[-1])/2, y, 7.48),
            (axes[-1]-axes[0]+0.50, 0.44, 0.34), 0.09)
    for y in (YS[0], YS[-1]):
        box("perimeter-beams", "jade", (0, y, 5.37), (34.2, 0.56, 0.41))
        box("perimeter-beams", "wood", (0, y, 5.67), (34.55, 0.63, 0.18))
    for x in (XS[0], XS[-1]):
        box("perimeter-beams", "jade", (x, 0, 5.37), (0.56, 18.6, 0.41))
        box("perimeter-beams", "wood", (x, 0, 5.67), (0.63, 18.9, 0.18))
    for y in (-9.90, 9.90):
        box("eaves-purlins", "jade", (0, y, 5.92), (35.5, 0.34, 0.24))
    for x in (-17.69, 17.69):
        box("eaves-purlins", "jade", (x, 0, 5.92), (0.34, 19.8, 0.24))
    box("signboard", "wood", (0, -9.63, 5.27), (5.11, 0.15, 1.67))
    box("signboard", "plaque", (0, -9.72, 5.27), (4.92, 0.08, 1.48))


def long_slope(u, t, side):
    if t <= 0.5:
        s = 2*t
        return (u*(EAVE_X+(GABLE_X-EAVE_X)*s),
                side*(EAVE_Y+(GABLE_Y-EAVE_Y)*s),
                6.19+2.16*s**1.8+u**8*(0.78-0.35*s))
    s = 2*t-1
    return (u*GABLE_X, side*GABLE_Y*(1-s),
            8.35+4.20*(0.28*s+0.72*s**1.42)+(1-s)*0.43*u**8+s*0.67*u**4)


def hip(u, t, side):
    x, y, z = long_slope(side, t/2, 1)
    return x, u*y, z-(1-u**8)*(0.78-0.35*t)


def ridge(path, radius):
    tube("ridge-tiles", "plaster", [(x, y, z+0.12) for x, y, z in path], radius, 6)
    tube("ridge-tiles", "tile", [(x, y, z+0.12+radius) for x, y, z in path],
         radius*0.35, 6)


def build_roof():
    for side in (-1, 1):
        timber.roof_face("tiles", lambda u, t: long_slope(u, t, side), 2*EAVE_X)
        timber.roof_face("tiles", lambda u, t: hip(u, t, side), 2*EAVE_Y)
        for face in (-1, 1):
            diagonal = [long_slope(side, i/24, face) for i in range(25)]
            ridge(diagonal, 0.19)
            tube("corner-rafters", "wood", [(x, y, z-0.23) for x, y, z in diagonal[:13]],
                 0.18, 6)
        rake = [long_slope(side, 0.5+i/24, -1) for i in range(13)]
        rake += [long_slope(side, 0.5+i/24, 1) for i in range(11, -1, -1)]
        outline = rake + [hip(i/8, 1, side) for i in range(7, -8, -1)]
        mesh("gable", "wood", outline, [tuple(range(len(outline)))])
        for i in range(-15, 16):
            u = i/16
            _, y, z = hip(u, 1, side)
            _, _, top = long_slope(side, 1-0.5*abs(u), -1)
            box("gable", "deck", (side*(GABLE_X+0.025), y, (top+z)/2),
                (0.10, 0.11, top-z), 0.11)
    ridge([long_slope(i/16, 1, 1) for i in range(-16, 17)], 0.28)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    timber.PALETTE["plaster"] = (0.65, 0.61, 0.49)
    build_base()
    build_frame()
    build_roof()

    material = bpy.data.materials.new("Painted wood, granite and roof tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.85
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])

    # Build a single material primitive while retaining the part names in the generator.
    verts, faces, color_values, smooth_values = [], [], [], []
    for points, polygons, colors, shading in timber.parts.values():
        offset = len(verts)
        faces.extend(tuple(i+offset for i in face) for face in polygons)
        verts.extend(points)
        color_values.extend(colors)
        smooth_values.extend(shading)
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for face, color, smooth in zip(data.polygons, color_values, smooth_values):
        face.use_smooth = smooth
        for index in face.loop_indices:
            layer.data[index].color = color

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ASSET}.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False)
        run([str(timber.ROOT / "node_modules" / ".bin" / "gltfpack"), "-i", str(raw),
             "-o", str(timber.OUTPUT / raw.name), "-vp", "15", "-kn", "-km", "-ke"], check=True)


if __name__ == "__main__":
    export()
