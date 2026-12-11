"""Generate a static, unplaced Seoul park waist twister in meters.

Run in Blender background mode with --python-exit-code 1.
Pass -- --tapered-tread to export the unplaced tread variant.
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-park-waist-twister-illustrative.glb"
PAINT = (0.22, 0.46, 0.40)
STEEL = (0.36, 0.39, 0.40)
RUBBER = (0.18, 0.21, 0.20)
TREAD = (0.31, 0.34, 0.31)


def turned_profile(profile, segments, origin, rotation=None):
    """Build a capped solid from (height, radius) rings ordered bottom to top."""
    part = bmesh.new()
    origin = Vector(origin)
    rotation = rotation if rotation is not None else Matrix.Identity(3)
    rings = []
    for height, radius in profile:
        ring = []
        for side in range(segments):
            angle = math.tau * side / segments
            local = Vector((radius * math.cos(angle), radius * math.sin(angle), height))
            ring.append(part.verts.new(origin + rotation @ local))
        rings.append(ring)

    part.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for side in range(segments):
            next_side = (side + 1) % segments
            part.faces.new((lower[side], lower[next_side], upper[next_side], upper[side]))
    part.faces.new(rings[-1])
    return part


def tapered_rib(x, y):
    """Build a molded tread rib with eased ends and sloping sides."""
    part = bmesh.new()

    def ring(half_length, half_width, clip, z):
        return [part.verts.new((x + dx, y + dy, z)) for dx, dy in (
            (-half_length + clip, -half_width), (half_length - clip, -half_width),
            (half_length, -half_width + clip), (half_length, half_width - clip),
            (half_length - clip, half_width), (-half_length + clip, half_width),
            (-half_length, half_width - clip), (-half_length, -half_width + clip),
        )]

    # Sink the foot 1 mm into the disc so the raised rib reads as integral.
    root = ring(0.0525, 0.0075, 0.004, 0.169)
    crown = ring(0.049, 0.0045, 0.003, 0.174)
    part.faces.new(root[::-1])
    for index in range(len(root)):
        next_index = (index + 1) % len(root)
        part.faces.new((root[index], root[next_index], crown[next_index], crown[index]))
    part.faces.new(crown)
    return part


def main(tapered_tread=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Post and footplate sit behind the disc, on the +Y side in Blender.
    add_part(mesh, colors, make_cyl(0.104, 0.104, 0.016, 16, (0, 0.25, 0.008)), STEEL)
    post = turned_profile(((0.014, 0.067), (0.038, 0.067), (0.066, 0.052),
                           (1.085, 0.052), (1.100, 0.041)), 16, (0, 0.25, 0))
    add_part(mesh, colors, post, PAINT)
    for x in (-0.057, 0.057):
        for y in (0.193, 0.307):
            head = make_cyl(0.009, 0.008, 0.007, 6, (x, y, 0.0185))
            add_part(mesh, colors, head, STEEL)

    horizontal = Matrix.Rotation(math.pi / 2, 3, "Y")
    bar = make_cyl(0.021, 0.021, 0.64, 12, (0, 0.25, 1.07), rot=horizontal)
    add_part(mesh, colors, bar, PAINT)
    for side in (-1, 1):
        # The overmold covers the metal tube end and eases both grip edges.
        grip = turned_profile(((0, 0.022), (0.005, 0.026), (0.135, 0.026),
                               (0.140, 0.023)), 12, (side * 0.19, 0.25, 1.07),
                              Matrix.Rotation(side * math.pi / 2, 3, "Y"))
        add_part(mesh, colors, grip, RUBBER)

    # The central bearing supports the overhanging disc above the ground.
    disc_center = (0, -0.13, 0)
    bearing = turned_profile(((0, 0.109), (0.016, 0.109), (0.023, 0.074),
                              (0.131, 0.074)), 20, disc_center)
    disc = turned_profile(((0.123, 0.199), (0.136, 0.22), (0.157, 0.22),
                           (0.17, 0.207)), 24, disc_center)
    add_part(mesh, colors, bearing, STEEL)
    add_part(mesh, colors, disc, RUBBER)
    for x in (-0.088, 0.088):
        for y_offset in (-0.088, -0.044, 0, 0.044, 0.088):
            # Two separate sets of molded ribs mark the standing zones.
            y = disc_center[1] + y_offset
            if tapered_tread:
                rib = tapered_rib(x, y)
            else:
                rib = make_box(0.105, 0.015, 0.005, (x, y, 0.1715))
            add_part(mesh, colors, rib, TREAD)

    filename = FILENAME.replace(".glb", "-tapered-tread.glb") if tapered_tread else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.64, metallic=0.08,
                        illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--tapered-tread"]):
        raise SystemExit("Expected --tapered-tread or no arguments")
    main(tapered_tread=bool(args))
