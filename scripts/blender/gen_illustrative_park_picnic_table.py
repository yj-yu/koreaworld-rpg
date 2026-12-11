"""Export an unplaced, original park picnic table in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_picnic_table.py
Pass -- --baseline /tmp/picnic-baseline.glb to export the solid-board blockout.
Pass -- --braced to export the unplaced diagonal-brace variant.
Pass -- --slat-fasteners to export the unplaced fastener variant.
Pass -- --foot-anchors to export the unplaced surface-mount variant.
Pass -- --clipped-foot-plates to export the anchored variant with clipped plate corners.
Pass -- --rounded-seat-edges to export the unplaced rounded seat variant.
Pass -- --rounded-tabletop-edges to export the unplaced rounded tabletop variant.
Pass -- --tube-end-plugs to export the unplaced recessed crossmember plug variant.
Pass -- --seat-gussets to export the unplaced seat crossmember gusset variant.
Pass -- --continuous-uprights to export the unplaced continuous steel post variant.
Pass -- --satin-frame to export the unplaced satin-painted steel finish variant.
Pass -- --tabletop-cleat to export the unplaced cross-grain tabletop cleat variant.
"""
import argparse
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-park-picnic-table-illustrative.glb"
BRACED_FILENAME = "seoul-park-picnic-table-illustrative-diagonal-braces.glb"
FASTENED_FILENAME = "seoul-park-picnic-table-illustrative-slat-fasteners.glb"
ANCHORED_FILENAME = "seoul-park-picnic-table-illustrative-foot-anchors.glb"
CLIPPED_PLATES_FILENAME = "seoul-park-picnic-table-illustrative-clipped-foot-plates.glb"
ROUNDED_FILENAME = "seoul-park-picnic-table-illustrative-rounded-seat-edges.glb"
ROUNDED_TABLETOP_FILENAME = "seoul-park-picnic-table-illustrative-rounded-tabletop-edges.glb"
PLUGGED_FILENAME = "seoul-park-picnic-table-illustrative-tube-end-plugs.glb"
GUSSET_FILENAME = "seoul-park-picnic-table-illustrative-seat-gussets.glb"
UPRIGHT_FILENAME = "seoul-park-picnic-table-illustrative-continuous-uprights.glb"
SATIN_FRAME_FILENAME = "seoul-park-picnic-table-illustrative-satin-frame.glb"
CLEAT_FILENAME = "seoul-park-picnic-table-illustrative-tabletop-cleat.glb"
FRAME = (0.25, 0.29, 0.27)
TIMBER = (0.59, 0.40, 0.25)
SLAT_COLORS = (TIMBER, (0.62, 0.43, 0.28), (0.56, 0.38, 0.24))
FASTENER = (0.54, 0.55, 0.53)
END_PLUG = (0.12, 0.13, 0.12)


def build(filename, baseline, braced=False, slat_fasteners=False, foot_anchors=False,
          rounded_seat_edges=False, rounded_tabletop_edges=False, tube_end_plugs=False,
          seat_gussets=False, continuous_uprights=False, clipped_foot_plates=False,
          satin_frame=False, tabletop_cleat=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    support_x = (-0.62, 0.62)

    def box(size, center, color, bevel=0, segments=1, smooth_bevel=False):
        part = make_box(*size, center)
        if bevel:
            bevel_faces = bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                                         segments=segments, affect="EDGES")["faces"]
        if smooth_bevel:
            # Smooth the curved bands while keeping the broad timber faces flat.
            curved_faces = set(bevel_faces)
            smooth_flags = [face in curved_faces for face in part.faces]
            first_face = len(mesh.faces)
        add_part(mesh, colors, part, color)
        if smooth_bevel:
            mesh.faces.ensure_lookup_table()
            for index, smooth in enumerate(smooth_flags, first_face):
                mesh.faces[index].smooth = smooth

    def boards(center_y, width, height, count, rounded_slats=()):
        thickness = 0.042
        if baseline:
            box((1.72, width, thickness), (0, center_y, height - thickness / 2), TIMBER)
            return
        gap = 0.009
        slat_width = (width - (count - 1) * gap) / count
        first = center_y - (width - slat_width) / 2
        for index in range(count):
            y = first + index * (slat_width + gap)
            # Ease the exposed boards while retaining the drainage gaps.
            rounded = index in rounded_slats
            box((1.72, slat_width, thickness), (0, y, height - thickness / 2),
                SLAT_COLORS[index % len(SLAT_COLORS)], bevel=0.008 if rounded else 0.003,
                segments=3 if rounded else 1, smooth_bevel=rounded and rounded_seat_edges)
            if slat_fasteners:
                for x in support_x:
                    # Bury the lower rim in the board. Only the exposed head is modeled.
                    head = make_cyl(0.008, 0.0045, 0.003, 8,
                                    (x, y, height + 0.001), cap_bot=False)
                    add_part(mesh, colors, head, FASTENER)

    def plugged_crossmember(x):
        rail = make_box(0.060, 1.43, 0.052, (x, 0, 0.373))
        rail.normal_update()
        ends = [face for face in rail.faces if abs(face.normal.y) > 0.9]
        # Inset both end faces and recess them behind the original tube ends.
        # Separate the plug faces at the color boundary for the vertex-color bake.
        bmesh.ops.inset_individual(rail, faces=ends, thickness=0.004, depth=0.0)
        plugs = bmesh.new()
        for face in ends:
            setback = 0.004 if face.calc_center_median().y > 0 else -0.004
            for vertex in face.verts:
                vertex.co.y -= setback
            plugs.faces.new([plugs.verts.new(vertex.co) for vertex in face.verts])
        bmesh.ops.delete(rail, geom=ends, context="FACES_ONLY")
        add_part(mesh, colors, rail, FRAME)
        add_part(mesh, colors, plugs, END_PLUG)

    def seat_gusset(x, side):
        # Seat the top and inner edges inside the crossmember and leg.
        # Clip the two exposed tips to suggest a fabricated steel plate.
        profile = ((0.284, 0.234), (0.296, 0.234), (0.519, 0.336),
                   (0.529, 0.351), (0.284, 0.351))
        part = bmesh.new()
        left, right = [
            [part.verts.new((face_x, side * y, z)) for y, z in profile]
            for face_x in (x - 0.006, x + 0.006)
        ]
        part.faces.new(tuple(reversed(left)))
        part.faces.new(right)
        for index in range(len(profile)):
            following = (index + 1) % len(profile)
            part.faces.new((left[index], left[following], right[following], right[index]))
        bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
        add_part(mesh, colors, part, FRAME)

    # Two steel frames support the table and span both fixed benches.
    for x in support_x:
        if tube_end_plugs:
            plugged_crossmember(x)
        else:
            box((0.060, 1.43, 0.052), (x, 0, 0.373), FRAME)
        box((0.072, 0.61, 0.051), (x, 0, 0.691), FRAME)
        for side in (-1, 1):
            plate = make_box(0.115, 0.120, 0.010, (x, side * 0.260, 0.005))
            if clipped_foot_plates:
                # Clip the four plan corners while retaining flat bearing faces.
                corners = [edge for edge in plate.edges
                           if abs(edge.verts[0].co.z - edge.verts[1].co.z) > 0.009]
                bmesh.ops.bevel(plate, geom=corners, offset=0.008,
                                segments=1, affect="EDGES")
            add_part(mesh, colors, plate, FRAME)
            if foot_anchors or clipped_foot_plates:
                for offset in (-0.043, 0.043):
                    y = side * 0.260 + offset
                    # Sink the hidden ends into the plate and washer.
                    washer = make_cyl(0.011, 0.011, 0.003, 8,
                                      (x, y, 0.0105), cap_bot=False)
                    head = make_cyl(0.0075, 0.0075, 0.007, 6,
                                    (x, y, 0.0145), cap_bot=False)
                    add_part(mesh, colors, washer, FASTENER)
                    add_part(mesh, colors, head, FASTENER)
            if continuous_uprights:
                # Span from inside the foot plate to inside the tabletop rail.
                # A single post removes the coplanar overlap at seat height.
                bottom, top = 0.0075, 0.6785
                box((0.055, 0.055, top - bottom),
                    (x, side * 0.260, (top + bottom) / 2), FRAME, bevel=0.0015)
            else:
                box((0.055, 0.055, 0.413), (x, side * 0.260, 0.214), FRAME)
            if seat_gussets:
                seat_gusset(x, side)
            if not continuous_uprights:
                box((0.055, 0.055, 0.281), (x, side * 0.260, 0.538), FRAME)
            box((0.072, 0.272, 0.045), (x, side * 0.595, 0.421), FRAME)
    box((1.24, 0.056, 0.054), (0, 0, 0.666), FRAME)

    if braced:
        # Seat each end inside a rail, joining the bench crossmember to the
        # longitudinal tabletop rail without protruding into the seating area.
        for side in (-1, 1):
            lower = Vector((side * 0.614, 0, 0.373))
            upper = Vector((side * 0.080, 0, 0.667))
            span = upper - lower
            rotation = span.to_track_quat("Z", "Y").to_matrix()
            brace = make_box(0.036, 0.036, span.length, (lower + upper) / 2, rotation)
            add_part(mesh, colors, brace, FRAME)

    boards(0, 0.72, 0.755, 5, rounded_slats=(0, 4) if rounded_tabletop_edges else ())
    if tabletop_cleat:
        # Cross all five slats with a 40 mm setback from each tabletop edge.
        # Seat the cleat 1 mm into the boards and 3 mm into the steel spine.
        box((0.065, 0.640, 0.024), (0, 0, 0.702), TIMBER, bevel=0.0015)
    boards(-0.595, 0.30, 0.483, 2, rounded_slats=(0,) if rounded_seat_edges else ())
    boards(0.595, 0.30, 0.483, 2, rounded_slats=(1,) if rounded_seat_edges else ())

    # The opaque paint has a satin dielectric response over the steel substrate.
    finishes = (("SatinPaintedSteel", (FRAME,), 0.38, 0.0),) if satin_frame else ()
    finalize_and_export(filename, mesh, colors, roughness=0.76,
                        metallic=0.0, illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--baseline", type=Path, help="Export the blockout to this GLB path")
    variant.add_argument("--braced", action="store_true", help="Export diagonal-brace variant")
    variant.add_argument("--slat-fasteners", action="store_true", help="Export slat fastener variant")
    variant.add_argument("--foot-anchors", action="store_true", help="Export surface-mount variant")
    variant.add_argument("--clipped-foot-plates", action="store_true",
                         help="Export anchored plates with clipped plan corners")
    variant.add_argument("--rounded-seat-edges", action="store_true",
                         help="Export rounded outer bench slats")
    variant.add_argument("--rounded-tabletop-edges", action="store_true",
                         help="Export rounded outer tabletop slats")
    variant.add_argument("--tube-end-plugs", action="store_true",
                         help="Export recessed plugs at both ends of the bench crossmembers")
    variant.add_argument("--seat-gussets", action="store_true",
                         help="Export steel gussets under the seat crossmembers")
    variant.add_argument("--continuous-uprights", action="store_true",
                         help="Export four continuous steel posts with eased corners")
    variant.add_argument("--satin-frame", action="store_true",
                         help="Give the painted steel frame a separate satin finish")
    variant.add_argument("--tabletop-cleat", action="store_true",
                         help="Tie the five tabletop slats together from below")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    filename = str(args.baseline.resolve()) if args.baseline else FILENAME
    if args.braced:
        filename = BRACED_FILENAME
    elif args.slat_fasteners:
        filename = FASTENED_FILENAME
    elif args.foot_anchors:
        filename = ANCHORED_FILENAME
    elif args.clipped_foot_plates:
        filename = CLIPPED_PLATES_FILENAME
    elif args.rounded_seat_edges:
        filename = ROUNDED_FILENAME
    elif args.rounded_tabletop_edges:
        filename = ROUNDED_TABLETOP_FILENAME
    elif args.tube_end_plugs:
        filename = PLUGGED_FILENAME
    elif args.seat_gussets:
        filename = GUSSET_FILENAME
    elif args.continuous_uprights:
        filename = UPRIGHT_FILENAME
    elif args.satin_frame:
        filename = SATIN_FRAME_FILENAME
    elif args.tabletop_cleat:
        filename = CLEAT_FILENAME
    build(filename, baseline=args.baseline is not None, braced=args.braced,
          slat_fasteners=args.slat_fasteners, foot_anchors=args.foot_anchors,
          rounded_seat_edges=args.rounded_seat_edges,
          rounded_tabletop_edges=args.rounded_tabletop_edges, tube_end_plugs=args.tube_end_plugs,
          seat_gussets=args.seat_gussets, continuous_uprights=args.continuous_uprights,
          clipped_foot_plates=args.clipped_foot_plates, satin_frame=args.satin_frame,
          tabletop_cleat=args.tabletop_cleat)
