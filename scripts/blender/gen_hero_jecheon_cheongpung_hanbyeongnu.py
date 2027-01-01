"""Original exterior, in meters, with the front at Blender -Y.

Run in Blender background mode with the repository npm dependencies installed.
Use -- --check to probe the packed GLB or -- --review to also render it.
"""

from collections import defaultdict
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ASSET = "jecheon-cheongpung-hanbyeongnu"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public" / "models" / "heroes"
PALETTE = {
    "lime": (0.79, 0.74, 0.68),
    "brick": (0.225, 0.168, 0.155),
    "stone": (0.47, 0.37, 0.27),
    "wood": (0.28, 0.075, 0.052),
    "deck": (0.23, 0.118, 0.064),
    "jade": (0.034, 0.235, 0.169),
    "trim": (0.18, 0.38, 0.304),
    "ochre": (0.64, 0.29, 0.087),
    "tile": (0.117, 0.122, 0.126),
    "ridge": (0.154, 0.151, 0.145),
    "collar": (0.048, 0.021, 0.026),
    "plaque": (0.016, 0.012, 0.014),
}

parts = defaultdict(lambda: ([], [], [], []))
random = Random(528)


def mesh(group, color, vertices, faces, variation=0, smooth=False):
    points, polygons, colors, shading = parts[group]
    offset = len(points)
    multiplier = 1 + random.uniform(-variation, variation)
    points.extend(vertices)
    polygons.extend(tuple(i + offset for i in face) for face in faces)
    shading.extend([smooth] * len(faces))
    colors.extend([(tuple(channel * multiplier for channel in PALETTE[color]) + (1,))] * len(faces))


def box(group, color, center, size, variation=0, *, buried_ends=False,
        buried_back=False, buried_top=False, buried_bottom=False):
    x, y, z = center
    a, b, c = (value / 2 for value in size)
    points = [(x + sx*a, y + sy*b, z + sz*c) for sz in (-1, 1)
              for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
             (2, 3, 7, 6), (3, 0, 4, 7)]
    if buried_back:
        del faces[3]  # +X face covered by the next, higher step
    if buried_top:
        del faces[1]
    if buried_bottom and not buried_ends:
        del faces[0]
    mesh(group, color, points, faces[2:] if buried_ends else faces, variation)


def ring_faces(sides, rings):
    faces = [tuple(reversed(range(sides)))]
    for ring in range(rings - 1):
        for i in range(sides):
            j = (i + 1) % sides
            k = ring * sides
            faces.append((k+i, k+j, k+j+sides, k+i+sides))
    faces.append(tuple(range((rings - 1) * sides, rings * sides)))
    return faces


def post(group, color, x, y, levels, sides=10, roughness=0, lean=None, *, seated=False):
    outline = [random.uniform(1-roughness, 1+roughness) for _ in range(sides)]
    offsets = lean or [(0, 0)] * len(levels)
    points = [(x + dx + rx * outline[i] * cos(2*pi*i/sides),
               y + dy + ry * outline[i] * sin(2*pi*i/sides), z)
              for (z, rx, ry), (dx, dy) in zip(levels, offsets) for i in range(sides)]
    faces = ring_faces(sides, len(levels))
    if group == "plinth" or (color == "stone" and group in ("main-lower-posts", "wing-posts-and-piers")):
        faces = faces[1:]  # Ground or buried in the platform
    elif group in ("main-lower-posts", "main-upper-posts") and color == "wood":
        faces = faces[1:-1]  # Both ends seated in stone, floor or capital
    elif group.endswith("-rails") and color == "wood":
        faces = faces[int(seated):-1]  # The upper end sits inside the teal cap.
    elif group == "wing-posts-and-piers" and color == "wood":
        faces = faces[1:-1]  # Seated in the pier and capital.
    mesh(group, color, points, faces, 0.14)


def tube(group, color, path, radius, sides=6, variation=0):
    path = list(map(Vector, path))
    points = []
    for i, point in enumerate(path):
        axis = (path[min(i+1, len(path)-1)] - path[max(0, i-1)]).normalized()
        normal = axis.cross(Vector((0, 0, 1))).normalized()
        binormal = axis.cross(normal)
        points.extend(point + radius * (normal*cos(2*pi*j/sides) + binormal*sin(2*pi*j/sides))
                      for j in range(sides))
    mesh(group, color, points, ring_faces(sides, len(path)), variation)


def platform(x0, x1, y0, y1, height, *, skirt=0):
    box("plinth", "stone", ((x0+x1)/2, (y0+y1)/2, (height-skirt)/2),
        (x1-x0-0.29, y1-y0-0.29, height+skirt), buried_bottom=True)
    for axis, fixed, start, end in (
        (0, y0+0.12, x0, x1), (0, y1-0.12, x0, x1),
        (1, x0+0.12, y0+0.21, y1-0.21), (1, x1-0.12, y0+0.21, y1-0.21),
    ):
        count = ceil((end-start)/0.74)
        pitch = (end-start)/count
        for i in range(count):
            along = start + (i+0.5)*pitch
            x, y = (along, fixed) if axis == 0 else (fixed, along)
            radii = (pitch*0.57, 0.19) if axis == 0 else (0.19, pitch*0.57)
            post("plinth", "stone", x, y,
                 [(-skirt, *radii),
                  (height+random.uniform(-0.04, 0.02), *(r*0.88 for r in radii))],
                 7, 0.13)


def deck(group, x0, x1, half_depth, level, fascia_end=None, *, entry=False):
    count = ceil((x1-x0)/0.22)
    pitch = (x1-x0)/count
    for i in range(count):
        # The last landing board continues under the flight and supports
        # the narrow strips visible between the steps and the posts.
        extension = fascia_end-x1+.004 if fascia_end is not None and i == count-1 else 0
        # The entry boards fit between posts 1 and 25. Keep the first
        # two plank ends partly seated in the octagonal shafts (Commons 3311).
        depth = .97 if entry and i < 2 else half_depth
        box(group, "deck", (x0+(i+0.5)*pitch+extension/2, 0, level-0.06),
            (pitch-0.008+extension, depth*2, 0.12), 0.16)
    if fascia_end is not None:
        x1 = fascia_end
    if entry:
        x0 += .32  # Start beside the first shoe, clear of the entrance post.
    for side in (-1, 1):
        box(group, "wood", ((x0+x1)/2, side*(half_depth-0.08), level-0.18),
            (x1-x0, 0.19, 0.29))


def rail(group, start, end, level, intervals=None, *, shared_end=False,
         fitted=False, shared_caps=False):
    a = Vector((*start, level))
    b = Vector((*end, level))
    span = (b-a).length
    along_x = start[1] == end[1]
    center = (a+b)/2
    base_size = (span+0.05, 0.105) if along_x else (0.105, span+0.05)
    # Beside the treads the rail sits directly on the fascia, below plank level.
    seat = 0.035 if group == "wing-rails" else 0
    box(group, "trim", (*center.xy, level+0.06-seat/2), (*base_size, 0.12+seat))
    wing = fitted and group == "wing-rails"
    # The free ends cover the entire cap in 3311. The low rail butts
    # against the next upright at the change of level.
    left = a + Vector((-.08 if wing else 0, 0, .54))
    right = b + Vector((.08 if wing and not shared_end else 0, 0, .54))
    tube(group, "wood", [left, right], 0.043, 8)
    # The railing shoes swell outward at the deck fascia on each elevation.
    if along_x:
        outward = Vector((0, 1 if start[1] > 0 else -1))
    else:
        outward = Vector((1 if start[0] > 0 else -1, 0))
    # View 3311 shows the wing shoes continuing down the outer fascia.
    # Keep their inner edge seated against the timber at both landings.
    if wing:
        foot, shoulder, drop = .082, .083, .325
    elif fitted and group == "main-rails":
        # In 3309 the long rail uprights cross the light band and taper
        # into the red fascia. Bury the tip just inside its 4.035 m face.
        foot, shoulder, drop = .061, .119, .325
    else:
        foot, shoulder, drop = 0, .057, .15
    count = intervals or ceil(span/0.62)
    for i in range(count if shared_end else count+1):
        x, y = a.lerp(b, i/count).xy
        corner = shared_caps and i in (0, count)
        tip = .040 if corner else foot
        post(group, "wood", x, y, [(level-drop, 0.045, 0.045),
             (level+0.13, 0.079, 0.079), (level+(.42 if wing else .48), .039, .039)], 4,
             lean=[outward*tip, outward*shoulder, (0, 0)],
             seated=(along_x or fitted) and group == "main-rails")
        if corner:
            # The long rail supplies one cap for both perpendicular shoes.
            for _ in range(7):  # Keep the six outline samples and one tint.
                random.random()
            continue
        # In 3311 the pale wing cap sits beneath the red rail. Allow
        # 8 mm of engagement with the underside of the round timber.
        low, high = (.405, .505) if wing else (.44, .56)
        post(group, "trim", x, y,
             [(level+low, 0.055, 0.055), (level+high, 0.079, 0.079)], 6)
    if shared_end:
        # Preserve subsequent timber colors and footing relief. The omitted
        # shoe and cap used one sample per side and one tint each.
        for _ in range(4+1+6+1):
            random.random()


def bracket(group, x, y, z, side, axis, tiers, *, shared_cap=False, wing=False, fitted=False):
    """Two projecting arms on the main posts, one on the wing posts."""
    # Only this stair wing has a tie at Y=0. Other landmarks share this helper.
    if shared_cap:
        # The perpendicular assembly already supplied the corner capital.
        random.random()  # Keep the existing timber and tile variation.
    else:
        width = 0.30 if wing else 0.42
        box(group, "wood" if wing else "ochre", (x, y, z-0.025), (width, width, 0.11))
    for tier in range(tiers):
        height = z + 0.13 + tier*0.16
        # Commons 3309, front right. The lower lip cups upward while
        # the upper one projects almost level beneath the perimeter beam.
        # Preserve the original arm and seat dimensions for shared callers.
        if wing:
            section = [(-.12, -.07), (.18, -.095), (.32, .015),
                       (.42, .14), (.22, .12), (-.12, .08)]
        elif fitted and tier == 0:
            section = [(-.12, -.095), (.27, -.112), (.40, -.06),
                       (.56, .085), (.35, .080), (-.12, .08)]
            seat = .27
        elif fitted:
            section = [(-.12, -.095), (.29, -.095), (.58, .005),
                       (.76, .04), (.54, .13), (-.12, .08)]
            seat = .48
        else:
            reach = 0.48 + tier*0.21
            section = [(-.18, -.095), (.18, -.095), (reach-.10, .015),
                       (reach, .14), (reach-.20, .12), (-.18, .08)]
            seat = reach-.21
        profile = [(d, height+h) for d, h in section]
        vertices = []
        half = 0.08 if wing else 0.12
        for cross in (-half, half):
            for outward, up in profile:
                delta = outward*side
                vertices.append((x+cross, y+delta, up) if axis == 1 else (x+delta, y+cross, up))
        faces = ring_faces(6, 2)
        if wing or fitted:
            # Seat the inner cut inside the long beam and omit that hidden face.
            del faces[6]
        mesh(group, "jade", vertices, faces)
        if wing:
            # One tie and one ridge support per pair of posts.
            if side < 0:
                box(group, "trim", (x, 0, 3.815), (0.21, 3.02, 0.20))
            else:
                box(group, "jade", (x, 0, 4.42), (0.20, 0.22, 1.04), buried_ends=True)
            continue
        dx, dy = (0, side*seat) if axis == 1 else (side*seat, 0)
        box(group, "ochre", (x+dx, y+dy, height+0.10), (0.25, 0.25, 0.043),
            buried_top=fitted and tier == 1)


def roof_face(group, surface, width, *, double_eave=False, hip=False, fitted=False, beam_height=None):
    """Build the roof skin with integral barrel tile relief above a timber soffit."""
    # Only the Jecheon hall uses these fitted profiles. Keep the original
    # soffit sampling, eave chords and rafter heels on other landmarks.
    # The adjoining long slope has three courses below the hip break.
    rows = 3 if hip and fitted else 6
    columns = ceil(width/0.36)
    pitch = 2/columns

    def point(u, t, dz=0):
        x, y, z = surface(u, t)
        return x, y, z+dz

    across = [-1 + i*pitch for i in range(columns+1)]
    profile = [(u+offset*pitch, height) for u in across[:-1]
               for offset, height in [(0, 0), (0.50, 0.075)]] + [(1, 0)]
    stride = len(profile)
    left, right = (Vector(surface(u, 0)) for u in (-1, 1))
    inward = Vector(surface(-1, 0.1))-left
    flip_top = inward.cross(right-left).z < 0
    for column in range(stride-1):
        shade = 0.22 if column % 2 == 0 else 0.13
        strip = [point(u, row/rows, height) for row in range(rows+1)
                 for u, height in profile[column:column+2]]
        indices = [(i*2, i*2+2, i*2+3, i*2+1) for i in range(rows)]
        mesh(group, "tile", strip, [face[::-1] for face in indices] if flip_top else indices, shade, smooth=True)

    # Follow the wing's curved tile courses and lifted ends. A straight
    # chord through the gable breaks through the tiles near mid-slope.
    # On the wing the central half differs from a straight chord by at most
    # 0.83 mm. Retain all stations for the main roof and shared callers.
    samples = [i/4 for i in range(-4, 5) if not fitted or double_eave or abs(i) >= 2]
    soffit_rows = rows if double_eave or beam_height is not None else (3 if fitted else 1)
    step = len(samples)
    soffit = [point(u, row/soffit_rows, -0.15) for row in range(soffit_rows+1) for u in samples]
    panels = [(i, i+step, i+step+1, i+1)
              for row in range(soffit_rows) for i in range(row*step, (row+1)*step-1)]
    mesh(group, "wood", soffit, panels if flip_top else [face[::-1] for face in panels])
    # Close the tile ends with a fascia following the same lifted eave.
    # Opposite slopes meet exactly under the ridge. Only hips need a head closure.
    for t in ((0, 1) if hip else (0,)):
        edge = [point(u, t, height) for u, height in profile]
        # The straight lower edge needs only one vertex per tile joint.
        edge += [point(u, t, -0.16) for u in across]
        mesh(group, "tile", edge,
             [(2*i, 2*i+1, 2*i+2, stride+i+1, stride+i) for i in range(columns)])

    # Offset the round rafter ends behind the square flying rafters on the main
    # roof. Use horizontal distances so the hip and long faces share a section.
    depth = (Vector(surface(0, 0.1))-Vector(surface(0, 0))).xy.length * 10

    heel = 5.09 if fitted else 5.02
    rafter = .64 if fitted else 1.10

    def timber(u, inset, drop, length, rise, section, end_color):
        a = Vector(point(u, inset/depth, -drop))
        b = Vector(point(u, (inset+length)/depth))
        b.z = a.z + rise if rise is not None else (heel if double_eave else 3.93)
        if beam_height is not None and rise is None:
            b.z = beam_height
        cross = Vector((0, 0, 1)).cross(b-a).normalized()
        verts = [v + cross*x + Vector((0, 0, z)) for v in (a, b) for x, z in section]
        faces = ring_faces(len(section), 2)
        # The inner end is buried in the soffit or beam.
        mesh(group, "jade", verts, faces[1:-1], smooth=len(section) == 6)
        mesh(group, end_color, verts[:len(section)], faces[:1])

    square = [(-.062, -.055), (.062, -.055), (.062, .055), (-.062, .055)]
    round_end = [(.084*cos(i*pi/3), .084*sin(i*pi/3)) for i in range(6)]
    inset = .42 if double_eave else .04
    drop = .34 if double_eave else .24
    # Keep the shared eave spacing on other buildings. Here a single
    # central chord tracks the eighth-power lift to within 1.8 mm.
    if fitted:
        stations = [i/8 for i in range(-8, 9) if abs(i) >= 4]
    else:
        stations = [i/8 for i in range(-8, 9) if i == 0 or abs(i) >= 2]
    if fitted and not double_eave and group == "wing-gabled-roof":
        # View 3311 shows pale tile ends above a painted board on the wing.
        # The back edge, board section and 86 mm cap radius are estimates.
        side = 1 if left.y > 0 else -1
        path = [point(i/10, 0) for i in (-10, -9, -8, -6, 0, 6, 8, 9, 10)]
        board = [(x, y+side*dy, z+dz) for x, y, z in path
                 for dy, dz in ((.023, -.105), (.023, -.191), (-.095, -.191), (-.095, -.105))]
        faces = ring_faces(4, len(path))
        mesh(group, "wood", board, [faces[0], faces[-1], *faces[1:-1:4], *faces[3:-1:4]])
        mesh(group, "trim", board, faces[2:-1:4]+faces[4:-1:4])
        state = random.getstate()
        for u in across[:-1]:
            x, y, z = point(u+pitch/2, 0, -.029)
            rim = [(x+.086*cos(j*pi/3), y-side*.002, z+.086*sin(j*pi/3))
                   for j in range(6)]
            tip = (x, y+side*.034, z)
            mesh(group, "lime", rim+[tip], [(j, (j+1)%6, 6) for j in range(6)], .12, smooth=True)
        random.setstate(state)
    else:
        tube(group, "wood", [point(u, 0, -.15) for u in stations], .065, 4)
        tube(group, "trim", [point(u, inset/depth, -drop+.105) for u in stations], .052, 4)
    for u in across[:-1]:
        u += pitch/2
        if double_eave:
            timber(u, .015, .235, .68, .24, square, "trim")
        # Seat main heels inside the projected beam, clear of its underside.
        timber(u, inset, drop, rafter if double_eave else .86, None, round_end, "ochre")


def gable_finish(side, rim, gable):
    # Pale bedding and staggered dark units seen above the stair wing.
    # Mirror the finish on the unseen end as an estimate.
    group = "main-gables"
    mesh(group, "lime", gable, [tuple(range(len(gable)))])
    # A wide painted verge follows the underside of the curved tile edge.
    boards = [(x+side*dx, y, z-drop) for x, y, z in rim
              for dx, drop in [(-.03, .12), (.095, .12), (.095, .39), (-.03, .39)]]
    mesh(group, "wood", boards, ring_faces(4, len(rim)))

    def half_span(height):
        for (_, y, z), (_, y1, z1) in zip(rim, rim[1:]):
            if z <= height <= z1:
                return abs(y+(y1-y)*(height-z)/(z1-z))
        return 0

    original_state = random.getstate()
    # End each course under the verge. Relief is shallow and only the
    # exposed faces are modeled, with the continuous backing behind them.
    for row in range(13):
        bottom = 6.32 + row*.122
        top = bottom+.073
        limit = half_span(bottom+.30)
        pitch = .48
        for i in range(-5, 5):
            start = (i+.5*(row % 2))*pitch
            a, b = max(-limit, start+.012), min(limit, start+pitch-.012)
            if b-a < .025:
                continue
            x = rim[0][0]+side*.009
            mesh(group, "brick", [(x,a,bottom), (x,b,bottom), (x,b,top), (x,a,top)],
                 [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], .13)
    random.setstate(original_state)  # Keep the remaining roof and wing colors stable.


def front_plaque():
    """S01, measured frame and field. Original block strokes, no traced script."""
    group = "front-plaque"
    state = random.getstate()
    # Local horizontal and vertical offsets from the second bay center.
    def panel(color, points, faces):
        mesh(group, color, [(x-1.41, -depth, z+4.59) for x, z, depth in points], faces)

    def corners(w, h, depth):
        return [(x*w/2, z*h/2, depth) for x, z in [(-1,-1), (1,-1), (1,1), (-1,1)]]

    # Four mitres, bevel down to the black field, closed back against beam.
    loops = [corners(1.70, 0.72, 3.80), corners(1.70, 0.72, 4.00),
             corners(1.60, 0.62, 4.00), corners(1.58, 0.60, 3.982)]
    panel("wood", sum(loops, []), ring_faces(4, 4)[:-1])
    panel("plaque", loops[-1], [(0, 1, 2, 3)])

    def paint(color, outline, depth):
        panel(color, [(x, z, depth) for x, z in outline], [tuple(range(len(outline)))])

    # Simplified floral centers and paired lozenges on the red frame.
    for side in (-1, 1):
        for x in (-0.64, -0.39, 0, 0.39, 0.64):
            z = side*0.333
            paint("trim" if x else "lime", [(x-0.048,z), (x,z-0.021),
                  (x+0.048,z), (x,z+0.021)], 4.002)
    paint("wood", [(-0.72,-0.17), (-0.65,-0.17), (-0.65,-0.10), (-0.72,-0.10)], 3.984)

    # Read right to left. The smaller signature is omitted.
    def character(cx, strokes):
        # Separate crossings to avoid coincident paint faces.
        for layer, (x, y, u, v) in enumerate(strokes):
            a = Vector((cx+(x-5)*0.039, (5-y)*0.047))
            b = Vector((cx+(u-5)*0.039, (5-v)*0.047))
            d = (b-a).normalized()
            n = Vector((-d.y, d.x))*0.014
            paint("lime", [a-n-d*0.008, b-n*0.78+d*0.006,
                           b+n*0.78+d*0.006, a+n-d*0.008], 3.985+layer*0.00025)

    character(0.545, [  # 寒
        (4.6,0,5.2,0.8), (1,1,9,1), (1,1,0.7,2.4), (9,1,8.6,2.2),
        (3.4,1.8,3.4,5.8), (6.6,1.8,6.6,5.8), (2,2.7,8,2.7),
        (2,4.2,8,4.2), (0.4,5.8,9.6,5.8), (3.4,5.8,0.4,8.4),
        (6.6,5.8,9.6,8.4), (4.4,7,5.8,7.9), (3.5,8.8,6.3,10)])
    character(0.115, [  # 碧
        (0.5,0.6,4.4,0.6), (2.5,0.6,2.5,4.1), (0.8,2.3,4.2,2.3),
        (0.4,4.5,4.6,3.8), (7.2,0,6.4,1), (5.6,1,9.2,1),
        (5.6,1,5.6,4.3), (9.2,1,9.2,4.3), (5.6,2.6,9.2,2.6),
        (5.6,4.3,9.2,4.3), (0.3,5.6,9.7,5.6), (4,5.6,0.5,9),
        (3,7.2,3,10), (3,7.2,8.6,7.2), (8.6,7.2,8.6,9.8), (3,9.8,8.6,9.8)])
    character(-0.315, [  # 樓
        (0,3,3.3,3), (1.7,0,1.7,10), (1.7,3.3,0,7.3), (1.7,4,3.2,6),
        (4.4,0.8,9,0.8), (4.4,0.8,4.4,3.4), (9,0.8,9,3.4),
        (3.6,2.1,9.8,2.1), (4.4,3.4,9,3.4), (6.7,0,6.7,5.9),
        (4.3,4.5,9.1,4.5), (4.3,4.5,4.3,5.9), (9.1,4.5,9.1,5.9),
        (4.3,5.9,9.1,5.9), (3.4,7.1,10,7.1), (6,6.3,4.9,8.1),
        (4.9,8.1,9.5,10), (8.6,7.1,7.2,8.9), (7.2,8.9,3.7,10)])
    random.setstate(state)


def floor_frame(xs):
    """Estimated framing under the five front post lines, Commons 3309 and 3311."""
    group = "main-floor-frame"
    for y in (-3.63, 3.63):
        box(group, "wood", (0, y, 2.10), (11.62, 0.28, 0.32))
    for x in xs:
        box(group, "wood", (x, 0, 2.155), (0.164, 8.02, 0.31))
        # Pale end grain below the fascia. The middle three show a dark notch.
        inner = x in xs[1:-1]
        h = 0.095 if inner else 0.064
        outline = [(-.082, -h), (.082, -h), (.082, 0)]
        if inner:
            outline.extend([(.036, 0), (.026, -.061), (-.026, -.061), (-.036, 0)])
        outline.append((-.082, 0))
        mesh(group, "stone", [(x+dx, -4.012, 2.095+dz) for dx, dz in outline],
             [tuple(range(len(outline)))])


# Inspection plan p. 228, stones 6 through 10 from the wing.
# Estimated seat offsets in cm. Positive Y points under the deck.
FRONT_STONES = (
    [(-46,-55), (43,-55), (40,5), (46,52), (-45,69)],
    [(-54,-4), (-50,-32), (11,-54), (49,44), (48,66), (-5,58)],
    [(-51,-30), (-10,-43), (42,-22), (44,22), (9,37), (-29,39)],
    [(-48,-40), (32,-39), (55,-27), (33,26), (-9,30), (-54,19)],
    [(-49,14), (-24,-37), (20,-38), (58,-3), (24,44), (-12,48)],
)


# Survey p. 228, rear seats 20, 19, 16, 14 and 13 from the wing.
# Here negative Y points under the floor. The long toe of 14 points
# diagonally toward the wing. Offsets in cm are estimates.
REAR_STONES = (
    [(-52,-64), (43,-56), (51,-13), (35,42), (-43,46)],
    [(-59,-54), (32,-43), (48,29), (5,45), (-38,41)],
    [(-54,-48), (14,-52), (46,-22), (43,33), (-37,46), (-39,-14)],
    [(-42,-69), (21,-36), (42,-5), (31,30), (-22,45), (-46,-33)],
    [(-57,-28), (-22,-63), (18,-64), (54,-22), (51,33), (-34,43), (-56,15)],
)


# Inspection p. 228, looking from the plaque. The two seats beside
# the stair flare into the hall, opposite the shorter returns at 11/12.
# Estimated centimetres relative to each shaft, front then rear.
SIDE_STONES = {
    -5.65: (
        [(-48,-19), (-26,-46), (38,-48), (83,21), (54,34), (-36,39)],  # 5
        [(-41,-32), (31,-36), (73,-22), (58,12), (25,38), (-31,37)],  # 21
    ),
    5.65: (
        [(-71,-17), (-21,-45), (37,-41), (44,28), (-27,35), (-63,24)],  # 11
        [(-60,-46), (33,-32), (38,47), (-57,28)],  # 12
    ),
}


def lower_support(x, y, outline=None):
    if outline:
        # Match the nine relief draws used by the other stones so the post
        # and roof colors stay independent of the number of stone corners.
        relief = [random.uniform(.98, 1.02) for _ in range(9)]
        points = [(x+dx*r*scale, y+dy*r*scale, z)
                  for z, scale in ((.21, .0108), (.35, .01))
                  for (dx, dy), r in zip(outline, relief)]
        mesh("main-lower-posts", "stone", points, ring_faces(len(outline), 2)[1:], .14)
    else:
        post("main-lower-posts", "stone", x, y,
             [(0.21, 0.38, 0.33), (0.35, 0.29, 0.27)], 9, 0.18)
    post("main-lower-posts", "wood", x, y,
         [(0.33, 0.242, 0.242), (1.14, 0.26, 0.26), (2.32, 0.214, 0.214)])


def finish_collar(group, sides):
    # The upper strip ends inside the capital. Recolor its existing faces
    # rather than adding a second flush cylinder to the shared post helper.
    _, _, colors, smooth = parts[group]
    colors[-sides:] = [(*PALETTE["collar"], 1)] * sides
    smooth[-sides:] = [True] * sides


def build_main():
    xs = [-5.65, -2.82, 0, 2.82, 5.65]
    # KHS plan and inspection p. 228 show a centered 3:4:3 side grid.
    # Keep the estimated overall depth and align both stories to the stair.
    ys = [-3.63, -1.452, 1.452, 3.63]
    platform(-6.21, 6.21, -4.23, 4.23, 0.22)
    for x, front, rear in zip(xs, FRONT_STONES, REAR_STONES):
        for y in ys:
            if x not in (xs[0], xs[-1]) and y not in (ys[0], ys[-1]):
                continue
            if y == ys[0]:
                outline = front
            elif y == ys[-1]:
                outline = rear
            else:
                outline = SIDE_STONES[x][int(y > 0)]
            lower_support(x, y, outline)
            shaft = [(2.33, .198, .198), (3.32, .207, .207), (4.56, .171, .171)]
            if y == ys[0]:
                # Commons 3309 and 3311, dark band below the front capitals.
                # Split the existing taper without changing the swelling.
                radius = .171 + .036*(4.56-4.40)/(4.56-3.32)
                shaft.insert(2, (4.40, radius, radius))
            post("main-upper-posts", "wood", x, y, shaft)
            if y == ys[0]:
                finish_collar("main-upper-posts", 10)
                # Approximate the pale marks visible across the near face in
                # Commons 3309. No inference about their fastening or reverse.
                state = random.getstate()
                for j in (-1, 0, 1):
                    angle = j*pi/5
                    outward = Vector((sin(angle), -cos(angle), 0))
                    tangent = Vector((cos(angle), sin(angle), 0))
                    center = Vector((x, y, 4.43)) + outward*.169
                    rim = [center + tangent*(.014*cos(k*pi/3)) +
                           Vector((0, 0, .014*sin(k*pi/3))) for k in range(6)]
                    mesh("front-collar-marks", "lime", rim, [tuple(range(6))])
                random.setstate(state)
            if y in (ys[0], ys[-1]):
                bracket("main-double-brackets", x, y, 4.54, -1 if y < 0 else 1, 1, 2, fitted=True)
            if x in (xs[0], xs[-1]):
                bracket("main-double-brackets", x, y, 4.54, -1 if x < 0 else 1, 0, 2,
                        shared_cap=y in (ys[0], ys[-1]), fitted=True)
    # Wider red beams cover the top faces of all four green beams.
    for y in (ys[0], ys[-1]):
        box("main-frame", "jade", (0, y, 4.78), (11.68, 0.35, 0.40), buried_top=True)
        box("main-frame", "wood", (0, y, 5.02), (12.18, 0.36, 0.15))
        # Views 3309 and 3311 show 18 front uprights including corners.
        # Keep the unseen rear spacing and all subsequent material variation.
        rail("main-rails", (-5.92, y*1.082), (5.92, y*1.082), 2.42,
             intervals=17 if y < 0 else 20, fitted=True)
        if y < 0:
            for _ in range(3 * (4+1+6+1)):
                random.random()
    for x in (xs[0], xs[-1]):
        box("main-frame", "jade", (x, 0, 4.78), (0.35, 7.60, 0.40), buried_top=True)
        box("main-frame", "wood", (x, 0, 5.02), (0.36, 8.05, 0.15))
    # Commons 3309, opposite the wing. Carry the shoes down the red
    # fascia, meeting the two long rails at their actual cap centers.
    edge = ys[-1]*1.082
    rail("main-rails", (5.92, -edge), (5.92, edge), 2.42, shared_caps=True, fitted=True)
    state = random.getstate()
    box("main-deck", "wood", (5.94, 0, 2.24), (.19, 7.69, .29))
    random.setstate(state)
    # Commons 3311 shows three caps leading to the shared front corner.
    rail("main-rails", (-5.92, -1.07), (-5.92, -edge), 2.42,
         intervals=3, shared_end=True, fitted=True)
    # The red return board meets the front fascia and stops at the opening.
    box("main-deck", "wood", (-5.94, -2.4175, 2.24), (.19, 2.855, .29))
    for _ in range(2 * (4+1+6+1) - 1):  # Two fewer posts, one extra board.
        random.random()
    # Infer the rear board from the visible front return in 3311.
    # Retain the unverified rear spacing and the long rail's corner post.
    rail("main-rails", (-5.92, 1.07), (-5.92, edge), 2.42,
         intervals=5, shared_end=True, fitted=True)
    state = random.getstate()
    box("main-deck", "wood", (-5.94, 2.4175, 2.24), (.19, 2.855, .29))
    random.setstate(state)
    deck("main-deck", -6.01, 6.01, 4.02, 2.42)
    front_plaque()
    state = random.getstate()
    # The upper green member spans the projecting seats in views 3309 and
    # 3311. Join its returns at mitres without hidden end caps.
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    section = [(0.33, 4.95), (0.63, 4.95), (0.63, 5.17), (0.33, 5.17)]
    frame = [(sx*(xs[-1]+d), sy*(ys[-1]+d), z)
             for sx, sy in corners for d, z in section]
    faces = []
    for i in range(4):
        current, following = 4*i, 4*((i+1) % 4)
        for j in range(4):
            k = (j+1) % 4
            faces.append((current+j, current+k, following+k, following+j))
    mesh("main-frame", "jade", frame, faces)
    random.setstate(state)
    floor_frame(xs)
    # Survey p. 228, supports 18, 17 and 15 stop under the floor.
    for x in xs[1:-1]:
        lower_support(x, 0)
    random.setstate(state)

    edge_x, edge_y = 7.17, 5.16
    gable_x, gable_depth = 4.20, 2.27
    edge_z, break_z, ridge_z = 5.22, 6.21, 8.10
    division = 0.5

    def lower_height(t):
        return edge_z+(break_z-edge_z)*t**1.65

    def long_slope(u, t, side):
        if t <= division:
            s = t/division
            return (u*(edge_x+(gable_x-edge_x)*s),
                    side*(edge_y+(gable_depth-edge_y)*s),
                    lower_height(s)+u**8*(0.46-0.29*s))
        s = (t-division)/(1-division)
        # Blend the corner lift at the hip break into a broad sag at the ridge.
        hip_lift = 0.17*u**8
        ridge_offset = 0.46*u**2 - 0.23
        return (u*gable_x, side*gable_depth*(1-s),
                break_z+(ridge_z-break_z)*(0.22*s+0.78*s**1.55)
                + (1-s)*hip_lift + s*ridge_offset)

    def end_hip(u, t, side):
        return (side*(edge_x+(gable_x-edge_x)*t),
                u*(edge_y+(gable_depth-edge_y)*t),
                lower_height(t)+u**8*(0.46-0.29*t))

    for side in (-1, 1):
        roof_face("main-hip-and-gable-roof", lambda u, t: long_slope(u, t, side), edge_x*2,
                  double_eave=True, fitted=True)
        roof_face("main-hip-and-gable-roof", lambda u, t: end_hip(u, t, side), edge_y*2,
                  double_eave=True, hip=True, fitted=True)
        rim = [long_slope(side, i/12, -1) for i in range(6, 13)]
        rim += [long_slope(side, i/12, 1) for i in range(11, 5, -1)]
        gable = rim + [end_hip(i/8, 1, side) for i in range(7, -8, -1)]
        gable_finish(side, rim, gable)
        for long_side in (-1, 1):
            # Keep the hip break and all roof course junctions.
            samples = [i/24 for i in range(25) if i % 2 == 0 or i in (1, 11, 13, 23)]
            tube("main-hip-and-gable-roof", "ridge",
                 [long_slope(side, t, long_side) for t in samples], 0.092)

    # Front oblique 3309 shows a pale bed, thin dark courses and a cap.
    # Mirror the estimated stepped profile about the existing ridge line.
    profile = [(.085, -.115), (.088, .033), (.154, .044), (.123, .076),
               (.154, .085), (.123, .117), (.166, .128), (.132, .177)]
    section = profile + [(-y, z) for y, z in reversed(profile)]
    centers = [long_slope(i/8, 1, 1) for i in range(-8, 9)]
    vertices = [(x, y, h+z) for x, _, h in centers for y, z in section]
    faces = ring_faces(len(section), len(centers))
    group = "main-hip-and-gable-roof"
    bands = ["lime", "brick", "tile", "brick", "tile", "brick", "ridge"]
    colors = bands + ["ridge"] + bands[::-1] + ["lime"]
    mesh(group, "ridge", vertices, faces)
    # Keep the section welded across color changes for consistent normals.
    face_colors = parts[group][2]
    face_colors[-len(faces)+1:-1] = [PALETTE[c]+(1,) for c in colors] * (len(centers)-1)


# Estimated shoulders around each pier in plan order (survey p. 228).
# Front stones 2 and 3 extend inward. The back row has different long axes.
WING_FOOTINGS = {
    1: [(-30,-25), (32,-25), (32,31), (22,37), (-30,26)],
    2: [(-28,-30), (14,-30), (43,-12), (46,10), (22,54), (-8,61), (-28,48)],
    3: [(-27,-26), (38,-23), (43,-9), (32,10), (35,42), (12,48), (-27,39)],
    4: [(-41,-16), (-18,-32), (25,-31), (32,30), (22,40), (-25,35)],
    22: [(-29,-32), (18,-35), (29,-26), (28,40), (-23,39), (-30,22)],
    23: [(-32,-36), (17,-52), (33,-12), (35,20), (23,34), (-31,32), (-26,-12)],
    24: [(-28,-27), (18,-25), (35,-15), (37,21), (20,37), (-27,33)],
    25: [(-26,-50), (18,-42), (25,-25), (28,25), (14,34), (-27,30)],
}


def wing_support(x, y, bearing, number):
    group = "wing-posts-and-piers"
    outline = WING_FOOTINGS[number]
    # A fixed set of relief samples keeps the timber palette stable across edits.
    relief = [random.uniform(0.98, 1.02) for _ in range(8)]
    seat = 0.32 if number in (2, 23) else 0.29
    points = [(x+dx*scale*r, y+dy*scale*r, z)
              for z, scale in ((0.17, 0.0109), (seat, 0.01))
              for (dx, dy), r in zip(outline, relief)]
    mesh(group, "stone", points, ring_faces(len(outline), 2)[1:], 0.14)
    # Square stone under octagonal wood. The buried bottom needs no cap.
    points = [(x+sx*w, y+sy*w, z)
              for z, w in ((seat-0.01, 0.22), (bearing, 0.19))
              for sx, sy in ((-1,-1), (1,-1), (1,1), (-1,1))]
    mesh(group, "stone", points, ring_faces(4, 2)[1:], 0.14)


def entrance_stair(landing):
    # Survey p. 230 and Commons 3311 show three stone courses, then an
    # open timber flight. The landing itself forms the last tread.
    group = "wing-stairs"
    back = -12.66
    rise = (landing-0.19)/5
    # In 3311 the visible top stone flares past the course underneath.
    # Estimate the opposite shoulder by reflection.
    for i, (foot, crown) in enumerate(((1.55, 1.55), (1.49, 1.49), (1.49, 1.61))):
        front = -13.24 + i*0.20
        base = 0.19 + i*rise
        points = [(x, y, z) for z, width in ((base, foot), (base+rise, crown))
                  for x, y in ((front, -width/2), (back, -width/2),
                               (back, width/2), (front, width/2))]
        mesh(group, "stone", points, ring_faces(4, 2)[1:], 0.09)

    # The lower ends bed into the top stone. The upper ends seat in the
    # landing edge. Leave daylight behind and below the intermediate tread.
    sill = 0.19+3*rise
    for side in (-1, 1):
        points = [(x, side*0.59+dy, top+dz) for dz in (-0.24, 0)
                  for x, top, dy in ((-12.82, sill, -0.045),
                                     (-12.13, landing, -0.045),
                                     (-12.13, landing, 0.045),
                                     (-12.82, sill, 0.045))]
        faces = ring_faces(4, 2)
        mesh(group, "wood", points, [faces[i] for i in (0, 1, 2, 3, 5)])
    top = (sill+landing)/2
    points = [(x, y, z) for z in (top-0.065, top)
              for x, y in ((-12.46, -0.56), (-12.24, -0.56),
                           (-12.24, 0.56), (-12.46, 0.56))]
    state = random.getstate()
    faces = ring_faces(4, 2)
    mesh(group, "deck", points, [faces[i] for i in (0, 2, 4, 5)])
    random.setstate(state)  # Keep subsequent timber tints stable.


def stair_verge(slope):
    """Exposed entrance gable in 3311. Sections and tile pitch are estimates."""
    group = "wing-gabled-roof"
    # Keep the ridge joint continuous. Follow the six courses of the roof skin.
    curve = [slope(-1, 1-abs(i)/6, -1 if i < 0 else 1) for i in range(-6, 7)]
    for color, outer, bottom, top in (("wood", -.055, -.32, -.045),
                                      ("tile", -.083, -.085, .04)):
        vertices = [(x+dx, y, z+dz) for x, y, z in curve
                    for dx, dz in ((outer, bottom), (.105, bottom), (.105, top), (outer, top))]
        mesh(group, color, vertices, ring_faces(4, len(curve)))
    # Pale round tile faces stand proud of the dark bedding.
    for side in (-1, 1):
        for i in range(9):
            x, y, z = slope(-1, (i+.5)/9, side)
            vertices = [(x+dx, y+r*cos(j*pi/4), z+r*sin(j*pi/4))
                        for dx, r in ((-.125, .073), (-.035, .086))
                        for j in range(8)]
            mesh(group, "tile", vertices, ring_faces(8, 2)[1:-1], smooth=True)
            mesh(group, "lime", vertices[:8], [tuple(reversed(range(8)))], .12)


def entrance_normals():
    for j in (7, 9, 11, 13):
        yield Vector((cos(j*pi/8), sin(j*pi/8), 0))


def build_wing():
    from pavilion_site import WEST_APRON_DROP

    # Survey p. 228, pairs 1/25 through 4/22 stand clear of the main posts.
    # KHS plan and inspection p. 228 agree on a wider middle bay.
    # Fit the approximate 53:60:53 proportions to the existing 5.40 m run.
    xs = [-11.96, -10.23, -8.29, -6.56]
    lower, upper, main = 1.28, 1.64, 2.42
    platform(-13.39, -6.21, -1.73, 1.73, 0.19, skirt=WEST_APRON_DROP)
    for i, x in enumerate(xs):
        for y, number in ((-1.08, i+1), (1.08, 25-i)):
            # In 3311, timber occupies about two fifths of the clear
            # height under the upper fascia. Mirror the visible row.
            bearing = .81 if i == 0 else .90
            wing_support(x, y, bearing, number)
            # Commons 3311. The upper 10 mm of the band meets the capital.
            # Reuse this last ring so there is no coincident outer cylinder.
            group = "wing-posts-and-piers"
            sides = 8
            post(group, "wood", x, y,
                 [(bearing-.01, 0.14, 0.14),
                  (3.38, 0.122, 0.122), (3.45, 0.124, 0.124)], sides)
            finish_collar(group, sides)
            bracket("wing-single-brackets", x, y, 3.52, -1 if y < 0 else 1, 1, 1, wing=True)
    # Only the exposed arc of the near entrance collar is legible in 3311.
    state = random.getstate()
    for normal in entrance_normals():
        center = Vector((xs[0], -1.08, 3.41)) + normal*.115
        tangent = Vector((-normal.y, normal.x, 0))*.012
        up = Vector((0, 0, .012))
        mesh("entry-marks", "lime", [center+tangent, center+up, center-tangent, center-up],
             [(0, 1, 2, 3)])
    random.setstate(state)
    # The outer rail steps once. Its fascia runs past the inner treads.
    for start, end, level, next_level, count, intervals in (
        (-12.14, xs[1], lower, upper, 2, 3),
        (xs[1], -6.01, upper, main, 4, 6),
    ):
        landing_end = end-0.26*count
        deck("wing-landings", start, landing_end, 1.28, level, fascia_end=end, entry=level == lower)
        for step in range(count):
            top = level+(next_level-level)*(step+1)/count
            x = landing_end+0.26*(step+0.5)
            # Leave clearance inside the posts at +/-1.08 m (plan p. 228).
            box("wing-stairs", "deck", (x, 0, (top+level)/2),
                (0.26, 1.82, top-level), buried_back=step+1 < count, buried_bottom=True)
        # In views 3309 and 3311 three low caps lead into the first tall
        # upright. The rail starts inboard of the entrance column.
        rail_start = start+0.36 if level == lower else start
        for y in (-1.22, 1.22):
            rail("wing-rails", (rail_start, y), (end, y), level, intervals,
                 shared_end=level == lower, fitted=True)
    entrance_stair(lower)
    for y in (-1.08, 1.08):
        box("wing-frame", "jade", (-8.87, y, 3.73), (6.79, 0.27, 0.31), buried_top=True)
        # In 3311 the side purlins project under the stair-end verge.
        # Seat the open rafter heels without moving the main roof junction.
        verge, junction = -12.70, -5.475
        box("wing-frame", "jade", ((verge+junction)/2, y, 3.93),
            (junction-verge, 0.32, 0.15))

    # The stair-end view shows squared projecting timbers under the eaves.
    state = random.getstate()
    for y in (-1.43, 1.43):
        box("wing-frame", "jade", (-9.04, y, 3.74), (6.80, 0.18, 0.14))
    # In 3311 a round end projects above the squared ridge support,
    # just below the stair verge. Preserve the inner end at -5.64.
    nose = -12.70
    box("wing-frame", "trim", ((nose-5.64)/2, 0, 5.00), (-5.64-nose, 0.23, 0.19))
    end = [(x, .104*cos(i*pi/4), 5.024+.104*sin(i*pi/4))
           for x in (-12.79, -12.48) for i in range(8)]
    faces = ring_faces(8, 2)
    mesh("wing-frame", "jade", end, faces[1:-1], smooth=True)
    mesh("wing-frame", "ridge", end, [faces[0], faces[-1]])
    random.setstate(state)

    def slope(u, t, side):
        x = -9.05+3.72*u
        z = 4.03+1.21*(0.26*t+0.74*t**1.6)+0.21*u**8
        return x, side*1.94*(1-t), z

    for side in (-1, 1):
        roof_face("wing-gabled-roof", lambda u, t: slope(u, t, side), 7.44, fitted=True)
        # Match the six tile courses on the inner rake, retaining both ends.
        tube("wing-gabled-roof", "wood", [slope(1, i/6, side) for i in range(7)], 0.09)
    stair_verge(slope)
    # The exposed stair apex has a pale bed below a raised dark end tile
    # (survey p. 230 and view 3311). Leave the inner tie untouched.
    x, _, z = slope(-1, 1, 1)
    group = "wing-gabled-roof"
    for color, rings in (
        ("lime", [(-.112, .065, .113, .060), (.18, .005, .095, .048)]),
        ("tile", [(-.145, .204, .104, .114), (-.045, .187, .104, .103),
                  (.27, -.006, .086, .064)]),
    ):
        vertices = [(x+dx, ry*cos(i*pi/4), z+dz+rz*sin(i*pi/4))
                    for dx, dz, ry, rz in rings for i in range(8)]
        faces = ring_faces(8, len(rings))
        mesh(group, color, vertices, faces[1:-1], smooth=True)
        mesh(group, color, vertices, [faces[0], faces[-1]])

    # View 3311 shows a light bed continuing along the wing under a dark cap.
    # Concentrate sections at the lifted ends of the eighth-power curve.
    stations = [i/12 for i in (-12, -11, -10, -9, -6, 0, 6, 9, 10, 11, 12)]
    section = [(-.096, -.06), (.096, -.06), (.096, .056), (.121, .056),
               (.121, .083), (.064, .135), (-.064, .135), (-.121, .083),
               (-.121, .056), (-.096, .056)]
    centers = [slope(u, 1, 1) for u in stations]
    for j in range(len(section)):
        edge = (section[j], section[(j+1) % len(section)])
        strip = [(x, y, z+dz) for x, _, z in centers for y, dz in edge]
        faces = [(i, i+1, i+3, i+2) for i in range(0, len(strip)-2, 2)]
        mesh(group, "lime" if j in (1, 9) else "tile", strip, faces)
    for x, _, z in (centers[0], centers[-1]):
        for color, outline in (("lime", section[:3]+section[-1:]), ("tile", section[3:9])):
            cap = [(x, y, z+dz) for y, dz in outline]
            face = tuple(range(len(cap)))
            mesh(group, color, cap, [face if x > -9.05 else face[::-1]])


def export():
    from pavilion_site import publish_pavilion

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    build_main()
    build_wing()

    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])

    bpy.ops.object.select_all(action="DESELECT")
    for group, (vertices, faces, face_colors, shading) in parts.items():
        data = bpy.data.meshes.new(group)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(group, data)
        scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color, smooth in zip(data.polygons, face_colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = color
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    # Consistent outward winding for mirrored roof patches and bracket ends.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    # Recalculation can flip isolated lettering and field faces arbitrarily.
    plaque = bpy.data.objects["front-plaque"].data
    for face in plaque.polygons:
        if face.normal.y > 0.99 and face.center.y < -3.98:
            face.flip()
    plaque.update()
    marks = bpy.data.objects["front-collar-marks"].data
    for face in marks.polygons:
        if face.normal.y > 0:
            face.flip()
    marks.update()
    entry = bpy.data.objects["entry-marks"].data
    for face in entry.polygons:
        if face.normal.dot(face.center - Vector((-11.96, -1.08, 3.41))) < 0:
            face.flip()
    entry.update()
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = ASSET
    obj.data.name = ASSET
    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ASSET}.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False, export_attributes=False)
        publish_pavilion(raw, "-noq", "-kn", "-km", "-ke")


def review(before=False):
    """Before compares the previous undecorated entrance collar."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT / f"{ASSET}.glb"))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    for axis, outer, mids in ((1, 4.26, (-4.235, -1.31, 1.31, 4.235)),
                              (0, 6.28, (-2.725, -0.76, 2.27))):
        for side in (-1, 1):
            for mid in mids:
                for inset in (0.05, 0.15, 0.25):
                    origin = Vector((mid, mid, 4.92))
                    origin[axis] = side*(outer-inset)
                    hit, point, *_ = scene.ray_cast(graph, origin, (0, 0, 1), distance=0.035)
                    on_beam = hit and abs(point.z-4.95) < .001
                    assert on_beam, (origin, point)
    print("42 outer beam probes passed", flush=True)
    for side in (-1, 1):
        for i in range(9):
            t = (i+.5)/9
            y = side*1.94*(1-t)
            z = 4.24+1.21*(.26*t+.74*t**1.6)
            for drop, face_x in ((0, -12.895), (.23, -12.825)):
                hit, point, *_ = scene.ray_cast(graph, (-13, y, z-drop), (1, 0, 0), distance=.20)
                assert hit and abs(point.x-face_x) < .001, (y, drop, point)
    print("36 stair verge probes passed", flush=True)
    for z, x in ((5.515, -12.882), (5.61, -12.915), (5.69, -12.915)):
        for y in (-.04, 0, .04):
            hit, point, *_ = scene.ray_cast(graph, (-13, y, z), (1, 0, 0), distance=.15)
            assert hit, (y, z, point)
            if hit:
                assert abs(point.x-x) < .001, (y, z, point)
    print("9 ridge end probes passed", flush=True)
    # Probe each shoe close to the fascia bottom, plus the clear timber
    # between shoes. Blender Y is the negative of glTF Z.
    transition = -10.23
    for start, end, level, count, posts in ((-11.78, transition, 1.28, 3, 3),
                                            (transition, -6.01, 1.64, 6, 7)):
        for side in (-1, 1):
            for i in range(posts):
                x = start+(end-start)*i/count
                for drop in (.20, .30):
                    hit, pt, *_ = scene.ray_cast(graph, (x, side*1.5, level-drop),
                                                (0, -side, 0), distance=.18)
                    assert hit, (x, side, drop, pt)
                    if hit:
                        expected = 1.347+.035*(.325-drop)/.455
                        assert abs(abs(pt.y)-expected) < .001, (x, pt, expected)
                if i < count:
                    mid = x+(end-start)/count/2
                    hit, pt, *_ = scene.ray_cast(graph, (mid, side*1.5, level-.25),
                                                (0, -side, 0), distance=.22)
                    assert hit and abs(abs(pt.y)-1.295) < .001, (mid, pt)
    print("40 wing shoe and 18 fascia probes passed", flush=True)
    # Front and back long rails. Sample the flare and lower tip separately.
    for side in (-1, 1):
        intervals = 20 if side > 0 else 17
        pitch = 11.84/intervals
        for i in range(intervals+1):
            x = -5.92 + pitch*i
            for drop in (.09, .28):
                hit, pt, *_ = scene.ray_cast(graph, (x, side*4.2, 2.42-drop),
                                             (0, -side, 0), distance=.19)
                face = 4.03366 + .092*(.325-drop)/.455
                assert hit and abs(abs(pt.y)-face) < .001, (x, drop, pt, face)
            if i < intervals:
                hit, pt, *_ = scene.ray_cast(graph, (x+pitch/2, side*4.2, 2.22),
                                             (0, -side, 0), distance=.19)
                assert hit and abs(abs(pt.y)-4.035) < .001, (x, pt)
    # Independently count contiguous stems above the base strip.
    for side, expected in ((-1, 18), (1, 21)):
        runs = 0
        inside = False
        for i in range(2401):
            hit, *_ = scene.ray_cast(graph, (-6+i*.005, side*4.2, 2.75),
                                     (0, -side, 0), distance=.36)
            runs += int(hit and not inside)
            inside = hit
        assert runs == expected, (side, runs)
    print("18 front and 21 rear uprights, main shoes and fascia passed", flush=True)
    # Scan the return from the wing, stopping short of the main columns.
    stems = 0
    inside = False
    for i in range(621):
        hit, *_ = scene.ray_cast(graph, (-6.25, -4.05+i*.005, 2.75),
                                 (1, 0, 0), distance=.38)
        stems += int(hit and not inside)
        inside = hit
    assert stems == 4, stems
    for i in range(3):
        for offset in (0, .5):
            y = -1.07 - (3.63*1.082-1.07)*(i+offset)/3
            hit, pt, *_ = scene.ray_cast(graph, (-6.25, y, 2.22), (1, 0, 0), distance=.40)
            expected = -6.035 if offset else -(5.92+.061+.045+.092*.125/.455)
            assert hit and abs(pt.x-expected) < .001, (y, pt, expected)
    print(f"{stems} return stems, six fascia and shoe probes passed", flush=True)

    # Scan across each side from inside the hall, avoiding the outer rail.
    rows = (-3.63, -1.452, 1.452, 3.63)
    for side in (-1, 1):
        for z in (1.14, 3.32):
            centers = []
            start = None
            for i in range(1601):
                y = -4+i*.005
                hit, *_ = scene.ray_cast(graph, (side*5, y, z), (side, 0, 0), distance=.89)
                if hit and start is None:
                    start = y
                elif not hit and start is not None:
                    centers.append((start+y-.005)/2)
                    start = None
            assert len(centers) == 4 and all(abs(a-b) < .004 for a,b in zip(centers, rows)), centers
            print("Post centers", side, z, centers, flush=True)
        for y in rows[1:3]:
            for dy in (-.14, 0, .14):
                hit, *_ = scene.ray_cast(graph, (side*6.42, y+dy, 4.86),
                                         (-side, 0, 0), distance=.21)
                assert hit == (dy == 0), (side, y, dy)
    for y in (-1.07, 0, 1.07):
        hit, *_ = scene.ray_cast(graph, (-6.1, y, 3.32), (1, 0, 0), distance=.9)
        assert not hit, (y, hit)
    print("Side posts, bracket arms and stair opening passed", flush=True)
    # At five stations check the crown and the two projecting lips on each face.
    for i in (-6, -3, 0, 3, 6):
        x = 4.2*i/8
        base = 7.87+.46*(i/8)**2
        hit, pt, *_ = scene.ray_cast(graph, (x, 0, 9), (0, 0, -1))
        assert hit and abs(pt.z-base-.177) < .004, (x, pt)
        for side in (-1, 1):
            for dz, radius in ((.044, .154), (.076, .123), (.085, .154), (.117, .123), (.128, .166)):
                hit, pt, *_ = scene.ray_cast(graph, (x, side*.3, base+dz),
                                             (0, -side, 0), distance=.19)
                assert hit and abs(side*pt.y-radius) < .001, (x, dz, pt)
    print("Five crowns and 50 ridge profile probes passed", flush=True)
    for u in (-.75, -.5, 0, .5, .75):
        x, base = -9.05+3.72*u, 5.24+.21*u**8
        hit, pt, *_ = scene.ray_cast(graph, (x, 0, base+.16), (0, 0, -1))
        assert hit and abs(pt.z-base-.135) < .001, (x, pt, base)
        for side in (-1, 1):
            for dz, radius in ((.04, .096), (.07, .121)):
                hit, pt, *_ = scene.ray_cast(graph, (x, side*.25, base+dz), (0, -side, 0), distance=.2)
                matched = hit and abs(side*pt.y-radius) < .001
                assert matched, (x, dz, pt)
    print("Wing ridge checked at five crowns and 20 side points", flush=True)
    for y in (-.045, 0, .045):
        for z in (4.908, 4.912, 4.916):
            hit, pt, *_ = scene.ray_cast(graph, (-13, y, z), (1, 0, 0))
            assert hit and abs(pt.x-(-12.70)) < .001, (y, z, pt)
        for z in (5.035, 5.055, 5.075):
            hit, pt, *_ = scene.ray_cast(graph, (-13, y, z), (1, 0, 0), distance=.27)
            assert hit and abs(pt.x+12.79) < .001, (y, z, pt)
    print("18 stair ridge timber probes passed", flush=True)
    # Sample the distinctive long shoulders and the adjoining clear floor.
    for x, (dx, dy) in zip((-5.65, -2.82, 0, 2.82, 5.65),
                           ((0, .54), (.33, .49), (-.38, -.21), (.43, -.12), (.44, 0))):
        for offset in (-.02, 0, .02):
            for scale in (1, 1.65):
                hit, pt, *_ = scene.ray_cast(graph, (x+dx*scale+offset, -3.63+dy*scale, .46),
                                             (0, 0, -1), distance=.16)
                assert hit == (scale == 1), (x, offset, scale, pt)
                if hit:
                    assert abs(pt.z-.35) < .001, pt
    print("30 front stone probes passed", flush=True)
    # Transverse sections through both flights. Test the walk and the
    # narrow strip between the tread and the inner face of each post.
    for end, count, base, rise in ((transition, 2, 1.28, .18), (-6.01, 4, 1.64, .195)):
        for i in range(count):
            x = end - .26*(count-i-.5)
            top = base + (i+1)*rise
            for y in (-.93, -.89, 0, .89, .93):
                hit, pt, *_ = scene.ray_cast(graph, (x, y, 2.8), (0, 0, -1))
                expected = top if abs(y) < .91 else base
                assert hit and abs(pt.z-expected) < .001, (x, y, pt, expected)
        for y in (-.8, 0, .8):
            hit, pt, *_ = scene.ray_cast(graph, (end+.09, y, 2.8), (0, 0, -1))
            assert hit and abs(pt.z-base-count*rise) < .001, (end, y, pt)
    print("36 stair and landing probes passed", flush=True)
    # Count distinct hexagonal cap rims independently of split normals.
    obj, = [o for o in scene.objects if o.type == "MESH"]
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    edge = 3.63*1.082
    for side in (-1, 1):
        rim = {(round(p.x, 5), round(p.y, 5)) for p in points
               if abs(p.z-2.98) < .0001 and abs(p.x-5.92) < .081
               and abs(p.y-side*edge) < .075}
        assert len(rim) == 6, rim
    for i in range(27):
        y = edge*(i/13-1)
        hit, pt, *_ = scene.ray_cast(graph, (6.2, y, 2.14), (-1, 0, 0), distance=.189)
        expected = 6.035 if i % 2 else 5.92+.061+.045+.092*.045/.455
        if i in (0, 26):
            expected = 5.92+.040+.045+.113*.045/.455
        assert hit and abs(pt.x-expected) < .001, (i, pt, expected)
    print("Two corner rims and 27 side shoe and fascia probes passed", flush=True)
    # The stair-side return shares the rear rail's terminal cap.
    rim = {(round(p.x, 5), round(p.y, 5)) for p in points
           if abs(p.z-2.98) < .0001 and abs(p.x+5.92) < .081 and abs(p.y-edge) < .075}
    assert len(rim) == 6, rim
    print("Rear stair corner rim positions", len(rim), flush=True)
    for i in range(10):
        y = 1.07 + (edge-1.07)*i/10
        hit, pt, *_ = scene.ray_cast(graph, (-6.2, y, 2.14), (1, 0, 0), distance=.189)
        depth = 6.035 if i % 2 else 5.92+.061+.045+.092*.045/.455
        assert hit and abs(pt.x+depth) < .001, (i, pt)
    print("Rear stair shoes and intervening fascia passed", flush=True)
    # Test the projecting centers and the dark gaps between them.
    for side in (-1, 1):
        for i in range(41):
            u = (i-20)/21
            x = -9.05+3.72*u
            z = 4.03+.21*u**8-.029
            hit, pt, *_ = scene.ray_cast(graph, (x, side*2.1, z), (0, -side, 0), distance=.19)
            reach = 1.94 if i % 2 else 1.974
            assert hit and abs(side*pt.y-reach) < .001, (side, i, pt)
    print("42 wing tile centers and 40 gaps passed", flush=True)
    # Bound the posts, piers and ties independently on the imported GLB.
    axes = (-11.96, transition, -8.29, -6.56)
    for y, z in ((-1.08, .60), (1.08, .60), (-1.08, 2.75), (1.08, 2.75),
                 (0, 3.815), (0, 4.42)):
        for x in axes:
            limits = []
            for sign in (-1, 1):
                hit, pt, *_ = scene.ray_cast(graph, (x+sign*.35, y, z),
                                             (-sign, 0, 0), distance=.34)
                assert hit, (x, y, z)
                limits.append(pt.x)
            assert abs(sum(limits)/2-x) < .001, (x, y, z, limits)
    print("24 wing centers checked at", axes, flush=True)
    # Check the ledge outside the timber, then the square stone and
    # octagonal shaft immediately either side of the joint.
    for x in axes:
        bearing = .81 if x == axes[0] else .90
        for side in (-1, 1):
            hit, pt, *_ = scene.ray_cast(graph, (x+.165, side*1.08, 1.30),
                                         (0, 0, -1), distance=.55)
            assert hit and abs(pt.z-bearing) < .001, (x, side, pt)
            for dz, radius in ((-.015, .19), (.015, .14)):
                hit, pt, *_ = scene.ray_cast(graph, (x+.32, side*1.08, bearing+dz),
                                             (-1, 0, 0), distance=.35)
                assert hit and abs(pt.x-x-radius) < .003, (x, side, pt)
    print("24 wing bearing probes passed", flush=True)
    # Commons 3311: the entrance post is visible below the low handrail.
    # Sample through the former apron, then across the inset landing.
    for side in (-1, 1):
        for x in (-12.01, -11.96, -11.91):
            for z in (1.04, 1.20):
                hit, pt, *_ = scene.ray_cast(graph, (x, side*1.55, z), (0, -side, 0))
                depth = abs(pt.y)
                assert hit and 1.19 < depth < 1.221, pt
        for x in (-12.06, -11.96, -11.88):
            for y in (.88, 1.25):
                hit, pt, *_ = scene.ray_cast(graph, (x, side*y, 1.5), (0, 0, -1))
                # Outside the boards the first surface is the stone shoulder.
                expected = 1.28 if y < 1 else .81
                assert hit and abs(pt.z-expected) < .001, (x, y, pt)
    print("12 entrance post and 12 landing edge samples passed", flush=True)
    # The tread enters each stringer by 15 mm. Check the board, the
    # sloping timber on either side and the clear space between them.
    for x in (-12.44, -12.36, -12.26):
        for y in (-.53, 0, .53):
            hit, pt, *_ = scene.ray_cast(graph, (x, y, 1.2), (0, 0, -1))
            assert hit and abs(pt.z-1.062) < .001, pt
            hit, pt, *_ = scene.ray_cast(graph, (x, y, .69), (0, 0, 1))
            assert hit and abs(pt.z-.997) < .001, pt
        for side in (-1, 1):
            hit, pt, *_ = scene.ray_cast(graph, (x, 0, .97), (0, side, 0))
            assert hit and abs(abs(pt.y)-.545) < .001, pt
            hit, pt, *_ = scene.ray_cast(graph, (x, side*.552, 1.3), (0, 0, -1))
            assert hit and abs(pt.z-(.844+.436*(x+12.82)/.69)) < .001, pt
    ends = {round(p.y, 3) for p in points if abs(p.z-.997) < .0001
            and -12.47 < p.x < -12.23 and abs(p.y) < .6}
    assert ends == {-.56, .56}, ends
    print("Tread ends, bearing and open riser passed", flush=True)
    for x, (dx, dy) in zip((-5.65, -2.82, 0, 2.82, 5.65),
                           ((.31,-.46), (-.42,-.40), (.08,-.43), (-.33,-.53), (0,-.54))):
        for offset in (-.02, 0, .02):
            for scale in (1, 1.6):
                hit, pt, *_ = scene.ray_cast(graph, (x+dx*scale+offset, 3.63+dy*scale, .46),
                                             (0, 0, -1), distance=.16)
                assert hit == (scale == 1), (x, offset, scale, pt)
                if hit:
                    assert abs(pt.z-.35) < .001, pt
    print("30 rear stone probes passed", flush=True)
    # Probe each inward projection and the adjacent clear strip.
    for x, y, dx, dy in ((-5.65,-1.452,.67,.13), (-5.65,1.452,.57,-.13),
                         (5.65,-1.452,-.56,0), (5.65,1.452,-.50,0)):
        for offset in (-.03, 0, .03):
            for scale in (1, 1.5):
                hit, pt, *_ = scene.ray_cast(graph, (x+dx*scale, y+dy+offset, .46),
                                             (0, 0, -1), distance=.16)
                assert hit == (scale == 1), (x, y, offset, scale, pt)
                if hit:
                    assert abs(pt.z-.35) < .001, pt
    print("24 side stone probes passed", flush=True)
    # Look up under each lip and across the open notch at the four corners.
    for sx in (-1, 1):
        for sy in (-1, 1):
            for axis in (0, 1):
                for cross in (-.08, 0, .08):
                    for reach, start, expected in ((.46, 4.59, 4.664375),
                                                   (.67, 4.80, 4.8525),
                                                   (.52, 4.76, 4.81431)):
                        dx, dy = (reach, cross) if axis == 0 else (cross, reach)
                        origin = (sx*(5.65+dx), sy*(3.63+dy), start)
                        hit, pt, *_ = scene.ray_cast(graph, origin, (0, 0, 1), distance=.095)
                        assert hit and abs(pt.z-expected) < .001, (origin, pt)
    print("72 corner arm probes passed", flush=True)
    for x in (-11.96, -10.23, -8.29, -6.56):
        for side in (-1, 1):
            # Check the packed vertex colors immediately across the band edge.
            for offset in (-.06, .06):
                for z in (3.375, 3.385, 3.435):
                    origin = (x+offset, side*1.4, z)
                    hit, pt, _, index, obj, _ = scene.ray_cast(
                        graph, origin, (0, -side, 0), distance=.3)
                    assert hit, origin
                    data = obj.data
                    colors = data.color_attributes.active_color
                    face = data.polygons[index]
                    for loop in face.loop_indices:
                        i = loop if colors.domain == "CORNER" else data.loops[loop].vertex_index
                        red = colors.data[i].color[0]
                        assert (red < .10) == (z > 3.38), (origin, red)
            for reach in (.22, .27, .32):
                origin = (x, side*(1.08+reach), 3.55)
                hit, pt, *_ = scene.ray_cast(graph, origin, (0, 0, 1), distance=.13)
                assert hit and abs(pt.z-(3.555+(reach-.18)*.11/.14)) < .001, (origin, pt)
    print("48 collar and 24 single wing arm probes passed", flush=True)
    # Probe the exposed cap shoulder outside the 43 mm handrail radius.
    for start, end, level, count, posts in ((-11.78, transition, 1.28, 3, 3),
                                            (transition, -6.01, 1.64, 6, 7)):
        for i in range(posts):
            x = start + (end-start)*i/count
            for side in (-1, 1):
                for offset in (-.055, .055):
                    hit, pt, *_ = scene.ray_cast(graph, (x, side*1.22+offset, level+.61),
                                                 (0, 0, -1), distance=.13)
                    assert hit and abs(pt.z-level-.505) < .001, (x, pt)
                hit, pt, *_ = scene.ray_cast(graph, (x+(.01 if i == 0 else -.01), side*1.22, level+.61),
                                             (0, 0, -1), distance=.05)
                assert hit and abs(pt.z-level-.583) < .001, (x, pt)
                if i == 0 or i == count:
                    sign = -1 if i == 0 else 1
                    for offset in (.075, .085):
                        hit, *_ = scene.ray_cast(graph, (x+sign*offset, side*1.22, level+.61),
                                                 (0, 0, -1), distance=.04)
                        assert hit == (offset < .08), (x, side, offset)
    print("12 wing handrail end probes passed", flush=True)
    print("40 wing cap shoulders and 20 handrail crowns passed", flush=True)
    # Check timber below, the band itself and its upper edge on the packed GLB.
    for x in (-5.65, -2.82, 0, 2.82, 5.65):
        for offset in (-.085, .085):
            for z in (4.395, 4.405, 4.455):
                origin = (x+offset, -3.95, z)
                hit, pt, _, index, obj, _ = scene.ray_cast(graph, origin, (0, 1, 0), distance=.21)
                assert hit and -3.81 < pt.y < -3.75, (origin, pt)
                data = obj.data
                colors = data.color_attributes.active_color
                for loop in data.polygons[index].loop_indices:
                    i = loop if colors.domain == "CORNER" else data.loops[loop].vertex_index
                    red = colors.data[i].color[0]
                    assert (red < .10) == (z > 4.40), (origin, red)
    print("30 main front collar probes passed", flush=True)
    for x in (-5.65, -2.82, 0, 2.82, 5.65):
        for j in (-1, 0, 1):
            normal = Vector((sin(j*pi/5), -cos(j*pi/5), 0))
            center = Vector((x, -3.63, 4.43))
            hit, pt, n, *_ = scene.ray_cast(graph, center+normal*.29, -normal, distance=.14)
            assert hit and n.dot(normal) > .99, (x, j, pt)
            assert abs((pt-center).length - .169) < .0005, pt
    print("15 front band relief probes passed", flush=True)
    # Commons 3311, post 1. Look toward the four visible octagon facets.
    for normal in entrance_normals():
        center = Vector((-11.96, -1.08, 3.41))
        for dz in (-.018, 0, .018):
            origin = center + normal*.2 + Vector((0, 0, dz))
            hit, pt, n, index, obj, _ = scene.ray_cast(graph, origin, -normal, distance=.11)
            assert hit, origin
            colors = obj.data.color_attributes.active_color
            face = obj.data.polygons[index]
            painted = not before and dz == 0
            for loop in face.loop_indices:
                i = loop if colors.domain == "CORNER" else obj.data.loops[loop].vertex_index
                assert (colors.data[i].color[0] > .5) == painted, (origin, pt)
            if painted:
                assert n.dot(normal) > .999 and abs((pt-center).length-.115) < .0001
    print("12 entrance collar probes passed", flush=True)
    if not before:
        # The west apron meets the falling terrain. Its exposed step still
        # rises from the old grade and the main plinth stays on its own datum.
        assert abs(min(p.z for p in points)+.38) < .001
        assert abs(max(p.z for p in points)-8.507) < .001
        for y in (-1.35, 0, 1.35):
            hit, pt, *_ = scene.ray_cast(graph, (-13.8, y, -.32), (1, 0, 0), distance=.9)
            assert hit and pt.x < -13.18, (y, pt)
        for y in (-.45, 0, .45):
            hit, pt, *_ = scene.ray_cast(graph, (-13.15, y, .7), (0, 0, -1), distance=.4)
            assert hit and abs(pt.z-.408) < .001, (y, pt)
        print("West apron, entry step and ridge height passed", flush=True)
    if "--check" in sys.argv:
        print("Geometry checks passed", flush=True)
        return
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    # Some Blender builds include Cycles but omit the CPU denoiser.
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (0.46, 0.55, 0.66)
    bpy.ops.object.light_add(type="SUN", rotation=(0.95, -0.38, 0.12))
    bpy.context.object.data.energy = 2.5
    bpy.context.object.data.angle = 0.15
    bpy.ops.object.light_add(type="AREA", location=(1, -9, 1.1))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((2, -4, 4.9))-fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = 1050
    fill.data.size = 7
    bpy.ops.object.light_add(type="AREA", location=(-15, -1.2, 3.4))
    detail = bpy.context.object
    detail.rotation_euler = (Vector((-12.7, 0, 5))-detail.location).to_track_quat("-Z", "Y").to_euler()
    detail.data.energy = 95
    detail.data.size = 2
    bpy.ops.object.light_add(type="POINT", location=(-7.9, .2, 3.44))
    bpy.context.object.data.energy = 65
    bpy.context.object.data.shadow_soft_size = .7
    scene.view_settings.exposure = 0.65
    scene.render.resolution_x, scene.render.resolution_y = 1040, 600
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("before" if before else "after", (-12.96, -2.08, 3.06), (-11.96, -1.08, 3.46), 66),
        ("front", (-3, -32, 1.7), (-3, 0, 4.1), 45),
        ("oblique", (-22, -26, 1.65), (-2.5, 0, 3.85), 44),
    ):
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target)-Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-entry-marks-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)
        if before:
            break


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    if "--before" in sys.argv:
        review(before=True)
    else:
        export()
        if "--review" in sys.argv or "--check" in sys.argv:
            review()
