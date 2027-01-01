"""Generate the unplaced, illustrative Seoul park trail sign.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_park_trail_sign.py
Append `-- --hemmed-cap` to export the unplaced rain-cap variant.
Append `-- --matte-map` to export the hemmed-cap sign with matte print.
Append `-- --post-footings` to export the matte-map sign with concrete footings.
Append `-- --curved-route` to export the footing variant with a winding route diagram.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector
from mathutils.geometry import interpolate_bezier

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_quad_xz,
)

FILENAME = "park-trail-sign-illustrative-recessed.glb"
RIMMED_FILENAME = "park-trail-sign-illustrative-retaining-rim.glb"
FOLDED_CAP_FILENAME = "park-trail-sign-illustrative-folded-cap.glb"
CHAMFERED_FRAME_FILENAME = "park-trail-sign-illustrative-chamfered-frame.glb"
FRAME_FASTENERS_FILENAME = "park-trail-sign-illustrative-frame-fasteners.glb"
HEMMED_CAP_FILENAME = "park-trail-sign-illustrative-hemmed-cap.glb"
MATTE_MAP_FILENAME = "park-trail-sign-illustrative-matte-map.glb"
POST_FOOTINGS_FILENAME = "park-trail-sign-illustrative-post-footings.glb"
CURVED_ROUTE_FILENAME = "park-trail-sign-illustrative-curved-route.glb"
METAL = (0.24, 0.27, 0.25)
RIM = (0.29, 0.33, 0.30)
TIMBER = (0.42, 0.29, 0.20)
HEADER = (0.17, 0.35, 0.27)
PAPER = (0.84, 0.84, 0.74)
PLANTING = (0.72, 0.77, 0.63)
# Dark ink keeps the diagram and legend distinct from the muted planting field.
TRAIL = (0.19, 0.29, 0.25)
MAP_INKS = (HEADER, PAPER, PLANTING, TRAIL)


def extrude_profile(profile, half_width):
    cap = bmesh.new()
    left, right = [
        [cap.verts.new((x, y, z)) for y, z in profile]
        for x in (-half_width, half_width)
    ]
    cap.faces.new(left)
    cap.faces.new(right[::-1])
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        cap.faces.new((left[index], right[index], right[next_index], left[next_index]))
    bmesh.ops.recalc_face_normals(cap, faces=cap.faces)
    return cap


def make_rain_cap(drip_edges=False, folded=False, hemmed=False):
    # Symmetric pitch drains to both sides. Short vertical hems extend
    # beyond the timber face, with the underside seated on its top rail.
    profile = (
        (-0.058, 1.424), (-0.058, 1.438), (0, 1.472),
        (0.058, 1.438), (0.058, 1.424),
    )
    if hemmed:
        # The eave turns 180 degrees into a short return, leaving a 2 mm
        # opening above the bend. Four segments describe each half-circle.
        def bend(radius):
            return [(0.066 + radius * math.cos(angle),
                     1.416 - radius * math.sin(angle))
                    for angle in (0, math.pi / 4, math.pi / 2, 3 * math.pi / 4, math.pi)]

        right_hem = bend(0.004) + [(0.062, 1.423), (0.065, 1.423)] + bend(0.001)[::-1]
        left_hem = [(-y, z) for y, z in reversed(right_hem)]
        profile = (
            *left_hem,
            (-0.070, 1.435), (-0.067, 1.439), (0, 1.472),
            (0.067, 1.439), (0.070, 1.435),
            *right_hem,
            (0.067, 1.434), (0.065, 1.437), (0, 1.469),
            (-0.065, 1.437), (-0.067, 1.434),
        )
    elif folded:
        # Follow the outer pitch back along the inside face so the ends
        # expose a thin cross-section and the cavity above the timber.
        profile = (
            (-0.070, 1.413), (-0.070, 1.435), (-0.067, 1.439), (0, 1.472),
            (0.067, 1.439), (0.070, 1.435), (0.070, 1.413),
            (0.067, 1.413), (0.067, 1.434), (0.065, 1.437), (0, 1.469),
            (-0.065, 1.437), (-0.067, 1.434), (-0.067, 1.413),
        )
    elif drip_edges:
        # Seat the cap on the top rail and turn both eaves down outside
        # the timber. The narrow returns separate the drip line from the face.
        profile = (
            (-0.050, 1.427), (-0.064, 1.428), (-0.064, 1.413),
            (-0.070, 1.413), (-0.070, 1.435), (-0.067, 1.439),
            (0, 1.472),
            (0.067, 1.439), (0.070, 1.435), (0.070, 1.413),
            (0.064, 1.413), (0.064, 1.428), (0.050, 1.427),
        )
    return extrude_profile(profile, 0.34)


def add_curved_route(mesh, colors, side):
    route = bmesh.new()
    points = interpolate_bezier(
        Vector((-0.150, 1.034)), Vector((-0.190, 1.225)),
        Vector((0.156, 1.024)), Vector((0.148, 1.211)), 17,
    )
    edges = []
    for index, point in enumerate(points):
        tangent = points[min(index + 1, len(points) - 1)] - points[max(index - 1, 0)]
        normal = Vector((-tangent.y, tangent.x)).normalized()
        edges.append([
            route.verts.new((-side * x, side * 0.032, z))
            for x, z in (point - 0.010 * normal, point + 0.010 * normal)
        ])
    for (left, right), (next_left, next_right) in zip(edges, edges[1:]):
        face = route.faces.new((left, next_left, next_right, right))
        face.normal_update()
        if face.normal.y * side < 0:
            face.normal_flip()
    add_part(mesh, colors, route, TRAIL)
    return points[0], points[len(points) // 2], points[-1]


def add_map(mesh, colors, side, curved_route=False):
    # Mirror the graphic in world space so it reads consistently on both faces.
    def field(x0, x1, z0, z1, depth, color):
        lo, hi = sorted((-side * x0, -side * x1))
        add_part(mesh, colors, make_quad_xz(lo, hi, z0, z1, side * depth, side), color)

    def marker(x, z, radius):
        # Two flat octagons reuse the print palette and read as one outlined dot.
        for size, depth, color in ((radius, 0.033, TRAIL),
                                   (radius * 0.52, 0.0335, PAPER)):
            disk = bmesh.new()
            vertices = []
            for index in range(8):
                angle = math.tau * index / 8
                vertices.append(disk.verts.new((
                    -side * (x + size * math.cos(angle)),
                    side * depth,
                    z + size * math.sin(angle),
                )))
            disk.faces.new(vertices)
            add_part(mesh, colors, disk, color)

    field(-0.264, 0.264, 1.293, 1.395, 0.030, HEADER)
    field(-0.264, 0.264, 0.907, 1.293, 0.030, PAPER)
    field(-0.221, 0.221, 0.990, 1.251, 0.031, PLANTING)
    if curved_route:
        waypoints = add_curved_route(mesh, colors, side)
    else:
        for x0, x1, z0, z1 in (
            (-0.160, -0.140, 1.034, 1.156),
            (-0.140, 0.128, 1.136, 1.156),
            (0.108, 0.128, 1.156, 1.211),
            (-0.017, 0.003, 1.067, 1.136),
        ):
            field(x0, x1, z0, z1, 0.032, TRAIL)
        waypoints = ((-0.150, 1.034), (0.118, 1.211), (-0.007, 1.067))
    for x, z in waypoints:
        marker(x, z, 0.020)

    field(-0.187, -0.113, 1.330, 1.356, 0.031, PAPER)
    field(-0.084, 0.067, 1.336, 1.350, 0.031, PAPER)
    marker(-0.189, 0.947, 0.012)
    field(-0.161, -0.058, 0.941, 0.953, 0.031, TRAIL)


def make_retaining_rim(side):
    rim = bmesh.new()
    # The outer edge seats into the timber opening. The inner return
    # overlaps the printed panel by 10 mm while clearing the graphics.
    rings = []
    for inset, depth in ((-0.001, 0.028), (-0.001, 0.035), (0.001, 0.037),
                         (0.008, 0.037), (0.010, 0.035), (0.010, 0.028)):
        x = 0.264 - inset
        bottom, top = 0.907 + inset, 1.395 - inset
        rings.append([rim.verts.new((px, side * depth, z))
                      for px, z in ((-x, bottom), (x, bottom), (x, top), (-x, top))])
    for outer, inner in zip(rings, rings[1:] + rings[:1]):
        for corner in range(4):
            following = (corner + 1) % 4
            rim.faces.new((outer[corner], outer[following], inner[following], inner[corner]))
    bmesh.ops.recalc_face_normals(rim, faces=list(rim.faces))
    return rim


def make_frame_member(width, height, x, z, chamfer):
    member = make_box(width, 0.084, height, (x, 0, z))
    if chamfer:
        # A single flat cut catches grazing light along the timber edges.
        bmesh.ops.bevel(member, geom=list(member.edges), offset=0.002,
                       segments=1, affect="EDGES")
    return member


def add_frame_fasteners(mesh, colors):
    # Each pair lines up through the timber stile and its embedded steel post.
    # The hidden shank is omitted. The visible washers seat on the timber.
    for x in (-0.28, 0.28):
        for z in (0.985, 1.325):
            for side in (-1, 1):
                hardware = (
                    (8, 0.010, 0.0415, 0.0445, (0.43, 0.45, 0.44)),
                    (6, 0.007, 0.0440, 0.0495 if side == -1 else 0.0515,
                     (0.56, 0.58, 0.57)),
                )
                for segments, radius, inner, outer, color in hardware:
                    fastener = bmesh.new()
                    transform = Matrix.Translation(Vector((x, side * (inner + outer) / 2, z)))
                    transform @= Matrix.Rotation(math.pi / 2, 4, "X")
                    bmesh.ops.create_cone(
                        fastener, cap_ends=True, cap_tris=False, segments=segments,
                        radius1=radius, radius2=radius, depth=outer - inner,
                        matrix=transform,
                    )
                    add_part(mesh, colors, fastener, color)


def make_post_footing(x):
    # The concrete skirt crosses grade. Its sloping shoulder sheds water
    # away from the 52 mm post, with the inner lip seated into the steel.
    footing = bmesh.new()
    rings = [
        [footing.verts.new((x + dx, y, z))
         for dx, y in ((-half, -half), (half, -half), (half, half), (-half, half))]
        for half, z in ((0.053, -0.09), (0.053, 0.045), (0.042, 0.061),
                        (0.025, 0.065), (0.025, -0.09))
    ]
    for outer, inner in zip(rings, rings[1:] + rings[:1]):
        for corner in range(4):
            following = (corner + 1) % 4
            footing.faces.new((outer[corner], outer[following], inner[following], inner[corner]))
    bmesh.ops.recalc_face_normals(footing, faces=list(footing.faces))
    return footing


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--retaining-rim", action="store_true")
    variants.add_argument("--folded-cap", action="store_true")
    variants.add_argument("--chamfered-frame", action="store_true")
    variants.add_argument("--frame-fasteners", action="store_true")
    variants.add_argument("--hemmed-cap", action="store_true")
    variants.add_argument("--matte-map", action="store_true")
    variants.add_argument("--post-footings", action="store_true")
    variants.add_argument("--curved-route", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    post_footings = args.post_footings or args.curved_route
    matte_map = args.matte_map or post_footings
    hemmed = args.hemmed_cap or matte_map
    fasteners = args.frame_fasteners or hemmed
    chamfer = args.chamfered_frame or fasteners
    folded = args.folded_cap or chamfer

    for x in (-0.28, 0.28):
        add_part(mesh, colors, make_box(0.052, 0.052, 1.66, (x, 0, 0.58)), METAL)
        if post_footings:
            add_part(mesh, colors, make_post_footing(x), (0.53, 0.51, 0.47))
    rimmed = args.retaining_rim or folded
    add_part(mesh, colors,
             make_rain_cap(drip_edges=rimmed, folded=folded, hemmed=hemmed), METAL)
    add_part(mesh, colors, make_frame_member(0.628, 0.036, 0, 0.889, chamfer), TIMBER)
    add_part(mesh, colors, make_frame_member(0.528, 0.033, 0, 1.4115, chamfer), TIMBER)
    if folded:
        # The shaped timber packer seats on the top rail and meets the
        # underside of the cap along the pitch. Its ends sit inside the frame.
        packer = ((-0.039, 1.427), (-0.039, 1.451), (0, 1.470),
                  (0.039, 1.451), (0.039, 1.427))
        add_part(mesh, colors, extrude_profile(packer, 0.264), TIMBER)
    for x in (-0.289, 0.289):
        add_part(mesh, colors, make_frame_member(0.05, 0.521, x, 1.1675, chamfer), TIMBER)
    if fasteners:
        add_frame_fasteners(mesh, colors)

    # The opaque two-sided display sits 12 mm behind the frame face.
    add_part(mesh, colors, make_box(0.528, 0.058, 0.488, (0, 0, 1.151)), METAL)
    for side in (-1, 1):
        add_map(mesh, colors, side, curved_route=args.curved_route)
        if rimmed:
            add_part(mesh, colors, make_retaining_rim(side), RIM)

    filename = RIMMED_FILENAME if args.retaining_rim else FILENAME
    if args.folded_cap:
        filename = FOLDED_CAP_FILENAME
    if args.chamfered_frame:
        filename = CHAMFERED_FRAME_FILENAME
    if args.frame_fasteners:
        filename = FRAME_FASTENERS_FILENAME
    if args.hemmed_cap:
        filename = HEMMED_CAP_FILENAME
    finishes = ()
    if matte_map:
        filename = MATTE_MAP_FILENAME
        finishes = (("Matte print", MAP_INKS, 0.96, 0.0),)
    if post_footings:
        filename = POST_FOOTINGS_FILENAME
    if args.curved_route:
        filename = CURVED_ROUTE_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.81, metallic=0.0,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    main()
