"""Generate an original, unplaced rainwater hopper for a Seoul alley façade.

The wall datum is Blender Y=0, with the prop toward +Y (glTF -Z).
The pipe connection is at Z=0 (glTF Y=0).
"""

import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export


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


def main():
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

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    # A single closed sheet shell can still have an open passage at each end.
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    finalize_and_export("seoul-rainwater-hopper-illustrative.glb", mesh, colors,
                        roughness=0.52, metallic=0.55, illustrative=True)


if __name__ == "__main__":
    main()
