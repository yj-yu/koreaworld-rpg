"""Generate an illustrative, unplaced Seoul park-path litter bin.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_park_litter_bin.py
Pass -- --service-hinges for the separate, unplaced hinged variant.
Pass -- --aperture-trim for the separate, unplaced metal-surround variant.
Pass -- --rounded-aperture-trim for the unplaced radiused metal surround.
Pass -- --drip-groove for the separate, unplaced rain-cap variant.
Pass -- --tapered-plinth for the separate, unplaced base variant.
Pass -- --dark-pocket for the separate, unplaced deposit-pocket finish variant.
Pass -- --arched-hood for the separate, unplaced curved rain hood variant.
Pass -- --eased-cabinet-corners for the separate, unplaced cabinet variant.
Pass -- --recessed-service-pull for the separate, unplaced service-door variant.
Pass -- --deep-service-pull for the service door with more clearance behind the grip.
"""
import argparse
from math import cos, sin, tau
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "park-litter-bin-illustrative-side-entry.glb"
HINGED_FILENAME = "park-litter-bin-illustrative-service-hinges.glb"
TRIMMED_FILENAME = "park-litter-bin-illustrative-aperture-trim.glb"
ROUNDED_TRIM_FILENAME = "park-litter-bin-illustrative-rounded-aperture-trim.glb"
DRIP_GROOVE_FILENAME = "park-litter-bin-illustrative-drip-groove.glb"
TAPERED_PLINTH_FILENAME = "park-litter-bin-illustrative-tapered-plinth.glb"
DARK_POCKET_FILENAME = "park-litter-bin-illustrative-dark-pocket.glb"
ARCHED_HOOD_FILENAME = "park-litter-bin-illustrative-arched-hood.glb"
EASED_CORNERS_FILENAME = "park-litter-bin-illustrative-eased-cabinet-corners.glb"
SERVICE_PULL_FILENAME = "park-litter-bin-illustrative-recessed-service-pull.glb"
DEEP_SERVICE_PULL_FILENAME = "park-litter-bin-illustrative-deep-service-pull.glb"
POCKET_BACK_DEPTH = 0.055


def rectangle(mesh, half_width, depth, bottom, top):
    return [
        mesh.verts.new((x, depth, z))
        for x, z in ((-half_width, bottom), (half_width, bottom),
                     (half_width, top), (-half_width, top))
    ]


def join_loops(mesh, outer, inner):
    for index in range(len(outer)):
        following = (index + 1) % len(outer)
        mesh.faces.new((outer[index], outer[following], inner[following], inner[index]))


def make_shell(*, eased_corners=False, recessed_service_pull=False, deep_service_pull=False):
    mesh = bmesh.new()
    back = rectangle(mesh, 0.28, 0.21, 0.057, 1.0)
    front = rectangle(mesh, 0.28, -0.21, 0.057, 1.0)

    # Ease the rim into a hooded side opening. The lower return slopes into
    # the pocket and the recessed back stops sightlines through the shell.
    mouth = rectangle(mesh, 0.191, -0.21, 0.710, 0.920)
    throat = rectangle(mesh, 0.180, -0.198, 0.721, 0.909)
    pocket = rectangle(mesh, 0.180, POCKET_BACK_DEPTH, 0.575, 0.909)
    for outer, inner in ((back, front), (front, mouth), (mouth, throat), (throat, pocket)):
        join_loops(mesh, outer, inner)
    # Cut a shallow, continuous reveal around the closed rear service panel.
    frame_edge = rectangle(mesh, 0.235, 0.210, 0.119, 0.917)
    reveal_outer = rectangle(mesh, 0.233, 0.202, 0.121, 0.915)
    reveal_inner = rectangle(mesh, 0.229, 0.202, 0.125, 0.911)
    panel_edge = rectangle(mesh, 0.227, 0.209, 0.127, 0.909)
    for outer, inner in zip((back, frame_edge, reveal_outer, reveal_inner),
                            (frame_edge, reveal_outer, reveal_inner, panel_edge)):
        join_loops(mesh, outer, inner)
    if recessed_service_pull:
        # Form the pull pocket into the panel. The taper leaves a wide
        # opening below the grip and the back closes off the bin interior.
        lower_extension = 0.018 if deep_service_pull else 0
        back_depth = 0.146 if deep_service_pull else 0.160
        outer_lip = rectangle(mesh, 0.075, 0.209, 0.705 - lower_extension, 0.795)
        inner_lip = rectangle(mesh, 0.069, 0.203, 0.711 - lower_extension, 0.789)
        pull_back = rectangle(mesh, 0.061, back_depth, 0.717 - lower_extension, 0.783)
        join_loops(mesh, panel_edge, outer_lip)
        join_loops(mesh, outer_lip, inner_lip)
        join_loops(mesh, inner_lip, pull_back)
        mesh.faces.new(pull_back)
    else:
        mesh.faces.new(panel_edge)
    mesh.faces.new(pocket)
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    if eased_corners:
        # Ease the four vertical folds. The deposit opening and door reveal
        # sit inboard of the bevel, and the cap and plinth are separate parts.
        corners = [mesh.edges.get((loop[lower], loop[upper]))
                   for loop in (front, back) for lower, upper in ((0, 3), (1, 2))]
        bmesh.ops.bevel(mesh, geom=corners, offset=0.008, segments=3, affect="EDGES")
    return mesh


def make_tapered_plinth():
    mesh = bmesh.new()
    rings = []
    # A short ground-contact edge gives way to drafted sides. Clip the
    # corners and roll the upper shoulder in below the cabinet shell.
    for width, depth, clip, z in (
        (0.250, 0.180, 0.018, 0.000),
        (0.250, 0.180, 0.018, 0.008),
        (0.237, 0.167, 0.014, 0.052),
        (0.229, 0.159, 0.011, 0.060),
    ):
        outline = (
            (-width + clip, -depth), (width - clip, -depth),
            (width, -depth + clip), (width, depth - clip),
            (width - clip, depth), (-width + clip, depth),
            (-width, depth - clip), (-width, -depth + clip),
        )
        rings.append([mesh.verts.new((x, y, z)) for x, y in outline])
    for lower, upper in zip(rings, rings[1:]):
        join_loops(mesh, lower, upper)
    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    return mesh


def make_lid(drip_groove=False, *, arched_hood=False):
    mesh = bmesh.new()

    def perimeter(half_width, half_depth, z):
        return [
            mesh.verts.new((x, y, z))
            for x, y in ((-half_width, -half_depth), (half_width, -half_depth),
                         (half_width, half_depth), (-half_width, half_depth))
        ]

    # Keep the overhang and break its lower edge with a narrow return.
    underside = perimeter(0.294, 0.224, 0.997)
    lower_edge = perimeter(0.300, 0.230, 1.003)
    eave = perimeter(0.300, 0.230, 1.010)
    join_loops(mesh, underside, lower_edge)
    join_loops(mesh, lower_edge, eave)
    inner = underside
    if drip_groove:
        # Interrupt the underside 3 mm in from its edge. The drafted
        # groove is 6 mm wide, 4 mm deep and clear of the shell below.
        for inset, z in ((0.003, 0.997), (0.004, 1.001),
                         (0.008, 1.001), (0.009, 0.997)):
            ring = perimeter(0.294 - inset, 0.224 - inset, z)
            join_loops(mesh, inner, ring)
            inner = ring
    mesh.faces.new(inner)

    if arched_hood:
        # Span the cabinet with a rolled crown. The end plates close the
        # profile and the existing eaves retain their overhang.
        ribs = [(eave[0], eave[1])]
        for step in range(1, 8):
            offset = step / 4 - 1
            y = 0.230 * offset
            z = 1.010 + 0.030 * (1 - offset ** 2)
            ribs.append((mesh.verts.new((-0.300, y, z)),
                         mesh.verts.new((0.300, y, z))))
        ribs.append((eave[3], eave[2]))
        for (left, right), (next_left, next_right) in zip(ribs, ribs[1:]):
            mesh.faces.new((left, right, next_right, next_left))
        mesh.faces.new([left for left, _ in reversed(ribs)])
        mesh.faces.new([right for _, right in ribs])
        bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
        return mesh

    # A shallow ridge pitches the cap outward on all four sides.
    left = mesh.verts.new((-0.19, 0, 1.04))
    right = mesh.verts.new((0.19, 0, 1.04))
    mesh.faces.new((eave[0], eave[1], right, left))
    mesh.faces.new((eave[1], eave[2], right))
    mesh.faces.new((eave[2], eave[3], left, right))
    mesh.faces.new((eave[3], eave[0], left))
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return mesh


def rounded_rectangle(mesh, half_width, depth, bottom, top, radius):
    loop = []
    for center_x, center_z, start in (
        (-half_width + radius, bottom + radius, 0.5),
        (half_width - radius, bottom + radius, 0.75),
        (half_width - radius, top - radius, 0),
        (-half_width + radius, top - radius, 0.25),
    ):
        for step in range(5):
            angle = tau * (start + step / 16)
            loop.append(mesh.verts.new((center_x + radius * cos(angle), depth,
                                        center_z + radius * sin(angle))))
    return loop


def make_aperture_trim(*, rounded=False):
    """Return a beveled surround with a short return into the existing throat."""
    mesh = bmesh.new()
    # The outer rear edge seats inside the shell, and the inner edge
    # clears the painted throat. The cap remains the frontmost surface.
    profile = (
        (0.205, -0.207, 0.696, 0.934, 0.018),
        (0.202, -0.215, 0.699, 0.931, 0.015),
        (0.183, -0.215, 0.718, 0.912, 0.012),
        (0.176, -0.189, 0.723, 0.907, 0.010),
        (0.187, -0.189, 0.713, 0.918, 0.012),
    )
    loops = [
        rounded_rectangle(mesh, width, depth, bottom, top, radius)
        if rounded else rectangle(mesh, width, depth, bottom, top)
        for width, depth, bottom, top, radius in profile
    ]
    for outer, inner in zip(loops, loops[1:] + loops[:1]):
        join_loops(mesh, outer, inner)
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return mesh


def add_service_latch(mesh, colors):
    """Model a flush-ended head with a blind horizontal tool slot."""
    direction = [(cos(tau * side / 8), -sin(tau * side / 8)) for side in range(8)]
    rings = []
    # Rear panel face sits at y=0.209. Bury the back of the head by 1 mm.
    for y, radius_x, radius_z, color in (
        (0.208, 0.014, 0.014, (0.48, 0.49, 0.46)),
        (0.213, 0.012, 0.012, (0.48, 0.49, 0.46)),
        (0.213, 0.0075, 0.0024, (0.48, 0.49, 0.46)),
        (0.2105, 0.0075, 0.0024, (0.23, 0.24, 0.22)),
    ):
        ring = []
        for dx, dz in direction:
            vertex = mesh.verts.new((0.185 + radius_x * dx, y, 0.62 + radius_z * dz))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)
    for outer, inner in zip(rings, rings[1:]):
        join_loops(mesh, outer, inner)
    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])


def add_service_hinges(mesh, colors):
    axis_x, axis_y = -0.231, 0.217
    coated_steel = (0.39, 0.45, 0.42)
    pin_steel = (0.49, 0.50, 0.47)
    for height in (0.26, 0.79):
        # Outside knuckles connect to the fixed frame. The center knuckle
        # connects to the door, opposite the latch, across the 8 mm reveal.
        for offset, length, leaf_x in (
            (-0.016, 0.014, -0.243),
            (0.0, 0.014, -0.219),
            (0.016, 0.014, -0.243),
        ):
            z = height + offset
            add_part(mesh, colors, make_box(0.025, 0.011, length, (leaf_x, 0.213, z)),
                     coated_steel)
            barrel = make_cyl(0.007, 0.007, length, 8, (axis_x, axis_y, z))
            add_part(mesh, colors, barrel, coated_steel)
        # Two 2 mm gaps expose the common pin between the barrel segments.
        pin = make_cyl(0.0035, 0.0035, 0.048, 8, (axis_x, axis_y, height))
        add_part(mesh, colors, pin, pin_steel)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--service-hinges", action="store_true")
    variants.add_argument("--aperture-trim", action="store_true")
    variants.add_argument("--rounded-aperture-trim", action="store_true")
    variants.add_argument("--drip-groove", action="store_true")
    variants.add_argument("--tapered-plinth", action="store_true")
    variants.add_argument("--dark-pocket", action="store_true")
    variants.add_argument("--arched-hood", action="store_true")
    variants.add_argument("--eased-cabinet-corners", action="store_true")
    variants.add_argument("--recessed-service-pull", action="store_true")
    variants.add_argument("--deep-service-pull", action="store_true")
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    has_service_pull = options.recessed_service_pull or options.deep_service_pull

    clear_scene()
    mesh, colors = bmesh.new(), {}
    plinth = (make_tapered_plinth() if options.tapered_plinth
              else make_box(0.50, 0.36, 0.06, (0, 0, 0.03)))
    add_part(mesh, colors, plinth, (0.23, 0.25, 0.24))
    add_part(mesh, colors, make_shell(eased_corners=options.eased_cabinet_corners,
                                      recessed_service_pull=has_service_pull,
                                      deep_service_pull=options.deep_service_pull),
             (0.36, 0.42, 0.39))
    if options.dark_pocket:
        # Keep the painted lip and shade into the dark deposit pocket with
        # vertex colors so the entire asset still uses one PBR primitive.
        for vertex in mesh.verts:
            if abs(vertex.co.y - POCKET_BACK_DEPTH) < 1e-6:
                colors[vertex] = (0.12, 0.14, 0.13)
    first_lid_face = len(mesh.faces)
    add_part(mesh, colors, make_lid(options.drip_groove, arched_hood=options.arched_hood),
             (0.29, 0.34, 0.31))
    if options.arched_hood:
        mesh.faces.ensure_lookup_table()
        for face in mesh.faces[first_lid_face:]:
            # Smooth only the curved sheet. Keep the end plates and eaves crisp.
            face.smooth = len(face.verts) == 4 and min(v.co.z for v in face.verts) > 1.009
    add_service_latch(mesh, colors)
    filename = FILENAME
    if options.service_hinges:
        add_service_hinges(mesh, colors)
        filename = HINGED_FILENAME
    if options.aperture_trim or options.rounded_aperture_trim:
        add_part(mesh, colors, make_aperture_trim(rounded=options.rounded_aperture_trim),
                 (0.58, 0.59, 0.55))
        filename = ROUNDED_TRIM_FILENAME if options.rounded_aperture_trim else TRIMMED_FILENAME
    if options.drip_groove:
        filename = DRIP_GROOVE_FILENAME
    if options.tapered_plinth:
        filename = TAPERED_PLINTH_FILENAME
    if options.dark_pocket:
        filename = DARK_POCKET_FILENAME
    if options.arched_hood:
        filename = ARCHED_HOOD_FILENAME
    if options.eased_cabinet_corners:
        filename = EASED_CORNERS_FILENAME
    if has_service_pull:
        # Seat the bar ends inside the pocket walls. Its outer face is
        # 9 mm inboard of the door in both variants.
        grip = make_box(0.144, 0.010, 0.014, (0, 0.195, 0.768))
        bmesh.ops.bevel(grip, geom=list(grip.edges), offset=0.002, segments=1, affect="EDGES")
        add_part(mesh, colors, grip, (0.27, 0.31, 0.29))
        filename = DEEP_SERVICE_PULL_FILENAME if options.deep_service_pull else SERVICE_PULL_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.57, metallic=0.12,
                        illustrative=True)


if __name__ == "__main__":
    main()
