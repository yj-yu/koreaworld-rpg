"""Generate an unplaced illustrative parking-column guard in Blender."""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_cyl,
)

FILENAME = "seoul-parking-corner-guard-illustrative.glb"
RUBBER = (0.15, 0.16, 0.17)


def make_shell(profile):
    # The column occupies x >= 0, y >= 0. Local Z=0 is the guard's bottom.
    shell = bmesh.new()
    bottom, top = [
        [shell.verts.new((x, y, z)) for x, y in profile]
        for z in (0, 0.80)
    ]
    shell.faces.new(bottom[::-1])
    shell.faces.new(top)
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        shell.faces.new((bottom[i], bottom[j], top[j], top[i]))
    return shell


def make_stripe(height, across_x):
    stripe = bmesh.new()
    # Thin film on the two exposed faces, with opposite winding after reflection.
    coordinates = [
        (0.016, -0.0204, height),
        (0.069, -0.0204, height + 0.032),
        (0.069, -0.0204, height + 0.110),
        (0.016, -0.0204, height + 0.078),
    ]
    if not across_x:
        coordinates = [(y, x, z) for x, y, z in reversed(coordinates)]
    stripe.faces.new([stripe.verts.new(co) for co in coordinates])
    return stripe


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    shell = make_shell((
        (-0.020, -0.009), (-0.009, -0.020), (0.080, -0.020),
        (0.080, 0), (0, 0), (0, 0.080), (-0.020, 0.080),
    ))
    shell.normal_update()
    convex_edges = [edge for edge in shell.edges if edge.is_convex]
    bmesh.ops.bevel(shell, geom=convex_edges, offset=0.002,
                    segments=1, affect="EDGES")
    add_part(mesh, colors, shell, RUBBER)

    for across_x in (True, False):
        for height in (0.18, 0.34, 0.50):
            add_part(mesh, colors, make_stripe(height, across_x), (0.94, 0.67, 0.12))
        rotation = Matrix.Rotation(math.pi / 2 if across_x else -math.pi / 2,
                                   3, "X" if across_x else "Y")
        for height in (0.09, 0.71):
            center = (0.052, -0.020, height) if across_x else (-0.020, 0.052, height)
            head = make_cyl(0.007, 0.006, 0.004, 6, center, rot=rotation, cap_bot=False)
            add_part(mesh, colors, head, (0.39, 0.40, 0.41))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.78, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
