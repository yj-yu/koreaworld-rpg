"""Generate an illustrative, unplaced Seoul stream stepping stone.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_stepping_stone.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-stream-stepping-stone-illustrative.glb"

# Counterclockwise perimeter in meters. Chipped corners soften the outline
# without making the dressed tread slope.
OUTLINE = (
    (-0.33, -0.32), (0.26, -0.34), (0.45, -0.22), (0.41, 0.21),
    (0.29, 0.33), (-0.24, 0.34), (-0.45, 0.22), (-0.42, -0.20),
)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    # Darker lower stone suggests dampness; the top shoulder catches light.
    # The lower color is baked and independent of scene water level.
    for height, scale, gray in (
        (0.00, 0.91, 0.35),
        (0.15, 1.00, 0.42),
        (0.36, 0.98, 0.53),
        (0.40, 0.89, 0.60),
    ):
        ring = []
        for index, (x, y) in enumerate(OUTLINE):
            vertex = mesh.verts.new((x * scale, y * scale, height))
            tone = gray + (0.01, -0.015, 0.005, 0.02)[index % 4]
            colors[vertex] = (tone + 0.015, tone, tone - 0.035)
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(OUTLINE)):
            next_index = (index + 1) % len(OUTLINE)
            mesh.faces.new((lower[index], lower[next_index], upper[next_index], upper[index]))
    mesh.faces.new(rings[-1])
    finalize_and_export(FILENAME, mesh, colors, roughness=0.9, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
