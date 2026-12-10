"""Generate an original, unplaced rain barrel for a fictional Seoul park."""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

BODY = (0.30, 0.39, 0.33)
LID = (0.21, 0.27, 0.23)
SCREEN = (0.10, 0.12, 0.11)
BASE = (0.45, 0.44, 0.40)
BRASS = (0.65, 0.49, 0.28)
HANDLE = (0.62, 0.25, 0.16)
FRONT = Matrix.Rotation(math.pi / 2, 3, 'X')
SIDE = Matrix.Rotation(math.pi / 2, 3, 'Y')


def turned(profile, sides, origin=(0, 0, 0), rotation=None, *, loop=False):
    """Build a lathed solid or a closed annular profile."""
    mesh = bmesh.new()
    rings = []
    for radius, height in profile:
        ring = []
        for side in range(sides):
            angle = math.tau * side / sides
            local = Vector((radius * math.cos(angle), radius * math.sin(angle), height))
            ring.append(mesh.verts.new(Vector(origin) + (rotation @ local if rotation is not None else local)))
        rings.append(ring)

    next_rings = rings[1:] + rings[:1] if loop else rings[1:]
    for lower, upper in zip(rings, next_rings):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
    if not loop:
        mesh.faces.new(rings[0][::-1])
        mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires --output")
    output = args.output or Path(furniture.OUT_DIR) / "seoul-park-rain-barrel-illustrative.glb"
    furniture.OUT_DIR = str(output.parent)
    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}

    def add(part, color, *, smooth=False):
        if any(not edge.is_manifold for edge in part.edges) or any(
            face.calc_area() <= 1e-10 for face in part.faces
        ):
            raise ValueError("Expected closed, nondegenerate barrel components")
        first_face = len(mesh.faces)
        furniture.add_part(mesh, colors, part, color, smooth=smooth)
        if smooth:
            mesh.faces.ensure_lookup_table()
            for index in range(first_face, len(mesh.faces)):
                face = mesh.faces[index]
                if len(face.verts) > 4:
                    face.smooth = False

    if args.blockout:
        add(furniture.make_box(0.60, 0.60, 0.14, (0, 0, 0.07)), BASE)
        add(furniture.make_cyl(0.30, 0.30, 0.74, 24, (0, 0, 0.51)), BODY, smooth=True)
    else:
        # Draw a rounded molded body with two integral reinforcing bands.
        profile = [(0.246, 0.14), (0.268, 0.15), (0.284, 0.179), (0.284, 0.275)]
        for height in (0.35, 0.65):
            profile.extend((radius, height + offset) for radius, offset in
                           ((0.286, -0.020), (0.298, -0.010),
                            (0.300, -0.005), (0.300, 0.005),
                            (0.298, 0.010), (0.286, 0.020)))
        profile.extend(((0.286, 0.755), (0.275, 0.803), (0.260, 0.829)))
        add(turned(profile, 24), BODY, smooth=True)

        # The closed cover steps down into a recessed, coarse inlet grille.
        add(turned(((0.262, 0.825), (0.275, 0.832), (0.275, 0.862),
                    (0.266, 0.874), (0.088, 0.880), (0.074, 0.873),
                    (0.074, 0.851), (0.067, 0.851)), 24), LID)
        add(furniture.make_cyl(0.073, 0.073, 0.006, 24, (0, 0, 0.852)), SCREEN)
        for x in (-0.048, -0.024, 0, 0.024, 0.048):
            chord = 2 * math.sqrt(0.074**2 - x**2)
            add(furniture.make_box(0.006, chord + 0.002, 0.009, (x, 0, 0.864)), LID)

        # Two concrete sleepers raise the vessel and leave a gap underneath.
        for y in (-0.174, 0.174):
            add(furniture.make_box(0.56, 0.19, 0.142, (0, y, 0.071)), BASE)

        # The upper side port has a modeled bore and a dark backing inside.
        add(turned(((0.040, 0), (0.040, 0.024), (0.031, 0.031),
                    (0.031, 0.059), (0.023, 0.059), (0.023, 0)), 12,
                   (0.267, 0, 0.749), SIDE, loop=True), LID, smooth=True)
        add(furniture.make_cyl(0.024, 0.024, 0.006, 12, (0.29, 0, 0.749), rot=SIDE), SCREEN)

        # The low brass draw-off valve faces Blender -Y, glTF +Z.
        add(furniture.make_cyl(0.034, 0.034, 0.032, 8, (0, -0.283, 0.244), rot=FRONT), LID)
        add(furniture.make_cyl(0.016, 0.016, 0.078, 12, (0, -0.331, 0.244), rot=FRONT), BRASS)
        add(turned(((0.014, 0), (0.018, 0.009), (0.015, 0.037),
                    (0.009, 0.037), (0.009, 0.015), (0.014, 0.015)), 12,
                   (0, -0.366, 0.249), Matrix.Rotation(math.pi, 3, 'X'), loop=True),
            BRASS, smooth=True)
        add(furniture.make_cyl(0.010, 0.010, 0.031, 10, (0, -0.349, 0.266)), BRASS)
        add(furniture.make_box(0.065, 0.017, 0.009, (0.014, -0.349, 0.279)), HANDLE)

    furniture.finalize_and_export(
        output.name, mesh, colors, roughness=0.72, metallic=0.0,
        illustrative=True,
        surface_finishes=(("Satin brass", {"roughness": 0.45, "metallic": 0.75}, (BRASS,)),)
        if not args.blockout else (),
    )


if __name__ == "__main__":
    main()
