"""Generate an illustrative, unplaced Seoul stream stepping stone.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_stepping_stone.py
Pass -- --chipped-shoulder, -- --mottled-tread or -- --damp-base for a variant.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-stream-stepping-stone-illustrative.glb"
CHIPPED_FILENAME = "seoul-stream-stepping-stone-illustrative-chipped-shoulder.glb"
MOTTLED_FILENAME = "seoul-stream-stepping-stone-illustrative-mottled-tread.glb"
DAMP_FILENAME = "seoul-stream-stepping-stone-illustrative-damp-base.glb"

# Counterclockwise perimeter in meters. Chipped corners soften the outline
# without making the dressed tread slope.
OUTLINE = (
    (-0.33, -0.32), (0.26, -0.34), (0.45, -0.22), (0.41, 0.21),
    (0.29, 0.33), (-0.24, 0.34), (-0.45, 0.22), (-0.42, -0.20),
)


def main(chipped_shoulder=False, mottled_tread=False, damp_base=False):
    clear_scene()
    mottled_tread = mottled_tread or damp_base
    mesh, colors = bmesh.new(), {}
    rings = []
    # Darker lower stone suggests dampness; the top shoulder catches light.
    # The lower color is baked and independent of scene water level.
    for height, scale, gray in (
        (0.00, 0.91, 0.35),
        (0.15, 1.00, 0.42),
        (0.36, 0.98, 0.53),
        (0.40, 0.89, 0.60),
    ):
        ring = []
        for index, (x, y) in enumerate(OUTLINE):
            edge_height, edge_scale = height, scale
            if (chipped_shoulder or mottled_tread) and height == 0.36:
                # Vary the shoulder break while keeping the dressed tread flat.
                edge_height += (-0.018, 0.009, -0.012, 0.014, -0.024, 0.006, -0.007, 0.012)[index]
                edge_scale += (-0.018, 0.005, -0.015, 0.008, -0.025, 0.010, -0.013, 0.004)[index]
            vertex = mesh.verts.new((x * edge_scale, y * edge_scale, edge_height))
            tone = gray + (0.01, -0.015, 0.005, 0.02)[index % 4]
            colors[vertex] = (tone + 0.015, tone, tone - 0.035)
            ring.append(vertex)
        rings.append(ring)

    if damp_base:
        # Interpolate along the existing lower edges to retain the silhouette.
        # An uneven rise and cool tint suggest dampness wicking into the stone.
        damp_ring = []
        for bottom, shoulder, height, tone in zip(
            rings[0], rings[1],
            (0.083, 0.119, 0.094, 0.070, 0.107, 0.124, 0.090, 0.073),
            (0.29, 0.31, 0.32, 0.30, 0.33, 0.29, 0.31, 0.30),
        ):
            vertex = mesh.verts.new(bottom.co.lerp(shoulder.co, height / 0.15))
            colors[vertex] = (tone - 0.010, tone, tone - 0.012)
            damp_ring.append(vertex)
        rings.insert(1, damp_ring)

    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(OUTLINE)):
            next_index = (index + 1) % len(OUTLINE)
            mesh.faces.new((lower[index], lower[next_index], upper[next_index], upper[index]))
    filename = CHIPPED_FILENAME if chipped_shoulder else FILENAME
    if mottled_tread:
        # Keep the walking surface planar and carry the existing edge tint
        # into the face. Interior samples suggest broad mineral mottling.
        edge = rings[-1]
        inside = []
        for vertex, scale, tone in zip(
            edge,
            (0.57, 0.42, 0.64, 0.47, 0.62, 0.51, 0.66, 0.36),
            (0.63, 0.58, 0.64, 0.61, 0.56, 0.62, 0.57, 0.60),
        ):
            x, y, z = vertex.co
            sample = mesh.verts.new((x * scale, y * scale, z))
            colors[sample] = (tone + 0.015, tone, tone - 0.035)
            inside.append(sample)
        center = mesh.verts.new((0.025, -0.04, 0.40))
        colors[center] = (0.623, 0.608, 0.573)
        for index in range(len(edge)):
            n = (index + 1) % len(edge)
            mesh.faces.new((edge[index], edge[n], inside[n], inside[index]))
            mesh.faces.new((inside[index], inside[n], center))
        filename = DAMP_FILENAME if damp_base else MOTTLED_FILENAME
    else:
        mesh.faces.new(rings[-1])
    finalize_and_export(filename, mesh, colors, roughness=0.9, metallic=0, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--chipped-shoulder", action="store_true")
    variants.add_argument("--mottled-tread", action="store_true")
    variants.add_argument("--damp-base", action="store_true")
    script_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(script_args)
    main(args.chipped_shoulder, args.mottled_tread, args.damp_base)
