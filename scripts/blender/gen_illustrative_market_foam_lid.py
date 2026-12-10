"""Generate an unplaced, illustrative lid for the Seoul seafood-market foam box.

The local origin is the center of the seating plane. In Blender, move the lid
up 0.230 m to seat it on seoul-market-foam-box-illustrative.glb.
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_market_foam_box import BASE, FOAM, bridge
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-foam-lid-illustrative.glb"

# Half width, half depth, corner cut, height above the seating plane, color.
# The underside plug locates the lid within the opening. The wider shoulder
# rests on the top of the rim and overhangs it for lifting.
PROFILE = (
    (0.246, 0.136, 0.013, -0.009, BASE),
    (0.252, 0.142, 0.015, -0.005, FOAM),
    (0.254, 0.144, 0.016, 0.000, FOAM),
    (0.301, 0.191, 0.022, 0.000, FOAM),
    (0.307, 0.197, 0.023, 0.006, FOAM),
    (0.307, 0.197, 0.023, 0.023, FOAM),
    (0.299, 0.189, 0.020, 0.031, FOAM),
    (0.274, 0.164, 0.018, 0.031, FOAM),
    (0.266, 0.156, 0.015, 0.024, FOAM),
)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    for x, y, cut, z, color in PROFILE:
        outline = (
            (-x + cut, -y), (x - cut, -y), (x, -y + cut), (x, y - cut),
            (x - cut, y), (-x + cut, y), (-x, y - cut), (-x, -y + cut),
        )
        ring = [mesh.verts.new((px, py, z)) for px, py in outline]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper)
    mesh.faces.new(rings[-1])

    finalize_and_export(FILENAME, mesh, colors, roughness=0.88, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
