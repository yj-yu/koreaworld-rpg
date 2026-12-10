"""Generate an original, unplaced wall bumper for a fictional Seoul service entry.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wall_bumper.py
"""

import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export


FILENAME = "seoul-wall-bumper-illustrative.glb"
STEEL = (0.57, 0.58, 0.57)
RUBBER = (0.22, 0.23, 0.22)
SIDES = 24
# Radius and forward projection in Blender meters. The wall is at Y=0.
HOUSING = ((0.035, 0), (0.036, 0.001), (0.036, 0.003),
           (0.034, 0.006), (0.031, 0.008), (0.025, 0.008))
PAD = ((0.024, 0.007), (0.024, 0.009), (0.023, 0.012),
       (0.021, 0.015), (0.017, 0.018), (0.010, 0.020))


def turned_part(profile):
    mesh = bmesh.new()
    rings = [
        [mesh.verts.new((radius * cos(angle), -projection, radius * sin(angle)))
         for angle in (tau * side / SIDES for side in range(SIDES))]
        for radius, projection in profile
    ]
    for rear, front in zip(rings, rings[1:]):
        for side in range(SIDES):
            following = (side + 1) % SIDES
            mesh.faces.new((rear[side], rear[following], front[following], front[side]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def export_bumper(filename, pad):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, turned_part(HOUSING), STEEL, smooth=True)
    # The pad seats 1 mm into the housing, hiding the join from oblique views.
    add_part(mesh, colors, turned_part(pad), RUBBER, smooth=True)
    finalize_and_export(filename, mesh, colors, roughness=0.40, metallic=0.70,
                        illustrative=True, finishes=(("Rubber", (RUBBER,), 0.86, 0),))


if __name__ == "__main__":
    export_bumper(FILENAME, PAD)
