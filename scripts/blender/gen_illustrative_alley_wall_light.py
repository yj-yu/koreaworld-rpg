"""Export an original, unplaced Seoul alley wall light in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_wall_light.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

FILENAME = "seoul-alley-wall-light-illustrative.glb"


def chamfered_shell(profiles, lens_rise=0.0):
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
    if lens_rise:
        ridge = []
        # Divide the top and bottom edges so the shallow ridge is part of the
        # closed lens mesh. The side walls share the added boundary vertices.
        for index in (0, 4):
            start, end = front_ring[index:index + 2]
            edge = mesh.edges.get((start, end))
            _, midpoint = bmesh.utils.edge_split(edge, start, 0.5)
            midpoint.co.y -= lens_rise
            ridge.append(midpoint)
        bmesh.utils.face_split(face, *ridge)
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


def main():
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
    body = chamfered_shell([
        (0.118, -0.064, 0.062, 0.013, 0.011, 0.011),
        (0.140, -0.075, 0.075, 0.013, 0.083, 0.123),
        (0.135, -0.070, 0.066, 0.011, 0.094, 0.135),
        (0.116, -0.053, 0.043, 0.010, 0.094, 0.135),
        recess_profile(0.109, -0.049, 0.037, 0.009, 0.0875),
    ])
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
    ], lens_rise=0.008)
    add_part(mesh, colors, lens, (0.80, 0.77, 0.65))

    for z in (-0.087, 0.087):
        add_part(mesh, colors, socket_head(z), (0.52, 0.54, 0.53))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.78,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
