"""Generate an unplaced Seoul market produce crate with Blender in background mode."""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-crate-illustrative.glb"
FEET_FILENAME = "seoul-market-crate-illustrative-molded-feet.glb"
# Grid breakpoints in metres. The middle cells are deliberately wider than the ribs.
X = (-0.290, -0.274, -0.200, -0.174, -0.071, 0.071, 0.174, 0.200, 0.274, 0.290)
Y = (-0.190, -0.174, -0.085, -0.058, 0.058, 0.085, 0.174, 0.190)
Z = (0.0, 0.026, 0.067, 0.087, 0.138, 0.176, 0.205, 0.213, 0.222, 0.226)
# The flange grows out of the top rail. Its chamfer leaves the mouth unchanged.
RIM_OFFSETS = {0.213: 0.009, 0.222: 0.009, 0.226: 0.005}
# Taper the ends of each handhold into the surrounding molded wall.
# Move the outer and inner wall vertices together to keep the bore straight.
HANDHOLD_CORNER_OFFSETS = {0.176: 0.006, 0.205: -0.008}
BOTTOM = (0.25, 0.36, 0.26)
WALL = (0.30, 0.43, 0.30)
RIM = (0.37, 0.49, 0.35)

# Counterclockwise from outside, for each outward normal.
SIDES = (
    ((-1, 0, 0), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0))),
    ((1, 0, 0), ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1))),
    ((0, -1, 0), ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1))),
    ((0, 1, 0), ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0))),
    ((0, 0, -1), ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0))),
    ((0, 0, 1), ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))),
)


def solid(x, y, z):
    if z == 0:
        # Four through-slots reuse the wall grid, leaving the center and perimeter solid.
        return not (x in (3, 5) and y in (2, 4))
    if y in (0, len(Y) - 2):
        # Two rows of vents down each long wall.
        return z not in (1, 3) or x not in (2, 4, 6)
    if x in (0, len(X) - 2):
        # Lower vents and a wider handhold below the top rail on each short end.
        return not ((z == 1 and y in (2, 4)) or (z == 5 and y in (2, 3, 4)))
    return False


def build(*, tapered_handholds=False, molded_feet=False):
    mesh = bmesh.new()
    vertices = {}
    colors = {}
    cells = {
        (x, y, z)
        for z in range(len(Z) - 1)
        for y in range(len(Y) - 1)
        for x in range(len(X) - 1)
        if solid(x, y, z)
    }
    if molded_feet:
        # One extra cell below each corner of the floor. Keep the original
        # ground plane at the soles and lift the underside between the feet.
        cells.update((x, y, -1) for x in (1, 7) for y in (1, 5))
    # Emit the exterior of the shell, including the inside faces of the vents.
    for x, y, z in sorted(cells):
        for (dx, dy, dz), corners in SIDES:
            if (x + dx, y + dy, z + dz) in cells:
                continue
            face = []
            for ox, oy, oz in corners:
                key = (x + ox, y + oy, z + oz)
                if key not in vertices:
                    ix, iy, iz = key
                    height = Z[iz] if iz >= 0 else 0.0
                    offset = RIM_OFFSETS.get(height, 0.0)
                    px, py = X[ix], Y[iy]
                    if molded_feet and iz == 0:
                        height = 0.008
                    if iz == -1:
                        # Inset each sole within its root for a molded taper.
                        px += 0.008 if ix in (1, 7) else -0.008
                        py += 0.008 if iy in (1, 5) else -0.008
                    if tapered_handholds and abs(px) >= X[-2] and abs(py) == Y[-3]:
                        height += HANDHOLD_CORNER_OFFSETS.get(height, 0.0)
                    vertex = mesh.verts.new((
                        px + math.copysign(offset, px) if abs(px) == X[-1] else px,
                        py + math.copysign(offset, py) if abs(py) == Y[-1] else py,
                        height,
                    ))
                    vertices[key] = vertex
                    colors[vertex] = BOTTOM if iz < 2 else RIM if iz >= 6 else WALL
                face.append(vertices[key])
            mesh.faces.new(face)
    return mesh, colors


if __name__ == "__main__":
    clear_scene()
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    molded_feet = "--molded-feet" in args
    tapered_handholds = molded_feet or "--tapered-handholds" in args
    filename = FILENAME
    if molded_feet:
        filename = FEET_FILENAME
    elif tapered_handholds:
        filename = "seoul-market-crate-illustrative-tapered-handholds.glb"
    shell, vertex_colors = build(tapered_handholds=tapered_handholds, molded_feet=molded_feet)
    finalize_and_export(
        filename, shell, vertex_colors, roughness=0.57, metallic=0.0, illustrative=True
    )
