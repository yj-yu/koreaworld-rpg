"""Export an original, unplaced Seoul alley wall light in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_wall_light.py
Append `-- --mounting-washers` to export the washer variant.
Append `-- --beveled-hood` to export the beveled hood variant.
Append `-- --satin-diffuser` to export the satin diffuser variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

FILENAME = "seoul-alley-wall-light-illustrative.glb"
WASHER_FILENAME = "seoul-alley-wall-light-illustrative-mounting-washers.glb"
HOOD_FILENAME = "seoul-alley-wall-light-illustrative-beveled-hood.glb"
DIFFUSER_FILENAME = "seoul-alley-wall-light-illustrative-satin-diffuser.glb"
LENS_COLOR = (0.80, 0.77, 0.65)


def chamfered_shell(profiles, lens_profile=()):
    """Join successive XZ profiles from the wall to the lip and back into the recess."""
    mesh = bmesh.new()
    rings = []
    for half_width, bottom, top, bevel, lower_depth, upper_depth in profiles:
        outline = [
            (-half_width + bevel, bottom), (half_width - bevel, bottom),
            (half_width, bottom + bevel), (half_width, top - bevel),
            (half_width - bevel, top), (-half_width + bevel, top),
            (-half_width, top - bevel), (-half_width, bottom + bevel),
        ]
        ring = []
        for x, z in outline:
            fraction = (z - bottom) / (top - bottom)
            depth = lower_depth + fraction * (upper_depth - lower_depth)
            ring.append(mesh.verts.new((x, -depth, z)))
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for rear, front in zip(rings, rings[1:]):
        for index in range(len(rear)):
            next_index = (index + 1) % len(rear)
            mesh.faces.new((rear[index], rear[next_index], front[next_index], front[index]))
    front_ring = rings[-1]
    face = mesh.faces.new(front_ring)
    if lens_profile:
        # Split the shared rim from left to right so each molded strip is
        # continuous with the lens wall.
        starts = (front_ring[0], front_ring[5])
        ends = (front_ring[1], front_ring[4])
        previous = 0.0
        for fraction, rise in lens_profile:
            pair = []
            for start, end in zip(starts, ends):
                edge = mesh.edges.get((start, end))
                _, vertex = bmesh.utils.edge_split(
                    edge, start, (fraction - previous) / (1.0 - previous)
                )
                pair.append(vertex)
            split_face, _ = bmesh.utils.face_split(face, *pair)
            if ends[0] in split_face.verts:
                face = split_face
            for vertex, end in zip(pair, ends):
                # Reset depth from the original planar rim after interpolation
                # from the previous ridge or valley.
                vertex.co.y = end.co.y - rise
            starts = pair
            previous = fraction
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def recess_profile(half_width, bottom, top, bevel, center_depth):
    """Give all recessed parts the same downward-facing plane slope."""
    depth_slope = 0.5  # 26.6 degrees below horizontal for the face normal.
    return (half_width, bottom, top, bevel,
            center_depth + depth_slope * bottom, center_depth + depth_slope * top)


def socket_head(z):
    """Build a closed, tapered fastener head with a blind hex drive."""
    mesh = bmesh.new()
    angles = [math.tau * index / 6 for index in range(6)]
    # Start behind the plate face (depth 13 mm). The socket floor stays
    # ahead of the plate so the drive remains visible after mounting.
    profiles = ((0.012, 0.006), (0.016, 0.005),
                (0.016, 0.0028), (0.0144, 0.0028))
    rings = [
        [mesh.verts.new((radius * math.cos(angle), -depth,
                         z + radius * math.sin(angle))) for angle in angles]
        for depth, radius in profiles
    ]
    mesh.faces.new(reversed(rings[0]))
    for rear, front in zip(rings, rings[1:]):
        for index in range(6):
            following = (index + 1) % 6
            mesh.faces.new((rear[index], rear[following], front[following], front[index]))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def mounting_washer(z):
    """Make a chamfered annulus seated partly inside the mounting plate."""
    mesh = bmesh.new()
    angles = [math.tau * index / 12 for index in range(12)]
    profiles = ((0.0125, 0.009), (0.014, 0.009), (0.0145, 0.0085),
                (0.0145, 0.0045), (0.0125, 0.0045))
    rings = [
        [mesh.verts.new((radius * math.cos(angle), -depth,
                         z + radius * math.sin(angle))) for angle in angles]
        for depth, radius in profiles
    ]
    for rear, front in zip(rings, rings[1:] + rings[:1]):
        for index in range(12):
            following = (index + 1) % 12
            mesh.faces.new((rear[index], rear[following], front[following], front[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--mounting-washers", action="store_true")
    variants.add_argument("--beveled-hood", action="store_true")
    variants.add_argument("--satin-diffuser", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Mounting plane at Y=0. The hood and lens project toward -Y (+Z in glTF).
    plate = chamfered_shell([
        (0.116, -0.105, 0.105, 0.010, 0.000, 0.000),
        (0.120, -0.105, 0.105, 0.010, 0.009, 0.009),
        (0.116, -0.101, 0.101, 0.008, 0.013, 0.013),
    ])
    add_part(mesh, colors, plate, (0.27, 0.31, 0.32))

    # The top of the rim projects farther than the bottom to form the rain hood.
    hood_profiles = [
        (0.118, -0.064, 0.062, 0.013, 0.011, 0.011),
        (0.140, -0.075, 0.075, 0.013, 0.083, 0.123),
        (0.135, -0.070, 0.066, 0.011, 0.094, 0.135),
    ]
    if args.beveled_hood:
        # Cast a 3 mm lead-in around the aperture so the edge catches
        # grazing light while the original outer profile sets the footprint.
        hood_profiles.extend([
            (0.119, -0.056, 0.046, 0.011, 0.094, 0.135),
            (0.116, -0.053, 0.043, 0.010, 0.091, 0.132),
        ])
    else:
        hood_profiles.append((0.116, -0.053, 0.043, 0.010, 0.094, 0.135))
    hood_profiles.append(recess_profile(0.109, -0.049, 0.037, 0.009, 0.0875))
    body = chamfered_shell(hood_profiles)
    add_part(mesh, colors, body, (0.34, 0.39, 0.40))

    # Seat each rear face into its support so only the exposed seal and lens read.
    gasket = chamfered_shell([
        recess_profile(0.107, -0.047, 0.035, 0.009, 0.087),
        recess_profile(0.105, -0.045, 0.033, 0.008, 0.093),
    ])
    add_part(mesh, colors, gasket, (0.095, 0.105, 0.10))

    # Inset the lens 4 mm on each edge to expose a continuous dark seal.
    lens = chamfered_shell([
        recess_profile(0.096, -0.037, 0.025, 0.009, 0.092),
        recess_profile(0.092, -0.033, 0.021, 0.007, 0.097),
    ], lens_profile=(
        (0.12, 0.002), (0.20, 0.006), (0.29, 0.002),
        (0.41, 0.003), (0.50, 0.007), (0.59, 0.003),
        (0.71, 0.002), (0.80, 0.006), (0.88, 0.002),
    ))
    add_part(mesh, colors, lens, LENS_COLOR)

    for z in (-0.087, 0.087):
        if args.mounting_washers:
            add_part(mesh, colors, mounting_washer(z), (0.39, 0.41, 0.40))
        add_part(mesh, colors, socket_head(z), (0.52, 0.54, 0.53))

    filename = WASHER_FILENAME if args.mounting_washers else FILENAME
    if args.beveled_hood:
        filename = HOOD_FILENAME
    if args.satin_diffuser:
        filename = DIFFUSER_FILENAME
    # Use an opaque satin response for the molded diffuser on this unlit prop.
    finishes = (("SatinDiffuser", (LENS_COLOR,), 0.34, 0.0),) if args.satin_diffuser else ()
    finalize_and_export(filename, mesh, colors, roughness=0.78,
                        metallic=0.0, illustrative=True, finishes=finishes)


if __name__ == "__main__":
    main()
