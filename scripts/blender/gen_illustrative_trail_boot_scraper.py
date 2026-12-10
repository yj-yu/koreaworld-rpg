"""Generate an original, unplaced trail boot scraper. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_boot_scraper.py
Append `-- --replaceable-brush` to export the bolted brush-block variant.
Append `-- --splayed-bristles` to export the standalone detailed variant.
Append `-- --surface-finishes` to export that variant with separate metal and matte surfaces.
Append `-- --anchor-washers` to export the surface-finish variant with seated washers.
Append `-- --chamfered-cheeks` to ease the upper edges of both side supports.
Append `-- --worn-ridges` to add sole-contact wear to the three scraper bars.
"""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "trail-boot-scraper-illustrative.glb"
REPLACEABLE_BRUSH_FILENAME = "trail-boot-scraper-illustrative-replaceable-brush.glb"
SPLAYED_BRISTLES_FILENAME = "trail-boot-scraper-illustrative-splayed-bristles.glb"
SURFACE_FINISHES_FILENAME = "trail-boot-scraper-illustrative-surface-finishes.glb"


ANCHOR_WASHERS_FILENAME = "trail-boot-scraper-illustrative-anchor-washers.glb"
CHAMFERED_CHEEKS_FILENAME = "trail-boot-scraper-illustrative-chamfered-cheeks.glb"
WORN_RIDGES_FILENAME = "trail-boot-scraper-illustrative-worn-ridges.glb"


def main(*, replaceable_brush=False, splayed_bristles=False, surface_finishes=False,
         anchor_washers=False, chamfered_cheeks=False, worn_ridges=False):
    chamfered_cheeks = chamfered_cheeks or worn_ridges
    anchor_washers = anchor_washers or chamfered_cheeks
    surface_finishes = surface_finishes or anchor_washers
    splayed_bristles = splayed_bristles or surface_finishes
    replaceable_brush = replaceable_brush or splayed_bristles
    clear_scene()
    mesh, colors = bmesh.new(), {}
    painted_steel = (0.27, 0.34, 0.29)
    galvanized_steel = (0.48, 0.50, 0.48)
    anchor_steel = (0.40, 0.42, 0.40)
    brush_wood = (0.51, 0.36, 0.23)
    bristle_colors = ((0.26, 0.21, 0.15), (0.31, 0.25, 0.17))

    for x in (-0.24, 0.24):
        # Continuous base feet support the short cheeks and expose the anchors.
        foot = make_box(0.06, 0.32, 0.012, (x, 0, 0.006))
        # Break the exposed upper edges while keeping the underside flat at grade.
        rim = [edge for edge in foot.edges if all(vertex.co.z > 0.011 for vertex in edge.verts)]
        bmesh.ops.bevel(foot, geom=rim, offset=0.003, segments=1, affect="EDGES")
        add_part(mesh, colors, foot, painted_steel)
        cheek = make_box(0.032, 0.242, 0.068, (x, 0, 0.045))
        if chamfered_cheeks:
            # Break the exposed top perimeter while retaining the flat mounting face.
            rim = [edge for edge in cheek.edges if all(vertex.co.z > 0.078 for vertex in edge.verts)]
            bmesh.ops.bevel(cheek, geom=rim, offset=0.004, segments=1, affect="EDGES")
        add_part(mesh, colors, cheek, painted_steel)
        for y in (-0.139, 0.139):
            head_center = 0.015
            if anchor_washers:
                # The washer seats on the foot and leaves a rim around the hex head.
                washer = make_cyl(0.015, 0.014, 0.003, 12, (x, y, 0.0135),
                                  cap_bot=False)
                add_part(mesh, colors, washer, galvanized_steel)
                head_center = 0.019
            head = make_cyl(0.010, 0.009, 0.008, 6, (x, y, head_center), cap_bot=False)
            add_part(mesh, colors, head, anchor_steel)

    # Square stock turned on edge forms three ridges with open drainage gaps.
    bar_angle = Matrix.Rotation(math.pi / 4, 3, "X")
    for y in (-0.093, -0.031, 0.031):
        bar = make_box(0.472, 0.024, 0.024, (0, y, 0.073), bar_angle)
        # Break the sharp crest where a boot sole bears on the bar.
        crest = max(bar.edges, key=lambda edge: sum(vertex.co.z for vertex in edge.verts))
        bmesh.ops.bevel(bar, geom=[crest], offset=0.004, segments=1, affect="EDGES")
        add_part(mesh, colors, bar, galvanized_steel)
    if worn_ridges:
        # The three bar crests sit above the cheeks. Brighten their contact
        # surfaces and let the vertex tint fade down the sloping flanks.
        for vertex in mesh.verts:
            if vertex.co.z > 0.085:
                colors[vertex] = (0.63, 0.64, 0.62)

    # The rear carrier seats into both cheeks. Staggered bristle bundles
    # leave small gaps between the tips so the strip reads as a brush.
    carrier_height = 0.009 if replaceable_brush else 0.013
    add_part(mesh, colors, make_box(0.472, 0.042, carrier_height,
                                   (0, 0.093, 0.043 + carrier_height / 2)),
             galvanized_steel)
    tuft_rows = ((0.084, 15), (0.102, 14))
    if replaceable_brush:
        # Seat a separate timber block on the steel carrier. Exposed end tabs
        # leave room for a tool to reach both bolts above the bristle roots.
        block = make_box(0.440, 0.037, 0.010, (0, 0.093, 0.052))
        bmesh.ops.bevel(block, geom=list(block.edges), offset=0.0015,
                       segments=1, affect="EDGES")
        add_part(mesh, colors, block, brush_wood)
        for x in (-0.207, 0.207):
            head = make_cyl(0.006, 0.007, 0.005, 6, (x, 0.093, 0.059),
                            cap_bot=False)
            add_part(mesh, colors, head, anchor_steel)
        tuft_rows = ((0.084, 13), (0.102, 12))

    for row_y, count in tuft_rows:
        for index in range(count):
            x = (index - (count - 1) / 2) * 0.030
            height = (0.028, 0.031, 0.029)[index % 3]
            color = bristle_colors[index % 2]
            if splayed_bristles:
                # Paired tapered bundles leave a split at the tips while
                # their roots remain seated just below the timber surface.
                for side in (-1, 1):
                    bundle_height = height - (0.003 if side == 1 else 0)
                    tuft = make_cyl(0.0045, 0.0032, bundle_height, 4,
                                    (x + side * 0.004, row_y, 0.056 + bundle_height / 2),
                                    cap_bot=False)
                    for vertex in tuft.verts:
                        if vertex.co.z > 0.056 + bundle_height / 2:
                            vertex.co.x += side * 0.004
                            vertex.co.y += -0.002 if row_y < 0.093 else 0.002
                    add_part(mesh, colors, tuft, color)
            else:
                tuft = make_cyl(0.008, 0.0115, height, 5, (x, row_y, 0.055 + height / 2),
                                cap_bot=False)
                add_part(mesh, colors, tuft, color)

    filename = REPLACEABLE_BRUSH_FILENAME if replaceable_brush else FILENAME
    if splayed_bristles:
        filename = SPLAYED_BRISTLES_FILENAME
    if surface_finishes:
        if worn_ridges:
            filename = WORN_RIDGES_FILENAME
        elif chamfered_cheeks:
            filename = CHAMFERED_CHEEKS_FILENAME
        elif anchor_washers:
            filename = ANCHOR_WASHERS_FILENAME
        else:
            filename = SURFACE_FINISHES_FILENAME
        finalize_and_export(
            filename, mesh, colors,
            roughness=0.55, metallic=0.65, illustrative=True,
            finishes=(("Matte paint, wood and bristles",
                       (painted_steel, brush_wood, *bristle_colors), 0.84, 0.0),),
        )
        return
    finalize_and_export(filename, mesh, colors,
                        roughness=0.65, metallic=0.25, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--replaceable-brush", action="store_true")
    variants.add_argument("--splayed-bristles", action="store_true")
    variants.add_argument("--surface-finishes", action="store_true")
    variants.add_argument("--anchor-washers", action="store_true")
    variants.add_argument("--chamfered-cheeks", action="store_true")
    variants.add_argument("--worn-ridges", action="store_true")
    script_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(script_args)
    main(replaceable_brush=args.replaceable_brush, splayed_bristles=args.splayed_bristles,
         surface_finishes=args.surface_finishes, anchor_washers=args.anchor_washers,
         chamfered_cheeks=args.chamfered_cheeks, worn_ridges=args.worn_ridges)
