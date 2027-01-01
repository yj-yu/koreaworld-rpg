"""Beolgyo Honggyo, historic section. Run with Blender -b -P ... -- --review."""
import math
import sys
from subprocess import run
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_goseong_geonbongsa_neungpagyo import (
    AUDIT, ROOT, clip, colors, faces, prism, randomizer, strip, vertices,
)

ASSET = "boseong-beolgyo-honggyo"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Center, horizontal radius, exposed rise, left and right masonry limits.
BAYS = [(-8.15, 3.10, 3.23, -13.8, -4.35),
        (0, 3.63, 3.58, -4.35, 4.27),
        (8.52, 3.55, 3.36, 4.27, 13.8)]
STONE = (.34, .322, .29)
OCHRE = (.305, .215, .145)
JOINT = (.10, .087, .07)


def deck(x):
    return 4.38 - .0036 * x*x


carved_vertices = set()


def dragon(x, crown):
    first = len(vertices)
    # The February 2006 underside view shows a wide seat, narrowing
    # cheeks and a rounded muzzle. Depths and reverse carving are inferred.
    stone = (.214, .17, .134)

    def facet(points, color=stone):
        faces.append(tuple(points))
        colors.append((*color, 1.0))

    section = [(-.60, -1), (.60, -1), (1, -.56), (1, .56),
               (.60, 1), (-.60, 1), (-1, .56), (-1, -.56)]
    for drop, rx, ry in [(-.015, .19, .2525), (.145, .165, .2125),
                         (.29, .14, .19), (.35, .155, .242),
                         (.39, .145, .25), (.47, .091, .154)]:
        start = len(vertices)
        vertices.extend((x + u*rx, v*ry, crown-drop) for u, v in section)
        if drop < 0:
            facet(range(start, start+8))
        else:
            for i in range(8):
                a, b = start+i, start+(i+1)%8
                facet((a-8, b-8, b, a))
    facet(reversed(range(start, start+8)))

    def relief(outline, tip, color):
        # Open back embedded in the core.
        base = len(vertices)
        vertices.extend((x+u, v, crown-d) for u, v, d in [*outline, tip])
        n = len(outline)
        for i in range(n):
            facet((base+i, base+(i+1)%n, base+n), color)

    for side in (-1, 1):
        for face in (-1, 1):
            def ridge(points, tip, color):
                relief([(side*u, face*v, d) for u, v, d in points],
                       (side*tip[0], face*tip[1], tip[2]), color)
            ridge([(.002,.201,.17), (.145,.15,.085), (.14,.147,.19), (.035,.19,.245)],
                  (.095,.246,.157), OCHRE)
            ridge([(.032,.18,.24), (.094,.17,.202), (.125,.12,.25), (.076,.17,.292)],
                  (.079,.216,.247), (.123,.094,.067))
            ridge([(.027,.225,.38), (.059,.224,.35), (.095,.21,.38), (.057,.21,.418)],
                  (.061,.26,.384), JOINT)
        # A hooked fold on the flank, visible looking along the barrel.
        # Outer and inner banks of a curved raised rib.
        fold = [(-.165,.06, -.115,.145, .225),
                (.025,.074, -.008,.166, .224),
                (.128,.13, .047,.18, .215),
                (.14,.23, .052,.212, .204),
                (.068,.308, .019,.236, .195),
                (-.052,.298, -.009,.221, .186),
                (-.092,.19, -.031,.199, .163)]
        for i, (v, d, w, e, peak) in enumerate(fold):
            k = len(vertices)
            vertices.extend([(x+side*.118, v, crown-d),
                             (x+side*peak, (v+w)/2, crown-(d+e)/2),
                             (x+side*.118, w, crown-e)])
            if i:
                for j in (k, k+1):
                    facet((j-3, j-2, j+1, j))
            if i in (0, len(fold)-1):
                facet((k, k+1, k+2))
    carved_vertices.update(range(first, len(vertices)))
    # Retain the original sequence for the surrounding masonry.
    for _ in range(14):
        randomizer.random()


def ring_point(center, radius, rise, t, d):
    x = center + (radius + d) * math.cos(t)
    z = (rise + d) * math.sin(t)
    # October 2012, photos 01 and 03. Dress the outer ends of the crown
    # stones to the curb soffit, easing back to radial blocks at the shoulders.
    if d >= .407:
        steps = abs(t - math.pi / 2) * 27 / math.pi
        blend = min(1, max(0, (3.5 - steps) / 2))
        z += blend * (deck(x) - .29 + d - .407 - z)
    return x, z


# February 2006 underside, seventh through eleventh courses below the pendant.
# Transverse joint centers estimated from the visible barrel edges.
# Looking along +X, image right is Blender -Y. The eighth course
# has a short insert between the two closely spaced pale joints.
LOWER_JOINTS = {6: (-.69, .51), 5: (-.35, .01, .96), 4: (-1.12, .29), 3: (-.75, .62),
                2: (.03,)}


def bay(center, radius, rise, left, right):
    def arc(t, d):
        return ring_point(center, radius, rise, t, d)

    angles = [math.pi*i/54 for i in range(55)]
    # The pale courses in the 2006 view have filled joints. Bring
    # the backing near the soffit, tapering back at the neighboring beds.
    def pale(k):
        row_step = min(k, 54-k)
        return 4 <= row_step <= 6 or 8 < row_step < 14

    start = len(colors)
    prism([arc(t, .004 if pale(k) else .02) for k, t in enumerate(angles)] + [arc(t,.41) for t in reversed(angles)],
          -1.97,1.97,JOINT)
    for k in range(54):
        # Keep the shallow transitions dark outside the eleventh course.
        if min(k, 53-k) in (4, 5) or 8 <= min(k, 53-k) <= 13:
            colors[start + 2 + k] = (.62, .55, .46, 1.)
    for i in range(27):
        ts = [angles[2*i]+.002, angles[2*i+1], angles[2*i+2]-.002]
        wedge = [arc(t,0) for t in ts] + [arc(t,.425) for t in reversed(ts)]
        # Photo 03 shows broken vertical joints and darker lower courses.
        # Vary block lengths across the barrel, retaining a continuous backing.
        shift = .18 * math.sin(i * 2.4)
        # Photo 03, right springing. Long lower beds give way to short
        # staggered blocks. Hidden joints and the other feet are estimates.
        row = min(i, 26 - i)
        if row == 0:
            seams = (-2, 2)
        elif row == 1:
            seams = (-2, -.8 * shift, 2)
        elif row in LOWER_JOINTS:
            seams = (-2, *LOWER_JOINTS[row], 2)
        elif row == 13:
            # The 2006 underside shows a short stone enclosing the root.
            seams = (-2, -.32, .32, 2)
        elif row == 12:
            # A longer stone bridges both joints on the adjoining course.
            seams = (-2, -.78 + shift, .78 + shift, 2)
        elif row in (7, 8):
            # The next two courses in the February 2006 underside view
            # break left then right below the root.
            a, b = {8: (-.53, .85), 7: (-.42, .19)}[row]
            seams = (-2, a, b, 2)
        elif 9 <= row <= 11:
            # The 2006 soffit view shows a narrow center stone between
            # broader ones down the haunch. Opposite half is inferred.
            a, b = {11: (-.62, .54), 10: (-.36, .40), 9: (-.68, .64)}[row]
            seams = (-2, a, b, 2)
        else:
            seams = (-2, -1 + shift, -.8 * shift, 1 + .6 * shift, 2)
        height = arc(ts[1], .21)[1]
        shade = min(1, .32 + .40 * height)
        tint = tuple(c * shade for c in OCHRE)
        for start, end in zip(seams, seams[1:]):
            # Pale fill continues through course nine, breaks on ten,
            # then returns in a single joint on eleven (February 2006).
            gap = {2: .020, 3: .010, 4: .020, 5: .016, 6: .016}.get(row, .006)
            prism(wedge, start + (.006 if start == -2 else gap),
                  end - (.006 if end == 2 else gap), tint, .26)
        # Preserve the seeded colors of all unaffected stones.
        for _ in range(5 - len(seams)):
            randomizer.random()
    dragon(center,rise)

    for side, end in [(-1,left),(1,right)]:
        curve = [arc(t,.407) for t in angles[:28]]
        profile = [(end,0)] + [(center+side*(x-center),z) for x,z in curve]
        profile += [(center,deck(center)-.12),(end,deck(end)-.12)]
        prism(profile,-1.96,1.96,JOINT)


# October 2012 photos 03 and 04. Estimated outer joint of the long
# stone above the narrow arch shoulder on the approach face only.
SHOULDER = -11.13
# Photo 03, short header and tapered infill under the shoulder stone.
INFILL_JOINTS = (-10.94, -10.59)


# Photo 01 (October 2012) and HIKS 3 (August 2015), above the warm
# stretcher. Estimated joint centers on the photographed face only.
PIER_JOINTS = {5: (4.30,), 6: (4.20,), 7: (3.86, 4.62)}


def facing():
    # Build each pier continuously between adjacent arch rings. The former
    # two half-courses split stones at the bay boundary without a mortar joint.
    def edge(index, sign):
        if index < 0 or index == len(BAYS):
            x = -13.8 if index < 0 else 13.8
            return [(x, 0), (x, deck(x) - .12)]
        x, radius, rise, *_ = BAYS[index]
        angles = [math.pi * j / 54 for j in range(28)]
        return [ring_point(x, radius, rise, t if sign > 0 else math.pi - t, .407)
                for t in angles] + [(x, deck(x) - .12)]

    for i in range(len(BAYS) + 1):
        left, right = edge(i - 1, 1), edge(i, -1)
        profile = left + right[::-1]
        middle = (left[0][0] + right[0][0]) / 2
        if i == 0:
            # Follow the ring up to where it disappears behind the curb.
            cap = clip(clip(profile, 1, 3.357, 1), 0, SHOULDER + .009, 1)
            cap = clip(cap, 0, -8.98, -1)
            state = randomizer.getstate()
            prism(cap, -1.99, -1.95, OCHRE)
            randomizer.setstate(state)
        for row in range(13):
            low = .335 * row
            course = clip(clip(profile, 1, low + .007, 1), 1, low + .328, -1)
            if not course:
                continue
            # Full stones in the narrow foot, then staggered headers above.
            pitch = 1.13 + .09 * math.cos(2.5 * row + i)
            offset = .5 if row < 3 or row % 2 else .04 * math.sin(row + i)
            for j in range(-6, 6):
                a = middle + (j + offset) * pitch
                block = clip(clip(course, 0, a + .009, 1), 0, a + pitch - .009, -1)
                if len(block) >= 3:
                    tint = tuple(c * min(1, .47 + .105 * row) for c in STONE)
                    for y in (-1.99, 1.95):
                        # October 2012 views 03/04 (first pier) and 01 with
                        # August 2015 view 3 (second). Estimate the continuous
                        # warm course separately on each photographed throat.
                        if i in (1, 2) and row == 4 and y < 0:
                            if j == -1:
                                warm = (.375, .257, .169) if i == 1 else (.316, .239, .161)
                                prism(course, y, y + .04, warm)
                            else:
                                randomizer.random()  # retain subsequent stone shades
                            continue
                        if i == 2 and row in PIER_JOINTS and y < 0:
                            # Keep one shade draw per original block so the
                            # far face and neighboring courses stay unchanged.
                            cuts = PIER_JOINTS[row]
                            if j < -len(cuts):
                                randomizer.random()
                                continue
                            bounds = (-13.8, *cuts, 13.8)
                            k = j + len(cuts)
                            face = clip(clip(course, 0, bounds[k]+.009, 1),
                                        0, bounds[k+1]-.009, -1)
                            prism(face, y, y + .04, tint, .16)
                            continue
                        face, shade = block, tint
                        if i == 0 and row == 9 and y < 0 and j in (0, 1, 2):
                            # Keep the outer limits of this group and cut the
                            # last stone to the actual arch profile.
                            bounds = (middle + .5*pitch, *INFILL_JOINTS, middle + 3.5*pitch)
                            face = clip(clip(course, 0, bounds[j]+.009, 1),
                                        0, bounds[j+1]-.009, -1)
                            shade = (STONE, (.366, .276, .239), OCHRE)[j]
                        if i == 0 and row >= 10 and y < 0:
                            face = clip(block, 0, SHOULDER - .009, -1)
                            if len(face) < 3:
                                randomizer.random()  # retain other stones' colors
                                continue
                        prism(face, y, y + .04, shade, .16)


# Photo 02 shows independent cross joints on either side of the narrow strip.
# Estimated offsets drift along the run. All three courses end at the abutments.
# October 2012 and July 2023 approaches show long center stones.
# Four side pitches per center stone is an estimate.
CENTER_PITCHES = 4
PAVING = ((-1.94, -.19, -.16), (-.18, .18, 0), (.19, 1.94, .12))


def joint(i, offset):
    shift = offset * (1 + .35 * math.sin(.73*i)) if 0 < i < 48 else 0
    return -13.8 + .575*i + shift


# The three crown blocks anchor the spacing. End blocks support the returns.
SUPPORTS = [i * (1.63 if i < 0 else 1.704) for i in range(-8, 9)]
CURB_ENDS = [-13.8, *SUPPORTS[1:-1], 13.8]


# KHS 1619057 shows two projections after the broad key, with the second
# close to the change of masonry. Only the photographed face is resolved.
FRONT_SUPPORTS = SUPPORTS[:14] + [10.47, 13.19]
# August 2015 photo 3. The two intervals approaching the narrow key
# appear about 65:46. The return at the frame edge is unresolved.
PREVIOUS_FRONT_ENDS = [-13.8, *FRONT_SUPPORTS[1:], 13.8]
FRONT_SUPPORTS[1] = -12.06
# Photo 01 (2012) and photo 3 (2015) both show a longer last interval
# at the middle key. Keep the crown anchors and the unseen reverse fixed.
EQUAL_ENDS = [-13.8, *FRONT_SUPPORTS[1:], 13.8]
FRONT_SUPPORTS[4:8] = [-6.60, -5.05, -3.50, -1.95]
# October 2012 photo 01 and August 2015 photo 3, rectified along the
# photographed curb. The short last stone ends at the fixed broad key.
BROAD_EQUAL_ENDS = [-13.8, *FRONT_SUPPORTS[1:], 13.8]
FRONT_SUPPORTS[9:13] = [1.78, 3.50, 5.20, 6.97]
SHORT_RETURN_ENDS = [-13.8, *FRONT_SUPPORTS[1:], 13.8]
# KHS 1619057, rectify the curb joints using both keys and the masonry change.
FRONT_SUPPORTS[14:] = [10.28, 12.92]
FRONT_ENDS = [-13.8, *FRONT_SUPPORTS[1:], 13.8]


def streaks(face, *, crown=False, support=False):
    # October 2012 views 03 and 04. Two streaks between the outer supports,
    # with a softer dark patch over the second support. Interpolate on the
    # existing curb plane so neither the joints nor the deck grade move.
    left, right, top_right, top_left = faces.pop(face)
    base = colors.pop(face)
    def along(a, b, t):
        vertices.append(tuple(u + t*(v-u) for u, v in zip(vertices[a], vertices[b])))
        return len(vertices)-1

    low, high = left, top_left
    bands = ((.33, 0), (.396, .014), (.426, .01), (.462, .006),
                     (.493, .008), (.514, .009), (.552, 0), (.87, 0),
                     (.95, -.012), (.985, -.008), (1, 0))
    if crown:
        bands = ((.26, .02), (.41, .02), (.55, .03), (.69, .02), (1, 0))
    if support:
        # Photo 03, the streak crosses the right half of the short corbel.
        bands = ((.46, 0), (.60, .01), (.69, .025), (.81, .02), (1, 0))
    for t, drift in bands:
        bottom = along(left, right, t) if t < 1 else right
        top = along(top_left, top_right, t+drift) if t < 1 else top_right
        faces.append((low, bottom, top, high))
        colors.append(base)
        low, high = bottom, top


def roadway():
    def slab(a,b,low,high):
        return strip(a,b,lambda x: deck(x)+low,lambda x: deck(x)+high)

    # The concealed bed follows the curb segments, independent of slab seams.
    # Share one bed across the joints, omitting paired internal end caps.
    bed = [(x, deck(x)-.26) for x in CURB_ENDS]
    bed += [(x, deck(x)-.035) for x in reversed(CURB_ENDS)]
    prism(bed, -2.17, 2.17, STONE)
    for _ in CURB_ENDS[2:]:
        randomizer.random()  # retain the seeded paving colors
    for i in range(48):
        for y0, y1, offset in PAVING:
            step = CENTER_PITCHES if offset == 0 else 1
            if i % step:
                randomizer.random()  # preserve the side slabs and curb colors
                continue
            a, b = joint(i, offset), joint(i+step, offset)
            prism(slab(a+.006, b-.006, -.11, 0), y0, y1, STONE, .11)
    for side in (-1,1):
        ends = FRONT_ENDS if side == -1 else CURB_ENDS
        for a, b in zip(ends, ends[1:]):
            front = len(faces)
            prism(slab(a+.006,b-.006,-.29,.055),
                  *sorted((side*1.93,side*2.25)),STONE,.15)
            if side == -1 and a == FRONT_SUPPORTS[1]:
                streaks(front)
        for index, x in enumerate(FRONT_SUPPORTS if side == -1 else SUPPORTS):
            bottom = next((h - deck(x) for c, _, h, *_ in BAYS if abs(c-x) < .01), -.59)
            # October 2012, views 03 and 04. On the photographed side,
            # the outer block shows less face below the curb than its mate.
            tint = STONE
            if side == -1:
                if index == 2:
                    bottom = -.29 - .22
                elif index == 4:
                    bottom = -.29 - .33
                elif 5 <= index <= 7:
                    # Photo 01 and August 2015 elevation, the three blocks
                    # over the first pier show less than a curb depth.
                    bottom = -.29 - (.26, .23, .23)[index - 5]
                elif 9 <= index <= 12:
                    # August 2015 photo 3, center to broad crown. Estimate
                    # each exposed face against the local curb above it.
                    bottom = -.29 - (.22, .21, .18, .16)[index - 9]
                elif index >= 14:
                    # Visible depth relative to the curb in the 2009 oblique.
                    bottom = -.29 - (.26, .24)[index - 14]
                elif index == 3:
                    # Pale, warm crown face between the ochre wedges.
                    tint = (.40, .315, .235)
            # October 2012 view 01. The pale center key narrows toward
            # the soffit. Its concealed depth and reverse face are uncertain.
            if side == -1 and x == 0:
                prism([(-.15, 3.58), (.15, 3.58), (.19, 4.12), (-.19, 4.12)],
                      -2.22, -1.88, (.405, .326, .258), .20)
                continue
            # October 2012 photos 03 and 04 show a top ledge on the
            # blocks flanking the narrow key. Estimate 60 mm on each.
            ledge = side == -1 and index in (2, 4)
            profile = slab(x-.165, x+.165, bottom, -.29 if ledge else -.26)
            if side == -1 and index == 3:
                # Photos 03 and 04 show a short lip below the arch ring.
                profile[:2] = [(x-.165, 3.20), (x+.165, 3.20)]
            if side == -1 and index == 13:
                # October 2012 view 01 and August 2015 view 3. The broad
                # crown block ends level at the vault, independent of grade.
                profile[:2] = [(x-.165, 3.36), (x+.165, 3.36)]
                tint = (.38, .29, .215)
            front = len(faces)
            edge = 2.31 if ledge else 2.22
            prism(profile, *sorted((side*1.88, side*edge)), tint, .20)
            if side == -1 and (2 <= index <= 7 or 9 <= index <= 12):
                # Keep the ledge top and omit its buried back instead.
                hidden = front + (1 if ledge else 4)
                del faces[hidden], colors[hidden]
                if index == 5:
                    # The adjacent pier also encloses the entire back face.
                    del faces[front + 1], colors[front + 1]
            if side == 1 and index in (1, 2, 4, 5, 6, 7):
                # Inner ends at Y 1.88 lie inside the continuous spandrel.
                # Keep the tops intact where the curb joints open above.
                del faces[front], colors[front]
            if side == -1 and index == 2:
                streaks(front, support=True)
            if side == -1 and index == 3:
                streaks(front, crown=True)
        if side == -1:
            randomizer.random()  # Keep the reverse face palette unchanged.


def weathered_stone(point, color):
    """Estimated mineral staining, October 2012 views 01 and 03."""
    x, y, z = point
    if abs(y + 2.25) < .001 and FRONT_SUPPORTS[1] < x < FRONT_SUPPORTS[2]:
        t = (x - FRONT_SUPPORTS[1] - .006) / (FRONT_SUPPORTS[2] - FRONT_SUPPORTS[1] - .012)
        upper = z > deck(x) - .1
        dark = .74 * math.exp(-((t - (.422 if upper else .411)) / .032)**2)
        dark += .58 * math.exp(-((t - (.511 if upper else .503)) / .021)**2)
        dark += (.31 if upper else .61) * math.exp(-((t - .969) / .056)**2)
        return (*(c*(1-dark) for c in color[:3]), 1.0)
    if abs(y + 2.31) < .001 and abs(x - FRONT_SUPPORTS[2]) < .166:
        t = (x - FRONT_SUPPORTS[2]) / .33 + .5
        dark = .58 * math.exp(-((t - (.71 if z > deck(x)-.40 else .69)) / .105)**2)
        return (*(c*(1-dark) for c in color[:3]), 1.0)
    if abs(y + 2.22) < .001 and abs(x + 8.15) < .166:
        # Vertical discoloration on the exposed crown face, views 03 and 04.
        t = (x + 8.15) / .33 + .5
        dark = .42 * math.exp(-((t - (.46 if z > 3.5 else .43)) / .125)**2)
        return (*(c*(1-dark) for c in color[:3]), 1.0)
    # View 04 looks through the middle arch toward the second pier.
    # Broken dark tracks on its inner wall fade above the lower courses.
    if 2.5 < x < 3.9 and abs(y) < 1.97 and .32 < z < 2.25:
        fade = min(1, (z - .32) / .55, (2.25 - z) / .64)
        track = math.exp(-((y + .93 - .09*z) / .35)**2)
        track += .84 * math.exp(-((y - .12 + .15*z) / .31)**2)
        color = (*(c * (1 - .72 * fade * track) for c in color[:3]), 1.0)
    if z >= 2.65:
        return color
    # A broken, cool band crosses the ring and facing at the exposed feet.
    edge = .68 + .10 * math.sin(3*x + y) + .06 * math.sin(5*y - x)
    wet = min(1, max(0, (edge - z) / .52))
    # Retain the stone-to-stone variation even at the lowest course.
    rgb = [c + wet * (.63 * target - .74 * c) for c, target in
           zip(color, (.061, .059, .042))]
    # Restrict the deeper runoff to the photographed side of the narrow vault.
    if -6.8 < x < -4.9 and abs(y) < 1.97:
        stripe = math.exp(-((y + .11 + .12*z) / .39)**2)
        stripe += .72 * math.exp(-((y - 1.04 + .06*z) / .30)**2)
        fade = max(0, min(1, (2.65 - z) / .9, (z - .3) / .65))
        rgb = [c * (1 - .78 * stripe * fade) for c in rgb]
    return (*rgb, 1.0)


def export():
    for params in BAYS:
        bay(*params)
    facing()
    roadway()
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    tint = mesh.color_attributes.new(name="StoneColor", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            tint.data[loop].color = weathered_stone(vertices[mesh.loops[loop].vertex_index], color)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    # Smooth the weathered carving only. Keep masonry joints crisp.
    for face in bm.faces:
        if face.verts[0].index in carved_vertices:
            face.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "StoneColor"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             use_selection=True)

    run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review(baseline=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
    ledge_before = "--ledge-before" in sys.argv
    course_before = "--eleventh-before" in sys.argv
    historical = baseline or any(a.endswith("-before") for a in sys.argv)
    projection = 0 if historical and not course_before else .06
    for axis, size in enumerate((27.6, 4.5 + projection, 4.435)):
        values = [p[axis] for p in points]
        assert abs(max(values)-min(values)-size) < .002
        assert abs(min(values) - (-13.8, -2.25 - projection, 0)[axis]) < .002
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction):
        hit, loc, *_ = scene.ray_cast(depsgraph,origin,direction)
        return loc if hit else None

    # Probe both joint flanks and the exposed shelves from above.
    def check_shelf(center, before, below):
        for dx in (-.14, -.04, .04, .14):
            x = center + dx
            curb = ray((x, -3, deck(x)-.12), (0, 1, 0))
            block = ray((x, -3, deck(x)-below), (0, 1, 0))
            assert abs(curb.y - block.y - (-.03 if before else .06)) < .002
            for offset in (.01, .05, .07):
                hit = ray((x, -2.25-offset, 5), (0, 0, -1))
                assert (hit is not None) == (not before and offset < .06)
                if hit:
                    assert abs(hit.z - deck(x) + .29) < .002

    short_original = historical or "--original" in sys.argv
    if ledge_before or projection:
        check_shelf(-6.60, ledge_before, .45)
    check_shelf(FRONT_SUPPORTS[2], short_original, .40)
    print("Checked curb offsets and support shelves")
    for x,r,h,left,right in BAYS:
        for side in (-1,1):
            assert ray((x+side*(r-.04),-4,.22),(0,1,0)) is None
            assert ray((x+side*(r+.04),-4,.22),(0,1,0)) is not None
            assert abs(ray((x,side*.72,0),(0,0,1)).z-h) < .005
        assert abs(ray((x,0,0),(0,0,1)).z-h+.47) < .005
    print("Verified bounds, three unequal openings, soffits and three crown pendants")
    tenth_before = "--tenth-before" in sys.argv
    ninth_before = "--ninth-before" in sys.argv
    pale_before = "--pale-before" in sys.argv
    insert_before = "--insert-before" in sys.argv
    beds_before = "--beds-before" in sys.argv
    old_fill = pale_before or insert_before or beds_before
    # Scan across the barrel, avoiding its outer 10 cm. The light joints
    # expose the backing 4 mm behind the face, the dark joints 20 mm.
    for center, radius, rise, *_ in BAYS:
        for sign in (-1, 1):
            for row, cuts in LOWER_JOINTS.items():
                angle = (row + .5) * math.pi / 27
                z = rise * math.sin(angle)
                runs = []
                for n in range(-475, 476):
                    hit = ray((center, .004*n, z), (sign, 0, 0))
                    depth = sign * (hit.x - center) - radius * math.cos(angle)
                    assert -.001 < depth < (.030 if row == 6 else .026), (center, row, n, depth)
                    if depth > .002:
                        if not runs or n > runs[-1][-1] + 1:
                            runs.append([])
                        runs[-1].append(n)
                found = [.002*(run[0]+run[-1]) for run in runs]
                expected = cuts
                if row == 6 and old_fill:
                    expected = (-.66, .58)
                if ((row == 2 and historical) or (beds_before and row != 6)
                        or (insert_before and row == 5)):
                    i = row if sign > 0 else 26-row
                    shift = .18 * math.sin(i * 2.4)
                    expected = (-1+shift, -.8*shift, 1+.6*shift)
                assert len(found) == len(expected) and all(
                    abs(a-b) < .003 for a, b in zip(found, expected)), (row, found)
                filled = not old_fill and (row >= 5 or (row == 4 and not ninth_before))
                filled |= row == 2 and not historical
                width = (.040 if row in (2, 4) else .032) if filled else .012
                if row == 3 and not (tenth_before or ninth_before or old_fill):
                    width = .020
                recess = .004 if filled else .02
                for run, y in zip(runs, expected):
                    assert abs(.004*len(run) - width) < .005
                    if row == 3 or (row == 2 and not historical):
                        # Bracket each edge to 1 mm independently of the coarse scan.
                        for side in (-1, 1):
                            for delta in (-.001, .001):
                                station = y + side * (width / 2 + delta)
                                edge = ray((center, station, z), (sign, 0, 0))
                                inset = sign * (edge.x - center) - radius * math.cos(angle)
                                assert (inset > recess / 2) == (delta < 0), (center, sign, station)
                    hit = ray((center, y, z), (sign, 0, 0))
                    depth = sign * (hit.x - center) - radius * math.cos(angle)
                    assert abs(depth * math.cos(angle) - recess) < .0015
    print("Verified 30 lower barrel sections at 4 mm pitch")
    end_before = "--end-before" in sys.argv
    old_end = end_before or baseline or "--infill-before" in sys.argv
    pier_before = "--pier-before" in sys.argv
    # Scan the visible stone beds between the arch rings at 5 mm pitch.
    for side in (-1, 1):
        for row, cuts in PIER_JOINTS.items():
            runs = []
            for n in range(401):
                x = 3.30 + .005*n
                hit = ray((x, side*3, .335*row+.21), (0, -side, 0))
                if abs(side*hit.y - 1.96) < .002:
                    if not runs or n > runs[-1][-1]+1:
                        runs.append([])
                    runs[-1].append(n)
            centers = [3.30 + .0025*(r[0]+r[-1]) for r in runs]
            print("Pier joints", side, row, centers)
            if side == 1 or old_end or pier_before:
                cuts = {5: (3.75, 4.85), 6: (4.3425,), 7: (3.70, 4.90)}[row]
            assert len(centers) == len(cuts), (row, centers)
            assert all(abs(a-b) < .003 for a,b in zip(centers, cuts)), centers
    left_before = "--left-before" in sys.argv
    previous_left = left_before or old_end or pier_before
    spacing_before = "--spacing-before" in sys.argv
    equal = previous_left or spacing_before
    broad_before = "--broad-spacing-before" in sys.argv
    broad_equal = equal or broad_before
    return_before = "--return-before" in sys.argv
    short_return = broad_equal or return_before
    # Scan the curb independently of the projecting faces underneath.
    for side in (-1, 1):
        expected = (-11.41 if previous_left or side == 1 else -12.06, -9.78, -8.15)
        expected += tuple(SUPPORTS[4:8] if equal or side == 1 else FRONT_SUPPORTS[4:8])
        expected += (0.,)
        expected += tuple(SUPPORTS[9:13] if broad_equal or side == 1 else FRONT_SUPPORTS[9:13])
        for below, target in ((.10, 2.25), (.40, 2.22)):
            runs = []
            for i in range(4061):
                x = -12.6 + i*.005
                hit = ray((x, side*3, deck(x)-below), (0, -side, 0))
                depth = side*hit.y
                if (depth < target-.01 if below == .10 else depth > target-.01):
                    if not runs or x-runs[-1][1] > .0075:
                        runs.append([x, x])
                    runs[-1][1] = x
            centers = [(a+b)/2 for a, b in runs]
            assert len(centers) == len(expected), runs
            assert all(abs(a-b) < .004 for a,b in zip(centers, expected)), runs
            print("Curb and supports", side, below, centers)
    # Count independent projections below the curb, then check their centers.
    for side in (-1, 1):
        runs = []
        for i in range(501):
            x = 8.8 + i*.01
            hit = ray((x, side*3, deck(x)-.40), (0, -side, 0))
            if hit and side*hit.y > 2.20:
                if not runs or x-runs[-1][1] > .015:
                    runs.append([x, x])
                runs[-1][1] = x
        expected = (10.224, 11.928, 13.632) if old_end or side == 1 else (
            (10.47, 13.19) if short_return else (10.28, 12.92))
        assert len(runs) == len(expected), (side, runs)
        for (lo, hi), center in zip(runs, expected):
            assert abs((lo+hi)/2-center) < .006, (lo, hi)
        print("Right end projections", side, runs)
        # Locate the last recess and the exposed end independently of the block.
        joints = []
        for i in range(501):
            x = 12.82 + i*.002
            hit = ray((x, side*3, deck(x)-.10), (0, -side, 0))
            if hit and side*hit.y > 2.24:
                end = x
            elif x < 13.75:
                joints.append(x)
        if side == 1 or old_end:
            # The reverse has a continuous end stone over the last projection.
            assert not joints and abs(end-13.794) < .003
            continue
        seam = (min(joints)+max(joints))/2
        assert abs(seam-sum(runs[-1])/2) < .006
        assert abs(end-13.794) < .003
        assert abs(end-seam-(13.794-expected[-1])) < .004
        print("Last joint and exposed curb length", side, seam, end-seam)
    infill_before = "--infill-before" in sys.argv
    old_joints = (-11.151396, -10.099994)
    for side in (-1, 1):
        joints = old_joints if side == 1 or infill_before or baseline else INFILL_JOINTS
        for z in (3.12, 3.20, 3.29):
            for seam_x in (*old_joints, *INFILL_JOINTS):
                for offset in (-.024, 0, .024):
                    hit = ray((seam_x + offset, side*3, z), (0, -side, 0))
                    depth = 1.96 if seam_x in joints and offset == 0 else 1.99
                    assert abs(side*hit.y - depth) < .002, (seam_x, offset, z, hit)
    print("Verified 72 shoulder infill samples on both faces")
    # Cross sections through the root and chin, away from the side relief.
    for x, _, h, *_ in BAYS:
        for sign in (-1, 1):
            for drop, old, new in ((.025, .205, .2425), (.45, .255, .178)):
                hit = ray((x, sign, h-drop), (0, -sign, 0))
                assert abs(abs(hit.y) - (old if baseline else new)) < .003, hit
            if not baseline:
                # The top of the curl must sit on this head, even off center.
                hit = ray((x+sign*.4, .0085, h-.12), (-sign, 0, 0))
                assert abs(abs(hit.x-x) - .224) < .003, hit
                assert ray((x+sign*.18, 0, h-.48), (0, 1, 0)) is None
    print("Verified 12 root and chin half widths")
    # Upward probes at each new bed joint and 25 mm to either side.
    # The old outer seams should now be flush. Avoid the pendant itself.
    for center, radius, rise, *_ in BAYS:
        for i in (12, 13, 14):
            angle = (i + .5) * math.pi / 27
            x = center + radius * math.cos(angle)
            z = rise * math.sin(angle)
            shift = .18 * math.sin(i * 2.4)
            for sign in (-1, 1):
                seam_y = sign * .32 if i == 13 else sign * .78 + shift
                old = sign + (shift if sign < 0 else .6 * shift)
                for y in (seam_y - .025, seam_y, seam_y + .025, old):
                    depth = ray((x, y, 0), (0, 0, 1)).z - z
                    recessed = y == seam_y
                    assert abs(depth - (.02 if recessed else 0)) < .003, (i, x, y, depth)
    print("Verified 72 crown masonry samples across the three vaults")
    # Check six courses beyond each side of the crown. The previous
    # four-block layout had a third joint through the middle stone.
    for center, radius, rise, *_ in BAYS:
        for row, joints in ((11, (-.62, .54)), (10, (-.36, .40)), (9, (-.68, .64)),
                            (8, (-.53, .85)), (7, (-.42, .19)), (6, (-.66, .58) if old_fill else LOWER_JOINTS[6])):
            for i in (row, 26-row):
                angle = (i + .5) * math.pi / 27
                x = center + radius * math.cos(angle)
                z = rise * math.sin(angle)
                shift = .18 * math.sin(i * 2.4)
                previous = (-1 + shift, -.8 * shift, 1 + .6 * shift)
                stations = previous + tuple(y + d for y in joints for d in (-.025, 0, .025))
                for y in stations:
                    depth = ray((x, y, 0), (0, 0, 1)).z - z
                    recess = .004 if row == 6 and not old_fill else .02
                    expected = recess / math.sin(angle) if y in joints else 0
                    assert abs(depth - expected) < .003, (center, i, y, depth)
    print("Verified 324 haunch samples across six half vaults")
    # Probe either side of the visible bottom and both lateral edges.
    samples = [(2, .22), (4, .33), (5, .26), (6, .23), (7, .23),
               (9, .22), (10, .21), (11, .18), (12, .16)]
    if not old_end:
        samples.extend(((14, .26), (15, .24)))
    for index, drop in samples:
        for side in (-1, 1):
            if index >= 14 and side == 1:
                continue  # Reverse stations differ from the photographed face.
            original = side == 1 or (equal and index < 8) or (broad_equal and 9 <= index <= 12)
            x = SUPPORTS[index] if original else FRONT_SUPPORTS[index]
            if index >= 14 and short_return:
                x = SHORT_RETURN_ENDS[index]
            exposed = .30 if side == 1 else drop
            for dx, below, solid in ((0, exposed-.012, True), (0, exposed+.012, False),
                                     (-.15, .1, True), (.15, .1, True),
                                     (-.18, .1, False), (.18, .1, False)):
                hit = ray((x+dx, side*3, deck(x+dx)-.29-below), (0, -side, 0))
                assert (side*hit.y > 2.20) == solid, (x, dx, below, hit)
    print("Verified support depths and lateral edges")
    # Compare the old seam with both flanks at three heights on both faces.
    old_joint = -4.34 + .04 * math.sin(5) * (1.13 + .09 * math.cos(11))
    for side in (-1, 1):
        for z in (1.38, 1.51, 1.63):
            for dx in (-.28, 0, .28):
                hit = ray((old_joint + dx, side * 3, z), (0, -side, 0))
                is_joint = dx == 0 and side == 1
                assert abs(side * hit.y - (1.96 if is_joint else 1.99)) < .002, hit
    print("Verified 18 first pier face samples")
    # Sample both edges at three levels on the approach and reverse.
    for side in (-1, 1):
        for z in (3.63, 3.85, 4.05):
            half = .165 if side == 1 else .15 + .04 * (z - 3.58) / .54
            for sign in (-1, 1):
                for delta in (-.004, .004):
                    hit = ray((sign * (half + delta), side * 3, z), (0, -side, 0))
                    assert (hit is not None and side * hit.y > 2.20) == (delta < 0), hit
    print("Verified 24 center key edge samples")
    # The narrow key has an exposed lower lip in the two approach views.
    for side in (-1, 1):
        for dx in (-.12, 0, .12):
            x = -8.15 + dx
            hit = ray((x, side * 2.10, 3), (0, 0, 1))
            expected = deck(x) - deck(-8.15) + 3.23 if side == 1 else 3.20
            assert abs(hit.z - expected) < .001, (x, side, hit)
    print("Verified narrow key underside at six stations")
    # Probe the exposed underside outside the barrel, including the
    # unchanged reverse. The reverse follows a chord between deck samples.
    center = SUPPORTS[13]
    for side in (-1, 1):
        for dx in (-.15, -.075, 0, .075, .15):
            for depth in (2.04, 2.18):
                hit = ray((center + dx, side * depth, 3), (0, 0, 1))
                expected = 3.36
                if side == 1:
                    expected -= .0036 * (2 * center * dx + .165**2)
                assert abs(hit.z - expected) < .001, (side, dx, depth, hit)
    print("Verified 20 broad crown underside samples")
    # Compare the previous second pier seam with both flanks and bed joints.
    seam = 4.30 + .04 * math.sin(6) * (1.13 + .09 * math.cos(12))
    for side in (-1, 1):
        for z in (1.34, 1.38, 1.51, 1.63, 1.675):
            for dx in (-.24, 0, .24):
                hit = ray((seam + dx, side * 3, z), (0, -side, 0))
                joint_hit = z in (1.34, 1.675) or (dx == 0 and side == 1)
                assert abs(side * hit.y - (1.96 if joint_hit else 1.99)) < .002, hit
    print("Verified 30 second pier samples including both bed joints")
    if not baseline:
        # Sample the new outer joint, former vertical seam and former bed.
        for x, z, depth in ((SHOULDER, 3.5, 1.96), (SHOULDER-.03, 3.5, 1.99),
                            (SHOULDER+.03, 3.5, 1.99), (-10.317, 3.5, 1.99),
                            (-10.2, 3.685, 1.99), (-10.2, 3.35, 1.96)):
            hit = ray((x, -3, z), (0, 1, 0))
            assert abs(hit.y + depth) < .002, (x, z, hit)
        print("Verified shoulder stone, end joint and lower bed")
        for center, radius, rise, *_ in BAYS:
            for sign in (-1, 1):
                for row in range(3):
                    angle = (row + .5) * math.pi / 27
                    z = rise * math.sin(angle)
                    i = row if sign > 0 else 26 - row
                    shift = .18 * math.sin(i * 2.4)
                    for j, y in enumerate((-1 + shift, -.8 * shift, 1 + .6 * shift)):
                        joint_here = (row == 2 and historical) or (row == 1 and j == 1)
                        for dy in (-.03, 0, .03):
                            hit = ray((center, y + dy, z), (sign, 0, 0))
                            recess = sign * (hit.x - center) - radius * math.cos(angle)
                            expected = .02 if joint_here and dy == 0 else 0
                            assert abs(recess - expected) < .003, (center, sign, row, y, recess)
        print("Verified foot beds and legacy joint positions at six feet")
        for center, radius, rise, *_ in BAYS:
            for sign in (-1, 1):
                x = center + sign * (radius + .425) * math.sin(math.pi / 27)
                for side in (-1, 1):
                    # At the top of each flanking wedge, the ring face stands
                    # proud of the 1.99 m infill. Above it the curb projects.
                    for drop, expected in ((.32, 1.994), (.25, 2.25)):
                        hit = ray((x, side * 3, deck(x) - drop), (0, -side, 0))
                        assert abs(side * hit.y - expected) < .001, (x, hit)
        print("Verified 12 crown flanks immediately below the curbs")
        for side in (-1, 1):
            ends = CURB_ENDS
            if side == -1 and not old_end:
                if previous_left:
                    ends = PREVIOUS_FRONT_ENDS
                elif spacing_before:
                    ends = EQUAL_ENDS
                else:
                    ends = BROAD_EQUAL_ENDS if broad_before else (
                        SHORT_RETURN_ENDS if return_before else FRONT_ENDS)
            for x in ends[1:-1]:
                def depth(dx, below):
                    hit = ray((x + dx, side * 3, deck(x) - below), (0, -side, 0))
                    return side * hit.y
                assert depth(0, .10) < 2.18
                for dx in (-.04, .04):
                    assert abs(depth(dx, .10) - 2.25) < .002
                    ledge = side == -1 and (
                        (x == -6.60 and projection > 0)
                        or (x == FRONT_SUPPORTS[2] and not short_original))
                    assert abs(depth(dx, .39) - (2.31 if ledge else 2.22)) < .002
        for i, (a, b) in enumerate(zip(BAYS, BAYS[1:]), 1):
            mid = (a[0] + a[1] + b[0] - b[1]) / 2
            for side in (-1, 1):
                def surface(x, row):
                    hit = ray((x, side * 3, .335 * (row + .5)), (0, -side, 0))
                    return side * hit.y

                for row in range(3):
                    for dx in (-.19, 0, .19):
                        assert abs(surface(mid + dx, row) - 1.99) < .002
                for row in (4, 6, 8):
                    pitch = 1.13 + .09 * math.cos(2.5 * row + i)
                    seam = mid + .04 * math.sin(row + i) * pitch
                    if i == 2 and row == 6 and side == -1 and not (old_end or pier_before):
                        assert abs(surface(seam, row) - 1.99) < .002
                        seam = PIER_JOINTS[row][0]
                    continuous = row == 4 and side == -1
                    expected = 1.99 if continuous else 1.96
                    assert abs(surface(seam, row) - expected) < .002
                    for adjacent in (row - 1, row + 1):
                        assert abs(surface(seam, adjacent) - 1.99) < .002
        print("Verified 12 continuous foot courses and 10 staggered pier joints and two full stretchers")
        print("Verified 30 curb joints over projecting supports")
        for i in range(1, 48):
            for _, _, offset in PAVING:
                x = joint(i, offset)
                for y0, y1, lane in PAVING:
                    hit = ray((x, (y0+y1)/2, 5), (0, 0, -1))
                    depth = deck(x) - hit.z
                    seam = offset != 0 or i % CENTER_PITCHES == 0
                    if lane == offset and seam:
                        assert .032 < depth < .041, (i, lane, depth)
                    else:
                        # Compare the straight center stone with the curved grade.
                        expected = 0
                        if lane == 0:
                            pitch = .575 * CENTER_PITCHES
                            along = (x + 13.8) % pitch
                            expected = .0036 * (along - .006) * (pitch - .006 - along)
                        assert abs(depth - expected) < .003, (i, lane, depth)
        print("Verified 94 side joints, 11 center joints and 36 uninterrupted center stations")
    if "--check" in sys.argv:
        print("Geometry checks passed", flush=True)
        return
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.55, .58, .64, 1)
    background.inputs["Strength"].default_value = .65
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 460
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.light_add(type="SUN", rotation=(.58, -.46, -.30))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    views = (
        ("insert", (-1, 0, .54), (2.91, 0, 2.14), 4.65),
        ("beds", (-1, 0, .54), (3.2, 0, 1.61), 4.65),
        ("return", (9.0, -11, 3.10), (11.05, -2, 3.24), 6.5),
        ("broad-spacing", (4.26, -10, 3.28), (4.26, -2, 3.28), 9.6),
        ("middle-spacing", (-4.075, -10, 3.28), (-4.075, -2, 3.28), 9.5),
        ("left-spacing", (-10, -10, 3.3), (-10, -2, 3.3), 7.6),
        ("pier-bond", (4.30, -10, 2.08), (4.30, -2, 2.08), 3.86),
        ("right-end", (7.6, -10, 3.15), (11.05, -2, 3.33), 6.3),
        ("infill", (-11.85, -7, 4.47), (-10.44, -1.98, 3.32), 2.95),
        ("carving", (-2.4, -.58, 1.75), (0, 0, 3.36), 1.65),
        ("lower-haunch", (-1.1, 0, .42), (2.31, 0, 2.74), 4.6),
        ("haunch", (-1.6, 0, .42), (1.05, 0, 3.33), 4.6),
        ("dragon-root", (-1.85, -.22, .55), (0, 0, 3.38), 3.35),
        ("broad-key", (8.52, -8, 2.3), (8.52, -2, 3.56), 2.1),
        ("second-pier", (3.35, -9, 2.45), (4.30, -2, 1.53), 3.9),
        ("middle-vault", (-2.5, -6.5, 2.6), (3.38, 0, 1.41), 6.2),
        ("narrow-key", (-11.3, -8, 4.59), (-8.15, -1.95, 3.53), 2.75),
        ("center-key", (.65, -8, 3.22), (0, -2, 3.57), 3.6),
        ("pier-stretcher", (-6.5, -9, 2.8), (-4.34, -2, 1.52), 4.5),
        ("first-pier-curb", (-6.1, -10, 3.25), (-3.26, -2, 3.70), 6.3),
        ("curb-stains", (-12.8, -8, 4.65), (-9.4, -2, 3.77), 5.6),
        ("broad-curb", (4.26, -14, 2.2), (4.26, -2, 3.38), 10.4),
        ("corbels", (-11.3, -8, 4.59), (-8.15, -2, 3.53), 5.2),
        ("vault-patina", (-10.5, -6.9, 2.8), (-5.0, 0, 1.60), 7.5),
        ("center-course", (-12, -1.2, 7.6), (-6, 0, 4.25), 6.5),
        ("shoulder", (-13.8, -9, 4.55), (-10.4, -1.95, 3.42), 4.6),
        ("springing", (-9.9, -6.8, 3.1), (-5.48, 0, 1.07), 6.4),
        ("crown-fit", (-10.8, -10, 2.1), (-8.15, -1.95, 3.42), 5.6),
        ("pier", (-4.35, -12, 2.15), (-4.35, 0, 2.15), 10.6),
        ("supports", (-14, -12, 5.3), (-6.55, 0, 3.52), 8.6),
        ("elevation", (0, -40, 4), (0, 0, 2.2), 30),
        ("approach", (-23, -25, 11), (0, 0, 2.2), 28),
        ("crown", (2, -6, .1), (0, 0, 3.33), 2.75),
        ("paving", (-6, -1.1, 7.4), (0, 0, 4.35), 6.8),
    )
    for name, location, target, scale in views:
        if "--short-shelf" in sys.argv:
            if name == "infill":
                name = "short-shelf" + ("-before" if short_original else "")
                location, target, scale = (-14, -6, 5.25), (-9.78, -2.15, 3.66), 1.87
            elif name != "elevation" or short_original:
                continue
        elif "--corbel-tone" in sys.argv:
            if name == "infill":
                name = "corbel-tone" + ("-before" if "--original" in sys.argv else "")
                location, target, scale = (-12.1, -8, 4.05), (-9.78, -2.15, 3.68), 1.96
            elif name != "elevation" or "--original" in sys.argv:
                continue
        elif course_before or "--eleventh" in sys.argv:
            if name == "beds":
                name = "eleventh-before" if course_before else "eleventh"
                location, target, scale = (-1, 0, .68), (3.47, 0, 1.02), 4.6
            elif name != "elevation" or course_before:
                continue
        elif ledge_before or "--ledge" in sys.argv:
            if name == "corbels":
                name = "ledge-before" if ledge_before else "ledge"
                location, target, scale = (-10.1, -5.6, 5.2), (-6.60, -2.15, 3.76), 2.24
            elif name != "elevation" or ledge_before:
                continue
        elif tenth_before or "--tenth" in sys.argv:
            if name == "beds":
                name = "tenth-before" if tenth_before else "tenth"
                location, target, scale = (-1, 0, .54), (3.39, 0, 1.51), 2.45
            elif name != "elevation" or tenth_before:
                continue
        elif ninth_before or "--ninth" in sys.argv:
            if name == "beds":
                name = "ninth-before" if ninth_before else "ninth"
            elif name != "elevation" or ninth_before:
                continue
        elif pale_before or "--pale" in sys.argv:
            if name != "insert":
                continue
            name = "pale-before" if pale_before else "pale"
        elif insert_before or "--insert" in sys.argv:
            if name != "insert":
                continue
            if insert_before:
                name += "-before"
        elif beds_before or "--beds" in sys.argv:
            if name == "beds":
                if beds_before:
                    name += "-before"
            elif name != "elevation" or beds_before:
                continue
        elif return_before or "--return" in sys.argv:
            if name == "return":
                if return_before:
                    name += "-before"
            elif name != "elevation" or return_before:
                continue
        elif broad_before or "--broad-spacing" in sys.argv:
            if name == "broad-spacing":
                if broad_before:
                    name += "-before"
            elif name != "elevation" or broad_before:
                continue
        elif spacing_before or "--spacing" in sys.argv:
            if name == "middle-spacing":
                if spacing_before:
                    name += "-before"
            elif name != "elevation" or spacing_before:
                continue
        elif left_before or "--left" in sys.argv:
            if name == "left-spacing":
                if left_before:
                    name += "-before"
            elif name != "elevation" or left_before:
                continue
        elif pier_before or "--pier" in sys.argv:
            if name == "pier-bond":
                if pier_before:
                    name += "-before"
            elif name != "elevation" or pier_before:
                continue
        elif end_before or "--end" in sys.argv:
            if name == "right-end":
                if end_before:
                    name += "-before"
            elif name != "elevation" or end_before:
                continue
        elif infill_before:
            if name != "infill":
                continue
            name += "-before"
        elif "--infill" in sys.argv:
            if name not in ("infill", "elevation"):
                continue
        elif baseline:
            if name != "carving":
                continue
            name += "-before"
        elif "--focused" in sys.argv and name not in ("carving", "elevation", "crown"):
            continue
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    if "--baseline" in sys.argv or "--review-only" in sys.argv:
        review(baseline="--baseline" in sys.argv)
    else:
        export()
        if "--review" in sys.argv or "--check" in sys.argv:
            review()
