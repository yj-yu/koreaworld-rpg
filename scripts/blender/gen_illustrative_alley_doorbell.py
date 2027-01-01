"""Generate an original, unplaced surface-mount doorbell for a Seoul alley."""
import argparse
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_seoul_parks_and_entries as props
from gen_illustrative_dock_bumper import ring_solid


def housing():
    # Wall plane is Y=0. Negative Y projects toward the visitor.
    sections = []
    for depth, width, height, corner in (
        (0, 0.033, 0.062, 0.004), (-0.022, 0.033, 0.062, 0.004),
        (-0.027, 0.028, 0.057, 0.003),
    ):
        sections.append([
            (x, depth, z) for x, z in (
                (-width + corner, -height), (width - corner, -height),
                (width, -height + corner), (width, height - corner),
                (width - corner, height), (-width + corner, height),
                (-width, height - corner), (-width, -height + corner),
            )
        ])
    return ring_solid(sections)


def hood():
    # Folded visor with a downward lip and a sloping upper surface.
    profile = [
        (-0.001, 0.068), (-0.050, 0.058), (-0.053, 0.047),
        (-0.049, 0.046), (-0.046, 0.054), (-0.001, 0.063),
    ]
    return ring_solid([[(x, y, z) for y, z in profile] for x in (-0.035, 0.035)])


def hood_side(sign):
    # Taper the return toward the wall below the visor, leaving the button clear.
    # The top edge seats inside the visor and the outer face is inset from its edge.
    profile = (
        (-0.001, 0.065), (-0.048, 0.056), (-0.041, 0.038),
        (-0.021, 0.020), (-0.001, 0.020),
    )
    return ring_solid([
        [(sign * x, y, z) for y, z in profile] for x in (0.0325, 0.0347)
    ])


def button(profile):
    return ring_solid([
        [(radius * cos(tau * i / 20), depth, radius * sin(tau * i / 20) - 0.004)
         for i in range(20)]
        for radius, depth in profile
    ])


def main(output_dir, blockout):
    props.clear_scene()
    mesh, colors = bmesh.new(), {}
    shell = (0.38, 0.41, 0.39)
    ivory = (0.82, 0.79, 0.67)
    if blockout:
        props.add_part(mesh, colors, props.make_box(0.066, 0.027, 0.124, (0, -0.0135, 0)), shell)
        props.add_part(mesh, colors, button(((0.014, -0.026), (0.014, -0.0275))), ivory)
    else:
        props.add_part(mesh, colors, housing(), shell)
        hood_color = (0.29, 0.32, 0.30)
        props.add_part(mesh, colors, hood(), hood_color)
        for side in (-1, 1):
            props.add_part(mesh, colors, hood_side(side), hood_color)
        props.add_part(mesh, colors, button(((0.019, -0.026), (0.019, -0.030),
                                            (0.017, -0.032))), (0.16, 0.18, 0.17))
        props.add_part(mesh, colors, button(((0.014, -0.031), (0.014, -0.035),
                                            (0.0115, -0.038))), ivory)
        screw_axis = Matrix.Rotation(tau / 4, 3, "X")
        for height in (-0.042, 0.037):
            screw = props.make_cyl(0.0031, 0.0026, 0.002, 8,
                                   (0, -0.0275, height), rot=screw_axis)
            props.add_part(mesh, colors, screw, (0.54, 0.55, 0.51))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges):
        raise ValueError("Doorbell parts must be closed and consistently wound")

    output_dir.mkdir(parents=True, exist_ok=True)
    props.OUT_DIR = str(output_dir)
    filename = ("doorbell-blockout.glb" if blockout
                else "seoul-alley-doorbell-illustrative.glb")
    props.finalize_and_export(filename, mesh, colors, roughness=0.64, metallic=0,
                              illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path(props.OUT_DIR))
    parser.add_argument("--blockout", action="store_true")
    main(**vars(parser.parse_args(args)))
