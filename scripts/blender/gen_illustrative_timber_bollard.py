"""Export an illustrative timber bollard for an unplaced Seoul park path edge.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_timber_bollard.py
Append -- --end-grain to export the separate cut-face variant.
Append -- --weathered-base to export the cut-face variant with ground-line staining.
Append -- --eased-groove to export the weathered variant with eased groove edges.
Append -- --eased-crown to also soften the transition into the sloped crown.
Append -- --shaft-grain to add tapered longitudinal grain to the eased-crown variant.
Append -- --rounded-rim to ease the edge of the flat end-grain face.
Append -- --growth-rings to vary the width and contrast of the cut-face bands.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-park-timber-bollard-illustrative.glb"
END_GRAIN_FILENAME = "seoul-park-timber-bollard-illustrative-end-grain.glb"
WEATHERED_FILENAME = "seoul-park-timber-bollard-illustrative-weathered-base.glb"
EASED_GROOVE_FILENAME = "seoul-park-timber-bollard-illustrative-eased-groove.glb"
EASED_CROWN_FILENAME = "seoul-park-timber-bollard-illustrative-eased-crown.glb"
SHAFT_GRAIN_FILENAME = "seoul-park-timber-bollard-illustrative-shaft-grain.glb"
ROUNDED_RIM_FILENAME = "seoul-park-timber-bollard-illustrative-rounded-rim.glb"
GROWTH_RINGS_FILENAME = "seoul-park-timber-bollard-illustrative-growth-rings.glb"
TIMBER = (0.44, 0.31, 0.20)
GROUND_STAIN = (0.30, 0.24, 0.17)
KERF = (0.29, 0.20, 0.14)
CROWN = (0.50, 0.37, 0.25)


def bridge_rings(mesh, lower, upper):
    for index in range(len(lower)):
        following = (index + 1) % len(lower)
        mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))


def add_shaft_grain(mesh, colors, lower, upper):
    # Each broad face gets a tapered streak. Use coplanar vertex colors
    # so the grain adds neither relief nor a new material.
    for index in range(len(lower)):
        following = (index + 1) % len(lower)
        face = (lower[index], lower[following], upper[following], upper[index])
        if index % 2 == 0:
            mesh.faces.new(face)
            continue
        offset = (0.35, 0.57, 0.41, 0.62)[index // 2]
        ridge = []
        for across, up, shade in (
            (offset - 0.025, 0.14, 1.0),
            (offset + 0.055, 0.49, 0.89),
            (offset + 0.020, 0.93, 1.0),
            (offset - 0.035, 0.58, 0.95),
        ):
            foot = face[0].co.lerp(face[1].co, across)
            head = face[3].co.lerp(face[2].co, across)
            vertex = mesh.verts.new(foot.lerp(head, up))
            colors[vertex] = tuple(channel * shade for channel in TIMBER)
            ridge.append(vertex)
        # Join the two shaded vertices so both tips fade into the shaft.
        bridge_rings(mesh, face, ridge)
        mesh.faces.new((ridge[0], ridge[1], ridge[3]))
        mesh.faces.new((ridge[1], ridge[2], ridge[3]))


def add_end_grain(mesh, colors, rim, growth_rings):
    # Coplanar rings carry the cut-face color. The offset pith and oval
    # bands suggest a sawn post while keeping the original crown outline.
    pith_x, pith_y = -0.012, 0.009
    height = rim[0].co.z
    outer = rim
    bands = ((0.025, 0.90), (0.021, 1.01), (0.015, 0.91), (0.011, 1.02), (0.006, 0.92))
    if growth_rings:
        pith_x, pith_y = -0.007, 0.007
        # Narrow dark latewood bands alternate with broader light earlywood.
        bands = ((0.026, 0.86), (0.023, 1.01), (0.016, 0.88), (0.014, 1.02), (0.005, 0.93))
    for radius, shade in bands:
        inner = []
        for index in range(len(rim)):
            angle = (index - 1.5) * pi / 4
            # An angular offset scaled by radius keeps the bands nested.
            reach = radius
            if growth_rings:
                reach *= 1 + 0.16 * sin(2 * angle + 0.4) + 0.08 * cos(3 * angle)
            inner.append(mesh.verts.new((pith_x + reach * cos(angle),
                                         pith_y + 0.82 * reach * sin(angle), height)))
        colors.update(dict.fromkeys(inner, tuple(channel * shade for channel in CROWN)))
        bridge_rings(mesh, outer, inner)
        outer = inner
    mesh.faces.new(outer)


def build_bollard(end_grain=False, weathered_base=False, eased_groove=False, eased_crown=False,
                  shaft_grain=False, rounded_rim=False, growth_rings=False):
    mesh, colors = bmesh.new(), {}
    groove = (
        (0.627, 0.080, TIMBER),
        (0.631, 0.076, KERF),
        (0.637, 0.076, KERF),
        (0.641, 0.080, TIMBER),
    )
    if eased_groove:
        # Step the slope at each shoulder and blend into the darker root.
        shoulder_color = tuple((wood + cut) / 2 for wood, cut in zip(TIMBER, KERF))
        groove = (
            (0.626, 0.080, TIMBER),
            (0.6275, 0.0795, TIMBER),
            (0.6305, 0.0765, shoulder_color),
            (0.632, 0.076, KERF),
            (0.636, 0.076, KERF),
            (0.6375, 0.0765, shoulder_color),
            (0.6405, 0.0795, TIMBER),
            (0.642, 0.080, TIMBER),
        )
    crown_shoulder = ((0.739, 0.080, TIMBER),)
    if eased_crown:
        # Spread the change in slope over 10 mm and rejoin the original taper.
        crown_shoulder = (
            (0.734, 0.080, TIMBER),
            (0.739, 0.0788, TIMBER),
            (0.744, 0.080 - 0.040 * 0.005 / 0.041, TIMBER),
        )
    crown_tip = ((0.780, 0.040, CROWN),)
    if rounded_rim:
        # Two facets turn the crown slope into the flat cut face over 4 mm.
        crown_tip = (
            (0.776, 0.040 + 0.040 * 0.004 / 0.041, CROWN),
            (0.779, 0.040, CROWN),
            (0.780, 0.037, CROWN),
        )
    # Z=0 is grade. The 8 mm chamfers continue through a routed groove,
    # and the four crown slopes shed water away from the small end face.
    profile = (
        (-0.180, 0.080, TIMBER),
        *groove,
        *crown_shoulder,
        *crown_tip,
    )
    if weathered_base:
        # Two rings blend the stain into the shaft without changing its outline.
        profile = (
            (-0.180, 0.080, GROUND_STAIN),
            (0.012, 0.080, GROUND_STAIN),
            (0.130, 0.080, TIMBER),
            *profile[1:],
        )
    rings = []
    for height, half_width, color in profile:
        shoulder = half_width - 0.008
        outline = (
            (shoulder, -half_width), (half_width, -shoulder),
            (half_width, shoulder), (shoulder, half_width),
            (-shoulder, half_width), (-half_width, shoulder),
            (-half_width, -shoulder), (-shoulder, -half_width),
        )
        heights = (height,) * len(outline)
        if weathered_base and height == 0.130:
            heights = (0.148, 0.129, 0.108, 0.121, 0.142, 0.155, 0.137, 0.117)
        ring = [mesh.verts.new((x, y, z)) for (x, y), z in zip(outline, heights)]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for (height, _, _), lower, upper in zip(profile, rings, rings[1:]):
        if shaft_grain and height == 0.130:
            add_shaft_grain(mesh, colors, lower, upper)
        else:
            bridge_rings(mesh, lower, upper)
    if end_grain:
        add_end_grain(mesh, colors, rings[-1], growth_rings)
    else:
        mesh.faces.new(rings[-1])
    return mesh, colors


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--end-grain", action="store_true")
    variant.add_argument("--weathered-base", action="store_true")
    variant.add_argument("--eased-groove", action="store_true")
    variant.add_argument("--eased-crown", action="store_true")
    variant.add_argument("--shaft-grain", action="store_true")
    variant.add_argument("--rounded-rim", action="store_true")
    variant.add_argument("--growth-rings", action="store_true")
    parser.add_argument("--output", type=lambda path: Path(path).resolve())
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    rounded_rim = args.rounded_rim or args.growth_rings
    shaft_grain = args.shaft_grain or rounded_rim
    eased_crown = args.eased_crown or shaft_grain
    eased_groove = args.eased_groove or eased_crown
    weathered_base = args.weathered_base or eased_groove
    mesh, colors = build_bollard(args.end_grain or weathered_base, weathered_base,
                                 eased_groove, eased_crown, shaft_grain, rounded_rim, args.growth_rings)
    filename = FILENAME
    if args.growth_rings:
        filename = GROWTH_RINGS_FILENAME
    elif args.rounded_rim:
        filename = ROUNDED_RIM_FILENAME
    elif args.shaft_grain:
        filename = SHAFT_GRAIN_FILENAME
    elif args.eased_crown:
        filename = EASED_CROWN_FILENAME
    elif args.eased_groove:
        filename = EASED_GROOVE_FILENAME
    elif args.weathered_base:
        filename = WEATHERED_FILENAME
    elif args.end_grain:
        filename = END_GRAIN_FILENAME
    finalize_and_export(str(args.output) if args.output else filename, mesh, colors, roughness=0.78, metallic=0, illustrative=True)
