"""Generate an original, unplaced rainwater hopper for a Seoul alley façade.

The wall datum is Blender Y=0, with the prop toward +Y (glTF -Z).
The pipe connection is at Z=0 (glTF Y=0).
"""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl


def rectangle(width, depth, corner):
    x, y = width / 2, depth / 2
    return [
        (-x, -y + corner), (-x + corner, -y),
        (x - corner, -y), (x, -y + corner),
        (x, y - corner), (x - corner, y),
        (-x + corner, y), (-x, y - corner),
    ]


def circle(radius):
    angles = [math.radians(-157.5 + 45 * index) for index in range(8)]
    return [(radius * math.cos(a), radius * math.sin(a)) for a in angles]


def add_wall_lugs(mesh, colors):
    # Plan section of the offset strap: a wall pad, a jog, and a short
    # return that lands inside the outer back sheet, clear of the basin.
    outline = [
        (0.120, 0.017), (0.120, 0.014), (0.130, 0.014),
        (0.143, 0.000), (0.180, 0.000), (0.180, 0.003),
        (0.144, 0.003), (0.131, 0.017),
    ]
    bolt_axis = Matrix.Rotation(-math.pi / 2, 3, "X")
    for side in (-1, 1):
        lug = bmesh.new()
        low, high = [
            [lug.verts.new((side * x, y, z)) for x, y in outline]
            for z in (0.228, 0.252)
        ]
        lug.faces.new(low)
        lug.faces.new(high)
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            lug.faces.new((low[i], low[j], high[j], high[i]))
        add_part(mesh, colors, lug, (0.43, 0.46, 0.48))
        head = make_cyl(0.006, 0.005, 0.004, 6,
                        (side * 0.163, 0.0045, 0.240), rot=bolt_axis)
        add_part(mesh, colors, head, (0.61, 0.63, 0.64))


def main(wall_lugs=False):
    clear_scene()
    mesh = bmesh.new()
    colors = {}

    zinc = (0.48, 0.51, 0.53)
    lip = (0.59, 0.61, 0.62)
    interior = (0.37, 0.40, 0.42)

    # Trace the sheet from the outside of the outlet, over the folded lip,
    # down the inside of the catch basin, and back through the open outlet.
    sections = [
        (0.000, circle(0.048), zinc),
        (0.065, circle(0.048), zinc),
        (0.162, rectangle(0.288, 0.194, 0.012), zinc),
        (0.272, rectangle(0.288, 0.194, 0.012), zinc),
        (0.276, rectangle(0.300, 0.206, 0.014), lip),
        (0.283, rectangle(0.300, 0.206, 0.014), lip),
        (0.285, rectangle(0.294, 0.200, 0.013), lip),
        (0.285, rectangle(0.276, 0.182, 0.010), lip),
        (0.272, rectangle(0.278, 0.184, 0.010), interior),
        (0.166, rectangle(0.278, 0.184, 0.010), interior),
        (0.067, circle(0.044), interior),
        (0.000, circle(0.044), interior),
    ]
    rings = []
    for height, outline, color in sections:
        ring = [mesh.verts.new((x, 0.112 + y, height)) for x, y in outline]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))

    for ring, next_ring in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(ring)):
            j = (i + 1) % len(ring)
            mesh.faces.new((ring[i], ring[j], next_ring[j], next_ring[i]))

    filename = "seoul-rainwater-hopper-illustrative.glb"
    if wall_lugs:
        add_wall_lugs(mesh, colors)
        filename = "seoul-rainwater-hopper-illustrative-wall-lugs.glb"

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    finalize_and_export(filename, mesh, colors,
                        roughness=0.52, metallic=0.55, illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(wall_lugs="--wall-lugs" in args)
