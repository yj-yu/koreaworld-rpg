"""Export an original, unplaced floor doorstop for a Seoul shop entrance."""

import argparse
from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import OUT_DIR, clear_scene, make_pbr_material

SIDES = 24
FILENAME = "seoul-floor-door-stop-illustrative.glb"
SOCKET_FILENAME = "seoul-floor-door-stop-illustrative-hex-socket.glb"


def build(blockout, hex_socket):
    # Radius and floor-relative height in meters. The buffer spans rings 2~7.
    profile = (
        (0.018, 0.000), (0.019, 0.001), (0.019, 0.024),
        (0.021, 0.024), (0.023, 0.026), (0.023, 0.032),
        (0.021, 0.034), (0.019, 0.034), (0.019, 0.041),
        (0.018, 0.043), (0.016, 0.044),
    )
    if blockout:
        profile = ((0.023, 0.000), (0.023, 0.044))

    bm = bmesh.new()
    angles = [tau * step / SIDES for step in range(SIDES)]
    rings = [
        [bm.verts.new((radius * cos(angle), radius * sin(angle), height)) for angle in angles]
        for radius, height in profile
    ]
    if hex_socket:
        # Recess the drive into the existing cap. Each hex side is split into
        # four edges so the socket and the 24-sided outer rim share a mesh.
        for radius, height in ((0.0042, 0.044), (0.0035, 0.0433), (0.0035, 0.0412)):
            ring = []
            for step, angle in enumerate(angles):
                side_angle = tau * (step // 4 + 0.5) / 6
                reach = radius * cos(pi / 6) / cos(angle - side_angle)
                ring.append(bm.verts.new((reach * cos(angle), reach * sin(angle), height)))
            rings.append(ring)
    bm.faces.new(rings[0][::-1])
    for index, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for side in range(SIDES):
            following = (side + 1) % SIDES
            face = bm.faces.new((lower[side], lower[following], upper[following], upper[side]))
            face.material_index = int(not blockout and 2 <= index < 7)
            face.smooth = (index < len(profile) - 1
                           and profile[index][1] != profile[index + 1][1])
    bm.faces.new(rings[-1])
    assert all(edge.is_manifold and edge.is_contiguous for edge in bm.edges)
    assert all(face.calc_area() > 0 for face in bm.faces)
    assert bm.calc_volume(signed=True) > 0

    mesh = bpy.data.meshes.new("Doorstop")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", type=Path, help="Export the plain cylinder baseline")
    variants.add_argument("--hex-socket", action="store_true", help="Export the recessed-drive variant")
    parser.add_argument("--output", type=Path, help="Override the finished model path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output:
        parser.error("--blockout and --output are mutually exclusive")
    filename = SOCKET_FILENAME if args.hex_socket else FILENAME
    output = args.blockout or args.output or Path(OUT_DIR) / filename

    clear_scene()
    mesh = build(args.blockout is not None, args.hex_socket)
    finishes = (
        ("Satin stainless steel", (0.56, 0.58, 0.60, 1.0), 0.34, 0.87),
        ("Black rubber", (0.025, 0.025, 0.025, 1.0), 0.76, 0.0),
    )
    for name, color, roughness, metallic in finishes[:1] if args.blockout else finishes:
        material = make_pbr_material(name, roughness=roughness, metallic=metallic)
        base_color = material.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
        material.node_tree.links.remove(base_color.links[0])
        base_color.default_value = color
        mesh.materials.append(material)

    obj = bpy.data.objects.new("Illustrative floor doorstop", mesh)
    bpy.context.collection.objects.link(obj)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(output.resolve()), export_format="GLB",
                              use_selection=True, export_yup=True, export_extras=True)


if __name__ == "__main__":
    main()
