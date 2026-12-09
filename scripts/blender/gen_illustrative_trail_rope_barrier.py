"""Generate an unplaced, illustrative Seoul trail rope barrier in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_rope_barrier.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_strut

FILENAME = "seoul-trail-rope-barrier-illustrative.glb"
POST_X = 0.75
ROPE_HEIGHT = 0.76
ROPE_SAG = 0.085
WOOD = (0.39, 0.31, 0.23)
END_GRAIN = (0.49, 0.40, 0.31)
FERRULE = (0.23, 0.23, 0.21)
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


def add_rope(mesh, colors):
    """Sweep a continuous tube along a shallow sag, ending inside the ferrules."""
    rope = bmesh.new()
    rings = []
    half_span = POST_X - 0.065
    sides = 8
    sections = 16
    radius = 0.013
    for i in range(sections + 1):
        x = half_span * (2 * i / sections - 1)
        z = ROPE_HEIGHT - ROPE_SAG * (1 - (x / half_span) ** 2)
        slope = 2 * ROPE_SAG * x / half_span ** 2
        up = Vector((-slope, 0, 1)).normalized()
        center = Vector((x, 0, z))
        ring = []
        for j in range(sides):
            angle = math.tau * j / sides
            offset = Vector((0, math.cos(angle), 0)) + up * math.sin(angle)
            ring.append(rope.verts.new(center + offset * radius))
        rings.append(ring)

    rope.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            rope.faces.new((lower[i], lower[j], upper[j], upper[i]))
    rope.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(rope, faces=list(rope.faces))
    add_part(mesh, colors, rope, ROPE, smooth=True)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for direction in (-1, 1):
        add_post(mesh, colors, direction * POST_X)
        # Sink the inner end into the post and sleeve the rope's terminal.
        ferrule = make_strut(
            (direction * 0.695, 0, ROPE_HEIGHT),
            (direction * 0.658, 0, ROPE_HEIGHT - 0.006),
            radius=0.020, segs=10, cap=True,
        )
        add_part(mesh, colors, ferrule, FERRULE)
    add_rope(mesh, colors)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.86, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
