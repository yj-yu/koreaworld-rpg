"""Generate an unplaced concrete splash block for a generic Seoul alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_splash_block.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-splash-block-illustrative.glb"
CONCRETE = (0.53, 0.52, 0.49)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    sections = []
    # Z=0 is the underside. Negative Y runs from the wall to the outlet.
    # The raised rear dam blends into the channel, which falls to a low outlet.
    # Flare the last section so the discharge spreads as the side lips drop.
    for distance, rim, floor, runoff_shade, flare in (
        (0.000, 0.075, 0.062, 0.92, 0.000),
        (0.035, 0.075, 0.046, 0.74, 0.000),
        (0.420, 0.067, 0.027, 0.83, 0.000),
        (0.580, 0.022, 0.014, 0.89, 0.019),
    ):
        half_profile = (
            (0.140, 0.000), (0.138, rim - 0.006), (0.132, rim),
            (0.109 + flare, rim), (0.102 + flare, rim - 0.005), (0.084 + flare, floor),
        )
        profile = half_profile + tuple((-x, z) for x, z in reversed(half_profile))
        section = [mesh.verts.new((x, -distance, z)) for x, z in profile]
        sections.append(section)
        # Keep the cast shoulders light and concentrate the runoff stain
        # on the channel floor below the inlet.
        half_shades = (0.94, 0.98, 1.06, 1.03, 0.99, runoff_shade)
        for vertex, shade in zip(section, half_shades + half_shades[::-1]):
            colors[vertex] = tuple(channel * shade for channel in CONCRETE)

    mesh.faces.new(sections[0])
    mesh.faces.new(sections[-1][::-1])
    for rear, front in zip(sections, sections[1:]):
        for index in range(len(rear)):
            next_index = (index + 1) % len(rear)
            mesh.faces.new((rear[index], rear[next_index],
                            front[next_index], front[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.89, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
