"""Generate an original, unplaced plant saucer for a fictional Seoul alley."""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-plant-saucer-illustrative.glb"
MINERAL_FILENAME = "seoul-plant-saucer-illustrative-mineral-ring.glb"
PATCHY_FILENAME = "seoul-plant-saucer-illustrative-patchy-mineral.glb"
BASE_SEGMENTS = 24
MINERAL_SEGMENTS = 36
CLAY = (0.59, 0.34, 0.25)
MINERAL = (0.77, 0.69, 0.57)
# Radius, height and clay shade from the underside to the basin floor.
PROFILE = (
    (0.080, 0.003, 0.91),
    (0.085, 0.000, 0.88),
    (0.091, 0.000, 0.91),
    (0.094, 0.003, 0.97),
    (0.099, 0.007, 1.00),
    (0.112, 0.023, 1.03),
    (0.111, 0.027, 1.08),
    (0.106, 0.028, 1.10),
    (0.102, 0.025, 1.04),
    (0.093, 0.012, 0.98),
    (0.087, 0.009, 0.98),
)
BLOCKOUT = ((0.112, 0.000, 1.0), (0.112, 0.028, 1.0))


def basin_profile(mineral_ring):
    if not mineral_ring:
        return [(*point, 0.0) for point in PROFILE]

    # Insert color samples along the inner wall without changing its slope.
    upper = PROFILE[-3]
    lower = PROFILE[-2]
    stain = [
        (*(start + fraction * (end - start) for start, end in zip(upper, lower)), strength)
        for fraction, strength in ((0.37, 0.08), (0.50, 0.70), (0.65, 0.12))
    ]
    return [(*point, 0.0) for point in PROFILE[:-2]] + stain + [
        (*point, 0.0) for point in PROFILE[-2:]
    ]


def mineral_blend(ring_index, angle, deposit, patchy):
    # Leave breaks and thin sections around the waterline.
    coverage = max(0.0, 0.57 + 0.33 * cos(3 * angle + 0.4) + 0.22 * sin(5 * angle))
    if patchy:
        # Each sample on the inner slope has its own coverage, so the
        # chalky edge breaks up and trails downslope in a few spots.
        sectors = 0.42 + 0.36 * cos(3 * angle + 0.4) + 0.27 * sin(7 * angle + 0.6)
        upper_edge = len(PROFILE) - 2
        lower_edge = upper_edge + 2
        if ring_index == upper_edge:
            return 0.28 * max(0.0, sectors - 0.34)
        if ring_index == lower_edge:
            return 0.48 * max(0.0, sectors + 0.27 * sin(4 * angle) - 0.42)
        coverage = max(0.0, sectors - 0.14)
    return deposit * coverage


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--mineral-ring", action="store_true")
    mode.add_argument("--patchy-mineral", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    mineral_ring = args.mineral_ring or args.patchy_mineral
    filename = PATCHY_FILENAME if args.patchy_mineral else MINERAL_FILENAME if mineral_ring else FILENAME
    output = (args.output or Path(OUT_DIR) / filename).resolve()

    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    segments = MINERAL_SEGMENTS if mineral_ring else BASE_SEGMENTS
    profile = [(*point, 0.0) for point in BLOCKOUT] if args.blockout else basin_profile(mineral_ring)
    for ring_index, (radius, height, shade, deposit) in enumerate(profile):
        ring = []
        for i in range(segments):
            angle = tau * i / segments
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle), height))
            blend = mineral_blend(ring_index, angle, deposit, args.patchy_mineral)
            colors[vertex] = tuple(clay * shade * (1 - blend) + salt * blend
                                   for clay, salt in zip(CLAY, MINERAL))
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = lower[i].co.z != upper[i].co.z
    mesh.faces.new(rings[-1])

    mesh.normal_update()
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    finalize_and_export(str(output), mesh, colors, roughness=0.76,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
