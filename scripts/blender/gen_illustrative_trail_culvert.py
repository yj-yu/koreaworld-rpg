"""Generate an unplaced concrete culvert headwall for a generic Seoul trail.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_culvert.py
"""
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-trail-culvert-illustrative.glb"
SEGMENTS = 16
CENTER_HEIGHT = 0.32
CONCRETE = (0.55, 0.53, 0.49)


def add_ring(mesh, colors, depth, half_width, half_height, shade, *, rectangular=False):
    ring = []
    for index in range(SEGMENTS):
        angle = tau * index / SEGMENTS
        x, z = cos(angle), sin(angle)
        scale = max(abs(x), abs(z)) if rectangular else 1.0
        vertex = mesh.verts.new((half_width * x / scale, depth,
                                 CENTER_HEIGHT + half_height * z / scale))
        # The damp lower bore and lower casting read darker than the crown.
        tint = shade * (0.94 + 0.06 * z)
        colors[vertex] = tuple(channel * tint for channel in CONCRETE)
        ring.append(vertex)
    return ring


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Walk the closed cross section from the front casting through the bore,
    # across the rear face and back along the exterior. Negative Y is front.
    front = -0.16
    rear = 0.16
    rings = [
        add_ring(mesh, colors, front + 0.015, 0.500, 0.320, 1.00, rectangular=True),
        add_ring(mesh, colors, front, 0.485, 0.305, 1.05, rectangular=True),
        add_ring(mesh, colors, front, 0.216, 0.216, 0.95),
        add_ring(mesh, colors, front + 0.026, 0.190, 0.190, 0.72),
        add_ring(mesh, colors, front + 0.096, 0.190, 0.190, 0.55),
        add_ring(mesh, colors, rear, 0.190, 0.190, 0.64),
        add_ring(mesh, colors, rear, 0.500, 0.320, 0.92, rectangular=True),
    ]
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for index in range(SEGMENTS):
            following = (index + 1) % SEGMENTS
            mesh.faces.new((first[index], first[following],
                            second[following], second[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.88, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
