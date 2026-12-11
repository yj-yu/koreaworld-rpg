"""Export an original, unplaced wooden rice paddle for a Seoul market counter."""

import argparse
from math import copysign, cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-rice-paddle-illustrative.glb"
FLAT_BLADE_FILENAME = "seoul-market-rice-paddle-illustrative-flat-blade.glb"

# X runs from the handle butt to the blade tip. All dimensions are in meters.
# Each section gives X, half-width, center height, and half-thickness.
SECTIONS = (
    (-0.115, 0.004, 0.012, 0.0030),
    (-0.111, 0.009, 0.012, 0.0050),
    (-0.101, 0.012, 0.012, 0.0065),
    (-0.076, 0.012, 0.012, 0.0070),
    (-0.050, 0.010, 0.010, 0.0065),
    (-0.029, 0.009, 0.007, 0.0050),
    (-0.012, 0.014, 0.005, 0.0040),
    (0.007, 0.027, 0.004, 0.0040),
    (0.026, 0.037, 0.004, 0.0040),
    (0.047, 0.040, 0.005, 0.0038),
    (0.066, 0.037, 0.007, 0.0032),
    (0.084, 0.030, 0.010, 0.0026),
    (0.101, 0.019, 0.013, 0.0018),
    (0.112, 0.009, 0.015, 0.0014),
    (0.115, 0.003, 0.016, 0.0010),
)


def build(blockout, *, flat_blade=False):
    mesh = bmesh.new()
    colors = {}
    profile = (
        ((1, 1), (-1, 1), (-1, -1), (1, -1))
        if blockout else
        tuple((cos(tau * i / 16), sin(tau * i / 16)) for i in range(16))
    )
    rings = []
    for x, width, height, thickness in SECTIONS:
        if blockout:
            height, thickness = 0.005, 0.005
        ring = []
        # Flatten the working face across the blade, blending in past the grip
        # and out again at the tip so the thin edge can close smoothly.
        blade_blend = min(1.0, max(0.0, (x + 0.012) / 0.038),
                          max(0.0, (0.115 - x) / 0.014))
        for across, up in profile:
            section_up = up
            if flat_blade and abs(up) > 1e-8:
                section_up = copysign(abs(up) ** (1.0 - 0.7 * blade_blend), up)
            vertex = mesh.verts.new((x, width * across, height + thickness * section_up))
            ring.append(vertex)
            # Muted tonal variation runs along the wood, with no image texture.
            tint = 0.018 * sin(11 * across + 3 * up)
            colors[vertex] = (0.67 + tint, 0.45 + tint, 0.26 + tint)
        rings.append(ring)
    mesh.faces.new(rings[0])
    for left, right in zip(rings, rings[1:]):
        for i in range(len(profile)):
            j = (i + 1) % len(profile)
            face = mesh.faces.new((left[i], left[j], right[j], right[i]))
            face.smooth = not blockout
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    floor = min(vertex.co.z for vertex in mesh.verts)
    for vertex in mesh.verts:
        vertex.co.z -= floor
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--blockout", type=Path)
    output.add_argument("--output", type=Path)
    parser.add_argument("--flat-blade", action="store_true",
                        help="Export a flatter working face with a rounded edge")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.flat_blade:
        parser.error("--flat-blade requires the finished mesh")
    path = args.blockout or args.output

    clear_scene()
    mesh, colors = build(args.blockout is not None, flat_blade=args.flat_blade)
    filename = FLAT_BLADE_FILENAME if args.flat_blade else FILENAME
    finalize_and_export(str(path.resolve()) if path else filename, mesh, colors,
                        roughness=0.67, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
