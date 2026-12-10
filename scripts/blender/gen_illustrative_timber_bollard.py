"""Export an illustrative timber bollard for an unplaced Seoul park path edge.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_timber_bollard.py
Append -- --end-grain to export the separate cut-face variant.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-park-timber-bollard-illustrative.glb"
END_GRAIN_FILENAME = "seoul-park-timber-bollard-illustrative-end-grain.glb"
TIMBER = (0.44, 0.31, 0.20)
KERF = (0.29, 0.20, 0.14)
CROWN = (0.50, 0.37, 0.25)


def bridge_rings(mesh, lower, upper):
    for index in range(len(lower)):
        following = (index + 1) % len(lower)
        mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))


def add_end_grain(mesh, colors, rim):
    # Coplanar rings carry the cut-face color. The offset pith and oval
    # bands suggest a sawn post while keeping the original crown outline.
    pith_x, pith_y = -0.012, 0.009
    height = rim[0].co.z
    outer = rim
    for radius, shade in ((0.025, 0.90), (0.021, 1.01), (0.015, 0.91),
                          (0.011, 1.02), (0.006, 0.92)):
        inner = []
        for index in range(len(rim)):
            angle = (index - 1.5) * pi / 4
            inner.append(mesh.verts.new((pith_x + radius * cos(angle),
                                         pith_y + 0.82 * radius * sin(angle), height)))
        colors.update(dict.fromkeys(inner, tuple(channel * shade for channel in CROWN)))
        bridge_rings(mesh, outer, inner)
        outer = inner
    mesh.faces.new(outer)


def build_bollard(end_grain=False):
    mesh, colors = bmesh.new(), {}
    # Z=0 is grade. The 8 mm chamfers continue through a routed groove,
    # and the four crown slopes shed water away from the small end face.
    profile = (
        (-0.180, 0.080, TIMBER),
        (0.627, 0.080, TIMBER),
        (0.631, 0.076, KERF),
        (0.637, 0.076, KERF),
        (0.641, 0.080, TIMBER),
        (0.739, 0.080, TIMBER),
        (0.780, 0.040, CROWN),
    )
    rings = []
    for height, half_width, color in profile:
        shoulder = half_width - 0.008
        outline = (
            (shoulder, -half_width), (half_width, -shoulder),
            (half_width, shoulder), (shoulder, half_width),
            (-shoulder, half_width), (-half_width, shoulder),
            (-half_width, -shoulder), (-shoulder, -half_width),
        )
        ring = [mesh.verts.new((x, y, height)) for x, y in outline]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        bridge_rings(mesh, lower, upper)
    if end_grain:
        add_end_grain(mesh, colors, rings[-1])
    else:
        mesh.faces.new(rings[-1])
    return mesh, colors


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--end-grain", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build_bollard(end_grain=args.end_grain)
    filename = END_GRAIN_FILENAME if args.end_grain else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.78, metallic=0, illustrative=True)
