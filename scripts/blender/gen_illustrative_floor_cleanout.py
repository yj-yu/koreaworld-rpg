"""Generate an unplaced floor cleanout for a fictional Seoul service entry.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_floor_cleanout.py
Use -- --blockout --output /tmp/cleanout-baseline.glb for the flat-face comparison.
Use -- --radiused-drive for the separate eased socket variant.
"""

import argparse
from math import cos, pi, sin, sqrt
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "floor-cleanout-illustrative.glb"
SEGMENTS = 24
IRON = (0.33, 0.34, 0.33)
BRONZE = (0.51, 0.42, 0.30)


def make_ring(mesh, colors, radius, height, color, square=False, corner_radius=0):
    ring = []
    for index in range(SEGMENTS):
        angle = index * 2 * pi / SEGMENTS
        x, y = cos(angle), sin(angle)
        scale = radius / max(abs(x), abs(y)) if square else radius
        x, y = x * scale, y * scale
        if square and corner_radius:
            # At each corner, use the existing three samples for the two
            # tangencies and the arc midpoint. The broad drive flats stay put.
            inset = radius - corner_radius
            quadrant_sample = index % (SEGMENTS // 4)
            if quadrant_sample in (2, 4):
                if abs(x) > abs(y):
                    y = inset if y > 0 else -inset
                else:
                    x = inset if x > 0 else -inset
            elif quadrant_sample == 3:
                diagonal = inset + corner_radius / sqrt(2)
                x = diagonal if x > 0 else -diagonal
                y = diagonal if y > 0 else -diagonal
        vertex = mesh.verts.new((x, y, height))
        colors[vertex] = color
        ring.append(vertex)
    return ring


def bridge(mesh, first, second, *, smooth_band=False):
    for index in range(SEGMENTS):
        next_index = (index + 1) % SEGMENTS
        face = mesh.faces.new((first[index], first[next_index], second[next_index], second[index]))
        if smooth_band:
            face.smooth = True
            # Blend around the circumference while keeping the profile breaks sharp.
            mesh.edges.get((first[index], first[next_index])).smooth = False
            mesh.edges.get((second[index], second[next_index])).smooth = False


def main(output, blockout, radiused_drive):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def ring(radius, height, color=IRON, *, square=False):
        corner_radius = 0.004 if radiused_drive and square else 0
        return make_ring(mesh, colors, radius, height, color, square, corner_radius)

    if blockout:
        bottom, top = ring(0.085, -0.026), ring(0.085, 0)
        bridge(mesh, bottom, top)
        mesh.faces.new(reversed(bottom))
        mesh.faces.new(top)
    else:
        # The dark cast collar and the bronze plug are separate closed shells.
        # A dark radial seam ends at the buried shoulder.
        collar = [
            ring(0.085, -0.026), ring(0.085, -0.002), ring(0.083, 0),
            ring(0.070, 0), ring(0.069, -0.002), ring(0.069, -0.019),
            ring(0.062, -0.020), ring(0.062, -0.026),
        ]
        for lower, upper in zip(collar, collar[1:] + collar[:1]):
            # Equal-height bridges are planar annuli.
            bridge(mesh, lower, upper, smooth_band=lower[0].co.z != upper[0].co.z)

        # A bevel leads into the blind drive pocket. The face sits just below grade.
        plug = [
            ring(0.0675, -0.019, BRONZE), ring(0.0675, -0.0025, BRONZE),
            ring(0.066, -0.001, BRONZE),
            ring(0.015, -0.001, BRONZE, square=True),
            ring(0.013, -0.003, BRONZE, square=True),
            ring(0.013, -0.013, BRONZE, square=True),
        ]
        for index, (lower, upper) in enumerate(zip(plug, plug[1:])):
            # Only the circular skirt and its bevel need circumferential smoothing.
            bridge(mesh, lower, upper, smooth_band=index < 2)
        mesh.faces.new(reversed(plug[0]))
        mesh.faces.new(plug[-1])

    filename = "floor-cleanout-illustrative-radiused-drive.glb" if radiused_drive else FILENAME
    finalize_and_export(
        str(output.resolve()) if output else filename, mesh, colors,
        roughness=0.75, metallic=0.25, illustrative=True,
        finishes=() if blockout else (("Weathered Bronze", (BRONZE,), 0.55, 0.68),),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--radiused-drive", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires --output")
    main(args.output, args.blockout, args.radiused_drive)
