"""Generate the original Cheomseongdae landmark with Blender. SPDX-License-Identifier: CC0-1.0."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy

parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, default=Path("public/models/heroes/gyeongju-cheomseongdae.glb"))
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)

vertices, faces, face_colors = [], [], []
stone = [(0.52, 0.48, 0.42), (0.59, 0.55, 0.47), (0.47, 0.45, 0.40), (0.61, 0.57, 0.51)]
sides = ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))

def block(corners, color):
    offset = len(vertices)
    vertices.extend(corners)
    faces.extend(tuple(offset + index for index in side) for side in sides)
    face_colors.extend((color,) * len(sides))

def box(x, y, z, w, d, h, color):
    block([(x, y, z), (x+w, y, z), (x+w, y+d, z), (x, y+d, z),
           (x, y, z+h), (x+w, y, z+h), (x+w, y+d, z+h), (x, y+d, z+h)], color)

def radius(t):
    return 1.425 + (2.465 - 1.425) * (1-t)**2.35

def course_ring(start, end, z, outer):
    inner = outer - 0.53
    return [(r * sin(a), -r * cos(a), z) for r, a in
            [(inner, start), (outer, start), (outer, end), (inner, end)]]

# Two-step stylobate. The bed dimensions and joints are model estimates.
box(-2.72, -2.72, 0, 5.44, 5.44, 0.22, stone[2])
for row in range(3):
    for col in range(3):
        box(-2.625+col*1.75+0.008, -2.625+row*1.75+0.008, 0.22,
            1.734, 1.734, 0.25, stone[(col+2*row) % 4])

base, shoulder = 0.47, 8.52
for i in range(27):
    z = base + (shoulder-base) * i / 27
    top = base + (shoulder-base) * (i+1) / 27
    count = 16 if i < 10 else 14 if i < 19 else 12
    step = 2*pi/count
    window = 12 <= i <= 14
    # Center one sector on the south-facing opening on the three documented courses.
    shift = -step/2 if window or i % 2 == 0 else 0
    for j in range(count):
        if window and j == 0:
            continue
        start = shift + j*step + 0.005
        end = start + step - 0.01
        lower = course_ring(start, end, z+0.003, radius(i / 27))
        upper = course_ring(start, end, top-0.003, radius((i+1) / 27))
        block(lower+upper, stone[(i*7+j*3+j//4) % 4])
# Documented filled lower interior, beneath the unobstructed opening.
bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.85, depth=3.98, location=(0,0,2.0))
fill = bpy.context.object
fill.name = "Lower infill"
# Two interlocking stone beam courses, with an open center.
for level, z in enumerate((8.52, 8.845)):
    for side in (-1, 1):
        if level == 0:
            box(-1.68, side*1.19-0.18, z, 3.36, 0.36, 0.325, stone[0])
        else:
            box(side*1.19-0.18, -1.68, z, 0.36, 3.36, 0.325, stone[1])

mesh = bpy.data.meshes.new("Granite")
mesh.from_pydata(vertices, [], faces)
mesh.update()
tower = bpy.data.objects.new("Cheomseongdae", mesh)
bpy.context.collection.objects.link(tower)

def paint(data, colors):
    attribute = data.color_attributes.new(name="GraniteColor", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, colors):
        for index in polygon.loop_indices:
            attribute.data[index].color = (*color, 1)

paint(mesh, face_colors)
paint(fill.data, [(0.28, 0.25, 0.21)] * len(fill.data.polygons))
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = tower
bpy.ops.object.join()
args.output.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB",
                          use_selection=True, export_yup=True, export_texcoords=False,
                          export_vertex_color="NAME", export_vertex_color_name="GraniteColor",
                          export_active_vertex_color_when_no_material=True)
