"""Export an original, unplaced market wash basin (시장 다라이).

Append `-- --foot-ring` to export the variant with a recessed underside.
Append `-- --rim-grips` to add molded lifting grips to that variant.
"""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-basin-illustrative.glb"
FOOT_RING_FILENAME = "seoul-market-basin-illustrative-foot-ring.glb"
RIM_GRIPS_FILENAME = "seoul-market-basin-illustrative-rim-grips.glb"
SEGMENTS = 24
GREEN = (0.19, 0.40, 0.29)
RIM = (0.23, 0.45, 0.33)
PROFILE = (
    (0.148, 0.000, GREEN),  # Ground-contact foot
    (0.155, 0.004, GREEN),
    (0.159, 0.016, GREEN),
    (0.186, 0.136, GREEN),  # Tapered outer wall
    (0.193, 0.137, GREEN),  # Underside of the projecting lip
    (0.195, 0.141, RIM),
    (0.195, 0.146, RIM),
    (0.191, 0.150, RIM),
    (0.183, 0.150, RIM),
    (0.180, 0.146, GREEN),
    (0.152, 0.024, GREEN),  # Rounded transition to the inner floor
    (0.146, 0.014, GREEN),
    (0.137, 0.010, GREEN),
)


# Maximum extension at each lip station on the grip centerline (metres).
# The underside flares out from the wall and the top fades into the inner lip.
GRIP_EXTENSION = {
    (0.193, 0.137): 0.014,
    (0.195, 0.141): 0.018,
    (0.195, 0.146): 0.018,
    (0.191, 0.150): 0.015,
}


def main(foot_ring=False, rim_grips=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    profile = PROFILE
    if foot_ring or rim_grips:
        # Trace the recessed underside outward to the original outer heel.
        profile = (
            (0.137, 0.005, GREEN),
            (0.141, 0.002, GREEN),
            (0.143, 0.000, GREEN),
            *PROFILE,
        )
    # Follow the shell from the underside, over the lip and down to the inner floor.
    for radius, height, color in profile:
        ring = []
        extension = GRIP_EXTENSION.get((radius, height), 0.0) if rim_grips else 0.0
        for segment in range(SEGMENTS):
            angle = tau * segment / SEGMENTS
            # Opposed grip pads taper into the round rim over about 35 degrees.
            grip = max(0.0, 1.0 - (sin(angle) / 0.57) ** 2) ** 2
            ring_radius = radius + extension * grip
            vertex = mesh.verts.new((ring_radius * cos(angle),
                                     ring_radius * sin(angle), height))
            ring.append(vertex)
            colors[vertex] = color
        rings.append(ring)

    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(SEGMENTS):
            next_index = (index + 1) % SEGMENTS
            face = mesh.faces.new((lower[index], lower[next_index],
                                   upper[next_index], upper[index]))
            face.smooth = True
    mesh.faces.new(rings[-1])

    filename = FOOT_RING_FILENAME if foot_ring else FILENAME
    if rim_grips:
        filename = RIM_GRIPS_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.52, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--foot-ring", action="store_true")
    variants.add_argument("--rim-grips", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(foot_ring=args.foot_ring, rim_grips=args.rim_grips)
