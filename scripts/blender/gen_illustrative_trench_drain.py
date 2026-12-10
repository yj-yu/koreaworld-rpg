"""Generate a site-independent, unplaced Seoul alley trench drain.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_trench_drain.py
Append -- --lift-slots to export the standalone review variant.
Append -- --concrete-channel to export the lift-slot variant with a matte liner.
"""

import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-trench-drain-illustrative.glb"
LIFT_SLOT_FILENAME = "seoul-trench-drain-illustrative-lift-slots.glb"
CONCRETE_FILENAME = "seoul-trench-drain-illustrative-concrete-channel.glb"
FRAME = (0.32, 0.35, 0.36)
CHANNEL = (0.16, 0.18, 0.18)
STEEL = (0.49, 0.53, 0.54)


def make_liftable_end_rail(center_x):
    rail = bmesh.new()
    # A continuous ring keeps steel on both sides of the through-slot.
    profile = (
        (0.011, 0.063, -0.025),  # outer wall
        (0.011, 0.063, -0.004),
        (0.010, 0.062, -0.003),  # 1 mm outer bevel
        (0.005, 0.017, -0.003),  # 10 × 34 mm opening at the surface
        (0.004, 0.016, -0.004),  # 8 × 32 mm throat
        (0.004, 0.016, -0.025),
    )
    rings = []
    for half_x, half_y, z in profile:
        rings.append([rail.verts.new((center_x + x, y, z)) for x, y in (
            (-half_x, -half_y), (half_x, -half_y),
            (half_x, half_y), (-half_x, half_y),
        )])
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for index in range(4):
            neighbor = (index + 1) % 4
            rail.faces.new((lower[index], lower[neighbor], upper[neighbor], upper[index]))
    return rail


def build_drain(*, lift_slots=False):
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, top_bevel=0):
        part = make_box(*size, center)
        if top_bevel:
            top = center[2] + size[2] / 2
            edges = [edge for edge in part.edges
                     if all(abs(vertex.co.z - top) < 1e-6 for vertex in edge.verts)]
            bmesh.ops.bevel(part, geom=edges, offset=top_bevel, segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    # Pavement datum is Z=0. The liner sits below the frame and grate.
    box((1.04, 0.22, 0.012), (0, 0, -0.104), CHANNEL)
    # Stop the longitudinal pieces at the inside faces of the end caps.
    for side in (-1, 1):
        box((0.994, 0.020, 0.074), (0, side * 0.1, -0.061), CHANNEL)
        box((0.994, 0.028, 0.024), (0, side * 0.096, -0.012), FRAME, 0.002)
        box((0.994, 0.024, 0.010), (0, side * 0.084, -0.029), FRAME)
        box((0.023, 0.22, 0.098), (side * 0.5085, 0, -0.049), FRAME, 0.002)

    # Two lift-out sections share the ledges and leave an 8 mm center joint.
    for panel_x in (-0.248, 0.248):
        for side in (-1, 1):
            box((0.488, 0.016, 0.022), (panel_x, side * 0.071, -0.014), STEEL, 0.001)
            end_x = panel_x + side * 0.233
            if lift_slots:
                add_part(mesh, colors, make_liftable_end_rail(end_x), STEEL)
            else:
                box((0.022, 0.126, 0.022), (end_x, 0, -0.014), STEEL, 0.001)

        # The crossbars span the channel, with 18 mm gaps between the bar bodies.
        for index in range(-6, 7):
            box((0.016, 0.132, 0.017),
                (panel_x + index * 0.034, 0, -0.0125), STEEL, 0.001)

    return mesh, colors


def main():
    clear_scene()
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ()
    concrete_channel = "--concrete-channel" in args
    lift_slots = concrete_channel or "--lift-slots" in args
    filename = LIFT_SLOT_FILENAME if lift_slots else FILENAME
    finishes = ()
    if concrete_channel:
        filename = CONCRETE_FILENAME
        finishes = (("MatteConcreteChannel", (CHANNEL,), 0.86, 0.0),)
    mesh, colors = build_drain(lift_slots=lift_slots)
    finalize_and_export(filename, mesh, colors, roughness=0.57, metallic=0.48,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    main()
