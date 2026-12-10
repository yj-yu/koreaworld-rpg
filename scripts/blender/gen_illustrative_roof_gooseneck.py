"""Generate an illustrative, unplaced rooftop exhaust for Seoul's low-rise scenery.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_gooseneck.py
Append -- --retained-screen to generate the separate unplaced variant.
Append -- --rounder-duct to generate the higher-resolution duct variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)

FILENAME = "seoul-roof-gooseneck-illustrative.glb"
RETAINED_SCREEN = "seoul-roof-gooseneck-illustrative-retained-screen.glb"
ROUNDER_DUCT = "seoul-roof-gooseneck-illustrative-rounder-duct.glb"
BEND_RADIUS = 0.160
SPRING_HEIGHT = 0.204
OUTLET_X = 2 * BEND_RADIUS
STEEL = (0.57, 0.61, 0.62)
HEM = (0.64, 0.67, 0.68)
LINER = (0.26, 0.29, 0.30)
BAFFLE = (0.12, 0.14, 0.15)
SEAL = (0.18, 0.20, 0.20)


def ring(mesh, colors, x, z, bend_angle, radius, color, segments):
    vertices = []
    for index in range(segments):
        angle = math.tau * index / segments
        offset = radius * math.cos(angle)
        vertex = mesh.verts.new((
            x + offset * math.cos(bend_angle),
            radius * math.sin(angle),
            z - offset * math.sin(bend_angle),
        ))
        colors[vertex] = color
        vertices.append(vertex)
    return vertices


def bridge(mesh, first, second, smooth):
    for index in range(len(first)):
        next_index = (index + 1) % len(first)
        face = mesh.faces.new((
            first[index], first[next_index], second[next_index], second[index],
        ))
        face.smooth = smooth


def add_flashing(mesh, colors):
    # A recessed curb supports the sheet-metal cap. The cap projects past
    # the curb and turns down at its edge, leaving a visible shadow line.
    curb = (0.34, 0.37, 0.38)
    sheet = (0.43, 0.46, 0.47)
    edge = (0.55, 0.58, 0.59)
    previous = None
    # Clip the corners of the formed cap and follow that profile in the
    # curb below, preserving the overhang around the diagonal faces.
    for x, y, z, clip, color in (
        (0.194, 0.164, 0.000, 0.013, curb),
        (0.194, 0.164, 0.010, 0.013, curb),
        (0.205, 0.175, 0.010, 0.020, sheet),
        (0.205, 0.175, 0.015, 0.020, edge),
        (0.202, 0.172, 0.018, 0.018, sheet),
    ):
        outline = (
            (-x + clip, -y), (x - clip, -y), (x, -y + clip), (x, y - clip),
            (x - clip, y), (-x + clip, y), (-x, y - clip), (-x, -y + clip),
        )
        current = [
            mesh.verts.new((px, py, z))
            for px, py in outline
        ]
        for vertex in current:
            colors[vertex] = color
        if previous is None:
            mesh.faces.new(current[::-1])
        else:
            bridge(mesh, previous, current, smooth=False)
        previous = current
    mesh.faces.new(previous)


def add_duct(mesh, colors, retained_screen, *, segments, bend_steps):
    # Embed the underside in the flashing cap. The flange, tapered shoulder,
    # and narrow neck form one continuous skin with the riser.
    flashing = (0.46, 0.50, 0.51)
    previous = ring(mesh, colors, 0, 0.016, 0, 0.112, flashing, segments)
    mesh.faces.new(previous[::-1])
    for z, radius, color, smooth in (
        (0.021, 0.112, flashing, False),
        (0.024, 0.108, HEM, False),
        (0.024, 0.097, flashing, False),
        (0.048, 0.083, flashing, True),
        (0.053, 0.080, HEM, False),
        (0.053, 0.073, LINER, False),
    ):
        current = ring(mesh, colors, 0, z, 0, radius, color, segments)
        bridge(mesh, previous, current, smooth)
        previous = current

    # Form the slip joint directly in the riser skin so the raised bead
    # and overlap have no coplanar sleeve faces.
    for z, radius, color, smooth in (
        (0.114, 0.073, STEEL, True),
        (0.114, 0.080, LINER, False),
        (0.117, 0.083, HEM, False),
        (0.124, 0.083, HEM, True),
        (0.128, 0.078, STEEL, False),
        (0.157, 0.078, STEEL, True),
        (0.160, 0.073, STEEL, False),
    ):
        current = ring(mesh, colors, 0, z, 0, radius, color, segments)
        bridge(mesh, previous, current, smooth)
        previous = current

    for step in range(bend_steps + 1):
        angle = math.pi * step / bend_steps
        x = BEND_RADIUS * (1 - math.cos(angle))
        z = SPRING_HEIGHT + BEND_RADIUS * math.sin(angle)
        current = ring(mesh, colors, x, z, angle, 0.073, STEEL, segments)
        bridge(mesh, previous, current, smooth=True)
        previous = current

    # A rolled rim surrounds the downward mouth. The dark backing is recessed
    # behind a short modeled liner so low views show depth inside the outlet.
    outlet_profile = (
        (0.173, 0.073, STEEL, True),
        (0.170, 0.077, HEM, False),
        (0.162, 0.077, HEM, False),
        (0.159, 0.064, HEM, False),
        (0.166, 0.064, LINER, False),
    )
    if retained_screen:
        # Form a seat in the liner, with an eased approach edge. The wire
        # ends enter this flange between its lower and upper shoulders.
        outlet_profile += (
            (0.169, 0.064, LINER, False),
            (0.171, 0.058, HEM, False),
            (0.173, 0.056, HEM, False),
            (0.179, 0.056, LINER, False),
            (0.181, 0.064, LINER, False),
        )
    for z, radius, color, smooth in outlet_profile + (
        (0.214, 0.064, BAFFLE, True),
    ):
        current = ring(mesh, colors, OUTLET_X, z, math.pi, radius, color, segments)
        bridge(mesh, previous, current, smooth)
        previous = current
    mesh.faces.new(previous)


def add_outlet_guard(mesh, colors):
    """Place a coarse steel grid behind the rolled outlet rim."""
    # Ends pass into the liner, whose outer skin hides the joins.
    embed_radius = 0.066
    wire_width = 0.003
    wire_color = (0.44, 0.48, 0.49)
    for offset in (-0.044, -0.022, 0.0, 0.022, 0.044):
        span = 2 * math.sqrt(embed_radius ** 2 - offset ** 2)
        add_part(mesh, colors, make_box(span, wire_width, wire_width,
                                         (OUTLET_X, offset, 0.174)), wire_color)
        # Set the cross wires slightly deeper so their faces cannot coincide.
        add_part(mesh, colors, make_box(wire_width, span, wire_width,
                                         (OUTLET_X + offset, 0, 0.1765)), wire_color)


def main(retained_screen=False, *, rounder_duct=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Blender Z=0 is the roof plane, directly below the riser center.
    add_flashing(mesh, colors)
    for x in (-0.167, 0.167):
        for y in (-0.136, 0.136):
            # Seat the rubber lip into the flashing and step its metal
            # backing inward so the compressed seal stays visible.
            add_part(mesh, colors, make_cyl(0.013, 0.013, 0.002, 12, (x, y, 0.0185),
                                           cap_bot=False), SEAL)
            add_part(mesh, colors, make_cyl(0.012, 0.011, 0.002, 12, (x, y, 0.020),
                                           cap_bot=False), HEM)
            add_part(mesh, colors, make_cyl(0.010, 0.009, 0.006, 6, (x, y, 0.0235),
                                           cap_bot=False),
                     HEM)

    # Sample the circular profile and centerline more finely for close views.
    steps = 20 if rounder_duct else 12
    add_duct(mesh, colors, retained_screen, segments=steps, bend_steps=steps)
    add_outlet_guard(mesh, colors)
    filename = RETAINED_SCREEN if retained_screen else FILENAME
    if rounder_duct:
        filename = ROUNDER_DUCT
    finalize_and_export(filename, mesh, colors, roughness=0.58, metallic=0.35,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--retained-screen", action="store_true")
    variants.add_argument("--rounder-duct", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(args.retained_screen, rounder_duct=args.rounder_duct)
