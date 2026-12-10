"""Generate an original unplaced market strainer with Blender in background mode.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --blockout /tmp/before.glb for the plain comparison bowl.
Append -- --draining-base to export the unplaced floor-drain variant.
Append -- --rolled-rim to export the floor-drain variant with a rounded lip.
Append -- --loop-handles to add two steel carry loops to the rounded lip.
"""
import argparse
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-strainer-illustrative.glb"
DRAINING_FILENAME = "seoul-market-strainer-illustrative-draining-base.glb"
ROLLED_FILENAME = "seoul-market-strainer-illustrative-rolled-rim.glb"
HANDLES_FILENAME = "seoul-market-strainer-illustrative-loop-handles.glb"
SEGMENTS = 32
STEEL = (0.63, 0.65, 0.65)
WALL = (
    (0.087, 0.020), (0.102, 0.029), (0.109, 0.040),
    (0.122, 0.062), (0.128, 0.072), (0.141, 0.094), (0.150, 0.109),
)


def add_carry_loops(mesh, colors):
    """Sweep round steel rod along two arcs with their ends seated in the lip."""
    reach, half_span = 0.035, 0.032
    rod_radius = 0.0035
    arc_steps, rod_sides = 12, 8
    for side in (-1, 1):
        sections = []
        for step in range(arc_steps + 1):
            angle = pi * step / arc_steps
            x = 0.150 + reach * sin(angle)
            y = half_span * cos(angle)
            # This horizontal normal is perpendicular to the ellipse tangent.
            nx, ny = half_span * sin(angle), reach * cos(angle)
            length = hypot(nx, ny)
            section = []
            for index in range(rod_sides):
                spin = tau * index / rod_sides
                offset = rod_radius * cos(spin) / length
                vertex = mesh.verts.new((side * (x + offset * nx), y + offset * ny,
                                         0.113 + rod_radius * sin(spin)))
                colors[vertex] = STEEL
                section.append(vertex)
            sections.append(section)

        for first, second in zip(sections, sections[1:]):
            for index in range(rod_sides):
                following = (index + 1) % rod_sides
                mesh.faces.new((first[index], first[following],
                                second[following], second[index])).smooth = True
        mesh.faces.new(sections[0])
        mesh.faces.new(sections[-1])


def build(blockout, draining_base=False, rolled_rim=False, loop_handles=False):
    mesh, colors = bmesh.new(), {}

    def ring(radius, height):
        vertices = []
        for index in range(SEGMENTS):
            angle = tau * index / SEGMENTS
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle), height))
            colors[vertex] = STEEL
            vertices.append(vertex)
        return vertices

    def face(vertices, smooth=False):
        mesh.faces.new(vertices).smooth = smooth

    def band(lower, upper, *, openings=(), smooth=True):
        for index in range(SEGMENTS):
            if index not in openings:
                following = (index + 1) % SEGMENTS
                face((lower[index], lower[following], upper[following], upper[index]), smooth)

    def perforated_band(outer_lower, outer_upper, inner_lower, inner_upper,
                        openings, *, smooth=True):
        band(outer_lower, outer_upper, openings=openings, smooth=smooth)
        band(inner_upper, inner_lower, openings=openings, smooth=smooth)
        for index in openings:
            following = (index + 1) % SEGMENTS
            outer_loop = (outer_lower[index], outer_lower[following],
                          outer_upper[following], outer_upper[index])
            inner_loop = (inner_lower[index], inner_lower[following],
                          inner_upper[following], inner_upper[index])
            for corner in range(4):
                next_corner = (corner + 1) % 4
                face((outer_loop[corner], inner_loop[corner],
                      inner_loop[next_corner], outer_loop[next_corner]))

    outer = [ring(radius, height) for radius, height in WALL]
    inner = [ring(radius - 0.002, height) for radius, height in WALL]
    # The drain openings alternate around the wall, leaving a band between rows.
    slot_rows = {} if blockout else {2: 0, 4: 1}
    for row in range(len(WALL) - 1):
        parity = slot_rows.get(row)
        openings = () if parity is None else range(parity, SEGMENTS, 2)
        perforated_band(outer[row], outer[row + 1], inner[row], inner[row + 1], openings)

    rim = [(0.154, 0.116)] if blockout else [
        (0.155, 0.109), (0.160, 0.111), (0.160, 0.115),
        (0.157, 0.119), (0.152, 0.119), (0.148, 0.115),
    ]
    if rolled_rim:
        # Trace the outside of a rolled sheet edge with the same ring count.
        rim = [(0.154, 0.108), (0.1582, 0.1092), (0.160, 0.113),
               (0.1582, 0.1172), (0.154, 0.119), (0.1498, 0.1172)]
    lip = [outer[-1], *(ring(*section) for section in rim), inner[-1]]
    for first, second in zip(lip, lip[1:]):
        band(first, second)

    # The low parts of the foot meet the worktop at Z=0.
    foot = [outer[0], *(ring(*section) for section in (
        (0.078, 0.018), (0.078, 0.003), (0.075, 0.000),
        (0.071, 0.000), (0.068, 0.003), (0.068, 0.017),
    ))]
    if draining_base:
        # Four raised spans let water escape beneath the annular foot.
        for section in foot[2:6]:
            for index, vertex in enumerate(section):
                vertex.co.z += 0.004 * (1 - cos(4 * tau * index / SEGMENTS))
    for first, second in zip(foot, foot[1:]):
        band(first, second, smooth=False)
    # Raise the interior floor just above the underside cap.
    for vertex in inner[0]:
        vertex.co.z = 0.023
    underside, floor = foot[-1], inner[0]
    if draining_base:
        for radius in (0.051, 0.035):
            next_underside = ring(radius, 0.020)
            next_floor = ring(radius, 0.023)
            openings = range(0, SEGMENTS, 4) if radius == 0.035 else ()
            perforated_band(underside, next_underside, floor, next_floor,
                            openings, smooth=False)
            underside, floor = next_underside, next_floor
    face(underside)
    face(floor)

    if loop_handles:
        add_carry_loops(mesh, colors)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--blockout", type=Path)
    modes.add_argument("--draining-base", action="store_true")
    modes.add_argument("--rolled-rim", action="store_true")
    modes.add_argument("--loop-handles", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build(blockout=args.blockout is not None,
                         draining_base=args.draining_base or args.rolled_rim or args.loop_handles,
                         rolled_rim=args.rolled_rim or args.loop_handles,
                         loop_handles=args.loop_handles)
    filename = FILENAME
    if args.draining_base:
        filename = DRAINING_FILENAME
    if args.rolled_rim:
        filename = ROLLED_FILENAME
    if args.loop_handles:
        filename = HANDLES_FILENAME
    if args.blockout:
        filename = str(args.blockout.resolve())
    finalize_and_export(filename, mesh, colors, roughness=0.37, metallic=0.86,
                        illustrative=True)


if __name__ == "__main__":
    main()
