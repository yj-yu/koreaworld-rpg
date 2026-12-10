"""Generate an original, unplaced Seoul park table tennis prop (ISC).

Pass `-- --perforated` for the steel-divider variant or
`-- --eased-deck` for the eased slab or `-- --satin-steel` for the eased slab
with separate mineral and metal finishes. Pass `-- --rounded-net-rail`
for the satin-steel table with a rounded divider cap.
Pass `-- --tapered-brackets` for the rounded-rail table with tapered post brackets.
"""
from argparse import ArgumentParser
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "park-table-tennis-illustrative.glb"
PERFORATED_FILENAME = "park-table-tennis-illustrative-perforated-divider.glb"
EASED_DECK_FILENAME = "park-table-tennis-illustrative-eased-deck.glb"
SATIN_STEEL_FILENAME = "park-table-tennis-illustrative-satin-steel.glb"
ROUNDED_RAIL_FILENAME = "park-table-tennis-illustrative-rounded-net-rail.glb"
TAPERED_BRACKETS_FILENAME = "park-table-tennis-illustrative-tapered-brackets.glb"
LENGTH, WIDTH, HEIGHT = 2.74, 1.525, 0.76
NET_HEIGHT = 0.1525
DECK = (0.22, 0.39, 0.41)
LINE = (0.89, 0.90, 0.83)
CONCRETE = (0.53, 0.52, 0.48)
STEEL = (0.25, 0.29, 0.30)
BEARING_PLATE = (0.39, 0.40, 0.38)


def make_eased_slab():
    slab = bmesh.new()
    # Ease the exposed underside while keeping the painted playing surface full size.
    ease = 0.012
    bottom = HEIGHT - 0.08
    rings = []
    for z, inset in ((bottom, ease), (bottom + ease, 0), (HEIGHT, 0)):
        x, y = LENGTH / 2 - inset, WIDTH / 2 - inset
        rings.append([slab.verts.new((u, v, z))
                      for u, v in ((-x, -y), (x, -y), (x, y), (-x, y))])
    slab.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            slab.faces.new((lower[i], lower[j], upper[j], upper[i]))
    return slab


def add_deck(mesh, colors, eased_deck):
    slab = (make_eased_slab() if eased_deck else
            make_box(LENGTH, WIDTH, 0.08, (0, 0, HEIGHT - 0.04), omit="t"))
    add_part(mesh, colors, slab, DECK)

    # The paint is part of the playing surface, with no overlay faces.
    x, y = LENGTH / 2, WIDTH / 2
    length_breaks = (-x, -x + 0.020, x - 0.020, x)
    width_breaks = (-y, -y + 0.020, -0.0015, 0.0015, y - 0.020, y)
    for column, (left, right) in enumerate(zip(length_breaks, length_breaks[1:])):
        for row, (near, far) in enumerate(zip(width_breaks, width_breaks[1:])):
            face = mesh.faces.new([
                mesh.verts.new((u, v, HEIGHT))
                for u, v in ((left, near), (right, near), (right, far), (left, far))
            ])
            color = DECK if column == 1 and row in (1, 3) else LINE
            for vertex in face.verts:
                colors[vertex] = color


def add_pedestal(mesh, colors, x):
    # One cast support with eased edges, a broad foot and a tapered shaft.
    profiles = (
        # Height, half-width, half-depth, corner chamfer (metres).
        (0.000, 0.150, 0.500, 0.025),
        (0.010, 0.160, 0.510, 0.028),
        (0.055, 0.160, 0.510, 0.028),
        (0.085, 0.125, 0.455, 0.022),
        (0.628, 0.104, 0.375, 0.018),
        (0.654, 0.096, 0.367, 0.016),
    )
    rings = []
    for z, w, d, c in profiles:
        outline = (
            (-w + c, -d), (w - c, -d), (w, -d + c), (w, d - c),
            (w - c, d), (-w + c, d), (-w, d - c), (-w, -d + c),
        )
        ring = [mesh.verts.new((x + dx, dy, z)) for dx, dy in outline]
        for vertex in ring:
            colors[vertex] = CONCRETE
        rings.append(ring)

    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))


def make_perforated_panel(span, bottom, top):
    panel = bmesh.new()
    hole_count = 18
    pitch = span / hole_count
    ys = [-span / 2]
    for i in range(hole_count):
        center = (i + 0.5) * pitch - span / 2
        ys.extend((center - 0.036, center + 0.036))
    ys.append(span / 2)
    zs = (bottom, bottom + 0.017, bottom + 0.052, bottom + 0.066,
          bottom + 0.101, top)

    # Leave two rows of open cells, then bridge the sheet edges and hole walls.
    front, back = [
        [[panel.verts.new((x, y, z)) for z in zs] for y in ys]
        for x in (-0.004, 0.004)
    ]
    opposite = {a: b for front_row, back_row in zip(front, back)
                for a, b in zip(front_row, back_row)}
    for i in range(len(ys) - 1):
        for j in range(len(zs) - 1):
            if i % 2 and j in (1, 3):
                continue
            corners = (front[i][j], front[i + 1][j], front[i + 1][j + 1], front[i][j + 1])
            panel.faces.new(corners)
            panel.faces.new([opposite[v] for v in reversed(corners)])

    front_boundary = [edge for edge in panel.edges
                      if edge.is_boundary and edge.verts[0] in opposite]
    for edge in front_boundary:
        a, b = edge.verts
        panel.faces.new((a, b, opposite[b], opposite[a]))
    bmesh.ops.recalc_face_normals(panel, faces=list(panel.faces))
    return panel


def add_rounded_rail(mesh, colors, span, top):
    radius = 0.004
    center_z = top - 0.009
    profile = []
    for corner, (side_x, side_z) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for segment in range(4):
            angle = (corner + segment / 3) * pi / 2
            profile.append((
                side_x * (0.014 - radius) + radius * cos(angle),
                center_z + side_z * (0.009 - radius) + radius * sin(angle),
            ))
    near, far = [
        [mesh.verts.new((x, y, z)) for x, z in profile]
        for y in (-span / 2, span / 2)
    ]
    for vertex in near + far:
        colors[vertex] = LINE
    mesh.faces.new(near)
    mesh.faces.new(list(reversed(far)))
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        mesh.faces.new((near[i], far[i], far[j], near[j])).smooth = True


def make_post_bracket(side):
    bracket = bmesh.new()
    # The deep heel seats into the slab while the tapered nose meets the post.
    profile = ((0.731, 0.655), (0.752, 0.655), (0.891, 0.699),
               (0.891, 0.7315), (0.731, 0.7315))
    left, right = [
        [bracket.verts.new((x, side * y, z)) for y, z in profile]
        for x in (-0.0375, 0.0375)
    ]
    bracket.faces.new(left)
    bracket.faces.new(right[::-1])
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        bracket.faces.new((left[i], right[i], right[j], left[j]))
    bmesh.ops.recalc_face_normals(bracket, faces=list(bracket.faces))
    return bracket


def main(perforated=False, eased_deck=False, satin_steel=False,
         rounded_net_rail=False, tapered_brackets=False):
    rounded_net_rail = rounded_net_rail or tapered_brackets
    satin_steel = satin_steel or rounded_net_rail
    eased_deck = eased_deck or satin_steel
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color):
        add_part(mesh, colors, make_box(*size, center), color)

    add_deck(mesh, colors, eased_deck)
    for x in (-0.78, 0.78):
        add_pedestal(mesh, colors, x)
        # Seat the bearing plate between the casting and the slab.
        box((0.28, 0.80, 0.026), (x, 0, 0.667), BEARING_PLATE)

    # A rigid outdoor divider with a pale top edge.
    net_top = HEIGHT + NET_HEIGHT
    net_half_width = WIDTH / 2 + 0.1525
    post_width = 0.04
    rail_length = 2 * (net_half_width - post_width) + 0.002
    for side in (-1, 1):
        y = side * (net_half_width - post_width / 2)
        box((0.052, post_width, NET_HEIGHT + 0.060), (0, y, net_top - 0.10625), STEEL)
        if tapered_brackets:
            add_part(mesh, colors, make_post_bracket(side), STEEL)
        else:
            # The collar ties the overhanging end post back to the slab edge.
            box((0.075, 0.16, 0.035), (0, side * 0.811, 0.714), STEEL)

    if rounded_net_rail:
        add_rounded_rail(mesh, colors, rail_length, net_top)
    else:
        box((0.028, rail_length, 0.018), (0, 0, net_top - 0.009), LINE)
    if perforated or eased_deck:
        panel = make_perforated_panel(rail_length, HEIGHT + 0.005, net_top - 0.017)
        add_part(mesh, colors, panel, STEEL)
    else:
        box((0.028, rail_length, 0.018), (0, 0, HEIGHT + 0.013), STEEL)
        rib_bottom, rib_top = HEIGHT + 0.021, net_top - 0.017
        for i in range(-14, 15):
            box((0.014, 0.024, rib_top - rib_bottom),
                (0, i * 0.058, (rib_top + rib_bottom) / 2), STEEL)

    filename = PERFORATED_FILENAME if perforated else FILENAME
    if eased_deck:
        filename = EASED_DECK_FILENAME
    if satin_steel:
        filename = ROUNDED_RAIL_FILENAME if rounded_net_rail else SATIN_STEEL_FILENAME
        if tapered_brackets:
            filename = TAPERED_BRACKETS_FILENAME
        finalize_and_export(filename, mesh, colors, roughness=0.86,
                            metallic=0.0, illustrative=True,
                            finishes=(("SatinSteel", (STEEL, BEARING_PLATE), 0.34, 0.62),))
        return
    finalize_and_export(filename, mesh, colors, roughness=0.72, metallic=0.08,
                        illustrative=True)


if __name__ == "__main__":
    parser = ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--perforated", action="store_true")
    variants.add_argument("--eased-deck", action="store_true")
    variants.add_argument("--satin-steel", action="store_true")
    variants.add_argument("--rounded-net-rail", action="store_true")
    variants.add_argument("--tapered-brackets", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(perforated=args.perforated, eased_deck=args.eased_deck,
         satin_steel=args.satin_steel, rounded_net_rail=args.rounded_net_rail,
         tapered_brackets=args.tapered_brackets)
