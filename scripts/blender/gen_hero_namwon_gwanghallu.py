"""Original Gwanghallu exterior. Run with Blender --background --python."""

from math import ceil, cos, sin, tau
from pathlib import Path
from random import Random
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pavilion_site import (
    GardenStair, YOSEONGAK_FRONT, YOSEONGAK_BACK, publish_pavilion, yoseongak_profiles,
)
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, random, ring_faces, tube,
)

ASSET = "namwon-gwanghallu"
ROOT = Path(__file__).resolve().parents[2]
FLOOR = 2.37
FRONT = -5.45
# A-06, about 13 pixels beyond the last stone axis at 16 pixels/m.
EAST_RAIL = 17.35 + .80
MAIN_X = (-7.65, -4.77, -1.53, 1.66, 4.77, 7.65)
MAIN_Y = (FRONT, -2.22, 0, 2.22, 5.45)


def tiled_slope(group, surface, width, double_eave, pitch=0.54):
    courses = ceil(width/pitch)
    rows = (0, 0.16, 0.34, 0.5, 0.67, 0.84, 1)

    def point(u, t, lift):
        x, y, z = surface(u, t)
        return (x, y, z+lift)

    for i in range(courses):
        start = -1+2*i/courses
        middle = start+1/courses
        end = start+2/courses
        grid = [point(u, t, lift*(1-0.45*t)) for t in rows
                for u, lift in ((start, 0), (middle, 0.068), (end, 0))]
        faces = [(3*j+k, 3*j+k+1, 3*j+k+4, 3*j+k+3)
                 for j in range(len(rows)-1) for k in range(2)]
        across = Vector(grid[2])-Vector(grid[0])
        uphill = Vector(grid[3])-Vector(grid[0])
        reverse = across.cross(uphill).z < 0
        mesh(group, "tile", grid, [f[::-1] for f in faces] if reverse else faces,
             0.19, smooth=True)
        fascia = grid[:3] + [point(u, 0, -0.09) for u in (start, middle, end)]
        faces = [(0, 1, 4, 3), (1, 2, 5, 4)]
        mesh(group, "tile", fascia, faces if reverse else [f[::-1] for f in faces])
        if i % 2 == 0:
            tube(group, "jade", [point(middle, 0, -0.22),
                                  point(middle, 0.32, -0.40)], 0.06, 4)

    tube(group, "wood", [point(i/8, 0, -0.13) for i in range(-8, 9)], 0.086)
    if double_eave:
        tube(group, "jade", [point(i/8, 0, -0.25) for i in range(-8, 9)], 0.073)


def roof(group, center, half_length, half_depth, ridge_half, gable_depth,
         eave, shoulder, crest, rotation=False, ridge_exponent=4, wing_step=None):
    """A paljak roof, with a lower end hip and a timber gable above it."""
    def world(x, y, z):
        if rotation:
            x, y = -y, x
        return x + center[0], y + center[1], z

    def lower(u, t):
        return eave + (shoulder - eave) * t**1.7 + u**8 * (0.47 - 0.24*t)

    def slope(u, t, side):
        # The entry roof has a hip only at its exposed north end.
        inset = 0 if rotation and u < 0 else u
        if t <= 0.5:
            s = 2*t
            return world(u*half_length+inset*(ridge_half-half_length)*s,
                         side*(half_depth+(gable_depth-half_depth)*s), lower(inset, s))
        s = 2*t-1
        # Blend the ridge correction in above the existing hip shoulder.
        lift = u**4*(0.23+0.37*s) + 0.60*s*(u**ridge_exponent-u**4)
        if rotation:
            lift = inset**4*(0.23-0.05*s)
        return world(u*half_length+inset*(ridge_half-half_length), side*gable_depth*(1-s),
                     shoulder+(crest-shoulder)*(0.23*s+0.77*s**1.65)
                     + lift)

    def hip(u, t, side):
        return world(side*(half_length+(ridge_half-half_length)*t),
                     u*(half_depth+(gable_depth-half_depth)*t), lower(u, t))

    if wing_step:
        # A-06 and A-09 show a shared skirt below two nested gables.
        # Only the upper courses step up toward the main pavilion.
        start, split, raised = wing_step

        def wing(u, t, side, high):
            # Each half runs west to east with its own normalized coordinate.
            s = max(0, 2*t-1)
            x, y, z = slope(0 if high else u, t, side)
            if high:
                x = start + u*(split-start)
                z += s*(raised-crest + 0.42*u**2)
            else:
                x += (split-center[0])*(1-u)
                z += s*(0.55*(1-u)**3)
            return x, y, z

        for side in (-1, 1):
            for high, width in ((True, split-start), (False, center[0]+half_length-split)):
                tiled_slope(group, lambda u, t: wing((u+1)/2, t, side, high),
                            width, True)
            rows = (0.5, 0.67, 0.84, 1)
            edge = [wing(1, t, side, True) for t in rows]
            strip = edge + [wing(0, t, side, False) for t in rows[1:]]
            faces = [(0, 4, 1), (1, 4, 5, 2), (2, 5, 6, 3)]
            mesh(group, "wood", strip, faces if side < 0 else [f[::-1] for f in faces])
            tube(group, "ridge", edge, 0.09)
        for high in (True, False):
            tube(group, "ridge", [wing(i/12, 1, 1, high) for i in range(13)], 0.13)

    for side in (-1, 1):
        if not wing_step:
            tiled_slope(group, lambda u, t: slope(u, t, side), half_length*2, not rotation)
        if (rotation or wing_step) and side < 0:
            continue
        tiled_slope(group, lambda u, t: hip(u, t, side), half_depth*2, not rotation)
        rim = [slope(side, t, -1) for t in (0.5, 0.67, 0.84, 1)]
        rim += [slope(side, t, 1) for t in (0.84, 0.67, 0.5)]
        gable = rim + [hip(i/8, 1, side) for i in range(7, -8, -1)]
        face = tuple(range(len(gable)))
        mesh(group, "wood", gable, [face[::-1] if side > 0 else face])
        # Narrow battens give the recessed end gable a vertical board rhythm.
        for i in range(-7, 8):
            u = i/8
            height = slope(side, 1-abs(u)/2, 1)[2]
            bottom = lower(u, 1)
            if height > bottom+0.10:
                point = world(side*(ridge_half+0.015), u*gable_depth, (height+bottom)/2)
                size = (0.047, 0.035, height-bottom-0.07)
                box(group, "wood", point, size if not rotation else (size[1], size[0], size[2]), 0.18)
        for face in (-1, 1):
            tube(group, "ridge", [slope(side, i/24, face) for i in range(25)], 0.09)
    if not wing_step:
        tube(group, "ridge", [slope(i/12, 1, 1) for i in range(-12, 13)], 0.13)


def stone_shoe(group, x, y, levels, *, rounded=False):
    if rounded:
        # Protect the narrow grooves from building-scale simplification.
        group = "front-plaque"
    # The bottom cap lies on the ground plane.
    start = len(parts[group][1])
    post(group, "stone", x, y, levels, 8)
    for channel in parts[group][1:]:
        del channel[start]
    if rounded:
        # Blend the curved sides only, keeping the flat bearing face separate.
        shading = parts[group][3]
        shading[start:-1] = [True] * (len(shading)-start-1)


def stone_pier(group, x, y):
    # KHS west elevation A-08 and the southwest view from Ojakgyo.
    west_inner = x == MAIN_X[0] and y in MAIN_Y[1:-1]
    # KHS pond elevation: only the corner piers stand on exposed shoes.
    if y == FRONT and x in MAIN_X:
        if x in MAIN_X[1:-1]:
            random.random()  # Preserve the other stones' seeded variation.
            profile = [(0.16, 0.355), (FLOOR-0.11, 0.255)]
        else:
            box(group, "stone", (x, y, 0.26), (0.94, 0.88, 0.20), 0.19)
            profile = [(0.34, 0.385), (FLOOR-0.11, 0.29)]
        state = random.getstate()
        # Keep these small ends with the plaque through body simplification.
        box("front-plaque", "wood", (x, -5.73, FLOOR-0.20), (0.135, 0.235, 0.18))
        random.setstate(state)
    elif group == "east-yoseongak" and y == FRONT and x in (10.28, 13.17, 16.06, 17.35):
        # KHS 2015 pond view, A-06 and April 2016 P4093698. The lower
        # corner shoe sits beyond the opening. Front widths are estimates.
        if x == 17.35:
            shoe = ((.16, .395), (.35, .36))
            shaft = ((.35, .34), (FLOOR-.11, .27))
        else:
            shoe = ((.16, .51), (.42, .46))
            shaft = ((.42, .37), (FLOOR-.11, .26))
        shoe, shaft = yoseongak_profiles(y, shoe, shaft)
        for levels, variation, closed_top in ((shoe, .19, True), (shaft, .20, False)):
            points = [(x+sx*r, y+sy*d, z) for z, r, d in levels
                      for sx, sy in ((-1,-1), (1,-1), (1,1), (-1,1))]
            faces = ring_faces(4, 2)
            mesh(group, "stone", points, faces[1:] if closed_top else faces[1:-1], variation)
        return
    elif group == "east-yoseongak" and x == 17.35 and y in (-2.72, 0):
        # April 2016 P4093697 and the KHS east view show red lower posts
        # behind the stone corner. Both low seats fit on the raised plinth.
        box(group, "stone", (x, y, 0.27), (0.69, 0.64, 0.20), 0.19, buried_bottom=True)
        shaft = [(x+r*cos(i*tau/8), y+r*sin(i*tau/8), z)
                 for z, r in ((0.37, 0.205), (FLOOR-0.11, 0.18)) for i in range(8)]
        # Keep the circular section outside the body simplification pass.
        mesh("front-plaque", "wood", shaft, ring_faces(8, 2)[1:-1], 0.14, smooth=True)
        return
    elif west_inner:
        # The shoe bottom sits within the continuous plinth.
        box(group, "stone", (x, y, 0.26), (0.84, 0.82, 0.20), 0.19, buried_bottom=True)
        profile = [(0.34, 0.335), (1.41, 0.28), (FLOOR-0.11, 0.25)]
    else:
        # Omit buried bottoms except along the wing's overhanging north edge.
        box(group, "stone", (x, y, 0.24), (0.79, 0.77, 0.22), 0.19,
            buried_bottom=group != "east-yoseongak" or y != 0)
        profile = [(0.32, 0.33), (0.54, 0.28), (FLOOR-0.11, 0.235)]
    vertices = [(x+sx*r, y+sy*r, z) for z, r in profile
                for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = []  # Ends are enclosed by the platform or shoe and the deck.
    for base in range(0, len(vertices)-4, 4):
        for i in range(4):
            a, b = base+i, base+(i+1)%4
            faces.append((a, b, b+4, a+4))
    mesh(group, "stone", vertices, faces, 0.20)
    if west_inner:
        # Share the contact ring so the timber meets the stone without a gap.
        parts[group][2][-4:] = [PALETTE["wood"] + (1,)] * 4


def seated_post(group, x, y, levels, sides, *, covered=True, lean=None):
    """Keep the shared post profile and omit only faces inside other solids."""
    _, faces, colors, shading = parts[group]
    start = len(faces)
    post(group, "wood", x, y, levels, sides, lean=lean)
    for values in (faces, colors, shading):
        del values[start]
        if covered:
            # Handrail, perimeter capital or corner seat encloses the top.
            values.pop()


def timber(group, x, y, base, top, radius, *, covered=False):
    seated_post(group, x, y, [(base, radius, radius),
         (base+(top-base)*0.32, radius*1.03, radius*1.03),
         (top, radius*0.82, radius*0.82)], 12, covered=covered)


def pierced_apron(group, center, pitch, fixed, along_x, first, last):
    """Extrude a three-lobed opening through an apron board."""
    # Fractions of the panel pitch, and heights above the deck, estimated from the front photo.
    profile = ((-0.21, 0.185), (-0.16, 0.215), (-0.09, 0.209),
               (0, 0.230), (0.09, 0.209), (0.16, 0.215), (0.21, 0.185))
    # P4093698 shows cuts wider than half a pitch on the wing. Continue
    # that estimate around the corner as seen in P4093697.
    wing = group == "east-apron-and-rail" or (group == "pond-apron-and-rail" and center > MAIN_X[-1])
    scale = 0.56 / 0.42 if wing else 1.0
    # KHS 2015, wing panels above the sill. Center the cut in the
    # exposed 165 mm strip and give it about 46 percent of that height.
    mid = FLOOR + (.2025 if wing else .185)
    rise = .038 if wing else .045
    upper = [(center + u*pitch*scale, mid + (height-.185)*rise/.045)
             for u, height in profile]
    lower = [(x, 2*mid - z) for x, z in reversed(upper[1:-1])]
    opening = upper + lower
    left, right = center - pitch/2, center + pitch/2
    corners = [(left, FLOOR + 0.285), (right, FLOOR + 0.285),
               (right, FLOOR + 0.085), (left, FLOOR + 0.085)]
    # The apron faces surround the opening, with separate faces inside the cut.
    section = opening + corners
    tips = len(upper) - 1
    count = len(opening)
    stride = len(section)
    face_bands = (tuple(range(tips + 1)) + (count + 1, count),
                  tuple(range(tips, count)) + (0, count + 3, count + 2),
                  (0, count, count + 3), (tips, count + 2, count + 1))
    vertices = [(along, depth, z) if along_x else (depth, along, z)
                for depth in (fixed - 0.0275, fixed + 0.0275)
                for along, z in section]
    faces = list(face_bands)
    faces.extend(tuple(i + stride for i in reversed(face)) for face in face_bands)
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, i + stride, j + stride, j))
    # Adjacent boards share ends and the bottom is buried in the sill.
    for i in (0, 1, 3):
        if (i == 1 and not last) or (i == 3 and not first):
            continue
        a, b = count + i, count + (i + 1) % 4
        faces.append((a, b, b + stride, a + stride))
    if not along_x:
        faces = [face[::-1] for face in faces]
    mesh(group, "trim", vertices, faces)


def painted_upright(group, x, y):
    # Rotate the profile and its strap together to face out on each return.
    def point(u, v, height):
        if group == "west-apron-and-rail":
            u, v = v, -u
        elif group == "east-apron-and-rail":
            u, v = -v, u
        return x+u, y+v, FLOOR+height

    # KHS 2015 pond view, square red stem and a green flare under the cap.
    # Both ends seat inside the horizontal rails.
    rings = [(0.05, .046), (.53, .046), (.645, .078)]
    points = [point(sx*r, sy*.052, h) for h, r in rings
              for sx, sy in ((-1,-1), (1,-1), (1,1), (-1,1))]
    mesh(group, "wood", points, ring_faces(4, 3)[1:-1], .14)
    parts[group][2][-4:] = [PALETTE["trim"] + (1,)] * 4
    # Keep the narrow dark band through packing with the other painted details.
    band = [point(dx, -depth, h)
            for h, depth in ((.435,.055), (.635,.055), (.635,.073), (.722,.073))
            for dx in (-.013, .013)]
    mesh("front-plaque", "tile", band, [(i,i+1,i+3,i+2) for i in (0,2,4)])
    for _ in range(3):  # Match the five random samples in post().
        random.random()


def pond_rail(group, start, end, fixed, along_x, *, pierced=False, divisions=None):
    """Rail with shaped uprights over a painted lower apron."""
    span = end-start
    if divisions is None:
        divisions = [(end, ceil(span/0.69))]
    positions = [start]
    for stop, count in divisions:
        origin = positions[-1]
        positions.extend(origin + (stop-origin)*i/count for i in range(1, count+1))
    sections = len(positions)-1
    assert abs(positions[-1]-end) < 1e-6

    def member(color, along, level, length, depth, height):
        xy = (along, fixed) if along_x else (fixed, along)
        plan = (length, depth) if along_x else (depth, length)
        # Short infill blocks overlap both continuous horizontal strips.
        box(group, color, (*xy, FLOOR+level), (*plan, height),
            buried_ends=level == 0.19)

    member("wood", (start+end)/2, 0.05, span, 0.18, 0.14)
    # The KHS east view shows the return cap projecting past the pond
    # corner. Estimate its reach from the adjacent pitch. Butt the long
    # cap against its inner edge to avoid overlapping top faces.
    cap_start = start - .22 if group == "east-apron-and-rail" else start
    cap_end = end - .07 if group == "pond-apron-and-rail" else end
    member("wood", (cap_start+cap_end)/2, 0.68, cap_end-cap_start, 0.14, 0.085)
    if pierced:
        for i, (a, b) in enumerate(zip(positions, positions[1:])):
            pierced_apron(group, (a+b)/2, b-a, fixed, along_x,
                           i == 0, i == sections-1)
    else:
        # Continuous strips avoid hidden end faces at each upright.
        for z in (0.125, 0.25):
            member("trim", (start+end)/2, z, span, 0.11, 0.07)
        for along in positions[:-1]:
            member("trim", along, 0.19, 0.39, 0.11, 0.11)
    for i, along in enumerate(positions):
        x, y = (along, fixed) if along_x else (fixed, along)
        if (not along_x and x == EAST_RAIL and i == 0) or (
                along_x and fixed == 0.24 and i == sections):
            # The perpendicular rail already supplies this corner upright.
            for _ in range(5):
                random.random()
            continue
        levels = [(FLOOR, 0.072, 0.072),
             (FLOOR+0.26, 0.052, 0.052), (FLOOR+0.55, 0.041, 0.041),
             (FLOOR+0.68, 0.069, 0.069)]
        # April 2016 southeast views show the flare turning the wing corner.
        if group.endswith("-apron-and-rail") and 0 < i < sections:
            painted_upright(group, x, y)
        elif 0 < i < sections:
            seated_post(group, x, y, levels, 4)
        else:
            post(group, "wood", x, y, levels, 4)


def wing_arm(group, x, y, top, side, axis):
    # The east wing has continuous heads over the posts. The shared stair
    # bracket adds a buried capital and a tie at Y=0, outside this roof bay.
    profile = ((-.12, .06), (.18, .035), (.32, .145),
               (.42, .27), (.22, .25), (-.12, .21))
    points = []
    for w in (-.08, .08):
        for d, rise in profile:
            dx, dy = (w, d*side) if axis else (d*side, w)
            points.append((x+dx, y+dy, top+rise))
    faces = ring_faces(6, 2)
    del faces[6]  # Inner end inside the continuous beam.
    random.random()  # Preserve the seeded colors of the surrounding timber.
    mesh(group, "jade", points, faces)
    random.random()


def frame(group, xs, ys, top, radius, tiers, piers):
    for x, y in piers:
        stone_pier(group, x, y)
        timber(group, x, y, FLOOR-0.07, top, radius,
               covered=x in (xs[0], xs[-1]) or y in (ys[0], ys[-1]))
        if tiers == 1:
            if y in (ys[0], ys[-1]):
                wing_arm(group, x, y, top, -1 if y == ys[0] else 1, 1)
            if x == xs[-1]:
                wing_arm(group, x, y, top, 1, 0)
            continue
        if y in (ys[0], ys[-1]):
            bracket(group, x, y, top, -1 if y == ys[0] else 1, 1, tiers)
        if x in (xs[0], xs[-1]):
            bracket(group, x, y, top, -1 if x == xs[0] else 1, 0, tiers,
                    shared_cap=y in (ys[0], ys[-1]))
    for y in (ys[0], ys[-1]):
        for z, h, c in ((top-0.12, 0.32, "jade"), (top+0.27, 0.30, "trim")):
            box(group, c, ((xs[0]+xs[-1])/2, y, z), (xs[-1]-xs[0]+0.36, 0.38, h))
    for x in (xs[0], xs[-1]):
        box(group, "jade", (x, (ys[0]+ys[-1])/2, top+0.04),
            (0.38, ys[-1]-ys[0]+0.36, 0.53))
    for x in xs[1:-1]:
        box(group, "wood", (x, (ys[0]+ys[-1])/2, top+0.50),
            (0.30, ys[-1]-ys[0]+0.48, 0.30))


def front_plaque():
    """S33, recorded width and estimated visible height. Original block strokes, no traced script."""
    group = "front-plaque"
    state = random.getstate()
    # Local horizontal and vertical offsets from the central bay center.
    def panel(color, points, faces):
        mesh(group, color, [(x+0.065, -depth, z+5.10) for x, z, depth in points], faces)

    def corners(w, h, depth):
        return [(x*w/2, z*h/2, depth) for x, z in [(-1,-1), (1,-1), (1,1), (-1,1)]]

    # Four mitres, bevel down to the black field, closed back against beam.
    loops = [corners(2.98, 1.14, 5.62), corners(2.98, 1.14, 5.90),
             corners(2.94, 1.10, 5.90), corners(2.92, 1.08, 5.872)]
    panel("wood", sum(loops, []), ring_faces(4, 4)[:-1])
    panel("plaque", loops[-1], [(0, 1, 2, 3)])

    def paint(color, outline, depth):
        panel(color, [(x, z, depth) for x, z in outline], [tuple(range(len(outline)))])

    # Read right to left. The smaller signature is omitted.
    def character(cx, strokes):
        # Separate crossing strokes by more than one quantization step.
        for layer, (x, y, u, v) in enumerate(strokes):
            a = Vector((cx+(x-5)*0.078, (5-y)*0.083))
            b = Vector((cx+(u-5)*0.078, (5-v)*0.083))
            d = (b-a).normalized()
            n = Vector((-d.y, d.x))*0.032
            paint("lime", [a-n-d*0.008, b-n*0.78+d*0.006,
                           b+n*0.78+d*0.006, a+n-d*0.008], 5.875+layer*0.0012)

    character(0, [  # 寒
        (4.6,0,5.2,0.8), (1,1,9,1), (1,1,0.7,2.4), (9,1,8.6,2.2),
        (3.4,1.8,3.4,5.8), (6.6,1.8,6.6,5.8), (2,2.7,8,2.7),
        (2,4.2,8,4.2), (0.4,5.8,9.6,5.8), (3.4,5.8,0.4,8.4),
        (6.6,5.8,9.6,8.4), (4.4,7,5.8,7.9), (3.5,8.8,6.3,10)])
    character(0.94, [  # 廣
        (5,0,5.6,0.8), (1.5,1,9.7,1), (1.5,1,1.3,6.6), (1.3,6.6,0,9.9),
        (2,2.6,9.6,2.6), (4,1.7,4,4), (7.7,1.7,7.7,4), (2,4,9.8,4),
        (3,5.2,8.9,5.2), (3,5.2,3,8.1), (8.9,5.2,8.9,8.1),
        (3,6.6,8.9,6.6), (3,8.1,8.9,8.1), (5.9,4,5.9,8.1),
        (4.5,8.6,2.2,10), (7.2,8.6,9.6,10)])
    character(-0.94, [  # 樓
        (0,3,3.3,3), (1.7,0,1.7,10), (1.7,3.3,0,7.3), (1.7,4,3.2,6),
        (4.4,0.8,9,0.8), (4.4,0.8,4.4,3.4), (9,0.8,9,3.4),
        (3.6,2.1,9.8,2.1), (4.4,3.4,9,3.4), (6.7,0,6.7,5.9),
        (4.3,4.5,9.1,4.5), (4.3,4.5,4.3,5.9), (9.1,4.5,9.1,5.9),
        (4.3,5.9,9.1,5.9), (3.4,7.1,10,7.1), (6,6.3,4.9,8.1),
        (4.9,8.1,9.5,10), (8.6,7.1,7.2,8.9), (7.2,8.9,3.7,10)])
    random.setstate(state)


def main_pavilion():
    group = "main-pavilion"
    box(group, "stone", (0, 0, 0.09), (16.25, 11.80, 0.18))
    box(group, "deck", (0, 0, FLOOR-0.07), (16.08, 11.56, 0.14))
    for i in range(23):
        box(group, "deck", (-7.7+i*0.7, 0, FLOOR+0.003),
            (0.694, 11.51, 0.009), 0.17)
        # Each plank bottom lies inside the solid deck.
        for channel in parts[group][1:]:
            del channel[-6]
    piers = [(x, y) for x in MAIN_X for y in MAIN_Y
             if x in (MAIN_X[0], MAIN_X[-1]) or y in (MAIN_Y[0], MAIN_Y[1], MAIN_Y[-1])]
    frame(group, MAIN_X, MAIN_Y, 5.38, 0.24, 2, piers)
    # KHS A-06 and the 2015 pond view show four panels per main bay.
    # The west run includes the corner overhang. Share the east junction post.
    rail_state = random.getstate()
    divisions = [(x, 4) for x in MAIN_X[1:]] + [(EAST_RAIL, 15)]
    pond_rail("pond-apron-and-rail", -8.02, EAST_RAIL, -5.75, True,
              pierced=True, divisions=divisions)
    # Retain the original random sequence for stone and timber outside the rail.
    random.setstate(rail_state)
    for _ in range(2*24 + 3):  # Former panels, uprights, sill and cap.
        random.random()
    pond_rail("west-apron-and-rail", -5.75, 5.75, -7.99, False, pierced=True)
    pond_rail(group, 0.05, 5.75, 7.99, False)
    # North approach, 20200920_122539.jpg. Keep the stair opening clear.
    for a, b in ((-8.02, -1.53), (1.66, 8.02)):
        # Preserve downstream timber variations after replacing two strips.
        random.random()
        random.random()
        pond_rail(group, a, b, 5.75, True, pierced=True)
    front_plaque()
    for _ in range(2):  # Keep the previous two board color samples.
        random.random()
    for x in (-9.16, 9.16):
        for y in (-7.52, 7.52):
            if x > 0 and y < 0:
                # The south-east pole sits beside the shared deck and wing roof.
                y = -7.34
            # The 2015 KHS pond view resolves two beads on each front shoe.
            # Keep the rear profile inferred from A-07.
            if y < 0:
                profile = [(0, .242), (.070, .263), (.125, .207), (.165, .245),
                           (.205, .202), (.33, .229), (.48, .206), (.66, .140)]
            else:
                profile = [(0, .24), (.16, .24), (.16, .20), (.29, .22), (.66, .13)]
            stone_shoe(group, x, y, [(z, r, r) for z, r in profile], rounded=y < 0)
            if y < 0:
                # KHS pond view shows both painted heads outboard of the poles.
                # The west pole is nearer the edge, under a lower tile course.
                side = 1 if x > 0 else -1
                reach, crown, top = (.65, 6.455, 6.35) if x > 0 else (.49, 6.387, 6.30)
                seat = [(x+side*(.73*d+.684*w), y-.684*d+.73*w,
                         crown-.14*d if upper else 6.20-.27*d)
                        for d in (-.44, reach)
                        for w, upper in ((-.16, False), (.16, False),
                                         (.16, True), (-.16, True))]
            else:
                top = 6.12 + (8.08-y)*.40
                seat = [(x+dx, d, 6.12+(8.08-d)*.40+dz)
                        for d in (8.08, 7.02)
                        for dx, dz in ((-.11, -.10), (.11, -.10), (.11, .10), (-.11, .10))]
            timber(group, x, y, 0.64, top, 0.10, covered=True)
            state = random.getstate()
            mesh(group, "jade", seat, ring_faces(4, 2))
            random.setstate(state)
    # KHS south elevation A-06 shows a shallow rise across the span.
    roof("main-roof", (0, 0), 10.45, 8.10, 7.05, 4.4, 6.10, 8.04, 11.29,
         ridge_exponent=2)


def wing_masonry(group):
    """Pond side fieldstones in ochre pointing, KHS 2015. Other faces inferred."""
    # Retain the six-course return and back colors without buried block faces.
    left, right, front, back = 10.32, 16.15, -5.12, -2.785
    for row in range(6):
        low = 0.17 + row*0.35
        for i in range(11):
            x = left + i*0.53
            points = [(x+dx, y, z) for z in (low, low+0.35)
                      for y in (front, back) for dx in (0, 0.53)]
            faces = [(2, 6, 7, 3)]
            if i == 0:
                faces.append((0, 4, 6, 2))
            if i == 10:
                faces.append((1, 3, 7, 5))
            mesh(group, "stone", points, faces, 0.22)

    state = random.getstate()
    PALETTE.update(pointing=(0.39, 0.185, 0.087), fieldstone=(0.29, 0.215, 0.145))
    mesh(group, "pointing", [(x, front, z) for z in (0.17, 2.27)
                             for x in (left, right)], [(0, 1, 3, 2)])
    rng = Random(281)
    # Larger stones at the foot, shallow courses immediately under the deck.
    levels = (0.18, 0.56, 0.89, 1.17, 1.44, 1.65, 1.89, 2.10, 2.25)
    for lo, hi, count in zip(levels, levels[1:], (7, 8, 10, 11, 13, 12, 13, 14)):
        pitch = (right-left)/count
        edges = [left] + [left+pitch*(i+rng.uniform(-0.24, 0.24))
                          for i in range(1, count)] + [right]
        for a, b in zip(edges, edges[1:]):
            # Keep shallow relief with the plaque through body simplification.
            def cut():
                return rng.uniform(.09, .33)
            outline = ((.025, cut()), (cut(), .05), (1-cut(), .05), (.975, cut()),
                       (.975, 1-cut()), (1-cut(), .95), (cut(), .95), (.025, 1-cut()))
            points = []
            for u, v in outline:
                x = a+(u+rng.uniform(-.018, .018))*(b-a)
                z = lo+(v+rng.uniform(-.035, .035))*(hi-lo)
                # A continuous displacement keeps neighboring joints aligned.
                z += .037*sin(5*x+9*z)*sin(1.51*(z-.18))
                points.append((x, front-.003, z))
            mesh("front-plaque", "fieldstone", points, [tuple(range(8))], 0.48)
    random.setstate(state)


def east_wing():
    group = "east-yoseongak"
    xs = (7.65, 10.28, 13.17, 17.35)
    ys = (FRONT, -2.72, 0)
    box(group, "stone", (12.85, (YOSEONGAK_FRONT+YOSEONGAK_BACK)/2, 0.09),
        (10.60, YOSEONGAK_BACK-YOSEONGAK_FRONT, 0.18))
    deck_end = EAST_RAIL + .08
    box(group, "deck", ((7.60+deck_end)/2, -2.71, FLOOR-0.06),
        (deck_end-7.60, 6.06, 0.12))
    frame(group, xs, ys, 4.60, 0.18, 1,
          [(x, y) for x in xs[1:] for y in ys if x == xs[-1] or y != ys[1]])
    # P4093698 shows a fourth pond-side support line beyond the shared
    # main corner. The last short bay is open, beyond the screen wall.
    state = random.getstate()
    stone_pier(group, 16.06, FRONT)
    timber(group, 16.06, FRONT, FLOOR-0.07, 4.60, 0.18, covered=True)
    wing_arm(group, 16.06, FRONT, 4.60, -1, 1)
    random.setstate(state)
    wing_masonry(group)
    for y in (-4.93, -1.44):
        box(group, "jade", (13.17, y, 3.36), (5.78, 0.10, 1.97))
        for i in range(11):
            box(group, "trim", (10.43+i*0.55, y, 3.38), (0.05, 0.13, 1.90))
    for x in (10.28, 16.06):
        box(group, "jade", (x, -3.18, 3.36), (0.13, 3.50, 1.97))
    for _ in range(2*15 + 3):  # Former separate wing rail.
        random.random()
    # KHS east elevation A-09 and right-side view, nine panels on the return.
    pond_rail("east-apron-and-rail", -5.75, 0.24, EAST_RAIL, False, pierced=True)
    pond_rail(group, 8.01, EAST_RAIL, 0.24, True)
    roof("wing-roof", (13.97, -2.72), 5.64, 4.50, 2.43, 2.17, 4.98, 6.43, 8.09,
         wing_step=(6.54, 11.32, 8.89))


def stair_cover(name, start, end, eave, crest):
    # A-08 and A-09 show long side eaves ending in a single raised verge.
    def point(u, t, side):
        return (0.065+side*2.85*(1-t), start+(end-start)*(u+1)/2,
                eave+(crest-eave)*t**1.8 + 0.21*((u+1)/2)**6)

    for side in (-1, 1):
        tiled_slope(name, lambda u, t: point(u, t, side), end-start, False, pitch=.25)
        edge = [point(1, t, side) for t in (0, .16, .34, .5, .67, .84, 1)]
        tube(name, "ridge", edge, .093)
        mesh(name, "wood", edge + [(0.065, end, eave+.21)],
             [tuple(range(8)) if side < 0 else tuple(reversed(range(8)))])
    tube(name, "ridge", [point(i/6, 1, 1) for i in range(-6, 7)], .115)


def north_stair():
    stair = GardenStair(FLOOR)
    group = "north-wolrang"
    for x in (-1.53, 1.66):
        # The main frame already carries the south pair.
        for y, top in ((7.91, 4.18), (10.36, 3.52), (12.82, 2.78)):
            stone_shoe(group, x, y, [(0, .31, .30), (.74, .26, .24)])
            timber(group, x, y, .72, top, .21)
            bracket(group, x, y, top-.07, -1 if x < 0 else 1, 0, 1)
        for y, height in ((6.68, 4.32), (9.14, 3.65), (11.59, 2.92)):
            box(group, "jade", (x, y, height), (.35, 2.62, .28))

        # Solid cheek with a clipped lower corner and an open spindle band.
        profile = [(5.45, 1.86), (6.60, 1.20), (7.91, 1.20),
                   (7.91, 2.82), (5.45, 2.82)]
        verts = [(x+d, y, z) for d in (-.055, .055) for y, z in profile]
        mesh(group, "deck", verts, [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] +
             [(i, (i+1)%5, (i+1)%5+5, i+5) for i in range(5)])
        for z in (2.04, 2.82, 3.95):
            box(group, "wood", (x, 6.68, z), (.16, 2.46, .115))
        for i in range(1, 13):
            box(group, "wood", (x, 5.64+i*.16, 3.38), (.045, .045, 1.12), buried_ends=True)
        for y, base, count in ((9.135, stair.middle-.10, 4), (11.59, stair.low+.03, 9)):
            for dz in (0, .44, .81):
                box(group, "wood", (x, y, base+dz), (.12, 2.46, .09))
            for i in range(count):
                box(group, "wood", (x, y+1.98*(i/(count-1)-.5), base+.405),
                    (.055, .055, .81), buried_ends=True)

    for start, end, z in stair.landings:
        box(group, "deck", (.065, (start+end)/2, z-.085), (3.06, end-start, .17))
    for _, start, z in stair.landings[:-1]:
        for x in (-1.24, 1.37):
            tube(group, "wood", stair.stringer(x, start, z), .105, 4)
        for i in range(stair.steps):
            box(group, "deck", (.065, start+stair.going*(i+.5), z-.105-i*stair.rise),
                (2.87, stair.going, .21))
    stair_cover("stair-roof-1", 5.34, 8.65, 4.49, 6.03)
    stair_cover("stair-roof-2", 8.12, 11.03, 3.81, 5.34)
    roof("stair-roof-3", (.065, 12.25), 1.89, 2.85, 1.09, 1.61,
         3.06, 3.52, 4.14, rotation=True)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(wood=(0.24, 0.053, 0.037), stone=(0.44, 0.40, 0.32),
                   tile=(0.10, 0.115, 0.14), trim=(0.145, 0.31, 0.23))
    main_pavilion()
    east_wing()
    north_stair()
    # Both outer poles are visible in the KHS east photo and A-09.
    # Build last so existing painted timber keeps its seeded variation.
    for side in (-1, 1):
        x, y = 18.40, -2.72 + side*3.99
        group = "yoseongak-eave-supports"
        # April 2016 pond oblique P4093698 shows a shelf under the taper.
        stone_shoe(group, x, y, [(0, .23, .23), (.14, .23, .23),
             (.14, .19, .19), (.54, .116, .116)])
        # A-09 separates the pond wing pole from the main prop to its left.
        # Only the pond pole shows a clear outward rake. Keep its shoe fixed.
        rake = -.12 if side < 0 else 0
        seated_post(group, x, y, [(.52, .092, .092), (4.89, .084, .084)], 10,
                    lean=[(0, 0), (0, rake)])
        # P4093698 shows the painted member rising toward the hip tip.
        # Pivot the seat about the existing hip end to follow the shaft.
        head = [(x + .92*d - side*.39*w, y + side*.39*d + .92*w + rake*(1-d/1.02),
                 4.78 + .215*d + h)
                for h in (0, .22)
                for d, w in ((-.43, -.115), (1.02, -.115), (1.02, .115), (-.43, .115))]
        mesh(group, "jade", head, ring_faces(4, 2))

    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    material.use_backface_culling = False
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    for obj in bpy.context.selected_objects:
        obj.select_set("roof" not in obj.name)
    bpy.context.view_layer.objects.active = bpy.data.objects["main-pavilion"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    # Turn the isolated strokes toward the pond, leaving the rounded
    # support shoes in this same detail mesh facing radially outward.
    plaque = bpy.data.objects["front-plaque"].data
    for face in plaque.polygons:
        if face.center.z > 4.5 and face.center.y < -5.87 and face.normal.y > 0:
            face.flip()
    plaque.update()
    bpy.ops.object.select_all(action="SELECT")
    board = bpy.data.objects["front-plaque"]
    board.select_set(False)
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.context.object.data.name = ASSET
    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ASSET}.glb"
        # Simplify the building alone. At building scale the optimizer removes
        # individual painted strokes, so join the board before final quantization.
        pack = str(ROOT / "node_modules/.bin/gltfpack")
        body = Path(directory) / "body.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  use_selection=True, export_animations=False)
        run([pack, "-i", str(raw), "-o", str(body), "-vp", "15", "-si", "0.70",
             "-se", "0.006", "-kn", "-km"], check=True)
        bpy.ops.object.delete()
        bpy.ops.import_scene.gltf(filepath=str(body))
        building = next(o for o in bpy.context.selected_objects if o.type == "MESH")
        building.data.materials[0] = material
        building.data.color_attributes[0].name = "Color"
        board.select_set(True)
        bpy.context.view_layer.objects.active = board
        bpy.ops.object.join()
        board.name = ASSET
        board.data.name = ASSET
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  use_selection=True, export_animations=False)
        publish_pavilion(raw, "-vp", "15", "-kn", "-km")


if __name__ == "__main__":
    export()
