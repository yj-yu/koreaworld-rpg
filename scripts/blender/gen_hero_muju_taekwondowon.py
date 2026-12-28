"""Taekwondowon T1 Arena. Run scripts/gen-muju-taekwondowon.mjs.

Angles follow the original roof's 5 degree bays. Heights in this file are
relative to the streamed T1 centre. UV islands and stepped floors share the
same control points as the two exterior approaches in arena-site.mjs.
"""
import json
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

source, target = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
SILVER, LAKE, HONEY, PALE, DOOR, CHARCOAL, STEEL = range(1, 8)
STONE, TREAD, PAVER, BRICK, LAMP, ACCENT, GUIDE, SLOT = range(8, 16)
LOW, HIGH, SLAB = plan['low'], plan['high'], plan['apron']
RIM, R = plan['fascia'], plan['rim']
ROOF, GLASS = plan['roof'], plan['glass']
RAD = pi/180


def quad(points, slot, shade=7, fine=False, uv=(0, 0, 1, 1)):
    if isinstance(uv[0], (int, float)):
        x, y, u, v = uv
        uv = [(x, y), (u, y), (u, v), (x, v)]
    assert len(points) == len(uv) and 0 <= shade <= 7
    parts[int(fine)].append((points, slot, shade, uv))


def p(t, r, y):
    return (r*cos(t*RAD), y, r*sin(t*RAD))


def radius(y):
    return plan['lowR']+(y-LOW)*(R-plan['lowR'])/(RIM-LOW)


def skin(a, b, r, lo, hi, mat, shade=7, fine=False, uv=(0, 0, 1, 1), top=None):
    s = r if top is None else top
    quad([p(b, r, lo), p(a, r, lo), p(a, s, hi), p(b, s, hi)], mat, shade, fine, uv)


def shell(a, b, lo, hi, mat, shade=7, fine=False, inset=0, uv=(0, 0, 1, 1)):
    skin(a, b, radius(lo)+inset, lo, hi, mat, shade, fine, uv, radius(hi)+inset)


def deck(a, b, inside, outside, y, mat, shade=7, fine=False, down=False):
    l, r = (outside, inside) if down else (inside, outside)
    quad([p(a, l, y), p(b, l, y), p(b, r, y), p(a, r, y)], mat, shade, fine)


def side(t, l, r, low, high, mat, shade=7, fine=False):
    quad([p(t, l, low), p(t, r, low), p(t, r, high), p(t, l, high)], mat, shade, fine)


def rod(start, end, radius, mat=STEEL, fine=False, n=5, shade=7):
    """Tubes. Ends are seated in the next bend, shaving off hidden caps."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * radius
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    for l, r in zip(ring, ring[1:] + ring[:1]):
        quad([a+l, a+r, b+r, b+l], mat, shade, fine)




def fairing(a, b, r0, r1, soffit, height):
    # Rounded aluminium overhang with an inset dark reglet at its rolled nose.
    deck(a, b, r0, r1, soffit+height, STEEL, 6)
    deck(a, b, r0, r1, soffit, TREAD, 5, down=True)
    skin(a, b, r1, soffit+.08, soffit+height, SILVER)
    skin(a, b, r1, soffit, soffit+.08, CHARCOAL)
    skin(a, b, r1+.013, soffit+.12, soffit+.155, STEEL, 7, True)
    deck(a+.3, b-.3, r1-1.5, r1-.58, soffit-.024, LAMP, 7, True, down=True)


def waterside(a, b):
    # The glass inclines out over the promenade. The darker suite above
    # the lower canopy breaks the backlit expanse seen from across the pond.
    over = 185 <= a < 225
    glow = HONEY if 225 <= a < 260 else PALE if 205 <= a < 275 else LAKE
    cast = min(7, max(3, round(5.6+1.2*cos(RAD*3*a)+.45*sin(RAD*5*a))))
    if over:
        skin(a, b, 42.08, LOW, 4.68, BRICK, 3)
        shell(a, b, 4.67, 7.5, PALE, 6, uv=(0, .49, 1, .63))
        shell(a, b, 7.5, 11.1, SLOT, 3, uv=(0, .25, 1, .46))
        shell(a, b, 11.1, RIM, glow, cast, uv=(0, .45, 1, 1))
        deck(a, b, 42, radius(4.67), 4.67, CHARCOAL, down=True)
        fairing(a, b, 42, 48.32, 4.67, .34)
        if a % 10 == 5:
            y = ((a-185)//10+.5)/4
            # Sloping red, blue, yellow and charcoal panels below the awning.
            quad([p(a+2.02, 42.19, LOW), p(a+.63, 42.19, LOW),
                  p(a+.08, 42.19, 4.66), p(a+1.47, 42.19, 4.66)],
                 ACCENT, uv=(.1, y, .9, y))
            quad([p(a+2.33, 42.2, LOW), p(a+2.02, 42.2, LOW),
                  p(a+1.47, 42.2, 4.66), p(a+1.78, 42.2, 4.66)], STEEL)

    else:
        shell(a, b, LOW, RIM, glow, cast)
    for y in (5.25, 7.47, 11.03, 14.50, 19.06, 22.34):
        shell(a, b, y, y+.12, CHARCOAL, 7, True, .077)
        shell(a, b, y+.08, y+.143, STEEL, 6, True, .095)
    start = 4.79 if over else LOW
    for t in (a, a+2.5):
        shell(t-.06, t+.06, start, RIM, CHARCOAL, 6, False, .085)
        shell(t-.04, t+.04, start, RIM, STEEL, 6, True, .112)
    if not over:
        for t in (a+.06, a+1.25, a+2.5, a+3.75):
            shell(t-.026, t+.026, LOW, 5.18, STEEL, 7, True, .07)
        shell(a, b, LOW, LOW+.16, STEEL, 5, False, .04)
    if 225 <= a < 265 and a % 10 == 5:
        # Small operable lights in two rows, seen over the water.
        for y in (10.64, 17.04):
            shell(a+.02, a+1.68, y, y+.68, CHARCOAL, 5, True, .164)
            shell(a+.14, a+1.56, y+.11, y+.56, PALE, 6, True, .193,
                  (.1, .5, .27, .54))
    if 230 <= a < 310 and a % 10 == 0:
        rod(p(a, 45.6, LOW), p(a, 43.47, 5.25), .119, STEEL, n=6)


def veil(a, b):
    # Silver-clad side above the square. Narrow recessed daylight slots,
    # slotted vents and the lower service glazing replace the old white fins.
    over = a < 40 or a >= 145
    entry = 75 <= a < 105
    top = ROOF if entry else 8.7 if over else LOW
    if over:
        shell(a, b, LOW, 4.85, BRICK, 4)
        shell(a, b, 4.85, top, LAKE, 4)
        shell(a, b, 4.68, 4.97, STEEL, 6, False, .17)
        if a % 10 == 0:
            y = (a//10 % 4+.5)/4
            shell(a-.3, a+.3, LOW, top, ACCENT, 6, False, .16, (.1, y, .9, y))
    if not entry and a in (5, 15, 20, 35, 50, 70, 105, 130, 150, 160, 310, 330, 345):
        shell(a, a+1.6, top, RIM, SLOT, 7, False, -.04)
        for x in (a, a+1.6):
            quad([p(x, radius(top)-.06, top), p(x, radius(RIM)-.06, RIM),
                  p(x, R+.1, RIM), p(x, radius(top)+.1, top)], CHARCOAL)
        a += 1.6
    shell(a, b, top, RIM, SILVER, 7 if b % 20 else 6)
    if b in (60, 65, 70, 115, 120):
        shell(a+.52, b-.55, 11.9, 13.45, CHARCOAL, 7, False, .045)
        shell((a+b)/2-.04, (a+b)/2+.04, 11.9, 13.45, STEEL, 7, True, .065)
        for j in range(11):
            y = 12.0+.127*j
            shell(a+.54, b-.57, y, y+.066, STEEL, 7, True, .083)


# The existing lobe and PV layout meets the new flared upper edge.
for angle in range(0, 360, 5):
    other = angle+5
    skin(angle, other, 42, -8, LOW+.04, STONE, 4)
    if 180 <= angle < 310:
        waterside(angle, other)
    else:
        veil(angle, other)
    skin(angle, other, R+.04, RIM-.49, RIM-.33, CHARCOAL, 7, True)



def portal(a, b):
    # Glass doors stay closed. A metal shadow box with returns at the sides
    # sets the leaves back behind the overhang. Only the porch is walkable.
    fairing(a, b, GLASS-.14, 51.27, ROOF, .52)
    bottom, cap = HIGH+.11, HIGH+2.58
    skin(a, b, GLASS, HIGH, ROOF+.03, CHARCOAL, 2)
    skin(a+.1, b-.1, GLASS+.06, cap+.11, ROOF-.17, PALE, 5)
    deck(a, b, GLASS+.15, GLASS+.53, cap+.06, STEEL, 4, True)
    skin(a, b, GLASS+.54, cap-.04, cap+.11, STEEL, 7)
    deck(a, b, GLASS+.17, GLASS+.54, cap-.047, LAMP, 7, True, down=True)
    skin(a, b, GLASS+.085, HIGH, bottom, STEEL, 4)
    mid = (a+b)*.5
    for u, v in ((a+.17, mid-.043), (mid+.043, b-.17)):
        skin(u, v, GLASS+.105, bottom, cap-.04, DOOR, 6 if (a//5 + (1 if u>mid else 0)) % 4 == 0 else 7)
        skin(u, v, GLASS+.123, HIGH+1.31, HIGH+1.39, STEEL, 7, True)
        skin(u, v, GLASS+.12, bottom, bottom+.12, STEEL, 6, True)
        t = mid+(.205 if u > mid else -.205)
        for y in (HIGH+.97, HIGH+1.44):
            rod(p(t, GLASS+.105, y), p(t, GLASS+.235, y), .022, STEEL, True, n=4)
        rod(p(t, GLASS+.235, HIGH+.81), p(t, GLASS+.235, HIGH+1.61),
            .032, STEEL, True, n=6)
    skin(mid-.04, mid+.04, GLASS+.132, HIGH, ROOF, STEEL, 5, True)
    for t in (a+.11, b-.11):
        side(t, GLASS+.01, GLASS+.23, HIGH, ROOF, CHARCOAL, 5)
    skin(a, a+.115, GLASS+.233, HIGH, ROOF, STEEL, 6)
    skin(b-.115, b, GLASS+.233, HIGH, ROOF, STEEL, 6)
    for r in (45.25, 48.65):
        deck(a+.18, b-.18, r-.38, r+.38, ROOF-.041, LAMP, 7, True, down=True)


def landing(a, b):
    tie = plan['toe']
    deck(a, b, 43.25, tie, HIGH, TREAD)
    for j in range(1, plan['steps']+1):
        r = tie+(j-1)*plan['run']
        y = HIGH-plan['rise']*j
        skin(a, b, r, y, y+plan['rise'], STONE, 4)
        # A continuous nosing catches indirect light from the canopy.
        skin(a, b, r+.013, y+.114, y+.162, TREAD, 7, True)
        if j < plan['steps']:
            deck(a, b, r, r+plan['run'], y, TREAD, max(3, 7-j//2))
        deck(a, b, r-.102, r, y+plan['rise']+.014, STEEL, 7, True)
    if a in (75, 100):
        t = 75 if a == 75 else 105
        side(t, GLASS-.1, tie, SLAB, HIGH, STONE, 5)
        for j in range(1, plan['steps']):
            r = tie+(j-1)*plan['run']
            side(t, r, r+plan['run'], SLAB, HIGH-plan['rise']*j, STONE, 5)
        for r, y in ((44.98,HIGH),(49.0,HIGH),(tie-.1,HIGH),(tie+2.84,SLAB)):
            rod(p(t,r,y), p(t,r,y+1), .044, STEEL, n=4)
        for dy in (.45,.99):
            rod(p(t,44.98,HIGH+dy), p(t,tie-.1,HIGH+dy), .035, STEEL, n=4)
            rod(p(t,tie-.1,HIGH+dy), p(t,tie+2.84,SLAB+dy), .035, STEEL, n=4)


for angle in range(60, 120, 5):
    other = angle+5
    entrance = 75 <= angle < 105
    # The colour bands and the yellow line continue through all the bays.
    for l, r, mat, shade in ((55.32 if entrance else 42.2, 58.3, BRICK, 6),
                            (58.3, 59.1, STONE, 4), (59.1, 62, PAVER, 7),
                            (62, 62.72, PAVER, 3), (62.72, 66, PAVER, 7)):
        deck(angle, other, l, r, SLAB, mat, shade)
    deck(angle, other, 63.91, 64.23, SLAB+.018, GUIDE, 7, True)
    skin(angle, other, 66, SLAB-.5, SLAB, STONE, 6)
    if entrance:
        landing(angle, other)
        portal(angle, other)
for angle in (60,120):
    side(angle, 42.2, 66, SLAB-.45, SLAB, STONE)
for angle in (75,105):
    side(angle, GLASS-.1, 51.27, ROOF, ROOF+.52, SILVER)
    side(angle, GLASS-.1, radius(ROOF)+.1, HIGH, ROOF, STEEL, 4)
for angle in plan['posts']:
    r = plan['postR']
    rod(p(angle,r,HIGH), p(angle,r+plan['tilt'],ROOF+.06), .233, STEEL, n=10)
    rod(p(angle,r,HIGH), p(angle,r+.106,HIGH+.26), .282, CHARCOAL, True, n=10)
    rod(p(angle,r+.106,HIGH+.26), p(angle,r+.127,HIGH+.31), .26, STEEL, True, n=10)


def beyond(t):
    return 56.4 if 300 <= t <= 310 else 50.35


# Lower crescent: the earlier observation bay is now joined to a complete
# walk from the service side. The railing follows the change in radius.
for a in range(170, 325, 5):
    b = a+5
    ra, rb = beyond(a), beyond(b)
    quad([p(a, 41.82, LOW), p(b, 41.82, LOW), p(b, rb, LOW), p(a, ra, LOW)], BRICK)
    for y0, y1, d, mat, shade in ((-8, LOW-.5, -.37, STONE, 5),
                                  (LOW-.5, LOW+.02, 0, TREAD, 7)):
        quad([p(b, rb+d, y0), p(a, ra+d, y0), p(a, ra+d, y1), p(b, rb+d, y1)], mat, shade)
    quad([p(a, ra-.37, LOW-.5), p(a, ra, LOW-.5), p(b, rb, LOW-.5),
          p(b, rb-.37, LOW-.5)], CHARCOAL)
    if a in (170,320):
        t = 170 if a == 170 else 325
        side(t, 41.9, 50.35, -8, LOW, STONE, 5)
    if 175 <= a < 320:
        for t, radius1 in [(a, ra)]+([(b, rb)] if b == 320 else []):
            rod(p(t, radius1-.19, LOW), p(t, radius1-.19, LOW+1.095), .045, STEEL, n=4)
        for y in (1.09, .81, .54, .27):
            rod(p(a, ra-.19, LOW+y), p(b, rb-.19, LOW+y),
                .041 if y > 1 else .024, STEEL, fine=y < 1, n=4)
        if a%10 == 5:
            # The retaining ribs run to the footing. A narrow strip catches
            # light from the water side instead of lighting the whole wall.
            rod(p(a, ra-.31, -8), p(a, ra-.04, LOW-.44), .173, STONE, True, n=4)
            quad([p(a+.062, ra+.10, LOW-3.56), p(a-.062, ra+.10, LOW-3.56),
                  p(a-.062, ra+.19, LOW-.48), p(a+.062, ra+.19, LOW-.48)],
                 TREAD, 6, True)
for t in range(185, 226, 10):
    rod(p(t,47.25,LOW), p(t,47.25,4.7), .184, STEEL, n=6)
for t in (185,225):
    side(t, 42, 48.32, 4.67, 5.01, SILVER)
def make_mesh(faces, name):
    # Keep every UV seam until triangulation. The common exporter later
    # welds only corners with matching normal, colour and texture coordinates.
    mesh = bpy.data.meshes.new(name)
    verts, indices = [], []
    for points, *_ in faces:
        indices.append(tuple(range(len(verts),len(verts)+len(points))))
        verts.extend((x,-z,y+plan["pivot"]) for x,y,z in points)
    mesh.from_pydata(verts, [], indices)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid T1 mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="T1 surfaces")
    for face in mesh.polygons:
        _, slot, _, coords = faces[face.index]
        for j, (a, b) in zip(face.loop_indices, coords):
            uv.data[j].uv = ((slot % 4 * 64 + 2 + a*59)/255, 1 - (slot//4 * 64 + 61 - b*59)/255)
    mesh.calc_loop_triangles()
    rows = []
    for face in mesh.polygons:
        nx, nz, ny = face.normal
        for j in face.loop_indices:
            x, z, y = mesh.vertices[mesh.loops[j].vertex_index].co
            u, v = uv.data[j].uv
            rows.append([x, y, -z, nx, ny, -nz, faces[face.index][2], round(255*u), round(255*(1-v))])
    print(name, len(mesh.loop_triangles), "triangles")
    return [rows, [j for tri in mesh.loop_triangles for j in tri.loops]]


meshes = [make_mesh(group, name) for group, name in zip(parts, ("T1 Arena", "Entry details"))]
target.write_text(json.dumps(meshes, separators=(",", ":")))
