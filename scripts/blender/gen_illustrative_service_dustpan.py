"""Generate an illustrative, unplaced upright dustpan for a Seoul service entry.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --blockout /tmp/before.glb to export the comparison blockout.
"""
import argparse
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-service-dustpan-illustrative.glb"
PAN = (0.31, 0.42, 0.50)
GRIP = (0.18, 0.26, 0.32)
SHAFT = (0.58, 0.61, 0.61)


def molded_pan():
    """Build the pan as a closed shell with an open basin and a low mouth."""
    mesh = bmesh.new()
    # The two forward corners form the sweep edge. The following corners
    # start the retaining walls. The rear corners support the handle socket.
    perimeter = (
        (-0.158, -0.132, 0.003), (0.158, -0.132, 0.003),
        (0.173, -0.104, 0.011), (0.169, -0.061, 0.043),
        (0.152, 0.102, 0.110), (0.132, 0.132, 0.122),
        (-0.132, 0.132, 0.122), (-0.152, 0.102, 0.110),
        (-0.169, -0.061, 0.043), (-0.173, -0.104, 0.011),
    )
    bottom = [mesh.verts.new((0.96 * x, y, 0)) for x, y, _ in perimeter]
    rim = [mesh.verts.new((x, y, z)) for x, y, z in perimeter]
    inner = [mesh.verts.new((0.955 * x, 0.95 * y, z)) for x, y, z in perimeter]
    # The front inside edge rises gently into the flat collection floor.
    floor = [mesh.verts.new((0.918 * x, 0.79 * y + 0.012, 0.009))
             for x, y, _ in perimeter]
    mesh.faces.new(bottom[::-1])
    mesh.faces.new(floor)
    for outer, inset in ((bottom, rim), (rim, inner), (inner, floor)):
        for index in range(len(perimeter)):
            nxt = (index + 1) % len(perimeter)
            mesh.faces.new((outer[index], outer[nxt], inset[nxt], inset[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    base, top = Vector((0, 0.122, 0.099)), Vector((0, 0.160, 0.932))

    def handle_part(start, end, radius, color):
        part = make_strut(base.lerp(top, start), base.lerp(top, end),
                          radius, segs=12, cap=True)
        add_part(mesh, colors, part, color)

    if args.blockout:
        pan = make_box(0.346, 0.264, 0.122, (0, 0, 0.061))
    else:
        pan = molded_pan()
        # Both the shaft and its socket extend inside the back of the pan.
        handle_part(-0.01, 0.076, 0.021, PAN)
        handle_part(0.982, 1.0, 0.013, GRIP)
    add_part(mesh, colors, pan, PAN)
    handle_part(0.0, 0.99, 0.010, SHAFT)
    handle_part(0.869, 0.987, 0.016, GRIP)
    filename = str(args.blockout.resolve()) if args.blockout else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.69, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
