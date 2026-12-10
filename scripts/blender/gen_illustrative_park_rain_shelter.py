"""Generate an original, unplaced Seoul park rain shelter.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_park_rain_shelter.py
Pass -- --folded-eave, -- --rake-trim or -- --knee-braces to export an unplaced variant.
Pass -- --purlins to export the knee-braced variant with roof purlins.
Pass -- --gutter-bead to export the purlin variant with a formed gutter rim.
Pass -- --slim-beams to export the gutter-bead variant with shallower crossbeams.
Pass -- --chamfered-plinths to export the slim-beam variant with eased footing tops.
Pass -- --pipe-collars to export the chamfered-plinth variant with downpipe collars.
Pass -- --matte-roof to export the pipe-collar variant with matte painted roofing.
Pass -- --split-clamps to export the matte-roof variant with bolted collar closures.
Pass -- --plate-washers to export the split-clamp variant with detailed post anchors.
Pass -- --gutter-cradles to export the plate-washer variant with folded gutter supports.
Pass -- --rounded-rakes to export the gutter-cradle variant with rounded rake bends.
Pass -- --rounded-eave to round the path-facing flashing bend as well.
Pass -- --seated-eave-lap to bring the rounded flashing over the roof sheet.
Pass -- --rounded-outlet to add a formed lip to the seated-eave variant.
Pass -- --folded-seam-ends to fold the standing seams down at the gutter apron.
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "park-rain-shelter-illustrative.glb"
FOLDED_EAVE_FILENAME = "park-rain-shelter-illustrative-folded-eave.glb"
RAKE_TRIM_FILENAME = "park-rain-shelter-illustrative-rake-trim.glb"
KNEE_BRACES_FILENAME = "park-rain-shelter-illustrative-knee-braces.glb"
PURLINS_FILENAME = "park-rain-shelter-illustrative-purlins.glb"
GUTTER_BEAD_FILENAME = "park-rain-shelter-illustrative-gutter-bead.glb"
SLIM_BEAMS_FILENAME = "park-rain-shelter-illustrative-slim-beams.glb"
CHAMFERED_PLINTHS_FILENAME = "park-rain-shelter-illustrative-chamfered-plinths.glb"
PIPE_COLLARS_FILENAME = "park-rain-shelter-illustrative-pipe-collars.glb"
MATTE_ROOF_FILENAME = "park-rain-shelter-illustrative-matte-roof.glb"
SPLIT_CLAMPS_FILENAME = "park-rain-shelter-illustrative-split-clamps.glb"
PLATE_WASHERS_FILENAME = "park-rain-shelter-illustrative-plate-washers.glb"
GUTTER_CRADLES_FILENAME = "park-rain-shelter-illustrative-gutter-cradles.glb"
ROUNDED_RAKES_FILENAME = "park-rain-shelter-illustrative-rounded-rakes.glb"
ROUNDED_EAVE_FILENAME = "park-rain-shelter-illustrative-rounded-eave.glb"
SEATED_EAVE_LAP_FILENAME = "park-rain-shelter-illustrative-seated-eave-lap.glb"
ROUNDED_OUTLET_FILENAME = "park-rain-shelter-illustrative-rounded-outlet.glb"
FOLDED_SEAM_ENDS_FILENAME = "park-rain-shelter-illustrative-folded-seam-ends.glb"
FRAME = (0.27, 0.33, 0.31)
PANEL = (0.30, 0.41, 0.37)
SEAM = (0.37, 0.47, 0.43)
PLINTH = (0.54, 0.54, 0.50)
BASE_PLATE = (0.22, 0.27, 0.25)
ANCHOR_HEAD = (0.47, 0.49, 0.47)
ANCHOR_WASHER = (0.37, 0.39, 0.38)
PLINTH_TOP = 0.055
PLATE_TOP = 0.067
ROOF_CENTER = 2.54
ROOF_SLOPE = 0.12
PIPE_X, PIPE_Y = 1.32, 1.03
PIPE_SIDES = 12


def bridge_rings(part, first, second):
    for side in range(len(first)):
        following = (side + 1) % len(first)
        part.faces.new((first[side], first[following], second[following], second[side]))


def extrude_eave_profile(profile, half_span=1.65):
    part = bmesh.new()
    left, right = [
        [part.verts.new((x, y, z)) for y, z in profile]
        for x in (-half_span, half_span)
    ]
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        part.faces.new((left[index], right[index], right[following], left[following]))
    part.faces.new(left)
    part.faces.new(right[::-1])
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def make_rake_trim(side, rounded=False):
    # A top lap, vertical fascia and kicked lower hem cover the panel edge.
    profile = (
        (1.610, 0.038), (1.661, 0.038), (1.661, -0.038),
        (1.666, -0.046), (1.661, -0.049), (1.655, -0.040),
        (1.655, 0.030), (1.610, 0.030),
    )
    if rounded:
        # Ease the outer lap-to-fascia bend within the original section.
        radius = 0.006
        bend = tuple(
            (1.661 - radius + radius * math.sin(angle),
             0.038 - radius + radius * math.cos(angle))
            for angle in (math.pi * step / 8 for step in range(5))
        )
        profile = (profile[0], *bend, *profile[2:])
    part = extrude_eave_profile(profile, half_span=0.988)
    for vertex in part.verts:
        depth, width, height = vertex.co
        vertex.co = (side * width, depth, ROOF_CENTER + height - ROOF_SLOPE * depth)
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def make_standing_seam(center_x, folded_end=False):
    # The narrow stem seats in the panel and the asymmetric cap reads as a fold.
    profile = (
        (-0.004, 0.030), (0.003, 0.030), (0.003, 0.040),
        (0.007, 0.040), (0.007, 0.044), (0.005, 0.046),
        (-0.004, 0.046),
    )
    if folded_end:
        part = bmesh.new()
        # Taper the last 30 mm into the apron at the low end. The final
        # section seats below the apron top while the stem stays in the panel.
        rings = [
            [part.verts.new((
                center_x + width * width_scale,
                y,
                ROOF_CENTER - ROOF_SLOPE * y + 0.030 + (height - 0.030) * height_scale,
            )) for width, height in profile]
            for y, width_scale, height_scale in (
                (-0.980, 1, 1), (0.955, 1, 1), (0.974, 0.82, 0.58), (0.985, 0.64, 0.20),
            )
        ]
        part.faces.new(rings[0])
        for upper, lower in zip(rings, rings[1:]):
            bridge_rings(part, upper, lower)
        part.faces.new(rings[-1][::-1])
        bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
        return part
    part = extrude_eave_profile(profile, half_span=0.980)
    for vertex in part.verts:
        depth, width, height = vertex.co
        y = -depth
        vertex.co = (center_x + width, y, ROOF_CENTER + height - ROOF_SLOPE * y)
    return part


def make_gutter(formed_rim=False):
    part = bmesh.new()

    def ring(half_span, inner_y, outer_y, inner_z, outer_z):
        return [
            part.verts.new((x, y, z))
            for x, y, z in (
                (-half_span, inner_y, inner_z), (half_span, inner_y, inner_z),
                (half_span, outer_y, outer_z), (-half_span, outer_y, outer_z),
            )
        ]

    # Trace the cross section from the outside floor, across the rim, and
    # down to the channel floor. The short rim faces close the end walls
    # without separate caps sharing a plane with the trough.
    rings = [
        ring(1.650, 0.965, 1.100, 2.350, 2.350),
    ]
    if formed_rim:
        # Press a shallow bead into the outer wall while retaining the
        # original upper rim, trough opening and drain connection.
        rings.extend([
            ring(1.650, 0.965, 1.100, 2.368, 2.393),
            ring(1.650, 0.965, 1.111, 2.372, 2.400),
            ring(1.650, 0.965, 1.111, 2.378, 2.415),
        ])
    rings.extend([
        ring(1.650, 0.965, 1.100, 2.383, 2.423),
        ring(1.638, 0.978, 1.087, 2.383, 2.423),
        ring(1.638, 0.978, 1.087, 2.363, 2.363),
    ])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            part.faces.new((lower[i], lower[j], upper[j], upper[i]))
    part.faces.new(rings[0][::-1])
    part.faces.new(rings[-1])
    part.normal_update()
    return part


def make_gutter_cradle(x):
    # Seat the short heel in the rear beam, follow the gutter floor, then
    # fold upward against the outside wall below its formed bead.
    profile = (
        (0.795, 2.388), (0.806, 2.388), (0.806, 2.351),
        (1.097, 2.351), (1.108, 2.394), (1.115, 2.393),
        (1.102, 2.344), (0.801, 2.344), (0.795, 2.350),
    )
    part = extrude_eave_profile(profile, half_span=0.0225)
    for vertex in part.verts:
        vertex.co.x += x
    return part


def make_downspout(rounded_outlet=False):
    part = bmesh.new()
    bend_radius = 0.09
    bend_start = 0.245
    bend_angle = math.radians(75)
    sections = [(PIPE_Y, 2.355, 0.0)]
    for step in range(6):
        angle = bend_angle * step / 5
        sections.append((PIPE_Y + bend_radius * (1 - math.cos(angle)),
                         bend_start - bend_radius * math.sin(angle), angle))
    y, z, angle = sections[-1]
    # A short, downward-facing outlet projects beyond the rear footing.
    sections.append((y + 0.085 * math.sin(angle), z - 0.085 * math.cos(angle), angle))

    def make_ring(radius, y, z, angle):
        return [
            part.verts.new((
                PIPE_X + radius * math.cos(theta),
                y + radius * math.sin(theta) * math.cos(angle),
                z + radius * math.sin(theta) * math.sin(angle),
            )) for theta in (math.tau * side / PIPE_SIDES for side in range(PIPE_SIDES))
        ]

    outer = [make_ring(0.034, *section) for section in sections]
    inner = [make_ring(0.031, *section) for section in sections]
    for rings in (outer, inner[::-1]):
        for first, second in zip(rings, rings[1:]):
            bridge_rings(part, first, second)
    bridge_rings(part, inner[0], outer[0])
    outlet_rings = [outer[-1]]
    if rounded_outlet:
        y, z, angle = sections[-1]
        # Round the return outward so the original bore stays clear.
        for radius, advance in ((0.0365, 0.0015), (0.037, 0.004),
                                (0.035, 0.006), (0.0325, 0.005)):
            outlet_rings.append(make_ring(radius, y + advance * math.sin(angle),
                                          z - advance * math.cos(angle), angle))
    outlet_rings.append(inner[-1])
    for first, second in zip(outlet_rings, outlet_rings[1:]):
        bridge_rings(part, first, second)
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def make_pipe_collar(height, split=False):
    part = bmesh.new()
    # The inner edge seats just inside the pipe surface and clears its bore.
    profile = ((0.033, -0.012), (0.041, -0.012),
               (0.041, 0.012), (0.033, 0.012))
    angles = [math.tau * side / PIPE_SIDES for side in range(PIPE_SIDES)]
    if split:
        # Leave a narrow opening on the accessible side of the pipe.
        gap_angle = 0.05
        angles = [gap_angle, *angles[1:], math.tau - gap_angle]
    rings = [
        [part.verts.new((PIPE_X + radius * math.cos(angle),
                         PIPE_Y + radius * math.sin(angle),
                         height + offset)) for angle in angles]
        for radius, offset in profile
    ]
    for first, second in zip(rings, rings[1:] + rings[:1]):
        if split:
            for index in range(len(angles) - 1):
                part.faces.new((first[index], first[index + 1],
                                second[index + 1], second[index]))
        else:
            bridge_rings(part, first, second)
    if split:
        part.faces.new([ring[0] for ring in rings])
        part.faces.new([ring[-1] for ring in reversed(rings)])
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def make_knee_brace(x, side):
    # Seat the lower cut inside the post and the upper cut inside the rafter.
    # Profile heights are relative to the sloping roof plane.
    profile = ((0.720, 2.177), (0.720, 2.242),
               (0.449, 2.496), (0.384, 2.496))
    part = extrude_eave_profile(
        [(side * y, z - ROOF_SLOPE * side * y) for y, z in profile],
        half_span=0.022,
    )
    for vertex in part.verts:
        vertex.co.x += x
    return part


def main(folded_eave=False, rake_trim=False, knee_braces=False, purlins=False,
         gutter_bead=False, slim_beams=False, chamfered_plinths=False,
         pipe_collars=False, matte_roof=False, split_clamps=False,
         plate_washers=False, gutter_cradles=False, rounded_rakes=False,
         rounded_eave=False, seated_eave_lap=False, rounded_outlet=False, folded_seam_ends=False):
    rounded_outlet = rounded_outlet or folded_seam_ends
    seated_eave_lap = seated_eave_lap or rounded_outlet
    rounded_eave = rounded_eave or seated_eave_lap
    rounded_rakes = rounded_rakes or rounded_eave
    gutter_cradles = gutter_cradles or rounded_rakes
    plate_washers = plate_washers or gutter_cradles
    split_clamps = split_clamps or plate_washers
    matte_roof = matte_roof or split_clamps
    pipe_collars = pipe_collars or matte_roof
    chamfered_plinths = chamfered_plinths or pipe_collars
    slim_beams = slim_beams or chamfered_plinths
    gutter_bead = gutter_bead or slim_beams
    purlins = purlins or gutter_bead
    knee_braces = knee_braces or purlins
    rake_trim = rake_trim or knee_braces
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, slope=0):
        part = make_box(*size, center)
        for vertex in part.verts:
            vertex.co.z -= slope * vertex.co.y
        add_part(mesh, colors, part, color)

    # The open center faces the path (Blender -Y, glTF +Z).
    for x in (-1.32, 1.32):
        for y in (-0.76, 0.76):
            plinth = make_box(0.22, 0.22, PLINTH_TOP, (x, y, PLINTH_TOP / 2))
            if chamfered_plinths:
                # Ease the exposed top perimeter while keeping a flat bearing
                # surface beneath the steel plate and a square ground contact.
                top_edges = [
                    edge for edge in plinth.edges
                    if all(vertex.co.z > PLINTH_TOP / 2 for vertex in edge.verts)
                ]
                bmesh.ops.bevel(plinth, geom=top_edges, offset=0.008,
                                segments=1, affect='EDGES')
            add_part(mesh, colors, plinth, PLINTH)
            # Slight overlaps bury the contact faces at the pad, plate and post.
            plate_bottom = PLINTH_TOP - 0.001
            box((0.192, 0.15, PLATE_TOP - plate_bottom),
                (x, y, (plate_bottom + PLATE_TOP) / 2), BASE_PLATE)
            for offset in (-0.074, 0.074):
                anchor_x = x + offset
                nut_base = PLATE_TOP
                if plate_washers:
                    # Bury the underside in the plate and seat the nut on top.
                    box((0.030, 0.030, 0.005), (anchor_x, y, PLATE_TOP + 0.0015),
                        ANCHOR_WASHER)
                    nut_base += 0.004
                    # Expose the rod tip above the nut. The buried end hides
                    # the simplified joint and keeps the visible surfaces apart.
                    tip = make_cyl(0.005, 0.005, 0.006, 8,
                                   (anchor_x, y, nut_base + 0.010), cap_bot=False)
                    add_part(mesh, colors, tip, ANCHOR_WASHER)
                head = make_cyl(0.010, 0.010, 0.009, 6,
                                (anchor_x, y, nut_base + 0.0035), cap_bot=False)
                add_part(mesh, colors, head, ANCHOR_HEAD)
            bottom = PLATE_TOP - 0.003
            top = 2.45 - ROOF_SLOPE * y
            box((0.095, 0.095, top - bottom), (x, y, (top + bottom) / 2), FRAME)
    beam_depth = 0.072 if slim_beams else 0.10
    beam_top = 2.50
    for y in (-0.76, 0.76):
        # Keep the upper bearing plane and lift the visible underside.
        box((2.88, 0.10, beam_depth), (0, y, beam_top - beam_depth / 2),
            FRAME, ROOF_SLOPE)
    for x in (-1.32, 0, 1.32):
        box((0.065, 1.90, 0.055), (x, 0, 2.513), FRAME, ROOF_SLOPE)

    if purlins:
        # Run across the rafters and seat the top inside the roof sheet.
        # The exposed lower edges break up the flat soffit from path level.
        for y in (-0.68, -0.25, 0.25, 0.68):
            box((2.92, 0.040, 0.036), (0, y, 2.493), FRAME, ROOF_SLOPE)

    if knee_braces:
        for x in (-1.32, 1.32):
            for side in (-1, 1):
                add_part(mesh, colors, make_knee_brace(x, side), FRAME)

    box((3.30, 1.98, 0.065), (0, 0, ROOF_CENTER), PANEL, ROOF_SLOPE)
    for x in (-1.10, -0.55, 0, 0.55, 1.10):
        if rake_trim:
            add_part(mesh, colors, make_standing_seam(x, folded_end=folded_seam_ends), SEAM)
        else:
            box((0.024, 1.96, 0.018), (x, 0, 2.577), SEAM, ROOF_SLOPE)

    if folded_eave or rake_trim:
        # High eave flashing laps the panel face and returns beneath it.
        # The kicked edge creates a shadow line along the path-facing fascia.
        flashing = (
            (-0.986, 2.689), (-0.999, 2.689), (-1.002, 2.629),
            (-1.012, 2.617), (-1.009, 2.613), (-0.997, 2.622),
            (-0.994, 2.627), (-0.986, 2.630),
        )
        if rounded_eave:
            # Round the outside bend with a quadratic tangent to the top
            # lap and sloped face. The inner return and drip kick stay crisp.
            start, corner = (-0.994, 2.689), flashing[1]
            end = (-0.99925, 2.684)
            lap_tip = flashing[0]
            inner_return = ()
            if seated_eave_lap:
                # Follow the roof pitch above the sheet. Seat the underside
                # in the panel and stop short of the standing seam ends.
                lap_tip = (-0.982, 2.693)
                start, corner = (-0.994, 2.69444), (-0.999, 2.69504)
                end = (-0.99925, 2.690)
                inner_return = ((-0.995, 2.689), (-0.982, 2.687))
            bend = tuple(
                tuple((1 - t)**2 * a + 2 * (1 - t) * t * b + t**2 * c
                      for a, b, c in zip(start, corner, end))
                for t in (0, 0.25, 0.5, 0.75, 1)
            )
            flashing = (lap_tip, *bend, *flashing[2:])
            if seated_eave_lap:
                flashing = (*flashing[:-1], *inner_return)
        add_part(mesh, colors, extrude_eave_profile(flashing, half_span=1.648), SEAM)

    if rake_trim:
        for side in (-1, 1):
            add_part(mesh, colors, make_rake_trim(side, rounded=rounded_rakes), SEAM)

    add_part(mesh, colors, make_gutter(formed_rim=gutter_bead), FRAME)

    # Apron caps the cut panel edge and ends in a downward fold over
    # the open channel. Inset its ends from the roof and gutter end caps.
    apron = (
        (0.982, 2.456), (0.996, 2.454), (1.003, 2.405), (1.035, 2.383),
        (1.035, 2.374), (1.028, 2.374), (1.028, 2.380), (0.997, 2.401),
        (0.990, 2.448), (0.982, 2.449),
    )
    add_part(mesh, colors, extrude_eave_profile(apron, half_span=1.645), SEAM)
    for x in (-1.32, 0, 1.32):
        if gutter_cradles:
            # Shift the outlet-side strap laterally to clear the downspout.
            center_x = PIPE_X + 0.065 if x == PIPE_X else x
            add_part(mesh, colors, make_gutter_cradle(center_x), BASE_PLATE)
        else:
            box((0.045, 0.145, 0.028), (x, 0.910, 2.378), FRAME)

    # An outlet drops beside a rear post, with two ties back to the frame.
    add_part(mesh, colors, make_downspout(rounded_outlet), FRAME, smooth=True)
    for z in (0.55, 1.91):
        if pipe_collars:
            # Bury each end of the standoff in its mating surface.
            box((0.025, 0.194, 0.018), (PIPE_X, 0.900, z), FRAME)
            add_part(mesh, colors, make_pipe_collar(z, split=split_clamps), BASE_PLATE)
            if split_clamps:
                # Seat the lugs in the collar ends. The through-bolt crosses
                # the visible gap and extends to a hex nut on the other side.
                for side in (-1, 1):
                    box((0.023, 0.006, 0.022),
                        (PIPE_X + 0.0475, PIPE_Y + side * 0.0045, z), BASE_PLATE)
                bolt_x = PIPE_X + 0.051
                along_y = Matrix.Rotation(math.pi / 2, 3, 'X')
                for radius, depth, offset, sides in (
                    (0.003, 0.018, 0, 8),
                    (0.006, 0.005, 0.0095, 6),
                    (0.006, 0.006, -0.010, 6),
                ):
                    fastener = make_cyl(radius, radius, depth, sides,
                                        (bolt_x, PIPE_Y + offset, z), rot=along_y)
                    add_part(mesh, colors, fastener, ANCHOR_HEAD)
        else:
            box((0.046, 0.204, 0.035), (PIPE_X, 0.905, z), FRAME)

    filename = FOLDED_EAVE_FILENAME if folded_eave else FILENAME
    if rake_trim:
        filename = RAKE_TRIM_FILENAME
    if knee_braces:
        filename = KNEE_BRACES_FILENAME
    if purlins:
        filename = PURLINS_FILENAME
    if gutter_bead:
        filename = GUTTER_BEAD_FILENAME
    if slim_beams:
        filename = SLIM_BEAMS_FILENAME
    if chamfered_plinths:
        filename = CHAMFERED_PLINTHS_FILENAME
    if pipe_collars:
        filename = PIPE_COLLARS_FILENAME
    finishes = ()
    if matte_roof:
        filename = MATTE_ROOF_FILENAME
        # The visible surface is paint over steel. Keep the coated panels,
        # seams and folded flashing on the same low-gloss finish.
        finishes = (("Matte roof paint", (PANEL, SEAM), 0.94, 0.0),)
    if split_clamps:
        filename = SPLIT_CLAMPS_FILENAME
    if plate_washers:
        filename = PLATE_WASHERS_FILENAME
    if gutter_cradles:
        filename = GUTTER_CRADLES_FILENAME
    if rounded_rakes:
        filename = ROUNDED_RAKES_FILENAME
    if rounded_eave:
        filename = ROUNDED_EAVE_FILENAME
    if seated_eave_lap:
        filename = SEATED_EAVE_LAP_FILENAME
    if rounded_outlet:
        filename = ROUNDED_OUTLET_FILENAME
    if folded_seam_ends:
        filename = FOLDED_SEAM_ENDS_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.78, metallic=0.12,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(folded_eave="--folded-eave" in args, rake_trim="--rake-trim" in args,
         knee_braces="--knee-braces" in args, purlins="--purlins" in args,
         gutter_bead="--gutter-bead" in args, slim_beams="--slim-beams" in args,
         chamfered_plinths="--chamfered-plinths" in args,
         pipe_collars="--pipe-collars" in args, matte_roof="--matte-roof" in args,
         split_clamps="--split-clamps" in args, plate_washers="--plate-washers" in args,
         gutter_cradles="--gutter-cradles" in args, rounded_rakes="--rounded-rakes" in args,
         rounded_eave="--rounded-eave" in args,
         seated_eave_lap="--seated-eave-lap" in args,
         rounded_outlet="--rounded-outlet" in args,
         folded_seam_ends="--folded-seam-ends" in args)
