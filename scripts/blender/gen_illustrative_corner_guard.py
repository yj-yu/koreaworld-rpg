"""Generate an unplaced illustrative parking-column guard in Blender.

Append -- --anchor-washers or -- --rounded-nose to export a separate variant.
"""

import argparse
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
WASHER_FILENAME = "seoul-parking-corner-guard-illustrative-anchor-washers.glb"
ROUNDED_FILENAME = "seoul-parking-corner-guard-illustrative-rounded-nose.glb"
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


def main(anchor_washers=False, rounded_nose=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    nose = ((-0.020, -0.009), (-0.009, -0.020))
    if rounded_nose:
        # Quarter circle tangent to the two exposed faces at the column corner.
        nose = tuple(
            (-0.020 * math.cos(step * math.pi / 16),
             -0.020 * math.sin(step * math.pi / 16))
            for step in range(9)
        )
    shell = make_shell((
        *nose, (0.080, -0.020),
        (0.080, 0), (0, 0), (0, 0.080), (-0.020, 0.080),
    ))
    shell.normal_update()
    # Preserve the shallow steps of the circular profile through the end bevel.
    convex_edges = [
        edge for edge in shell.edges
        if edge.is_convex and (not rounded_nose or edge.calc_face_angle() > 0.25)
    ]
    bmesh.ops.bevel(shell, geom=convex_edges, offset=0.002,
                    segments=1, affect="EDGES")
    add_part(mesh, colors, shell, RUBBER)
    if rounded_nose:
        # Smooth the nose into both wings. Keep caps and end bevels flat.
        for face in mesh.faces:
            face.normal_update()
            normal = face.normal
            face.smooth = abs(normal.z) < 0.001 and normal.x + normal.y < -0.99

    for across_x in (True, False):
        for height in (0.18, 0.34, 0.50):
            add_part(mesh, colors, make_stripe(height, across_x), (0.94, 0.67, 0.12))
        rotation = Matrix.Rotation(math.pi / 2 if across_x else -math.pi / 2,
                                   3, "X" if across_x else "Y")
        for height in (0.09, 0.71):
            center = (0.052, -0.020, height) if across_x else (-0.020, 0.052, height)
            head = make_cyl(0.007, 0.006, 0.004, 6, center, rot=rotation, cap_bot=False)
            add_part(mesh, colors, head, (0.39, 0.40, 0.41))
            if anchor_washers:
                # Center the washer on the rubber surface, with its outer
                # face 1 mm proud and the bolt head covering the hub.
                washer = make_cyl(0.011, 0.0105, 0.002, 12, center,
                                  rot=rotation, cap_bot=False)
                add_part(mesh, colors, washer, (0.59, 0.60, 0.60))

    filename = WASHER_FILENAME if anchor_washers else FILENAME
    if rounded_nose:
        filename = ROUNDED_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.78, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--anchor-washers", action="store_true")
    variants.add_argument("--rounded-nose", action="store_true")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(**vars(parser.parse_args(arguments)))
