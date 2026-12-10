"""Generate an illustrative, unplaced wall-mounted hose hanger."""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-hose-hanger-illustrative.glb"
COATED_STEEL = (0.28, 0.34, 0.31)
ZINC = (0.64, 0.65, 0.62)
HALF_SWEEP = math.radians(60)
# Wall setback and radius from the center of the supporting arc, in meters.
# The radial shoulder at the open end retains the outer hose turn.
SADDLE_SECTION = (
    (0.005, 0.123),
    (0.146, 0.123),
    (0.152, 0.129),
    (0.152, 0.146),
    (0.146, 0.146),
    (0.137, 0.130),
    (0.005, 0.130),
)


def curved_saddle():
    saddle = bmesh.new()
    steps = 16
    sections = []
    for step in range(steps + 1):
        angle = HALF_SWEEP * (2 * step / steps - 1)
        sections.append([
            saddle.verts.new((radius * math.sin(angle), -depth, radius * math.cos(angle)))
            for depth, radius in SADDLE_SECTION
        ])
    for left, right in zip(sections, sections[1:]):
        for i in range(len(SADDLE_SECTION)):
            j = (i + 1) % len(SADDLE_SECTION)
            saddle.faces.new((left[i], left[j], right[j], right[i]))
    saddle.faces.new(sections[0][::-1])
    saddle.faces.new(sections[-1])
    return saddle


def support_gusset(x):
    gusset = bmesh.new()
    # The horizontal edge meets the underside of the saddle. The short
    # vertical edge sits inside the wall plate and the diagonal clears the coil.
    profile = ((-0.004, 0.050), (-0.004, 0.114), (-0.120, 0.114))
    left, right = [
        [gusset.verts.new((x + offset, y, z)) for y, z in profile]
        for offset in (-0.0025, 0.0025)
    ]
    gusset.faces.new(left[::-1])
    gusset.faces.new(right)
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        gusset.faces.new((left[i], left[j], right[j], right[i]))
    return gusset


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", type=Path, help="export the rectangular baseline here")
    mode.add_argument("--output", type=Path, help="override the finished GLB path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    plate = furniture.make_box(0.186, 0.008, 0.220, (0, -0.004, 0.110))
    furniture.add_part(mesh, colors, plate, COATED_STEEL)

    if args.blockout:
        width = 2 * 0.146 * math.sin(HALF_SWEEP)
        slab = furniture.make_box(width, 0.147, 0.040, (0, -0.0785, 0.126))
        furniture.add_part(mesh, colors, slab, COATED_STEEL)
    else:
        furniture.add_part(mesh, colors, curved_saddle(), COATED_STEEL, smooth=True)
        fastener_axis = Matrix.Rotation(math.pi / 2, 3, "X")
        for x in (-0.056, 0.056):
            furniture.add_part(mesh, colors, support_gusset(x), COATED_STEEL)
            head = furniture.make_cyl(0.008, 0.0066, 0.005, 6, (x, -0.0095, 0.186),
                                      rot=fastener_axis)
            furniture.add_part(mesh, colors, head, ZINC)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    # Smooth along the sweep while retaining the profile's formed edges.
    for edge in mesh.edges:
        edge.smooth = edge.calc_face_angle() < math.radians(15)

    output = args.blockout or args.output
    if output:
        furniture.OUT_DIR = str(output.resolve().parent)
    furniture.finalize_and_export(
        output.name if output else FILENAME, mesh, colors,
        roughness=0.72, metallic=0.0, illustrative=True,
        surface_finishes=(
            ("Satin zinc hardware", {"roughness": 0.49, "metallic": 0.72}, (ZINC,)),
        ) if not args.blockout else (),
    )


if __name__ == "__main__":
    main()
