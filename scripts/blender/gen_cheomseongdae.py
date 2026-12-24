"""Generate the original Cheomseongdae landmark with Blender (code: MIT, 3D model output: CC-BY-SA-4.0)."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys
from subprocess import run
from random import Random

import bpy

parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, default=Path("public/models/heroes/gyeongju-cheomseongdae.glb"))
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)

vertices, faces, face_colors = [], [], []
stone = [tuple(v*k for v, k in zip(c, (.68, .62, .5))) for c in [(0.52, 0.48, 0.42), (0.59, 0.55, 0.47), (0.47, 0.45, 0.40), (0.61, 0.57, 0.51)]]  # weathered tan granite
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

def quad(points, color, light=1):
    offset = len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(offset, offset+4)))
    face_colors.append(tuple(c*light for c in color))


def radial(angle, height, r):
    return (r*sin(angle), -r*cos(angle), height)


# Two-step stylobate. The bed dimensions and joints are model estimates.
# Eight bed stones and twelve foundation stones. The dimensions of
# the individual slabs are estimated, as is the course-by-course layout.
for row in range(2):
    for col in range(4):
        box(-2.72+col*1.36, -2.72+row*2.72, 0, 1.35, 2.71, .22, stone[(row+col)%4])
for row in range(3):
    for col in range(4):
        box(-2.625+col*1.3125+0.008, -2.625+row*1.75+0.008, 0.22,
            1.2965, 1.734, 0.25, stone[(col+2*row) % 4])

# A closed skin of individually dressed stones. Bake the weathering into the
# vertex colors. Hidden backs and bottoms are replaced by shared bed joints.
rng = Random(3727)
base, shoulder = 0.47, 8.52
joint = (0.13, 0.116, 0.098)
levels = [base+(shoulder-base)*i/27 for i in range(28)]
for i in range(27):
    z, top = levels[i:i+2]
    # 362 granite facing blocks, excluding the three-course opening.
    count = 15 if i < 10 else 14 if i < 19 else 12 if i == 19 else 11
    step = 2*pi/count
    window = 12 <= i <= 14
    shift = -step/2 if window or i % 2 == 0 else 0
    # The angular seam varies slightly but is shared by adjacent blocks.
    cuts = [shift + j*step + (rng.uniform(-.09,.09)*step if 1 < j < count else 0)
            for j in range(count+1)]
    r0, r1 = radius(i/27), radius((i+1)/27)
    for j in range(int(window),count):
        a,b = cuts[j:j+2]
        shade = rng.uniform(.78,1.0) * (.75 if i == 0 else .82 if i == 26 else 1)
        color = tuple(c*shade for c in rng.choice(stone))
        # Small bevels catch sunlight. Darker recessed edges remain readable
        # on low settings with no shadow maps or additional materials.
        lip = rng.uniform(.014,.036)
        da,db = rng.uniform(.011,.021)/r0,rng.uniform(.011,.021)/r0
        outside = [radial(a,z,r0),radial(b,z,r0),radial(b,top,r1),radial(a,top,r1)]
        face = [radial(a+da,z+.018,r0+lip),radial(b-db,z+.014,r0+lip),
                radial(b-db,top-.018,r1+lip),radial(a+da,top-.014,r1+lip)]
        quad(face,color)
        for k,light in enumerate((.33,.65,.95,.58)):
            n = (k+1)%4
            quad([outside[k],outside[n],face[n],face[k]],color,light)
    # Narrow solid core spans the irregular horizontal seams. The window
    # stays open across courses 13 to 15, with dark stone returns on both sides.
    if window:
        for a,side in ((cuts[1],1),(cuts[-1],-1)):
            jamb = [radial(a,z,r0),radial(a,top,r1),radial(a,top,r1-.52),radial(a,z,r0-.52)]
            quad(jamb[::side],stone[2],.52)
# Hollow tapered lining behind the three exposed courses and below the cap.
# Keep it inside the shortest chord of each layer. No interior floor is visible
# below the filled shaft, so omit that part entirely.
for bottom,upper in [(0,5),(5,10),(10,12),(12,15),(15,20),(20,27)]:
    for j in range(14):
        if bottom == 12 and j == 0: continue
        a,b = (j-.5)*pi/7,(j+.5)*pi/7
        lo,hi = radius(bottom/27)-.16,radius(upper/27)-.16
        ring = [radial(a,levels[bottom],lo),radial(b,levels[bottom],lo),
                radial(b,levels[upper],hi),radial(a,levels[upper],hi)]
        quad(ring,joint)
        if upper == 27:
            quad([radial(a,shoulder,1.44),radial(b,shoulder,1.44),
                  radial(b,shoulder,.92),radial(a,shoulder,.92)],stone[j%4])
        if (bottom, j) in ((12, 1), (15, 0)):
            z = levels[bottom]
            r = radius(bottom/27)
            edge = [radial(-pi/14,z,r+.02),radial(pi/14,z,r+.02),
                    radial(pi/14,z,r-.54),radial(-pi/14,z,r-.54)]
            quad(edge if bottom == 12 else edge[::-1],stone[2],.7)
# A recessed backing prevents a bright sky from showing through the stone.
box(-.65,-.94,levels[12],1.3,.08,levels[15]-levels[12],(.075,.062,.05))
# Each window jamb is one continuous dressed stone.
for side in (-1,1):
    box(side*.415-.073,-1.69,levels[12],.146,.519,levels[15]-levels[12],stone[0])

# Crossing beams in courses 19, 20, 25 and 26. Slightly proud ends
# appear in the silhouette. The second pair runs at right angles.
for row in (18,19,24,25):
    for side in (-1,1):
        r = radius(row/27)
        span = r + (.105 if row<20 else .042)
        q = side*.585-.143
        if row%2:
            box(q,-span,levels[row]+.013,.286,2*span,.269,stone[2])
        else:
            box(-span,q,levels[row]+.013,2*span,.286,.269,stone[2])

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

tower.select_set(True)
bpy.context.view_layer.objects.active = tower

args.output.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB",
                          use_selection=True, export_yup=True, export_texcoords=False,
                          export_vertex_color="ACTIVE",
                          export_active_vertex_color_when_no_material=True)
root = Path(__file__).resolve().parents[2]
run(["node", str(root / "scripts/lib/heritage-watermark.mjs"),
     "gyeongju-cheomseongdae", str(args.output.resolve())], cwd=root, check=True)
