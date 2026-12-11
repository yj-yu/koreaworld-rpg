"""Generate the unplaced Seoul stream path light. SPDX-License-Identifier: MIT.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_stream_path_light.py
Append -- --chamfered-housing to export the separate chamfered variant.
Append -- --eased-plinth to export that housing with a chamfered footing.
Append -- --lens-gasket to export a separate preview with a sealed diffuser.
Append -- --aperture-hood to export a separate preview with a projecting brow.
Append -- --sloped-crown to export the hooded light with a rearward crown slope.
Append -- --eased-casing to chamfer the vertical corners of the sloped housing.
"""
import argparse
import math
import sys

import bmesh
from mathutils import Matrix

from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

HOUSING = (0.24, 0.27, 0.26)
REVEAL = (0.12, 0.14, 0.13)
GASKET = (0.085, 0.10, 0.095)
SERVICE_COVER = (0.22, 0.25, 0.24)
FASTENER = (0.42, 0.44, 0.43)
DIFFUSER_EDGE = (0.52, 0.45, 0.33)
LENS = (0.88, 0.76, 0.53)


def add_housing(mesh, colors, chamfer, lens_gasket, aperture_hood, sloped_crown):
    def corners(half_width, bottom, top, bottom_y, top_y, color):
        ring = []
        for xyz in ((-half_width, bottom_y, bottom), (half_width, bottom_y, bottom),
                    (half_width, top_y, top), (-half_width, top_y, top)):
            vertex = mesh.verts.new(xyz)
            colors[vertex] = color
            ring.append(vertex)
        return ring

    # The front is Blender -Y (glTF +Z). The diffuser faces forward and down.
    # Let water run toward the rear, away from the front diffuser recess.
    rear_top = 0.810 if sloped_crown else 0.840
    back = corners(0.070 - chamfer, 0.010, rear_top, 0.070, 0.070, HOUSING)
    front = corners(0.070 - chamfer, 0.010, 0.840, -0.080, -0.080, HOUSING)
    casing = [back]
    if chamfer:
        # Full-width side flats meet the narrower front and rear faces at 45°.
        rear_side = 0.070 - chamfer
        front_side = -0.080 + chamfer
        # Keep the chamfer vertices on the same planar crown as the center faces.
        crown_inset = (0.840 - rear_top) * chamfer / 0.150
        casing.extend((
            corners(0.070, 0.010, rear_top + crown_inset, rear_side, rear_side, HOUSING),
            corners(0.070, 0.010, 0.840 - crown_inset, front_side, front_side, HOUSING),
        ))
    casing.append(front)
    mouth = corners(0.054, 0.668, 0.768, -0.080, -0.080, HOUSING)
    inset = corners(0.044, 0.720, 0.794, 0.038, -0.002, REVEAL)
    opening = [mouth]
    if aperture_hood:
        # Keep the sill on its original slope. Fold the upper edge down and out
        # to cast a small shadow into the opening above the tilted diffuser.
        opening.append(corners(0.052, 0.6784, 0.750, -0.0564, -0.092, HOUSING))
    opening.append(inset)
    # A muted shoulder gives the lens a visible edge set back from the reveal.
    shoulder = corners(0.036, 0.727, 0.787, 0.0342, 0.0018, DIFFUSER_EDGE)
    diffuser = corners(0.033, 0.730, 0.784, 0.0356, 0.0064, LENS)
    lens_rings = [shoulder]
    if lens_gasket:
        # Follow the tilted lens plane and sink the seal behind its face.
        def seal_ring(half_width, margin, setback):
            bottom = 0.730 - margin
            top = 0.784 + margin
            slope = (0.0356 - 0.0064) / (0.784 - 0.730)
            return corners(half_width, bottom, top,
                           0.0356 + slope * margin + setback,
                           0.0064 - slope * margin + setback, GASKET)

        lens_rings.extend((seal_ring(0.0355, 0.0025, 0.0005),
                           seal_ring(0.0335, 0.0005, 0.0005)))
    lens_rings.append(diffuser)

    # Recess the rear cover into the casing. The dark channel reads as a gasket.
    seam = corners(0.047, 0.108, 0.348, 0.070, 0.070, HOUSING)
    gasket_outer = corners(0.046, 0.109, 0.347, 0.064, 0.064, GASKET)
    gasket_inner = corners(0.043, 0.112, 0.344, 0.064, 0.064, GASKET)
    cover = corners(0.042, 0.113, 0.343, 0.068, 0.068, SERVICE_COVER)

    for rings in ((cover, gasket_inner, gasket_outer, seam, back),
                  (*casing, *opening, *lens_rings)):
        for outer, inner in zip(rings, rings[1:]):
            for index in range(4):
                next_index = (index + 1) % 4
                mesh.faces.new((outer[index], outer[next_index],
                                inner[next_index], inner[index]))
    for cap in (cover, diffuser):
        mesh.faces.new(cap)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))

    # Low-profile hex heads sit within the recess, clear of the gasket.
    rearward = Matrix.Rotation(-math.pi / 2, 3, 'X')
    for height in (0.135, 0.320):
        head = make_cyl(0.005, 0.004, 0.0024, 6, (0, 0.0686, height), rot=rearward)
        add_part(mesh, colors, head, FASTENER)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--chamfered-housing", action="store_true")
    variant.add_argument("--eased-plinth", action="store_true")
    variant.add_argument("--lens-gasket", action="store_true")
    variant.add_argument("--aperture-hood", action="store_true")
    variant.add_argument("--sloped-crown", action="store_true")
    variant.add_argument("--eased-casing", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    sloped_crown = args.sloped_crown or args.eased_casing
    add_housing(mesh, colors,
                chamfer=0.005 if args.chamfered_housing or args.eased_plinth or args.eased_casing else 0,
                lens_gasket=args.lens_gasket,
                aperture_hood=args.aperture_hood or sloped_crown,
                sloped_crown=sloped_crown)
    footing = make_box(0.20, 0.22, 0.08, (0, 0, -0.03))
    suffix = "-chamfered-housing" if args.chamfered_housing else ""
    if args.lens_gasket:
        suffix = "-lens-gasket"
    if args.aperture_hood:
        suffix = "-aperture-hood"
    if args.sloped_crown:
        suffix = "-sloped-crown"
    if args.eased_casing:
        suffix = "-eased-casing"
    if args.eased_plinth:
        # Break the exposed top arris while keeping the mounting seat level.
        top_edges = [edge for edge in footing.edges
                     if all(vertex.co.z > 0 for vertex in edge.verts)]
        bmesh.ops.bevel(footing, geom=top_edges, offset=0.006, segments=1,
                        affect='EDGES')
        suffix = "-eased-plinth"
    add_part(mesh, colors, footing, (0.37, 0.36, 0.34))
    finalize_and_export(f"seoul-stream-path-light-illustrative{suffix}.glb", mesh, colors,
                        roughness=0.68, metallic=0.05, illustrative=True)


if __name__ == "__main__":
    main()
