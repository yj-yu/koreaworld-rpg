"""Export an unplaced split pipe cover for a fictional Seoul service alley.

Blender +Z stays up. The back seats on Y=0 and the front faces Blender -Y.
"""
import argparse
from math import asin, cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-alley-pipe-escutcheon-illustrative.glb"
STEEL = (0.54, 0.57, 0.59)
# Radius and projection from the wall, in metres.
BLOCKOUT = ((0.050, 0), (0.050, 0.009), (0.021, 0.009), (0.021, 0))
PROFILE = (
    (0.050, 0), (0.050, 0.0015), (0.047, 0.004),
    (0.030, 0.0075), (0.023, 0.009), (0.021, 0.007), (0.021, 0),
)
HALF_SEAM = 0.00075
FACETS_PER_HALF = 16


def sweep(mesh, colors, profile, start, sectors, *, split):
    sections = []
    for step in range(sectors + int(split)):
        section = []
        for radius, depth in profile:
            inset = asin(HALF_SEAM / radius) if split else 0
            angle = start + inset + (pi - 2 * inset) * step / FACETS_PER_HALF
            vertex = mesh.verts.new((radius * cos(angle), -depth, radius * sin(angle)))
            colors[vertex] = STEEL
            section.append(vertex)
        sections.append(section)

    following = sections[1:] if split else sections[1:] + sections[:1]
    for left, right in zip(sections, following):
        for index in range(len(profile)):
            next_index = (index + 1) % len(profile)
            face = mesh.faces.new((left[index], right[index], right[next_index], left[next_index]))
            face.smooth = split and index < len(profile) - 1
    if split:
        mesh.faces.new(sections[0])
        mesh.faces.new(reversed(sections[-1]))
        for section in (sections[0], sections[-1]):
            for first, second in zip(section, section[1:] + section[:1]):
                mesh.edges.get((first, second)).smooth = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?")
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    if args.blockout:
        sweep(mesh, colors, BLOCKOUT, 0, 2 * FACETS_PER_HALF, split=False)
    else:
        for start in (0, pi):
            sweep(mesh, colors, PROFILE, start, FACETS_PER_HALF, split=True)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Expected closed, outward-facing geometry with positive face areas")
    output = args.output or Path(OUT_DIR) / FILENAME
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.48,
                        metallic=0.65, illustrative=True)


if __name__ == "__main__":
    main()
