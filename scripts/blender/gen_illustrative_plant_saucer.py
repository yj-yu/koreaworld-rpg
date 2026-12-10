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
SEGMENTS = 24
CLAY = (0.59, 0.34, 0.25)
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    output = (args.output or Path(OUT_DIR) / FILENAME).resolve()

    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    for radius, height, shade in BLOCKOUT if args.blockout else PROFILE:
        ring = []
        for i in range(SEGMENTS):
            angle = tau * i / SEGMENTS
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle), height))
            colors[vertex] = tuple(channel * shade for channel in CLAY)
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(SEGMENTS):
            j = (i + 1) % SEGMENTS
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
