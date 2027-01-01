"""Generate a static, unplaced illustrative Seoul park court scoreboard.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_scoreboard.py
Append -- --threaded-cards to export the separate variant with pierced card tops.
Append -- --wind-retainers to export the threaded variant with lower retaining tabs.
Append -- --threaded-retainers to pair the retaining tabs with the longer hinge loops.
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

FILENAME = "park-scoreboard-illustrative.glb"
THREADED_FILENAME = "park-scoreboard-illustrative-threaded-cards.glb"
RETAINER_FILENAME = "park-scoreboard-illustrative-wind-retainers.glb"
THREADED_RETAINER_FILENAME = "park-scoreboard-illustrative-threaded-retainers.glb"
FRAME = (0.23, 0.27, 0.27)
HARDWARE = (0.56, 0.59, 0.60)
PIVOT_Y = -0.052
PIVOT_Z = 1.257
ROTATE_TO_X = Matrix.Rotation(math.pi / 2, 3, "Y")
RING_OFFSETS = (-0.075, 0.075)


def hinge_loop(x, *, threaded):
    """Build a small wire loop with a clear bore about the horizontal shaft."""
    loop = bmesh.new()
    rings = []
    steps, major_radius, center_z = (12, 0.021, PIVOT_Z - 0.008) if threaded else (
        8, 0.015, PIVOT_Z)
    for step in range(steps):
        angle = math.tau * step / steps
        ring = []
        for side in range(4):
            section_angle = math.tau * side / 4
            radius = major_radius + 0.003 * math.cos(section_angle)
            ring.append(loop.verts.new((
                x + 0.003 * math.sin(section_angle),
                PIVOT_Y + radius * math.cos(angle),
                center_z + radius * math.sin(angle),
            )))
        rings.append(ring)
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for side in range(4):
            following = (side + 1) % 4
            loop.faces.new((first[side], first[following], second[following], second[side]))
    bmesh.ops.recalc_face_normals(loop, faces=list(loop.faces))
    return loop


def pierced_card(x):
    """Build a solid leaf with two through-slots for the lower ring arcs."""
    card = bmesh.new()
    half_width = 0.1275
    half_slot = 0.005
    columns = [-half_width]
    for offset in RING_OFFSETS:
        columns.extend((offset - half_slot, offset + half_slot))
    columns.append(half_width)
    rows = (1.0035, 1.224, 1.247, 1.251)
    front, back = (
        [[card.verts.new((x + dx, y, z)) for dx in columns] for z in rows]
        for y in (-0.069, -0.061)
    )
    for row in range(len(rows) - 1):
        for col in range(len(columns) - 1):
            if row == 1 and col in (1, 3):
                continue
            for side in (front, back):
                card.faces.new((side[row][col], side[row][col + 1],
                                side[row + 1][col + 1], side[row + 1][col]))

    # Skin only the perimeter edges of the two faces, including the slot walls.
    rear_by_front = {a: b for a_row, b_row in zip(front, back) for a, b in zip(a_row, b_row)}
    boundaries = [
        tuple(edge.verts) for edge in card.edges
        if edge.is_boundary and all(vertex in rear_by_front for vertex in edge.verts)
    ]
    for a, b in boundaries:
        card.faces.new((a, b, rear_by_front[b], rear_by_front[a]))
    bmesh.ops.recalc_face_normals(card, faces=list(card.faces))
    return card


def zero_glyph(x):
    """Make a chamfered, single-sided zero for the front face of a card."""
    glyph = bmesh.new()

    def outline(half_width, half_height, corner):
        w, h, c = half_width, half_height, corner
        return [glyph.verts.new((x + dx, -0.0695, 1.101 + dz))
                for dx, dz in ((-w + c, -h), (w - c, -h), (w, -h + c), (w, h - c),
                               (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c))]

    outer = outline(0.049, 0.087, 0.014)
    inner = outline(0.027, 0.065, 0.008)
    for i in range(8):
        j = (i + 1) % 8
        glyph.faces.new((outer[i], outer[j], inner[j], inner[i]))
    return glyph


def add_wind_retainer(mesh, colors, x):
    """Seat a turn tab in front of the card with a small running clearance."""
    pivot_z = 0.980
    rotate_to_y = Matrix.Rotation(math.pi / 2, 3, "X")
    add_part(mesh, colors, make_cyl(0.011, 0.011, 0.058, 8,
                                    (x, -0.045, pivot_z), rotate_to_y), FRAME)
    # The back of the tab is 4 mm in front of the card face.
    tab = make_box(0.025, 0.007, 0.064, (x, -0.0765, 0.999))
    bmesh.ops.bevel(tab, geom=list(tab.edges), offset=0.002, segments=1,
                   affect="EDGES")
    add_part(mesh, colors, tab, FRAME)
    add_part(mesh, colors, make_cyl(0.007, 0.007, 0.004, 8,
                                    (x, -0.081, pivot_z), rotate_to_y), HARDWARE)


def main(threaded=False, wind_retainers=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, position, color=FRAME):
        add_part(mesh, colors, make_box(*size, position), color)

    box((0.29, 0.27, 0.014), (0, 0, 0.007))
    box((0.065, 0.065, 0.986), (0, 0, 0.506))
    box((0.64, 0.034, 0.35), (0, 0, 1.125))
    for x in (-0.105, 0.105):
        for y in (-0.095, 0.095):
            add_part(mesh, colors, make_cyl(0.012, 0.012, 0.010, 6, (x, y, 0.018)), HARDWARE)

    for x in (-0.292, 0, 0.292):
        box((0.025, 0.058, 0.024), (x, -0.031, PIVOT_Z))
    add_part(mesh, colors,
             make_cyl(0.006, 0.006, 0.60, 8, (0, PIVOT_Y, PIVOT_Z), ROTATE_TO_X),
             HARDWARE)

    for x, color in ((-0.151, (0.19, 0.37, 0.55)), (0.151, (0.64, 0.30, 0.22))):
        # The backing leaf peeks out under the face card and bridges to the backboard.
        box((0.265, 0.026, 0.229), (x, -0.029, 1.110), (0.32, 0.34, 0.33))
        if threaded or wind_retainers:
            add_part(mesh, colors, pierced_card(x), color)
        else:
            box((0.255, 0.008, 0.241), (x, -0.065, 1.124), color)
        for offset in RING_OFFSETS:
            add_part(mesh, colors, hinge_loop(x + offset, threaded=threaded), HARDWARE)
        add_part(mesh, colors, zero_glyph(x), (0.94, 0.93, 0.85))
        if wind_retainers:
            # Keep the tab beside the number so it leaves the glyph clear.
            add_wind_retainer(mesh, colors, x + math.copysign(0.083, x))

    filename = THREADED_FILENAME if threaded else FILENAME
    if wind_retainers:
        filename = THREADED_RETAINER_FILENAME if threaded else RETAINER_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.72, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--threaded-cards", action="store_true")
    variants.add_argument("--wind-retainers", action="store_true")
    variants.add_argument("--threaded-retainers", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(threaded=args.threaded_cards or args.threaded_retainers,
         wind_retainers=args.wind_retainers or args.threaded_retainers)
