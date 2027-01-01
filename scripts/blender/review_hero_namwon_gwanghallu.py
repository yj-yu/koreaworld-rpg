"""Check the packed pavilion, pond supports, garden stair and east wing openings and beams.

Use -- --check for geometry only, or -- baseline.glb for the earlier vertical pond pole.
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
stem = "namwon-gwanghallu"
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
baseline = bool(args and args[0] != "--check")
asset = (Path(args[0]).resolve() if baseline else
         root / "public/models/heroes" / f"{stem}.glb")
mode = "before" if baseline else "after"
output = root / "audit/regional-landmarks" / f"{stem}-wing-rake-{mode}"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()


def cast(origin, direction, distance):
    hit, point, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction), distance=distance)
    return point if hit else None


ridges = [cast((x, 0, 15), (0, 0, -1), 6).z for x in (-7, 0, 7)]
assert all(abs(z-target) < .003 for z, target in zip(ridges, (11.996, 11.403, 11.996)))
# The simplifier can collapse the slim timber below the east deck.
# Probe both sides of the packed posts and the neighboring stone corner.
for y in (-5.45, -2.72, 0):
    widths = []
    for z in (.25, .45, 1.45, 2.12):
        ends = [cast((17.35 + sign*.59, y, z), (-sign, 0, 0), .59)
                for sign in (-1, 1)]
        assert all(ends), (y, z, ends)
        widths.append(ends[1].x - ends[0].x)
    expected = (.756, .673, .599, .550) if y == -5.45 else (.690, .408, .382, .364)
    assert all(abs(a-b) < .003 for a, b in zip(widths, expected)), (y, widths)

if not baseline:
    # Protect the three west shoulders, the garden landing and the original
    # 5.79 m plinth edge after simplification and quantization.
    for y in (-2.22, 0, 2.22):
        for z, radius in ((.22, .42), (.43, .330), (1.36, .282), (1.45, .279), (2.19, .253)):
            p = cast((-8.5, y, z), (1, 0, 0), .8)
            assert p and abs(-7.65-p.x-radius) < .004, (y, z, p)
    for x in (10.28, 13.17, 16.06, 17.35):
        plinth = cast((x, -6.1, .09), (0, 1, 0), .35)
        shoe = cast((x, -6.1, .19), (0, 1, 0), .35)
        assert plinth and abs(plinth.y+5.79) < .003, (x, plinth)
        assert shoe and .007 < shoe.y-plinth.y < .018, (x, shoe)
    # Include the stringer lines at the ends of both flights. The walk must
    # stay level across the landing, with no protruding support timbers.
    levels = [(8.71, 1.44), (9.2, 1.44), (11.26, .51), (12.52, .51)]
    for start, height in ((7.30, 2.37), (9.85, 1.44)):
        for i in range(5):
            levels.append((start+.14+i*.28, height-i*.186))
    for y, height in levels:
        for x in (-1.24, .065, 1.37):
            p = cast((x, y, 2.6), (0, 0, -1), 2.4)
            assert p and abs(p.z-height) < .003, (x, y, p)
    print("West profiles, east plinth and 42 garden stair samples passed", flush=True)

    # Back faces on these stone mouldings used to flip with the lettering.
    # Compare geometric normals with the radial direction in Blender space.
    building, = [obj for obj in scene.objects if obj.type == "MESH"]
    world = building.matrix_world
    normal_matrix = world.to_3x3().inverted().transposed()
    for x, y in ((-9.16, -7.52), (9.16, -7.34)):
        count = 0
        for poly in building.data.polygons:
            center = world @ poly.center
            if center.z > .65 or abs(center.x-x) > .28 or abs(center.y-y) > .28:
                continue
            outward = Vector((center.x-x, center.y-y, 0))
            assert (normal_matrix @ poly.normal).dot(outward) > 0, (x, y, center)
            count += 1
        assert count == 7*8*2, (x, y, count)
    print("224 outward pond shoe faces passed", flush=True)

# Probe the exposed shafts without hitting the screen or the rail.
# The last two supports must still leave an open passage between them.
for z in (.25, .65, 1.45, 2.15, 3.25, 3.85, 4.20):
    hits = []
    for i in range(801):
        x = 15.26 + .002*i
        if cast((x, -6.1, z), (0, 1, 0), .95):
            hits.append(x)
    assert cast((16.73, -6.1, z), (0, 1, 0), 1.6) is None
    assert abs((hits[0]+hits[-1])/2 - 16.06) < .006
    print("Support height and width", z, hits[-1]-hits[0])
    assert .27 < hits[-1]-hits[0] < 1.04
for x in (10.28, 13.17, 17.35):
    for z in (1.45, 3.85):
        assert cast((x, -6.1, z), (0, 1, 0), .95)
for x in (10.28, 13.17, 16.06, 17.35):
    arm = cast((x, -6.1, 4.78), (0, 1, 0), .405)
    assert arm is not None

rail = 18.15
# Measure both axes in the packed mesh, independent of panel spacing.
pier_edges = [cast((17.35+side*.55, -5.45, 1.5), (-side, 0, 0), .55).x
              for side in (-1, 1)]
post_edges = [cast((rail+side*.16, -5.75, 2.78), (-side, 0, 0), .16).x
              for side in (-1, 1)]
offset = (sum(post_edges)-sum(pier_edges))/2
print("Corner offset", offset)
assert abs(offset - .80) < .003
for y in (-5.6, -3, -.1):
    edge = cast((18.6, y, 2.31), (-1, 0, 0), 1)
    print("Deck edge", y, edge)
    assert edge and abs(edge.x-rail-.08) < .003

pitch = (rail - 7.65)/15
shoulders = bands = 0
for i in range(15):
    x = 7.65 + pitch*i
    for side in (-1, 1):
        shoulders += cast((x + side*.061, -6, 2.985), (0, 1, 0), .23) is not None
    bands += cast((x, -6, 3.05), (0, 1, 0), .179) is not None
    assert cast((x + pitch/2, -6, 2.555), (0, 1, 0), .35) is None
print("Ridges, shoulder hits, band hits:", ridges, shoulders, bands)
assert (shoulders, bands) == (30, 15)

pitch = 11.5 / 17
shoulders = bands = 0
for i in range(17):
    y = -5.75 + pitch*i
    assert cast((-8.028, y+pitch/2, 2.555), (1, 0, 0), .076) is None
    if i == 0:
        continue
    for side in (-1, 1):
        shoulders += cast((-8.24, y+side*.061, 2.985), (1, 0, 0), .23) is not None
    bands += cast((-8.24, y, 3.05), (1, 0, 0), .179) is not None
print("West shoulder and band hits:", shoulders, bands)
assert (shoulders, bands) == (32, 16)

pitch = 5.99 / 9
shoulders = bands = 0
for i in range(9):
    y = -5.75 + pitch*i
    assert cast((rail+.038, y+pitch/2, 2.555), (-1, 0, 0), .076) is None
    if i == 0:
        continue
    for side in (-1, 1):
        shoulders += cast((rail+.25, y+side*.061, 2.985), (-1, 0, 0), .23) is not None
    bands += cast((rail+.25, y, 3.05), (-1, 0, 0), .179) is not None
print("East shoulder and band hits:", shoulders, bands)
assert (shoulders, bands) == (16, 8)

# Isolate the wing apron from the columns behind it. A clear center
# alone cannot distinguish the narrow old cut from the wider opening.
for east, count, start, span in ((True, 9, -5.75, 5.99), (False, 15, 7.65, rail-7.65)):
    pitch = span / count
    for i in range(count):
        axis = 2.5725
        for fraction, blocked in ((-.30, True), (-.26, False), (.26, False), (.30, True)):
            s = start + (i + .5 + fraction) * pitch
            point = (cast((rail+.05, s, axis), (-1, 0, 0), .10) if east else
                     cast((s, -5.80, axis), (0, 1, 0), .10))
            assert (point is not None) == blocked, (east, i, fraction)

        # The sill hides the lowest 35 mm of the board. Sample the face
        # from outside, stopping short of any posts behind the aperture.
        def blocked_at(mm):
            s = start + (i + .5) * pitch
            z = 2.37 + mm / 1000
            return (cast((rail+.12, s, z), (-1, 0, 0), .16) if east else
                    cast((s, -5.87, z), (0, 1, 0), .16)) is not None

        clear = [mm for mm in range(121, 283) if not blocked_at(mm)]
        assert clear == list(range(min(clear), max(clear)+1))
        print("Opening", east, i, min(clear), max(clear), len(clear))
        assert abs((min(clear)+max(clear))/2 - (axis-2.37)*1000) < 2
        assert abs(len(clear) - 76) <= 3

# Retain the extended east cap and the continuous corner.
for x in (rail-.05, rail, rail+.05):
    for z in (3.02, 3.05, 3.08):
        tip = cast((x, -6.12, z), (0, 1, 0), .45)
        assert tip and abs(tip.y + 5.97) < .003, tip
    assert cast((x, -5.90, 3.12), (0, 0, -1), .2)
    assert not cast((x, -5.90, 2.99), (0, 0, -1), .7)
for i in range(41):
    x = rail-.13+i*.004
    assert cast((x, -5.78, 3.15), (0, 0, -1), .075)

print("Nine east cap ends and 41 corner samples passed", flush=True)

# Probe each exposed edge immediately below and above the ledge.
for y in (-6.71, 1.27):
    for sign in (-1, 1):
        radii = []
        for z in (.11, .135, .145, .22, .48, .62):
            point = cast((18.40+sign*.44, y, z), (-sign, 0, 0), .44)
            radii.append(round(sign*(point.x-18.40), 4))
        print("Wing pole radii", y, sign, radii)
        assert abs(radii[1]-radii[2] - .040) < .005
        assert .085 < radii[-1] < .095

# Compare the two mouldings and the necks between them on the packed mesh.
for x, y in ((-9.16, -7.52), (9.16, -7.34)):
    for sign in (-1, 1):
        radii = []
        for z in (.070, .125, .165, .205, .33, .64, .75):
            hit = cast((x+sign*.4, y, z), (-sign, 0, 0), .4)
            radii.append(round(sign*(hit.x-x), 4))
        print("Pond shoe", x, sign, radii)
        low, waist, upper, neck, body, tip, shaft = radii
        assert low > waist+.022 and upper > max(waist, neck)+.015
        assert body > neck and body > tip > shaft

# Retain the east joint while comparing the southwest head to its old seat.
for side, y0, reach in ((1, -7.34, .65), (-1, -7.52, .49)):
    def beam_xy(d, w):
        return (side*(9.16+.73*d+.684*w), y0-.684*d+.73*w)

    stations = (.24, .4, .58) if side > 0 else (.24, .32, .455)
    for d in stations:
        for w in (-.12, 0, .12):
            point = cast((*beam_xy(d, w), 5.85), (0, 0, 1), .85)
            assert point and abs(point.z-(6.2-.27*d)) < .003, (d, w, point)
    # Stay inside the west fascia when looking back at the outer face.
    offset = .13 if side > 0 else .04
    for w in (-.12, 0, .12):
        for z in (6.08, 6.17, 6.26):
            point = cast((*beam_xy(reach+offset, w), z), (-side*.73, .684, 0), offset+.08)
            assert point and abs(point.x-beam_xy(reach, w)[0]) < .003, point

    crown = 6.455 if side > 0 else 6.387
    clearance = []
    for i in range(round((reach+.44)*100)):
        d = -.438+.01*i
        for j in range(33):
            w = -.158+.316*j/32
            point = cast((*beam_xy(d, w), 8), (0, 0, -1), 2)
            clearance.append(point.z-(crown-.14*d))
    print("Side, tile samples and minimum clearance", side, len(clearance), min(clearance), flush=True)
    assert .001 < min(clearance) < .01

# A-06 and P4093698, compare the pole head to the wing corner.
for side in (-1, 1):
    y = -2.72 + side*3.99
    rake = -.12 if side < 0 and not baseline else 0
    # Sample the exposed shaft independently of the shoe, rail and roof.
    centers = []
    for z in (.65, 1.5, 2.8, 3.9, 4.73):
        edges = [cast((18.4, y+sign*.32, z), (0, -sign, 0), .55).y
                 for sign in (-1, 1)]
        center = sum(edges)/2
        centers.append(center)
        assert abs(center-y-rake*(z-.52)/4.37) < .003, (z, edges)
        assert .15 < edges[1]-edges[0] < .18
    print("Pole centers", side, centers, flush=True)
    # From inside the open-ended shaft the first overhead face must be
    # the sloped seat. Check both sides near the shaft perimeter as well.
    for dx, dy in ((0, 0), (.07, 0), (-.07, 0), (0, .07), (0, -.07)):
        seat = cast((18.4+dx, centers[-1]+dy, 4.73), (0, 0, 1), .10)
        assert seat and 4.755 < seat.z < 4.805, (side, dx, dy, seat)
    for d in (.30, .55, .75, .90, 1.00):
        for w in (-.09, 0, .09):
            xy = (18.4 + .92*d - side*.39*w, y + side*.39*d + .92*w + rake*(1-d/1.02))
            hit = cast((*xy, 4.5), (0, 0, 1), .8)
            on_beam = hit is not None and abs(hit.z - (4.78 + .215*d)) < .003
            assert on_beam, (side, d, w, hit)
    # The head must stay inside both eaves and below the tile surface.
    gaps = []
    for i in range(146):
        d = -.43 + .01*i
        for j in range(11):
            w = -.115 + .023*j
            x = 18.4 + .92*d - side*.39*w
            v = y + side*.39*d + .92*w + rake*(1-d/1.02)
            assert x < 19.61 and abs(v+2.72) < 4.50
            tile = cast((x, v, 7), (0, 0, -1), 3)
            gaps.append(tile.z - (5 + .215*d))
    print("Minimum clearance to tiles", side, min(gaps), flush=True)
    assert min(gaps) > .005

if "--check" in sys.argv:
    print("Geometry checks passed", flush=True)
    sys.exit(0)

scene.render.engine = "CYCLES"
scene.cycles.samples = 16
# Some Blender builds include Cycles but omit the CPU denoiser.
import _cycles
scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.77, 0.82, 0.90, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.48, -0.25))
bpy.context.object.data.energy = 1.65

views = (
    ("pond", (6, -53, 2.1), (4.6, 0, 5.8), 51, (1152, 540)),
    ("east", (27, -6.45, 2.6), (18.4, -6.45, 2.6), 37, (650, 900)),
)
for label, eye, aim, lens, resolution in views:
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.render.filepath = f"{output}-{label}.jpg"
    bpy.ops.render.render(write_still=True)
