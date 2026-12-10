"""Generate an illustrative, unplaced Seoul park seat block.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_seat_block.py
Append `-- --recessed-footings` to export the separate footing variant.
Append `-- --rounded-seat-edges` to export the footing variant with rounded outer boards.
Append `-- --tapered-supports` to export the rounded-seat variant with tapered cast supports.
Append `-- --oiled-slats` to export the tapered variant with a satin timber finish.
Append `-- --low-sheen-slats` to export the same seat with a broader timber highlight.
Append `-- --rounded-supports` to export the low-sheen seat with rounded cast edges.
Append `-- --rounded-center-slat` to match the center slat to the rounded outer slats.
"""
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-park-seat-block-illustrative.glb"
FOOTING_VARIANT = "seoul-park-seat-block-illustrative-recessed-footings.glb"
ROUNDED_VARIANT = "seoul-park-seat-block-illustrative-rounded-seat-edges.glb"
TAPERED_VARIANT = "seoul-park-seat-block-illustrative-tapered-supports.glb"
OILED_VARIANT = "seoul-park-seat-block-illustrative-oiled-slats.glb"
LOW_SHEEN_VARIANT = "seoul-park-seat-block-illustrative-low-sheen-slats.glb"
ROUNDED_SUPPORTS_VARIANT = "seoul-park-seat-block-illustrative-rounded-supports.glb"
ROUNDED_CENTER_SLAT_VARIANT = "seoul-park-seat-block-illustrative-rounded-center-slat.glb"
STONE = (0.57, 0.55, 0.52)
FOOTING = (0.37, 0.36, 0.34)
FASTENER = (0.30, 0.29, 0.27)
TIMBER = ((0.51, 0.33, 0.20), (0.55, 0.37, 0.23), (0.52, 0.34, 0.21))
TIMBER_ENDS = tuple(tuple(channel * 0.82 for channel in color) for color in TIMBER)


def add_chamfered_box(mesh, colors, dimensions, center, color, chamfer, *,
                      top_inset=0, segments=1):
    part = make_box(*dimensions, center)
    if top_inset:
        # Pull the upper X corners in before beveling so the chamfers follow the casting.
        for vertex in part.verts:
            if vertex.co.z > center[2]:
                vertex.co.x += -top_inset if vertex.co.x > center[0] else top_inset
    bmesh.ops.bevel(part, geom=list(part.edges), offset=chamfer, segments=segments,
                   profile=0.5, affect="EDGES")
    add_part(mesh, colors, part, color)


def make_rounded_board(y):
    """Loft a rounded rectangle with a small chamfer at each cut end."""
    part = bmesh.new()
    radius = 0.009
    rings = []
    for x, inset in ((-0.8, 0.005), (-0.795, 0), (0.795, 0), (0.8, 0.005)):
        ring = []
        for quadrant, (side, top) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for step in range(4):
                angle = (quadrant + step / 3) * pi / 2
                ring.append(part.verts.new((
                    x,
                    y + side * (0.071 - radius) + (radius - inset) * cos(angle),
                    0.4405 + top * (0.0195 - radius) + (radius - inset) * sin(angle),
                )))
        rings.append(ring)
    part.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            part.faces.new((lower[index], lower[following], upper[following], upper[index]))
    part.faces.new(rings[-1])
    return part


def make_socket_head(x, y, seat_top):
    head = bmesh.new()
    def ring(sides, radius, height):
        angles = (tau * index / sides for index in range(sides))
        return [head.verts.new((x + cos(angle) * radius, y + sin(angle) * radius,
                                seat_top + height)) for angle in angles]

    base = ring(12, 0.009, -0.001)
    rim = ring(12, 0.007, 0.002)
    socket = ring(6, 0.0034, 0.002)
    floor = ring(6, 0.0034, 0.0003)
    for index in range(12):
        neighbor = (index + 1) % 12
        head.faces.new((base[index], base[neighbor], rim[neighbor], rim[index]))
    for index in range(6):
        neighbor = (index + 1) % 6
        head.faces.new((rim[2 * index], rim[2 * index + 1], rim[2 * neighbor],
                        socket[neighbor], socket[index]))
        head.faces.new((socket[index], socket[neighbor], floor[neighbor], floor[index]))
    head.faces.new(floor)
    return head


def main(recessed_footings=False, rounded_seat_edges=False, tapered_supports=False,
         oiled_slats=False, low_sheen_slats=False, rounded_supports=False,
         rounded_center_slat=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    support_x = (-0.54, 0.54)
    # Two cast stone supports leave an open bay below the seat.
    for x in support_x:
        if recessed_footings:
            # A darker mortar bed meets grade. The stone overhang forms a
            # shallow reveal that reads even with light directed at the front.
            add_chamfered_box(mesh, colors, (0.256, 0.356, 0.018), (x, 0, 0.009),
                              FOOTING, 0.002)
            add_chamfered_box(mesh, colors, (0.28, 0.38, 0.391), (x, 0, 0.2115),
                              STONE, 0.008, top_inset=0.03 if tapered_supports else 0,
                              segments=3 if rounded_supports else 1)
        else:
            add_chamfered_box(mesh, colors, (0.28, 0.38, 0.407), (x, 0, 0.2035),
                              STONE, 0.016)
    # Recessed steel rails catch each board and leave the drainage slots open.
    for x in support_x:
        add_part(mesh, colors, make_box(0.19, 0.419, 0.016, (x, 0, 0.414)),
                 (0.24, 0.24, 0.23))
    for y, color, end_color in zip((-0.153, 0, 0.153), TIMBER, TIMBER_ENDS):
        first_vertex = len(mesh.verts)
        # Ease the exposed contact edges while retaining flat bearing faces
        # over the rails and clearance around the fastener sockets.
        rounded = rounded_seat_edges and (y != 0 or rounded_center_slat)
        if rounded:
            add_part(mesh, colors, make_rounded_board(y), color)
        else:
            add_chamfered_box(mesh, colors, (1.6, 0.142, 0.039), (0, y, 0.4405),
                              color, 0.005)
        if recessed_footings:
            # Darken the cut faces. The existing chamfer blends into the long faces.
            mesh.verts.ensure_lookup_table()
            for index in range(first_vertex, len(mesh.verts)):
                vertex = mesh.verts[index]
                if abs(vertex.co.x) > 0.799:
                    colors[vertex] = end_color
            # The base is buried in the board and the socket floor clears it.
            for x in support_x:
                add_part(mesh, colors, make_socket_head(x, y, 0.46), FASTENER)
    filename = FOOTING_VARIANT if recessed_footings else FILENAME
    if rounded_seat_edges:
        filename = ROUNDED_VARIANT
    if tapered_supports:
        filename = TAPERED_VARIANT
    finishes = ()
    if oiled_slats or low_sheen_slats:
        filename = LOW_SHEEN_VARIANT if low_sheen_slats else OILED_VARIANT
        timber_roughness = 0.67 if low_sheen_slats else 0.47
        # Include end-grain tints so chamfers and cut ends share the slat finish.
        finishes = (("OiledTimber", TIMBER + TIMBER_ENDS, timber_roughness, 0.0),)
    if rounded_supports:
        filename = ROUNDED_SUPPORTS_VARIANT
    if rounded_center_slat:
        filename = ROUNDED_CENTER_SLAT_VARIANT
    finalize_and_export(filename, mesh, colors, roughness=0.83, metallic=0.0,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    options = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if options not in ([], ["--recessed-footings"], ["--rounded-seat-edges"],
                       ["--tapered-supports"], ["--oiled-slats"], ["--low-sheen-slats"],
                       ["--rounded-supports"], ["--rounded-center-slat"]):
        raise SystemExit("Expected --recessed-footings, --rounded-seat-edges, "
                         "--tapered-supports, --oiled-slats, --low-sheen-slats, "
                         "--rounded-supports, --rounded-center-slat, or no options")
    oiled_slats = options == ["--oiled-slats"]
    rounded_center_slat = options == ["--rounded-center-slat"]
    rounded_supports = options == ["--rounded-supports"] or rounded_center_slat
    low_sheen_slats = options == ["--low-sheen-slats"] or rounded_supports
    tapered_supports = options == ["--tapered-supports"] or oiled_slats or low_sheen_slats
    main(recessed_footings=bool(options),
         rounded_seat_edges=options == ["--rounded-seat-edges"] or tapered_supports,
         tapered_supports=tapered_supports,
         oiled_slats=oiled_slats, low_sheen_slats=low_sheen_slats,
         rounded_supports=rounded_supports, rounded_center_slat=rounded_center_slat)
