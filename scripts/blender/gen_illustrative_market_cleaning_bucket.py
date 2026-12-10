"""Generate an original, unplaced cleaning bucket for a generic Seoul market alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_cleaning_bucket.py
"""
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-market-cleaning-bucket-illustrative.glb"
PLASTIC = (0.27, 0.40, 0.36)
RIM = (0.33, 0.47, 0.42)
INTERIOR = (0.24, 0.36, 0.32)
STEEL = (0.61, 0.63, 0.62)


def capped_rings(mesh, colors, rings, smooth=False):
    """Join equal-size rings and cap both ends."""
    sections = []
    for points, color in rings:
        section = [mesh.verts.new(point) for point in points]
        colors.update(dict.fromkeys(section, color))
        sections.append(section)
    mesh.faces.new(sections[0][::-1])
    for start, end in zip(sections, sections[1:]):
        for index in range(len(start)):
            following = (index + 1) % len(start)
            face = mesh.faces.new((start[index], start[following], end[following], end[index]))
            face.smooth = smooth
    mesh.faces.new(sections[-1])


def build_shell(mesh, colors, profile):
    angles = [2 * pi * i / 24 for i in range(24)]
    rings = [
        ([(radius * cos(a), radius * sin(a), height) for a in angles], shade)
        for radius, height, shade in profile
    ]
    capped_rings(mesh, colors, rings, smooth=True)


def add_handle(mesh, colors):
    # Raised bail in the XZ plane. Its ends are enclosed by the molded hinge bosses.
    arc_radius = 0.149
    arc_height = 0.227
    wire_radius = 0.0025
    tube_angles = [2 * pi * i / 6 for i in range(6)]
    rings = []
    for step in range(17):
        angle = pi * step / 16
        points = [
            ((arc_radius + wire_radius * cos(t)) * cos(angle),
             wire_radius * sin(t),
             arc_height + (arc_radius + wire_radius * cos(t)) * sin(angle))
            for t in tube_angles
        ]
        rings.append((points, STEEL))
    capped_rings(mesh, colors, rings, smooth=True)

    for side in (-1, 1):
        add_part(mesh, colors, make_box(0.013, 0.032, 0.026, (side * 0.1495, 0, arc_height)), RIM)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Cross-section runs from the underside up the tapered wall, across the
    # rolled lip, and down to the interior floor. Coordinates are design metres.
    build_shell(mesh, colors, (
        (0.103, 0.000, PLASTIC), (0.110, 0.005, PLASTIC),
        (0.148, 0.240, PLASTIC), (0.154, 0.242, RIM),
        (0.156, 0.247, RIM), (0.153, 0.252, RIM),
        (0.144, 0.252, RIM), (0.141, 0.248, RIM),
        (0.141, 0.240, INTERIOR), (0.105, 0.019, INTERIOR),
        (0.100, 0.013, INTERIOR),
    ))
    add_handle(mesh, colors)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(
        FILENAME, mesh, colors, roughness=0.62, metallic=0,
        illustrative=True, finishes=(("WireBail", (STEEL,), 0.42, 0.65),),
    )


if __name__ == "__main__":
    main()
