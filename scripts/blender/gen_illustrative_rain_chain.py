"""Generate an illustrative eave rain chain with the hanger datum at Z=0."""

import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-eave-rain-chain-illustrative.glb"
COPPER = (0.55, 0.34, 0.24)
RIM = (0.68, 0.46, 0.31)
INNER = (0.39, 0.27, 0.20)
HARDWARE = (0.31, 0.26, 0.22)
CLIP = (0.42, 0.34, 0.27)
CUP_COUNT = 10
LINK_PITCH = 0.090
# Heights are relative to the mouth. Trace from the outlet, over the lip
# and down the inside to leave both ends open.
CUP_PROFILE = (
    (-0.068, 0.018, COPPER),
    (-0.046, 0.023, COPPER),
    (-0.005, 0.040, COPPER),
    (-0.003, 0.043, RIM),
    (0.000, 0.043, RIM),
    (0.000, 0.039, RIM),
    (-0.005, 0.038, INNER),
    (-0.046, 0.021, INNER),
    (-0.068, 0.016, INNER),
)
# Round the upper return within the original 86 mm cup diameter and mouth datum.
ROUNDED_CUP_PROFILE = (
    *CUP_PROFILE[:4],
    *((-0.002 + 0.002 * math.sin(angle), 0.041 + 0.002 * math.cos(angle), RIM)
      for angle in (math.pi * i / 4 for i in range(5))),
    *CUP_PROFILE[6:],
)


def stitch_closed(mesh, rings):
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i])).smooth = True


def add_cup(mesh, colors, height, profile):
    rings = []
    for offset, radius, color in profile:
        ring = [
            mesh.verts.new((radius * math.cos(a), radius * math.sin(a), height + offset))
            for a in (math.tau * i / 12 for i in range(12))
        ]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))
    stitch_closed(mesh, rings)


def add_link(mesh, colors, height, angle):
    # An ellipse swept with a small round wire cross section. Adjacent links
    # alternate planes so they pass through one another's openings.
    width, length, wire = 0.009, 0.048, 0.0018
    rings = []
    for i in range(12):
        a = math.tau * i / 12
        x, z = width * math.cos(a), length * math.sin(a)
        normal = math.atan2(math.sin(a) / length, math.cos(a) / width)
        ring = []
        for j in range(6):
            b = math.tau * j / 6
            radial = x + wire * math.cos(b) * math.cos(normal)
            transverse = wire * math.sin(b)
            vertical = z + wire * math.cos(b) * math.sin(normal)
            vertex = mesh.verts.new((
                radial * math.cos(angle) - transverse * math.sin(angle),
                radial * math.sin(angle) + transverse * math.cos(angle),
                height + vertical,
            ))
            ring.append(vertex)
            colors[vertex] = HARDWARE
        rings.append(ring)
    stitch_closed(mesh, rings)


def add_gutter_clip(mesh, colors):
    # The shoulders sit on either side of the outlet. The lowered center
    # crosses the first link's opening just under its upper inside edge.
    stations = ((-0.060, 0.0, 0.003), (-0.042, 0.0, 0.003),
                (-0.004, -0.007, 0.0008), (0.004, -0.007, 0.0008),
                (0.042, 0.0, 0.003), (0.060, 0.0, 0.003))
    section = ((0, 0.0), (-1, -0.003), (-1, -0.005),
               (1, -0.005), (1, -0.003))
    rings = []
    for y, z, half_width in stations:
        ring = [mesh.verts.new((side * half_width, y, z + offset))
                for side, offset in section]
        colors.update(dict.fromkeys(ring, CLIP))
        rings.append(ring)

    for start, end in zip(rings, rings[1:]):
        for i in range(len(section)):
            j = (i + 1) % len(section)
            mesh.faces.new((start[i], start[j], end[j], end[i]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])


def main(rounded_rim=False, gutter_clip=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # The transverse gutter seat sets the hanging datum at local Z=0.
    if gutter_clip:
        add_gutter_clip(mesh, colors)
    else:
        add_part(mesh, colors, make_box(0.004, 0.120, 0.006, (0, 0, -0.003)),
                 HARDWARE)
    for i in range(2 * CUP_COUNT + 1):
        add_link(mesh, colors, -0.053 - i * LINK_PITCH, i % 2 * math.pi / 2)
    for i in range(CUP_COUNT):
        mouth = -0.093 - i * 2 * LINK_PITCH
        add_cup(mesh, colors, mouth, ROUNDED_CUP_PROFILE if rounded_rim else CUP_PROFILE)
        # The crosspin seats into the cup wall on both sides and passes
        # through the lower end of the preceding link.
        add_part(mesh, colors, make_box(0.003, 0.080, 0.004, (0, 0, mouth - 0.004)),
                 HARDWARE)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    filename = FILENAME
    if gutter_clip:
        filename = FILENAME.replace(".glb", "-gutter-clip.glb")
    elif rounded_rim:
        filename = FILENAME.replace(".glb", "-rounded-rims.glb")
    finalize_and_export(filename, mesh, colors, roughness=0.58, metallic=0.65,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--rounded-rims", action="store_true")
    variants.add_argument("--gutter-clip", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(rounded_rim=args.rounded_rims or args.gutter_clip, gutter_clip=args.gutter_clip)
