"""Generate an unplaced rubber door wedge for a generic Seoul alley entry.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_door_wedge.py
Append `-- --recessed-heel`, `-- --rounded-tread`, `-- --smooth-tread`, or `-- --relieved-sole`
to export a separate variant.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-door-wedge-illustrative.glb"
LENGTH = 0.112
RUBBER = (0.235, 0.228, 0.220)


def build_wedge(stations, recessed_heel, relieved_sole, *, smooth_tread=False):
    mesh, colors = bmesh.new(), {}
    sections = []

    # The narrow toe points toward Blender -Y (glTF +Z). The sole rests at Z=0.
    for distance, tread in stations:
        width = 0.016 + 0.006 * distance / LENGTH
        height = 0.003 + 0.026 * distance / LENGTH
        sole = ((-width + 0.001, 0), (width - 0.001, 0))
        sole_shades = (0.78, 0.78)
        if relieved_sole:
            # Two flat contact rails frame an open-ended molded relief.
            # Open it gradually so the thin toe still has a solid web.
            depth = min(0.003, height / 5)
            mouth = width * 0.55
            sole = (
                sole[0], (-mouth, 0), (-mouth + 0.0015, depth),
                (mouth - 0.0015, depth), (mouth, 0), sole[1],
            )
            sole_shades = (0.78, 0.78, 0.66, 0.66, 0.78, 0.78)
        profile = sole + (
            (width, 0.001), (width, height - 0.001),
            (width - 0.002, height), (width - 0.005, height + tread),
            (-width + 0.005, height + tread), (-width + 0.002, height),
            (-width, height - 0.001), (-width, 0.001),
        )
        section = [mesh.verts.new((x, distance - LENGTH, z)) for x, z in profile]
        sections.append(section)
        shades = sole_shades + (0.86, 0.96, 1.12, 1.12, 1.12, 1.12, 0.96, 0.86)
        for vertex, shade in zip(section, shades):
            colors[vertex] = tuple(channel * shade for channel in RUBBER)

    if recessed_heel:
        # Follow the heel outline through a beveled mouth to a tapered blind pocket.
        heel = sections[-1]
        center_z = 0.0145
        for depth, scale in ((0.0, 0.74), (0.0015, 0.65), (0.010, 0.58)):
            pocket = []
            for vertex in heel:
                x, _, z = vertex.co
                inset = mesh.verts.new((x * scale, -depth, center_z + (z - center_z) * scale))
                colors[inset] = colors[vertex]
                pocket.append(inset)
            sections.append(pocket)

    mesh.faces.new(sections[0])
    mesh.faces.new(sections[-1][::-1])
    for section_index, (toe, heel) in enumerate(zip(sections, sections[1:])):
        on_rib = smooth_tread and (stations[section_index][1] > 0
                                   or stations[section_index + 1][1] > 0)
        for index in range(len(toe)):
            following = (index + 1) % len(toe)
            face = mesh.faces.new((toe[index], toe[following], heel[following], heel[index]))
            # Smooth across each raised rib and keep the flat ramp between
            # ribs crisp where it meets the molded tread.
            face.smooth = on_rib and index == 5

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--recessed-heel", action="store_true")
    variants.add_argument("--rounded-tread", action="store_true")
    variants.add_argument("--smooth-tread", action="store_true")
    variants.add_argument("--relieved-sole", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()

    rib_profile = ((-0.003, 0), (-0.001, 0.0016), (0.001, 0.0016), (0.003, 0))
    if args.rounded_tread or args.smooth_tread or args.relieved_sole:
        # Soften the molded crown within the same rib width and maximum rise.
        rib_profile = (
            (-0.003, 0), (-0.00165, 0.00125), (0, 0.0016),
            (0.00165, 0.00125), (0.003, 0),
        )

    stations = [(0.0, 0.0)]
    for center in (0.025, 0.037, 0.049, 0.061, 0.073, 0.085):
        stations.extend((center + offset, rise) for offset, rise in rib_profile)
    stations.append((LENGTH, 0.0))
    mesh, colors = build_wedge(stations, args.recessed_heel, args.relieved_sole,
                              smooth_tread=args.smooth_tread)
    filename = FILENAME
    if args.recessed_heel:
        filename = "seoul-door-wedge-illustrative-recessed-heel.glb"
    elif args.rounded_tread:
        filename = "seoul-door-wedge-illustrative-rounded-tread.glb"
    elif args.smooth_tread:
        filename = "seoul-door-wedge-illustrative-smooth-tread.glb"
    elif args.relieved_sole:
        filename = "seoul-door-wedge-illustrative-relieved-sole.glb"
    finalize_and_export(filename, mesh, colors, roughness=0.84, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
