"""Export an original, unplaced Seoul market broth ladle in Blender background mode."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export


def build(blockout):
    mesh = bmesh.new()
    segments = 24
    # From the underside to the inside floor, in (radius, height) meters.
    # The middle rings curl over the lip and back into the bowl.
    profile = [
        (0.016, 0), (0.028, 0.004), (0.040, 0.014), (0.048, 0.027),
        (0.050, 0.033), (0.051, 0.034), (0.050, 0.035),
        (0.0485, 0.034), (0.0465, 0.028), (0.0385, 0.015),
        (0.027, 0.0055), (0.016, 0.0015),
    ]
    if blockout:
        profile = [(0.016, 0), (0.051, 0.033), (0.051, 0.035), (0.016, 0.0335)]

    rings = [
        [
            mesh.verts.new((radius * cos(tau * step / segments),
                            radius * sin(tau * step / segments), height))
            for step in range(segments)
        ]
        for radius, height in profile
    ]
    for lower, upper in zip(rings, rings[1:]):
        for index in range(segments):
            next_index = (index + 1) % segments
            face = mesh.faces.new((lower[index], lower[next_index],
                                   upper[next_index], upper[index]))
            face.smooth = not blockout
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])

    # The neck seats into the outside rim. The far end bends down to
    # form a hanging hook, staying clear of the bowl's resting plane.
    stations = [
        (0.049, 0.033, 0.005), (0.068, 0.040, 0.006),
        (0.107, 0.053, 0.007), (0.212, 0.070, 0.008),
        (0.229, 0.071, 0.007), (0.239, 0.066, 0.006),
        (0.243, 0.057, 0.005),
    ]
    if blockout:
        stations = [(0.049, 0.033, 0.007), (0.243, 0.071, 0.007)]
    sections = [
        [mesh.verts.new((x, y, height + z)) for y, z in (
            (-half_width, -0.001), (half_width, -0.001),
            (half_width, 0.001), (-half_width, 0.001),
        )]
        for x, height, half_width in stations
    ]
    for start, end in zip(sections, sections[1:]):
        for index in range(4):
            next_index = (index + 1) % 4
            mesh.faces.new((start[index], start[next_index], end[next_index], end[index]))
    mesh.faces.new(sections[0])
    mesh.faces.new(sections[-1])

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    colors = {vertex: (0.71, 0.72, 0.73) for vertex in mesh.verts}
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", action="store_true", help="Export the plain comparison shape")
    parser.add_argument("--output", type=Path, help="Override the output GLB path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires --output so it cannot overwrite the finished asset")

    clear_scene()
    mesh, colors = build(args.blockout)
    filename = (str(args.output.resolve()) if args.output
                else "seoul-market-ladle-illustrative.glb")
    finalize_and_export(filename, mesh, colors, roughness=0.31, metallic=0.85,
                        illustrative=True)


if __name__ == "__main__":
    main()
