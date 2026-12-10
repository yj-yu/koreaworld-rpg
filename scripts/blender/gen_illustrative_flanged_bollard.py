"""Export an original, unplaced Seoul utility-entry bollard in Blender.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_flanged_bollard.py
Pass -- --blockout /tmp/bollard-before.glb to export the comparison model.
"""
import argparse
import math
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, srgb_to_linear

FILENAME = "seoul-bollard-illustrative-flanged.glb"
COAT, BAND, STEEL = range(3)
FINISHES = (
    ("Charcoal powder coat", (0.24, 0.26, 0.27), 0.47, 0.12),
    ("Amber visibility band", (0.92, 0.62, 0.16), 0.33, 0.0),
    ("Satin anchor steel", (0.58, 0.60, 0.61), 0.42, 0.72),
)


def clipped_square(half_width, clip):
    h = half_width
    a = h - clip
    return ((h, -a), (h, a), (a, h), (-a, h),
            (-h, a), (-h, -a), (-a, -h), (a, -h))


def add_shell(vertices, faces, finishes, rings):
    """Join counterclockwise loops and close both ends with outward faces."""
    start = len(vertices)
    sides = len(rings[0][0])
    for outline, height, _ in rings:
        vertices.extend((x, y, height) for x, y in outline)
    faces.append(tuple(reversed(range(start, start + sides))))
    finishes.append(rings[0][2])
    for _, _, finish in rings[:-1]:
        for side in range(sides):
            following = (side + 1) % sides
            faces.append((start + side, start + following,
                          start + sides + following, start + sides + side))
            finishes.append(finish)
        start += sides
    faces.append(tuple(range(start, start + sides)))
    finishes.append(rings[-1][2])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()

    if args.blockout:
        profile = (
            (0.110, 0.0, COAT), (0.110, 0.020, COAT),
            (0.060, 0.020, COAT), (0.060, 0.652, BAND),
            (0.060, 0.696, COAT), (0.060, 0.790, COAT),
        )
        rings = [(((-h, -h), (h, -h), (h, h), (-h, h)), z, finish)
                 for h, z, finish in profile]
    else:
        # Half-width, corner clip and height in meters, then the material
        # for the wall up to the next loop. The flange and post share a shell.
        profile = (
            (0.110, 0.012, 0.000, COAT),
            (0.110, 0.012, 0.016, COAT),
            (0.106, 0.011, 0.020, COAT),
            (0.066, 0.011, 0.020, COAT),
            (0.060, 0.008, 0.026, COAT),
            (0.060, 0.008, 0.648, COAT),
            (0.058, 0.007, 0.652, BAND),
            (0.058, 0.007, 0.696, COAT),
            (0.060, 0.008, 0.700, COAT),
            (0.060, 0.008, 0.782, COAT),
            (0.052, 0.006, 0.790, COAT),
        )
        rings = [(clipped_square(h, clip), z, finish) for h, clip, z, finish in profile]

    vertices, faces, finishes = [], [], []
    add_shell(vertices, faces, finishes, rings)
    if not args.blockout:
        for x, y in ((-0.083, -0.083), (-0.083, 0.083), (0.083, -0.083), (0.083, 0.083)):
            # One profile per anchor groups the washer and chamfered bolt head.
            anchor = []
            for radius, z in ((0.014, 0.019), (0.014, 0.023), (0.010, 0.023),
                              (0.010, 0.030), (0.008, 0.032)):
                outline = tuple(
                    (x + radius * math.cos(math.tau * i / 6),
                     y + radius * math.sin(math.tau * i / 6))
                    for i in range(6)
                )
                anchor.append((outline, z, STEEL))
            add_shell(vertices, faces, finishes, anchor)

    mesh = bpy.data.meshes.new("Flanged bollard")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for name, color, roughness, metallic in FINISHES:
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*map(srgb_to_linear, color), 1.0)
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        mesh.materials.append(material)
    for polygon, finish in zip(mesh.polygons, finishes):
        polygon.material_index = finish

    bollard = bpy.data.objects.new("Illustrative flanged bollard", mesh)
    bpy.context.collection.objects.link(bollard)
    bollard["illustrative"] = True
    bollard["placement"] = "unplaced"
    bollard.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(args.blockout or Path(OUT_DIR) / FILENAME),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()
