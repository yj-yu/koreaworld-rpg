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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--mineral-ring", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    filename = MINERAL_FILENAME if args.mineral_ring else FILENAME
    output = (args.output or Path(OUT_DIR) / filename).resolve()

    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    segments = MINERAL_SEGMENTS if args.mineral_ring else BASE_SEGMENTS
    profile = [(*point, 0.0) for point in BLOCKOUT] if args.blockout else basin_profile(args.mineral_ring)
    for radius, height, shade, deposit in profile:
        ring = []
        for i in range(segments):
            angle = tau * i / segments
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle), height))
            # Leave breaks and thin sections around the waterline.
            coverage = max(0.0, 0.57 + 0.33 * cos(3 * angle + 0.4) + 0.22 * sin(5 * angle))
            blend = deposit * coverage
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
