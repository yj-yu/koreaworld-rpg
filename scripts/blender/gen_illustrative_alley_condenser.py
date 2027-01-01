"""Generate the unplaced alley condenser, with the outlet facing glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_condenser.py
Append -- --baseline /tmp/condenser-before.glb to export the flat blockout.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-alley-condenser-illustrative.glb"
CABINET = (0.80, 0.80, 0.75)
SHROUD = (0.27, 0.28, 0.27)
DARK = (0.11, 0.12, 0.12)
GUARD = (0.43, 0.45, 0.44)
FAN_X, FAN_Z = -0.115, 0.30
FRONT = -0.165
OUTLET_RADIUS = 0.188
SEGMENTS = 24
FORWARD = Matrix.Rotation(math.pi / 2, 3, "X")


def circular_ring(mesh, radius, depth):
    return [
        mesh.verts.new((FAN_X + radius * math.cos(angle), depth,
                        FAN_Z + radius * math.sin(angle)))
        for angle in (math.tau * i / SEGMENTS for i in range(SEGMENTS))
    ]


def bridge(mesh, outer, inner):
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        mesh.faces.new((outer[i], outer[j], inner[j], inner[i]))


def build(baseline):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, rotation=None):
        add_part(mesh, colors, make_box(*size, center, rotation), color)

    # The cabinet core closes the cavity behind the fan. Its front face is
    # covered by the recessed back plate and folded edges of the fascia.
    box((0.76, 0.28, 0.48), (0, 0.025, FAN_Z), CABINET)
    box((0.255, 0.05, 0.48), (0.2525, -0.14, FAN_Z), CABINET)
    box((0.147, 0.012, 0.287), (0.265, FRONT, 0.298), (0.74, 0.75, 0.71))
    for x in (-0.255, 0.255):
        box((0.095, 0.37, 0.023), (x, 0, 0.0115), DARK)
        box((0.045, 0.275, 0.039), (x, 0, 0.0415), SHROUD)

    fascia = bmesh.new()
    outer = []
    for i in range(SEGMENTS):
        angle = math.tau * i / SEGMENTS
        x, z = math.cos(angle), math.sin(angle)
        scale = 0.24 / max(abs(x), abs(z))
        outer.append(fascia.verts.new((FAN_X + x * scale, FRONT, FAN_Z + z * scale)))
    opening = circular_ring(fascia, OUTLET_RADIUS, FRONT)
    bridge(fascia, outer, opening)
    # Fold the outer edges back into the core to close the panel from glancing views.
    folded_edge = [fascia.verts.new((v.co.x, -0.114, v.co.z)) for v in outer]
    bridge(fascia, folded_edge, outer)
    add_part(mesh, colors, fascia, CABINET)

    if baseline:
        # A flat dark outlet mark is the blockout used for comparison.
        add_part(mesh, colors,
                 make_cyl(OUTLET_RADIUS, OUTLET_RADIUS, 0.017, SEGMENTS,
                          (FAN_X, FRONT + 0.0085, FAN_Z), FORWARD), DARK)
    else:
        recess = bmesh.new()
        rim = circular_ring(recess, OUTLET_RADIUS, FRONT)
        throat = circular_ring(recess, 0.181, -0.153)
        back = circular_ring(recess, 0.181, -0.117)
        bridge(recess, rim, throat)
        bridge(recess, throat, back)
        recess.faces.new(back)
        add_part(mesh, colors, recess, DARK)

        # Three stylized blades sit behind the guard. The hub hides their roots.
        for i in range(3):
            blade = bmesh.new()
            angle = i * math.tau / 3
            profile = ((0.026, 0), (0.135, -0.08), (0.158, 0.20),
                       (0.139, 0.54), (0.047, 0.66))
            blade.faces.new([blade.verts.new((FAN_X + r * math.cos(angle + a), -0.128,
                                              FAN_Z + r * math.sin(angle + a)))
                             for r, a in profile])
            add_part(mesh, colors, blade, SHROUD)
        add_part(mesh, colors, make_cyl(0.039, 0.039, 0.012, 12,
                                       (FAN_X, -0.13, FAN_Z), FORWARD), SHROUD)

        guard = bmesh.new()
        for radius in (0.055, 0.086, 0.117, 0.148, 0.179):
            face = circular_ring(guard, radius, -0.164)
            bevel = circular_ring(guard, radius - 0.006, -0.161)
            bridge(guard, face, bevel)
        add_part(mesh, colors, guard, GUARD)
        for angle in (math.pi / 4, -math.pi / 4):
            box((0.382, 0.007, 0.007), (FAN_X, -0.161, FAN_Z), GUARD,
                Matrix.Rotation(angle, 3, "Y"))

    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, metavar="PATH")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    mesh, colors = build(baseline=args.baseline is not None)
    # The shared exporter accepts absolute paths for scratch captures.
    filename = str(args.baseline.resolve()) if args.baseline else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.71, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
