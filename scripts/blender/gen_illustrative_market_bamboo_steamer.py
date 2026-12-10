"""Generate an original, unplaced bamboo steamer for a fictional Seoul market."""

import argparse
from math import cos, sin, sqrt, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export


FILENAME = "seoul-market-bamboo-steamer-illustrative.glb"
SIDES = 32
WEAVE_RADIUS = 0.127
PITCH = 0.022
HALF_STRIP = 0.010
LID_TOP = 0.175
BAMBOO = (0.75, 0.55, 0.32)
BINDING = (0.57, 0.38, 0.19)
LID = (0.66, 0.48, 0.27)


def lathe(mesh, colors, profile, *, hollow=False):
    rings = []
    for radius, height, tint in profile:
        ring = [
            mesh.verts.new((radius * cos(tau * i / SIDES),
                            radius * sin(tau * i / SIDES), height))
            for i in range(SIDES)
        ]
        colors.update(dict.fromkeys(ring, tint))
        rings.append(ring)

    if hollow:
        rings.append(rings[0])
    else:
        mesh.faces.new(rings[0][::-1])
        mesh.faces.new(rings[-1])

    for first, second in zip(rings, rings[1:]):
        for index in range(SIDES):
            next_index = (index + 1) % SIDES
            face = mesh.faces.new((first[index], first[next_index],
                                   second[next_index], second[index]))
            face.smooth = first[0].co.z != second[0].co.z


def weave(mesh, colors):
    # Alternate which strip rises at each crossing. Endpoints tuck beneath the rim.
    for across in (False, True):
        for strip in range(-5, 6):
            center = strip * PITCH
            edges = (center - HALF_STRIP, center + HALF_STRIP)
            ends = [sqrt(WEAVE_RADIUS**2 - edge**2) for edge in edges]
            crossings = range(-5, 6)
            safe_end = min(ends) - 0.001
            stations = [(-1, 0, 0)]
            for crossing in crossings:
                if abs(crossing * PITCH) < safe_end:
                    high = (strip + crossing + across) % 2
                    stations.append((0, crossing * PITCH, 0.003 if high else 0.0005))
            stations.append((1, 0, 0))

            shade = ((strip + 5) % 3) * 0.025
            tint = (0.79 + shade, 0.58 + shade, 0.34 + shade) if across else (
                0.72 + shade, 0.51 + shade, 0.28 + shade
            )
            previous = None
            for tip, along, relief in stations:
                row = []
                for edge, end in zip(edges, ends):
                    lengthwise = tip * end if tip else along
                    u, v = (edge, lengthwise) if across else (lengthwise, edge)
                    height = LID_TOP - 0.006 * (u*u + v*v) / WEAVE_RADIUS**2 + relief
                    point = mesh.verts.new((u, v, height))
                    colors[point] = tint
                    row.append(point)
                if previous:
                    corners = (previous[0], row[0], row[1], previous[1])
                    mesh.faces.new(corners[::-1] if across else corners).smooth = True
                previous = row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--blockout", type=Path, help="Export the smooth-lid baseline")
    output.add_argument("--output", type=Path, help="Export the woven lid to a custom path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Two stacked hoops with darker binding strips around their edges.
    for base in (0.0, 0.071):
        profile = (
            (0.129, 0.000, BINDING), (0.136, 0.003, BINDING),
            (0.137, 0.012, BINDING), (0.134, 0.014, BAMBOO),
            (0.134, 0.057, BAMBOO), (0.138, 0.060, BINDING),
            (0.138, 0.068, BINDING), (0.134, 0.071, BAMBOO),
            (0.125, 0.071, LID), (0.125, 0.000, LID),
        )
        lathe(mesh, colors, [(r, base + z, tint) for r, z, tint in profile], hollow=True)

    # The backing closes the lid, including the fine gaps in the decorative weave.
    lathe(mesh, colors, (
        (0.131, 0.142, BINDING), (0.139, 0.146, BINDING),
        (0.139, 0.164, BAMBOO), (0.135, 0.171, BAMBOO),
        (0.125, 0.168, LID), (0.075, 0.172, LID), (0.009, 0.174, LID),
    ))
    if not args.blockout:
        weave(mesh, colors)

    # Arched lift strap, leaving room underneath for a fingertip.
    arch = ((-0.030, 0.173), (-0.023, 0.185), (-0.012, 0.192),
            (0.012, 0.192), (0.023, 0.185), (0.030, 0.173))
    sections = []
    for x, z in arch:
        section = [mesh.verts.new((x, y, z + dz)) for y, dz in
                   ((-0.007, 0), (0.007, 0), (0.007, 0.003), (-0.007, 0.003))]
        sections.append(section)
        colors.update(dict.fromkeys(section, BAMBOO))
    mesh.faces.new(sections[0][::-1])
    mesh.faces.new(sections[-1])
    for first, second in zip(sections, sections[1:]):
        for index in range(4):
            following = (index + 1) % 4
            mesh.faces.new((first[index], first[following], second[following], second[index]))

    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    destination = args.blockout or args.output
    finalize_and_export(str(destination.resolve()) if destination else FILENAME,
                        mesh, colors, roughness=0.72, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
