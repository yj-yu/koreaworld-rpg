"""Generate an unplaced concrete splash block for a generic Seoul alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_splash_block_dished_channel.py
Append `-- --smooth-shoulders` to export the unplaced alternate model.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-splash-block-illustrative-dished-channel.glb"
CONCRETE = (0.53, 0.52, 0.49)


def main(smooth_shoulders=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    sections = []
    # Z=0 is the underside. Negative Y runs from the wall to the outlet.
    # The raised rear dam blends into the channel, which falls to a low outlet.
    # Ease the shoulders down in stages and fan the trough into a low outlet.
    for distance, rim, floor, runoff_shade, flare, dish in (
        (0.000, 0.075, 0.062, 0.92, 0.000, 0.002),
        (0.035, 0.075, 0.046, 0.74, 0.000, 0.010),
        (0.420, 0.067, 0.027, 0.83, 0.000, 0.009),
        (0.480, 0.055, 0.021, 0.85, 0.004, 0.006),
        (0.540, 0.031, 0.015, 0.88, 0.013, 0.003),
        (0.580, 0.018, 0.010, 0.90, 0.019, 0.001),
    ):
        # Two facets roll the outer shoulder into the top of the cast rim.
        half_profile = (
            (0.140, 0.000), (0.140, rim - 0.013),
            (0.137, rim - 0.005), (0.129, rim),
            (0.109 + flare, rim), (0.102 + flare, rim - 0.005),
            (0.084 + flare, floor), (0.043 + flare / 2, floor - dish * 0.75),
        )
        # Round the channel into a shallow center trough that flattens at the mouth.
        profile = (half_profile + ((0.0, floor - dish),)
                   + tuple((-x, z) for x, z in reversed(half_profile)))
        section = [mesh.verts.new((x, -distance, z)) for x, z in profile]
        sections.append(section)
        # Keep the cast shoulders light and concentrate the runoff stain
        # on the channel floor below the inlet.
        half_shades = (0.94, 0.97, 1.01, 1.06, 1.03, 0.99,
                       (runoff_shade + 1.0) / 2, runoff_shade)
        shades = half_shades + (runoff_shade * 0.95,) + half_shades[::-1]
        for vertex, shade in zip(section, shades):
            colors[vertex] = tuple(channel * shade for channel in CONCRETE)

    mesh.faces.new(sections[0])
    mesh.faces.new(sections[-1][::-1])
    # Smooth the two curved shoulder strips. The side, rim and end caps
    # retain their own normals so the cast profile keeps its crisp breaks.
    shoulder_strips = {1, 2, len(sections[0]) - 4, len(sections[0]) - 3}
    for rear, front in zip(sections, sections[1:]):
        for index in range(len(rear)):
            next_index = (index + 1) % len(rear)
            face = mesh.faces.new((rear[index], rear[next_index],
                                   front[next_index], front[index]))
            face.smooth = smooth_shoulders and index in shoulder_strips
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    filename = "seoul-splash-block-illustrative-smooth-shoulders.glb" if smooth_shoulders else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.89, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--smooth-shoulders", action="store_true")
    main(parser.parse_args(args).smooth_shoulders)
