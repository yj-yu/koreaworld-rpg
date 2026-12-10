"""Export an illustrative timber bollard for an unplaced Seoul park path edge.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_timber_bollard.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-park-timber-bollard-illustrative.glb"
TIMBER = (0.44, 0.31, 0.20)
KERF = (0.29, 0.20, 0.14)
CROWN = (0.50, 0.37, 0.25)


def build_bollard():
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
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(rings[-1])
    return mesh, colors


if __name__ == "__main__":
    clear_scene()
    mesh, colors = build_bollard()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.78, metallic=0, illustrative=True)
