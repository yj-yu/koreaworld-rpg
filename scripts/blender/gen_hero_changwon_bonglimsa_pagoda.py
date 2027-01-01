"""Reconstruct the relocated Bonglimsa pagoda from public reference views."""

import json
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "changwon-bonglimsa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
NECK_Z = 2.518  # Estimated joint below the rounded stone
HEIGHT = 2.70  # Academy of Korean Studies, E0054097
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Visual estimates: body foot, roof bearing foot, body span, eave span, corner rise.
STORIES = ((0.43, 0.94, 0.74, 1.08, 0.051),
           (1.24, 1.56, 0.60, 0.98, 0.043),
           (1.88, 2.100, 0.50, 0.785, 0.036))
CORBEL_COUNT = 4  # Korea Heritage Service and field close-ups
CORBEL_HEIGHT = 0.063
DOOR_DEPTH = 0.004  # Visual estimate from the Academy close-up
STEP = CORBEL_HEIGHT / CORBEL_COUNT
COLLAR_WIDTH = .32
# The pale bedding seam visible in the Academy crown view is about 23 mm
# tall above the model's nominal roof seat. Its height and color are estimates.
COLLAR_JOINT_TOP = 2.390
UPPER_BODY_JOINT_TOP = 1.904


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.smooth_faces = []

    def vertex(self, point, tone):
        p = Vector(point)
        shade = tone + 0.025 * noise.noise(p * 11) + 0.035 * noise.noise(p * 38)
        self.vertices.append(point)
        self.colors.append((shade * 1.08, shade, shade * 0.87, 1))

    def solid(self, rings, tone):
        start = len(self.vertices)
        count = len(rings[0])
        for ring in rings:
            for point in ring:
                self.vertex(point, tone)
        self.faces.append(tuple(reversed(range(start, start + count))))
        for row in range(len(rings) - 1):
            low = start + row * count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((low + i, low + j, low + count + j, low + count + i))
        end = len(self.vertices)
        self.faces.append(tuple(range(end - count, end)))

    def square(self, profile, tone, steps=18, straight_rings=0, edge_variation=0,
               lift_power=4):
        rings = []
        for index, (height, span, lift) in enumerate(profile):
            ring = []
            for i, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(i + 1) % 4]
                for j in range(steps):
                    t = j / steps
                    x = span * (ax + (bx - ax) * t) / 2
                    y = span * (ay + (by - ay) * t) / 2
                    edge = noise.noise(Vector((x * 13, y * 13, 1.9)))
                    variation = min(edge_variation, .001) if index < straight_rings else edge_variation
                    weather = edge * min(span * variation, height * variation)
                    z = height + lift * abs(2 * t - 1) ** lift_power + weather
                    ring.append((x, y, z))
            rings.append(ring)
        self.solid(rings, tone)

    def pale_joint(self, start, count):
        for index in range(start, start + count):
            red, green, blue, alpha = self.colors[index]
            self.colors[index] = (red * 1.24, green * 1.28, blue * 1.36, alpha)

    def finish(self):
        mesh = bpy.data.meshes.new("Granite courses")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for face_index in self.smooth_faces:
            mesh.polygons[face_index].use_smooth = True
        colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
        for attribute, color in zip(colors.data, self.colors):
            attribute.color = color
        stone = bpy.data.materials.new("Weathered granite")
        # All stone components are closed and wound outward.
        stone.use_backface_culling = True
        if stone.node_tree is None:
            stone.use_nodes = True
        nodes = stone.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.86
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        stone.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(stone)
        obj = bpy.data.objects.new(ID, mesh)
        bpy.context.collection.objects.link(obj)

def first_story(stone, foot, top, span):
    # AKS E0054097 documents a repair. KHS 1641380 shows a dark line
    # rising to the right. Estimate its visible portion in color only.
    shoulder = foot + .025
    steps = 8
    rings = []
    for row in range(6):
        ring = []
        for side, (ax, ay) in enumerate(CORNERS):
            bx, by = CORNERS[(side + 1) % 4]
            for j in range(steps):
                t = j / steps
                # Return to the initial height behind the stone without
                # extending the discoloration onto the unseen faces.
                u = (t, 1, 1 - t, 0)[side]
                mark = .689 + .162 * u + .006 * sin(5 * pi * u)
                z = (foot, shoulder, mark - .014, mark, mark + .012, top)[row]
                taper = .987 if row == 0 else 1 - .03 * (z - shoulder) / (top - shoulder)
                half = span * taper / 2
                ring.append((half * (ax + (bx - ax) * t), half * (ay + (by - ay) * t), z))
        rings.append(ring)
    start = len(stone.colors) + 3 * len(rings[0])
    stone.solid(rings, .31)
    for j, shade in enumerate((.82, .71, .76, .67, .74, .70, .84), 1):
        r, g, b, alpha = stone.colors[start + j]
        stone.colors[start + j] = (r * shade, g * shade, b * shade, alpha)


def second_story(stone, bottom, top, span):
    # A shallow incised rectangle, with a slightly eroded top edge. The
    # outward face is Blender -Y, which exports as glTF +Z.
    half = span / 2
    xs = (-half, -.193, -.187, -.177, -.171, -.09, 0,
          .09, .167, .173, .183, .189, half)
    # The Academy face-on photo puts the border at about half the body height.
    # AKS frontal rows 380 and 565 on the exposed 285 to 640 face.
    # The adjoining lintel follows the same course in the oblique view.
    center = (top - bottom) / 2
    offsets = (-.097, -.091, -.079, -.073, -.022, .068, .074, .086, .092)
    rows = (0, *(center + offset for offset in offsets), top - bottom)
    base = len(stone.vertices)
    vertical_cut = {2, 3, 9, 10}
    # The Academy and OhmyNews close-ups show a softer lower edge at the
    # left and center. Residual depths are estimates from appearance.
    lower_depth = {-.09: .001, 0: .0016, .09: .0028}
    for row, z in enumerate(rows):
        for col, x in enumerate(xs):
            cut = ((2 <= row <= 8 and col in vertical_cut)
                   or (row in {2, 3, 7, 8} and 2 <= col <= 10))
            depth = DOOR_DEPTH if cut else 0
            if row in {2, 3} and cut:
                depth = lower_depth.get(x, DOOR_DEPTH)
            wear = .004 if row in {6, 7, 8, 9} and col == 6 else 0
            stone.vertex((x, -half + depth, bottom + z - wear), .33)
    count = len(xs)
    for row in range(len(rows) - 1):
        for col in range(count - 1):
            i = base + row * count + col
            stone.faces.append((i, i + 1, i + 1 + count, i + count))

    # In the Academy oblique a second outline turns onto +X. Only the
    # lintel and jambs are clear. Fade the jambs without closing the bottom.
    left = [base + r * count for r in range(len(rows))]
    right = [i + count - 1 for i in left]
    side = []
    for row, z in enumerate(rows):
        edge = [right[row]]
        for y in (-.194, -.180, -.166, 0, .166, .180, .194, half):
            trace = (abs(y) == .180 and 3 <= row <= 8) or (
                abs(y) < .180 and row in (7, 8))
            depth = (.001 if row == 3 else .003) if trace else 0
            edge.append(len(stone.vertices))
            stone.vertex((half - depth, y, bottom + z), .33)
        if side:
            prev = side[-1]
            for j in range(len(edge) - 1):
                stone.faces.append((prev[j], prev[j + 1], edge[j + 1], edge[j]))
        side.append(edge)

    back = len(stone.vertices)
    stone.vertex((-half, half, bottom), .33)
    stone.vertex((-half, half, top), .33)
    stone.faces.extend((
        (back, back + 1, *(edge[-1] for edge in reversed(side))),
        (*reversed(side[0][1:]), *range(right[0], left[0] - 1, -1), back),
        (*range(left[-1], right[-1] + 1), *side[-1][1:], back + 1),
        (*left, back + 1, back),
    ))


def roof(stone, bottom, body, span, lift, seat, seat_span, story):
    middle_story = story == 1
    profile = []
    for course in range(CORBEL_COUNT):
        z = bottom + course * STEP
        width = body + .045 + course * (.110 / (CORBEL_COUNT - 1))
        profile.extend(((z, width - .009, 0), (z + .006, width, 0),
                        (z + STEP, width, 0)))
    eave = bottom + CORBEL_HEIGHT
    # The Academy close-up shows a rounded, deep middle eave nose.
    # Heights and setbacks within that profile are visual estimates.
    if middle_story:
        edge = ((.018, .94, .57), (.030, 1, 1),
                (.089, .991, .94), (.117, .922, .68))
    else:
        edge = ((.014, .89, .43), (.038, 1, 1),
                (.083, .984, .88), (.107, .91, .55))
    profile.extend((eave + z, span * width, lift * rise) for z, width, rise in edge)
    # The middle roof's diagonal hip stays raised above the two adjoining
    # slopes past the rounded rim in the Academy oblique.
    shoulder_lift = lift * (.95 if middle_story else .26)
    profile.extend(((eave + (seat - eave) * .58, span * .75, shoulder_lift),
                    (seat, seat_span, 0)))
    # Preserve the corner sweep while limiting repeated waviness along the eaves.
    samples_per_side = 15
    first_side = len(stone.faces) + 1
    first_vertex = len(stone.vertices)
    # The Academy oblique shows the middle rim sweeping up well before the corner.
    stone.square(profile, .26, steps=samples_per_side, straight_rings=3 * CORBEL_COUNT,
                 edge_variation=0.0015, lift_power=2 if middle_story else 4)
    # Blend the three bands between the four rim rings. Keep the
    # bearing steps and the adjoining roof slope separately shaded.
    ring_size = len(CORNERS) * samples_per_side
    if story == 0:
        # Two localized losses interrupt the lowest front rim in the school
        # approach. Their size and position along the face are visual estimates.
        for sample, loss in ((2, .010), (3, .032), (4, .018), (11, .012), (12, .024)):
            for ring, weight in enumerate((.55, 1, .55)):
                index = first_vertex + (3 * CORBEL_COUNT + ring) * ring_size + sample
                x, y, z = stone.vertices[index]
                stone.vertices[index] = (x, y + loss * weight, z + loss * weight * .38)
    rim_start = first_side + 3 * CORBEL_COUNT * ring_size
    stone.smooth_faces.extend(range(rim_start, rim_start + 3 * ring_size))
    if middle_story:
        slope_start = len(stone.colors) - 2 * ring_size
        # Concentrate the shoulder rise along the diagonal hip. Retain
        # the broader sweep in the rim rings below it.
        for sample in range(ring_size):
            index = slope_start + sample
            x, y, z = stone.vertices[index]
            edge = abs(2 * (sample % samples_per_side) / samples_per_side - 1)
            stone.vertices[index] = (x, y, z + shoulder_lift * (edge ** 4 - edge ** 2))
    # KHS school view: darker slopes above the two lower rims. The upper
    # slope looks pale. Factors are estimates, not measured reflectance.
    if story < 2:
        for index in range(len(stone.colors) - 2 * ring_size, len(stone.colors)):
            red, green, blue, alpha = stone.colors[index]
            stone.colors[index] = (.49 * red, .48 * green, .48 * blue, alpha)


def build():
    stone = Stonework()
    # Surviving low base and sloping single cap with two body seats.
    stone.square(((0, 1.42, 0), (.024, 1.48, 0), (.14, 1.47, 0),
                  (.164, 1.40, 0)), .275, steps=10)
    stone.square(((.157, 1.34, 0), (.204, 1.34, 0), (.287, 1.29, 0),
                  (.338, 1.00, 0), (.365, .85, 0), (.389, .85, 0),
                  (.390, .80, 0), (.435, .80, 0)), .30, steps=13)
    for index, (foot, bearing, body, span, lift) in enumerate(STORIES):
        if index == 1:
            second_story(stone, foot, bearing + .004, body)
        elif index == 2:
            # The Academy oblique shows a pale joint at the foot of the
            # third-story body on both visible faces. Its thickness is estimated.
            joint_start = len(stone.colors)
            body_steps = 9
            stone.square(((foot, body * .987, 0), (UPPER_BODY_JOINT_TOP, body, 0),
                          (UPPER_BODY_JOINT_TOP + .003, body, 0),
                          (bearing + .004, body * .97, 0)), .31, steps=body_steps)
            stone.pale_joint(joint_start, 2 * len(CORNERS) * body_steps)
        else:
            first_story(stone, foot, bearing + .004, body)
        if index == 0:
            # First-story corner pilasters flank the broken and repaired body.
            for sx, sy in CORNERS:
                center = body / 2 - .037
                # Carry the relief through the submillimeter variation of the soffit.
                stone.solid([[(sx * center + x * .040, sy * center + y * .040, z)
                              for x, y in CORNERS] for z in (foot, bearing + .001)], .34)
        seat = (STORIES[1][0] + .013, 1.893, 2.367)[index]
        # The upper roof meets the square collar directly at its crest.
        seat_span = .31 if index == 2 else body * .81
        roof(stone, bearing, body, span, lift, seat, seat_span, story=index)

    # Reserve two rings for the pale bedding seam by using fewer subdivisions
    # on the straight collar edges.
    collar_steps = 9
    joint_start = len(stone.colors)
    stone.square(((2.354, COLLAR_WIDTH, 0), (COLLAR_JOINT_TOP, COLLAR_WIDTH, 0),
                  (COLLAR_JOINT_TOP + .002, COLLAR_WIDTH, 0),
                  (2.440, COLLAR_WIDTH, 0), (2.446, .31, 0)),
                 .34, steps=collar_steps)
    stone.pale_joint(joint_start, 2 * len(CORNERS) * collar_steps)
    # Spend subdivisions on the curved stone instead of straight footing edges.
    # Retain the fuller upper shoulder visible in the low-angle crown photo.
    # Estimated 254 mm diameter above the neck from the two KHS rim ratios.
    crown = ((2.443, .128), (2.461, .123), (2.486, .118), (2.505, .108),
             (NECK_Z, .096), (2.540, .111), (2.566, .123), (2.596, .127),
             (2.623, .1265), (2.647, .122), (2.662, .113), (2.675, .100),
             (2.687, .080), (2.696, .050), (HEIGHT, .009))
    crown_segments = 30
    crown_start = len(stone.faces)
    stone.solid([[(r * cos(2 * pi * i / crown_segments),
                   r * sin(2 * pi * i / crown_segments), z)
                  for i in range(crown_segments)] for z, r in crown], .37)
    # Smooth the rounded finial sides while keeping the end caps and stone courses crisp.
    stone.smooth_faces.extend(range(crown_start + 1, len(stone.faces) - 1))
    stone.finish()


def check_stone_contacts(obj):
    """Check closed surfaces and a continuous stack on the imported GLB."""
    import bmesh
    from mathutils.bvhtree import BVHTree

    # Rejoin glTF shading splits only on a disposable inspection mesh.
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=1e-6)
    assert all(e.is_manifold and e.is_contiguous for e in mesh.edges), "Open or reversed edge"
    assert all(f.calc_area() > 0 for f in mesh.faces), "Collapsed triangle"
    # The beveled foot is widest above grade. Verify the actual contact
    # polygon separately so a pointed or hollow base cannot pass on bounds alone.
    ground = [f for f in mesh.faces if all(abs(v.co.z) < 1e-6 for v in f.verts)]
    contact_area = sum(f.calc_area() for f in ground)
    assert abs(contact_area - 1.42 ** 2) < .0001, ("Footing contact area", contact_area)
    for axis in (0, 1):
        edge = [v.co[axis] for f in ground for v in f.verts]
        assert abs(min(edge) + .71) < .001 and abs(max(edge) - .71) < .001
    print(f"Centered footing at grade: 1.42 m square, {contact_area:.4f} square meters")
    points = [v.co.copy() for v in mesh.verts]
    mesh.verts.index_update()
    unseen = set(mesh.faces)
    shells = {}
    while unseen:
        pending = [unseen.pop()]
        triangles = []
        while pending:
            face = pending.pop()
            triangles.append(tuple(v.index for v in face.verts))
            for edge in face.edges:
                for neighbor in edge.link_faces:
                    if neighbor in unseen:
                        unseen.remove(neighbor)
                        pending.append(neighbor)
        assert sum(points[a].dot(points[b].cross(points[c]))
                   for a, b, c in triangles) > 0, "Inward stone surface"
        shell = BVHTree.FromPolygons(points, triangles, all_triangles=True)
        shells[shell] = {index for triangle in triangles for index in triangle}
    mesh.free()
    # Footing, cap, four pilasters, three bodies, three roofs, collar and crown.
    assert len(shells) == 14, len(shells)
    # AKS E0054097 describes successive bodies and roofs. A path through
    # a pilaster could conceal a gap under the first body or its roof.
    stack, pilasters = [], []
    for shell in shells:
        bottom = shell.ray_cast((0, 0, -1), (0, 0, 1))[0]
        if bottom is None:
            pilasters.append(shell)
        else:
            top = shell.ray_cast((0, 0, HEIGHT + 1), (0, 0, -1))[0]
            stack.append((bottom.z, top.z, shell))
    stack.sort(key=lambda entry: entry[0])
    names = ("footing", "cap", "body 1", "roof 1", "body 2", "roof 2",
             "body 3", "roof 3", "collar", "crown")
    assert len(stack) == len(names) and len(pilasters) == 4, "Unexpected axial section"
    # Compare the entire roof outline with the nominal model dimensions.
    # The school photograph hides the ends of the lowest eave and cannot
    # constrain the rear overhangs. Check each side independently of the lens.
    for story, (_, bearing, body, span, _) in enumerate(STORIES, 1):
        roof_shell = stack[names.index(f"roof {story}")][2]
        vertices = [points[index] for index in shells[roof_shell]]
        for axis in (0, 1):
            low = min(v[axis] for v in vertices)
            high = max(v[axis] for v in vertices)
            assert max(abs(low + span / 2), abs(high - span / 2)) < .001, (
                "Roof extent", story, axis, low, high, span)
        print(f"Roof {story}: all four edges within 1 mm of half span {span / 2:g} m")
        # KHS describes four courses. A stepped side profile can still hide
        # a diagonal bevel in place of a flat underside at a corner.
        # Probe a 6 mm strip on each return from below the isolated roof.
        for sx, sy in CORNERS:
            for course in range(4):
                # First course starts over the body. Later courses start
                # outside the full width of the preceding support.
                inner = body / 2
                if course:
                    inner += (.045 + (course - 1) * .110 / 3) / 2
                expected = bearing + course * CORBEL_HEIGHT / 4
                for mm in (4, 7, 10):
                    radius = inner + mm / 1000
                    hit = roof_shell.ray_cast((sx * radius, sy * radius, 0), (0, 0, 1))[0]
                    assert hit and abs(hit.z - expected) < .001, (
                        "Missing horizontal corner return", story, sx, sy, course, mm, hit)
        print(f"Roof {story}: four horizontal ledges at each corner")
    for i, ((_, top, lower), (bottom, _, upper)) in enumerate(zip(stack, stack[1:])):
        assert top >= bottom and lower.overlap(upper), ("Open joint", names[i:i+2])
    assert all(p.overlap(stack[2][2]) for p in pilasters), "Detached first-story pilaster"
    # The school view shows a rounded crown seated on a square collar.
    # A centerline overlap alone allows a wedge of daylight at either rim.
    for name in ("collar", "crown"):
        index = names.index(name)
        lower, upper = stack[index - 1][2], stack[index][2]
        contacts = []
        for step in range(120):
            angle = 2 * pi * step / 120
            dx, dy = cos(angle), sin(angle)
            # Stay inside the 310 mm square roof seat and the inscribed
            # circle of the 30-sided crown foot. Both sizes are estimates.
            radius = .154 / max(abs(dx), abs(dy)) if name == "collar" else .126
            x, y = radius * dx, radius * dy
            top = lower.ray_cast((x, y, HEIGHT), (0, 0, -1))[0]
            bottom = upper.ray_cast((x, y, 0), (0, 0, 1))[0]
            assert top is not None and bottom is not None, ("missing seat", name, step)
            assert top.z >= bottom.z, ("open seat", name, step, top.z, bottom.z)
            contacts.append((top.z - bottom.z) * 1000)
        print(name, "perimeter overlap (mm):", min(contacts), max(contacts))
    # KHS 2113800260000 puts the door on the second story only. A horizontal
    # section through the first body can miss a stray lintel or sill. Follow
    # the taper above the foot bevel, including the colored repair line.
    first = stack[names.index("body 1")][2]
    worst = 0.0
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        for offset in (-.20, 0, .20):
            def depth(mm):
                origin = (dx - dy * offset, dy + dx * offset, mm / 1000)
                hit, _, _, distance = first.ray_cast(origin, (-dx, -dy, 0))
                assert hit is not None, ("missing first body", origin)
                return distance

            low, high = depth(460), depth(930)
            for mm in range(461, 930):
                expected = low + (high - low) * (mm - 460) / 470
                error = abs(depth(mm) - expected)
                assert error < .0005, ("first body groove", dx, dy, offset, mm, error)
                worst = max(worst, error)
    print("First body vertical profiles, maximum deviation (mm):", worst * 1000)
    # AKS E0054097 describes an incision in the second body stone. Isolate
    # that shell so separate applied trim cannot pass the scene silhouette test.
    body = stack[names.index("body 2")][2]
    for side, jambs, depth, sill in (
            ("front", (-.182, .178), DOOR_DEPTH, .0016),
            ("right", (-.180, .180), .003, 0)):
        direction = (0, 1, 0) if side == "front" else (-1, 0, 0)

        def distance(offset, height):
            origin = (offset, -1, height) if side == "front" else (1, offset, height)
            hit, _, _, d = body.ray_cast(origin, direction)
            assert hit is not None, ("missing second body", side, offset, height)
            return d

        plane = distance(0, 1.40)
        for offset, height, expected in (
                (jambs[0], 1.40, depth), (jambs[1], 1.40, depth),
                (0, 1.476, depth), (0, 1.315, sill)):
            recess = distance(offset, height) - plane
            assert abs(recess - expected) < .0003, ("second body incision", side, offset, height, recess)
        # AKS oblique, 2017-10-14: the top cut spans each pair of jambs.
        # A center sample alone would also pass two disconnected fragments.
        left, right = (round(x * 1000) for x in jambs)
        for mm in range(left, right + 1):
            x = mm / 1000
            recess = distance(x, 1.476) - distance(x, 1.510)
            assert abs(recess - depth) < .0003, ("broken lintel", side, mm, recess)
        print(f"{side} lintel: {right - left + 1} recessed samples between jambs")
    print("Verified both door outlines on the isolated second body", flush=True)
    def square_perimeter(radius):
        # Include each corner once and each side midpoint.
        for nx, ny in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            for step in range(120):
                t = radius * (step / 60 - 1)
                yield nx * radius - ny * t, ny * radius + nx * t

    # Sample 1 mm inside each square joint, including all four corners.
    def check_square_joint(label, lower, upper, span):
        overlaps = []
        for x, y in square_perimeter(span / 2 - .001):
            top = lower.ray_cast((x, y, HEIGHT), (0, 0, -1))[0]
            bottom = upper.ray_cast((x, y, 0), (0, 0, 1))[0]
            assert top is not None and bottom is not None, ("missing edge", label, x, y)
            assert top.z >= bottom.z, ("open joint", label, x, y)
            overlaps.append((top.z - bottom.z) * 1000)
        print(f"{label} overlap (mm):", min(overlaps), max(overlaps), flush=True)

    # The school view only partly exposes the surviving base. The estimated
    # cap footprint is narrower than the top of the footing.
    check_square_joint("Cap on footing", stack[0][2], stack[1][2], 1.34)
    for story, (_, _, span, _, _) in enumerate(STORIES, 1):
        index = names.index(f"body {story}")
        below, body, above = (entry[2] for entry in stack[index - 1:index + 2])
        foot_scale, head_scale = (1, 1) if story == 2 else (.987, .97)
        check_square_joint(f"Body {story} foot", below, body, span * foot_scale)
        check_square_joint(f"Body {story} head", body, above, span * head_scale)
    cap = stack[1][2]
    # The face scan stops short of both joints. Isolate each corner relief
    # so the overlapping first body cannot hide a gap at either end.
    roof = stack[3][2]
    remaining = pilasters.copy()
    for sx, sy in CORNERS:
        x, y = sx * .333, sy * .333
        origin = (x, y, .70)
        pillar = min(remaining, key=lambda p: p.find_nearest(origin)[3])
        remaining.remove(pillar)
        assert pillar.overlap(cap) and pillar.overlap(roof), ("detached corner", sx, sy)
        # Sample 1 mm inside the perimeter as well as the center. The
        # uneven soffit can clear a pilaster edge while touching its center.
        overlaps = []
        for dx in (-.039, 0, .039):
            for dy in (-.039, 0, .039):
                u, v = x + dx, y + dy
                foot = pillar.ray_cast((u, v, 0), (0, 0, 1))[0]
                head = pillar.ray_cast((u, v, 1), (0, 0, -1))[0]
                seat = cap.ray_cast((u, v, .70), (0, 0, -1))[0]
                soffit = roof.ray_cast((u, v, .70), (0, 0, 1))[0]
                assert all(p is not None for p in (foot, head, seat, soffit)), ("missing corner", u, v)
                gaps = (foot.z - seat.z, soffit.z - head.z)
                assert max(gaps) <= 1e-6, ("open pilaster joint", u, v, gaps)
                overlaps.append(tuple(-gap * 1000 for gap in gaps))
        print("Pilaster seat and roof overlap ranges (mm):", sx, sy,
              [(round(min(values), 3), round(max(values), 3)) for values in zip(*overlaps)])
    # AKS E0054097 places both raised seats on the single capstone.
    # Check the tread on the cap itself and its exposure beside the body.
    # A body or pilaster can cover the tread between a corner and midpoint.
    first_body = stack[2][2]
    for radius, height in ((.4125, .3895), (.385, .435)):
        for x, y in square_perimeter(radius):
            origin = (x, y, .5)
            point = cap.ray_cast(origin, (0, 0, -1))[0]
            assert point is not None and abs(point.z - height) < .001, (
                "capstone tread", x, y, point)
            for stone in (first_body, *pilasters):
                bottom = stone.ray_cast((x, y, 0), (0, 0, 1))[0]
                assert bottom is None, ("covered capstone tread", x, y, bottom)
    print("Verified both exposed capstone treads at 480 positions each", flush=True)
    print("Verified nine direct axial joints and four pilaster contacts", flush=True)


def check_repair_mark(mesh):
    """Check the visible front repair after glTF color conversion and shading splits."""
    colors = mesh.color_attributes.active_color
    assert colors and colors.domain in {"CORNER", "POINT"}, "Missing granite colors"
    columns = [set() for _ in range(7)]
    for loop in mesh.loops:
        x, y, z = mesh.vertices[loop.vertex_index].co
        if -.37 < y < -.35 and abs(x) < .29 and .65 < z < .90:
            # On the tapered face, x / -y stays constant along each column.
            column = round(4 * x / -y) + 3
            index = loop.index if colors.domain == "CORNER" else loop.vertex_index
            columns[column].add((z, y, colors.data[index].color[1], x))

    marks = []
    for column in columns:
        assert len(column) == 3, ("Missing repair or flanking samples", column)
        low, mark, high = sorted(column)
        assert mark[2] < min(low[2], high[2]), ("Lost repair contrast", column)
        t = (mark[0] - low[0]) / (high[0] - low[0])
        assert abs(mark[1] - (low[1] + t * (high[1] - low[1]))) < 1e-6, "Recessed repair"
        marks.append(Vector((mark[3], mark[1], mark[0])))
    heights = [v.z for v in marks]
    assert all(a < b for a, b in zip(heights, heights[1:])), heights
    print("Flush repair, first and last sample heights (m):", heights[0], heights[-1])
    return marks


def check_roof_tones(mesh):
    """Compare the school-facing shoulders and rims before scene lighting."""
    colors = mesh.color_attributes.active_color
    for story, (_, bearing, _, span, _) in enumerate(STORIES, 1):
        rim, shoulder = set(), set()
        for loop in mesh.loops:
            x, y, z = mesh.vertices[loop.vertex_index].co
            if abs(x) > .16 or not .08 < z - bearing < .24:
                continue
            index = loop.index if colors.domain == "CORNER" else loop.vertex_index
            sample = (x, y, z, colors.data[index].color[1])
            # Ignore duplicated vertices from shading splits and chipped corners.
            if abs(y + span / 2) < .003:
                rim.add(sample)
            elif abs(y + .75 * span / 2) < .003:
                shoulder.add(sample)
        assert rim and shoulder, ("Missing front roof samples", story)
        def mean_green(samples):
            return sum(point[3] for point in samples) / len(samples)
        ratio = mean_green(shoulder) / mean_green(rim)
        print("Front shoulder / rim green:", story, ratio)
        # KHS 1641380 shows dark lower slopes and a pale top slope.
        # The threshold separates the two modeled finishes only.
        assert (ratio < .75) == (story < 3), ("Roof tone", story, ratio)


def check_export_budget():
    # Blender may combine primitives on import. Count them in the delivered GLB.
    with ASSET.open("rb") as stream:
        stream.seek(12)
        length = int.from_bytes(stream.read(4), "little")
        assert stream.read(4) == b"JSON"
        doc = json.loads(stream.read(length))
    mesh, = doc["meshes"]
    primitive, = mesh["primitives"]
    assert not doc["materials"][primitive["material"]].get("doubleSided", False)
    assert primitive.get("mode", 4) == 4 and not doc.get("images")
    count = doc["accessors"][primitive["indices"]]["count"]
    size = ASSET.stat().st_size
    assert count % 3 == 0 and count // 3 <= 10_038, ("triangle budget", count)
    assert size <= 535_540, ("byte budget", size)
    print(f"Export: {size} bytes, {count // 3} triangles, one primitive, no images")


def review(render=True, night_only=False):
    from bpy_extras.object_utils import world_to_camera_view

    bpy.ops.wm.read_factory_settings(use_empty=True)
    check_export_budget()
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    stone, = (obj for obj in scene.objects if obj.type == "MESH")
    check_stone_contacts(stone)
    repair = [stone.matrix_world @ v for v in check_repair_mark(stone.data)]
    check_roof_tones(stone.data)
    coords = [stone.matrix_world @ v.co for v in stone.data.vertices]
    assert abs(min(v.z for v in coords)) < .001
    assert abs(max(v.z for v in coords) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(v[axis] for v in coords) + .74) < .001
        assert abs(max(v[axis] for v in coords) - .74) < .001

    graph = bpy.context.evaluated_depsgraph_get()
    probe_count = 0

    def probe(origin, direction):
        nonlocal probe_count
        probe_count += 1
        return scene.ray_cast(graph, origin, direction)

    hit, point, *_ = probe((0, 0, -1), (0, 0, 1))
    assert hit and abs(point.z) < .001, ("center of footing", point)

    def facade_hit(x, z):
        hit, point, *_ = probe((x, -4, z), (0, 1, 0))
        assert hit, (x, z)
        return point.y

    # AKS E0054097 describes two square seats cut into the capstone and
    # corner pilasters on the first body. The model dimensions are estimates.
    for z, half_width in ((.377, .425), (.410, .400)):
        # A front sample alone also passes for a circular or chamfered seat.
        for x, y in (*CORNERS, (0, -1), (1, 0), (0, 1), (-1, 0)):
            inward = Vector((-x, -y, 0)).normalized()
            hit, point, *_ = probe((x, y, z), inward)
            expected = Vector((x * half_width, y * half_width, z))
            assert hit and (point - expected).length < .001, ("body seat", expected, point)
    # AKS E0054097 describes four diagonal ridges on the sloping capstone.
    # Cross each ridge twice, below the overhanging roof. A flat cap or a
    # rounded mound can pass the square seat tests above.
    for sx, sy in CORNERS:
        crests = []
        for radius in (.54, .60):
            heights = []
            for offset in (-.025, 0, .025):
                origin = (sx * (radius + offset), sy * (radius - offset), .50)
                hit, point, *_ = probe(origin, (0, 0, -1))
                assert hit and .287 < point.z < .338, ("capstone", origin, point)
                heights.append(point.z)
            left, crest, right = heights
            assert min(crest - left, crest - right) > .007, ("capstone ridge", sx, sy, heights)
            crests.append(crest)
        assert crests[0] > crests[1], ("capstone outward fall", sx, sy, crests)

    # Each corner must stand proud of both adjacent panels after export.
    for nx, ny in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        normal = Vector((nx, ny, 0))
        tangent = Vector((-ny, nx, 0))
        center = Vector((nx, ny, .70))
        hit, panel, *_ = probe(center, -normal)
        assert hit, ("first-story panel", normal)
        # KHS 2113800260000 describes plain first-story panels between
        # the corner pilasters. Catch misplaced door jambs on any face.
        deviation = 0.0
        for mm in range(-280, 281):
            hit, sample, *_ = probe(center + (mm / 1000) * tangent, -normal)
            assert hit, ("missing first-story panel", normal, mm)
            deviation = max(deviation, abs((sample - panel).dot(normal)))
        assert deviation < .0005, ("first-story panel relief", normal, deviation)
        print("First-story panel max deviation (mm):", normal, deviation * 1000)
        # KHS describes a pilaster at each corner. A short patch at
        # mid-height would pass a single section. Follow both exposed
        # edges from just above the seat to just below the first roof.
        for mm in range(440, 931, 10):
            origin = Vector((nx, ny, mm / 1000))
            face = panel
            if mm != 700:
                hit, face, *_ = probe(origin, -normal)
                assert hit, ("first-story panel", normal, mm)
            for offset in (-.333, .333):
                hit, edge, *_ = probe(origin + offset * tangent, -normal)
                assert hit, ("missing pilaster", normal, offset, mm)
                relief = (edge - face).dot(normal)
                assert .002 < relief < .015, ("corner pilaster", normal, offset, mm, relief)
                if mm == 700:
                    assert .007 < relief < .010, ("mid-height relief", normal, offset, relief)

    # A projected outline can hide a shortened rear rim behind the front corners.
    # Check each side near its midpoint, away from the localized front losses.
    previous = [float("inf")] * 4
    for _, bearing, body, span, lift in STORIES:
        rim = [v for v in coords if bearing <= v.z < bearing + .25]
        reaches = [max(sign * v[axis] for v in rim if abs(v[1 - axis]) < .08)
                   for axis in (0, 1) for sign in (-1, 1)]
        for reach, below in zip(reaches, previous):
            assert reach < below and abs(reach - span / 2) < .003, (bearing, reaches)
        print("Rim spans X and Z (mm):", *(round(sum(pair) * 1000, 1)
                                          for pair in (reaches[:2], reaches[2:])))
        previous = reaches
        for course in range(CORBEL_COUNT):
            actual = facade_hit(0, bearing + (course + .5) * STEP + .003)
            assert abs(actual + (body + .045 + course * (.110 / (CORBEL_COUNT - 1))) / 2) < .003
        eave = bearing + CORBEL_HEIGHT
        assert abs(facade_hit(0, eave + .06) + span / 2) < .015
        assert facade_hit(span * .479, eave + .062 + lift * .77) < -span * .45

    # At the lower nose, both worn patches sit behind the intact front edge.
    lower_eave = STORIES[0][1] + CORBEL_HEIGHT
    intact_edge = facade_hit(0, lower_eave + .067)
    for x, setback in ((-.324, .019), (.324, .013)):
        loss = facade_hit(x, lower_eave + .067) - intact_edge
        assert loss > setback, (x, loss)

    # Count visible steps without deriving the expected count or sampling
    # positions from CORBEL_COUNT. The KHS description and AKS text disagree.
    # A 1 mm scan resolves the abrupt shoulders separately from the bevels.
    for story, (_, bearing, _, _, _) in enumerate(STORIES, 1):
        for nx, ny in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            normal = Vector((nx, ny, 0))
            profile = []
            for mm in range(round(CORBEL_HEIGHT * 1000)):
                z = bearing + (mm + .5) / 1000
                hit, point, *_ = probe((nx, ny, z), -normal)
                assert hit, ("missing roof support", story, normal, mm)
                profile.append(point.dot(normal))
            jumps = [i for i, (a, b) in enumerate(zip(profile, profile[1:]), 1)
                     if b - a > .010]
            assert len(jumps) == 3, ("expected four ledges", story, normal, jumps)
            # Counting jumps alone would accept a collapsed course or a
            # stepped profile that folds back into the stone on one side.
            # Allow one scan interval at the modeled quarter-height joints.
            for quarter, index in enumerate(jumps, 1):
                assert abs(index - quarter * len(profile) / 4) <= 1, (
                    "uneven ledge spacing", story, normal, jumps)
            assert all(b >= a - .0001 for a, b in zip(profile, profile[1:])), (
                "inward ledge step", story, normal)
            print(f"Roof {story} face {(nx, ny)} ledge transitions above bearing (mm):",
                  jumps, flush=True)

    # AKS 00238f1b and the upper roof close-up at 12977705.tistory.com/8728075
    # show the ledges turning a corner. The photographed bearing is unknown.
    for story in (2, 3):
        _, bearing, body, _, _ = STORIES[story - 1]
        start = probe_count
        for course in range(CORBEL_COUNT):
            z = bearing + (course + .5) * STEP + .003
            hit, point, *_ = probe((4, 0, z), (-1, 0, 0))
            expected_edge = (body + .045 + course * (.110 / (CORBEL_COUNT - 1))) / 2
            assert hit and abs(point.x - expected_edge) < .003, (course, point)

            # The rim scan above already checked the front center.
            # Follow both faces to the shared corner at 5 mm intervals.
            for mm in range(5, round(expected_edge * 1000), 5):
                offset = mm / 1000
                front = -facade_hit(offset, z)
                hit, side, *_ = probe((4, -offset, z), (-1, 0, 0))
                assert hit and max(abs(front - expected_edge), abs(side.x - expected_edge)) < .003, (
                    "ledge continuity", story, course, mm, front, side)

            # Face centers alone would also pass for ledges cut short at the hip.
            # Cross the visible arris and sample 5 mm to either side of it.
            for offset in (-.005, 0, .005):
                hit, point, *_ = probe((1 + offset, -1, z), (-1, 1, 0))
                assert hit and abs(max(point.x, -point.y) - expected_edge) < .001, (
                    "ledge corner", story, course, offset, point)

        print(f"Roof {story} ledge continuity and corner probes: {probe_count - start}", flush=True)

    # Two shallow jambs and a lintel, with untouched center and lower edge.
    for y, z, depth in ((-.18, 1.41, .003), (.18, 1.41, .003),
                        (0, 1.476, .003), (0, 1.41, 0), (0, 1.322, 0)):
        hit, point, *_ = probe((4, y, z), (-1, 0, 0))
        assert hit and abs(point.x - (.30 - depth)) < .0003, (y, z, point)

    # AKS frontal and oblique details: both lintels are visible, but only
    # the front sill can be followed. Sample between the jambs so a broken
    # lintel or a mirrored front carving cannot pass the center checks.
    half = STORIES[1][2] / 2
    # In the AKS oblique the side traces descend from the lintel. Check
    # both shoulders too, so a recessed panel cannot pass as two grooves.
    side_trace_points = []
    for y in (-.180, .180):
        for mm in range(1321, 1477):
            for offset in (-.016, 0, .016):
                hit, point, *_ = probe((4, y + offset, mm / 1000), (-1, 0, 0))
                assert hit, ("missing adjoining face", y, mm, offset)
                depth = half - point.x
                if offset == 0:
                    assert depth > .0005, ("broken adjoining jamb", y, mm, depth)
                    side_trace_points.append(point.copy())
                elif abs(y + offset) < .180 and mm > 1470:
                    assert depth > .0003, ("disconnected adjoining lintel", y, mm, depth)
                else:
                    assert abs(depth) < .0003, ("adjoining jamb shoulder", y, mm, offset, depth)

    # Follow each lintel to its own jamb centers. The frontal incision
    # sits 2 mm off center. Its worn sill is scanned separately below.
    lintel_points = []
    for mm in range(-180, 181):
        x = (mm - 2) / 1000
        front_y = facade_hit(x, 1.476)
        assert half + front_y > .0005, ("broken front lintel", mm - 2, front_y)
        lintel_points.append(Vector((x, front_y, 1.476)))
        hit, point, *_ = probe((4, mm / 1000, 1.476), (-1, 0, 0))
        assert hit and half - point.x > .0005, ("broken adjoining lintel", mm, point)
        lintel_points.append(point.copy())

    # Stop at the inner shoulders of the fading side jambs.
    for mm in range(-166, 167):
        hit, point, *_ = probe((4, mm / 1000, 1.315), (-1, 0, 0))
        assert hit and abs(half - point.x) < .0003, ("unexpected adjoining sill", mm, point)

    middle_eave = STORIES[1][1] + CORBEL_HEIGHT
    for offset in (.036, .060, .083):
        assert facade_hit(0, middle_eave + offset) < -.478

    # Probe the underside of the rim beyond the bearing steps. The rise halfway
    # to each corner distinguishes the broader sweep from the old corner-only lift.
    def middle_rim_height(x):
        hit, point, *_ = probe((x, -.475, middle_eave), (0, 0, 1))
        assert hit and middle_eave < point.z < middle_eave + .055, (x, point)
        return point.z

    center_height = middle_rim_height(0)
    for x in (-.245, .245):
        rise = middle_rim_height(x) - center_height
        assert .006 < rise < .014, (x, rise)

    # AKS E0054097 describes a nearly horizontal eave with a slight turn
    # at the corners. Sample inside the lip, away from the worn front patches.
    for story, (_, bearing, _, span, _) in enumerate(STORIES, 1):
        radius = span * .485
        faces = (("front", 0, -1), ("right", 1, 0), ("back", 0, 1), ("left", -1, 0))
        # Raised corners can reverse the fall along a hip even when the
        # center of each face slopes down. Sample the same square contours.
        hips = [(f"hip {sx},{sy}", sx, sy) for sx, sy in CORNERS]
        for face, nx, ny in (*faces, *hips):
            # Both AKS and KHS describe sloping roof stones. Check the top
            # surface independently of the raised lip on the underside.
            # Stay outside the next body and inside the rounded edge.
            slope = []
            for fraction in (.31, .375, .445):
                r = span * fraction
                hit, point, *_ = probe((nx * r, ny * r, bearing + .33), (0, 0, -1))
                assert hit and bearing + .15 < point.z < bearing + .33, (story, face, point)
                slope.append(point.z)
            assert slope[0] > slope[1] > slope[2], ("roof fall", story, face, slope)
            print(f"Roof {story} {face} outward drop (mm):", round(1000 * (slope[0] - slope[2]), 1))

        for face, nx, ny in faces:
            heights = []
            for fraction in (-.90, -.20, 0, .20, .90):
                x = radius * (nx - fraction * ny)
                y = radius * (ny + fraction * nx)
                hit, point, *_ = probe((x, y, bearing), (0, 0, 1))
                assert hit and bearing + CORBEL_HEIGHT < point.z < bearing + .16, (story, face, point)
                heights.append(point.z)
            rises = [round(1000 * (z - heights[2]), 2) for z in heights]
            print(f"Roof {story} {face} underside relative to center (mm):", rises, flush=True)
            assert max(abs(rises[i]) for i in (1, 3)) < 4, ("eave center", story, face, rises)
            assert all(15 < rises[i] < 50 for i in (0, 4)), ("eave corners", story, face, rises)

    # Compare the diagonal shoulder and face center on the same profile ring.
    shoulder = STORIES[1][3] * .75 / 2
    shoulder_heights = []
    for y in (0, -shoulder):
        hit, point, *_ = probe((shoulder, y, 2.0), (0, 0, -1))
        assert hit and 1.77 < point.z < 1.85, point
        shoulder_heights.append(point.z)
    assert .039 < shoulder_heights[1] - shoulder_heights[0] < .043

    for joint in (STORIES[1][0], 1.88, 2.360):
        assert facade_hit(0, joint) < -.12

    for x in (-.182, .178):
        assert abs(facade_hit(x, 1.41) + .30 - DOOR_DEPTH) < .001
    assert abs(facade_hit(.09, 1.476) + .30 - DOOR_DEPTH) < .001
    # Follow the worn sill to both jamb centers. The three interior
    # samples alone miss the deeper ends. Depths are mesh estimates in mm.
    sill = {mm: 1000 * (half + facade_hit(mm / 1000, 1.315))
            for mm in range(-182, 179)}
    for mm, depth in ((-182, 4), (-90, 1), (0, 1.6), (90, 2.8), (178, 4)):
        assert abs(sill[mm] - depth) < .3, ("sill depth", mm, sill[mm])
    assert min(sill.values()) > .7 and max(sill.values()) < 4.3, "Broken or overcut sill"
    print("Front sill depth range (mm):", min(sill.values()), max(sill.values()), flush=True)
    for x, z in ((0, 1.41), (.22, 1.41), (.09, 1.301), (.09, 1.494)):
        assert abs(facade_hit(x, z) + .30) < .001
    assert abs(facade_hit(0, COLLAR_JOINT_TOP - .005) + COLLAR_WIDTH / 2) < .001
    assert abs(facade_hit(0, 2.425) + .16) < .001
    assert abs(facade_hit(0, 2.460) + .123) < .002
    assert abs(facade_hit(0, 2.486) + .118) < .002
    assert abs(facade_hit(0, 2.647) + .122) < .002
    assert abs(facade_hit(0, 2.687) + .080) < .002
    # The KHS school view shows a rounded shoulder. Compare the visible
    # profile to the old straight chords without treating it as a survey.
    for z, chord in ((2.566, .108), (2.675, .0844), (2.696, .0287)):
        radius = -facade_hit(0, z)
        assert chord * (127 / 116) + .002 < radius < .127, ("finial shoulder", z, radius)
    print(f"Verified bounds and {probe_count} ray probes across footing, corbels, eaves, roof hip, joints, door incision and crown", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Courtyard daylight")
    if scene.world.node_tree is None:
        scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.46, 0.50, 0.56, 1)
    background.inputs[1].default_value = 0.65
    sun = bpy.data.lights.new("Daylight", "SUN")
    sun.energy = 1.7
    sun.angle = 0.13
    light = bpy.data.objects.new("Daylight", sun)
    scene.collection.objects.link(light)
    camera = bpy.data.objects.new("Review camera", bpy.data.cameras.new("Review camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_percentage = 100
    for view, eye, target, width, height in (
        ("approach", (-0.72, -5.8, 0.79), (0, 0, 1.30), 750, 950),
        ("school-view", (-0.65, -10, 1.65), (0, 0, 1.46), 556, 800),
        ("second-story-door", (1.16, -1.715, 1.57), (0, 0, 1.69), 850, 566),
        ("door-face", (0, -4, 1.46), (0, 0, 1.46), 850, 566),
        ("crown-detail", (0, -2.0, 1.65), (0, 0, 2.35), 850, 600),
    ):
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        # Rake daylight across the carved face for the Academy comparison.
        # The lower angle lets light reach below the projecting ledges.
        light.rotation_euler = ((1.22, -0.45, -0.35) if view == "second-story-door"
                                else (0.55, -0.62, -0.32))
        camera.data.shift_x = 22 / height if view == "school-view" else 0
        camera.data.shift_y = -.05 if view == "second-story-door" else 0
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        if view in ("approach", "school-view", "crown-detail"):
            # Keep the low inspection angle separate from the school photograph.
            camera.data.type = "PERSP"
            camera.data.sensor_fit = "VERTICAL"
            camera.data.lens = {"approach": 41, "school-view": 57, "crown-detail": 54}[view]
        elif view == "second-story-door":
            # In the Academy view the carved face is left of the near corner.
            camera.data.type = "PERSP"
            camera.data.sensor_fit = "HORIZONTAL"
            camera.data.lens = 48
            bpy.context.view_layer.update()
            # AKS oblique, 1200 px wide. Block edges near x=320 and 955,
            # shared corner near 730. Compare ratios, not physical lengths.
            foot, bearing, span, *_ = STORIES[1]
            block = [v for v in coords if foot + .03 < v.z < bearing - .03]
            def projected_x(v):
                return world_to_camera_view(scene, camera, v).x
            left, right = min(map(projected_x, block)), max(map(projected_x, block))
            corner = projected_x(max(block, key=lambda v: v.x - v.y))
            split = (corner - left) / (right - left)
            assert abs(right - left - 635 / 1200) < .025, (left, right)
            assert abs(split - 410 / 635) < .025, split
            # Locate both grooves on the exported face between the horizontal
            # cuts. AKS oblique: jambs near x=380 and 640 on x=320..730.
            # Allow about 20 photo pixels for worn edges and camera pose.
            jambs = [v for v in block if abs(v.z - (foot + bearing) / 2) < .04
                     and .001 < v.y + span / 2 < .008]
            fractions = []
            for sign, photo_x in ((-1, 380), (1, 640)):
                xs = [projected_x(v) for v in jambs if sign * v.x > 0]
                assert xs, ("missing recessed jamb", sign)
                fraction = ((min(xs) + max(xs)) / 2 - left) / (corner - left)
                assert abs(fraction - (photo_x - 320) / 410) < .05, (sign, fraction)
                fractions.append(fraction)
            print("Oblique jamb positions across carved face:", fractions, flush=True)
            # AKS right face at mid-height: x about 730..955, with worn
            # vertical traces near 790 and 917. Use this face's own width.
            side_jambs = [v for v in block if abs(v.z - (foot + bearing) / 2) < .04
                          and .001 < span / 2 - v.x < .008]
            side_fractions = []
            for sign, photo_x in ((-1, 790), (1, 917)):
                xs = [projected_x(v) for v in side_jambs if sign * v.y > 0]
                assert xs, ("missing adjoining jamb", sign)
                fraction = ((min(xs) + max(xs)) / 2 - corner) / (right - corner)
                assert abs(fraction - (photo_x - 730) / 225) < .05, (sign, fraction)
                side_fractions.append(fraction)
            print("Oblique jamb positions across adjoining face:", side_fractions)
            # A projected groove can be hidden behind its lip or an eave.
            # Verify the actual first surface from the reference camera.
            for feature, targets in (("adjoining jamb", side_trace_points),
                                     ("lintel", lintel_points)):
                for target in targets:
                    hit, point, *_ = probe(camera.location, target - camera.location)
                    assert hit and (point - target).length < .0005, (
                        "occluded " + feature, target, point)
                print(f"Visible {feature} samples:", len(targets))
            # Visible near corner in AKS, about y=410 to 715 at 635 px width.
            # Measure the reimported vertical edge, including the small joint overlap.
            corner_points = [v for v in coords if abs(v.x - span / 2) < .0001
                             and abs(v.y + span / 2) < .0001 and foot - .001 <= v.z <= bearing + .005]
            edge = [world_to_camera_view(scene, camera, v).y for v in corner_points]
            assert 0 < min(edge) < max(edge) < 1
            aspect = (max(edge) - min(edge)) * height / ((right - left) * width)
            print("Oblique corner height / block width:", aspect, flush=True)
            assert abs(aspect - 305 / 635) < .035, aspect
            # The photograph only shows stone between the two roof joints.
            # Sample 1 mm inside the front face to avoid grazing the shared edge.
            def visible_corner(scale):
                # Inverse-transform the eye into the original mesh so each
                # trial includes the changed occlusion at both roof joints.
                origin = camera.location.copy()
                origin.x /= scale
                origin.y /= scale
                visible = []
                for mm in range(round((bearing - foot) * 1000)):
                    sample = Vector((span / 2 - .001, -span / 2, foot + (mm + .5) / 1000))
                    hit, point, *_ = probe(origin, sample - origin)
                    if hit and (point - sample).length < .0005:
                        visible.append(mm)
                assert visible and len(visible) == visible[-1] - visible[0] + 1, "broken visible corner"
                return visible[0], visible[-1] + 1

            start_mm, end_mm = visible_corner(1.)
            def corner_y(mm):
                point = Vector((span / 2 - .001, -span / 2, foot + mm / 1000))
                return world_to_camera_view(scene, camera, point).y * height
            visible_px = corner_y(end_mm) - corner_y(start_mm)
            visible_ratio = visible_px / ((right - left) * width)
            print("Visible corner (px), fraction of block width:", visible_px, visible_ratio)
            assert abs(visible_ratio - 305 / 635) < .035, visible_ratio
            # Test the school silhouette against the independent AKS detail.
            # Keep the camera fixed and resample each hypothetical width.
            for label, scale in school_scales.items():
                def narrowed(v):
                    return Vector((v.x * scale, v.y * scale, v.z))

                across = [projected_x(narrowed(v)) for v in block]
                extent = (max(across) - min(across)) * width
                trial_edge = visible_corner(scale)
                print(label, "visible interval (mm), block / frame width:", trial_edge, extent / width)
                ends = [narrowed(Vector((span / 2 - .001, -span / 2, foot + mm / 1000)))
                        for mm in trial_edge]
                rows = [world_to_camera_view(scene, camera, v).y * height for v in ends]
                full = [world_to_camera_view(scene, camera, narrowed(v)).y * height
                        for v in corner_points]
                print("School width trial (rim, scale, exposed and full height / width):",
                      label, scale, (rows[1] - rows[0]) / extent, (max(full) - min(full)) / extent)
            # AKS oblique, near corner. The shadow obscures the boundary
            # between the top ledge and the rim around row 335 (+/-15 px).
            # Project the stepped corner itself, which advances toward the lens.
            ledge_rows = [world_to_camera_view(scene, camera, v).y * height
                          for v in coords if abs(v.x + v.y) < .0001
                          and v.x > span / 2 and bearing - .001 <= v.z
                          <= bearing + CORBEL_HEIGHT + .001]
            assert ledge_rows, "missing middle roof support corner"
            stack_ratio = (max(ledge_rows) - min(ledge_rows)) / visible_px
            print("Middle ledge stack / visible corner height:", stack_ratio)
            assert (410 - 350) / 305 <= stack_ratio <= (410 - 320) / 305, stack_ratio
            # Count visible risers on both faces in the AKS oblique. A
            # projected vertex can belong to a ledge hidden by the roof.
            frame = camera.data.view_frame(scene=scene)
            xmin, xmax = min(v.x for v in frame), max(v.x for v in frame)
            ymin, ymax = min(v.y for v in frame), max(v.y for v in frame)
            for mid, outward in (((left + corner) / 2, Vector((0, -1, 0))),
                                 ((corner + right) / 2, Vector((1, 0, 0)))):
                column = int(mid * width)
                x = xmin + (xmax - xmin) * (column + .5) / width
                rows_by_course = [[] for _ in range(CORBEL_COUNT)]
                for row in range(height):
                    y = ymax - (ymax - ymin) * (row + .5) / height
                    target = camera.matrix_world @ Vector((x, y, frame[0].z))
                    hit, point, normal, *_ = probe(camera.location, target - camera.location)
                    if hit and bearing <= point.z < bearing + CORBEL_HEIGHT and normal.dot(outward) > .99:
                        rows_by_course[int((point.z - bearing) / STEP)].append(row)
                print("Visible middle roof risers at column", column, rows_by_course, flush=True)
                for rows in rows_by_course:
                    assert len(rows) >= 2 and rows[-1] - rows[0] + 1 == len(rows), (
                        "obscured middle roof support", column, rows_by_course)
                assert all(upper[-1] + 1 < lower[0]
                           for lower, upper in zip(rows_by_course, rows_by_course[1:])), (
                    "merged middle roof supports", column, rows_by_course)
            # AKS oblique: the upper cut crosses the face center near y=487.
            # Normalize against the visible near corner, y=410 to 715, so
            # neither the crop nor the hidden part of the block sets the scale.
            lintel = [world_to_camera_view(scene, camera, v).y * height for v in block
                      if abs(v.x) < .0001 and .001 < v.y + span / 2 < .008
                      and v.z > (foot + bearing) / 2]
            assert lintel, "missing recessed lintel at face center"
            drop = (corner_y(end_mm) - (min(lintel) + max(lintel)) / 2) / visible_px
            print("Oblique lintel drop / visible corner height:", drop)
            assert abs(drop - (487 - 410) / 305) < .025, drop
            # AKS oblique, shaded face near x=850. Its upper cut crosses
            # row 475 approximately. Use the same visible edge as the front.
            side_lintel = [world_to_camera_view(scene, camera, v).y * height for v in block
                           if abs(v.y) < .0001 and .001 < span / 2 - v.x < .008
                           and v.z > (foot + bearing) / 2]
            assert side_lintel, "missing recessed lintel on adjoining face"
            side_center = (min(side_lintel) + max(side_lintel)) / 2
            side_drop = (corner_y(end_mm) - side_center) / visible_px
            print("Adjoining lintel drop / visible corner height:", side_drop)
            # Allow about 12 photo pixels for shadow, wear and camera pose.
            assert abs(side_drop - (475 - 410) / 305) < .04, side_drop
            rim = [projected_x(v) for v in coords if 1.63 < v.z < 1.78]
            assert 0 < min(rim) < max(rim) < 1
            assert abs(max(rim) - min(rim) - .89) < .025
            # AKS oblique, rim x=80..1146 above body x=320..955.
            # Check each return separately so a sideways drift cannot hide
            # behind an unchanged total span. Allow 20 px for pose and wear.
            rim_span = max(rim) - min(rim)
            # AKS oblique, widest support just below the lip. Check both
            # ends independently of the camera crop and the body width.
            ledge = [projected_x(v) for v in coords
                     if abs(v.z - bearing - CORBEL_HEIGHT) < .001]
            assert ledge, "missing top ledge under the middle roof"
            ends = [80 + (x - min(rim)) * 1066 / rim_span for x in (min(ledge), max(ledge))]
            print("Middle top ledge ends in reference pixels:", ends)
            for x, reference in zip(ends, (220, 1030)):
                assert abs(x - reference) <= 20, ("middle ledge end", x, reference)
            # AKS 00238f1b, lower edge of the rounded lip above the ledges.
            # Compare rise on both sides of the shared corner. Normalize to
            # the photo rim width so a framing shift cannot change the result.
            inset = STORIES[1][3] * .94 / 2
            lip = [v for v in coords if 1.64 < v.z < 1.67]
            def lip_row(x, y):
                points = [v for v in lip if abs(v.x - x) < .001 and abs(v.y - y) < .001]
                assert points, ("missing middle lip", x, y)
                return 1 - world_to_camera_view(scene, camera, points[0]).y

            near = lip_row(inset, -inset)
            for face, row, photo_row in (
                ("front", lip_row(-inset / 5, -inset), 365),
                ("side", lip_row(inset, inset / 3), 350),
            ):
                rise_px = (row - near) * height / width * 1066 / rim_span
                # Allow eight pixels per weathered edge in the 1200 px image.
                assert abs(rise_px - (photo_row - 315)) <= 16, (face, rise_px)
                print("Middle lip projected rise in reference pixels:", face, rise_px)
            overhangs = ((left - min(rim)) / rim_span, (max(rim) - right) / rim_span)
            print("Oblique left and right overhangs / rim width:", overhangs, flush=True)
            for fraction, pixels in zip(overhangs, (320 - 80, 1146 - 955)):
                assert abs(fraction * (1146 - 80) - pixels) <= 20, (fraction, pixels)
            print("Oblique block fraction, corner fraction, roof fraction:",
                  right - left, split, max(rim) - min(rim), flush=True)
        else:
            camera.data.type = "ORTHO"
            camera.data.sensor_fit = "AUTO"
            camera.data.ortho_scale = .99
        if view == "door-face":
            # AKS frontal close-up, center column. Measure the worn sill
            # against exposed stone only, excluding both overlapping seats.
            foot, bearing, span, *_ = STORIES[1]
            exposed, lintel, sill = [], [], []
            for mm in range(round((bearing - foot) * 1000)):
                z = foot + (mm + .5) / 1000
                depth = facade_hit(0, z) + span / 2
                if -.0001 <= depth <= .005:
                    exposed.append(mm)
                    if depth > .0005:
                        band = sill if z < (foot + bearing) / 2 else lintel
                        band.append(mm)
            assert exposed and lintel and sill, "missing face or horizontal incision"
            for band in (exposed, lintel, sill):
                assert len(band) == band[-1] - band[0] + 1, "interrupted frontal section"
            # AKS frontal detail, mid-body edges near columns 285 and 935.
            # Compare on one plane so cropping and lens scale cancel. Use
            # the reimported stone width and the unobstructed center height.
            face_x = [v.x for v in coords if foot + .03 < v.z < bearing - .03
                      and abs(v.y + span / 2) < .0001]
            assert face_x and min(face_x) < 0 < max(face_x)
            face_ratio = (max(face_x) - min(face_x)) * 1000 / len(exposed)
            photo_width, photo_height = 935 - 285, 640 - 285
            # Allow eight pixels per weathered boundary, as for the door.
            lower = (photo_width - 16) / (photo_height + 16)
            upper = (photo_width + 16) / (photo_height - 16)
            print("Exposed face width / height (GLB, AKS, school width trials):",
                  face_ratio, photo_width / photo_height,
                  {label: face_ratio * scale for label, scale in school_scales.items()})
            assert lower <= face_ratio <= upper, (lower, face_ratio, upper)
            # At fixed exposed height the frontal ratio is linear in width.
            # Report agreement if a later reconstruction resolves the mismatch.
            face_min, face_max = lower / face_ratio, upper / face_ratio
            print("Frontal width scale bounds:", face_min, face_max,
                  "overlap" if max(face_min, lower_scale) <= min(face_max, upper_scale)
                  else "disjoint from school widths")

            # Remove the common image magnification before comparing with
            # the scale-independent AKS face ratio. This is a projected
            # aspect correction, not a surveyed change to the stone widths.
            aspect_min = lower_scale / max_height_scale
            aspect_max = upper_scale / min_height_scale
            print("School five widths normalized by height:", aspect_min, aspect_max,
                  "signed gap to frontal minimum:", face_min - aspect_max)
            # How far would the shortest allowed photo span have to move
            # before the two estimates touch? Keep the sign if they overlap.
            print("School vertical boundary sensitivity (px):",
                  (photo_rise - 4) * (1 - aspect_max / face_min))

            # Both rims share a vertical span. Compare the intersection
            # with the frontal stone without assuming identical camera poses.
            archive_min = max(lo for lo, hi in archive_bounds)
            archive_max = min(hi for lo, hi in archive_bounds)
            print("Archival rim scales normalized by height:", archive_min, archive_max,
                  "joint interval with school:", max(archive_min, aspect_min),
                  min(archive_max, aspect_max), "gap to frontal minimum:", face_min - archive_max)

            def drop(band):
                return (exposed[-1] - (band[0] + band[-1]) / 2 + .5) / len(exposed)

            lintel_drop, sill_drop = drop(lintel), drop(sill)
            # AKS frontal view, worn upper cut near row 380. Check both
            # placement and separation so opposite errors cannot accumulate.
            cut_height = sill_drop - lintel_drop
            print("Frontal lintel drop and cut separation / visible body height:",
                  lintel_drop, cut_height, flush=True)
            assert abs(lintel_drop - (380 - 285) / (640 - 285)) < .04, lintel_drop
            assert abs(cut_height - (565 - 380) / (640 - 285)) < .04, cut_height
            # AKS face-on close-up, 1200 x 800. Compare across axes so a
            # horizontal rescale cannot cancel as it does in jamb fractions.
            # Sample the visible surface at mid-height. Recessed vertices
            # alone could survive under a flat face covering the incision.
            samples = round(span * 1000)
            grooves = []
            for mm in range(samples):
                x = (mm + .5) / 1000 - span / 2
                if facade_hit(x, (foot + bearing) / 2) + span / 2 > .0005:
                    if not grooves or mm != grooves[-1][-1] + 1:
                        grooves.append([])
                    grooves[-1].append(mm)
            assert len(grooves) == 2, ("visible frontal jambs", grooves)
            centers = [((g[0] + g[-1] + 1) / 2) / 1000 - span / 2 for g in grooves]
            # AKS frontal detail: both jambs join the lintel to the worn sill.
            # Follow the exported cuts between the detected band centers.
            # A single cross section would miss a break near either end.
            start, end = ((band[0] + band[-1]) // 2 for band in (sill, lintel))
            for x in centers:
                for mm in range(start, end + 1):
                    z = foot + (mm + .5) / 1000
                    depth = facade_hit(x, z) + span / 2
                    assert depth > .0005, ("interrupted frontal jamb", x, z, depth)
                    # The frontal detail shows narrow lines around a stone field.
                    # Check both shoulders away from the worn horizontal cuts.
                    if start + 20 <= mm <= end - 20:
                        for offset in (-.016, .016):
                            shoulder = facade_hit(x + offset, z) + span / 2
                            assert abs(shoulder) < .0003, (
                                "frontal jamb shoulder", x, offset, z, shoulder)
            print("Continuous frontal jamb samples per side:", end - start + 1)
            # AKS columns 285, 420, 800, 935. Each margin is about 135 px.
            margins = [centers[0] / span + .5, .5 - centers[1] / span]
            print("Frontal jamb margins / face width:", margins, flush=True)
            for margin in margins:
                assert (135 - 16) / (photo_width + 16) <= margin <= (135 + 16) / (photo_width - 16), margin
            aspect = (centers[1] - centers[0]) * 1000 / (cut_height * len(exposed))
            # Estimated half-band uncertainty of eight pixels per worn edge.
            photo_w, photo_h = 800 - 420, 565 - 380
            print("Door width / height (GLB, AKS):", aspect, photo_w / photo_h)
            assert (photo_w - 16) / (photo_h + 16) <= aspect <= (photo_w + 16) / (photo_h - 16), aspect
            print("Frontal sill drop / visible body height:", sill_drop, flush=True)
            # Approximate photo rows 285, 565 and 640, allowing for worn edges.
            assert abs(sill_drop - (565 - 285) / (640 - 285)) < .04, sill_drop
        if view in ("school-view", "second-story-door"):
            # A double-sided ray cast must see a front face first at every
            # occupied pixel, including the shallow cuts and roof undersides.
            bpy.context.view_layer.update()
            tr, br, _, tl = camera.data.view_frame(scene=scene)
            local = stone.matrix_world.inverted() @ camera.matrix_world
            rotation = local.to_3x3()
            origin = local.translation
            step = (tr - tl) / width
            hits = 0
            for row in range(height):
                left = tl + (br - tr) * ((row + .5) / height)
                for col in range(width):
                    ray = rotation @ (left + step * (col + .5))
                    hit, _, _, index = stone.ray_cast(origin, ray)
                    if hit:
                        hits += 1
                        assert stone.data.polygons[index].normal.dot(ray) <= 0, (view, col, row)
            assert hits > 0
            print("Front-facing first hits:", view, hits)
        if view in ("approach", "school-view"):
            # Compare the visible taper in image space, including perspective
            # and lifted corners. The KHS views bracket it only approximately.
            bpy.context.view_layer.update()
            widths = []
            rim_edges = []
            rim_rows = []
            rim_heights = []
            for _, bearing, _, span, _ in STORIES:
                xs = [world_to_camera_view(scene, camera, v).x * width
                      for v in coords if bearing <= v.z < bearing + .25]
                assert xs and 0 < min(xs) < max(xs) < width
                widths.append(max(xs) - min(xs))
                rim_edges.append((min(xs), max(xs)))
                # Use the front lip away from lifted corners and chipped ends.
                lip = [v for v in coords if bearing <= v.z < bearing + .25
                       and abs(v.x) < span * .08 and v.y < -span * .48]
                rows = [(1 - world_to_camera_view(scene, camera, v).y) * height for v in lip]
                rim_heights.append((min(v.z for v in lip) + max(v.z for v in lip)) / 2)
                assert rows and 0 < min(rows) < max(rows) < height, rows
                rim_rows.append((min(rows) + max(rows)) / 2)
            # KHS school view 1641380, approximate rim centers from the top.
            low, mid, high = rim_rows
            assert low > mid > high
            spacing = (mid - high) / (low - mid)
            assert abs(spacing - (354 - 260) / (470 - 354)) < .10, rim_rows
            print(view, "rim rows (px), upper/lower gap:", rim_rows, spacing, flush=True)
            lower, middle, upper = widths
            assert .77 < middle / lower < 1 and .60 < upper / lower < .79, widths
            print(view, "roof spans (px), bottom to top:", widths, flush=True)
            # KHS 1641380: tip near row 165, upper rim near 260. Compare
            # against the two roof gaps together to avoid the hidden base.
            # Report the discrepancy without fitting stone heights to one lens.
            tip = min((1 - world_to_camera_view(scene, camera, v).y) * height
                      for v in coords if v.z > NECK_Z)
            assert 0 < tip < high, ("cropped or hidden crown", tip, high)
            rise = (high - tip) / (low - high)
            # A level orthographic elevation removes depth foreshortening.
            bottom_z, _, top_z = rim_heights
            level_rise = (max(v.z for v in coords) - top_z) / (top_z - bottom_z)
            print(view, "tip row, rise / two roof gaps (perspective, level, KHS):",
                  tip, rise, level_rise, (260 - 165) / (470 - 260), flush=True)
        if view == "school-view":
            # The school photograph shows the slope above the lowest lip
            # and the stepped underside of the top roof in the same frame.
            for z, front in ((1.17, -.38), (2.13, -.29)):
                section = Vector((0, front, z))
                hit, point, *_ = probe(camera.location, section - camera.location)
                assert hit and (point - section).length < .005, ("occluded roof section", section, point)
            # Align the tip and the foot in the 556 x 800 school frame.
            # The photo shows a marker in front of the base, so use its exposed edges.
            base_row = max((1 - world_to_camera_view(scene, camera, v).y) * height
                           for v in coords if v.z < .001)
            assert abs(tip - 165) < 5 and abs(base_row - 690) < 20, (tip, base_row)
            print("School base row:", base_row, flush=True)
            # Ratios alone miss a common shift or scaling of the three roofs.
            # Cap each absolute residual at its reviewed value rounded up to
            # a whole pixel. These are regression limits for this camera only.
            assert (width, height) == (556, 800)
            for feature, projected, reference, limit in (
                    ("lower row", low, 470, 12), ("middle row", mid, 354, 4),
                    ("upper row", high, 260, 10), ("middle span", middle, 168, 30),
                    ("upper span", upper, 128, 32)):
                delta = projected - reference
                print("School vs KHS 1641380 (px)", feature, delta, flush=True)
                assert abs(delta) <= limit, (feature, projected, reference, limit)
            # The centered camera below can hide a perspective mismatch.
            # For a common scale, balance the two span residuals with
            # opposite signs, then split each residual between its edges.
            # KHS 1641380, upper and middle rims only (foliage below).
            rim_scale = (128 + 168) / (upper + middle)
            edge_error = abs(upper * rim_scale - 128) / 2
            print("School upper / middle, minimum error per edge (px):",
                  upper / middle, edge_error, flush=True)
            print("School taper within two pixels per edge:", edge_error <= 2)
            assert edge_error <= 2, ("school rim taper drift", edge_error)
            # Sample the same image rows as KHS 1641380 without changing
            # the lens, offset or elevation between roof and body checks.
            tr, br, _, tl = camera.data.view_frame(scene=scene)
            rotation = camera.matrix_world.to_3x3()
            school_bodies = []
            body_edges = []
            for row, (foot, bearing, *_) in zip((535, 405, 304), STORIES):
                left = tl + (br - tr) * ((row + .5) / height)
                columns = []
                for col in range(width):
                    ray = rotation @ (left + (tr - tl) * ((col + .5) / width))
                    hit, point, *_ = probe(camera.location, ray)
                    if hit:
                        assert foot < point.z < bearing, ("non-body at school row", row, point)
                        columns.append(col)
                assert columns and len(columns) == columns[-1] - columns[0] + 1, row
                school_bodies.append(len(columns))
                body_edges.append((columns[0], columns[-1] + 1))
            assert school_bodies[0] > school_bodies[1] > school_bodies[2]
            # KHS 1641380, column 240 clears the foreground marker. Compare
            # exposed faces separately from the courses hidden by the roofs.
            exposed = [[] for _ in STORIES]
            column = tl + (tr - tl) * (240.5 / width)
            for row in range(270, 620):
                ray = rotation @ (column + (br - tr) * ((row + .5) / height))
                hit, point, *_ = probe(camera.location, ray)
                if hit:
                    for rows, (foot, bearing, span, *_) in zip(exposed, STORIES):
                        if foot < point.z < bearing and abs(point.y + span / 2) < .02:
                            rows.append(row)
            # Photo boundaries are approximate in shadow. Limit drift to the
            # reviewed differences plus two pixels, without fitting the mesh.
            # A vertical shift can preserve the exposed height. Check both
            # joints independently against the school photo at column 240.
            # Each tuple gives photo rows and reviewed signed pixel errors.
            for rows, (start, end, top_error, bottom_error) in zip(
                    exposed, ((495, 582, 9, 20), (382, 426, 0, 17), (287, 321, -11, -3))):
                assert rows and len(rows) == rows[-1] - rows[0] + 1, rows
                for row, target, error in ((rows[0], start, top_error), (rows[-1], end, bottom_error)):
                    assert abs(row - target) <= abs(error) + 2, ("body boundary", row, target)
                tolerance = abs(bottom_error - top_error) + 2
                assert abs(len(rows) - (end - start + 1)) <= tolerance, (start, end, rows)
            assert len(exposed[0]) > len(exposed[1]) > len(exposed[2])
            print("School exposed body rows:", [(r[0], r[-1], len(r)) for r in exposed])
            # KHS 1641380, near the two pilasters and at the panel midpoint.
            # Use the unobstructed column for scale since the marker covers
            # the right foot. Allow five photo pixels for wear and shadow.
            for mark, reference in zip(repair[::3], (534, 523, 512)):
                row = height * (1 - world_to_camera_view(scene, camera, mark).y)
                photo_row = 495 + (row - exposed[0][0]) * 88 / len(exposed[0])
                print("Repair row, normalized to school photo:", row, photo_row, reference)
                assert abs(photo_row - reference) <= 5, ("repair position", photo_row, reference)
            photo_bodies = (122, 100, 80)
            print("School body spans (px), model vs KHS:", school_bodies, photo_bodies)
            # A lateral shift preserves the span. Compare each exposed end
            # separately, using the same body rows and KHS 1641380 frame.
            # Foliage obscures the lowest rim, so omit it here.
            for i, (left, start, end, right) in enumerate(
                    ((180, 210, 310, 348), (194, 218, 298, 322)), 1):
                a, b = rim_edges[i]
                c, d = body_edges[i]
                margins = ((c - a) / (d - c), (b - d) / (d - c))
                print("School left and right overhang / body width:", i + 1, margins)
                for ratio, pixels in zip(margins, (start - left, right - end)):
                    # Two pixels per photographed edge in both spans.
                    assert (pixels - 4) / (end - start + 4) <= ratio <= (
                        pixels + 4) / (end - start - 4), ("roof offset", i + 1, margins)
            # Allow two pixels per photographed edge, as in the frontal check.
            for rim, body_px, photo_rim, photo_body in zip(
                    (middle, upper), school_bodies[1:], (168, 128), photo_bodies[1:]):
                ratio = rim / body_px
                print("School rim / body, model vs KHS:", ratio, photo_rim / photo_body)
                assert (photo_rim - 4) / (photo_body + 4) <= ratio <= (photo_rim + 4) / (photo_body - 4), ratio
            # Compare across axes, since a uniform width error cancels out
            # of adjacent roof ratios. Avoid the partly hidden school base.
            # KHS 1641380 and 13923037343956202716, respectively. Camera
            # calibration is unknown, so report residuals separately.
            school_scales = {}
            rise_px = low - tip
            photo_rise = 470 - 165
            archive_rise = 312 - 70
            archive_bounds = []
            # Independent row and width limits can both pass while a shorter
            # projected rise makes the rims look wider. Bound that combined
            # error at the reviewed magnitude rounded up to 0.1 percentage point.
            for label, span, school, archive, limit_pct in (
                    ("middle", middle, 168, 123, 13.4), ("upper", upper, 128, 98, 19.2)):
                aspect = span / rise_px
                school_scales[label] = (school / photo_rise) / aspect
                # Match vertical spans before comparing widths. Two pixels
                # per endpoint give four per span. Opposite errors in width
                # and height bound the effect of reading the photo edges.
                residuals = [100 * (aspect * (photo_rise + d) / (school - d) - 1)
                             for d in (-4, 0, 4)]
                print(label, "height-normalized school width error % (min, nominal, max):",
                      residuals)
                assert abs(residuals[1]) <= limit_pct, (
                    "school rim width relative to rise", label, residuals[1], limit_pct)
                print(label, "rim width / tip to lowest rim (model, school, archive):",
                      aspect, school / (470 - 165), archive / archive_rise, flush=True)
                # Apply the same two-pixel edge allowance to the archival
                # elevation independently of the school photograph.
                archive_bounds.append(((archive - 4) / (archive_rise + 4) / aspect,
                                       (archive + 4) / (archive_rise - 4) / aspect))
            # Fit one image-space multiplier to the unobscured school spans
            # at fixed framing. Test it independently on both AKS views.
            spans = [*school_bodies, middle, upper]
            observed = [*photo_bodies, 168, 128]
            # All three bodies must admit the same image scale within the
            # two-pixel reading allowance per edge, also with both rims included.
            for count in (3, 5):
                pairs = list(zip(spans[:count], observed[:count]))
                lower_scale = max((photo - 4) / model for model, photo in pairs)
                upper_scale = min((photo + 4) / model for model, photo in pairs)
                print("School scale bounds:", count, lower_scale, upper_scale,
                      "overlap" if lower_scale <= upper_scale else "disjoint")
                assert lower_scale <= upper_scale, ("school width scale", pairs)
            # Test whether reframing alone can explain the silhouette at this
            # pose. Use the same edge allowance vertically. A disagreement is
            # evidence to report, not a target to preserve in future revisions.
            min_height_scale = (photo_rise - 4) / rise_px
            max_height_scale = (photo_rise + 4) / rise_px
            shared = max(lower_scale, min_height_scale) <= min(upper_scale, max_height_scale)
            print("School tip to lowest lip (px), vertical scale bounds:",
                  rise_px, min_height_scale, max_height_scale,
                  "consistent with five widths" if shared else "inconsistent with five widths")
            fit = sum(x * y for x, y in zip(spans, observed)) / sum(x*x for x in spans)
            # The least-squares optimum can miss an individual rim by more
            # than four pixels. Also test both feasible endpoints in the oblique.
            school_scales["five spans"] = fit
            school_scales["five minimum"] = lower_scale
            school_scales["five maximum"] = upper_scale
            print("School fit and residuals (px):", fit,
                  [x * fit - y for x, y in zip(spans, observed)])
        if view == "approach":
            # Compare neighboring widths to isolate the finial from the
            # foreshortened roof slope. KHS 1641380, about 42 and 54 px.
            def projected_span(bottom, top):
                xs = [world_to_camera_view(scene, camera, v).x * width
                      for v in coords if bottom < v.z < top]
                assert xs, ("missing projected section", bottom, top)
                return max(xs) - min(xs)

            # The approach exposes the left side of the square collar.
            # Center the camera for the nearly frontal school photograph.
            approach_pose = camera.matrix_world.copy()
            camera.location = (0, -Vector(eye).xy.length, eye[2])
            camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            # KHS 1641380, body widths at rows 535, 405 and 304. Cast
            # through each exposed midsection so hidden joints and roof
            # overhangs cannot inflate the projected masonry widths.
            body_widths = []
            for foot, bearing, body, *_ in STORIES:
                edges = []
                for sign in (-1, 1):
                    inside, outside = 0., .65
                    for _ in range(12):
                        x = (inside + outside) / 2
                        sample = Vector((sign * x, -body / 2, (foot + bearing) / 2))
                        hit, point, *_ = probe(camera.location, sample - camera.location)
                        if hit:
                            assert foot < point.z < bearing, ("occluded body", point)
                            inside = x
                        else:
                            outside = x
                    assert 0 < inside < outside < .65, ("missing body edge", foot)
                    edges.append(world_to_camera_view(scene, camera, sample).x * width)
                body_widths.append(edges[1] - edges[0])
            print("Frontal body widths (px):", body_widths, flush=True)
            first, second, third = body_widths
            assert first > second > third
            # Estimate two pixels of uncertainty at either edge of each body.
            for observed, photo in ((second, 100), (third, 80)):
                assert (photo - 4) / (122 + 4) <= observed / first <= (photo + 4) / (122 - 4), body_widths
            # Same camera for each rim and the masonry immediately below.
            # KHS 1641380, omit the shrub-obscured lowest rim.
            frontal_rims = []
            for story, photo_rim, photo_body in ((2, 168, 100), (3, 128, 80)):
                bearing = STORIES[story - 1][1]
                rim = projected_span(bearing, bearing + .25)
                frontal_rims.append(rim)
                ratio = rim / body_widths[story - 1]
                print("Frontal roof / body width:", story, rim, ratio, flush=True)
                # Allow two pixels at each edge of both spans.
                assert (photo_rim - 4) / (photo_body + 4) <= ratio <= (photo_rim + 4) / (photo_body - 4), (story, ratio)
            # Compare adjacent rims without the foliage hiding the lowest one.
            # KHS school and archival views, estimated two pixels per edge.
            taper = frontal_rims[1] / frontal_rims[0]
            for top_px, middle_px in ((128, 168), (98, 123)):
                assert (top_px - 4) / (middle_px + 4) <= taper <= (top_px + 4) / (middle_px - 4), taper
            print("Frontal upper / middle rim width:", taper, flush=True)
            ball = projected_span(NECK_Z + .001, HEIGHT + .001)
            # Compare two unobstructed widths in each KHS view. Allow
            # two pixels per edge, as for the neighboring roof spans.
            finial_ratio = ball / frontal_rims[1]
            print("Frontal finial / upper rim width:", finial_ratio, flush=True)
            for stone_px, roof_px in ((42, 128), (34, 98)):
                assert ((stone_px - 4) / (roof_px + 4) <= finial_ratio
                        <= (stone_px + 4) / (roof_px - 4)), (stone_px, roof_px, finial_ratio)
            collar = projected_span(COLLAR_JOINT_TOP - .001, 2.441)
            # Compare just the rounded stone with KHS 1641380. The front
            # center of the narrow joint appears higher than its side edges.
            joint = [v for v in coords if abs(v.z - NECK_Z) < .0001]
            assert joint, "Missing narrow joint below the finial"
            # Compare level widths at the neck and the widest part of the
            # cap. The school and archival views show a shallow constriction.
            neck_width = max(v.x for v in joint) - min(v.x for v in joint)
            cap_vertices = [v for v in coords if v.z > NECK_Z + .0001]
            cap_width = max(v.x for v in cap_vertices) - min(v.x for v in cap_vertices)
            neck_ratio = neck_width / cap_width
            for neck_px, cap_px in ((32, 42), (26, 34)):
                assert ((neck_px - 4) / (cap_px + 4) <= neck_ratio
                        <= (neck_px + 4) / (cap_px - 4)), ("finial neck", neck_ratio)
            print("Level neck / cap width:", neck_ratio, flush=True)
            waist = min(joint, key=lambda v: v.y)
            apex = max(world_to_camera_view(scene, camera, v).y
                       for v in coords if v.z > NECK_Z)
            cap_height = (apex - world_to_camera_view(scene, camera, waist).y) * height
            cap = [v for v in coords if v.z > waist.z]
            level = (max(v.z for v in cap) - waist.z) / (max(v.x for v in cap) - min(v.x for v in cap))
            print("Tip to joint / finial width (frontal, level, KHS):",
                  cap_height / ball, level, (198 - 165) / 42, flush=True)
            # KHS school view, 33 by 42 px with two pixels per boundary.
            # The archival elevation independently shows about 25 by 34 px.
            assert 29 / 46 <= cap_height / ball <= 37 / 38, cap_height / ball
            assert 21 / 38 <= level <= 29 / 30, level
            camera.matrix_world = approach_pose
            bpy.context.view_layer.update()
            # Allow two pixels at each end of both small, weathered stones.
            assert 38 / 58 <= ball / collar <= 46 / 50, (ball, collar)
            print("Frontal finial and collar widths (px), ratio:",
                  ball, collar, ball / collar, flush=True)
        output = ROOT / "audit/regional-landmarks"
        if render and not night_only:
            scene.render.filepath = str(output / f"{ID}-{view}.jpg")
            bpy.ops.render.render(write_still=True)
        if render and view == "school-view":
            # Same lens and framing, illustrative cool light only in the review scene.
            background.inputs[0].default_value = (.12, .20, .38, 1)
            background.inputs[1].default_value = .18
            sun.energy = .85
            sun.color = (.62, .76, 1)
            scene.render.filepath = str(output / f"{ID}-school-night.jpg")
            bpy.ops.render.render(write_still=True)
            background.inputs[0].default_value = (.46, .50, .56, 1)
            background.inputs[1].default_value = .65
            sun.energy = 1.7
            sun.color = (1, 1, 1)
    print(f"Verified {probe_count} total ray probes including oblique visibility", flush=True)


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--check-only" in args:
        review(render=False)
        return
    if "--night-only" in args:
        review(night_only=True)
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in args:
        review()
    else:
        check_export_budget()


if __name__ == "__main__":
    main()
