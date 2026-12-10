"""Export the unplaced market foam lid with a molded center panel."""
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_market_foam_lid import FOAM, PROFILE, bridge
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-foam-lid-illustrative-raised-panel.glb"

# Raise the center 5 mm while keeping it 2 mm below the perimeter.
# The tapered transition catches light with the same matte foam material.
PANEL = (
    (0.201, 0.102, 0.030, 0.024, FOAM),
    (0.195, 0.096, 0.028, 0.029, FOAM),
)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    for x, y, cut, z, color in (*PROFILE, *PANEL):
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
