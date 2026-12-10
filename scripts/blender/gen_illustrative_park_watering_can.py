"""Generate an original, unplaced watering can for a Seoul park service area."""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_seoul_street_furniture as furniture
from gen_illustrative_dock_bumper import ring_solid

FILENAME = "seoul-park-watering-can-illustrative.glb"
GREEN = (0.26, 0.46, 0.36)
CHARCOAL = (0.24, 0.26, 0.25)


def reservoir(open_top):
    """Make an elliptical body with a rolled fill lip and a recessed interior."""
    # X radius, Y radius, height, center X.
    profile = [
        (0.115, 0.081, 0.000, 0),
        (0.126, 0.090, 0.011, 0),
        (0.129, 0.093, 0.152, 0),
        (0.122, 0.087, 0.184, 0),
        (0.109, 0.077, 0.201, 0),
        (0.057, 0.048, 0.208, 0.023),
        (0.056, 0.047, 0.218, 0.023),
        (0.052, 0.043, 0.221, 0.023),
    ]
    if open_top:
        profile.extend([
            (0.047, 0.038, 0.219, 0.023),
            (0.046, 0.037, 0.207, 0.023),
            (0.112, 0.078, 0.176, 0),
            (0.119, 0.083, 0.149, 0),
            (0.116, 0.081, 0.022, 0),
            (0.107, 0.074, 0.011, 0),
        ])
    return ring_solid([
        [(x + rx * math.cos(angle), ry * math.sin(angle), z)
         for angle in (math.tau * i / 20 for i in range(20))]
        for rx, ry, z, x in profile
    ])


def grip():
    """Sweep an oval tube along a C-shaped carrying grip."""
    sections = []
    for step in range(11):
        angle = math.radians(-12 + 262 * step / 10)
        center = Vector((-0.123 - 0.099 * math.sin(angle), 0,
                         0.159 - 0.117 * math.cos(angle)))
        normal = Vector((-0.117 * math.sin(angle), 0,
                         -0.099 * math.cos(angle))).normalized()
        sections.append([
            center + normal * (0.010 * math.cos(side * math.tau / 8))
            + Vector((0, 0.015 * math.sin(side * math.tau / 8), 0))
            for side in range(8)
        ])
    return ring_solid(sections)


def main(output_dir, blockout):
    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    furniture.add_part(mesh, colors, reservoir(not blockout), GREEN, smooth=True)
    furniture.add_part(mesh, colors, grip(), GREEN, smooth=True)

    root = Vector((0.113, 0, 0.065))
    outlet = Vector((0.310, 0, 0.252))
    axis = (outlet - root).normalized()
    rotation = Vector((0, 0, 1)).rotation_difference(axis).to_matrix()
    stem = furniture.make_cyl(0.027, 0.014, (outlet - root).length, 12,
                              (root + outlet) / 2, rot=rotation)
    furniture.add_part(mesh, colors, stem, GREEN, smooth=True)

    # Broad spray head with a shallow inset face.
    rose = ring_solid([
        [outlet + rotation @ Vector((r * math.cos(angle), r * math.sin(angle), z))
         for angle in (math.tau * i / 16 for i in range(16))]
        for r, z in ((0.0145, -0.004), (0.018, 0.014), (0.039, 0.030),
                     (0.039, 0.037), (0.035, 0.039), (0.032, 0.035))
    ])
    furniture.add_part(mesh, colors, rose, CHARCOAL)

    output_dir.mkdir(parents=True, exist_ok=True)
    furniture.OUT_DIR = str(output_dir)
    filename = "watering-can-blockout.glb" if blockout else FILENAME
    furniture.finalize_and_export(filename, mesh, colors, roughness=0.58,
                                  metallic=0, illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path(furniture.OUT_DIR))
    parser.add_argument("--blockout", action="store_true")
    main(**vars(parser.parse_args(args)))
