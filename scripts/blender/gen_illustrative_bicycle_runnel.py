"""Generate an unplaced, illustrative Seoul stair-side bicycle wheel channel."""
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-bicycle-runnel-illustrative.glb"
FLOOR = (0.44, 0.47, 0.48)
STEEL = (0.53, 0.56, 0.57)
RIM = (0.59, 0.62, 0.63)


def channel_section(lip_height):
    """Closed profile in across-channel and vertical coordinates, in meters."""
    return (
        (-0.093, 0.000, STEEL),
        (0.093, 0.000, STEEL),
        (0.093, lip_height - 0.003, STEEL),
        (0.090, lip_height, RIM),
        (0.083, lip_height, RIM),
        (0.075, 0.006, FLOOR),
        (-0.075, 0.006, FLOOR),
        (-0.083, lip_height, RIM),
        (-0.090, lip_height, RIM),
        (-0.093, lip_height - 0.003, STEEL),
    )


def main():
    clear_scene()
    mesh, colors, sections = bmesh.new(), {}, []
    # X rises from the lower landing. Lower lips open up the two wheel entries.
    for x, lip_height in ((0, 0.010), (0.12, 0.035), (1.68, 0.035), (1.8, 0.010)):
        section = []
        for y, z, color in channel_section(lip_height):
            vertex = mesh.verts.new((x, y, x * 0.5 + z))
            colors[vertex] = color
            section.append(vertex)
        sections.append(section)

    for lower, upper in zip(sections, sections[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(list(reversed(sections[0])))
    mesh.faces.new(sections[-1])

    finalize_and_export(FILENAME, mesh, colors, roughness=0.52, metallic=0.55,
                        illustrative=True)


if __name__ == "__main__":
    main()
