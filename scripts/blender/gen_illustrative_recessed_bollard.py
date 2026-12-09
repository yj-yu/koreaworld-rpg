"""Generate an unplaced, illustrative Seoul sidewalk bollard.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_recessed_bollard.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-bollard-illustrative-recessed.glb"
SIDES = 12
SLEEVE = (0.24, 0.25, 0.26)
COLLAR = (0.17, 0.18, 0.19)
BAND = (0.87, 0.79, 0.56)

# Height and radius in meters. The narrow sloped shoulders frame an inset
# visibility band. The upper rings round the crown into a small flat top.
PROFILE = (
    (-0.30, 0.066, COLLAR),
    (0.0, 0.092, COLLAR),
    (0.022, 0.088, COLLAR),
    (0.036, 0.076, SLEEVE),
    (0.636, 0.074, SLEEVE),
    (0.644, 0.070, COLLAR),
    (0.645, 0.070, BAND),
    (0.715, 0.070, BAND),
    (0.716, 0.070, COLLAR),
    (0.724, 0.074, SLEEVE),
    (0.817, 0.074, SLEEVE),
    (0.839, 0.064, SLEEVE),
    (0.850, 0.043, SLEEVE),
)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    angles = [math.tau * i / SIDES for i in range(SIDES)]
    rings = []
    for height, radius, color in PROFILE:
        ring = [mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
                for angle in angles]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i])).smooth = True
    mesh.faces.new(rings[-1])

    # Keep the groove and collar shoulders crisp without faceting the sleeve.
    edges = {frozenset(edge.verts): edge for edge in mesh.edges}
    for ring in rings[1:10]:
        for i in range(SIDES):
            edges[frozenset((ring[i - 1], ring[i]))].smooth = False

    finalize_and_export(FILENAME, mesh, colors, roughness=0.68, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
