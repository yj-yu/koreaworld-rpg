"""Export original unplaced Seoul market serving tongs in Blender background mode.

Pass -- --blockout /tmp/tongs-before.glb to export the plain comparison model.
Pass -- --formed-handles to export the unplaced pressed-rib variant.
"""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export


def build(blockout, formed_handles=False):
    # The strip rests on its side. Each station gives the lengthwise
    # position, half-opening, strip width, and depth of the stamped cup.
    arm = [
        (0.012, 0.009, 0.018, 0),
        (0.065, 0.013, 0.016, 0),
        (0.140, 0.023, 0.014, 0),
        (0.173, 0.029, 0.016, 0),
        (0.182, 0.031, 0.024, 0.002),
        (0.190, 0.032, 0.027, 0.004),
        (0.198, 0.033, 0.025, 0.002),
        (0.206, 0.034, 0.027, 0.004),
        (0.214, 0.035, 0.024, 0.002),
        (0.222, 0.036, 0.024, 0.004),
        (0.230, 0.037, 0.020, 0.002),
        (0.236, 0.037, 0.017, 0.002),
        (0.240, 0.037, 0.010, 0),
    ]
    if blockout:
        arm = [(x, y, 0.018, 0) for x, y, _, _ in (arm[0], arm[2], arm[-1])]
    if formed_handles:
        # Keep the strip edges on the existing taper. Only the center of
        # each face lifts through the rib, so the inside has a matching recess.
        start, end = arm[1:3]
        rib = []
        for x in (0.085, 0.119):
            t = (x - start[0]) / (end[0] - start[0])
            half_opening = start[1] + t * (end[1] - start[1])
            width = start[2] + t * (end[2] - start[2])
            rib.append((x, half_opening, width, 0.0016))
        arm[2:2] = rib

    heel = [
        (0.012 - 0.012 * sin(angle), -0.009 * cos(angle), 0.018, 0)
        for angle in (pi * step / 8 for step in range(1, 8))
    ]
    stations = [(x, -y, width, cup) for x, y, width, cup in reversed(arm)]
    stations.extend(heel)
    stations.extend(arm)

    mesh = bmesh.new()
    colors = {}
    sections = []
    steel = (0.68, 0.69, 0.69)
    for index, (x, y, width, cup) in enumerate(stations):
        before = Vector(stations[max(0, index - 1)][:2])
        after = Vector(stations[min(index + 1, len(stations) - 1)][:2])
        tangent = (after - before).normalized()
        outward = Vector((-tangent.y, tangent.x))
        # Opposite faces share the same stamped profile and are separated
        # by 1.2 mm of stock. Close both cut ends after lofting.
        section = []
        for offset, height in (
            (-0.0006, 0), (cup - 0.0006, width / 2), (-0.0006, width),
            (0.0006, width), (cup + 0.0006, width / 2), (0.0006, 0),
        ):
            vertex = mesh.verts.new((x + offset * outward.x,
                                     y + offset * outward.y, height))
            colors[vertex] = steel
            section.append(vertex)
        sections.append(section)

    for first, second in zip(sections, sections[1:]):
        for index in range(len(first)):
            following = (index + 1) % len(first)
            face = mesh.faces.new((first[index], first[following],
                                   second[following], second[index]))
            face.smooth = not blockout and index in (0, 1, 3, 4)
    for end in (sections[0], sections[-1]):
        for corners in ((0, 1, 4, 5), (1, 2, 3, 4)):
            mesh.faces.new([end[index] for index in corners])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", type=Path)
    variants.add_argument("--formed-handles", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build(blockout=args.blockout is not None,
                         formed_handles=args.formed_handles)
    filename = "seoul-market-serving-tongs-illustrative.glb"
    if args.blockout:
        filename = str(args.blockout.resolve())
    elif args.formed_handles:
        filename = "seoul-market-serving-tongs-illustrative-formed-handles.glb"
    finalize_and_export(filename, mesh, colors, roughness=0.33, metallic=0.82,
                        illustrative=True)


if __name__ == "__main__":
    main()
