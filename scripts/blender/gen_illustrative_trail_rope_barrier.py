"""Generate an unplaced, illustrative Seoul trail rope barrier in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_rope_barrier.py
Append -- --flanged-ferrules to export the alternate joint.
Append -- --satin-ferrules to export the flanged joint with a satin metal finish.
Append -- --laid-rope to export three-strand cordage with the satin fittings.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_strut

FILENAME = "seoul-trail-rope-barrier-illustrative.glb"
FLANGED_FILENAME = "seoul-trail-rope-barrier-illustrative-flanged-ferrules.glb"
SATIN_FILENAME = "seoul-trail-rope-barrier-illustrative-satin-ferrules.glb"
LAID_FILENAME = "seoul-trail-rope-barrier-illustrative-laid-rope.glb"
POST_X = 0.75
ROPE_HEIGHT = 0.76
ROPE_SAG = 0.085
WOOD = (0.39, 0.31, 0.23)
END_GRAIN = (0.49, 0.40, 0.31)
FERRULE = (0.23, 0.23, 0.21)
FLANGED_FERRULE = (0.34, 0.35, 0.33)
ROPE = (0.72, 0.63, 0.47)


def add_post(mesh, colors, x):
    """Cut the vertical corners and bevel the top to suggest milled timber."""
    post = bmesh.new()
    rings = []
    for z, half_width, clip in (
        (-0.18, 0.065, 0.007),
        (0.887, 0.065, 0.007),
        (0.900, 0.052, 0.005),
    ):
        h = half_width
        outline = (
            (-h + clip, -h), (h - clip, -h), (h, -h + clip), (h, h - clip),
            (h - clip, h), (-h + clip, h), (-h, h - clip), (-h, -h + clip),
        )
        rings.append([post.verts.new((x + dx, y, z)) for dx, y in outline])

    post.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            post.faces.new((lower[i], lower[j], upper[j], upper[i]))
    post.faces.new(rings[-1])
    existing_vertices = set(mesh.verts)
    add_part(mesh, colors, post, WOOD)
    # Tint the exposed end grain. The bevel interpolates between the two tones.
    for vertex in set(mesh.verts) - existing_vertices:
        if vertex.co.z > 0.899:
            colors[vertex] = END_GRAIN


def add_rope(mesh, colors, *, laid=False):
    """Sweep a continuous tube along a shallow sag, ending inside the ferrules."""
    rope = bmesh.new()
    rings = []
    half_span = POST_X - 0.065
    sides = 12 if laid else 8
    sections = 112 if laid else 16
    radius = 0.013
    for i in range(sections + 1):
        x = half_span * (2 * i / sections - 1)
        z = ROPE_HEIGHT - ROPE_SAG * (1 - (x / half_span) ** 2)
        slope = 2 * ROPE_SAG * x / half_span ** 2
        up = Vector((-slope, 0, 1)).normalized()
        center = Vector((x, 0, z))
        # Rotate the three-lobed section around the sagging core. Ease the
        # grooves out at the sleeves so the terminal reads as clamped rope.
        phase = math.tau * (x + half_span) / 0.14 if laid else 0
        relief = min(1.0, (half_span - abs(x)) / 0.036) if laid else 0
        ring = []
        for j in range(sides):
            angle = math.tau * j / sides
            groove = relief * (1 - math.cos(3 * angle)) / 2
            angle += phase
            offset = Vector((0, math.cos(angle), 0)) + up * math.sin(angle)
            ring.append(rope.verts.new(center + offset * (radius - 0.0025 * groove)))
        rings.append(ring)

    rope.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            rope.faces.new((lower[i], lower[j], upper[j], upper[i]))
    rope.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(rope, faces=list(rope.faces))
    add_part(mesh, colors, rope, ROPE, smooth=True)


def add_flanged_ferrule(mesh, colors, direction):
    """Seat a flanged sleeve in the inner post face and model its open bore."""
    sleeve = bmesh.new()
    profile = (
        (0.689, 0.036),  # Seat behind the timber face at x = 0.685.
        (0.683, 0.036),
        (0.680, 0.033),  # Beveled flange edge.
        (0.680, 0.024),
        (0.660, 0.023),
        (0.657, 0.020),  # Eased mouth.
        (0.661, 0.016),
        (0.689, 0.016),
    )
    sides = 10
    rings = []
    for x, radius in profile:
        z = ROPE_HEIGHT + 0.24 * (x - 0.685)
        rings.append([
            sleeve.verts.new((direction * x, radius * math.cos(angle),
                              z + radius * math.sin(angle)))
            for angle in (math.tau * i / sides for i in range(sides))
        ])
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for i in range(sides):
            j = (i + 1) % sides
            sleeve.faces.new((first[i], first[j], second[j], second[i]))
    bmesh.ops.recalc_face_normals(sleeve, faces=list(sleeve.faces))
    add_part(mesh, colors, sleeve, FLANGED_FERRULE)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--flanged-ferrules", action="store_true")
    variant.add_argument("--satin-ferrules", action="store_true")
    variant.add_argument("--laid-rope", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for direction in (-1, 1):
        add_post(mesh, colors, direction * POST_X)
        if args.flanged_ferrules or args.satin_ferrules or args.laid_rope:
            add_flanged_ferrule(mesh, colors, direction)
            continue
        # Sink the inner end into the post and sleeve the rope's terminal.
        ferrule = make_strut(
            (direction * 0.695, 0, ROPE_HEIGHT),
            (direction * 0.658, 0, ROPE_HEIGHT - 0.006),
            radius=0.020, segs=10, cap=True,
        )
        add_part(mesh, colors, ferrule, FERRULE)
    add_rope(mesh, colors, laid=args.laid_rope)
    filename = FLANGED_FILENAME if args.flanged_ferrules else FILENAME
    finishes = ()
    if args.satin_ferrules or args.laid_rope:
        filename = LAID_FILENAME if args.laid_rope else SATIN_FILENAME
        finishes = (("SatinFerrules", (FLANGED_FERRULE,), 0.44, 0.72),)
    finalize_and_export(filename, mesh, colors, roughness=0.86, metallic=0.0,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    main()
