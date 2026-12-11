"""Export an original terracotta planter for a fictional Seoul alley."""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-terracotta-planter-illustrative.glb"
THROWN_FILENAME = "seoul-terracotta-planter-illustrative-throwing-ridges.glb"
SEGMENTS = 32
CLAY = (0.61, 0.35, 0.25)

# Radius, height and clay tint, from the underside around the rim to the drain.
PROFILE = (
    (0.009, 0.007, 0.83),
    (0.069, 0.007, 0.88),
    (0.072, 0.000, 0.90),
    (0.078, 0.000, 0.94),
    (0.081, 0.007, 0.99),
    (0.084, 0.013, 1.00),
    (0.101, 0.140, 1.02),
    (0.104, 0.145, 1.04),
    (0.103, 0.153, 1.07),
    (0.101, 0.155, 1.08),
    (0.096, 0.155, 1.06),
    (0.093, 0.152, 1.00),
    (0.092, 0.141, 0.96),
    (0.075, 0.028, 0.94),
    (0.070, 0.023, 0.91),
    (0.010, 0.019, 0.88),
    (0.008, 0.017, 0.84),
    (0.008, 0.009, 0.82),
)
BLOCKOUT = (
    (0.078, 0.000, 1.0),
    (0.104, 0.155, 1.0),
    (0.094, 0.155, 1.0),
    (0.071, 0.019, 1.0),
)
# The inner wall carries three low ridges. The outer wall and drain profile
# stay identical to the plain planter.
THROWING_RIDGES = (
    (0.0885, 0.118, 0.956),
    (0.0868, 0.112, 0.968),
    (0.0869, 0.107, 0.951),
    (0.0846, 0.092, 0.952),
    (0.0825, 0.085, 0.963),
    (0.0827, 0.079, 0.948),
    (0.0804, 0.064, 0.947),
    (0.0781, 0.056, 0.958),
    (0.0783, 0.050, 0.944),
)
THROWN_PROFILE = PROFILE[:13] + THROWING_RIDGES + PROFILE[13:]


def build_planter(profile, blockout):
    mesh, colors = bmesh.new(), {}
    rings = []
    for radius, height, tint in profile:
        ring = []
        for i in range(SEGMENTS):
            angle = tau * i / SEGMENTS
            # Lift both edges of the bearing ring at four outlets.
            outlet = not blockout and height == 0 and i % (SEGMENTS // 4) in (0, 1, 7)
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle),
                                     0.004 if outlet else height))
            colors[vertex] = tuple(channel * tint for channel in CLAY)
            ring.append(vertex)
        rings.append(ring)

    if blockout:
        mesh.faces.new(reversed(rings[0]))
        mesh.faces.new(rings[-1])
    else:
        rings.append(rings[0])

    for lower, upper in zip(rings, rings[1:]):
        for i in range(SEGMENTS):
            j = (i + 1) % SEGMENTS
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = lower[i].co.z != upper[i].co.z

    mesh.normal_update()
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--throwing-ridges", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    plain_path = (Path(OUT_DIR) / FILENAME).resolve()
    thrown_path = (Path(OUT_DIR) / THROWN_FILENAME).resolve()
    default_path = thrown_path if args.throwing_ridges else plain_path
    output = (args.output or default_path).resolve()
    if output in (plain_path, thrown_path) and (args.blockout or output != default_path):
        parser.error("output would overwrite a different planter variant")

    clear_scene()
    profile = THROWN_PROFILE if args.throwing_ridges else PROFILE
    mesh, colors = build_planter(BLOCKOUT if args.blockout else profile, args.blockout)
    finalize_and_export(str(output), mesh, colors, roughness=0.78,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
