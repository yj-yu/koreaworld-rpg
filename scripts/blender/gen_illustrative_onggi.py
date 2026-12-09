"""Generate a closed, unplaced Seoul courtyard onggi with Blender.

Run in background mode. Pass --baseline /absolute/path.glb after Blender's
-- separator to export the simple comparison blockout instead.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-onggi-illustrative.glb"
SEGMENTS = 24
CLAY = (0.32, 0.18, 0.115)
GLAZE = (0.345, 0.205, 0.128)
DARK = (0.220, 0.116, 0.076)
WARM = (0.380, 0.235, 0.144)

# Radius, elevation in metres, and sRGB vertex color, traced from bottom to top.
BLOCKOUT = [
    (0.165, 0.000, GLAZE), (0.233, 0.090, GLAZE),
    (0.277, 0.255, GLAZE), (0.265, 0.390, GLAZE),
    (0.220, 0.493, GLAZE), (0.166, 0.581, GLAZE),
    (0.176, 0.611, GLAZE), (0.130, 0.636, GLAZE),
    (0.055, 0.647, GLAZE),
]
BODY = [
    (0.158, 0.000, CLAY), (0.169, 0.007, CLAY),
    (0.174, 0.017, CLAY), (0.181, 0.029, DARK),
    (0.217, 0.064, GLAZE), (0.247, 0.122, WARM),
    (0.270, 0.193, GLAZE), (0.277, 0.270, GLAZE),
    (0.271, 0.348, WARM), (0.252, 0.415, GLAZE),
    (0.222, 0.474, GLAZE), (0.190, 0.523, WARM),
    (0.161, 0.554, DARK), (0.158, 0.571, DARK),
    (0.171, 0.577, WARM), (0.174, 0.586, GLAZE),
    (0.168, 0.594, DARK), (0.149, 0.594, DARK),
    (0.143, 0.586, DARK), (0.145, 0.543, DARK),
]
LID = [
    (0.139, 0.584, DARK), (0.146, 0.593, DARK),
    (0.167, 0.593, DARK), (0.181, 0.601, DARK),
    (0.182, 0.610, WARM), (0.176, 0.617, GLAZE),
    (0.154, 0.626, GLAZE), (0.119, 0.636, WARM),
    (0.073, 0.643, GLAZE), (0.034, 0.647, GLAZE),
    (0.028, 0.654, DARK), (0.028, 0.666, GLAZE),
    (0.043, 0.673, GLAZE), (0.045, 0.681, WARM),
    (0.038, 0.687, GLAZE),
]


def lathe(mesh, colors, profile, glaze_variation):
    rings = []
    for radius, height, color in profile:
        ring = []
        for step in range(SEGMENTS):
            angle = math.tau * step / SEGMENTS
            vertex = mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
            shade = 1 + glaze_variation * math.sin(3 * angle + 8 * height)
            colors[vertex] = tuple(channel * shade for channel in color)
            ring.append(vertex)
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:]):
        for step in range(SEGMENTS):
            next_step = (step + 1) % SEGMENTS
            face = mesh.faces.new((lower[step], lower[next_step], upper[next_step], upper[step]))
            face.smooth = True

    for cap in (mesh.faces.new(rings[0][::-1]), mesh.faces.new(rings[-1])):
        for edge in cap.edges:
            edge.smooth = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.baseline and (not args.baseline.is_absolute() or args.baseline.suffix != ".glb"):
        parser.error("--baseline requires an absolute .glb output path")

    clear_scene()
    mesh = bmesh.new()
    colors = {}
    if args.baseline:
        lathe(mesh, colors, BLOCKOUT, glaze_variation=0)
    else:
        lathe(mesh, colors, BODY, glaze_variation=0.065)
        lathe(mesh, colors, LID, glaze_variation=0.065)

    finalize_and_export(
        str(args.baseline or FILENAME), mesh, colors,
        roughness=0.31, metallic=0, illustrative=True,
    )


if __name__ == "__main__":
    main()
