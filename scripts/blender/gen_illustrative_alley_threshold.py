"""Generate an illustrative, unplaced aluminum sill for a Seoul alley doorway.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_threshold.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-alley-threshold-illustrative.glb"
SPAN = 0.88
ALUMINUM = (0.62, 0.63, 0.64)


def build_threshold(grooved=True):
    # Cross-section in depth/height. The two ramps meet a flat central crown.
    profile = [(-0.065, 0), (-0.065, 0.002), (-0.042, 0.013)]
    if grooved:
        for center in (-0.032, -0.016, 0, 0.016, 0.032):
            profile.extend((
                (center - 0.003, 0.013),
                (center - 0.0018, 0.0114),
                (center + 0.0018, 0.0114),
                (center + 0.003, 0.013),
            ))
    profile.extend(((0.042, 0.013), (0.065, 0.002), (0.065, 0)))

    mesh, colors = bmesh.new(), {}
    ends = []
    for x in (-SPAN / 2, SPAN / 2):
        ring = []
        for y, z in profile:
            vertex = mesh.verts.new((x, y, z))
            ring.append(vertex)
            shade = 0.84 if z == 0.0114 else 1.0
            colors[vertex] = tuple(channel * shade for channel in ALUMINUM)
        ends.append(ring)

    left, right = ends
    mesh.faces.new(left[::-1])
    mesh.faces.new(right)
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        mesh.faces.new((left[index], left[following], right[following], right[index]))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    clear_scene()
    mesh, colors = build_threshold()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.48, metallic=0.68,
                        illustrative=True)


if __name__ == "__main__":
    main()
