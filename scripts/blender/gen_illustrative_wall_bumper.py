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
RECESSED_FILENAME = "seoul-wall-bumper-illustrative-recessed-fastener.glb"
MOLDED_FILENAME = "seoul-wall-bumper-illustrative-molded-pad.glb"
STEEL = (0.57, 0.58, 0.57)
RUBBER = (0.22, 0.23, 0.22)
SIDES = 24
# Radius and forward projection in Blender meters. The wall is at Y=0.
HOUSING = ((0.035, 0), (0.036, 0.001), (0.036, 0.003),
           (0.034, 0.006), (0.031, 0.008), (0.025, 0.008))
PAD = ((0.024, 0.007), (0.024, 0.009), (0.023, 0.012),
       (0.021, 0.015), (0.017, 0.018), (0.010, 0.020))
RECESSED_PAD = (*PAD, (0.005, 0.020), (0.004, 0.019),
                (0.004, 0.015), (0.003, 0.0145))
# Support the broad contact face with a flat annulus before rolling into
# the counterbore. This confines the recess shading to the mouth.
MOLDED_PAD = (*PAD[:-1], (0.014, 0.0193), (0.010, 0.020),
              (0.007, 0.020), (0.0055, 0.020), (0.0047, 0.0198),
              (0.0042, 0.0193), (0.004, 0.0185),
              (0.004, 0.015), (0.003, 0.0145))
# The head spans the bottom of the counterbore. Its six-sided socket
# sits below the face, inside the cylindrical perimeter of the head.
SCREW = ((0.0034, 0.014), (0.0034, 0.0165), (0.0029, 0.017),
         (0.0016, 0.017), (0.0016, 0.0158))


def turned_part(profile, socket=False):
    mesh = bmesh.new()
    sides = 12 if socket else SIDES
    rings = []
    for index, (radius, projection) in enumerate(profile):
        ring = []
        for side in range(sides):
            angle = tau * side / sides
            distance = radius
            if socket and index >= len(profile) - 2:
                # Sample six straight socket walls on the same angular grid.
                half_sector = tau / 12
                distance *= cos(half_sector) / cos(angle % (2 * half_sector) - half_sector)
            ring.append(mesh.verts.new((distance * cos(angle), -projection, distance * sin(angle))))
        rings.append(ring)
    for rear, front in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((rear[side], rear[following], front[following], front[side]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def export_bumper(filename, pad, recessed_fastener=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, turned_part(HOUSING), STEEL, smooth=True)
    # The pad seats 1 mm into the housing, hiding the join from oblique views.
    add_part(mesh, colors, turned_part(pad), RUBBER, smooth=True)
    if recessed_fastener:
        add_part(mesh, colors, turned_part(SCREW, socket=True), STEEL)
    finalize_and_export(filename, mesh, colors, roughness=0.40, metallic=0.70,
                        illustrative=True, finishes=(("Rubber", (RUBBER,), 0.86, 0),))


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args == ["--molded-pad"]:
        export_bumper(MOLDED_FILENAME, MOLDED_PAD, recessed_fastener=True)
    elif args == ["--recessed-fastener"]:
        export_bumper(RECESSED_FILENAME, RECESSED_PAD, recessed_fastener=True)
    else:
        export_bumper(FILENAME, PAD)
