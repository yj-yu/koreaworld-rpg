"""Export an original, unplaced removable-bollard socket with its cover fitted.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_bollard_socket_cover.py
Pass an output path and --blockout after Blender's -- separator for the baseline.
Pass --traction-groove to export the recessed-tread variant.
Pass --seated-gasket to export the recessed tread with a lid-to-frame seal.
Pass --oval-pull to export the sealed lid with an elongated pull recess.
"""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-bollard-socket-cover-illustrative.glb"
GROOVED_FILENAME = "seoul-bollard-socket-cover-illustrative-traction-groove.glb"
GASKET_FILENAME = "seoul-bollard-socket-cover-illustrative-seated-gasket.glb"
OVAL_PULL_FILENAME = "seoul-bollard-socket-cover-illustrative-oval-pull.glb"
SIDES = 32
FRAME = (0.51, 0.54, 0.56)
LID = (0.40, 0.43, 0.45)
RECESS = (0.19, 0.21, 0.22)
GASKET = (0.23, 0.24, 0.23)


def add_profile(mesh, colors, profile, *, capped=False, smooth=False):
    """Sweep an outside-to-inside profile, optionally capping both ends."""
    rings = []
    for dimensions, height, color in profile:
        radius_x, radius_y = dimensions if isinstance(dimensions, tuple) else (dimensions, dimensions)
        ring = []
        for side in range(SIDES):
            angle = tau * side / SIDES
            vertex = mesh.verts.new((radius_x * cos(angle), radius_y * sin(angle), height))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    following = rings[1:] if capped else rings[1:] + rings[:1]
    for first, second in zip(rings, following):
        for side in range(SIDES):
            next_side = (side + 1) % SIDES
            face = mesh.faces.new((first[side], first[next_side], second[next_side], second[side]))
            face.smooth = smooth
    if capped:
        mesh.faces.new(reversed(rings[0]))
        mesh.faces.new(rings[-1])
    if smooth:
        # Smooth around each circular band and retain the crease at every
        # profile break so bevel normals cannot bleed into the flat ledges.
        for ring in rings:
            for vertex, following_vertex in zip(ring, ring[1:] + ring[:1]):
                mesh.edges.get((vertex, following_vertex)).smooth = False


def generate(output, blockout, *, traction_groove=False, seated_gasket=False, oval_pull=False):
    clear_scene()
    mesh = bmesh.new()
    colors = {}
    if blockout:
        add_profile(mesh, colors, [(0.100, -0.030, FRAME), (0.100, 0, FRAME)], capped=True)
    else:
        # The ledge closes the shadow line below the finished pavement datum.
        add_profile(mesh, colors, [
            (0.100, -0.030, FRAME), (0.100, -0.0015, FRAME),
            (0.0985, 0, FRAME), (0.078, 0, FRAME),
            (0.0765, -0.0015, FRAME), (0.0765, -0.014, RECESS),
            (0.066, -0.014, RECESS), (0.066, -0.030, RECESS),
        ], smooth=True)
        # Recess the tread into the lid so the walking surface stays below grade.
        groove = [
            (0.046, -0.001, LID), (0.045, -0.0025, RECESS),
            (0.042, -0.0025, RECESS), (0.041, -0.001, LID),
        ] if traction_groove or seated_gasket or oval_pull else []
        # Ease the mouth and stop the pocket above the underside of the lid.
        pull = [
            ((0.025, 0.011), -0.001, LID),
            ((0.0235, 0.0095), -0.0025, LID),
            ((0.020, 0.008), -0.010, RECESS),
        ] if oval_pull else [
            (0.011, -0.001, LID), (0.0095, -0.0025, LID), (0.0095, -0.007, RECESS),
        ]
        add_profile(mesh, colors, [
            (0.074, -0.013, LID), (0.074, -0.0025, LID),
            (0.0725, -0.001, LID), *groove, *pull,
        ], capped=True, smooth=True)
        if seated_gasket or oval_pull:
            # Back the visible joint with a dark seal. Its inner and outer
            # edges seat into the lid and frame, below both walking surfaces.
            add_profile(mesh, colors, [
                (0.077, -0.0145, GASKET), (0.077, -0.004, GASKET),
                (0.0758, -0.0035, GASKET), (0.0745, -0.0035, GASKET),
                (0.0735, -0.004, GASKET), (0.0735, -0.0145, GASKET),
            ], smooth=True)

    mesh.normal_update()
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Socket mesh must be closed with outward winding and positive face areas")
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.68,
                        metallic=0.30, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, nargs="?")
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--traction-groove", action="store_true")
    variants.add_argument("--seated-gasket", action="store_true")
    variants.add_argument("--oval-pull", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires an explicit output path")
    filename = GROOVED_FILENAME if args.traction_groove else FILENAME
    if args.seated_gasket:
        filename = GASKET_FILENAME
    elif args.oval_pull:
        filename = OVAL_PULL_FILENAME
    generate(args.output or Path(__file__).resolve().parents[2] / "public/models" / filename,
             args.blockout, traction_groove=args.traction_groove,
             seated_gasket=args.seated_gasket, oval_pull=args.oval_pull)
