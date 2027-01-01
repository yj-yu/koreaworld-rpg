"""Generate the standalone illustrative Seoul traffic-signal cabinet.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_signal_cabinet.py
"""
import sys
from math import radians
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_quad_xz,
)

FILENAME = "seoul-signal-cabinet-illustrative-inset.glb"
CASE = (0.69, 0.72, 0.74)
DOOR = (0.76, 0.78, 0.79)
CAP = (0.59, 0.63, 0.65)
GASKET = (0.25, 0.28, 0.29)
STEEL = (0.47, 0.51, 0.53)
CONCRETE = (0.52, 0.51, 0.48)
WARNING = (0.83, 0.66, 0.29)


def cabinet_shell():
    """Build the continuous case, including the inward return at the door."""
    mesh = bmesh.new()
    rings = []
    for half_width, depth, bottom, top in (
        (0.330, 0.230, 0.244, 1.300),
        (0.330, -0.230, 0.244, 1.300),
        (0.285, -0.230, 0.404, 1.267),
        (0.285, -0.184, 0.404, 1.267),
    ):
        rings.append([
            mesh.verts.new((x, depth, z))
            for x, z in ((-half_width, bottom), (half_width, bottom),
                         (half_width, top), (-half_width, top))
        ])
    mesh.faces.new(rings[0])
    for outer, inner in zip(rings, rings[1:]):
        for i in range(4):
            previous = (i - 1) % 4
            mesh.faces.new((outer[previous], outer[i], inner[i], inner[previous]))
    mesh.faces.new(reversed(rings[-1]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, position, color, rotation=None):
        add_part(mesh, colors, make_box(*size, position, rot=rotation), color)

    box((0.70, 0.50, 0.50), (0, 0, -0.05), CONCRETE)
    box((0.674, 0.474, 0.047), (0, 0, 0.2225), GASKET)
    add_part(mesh, colors, cabinet_shell(), CASE)

    # Keep the cap's lower face level against the cabinet. Only its top slopes.
    cap = make_box(0.70, 0.514, 0.064, (0, 0, 1.332))
    for vertex in cap.verts:
        if vertex.co.z > 1.34:
            vertex.co.z += 0.062 * vertex.co.y
    bmesh.ops.recalc_face_normals(cap, faces=list(cap.faces))
    add_part(mesh, colors, cap, CAP)

    # The closed panel face sits 12 mm inside the case's front plane.
    box((0.568, 0.012, 0.861), (0, -0.189, 0.8355), GASKET)
    box((0.546, 0.024, 0.839), (0, -0.206, 0.8355), DOOR)
    for height in (0.58, 1.10):
        box((0.034, 0.026, 0.066), (-0.276, -0.218, height), STEEL)
    box((0.051, 0.012, 0.106), (0.208, -0.221, 0.78), GASKET)
    box((0.018, 0.018, 0.073), (0.208, -0.231, 0.78), STEEL)

    # Hooded vent slats overlap a dark backing on the service panel.
    slat_angle = Matrix.Rotation(radians(24), 3, "X")
    for height in (0.53, 1.12):
        box((0.316, 0.006, 0.117), (-0.034, -0.220, height), GASKET)
        for offset in (-0.039, -0.013, 0.013, 0.039):
            box((0.300, 0.024, 0.010), (-0.034, -0.228, height + offset),
                CAP, slat_angle)

    # Blank maintenance label and muted high-visibility marks.
    add_part(mesh, colors, make_quad_xz(-0.189, 0.078, 0.889, 0.957, -0.219, -1), CAP)
    for stripe in range(3):
        left = -0.30 + 0.20 * stripe
        add_part(mesh, colors, make_quad_xz(left, left + 0.097, 0.287, 0.366,
                                          -0.231, -1), WARNING)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.66, metallic=0.12,
                        illustrative=True)


if __name__ == "__main__":
    main()
