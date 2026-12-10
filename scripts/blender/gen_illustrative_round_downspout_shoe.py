"""Export a standalone illustrative rainwater outlet for a Seoul alley facade.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_round_downspout_shoe.py
Pass -- /absolute/path.glb to export elsewhere, or -- /absolute/path.glb --blockout
for the solid comparison piece.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

OUTPUT = (Path(__file__).resolve().parents[2] / "public/models"
          / "seoul-round-downspout-shoe-illustrative.glb")
SIDES = 16
PVC = (0.30, 0.32, 0.32)


def build_shoe(hollow):
    mesh, colors = bmesh.new(), {}
    # Wall at Y=0, outlet turns outward toward -Y. Dimensions are illustrative.
    # Each section describes the center, tilt from vertical and outer radius.
    sections = [(0.041, 0.175, 0, 0.038), (0.041, 0.151, 0, 0.038),
                (0.041, 0.143, 0, 0.034), (0.041, 0.121, 0, 0.034)]
    bend_radius = 0.067
    for degrees in (15, 30, 45):
        angle = math.radians(degrees)
        sections.append((0.041 + bend_radius * (1 - math.cos(angle)),
                         0.121 - bend_radius * math.sin(angle), angle, 0.034))
    angle = math.pi / 4
    bend_y, bend_z, _, _ = sections[-1]
    for length, radius in ((0.043, 0.034), (0.047, 0.036), (0.051, 0.036)):
        sections.append((bend_y + length * math.sin(angle),
                         bend_z - length * math.cos(angle), angle, radius))

    def make_rings(inset, interior):
        rings = []
        for section, (outward, z, pitch, radius) in enumerate(sections):
            ring = []
            for side in range(SIDES):
                azimuth = math.tau * side / SIDES
                lateral = (radius - inset) * math.sin(azimuth)
                vertex = mesh.verts.new(((radius - inset) * math.cos(azimuth),
                                         -outward + lateral * math.cos(pitch),
                                         z - lateral * math.sin(pitch)))
                # Preserve a lighter rim where the lip catches light.
                shade = 0.58 if interior and section not in (0, len(sections) - 1) else 1
                colors[vertex] = tuple(channel * shade for channel in PVC)
                ring.append(vertex)
            rings.append(ring)
        return rings

    def bridge(first, second, smooth):
        for index in range(SIDES):
            following = (index + 1) % SIDES
            face = mesh.faces.new((first[index], first[following],
                                   second[following], second[index]))
            face.smooth = smooth

    outside = make_rings(0, False)
    for first, second in zip(outside, outside[1:]):
        bridge(first, second, True)
    if hollow:
        bore = make_rings(0.003, True)
        for first, second in zip(bore, bore[1:]):
            bridge(first, second, True)
        bridge(outside[0], bore[0], False)
        bridge(outside[-1], bore[-1], False)
    else:
        mesh.faces.new(outside[0])
        mesh.faces.new(outside[-1])

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges):
        raise RuntimeError("Shoe shell has an open edge or inconsistent winding")
    if mesh.calc_volume(signed=True) <= 0:
        raise RuntimeError("Shoe shell normals must face outward")
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=OUTPUT)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build_shoe(hollow=not args.blockout)
    finalize_and_export(str(args.output.resolve()), mesh, colors,
                        roughness=0.55, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
