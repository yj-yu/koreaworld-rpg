"""Generate an original, unplaced twig broom for a Seoul market service alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_twig_broom.py
"""
import math
import random
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-market-twig-broom-illustrative.glb"
HANDLE = (0.55, 0.40, 0.24)
CORD = (0.64, 0.54, 0.38)
TWIGS = ((0.43, 0.31, 0.20), (0.53, 0.39, 0.25), (0.59, 0.44, 0.29),
         (0.48, 0.35, 0.23), (0.61, 0.47, 0.32))


def tapered_sections(sections, sides):
    """Build a closed section mesh from (x, y, z, x radius, y radius) rings."""
    mesh = bmesh.new()
    angles = [math.tau * index / sides for index in range(sides)]
    rings = [
        [mesh.verts.new((x + rx * math.cos(angle), y + ry * math.sin(angle), z))
         for angle in angles]
        for x, y, z, rx, ry in sections
    ]
    for lower, upper in zip(rings, rings[1:]):
        for index in range(sides):
            following = (index + 1) % sides
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(tuple(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    return mesh


def add_twig_fan(mesh, colors):
    rng = random.Random(762)
    for row in (-1, 0, 1):
        for index in range(13):
            fan = (index - 6) / 6
            tip_x = fan * 0.142 + rng.uniform(-0.005, 0.005)
            tip_y = row * 0.031 + rng.uniform(-0.007, 0.007)
            tip_z = 0.0 if row == 0 and index in (3, 9) else rng.uniform(0.004, 0.035)
            radius = rng.uniform(0.004, 0.006)
            twig = tapered_sections([
                (tip_x, tip_y, tip_z, 0.0016, 0.0016),
                (tip_x * 0.79, tip_y * 0.96, 0.127, radius, radius),
                (tip_x * 0.23, tip_y * 0.50, 0.329, radius, radius),
                (tip_x * 0.12, tip_y * 0.35, 0.380, radius * 0.55, radius * 0.55),
            ], 4)
            add_part(mesh, colors, twig, rng.choice(TWIGS))


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    shaft = make_cyl(0.014, 0.012, 0.84, 10, (0, 0, 0.70))
    add_part(mesh, colors, shaft, HANDLE, smooth=True)
    # Packed inner bundles fill the head at a distance. Stagger the tapered
    # ends so exposed gaps between twigs never reveal one continuous flat hem.
    for index, end in zip(range(-2, 3), (0.053, 0.037, 0.026, 0.048, 0.034)):
        bundle = tapered_sections([
            (index * 0.043, 0, end, 0.010, 0.013),
            (index * 0.037, 0, 0.135, 0.025, 0.025),
            (index * 0.015, 0, 0.280, 0.015, 0.020),
            (index * 0.008, 0, 0.382, 0.010, 0.015),
        ], 6)
        add_part(mesh, colors, bundle, (0.40, 0.28, 0.17), smooth=True)
    add_twig_fan(mesh, colors)

    # Two pairs of cord turns cinch the twig ends to the handle.
    for z, rx, ry in ((0.329, 0.039, 0.026), (0.366, 0.031, 0.022)):
        for offset in (-0.0026, 0.0026):
            wrap = tapered_sections([
                (0, 0, z + offset - 0.0023, rx - 0.002, ry - 0.002),
                (0, 0, z + offset, rx, ry),
                (0, 0, z + offset + 0.0023, rx - 0.002, ry - 0.002),
            ], 12)
            add_part(mesh, colors, wrap, CORD, smooth=True)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.85, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
