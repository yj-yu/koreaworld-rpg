"""Export an original, unplaced market padlock in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_padlock.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

BRASS = (0.60, 0.45, 0.26)
STEEL = (0.65, 0.68, 0.70)
SOCKET_RIM = (0.31, 0.26, 0.20)
FILENAME = "seoul-market-padlock-illustrative.glb"


def shackle(arc_steps, sides):
    """Sweep one continuous tube from one embedded end to the other."""
    part = bmesh.new()
    radius, thickness, spring_height = 0.014, 0.0035, 0.047
    sections = [(0.0, 0.032)]
    sections.extend((math.pi * i / arc_steps, spring_height) for i in range(arc_steps + 1))
    sections.append((math.pi, 0.032))
    rings = []
    for angle, height in sections:
        ring = []
        for side in range(sides):
            phase = math.tau * side / sides
            radial = radius + thickness * math.cos(phase)
            ring.append(part.verts.new((radial * math.cos(angle), thickness * math.sin(phase),
                                        height + radial * math.sin(angle))))
        rings.append(ring)
    for first, second in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            part.faces.new((first[side], first[following], second[following], second[side]))
    part.faces.new(rings[0])
    part.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(part, faces=part.faces)
    return part


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    body = make_box(0.052, 0.019, 0.036, (0, 0, 0.018))
    bmesh.ops.bevel(body, geom=list(body.edges), offset=0.0016, segments=2,
                   profile=0.5, affect="EDGES")
    add_part(mesh, colors, body, BRASS)
    for x in (-0.014, 0.014):
        # Model the exposed rim where the shackle enters the top face.
        rim = make_cyl(0.0048, 0.0043, 0.0008, 12, (x, 0, 0.0361))
        add_part(mesh, colors, rim, SOCKET_RIM)
    add_part(mesh, colors, shackle(12, 8), STEEL, smooth=True)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.43, metallic=0.72,
                        illustrative=True, finishes=(("Steel", (STEEL,), 0.30, 0.84),))


if __name__ == "__main__":
    main()
