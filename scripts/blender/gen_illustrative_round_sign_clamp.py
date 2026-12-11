"""Generate an unplaced sign clamp for an illustrative round Seoul streetside post."""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-sign-clamp-illustrative-round-post.glb"
BEND_RADIUS = 0.034
ROD_RADIUS = 0.004
TIP_Y = -0.051
STEEL = (0.67, 0.68, 0.69)
SADDLE = (0.46, 0.48, 0.49)
HARDWARE = (0.58, 0.60, 0.61)


def make_u_bolt():
    """Sweep a round rod along a semicircle tangent to two straight legs."""
    mesh = bmesh.new()
    sections = [(BEND_RADIUS, TIP_Y, 1.0, 0.0)]
    for index in range(17):
        angle = math.pi * index / 16
        x, y = math.cos(angle), math.sin(angle)
        sections.append((BEND_RADIUS * x, BEND_RADIUS * y, x, y))
    sections.append((-BEND_RADIUS, TIP_Y, -1.0, 0.0))

    rings = []
    for x, y, nx, ny in sections:
        ring = []
        for index in range(10):
            angle = math.tau * index / 10
            offset = ROD_RADIUS * math.cos(angle)
            ring.append(mesh.verts.new((
                x + nx * offset, y + ny * offset, ROD_RADIUS * math.sin(angle),
            )))
        rings.append(ring)

    for start, end in zip(rings, rings[1:]):
        for index in range(len(start)):
            next_index = (index + 1) % len(start)
            mesh.faces.new((start[index], start[next_index], end[next_index], end[index]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def make_saddle():
    """Form a shallow concave pipe seat between the two flat mounting ears."""
    mesh = bmesh.new()
    profile = [(-0.047, -0.041), (0.047, -0.041), (0.047, -0.021)]
    for index in range(8, -1, -1):
        x = 0.022 * (index / 4 - 1)
        profile.append((x, -math.sqrt(0.030 ** 2 - x ** 2)))
    profile.append((-0.047, -0.021))

    bottom, top = [
        [mesh.verts.new((x, y, z)) for x, y in profile] for z in (-0.011, 0.011)
    ]
    mesh.faces.new(list(reversed(bottom)))
    mesh.faces.new(top)
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((bottom[index], bottom[next_index], top[next_index], top[index]))
    return mesh


def build(output, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    if blockout:
        for x in (-BEND_RADIUS, BEND_RADIUS):
            add_part(mesh, colors, make_box(0.008, 0.081, 0.008, (x, -0.0105, 0)), STEEL)
        add_part(mesh, colors, make_box(0.076, 0.008, 0.008, (0, 0.034, 0)), STEEL)
    else:
        add_part(mesh, colors, make_u_bolt(), STEEL, smooth=True)
        for face in mesh.faces:
            if len(face.verts) == 10:
                face.smooth = False

    add_part(mesh, colors, make_saddle(), SADDLE)
    along_y = Matrix.Rotation(math.pi / 2, 3, 'X')
    for x in (-BEND_RADIUS, BEND_RADIUS):
        for radius, depth, sides, y in ((0.008, 0.0015, 12, -0.04175),
                                        (0.007, 0.005, 6, -0.045)):
            fastener = make_cyl(radius, radius, depth, sides, (x, y, 0), along_y)
            add_part(mesh, colors, fastener, HARDWARE)

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    finalize_and_export(str(output), mesh, colors, roughness=0.38, metallic=0.72,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires --output")
    build(args.output.resolve() if args.output else Path(OUT_DIR) / FILENAME, args.blockout)
