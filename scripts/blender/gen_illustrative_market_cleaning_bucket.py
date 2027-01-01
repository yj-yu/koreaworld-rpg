"""Generate an original, unplaced cleaning bucket for a generic Seoul market alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_cleaning_bucket.py
Pass -- --molded-grip to export the separate molded-grip variant.
Pass -- --pour-spout to export the separate molded-spout variant.
"""
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-market-cleaning-bucket-illustrative.glb"
GRIP_FILENAME = "seoul-market-cleaning-bucket-illustrative-molded-grip.glb"
SPOUT_FILENAME = "seoul-market-cleaning-bucket-illustrative-pour-spout.glb"
PLASTIC = (0.27, 0.40, 0.36)
RIM = (0.33, 0.47, 0.42)
INTERIOR = (0.24, 0.36, 0.32)
STEEL = (0.61, 0.63, 0.62)
GRIP = (0.16, 0.22, 0.20)
BAIL_RADIUS = 0.149
BAIL_HEIGHT = 0.227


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


def build_shell(mesh, colors, profile, pour_spout):
    angles = [2 * pi * i / 24 for i in range(24)]
    rings = []
    for radius, height, shade in profile:
        points = []
        # Shape both faces of the lip together so the spout stays part of
        # the molded shell. Blend the projection into the upper wall.
        blend = min(1.0, max(0.0, (height - 0.185) / 0.055)) if pour_spout else 0.0
        for angle in angles:
            offset = abs(angle - pi / 2)
            lobe = blend * cos(3 * offset) ** 2 if offset < pi / 6 else 0.0
            reach = radius + 0.025 * lobe
            points.append((reach * cos(angle), reach * sin(angle), height - 0.008 * lobe))
        rings.append((points, shade))
    capped_rings(mesh, colors, rings, smooth=True)


def add_handle(mesh, colors):
    # Raised bail in the XZ plane. Its ends are enclosed by the molded hinge bosses.
    arc_radius = BAIL_RADIUS
    arc_height = BAIL_HEIGHT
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


def add_molded_grip(mesh, colors):
    # A fixed overmold follows the crown of the wire in its raised pose.
    # The two eased shoulders widen the contact area across the hand.
    profile = ((-3, 0.006), (-2.75, 0.010), (-2, 0.012), (-1, 0.012),
               (0, 0.011), (1, 0.012), (2, 0.012), (2.75, 0.010), (3, 0.006))
    section_angles = [2 * pi * index / 10 for index in range(10)]
    rings = []
    for offset, radius in profile:
        angle = pi / 2 + offset * pi / 16
        points = [
            ((BAIL_RADIUS + radius * cos(section)) * cos(angle),
             radius * sin(section),
             BAIL_HEIGHT + (BAIL_RADIUS + radius * cos(section)) * sin(angle))
            for section in section_angles
        ]
        rings.append((points, GRIP))
    capped_rings(mesh, colors, rings, smooth=True)


def main(molded_grip=False, pour_spout=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Cross-section runs from the underside up the tapered wall, across the
    # rolled lip, and down to the interior floor. Coordinates are design metres.
    profile = (
        (0.103, 0.000, PLASTIC), (0.110, 0.005, PLASTIC),
        (0.148, 0.240, PLASTIC), (0.154, 0.242, RIM),
        (0.156, 0.247, RIM), (0.153, 0.252, RIM),
        (0.144, 0.252, RIM), (0.141, 0.248, RIM),
        (0.141, 0.240, INTERIOR), (0.105, 0.019, INTERIOR),
        (0.100, 0.013, INTERIOR),
    )
    if pour_spout:
        # Add the matching inner and outer wall rings where the flare begins.
        profile = (*profile[:2], (0.1391, 0.185, PLASTIC), *profile[2:9],
                   (0.132, 0.185, INTERIOR), *profile[9:])
    build_shell(mesh, colors, profile, pour_spout)
    add_handle(mesh, colors)
    if molded_grip:
        add_molded_grip(mesh, colors)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    filename = GRIP_FILENAME if molded_grip else FILENAME
    if pour_spout:
        filename = SPOUT_FILENAME
    finalize_and_export(
        filename, mesh, colors, roughness=0.62, metallic=0,
        illustrative=True, finishes=(("WireBail", (STEEL,), 0.42, 0.65),),
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--molded-grip"], ["--pour-spout"]):
        raise SystemExit("Expected --molded-grip, --pour-spout or no arguments")
    main(molded_grip=args == ["--molded-grip"], pour_spout=args == ["--pour-spout"])
