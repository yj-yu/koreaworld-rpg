"""Author the curved west gallery of BEXCO Exhibition Center 1 in Blender 4.3.

Run through node scripts/gen-haeundae-details.mjs civic-busan-bexco.
The existing hall spline supplies the footprint and ridge in game metres.
BEXCO first hall plan (three entrances) and photo boards (day, dusk, aerial)
https://www.bexco.co.kr/kor/CMS/Contents/Contents.do?mCode=MN051
https://www.bexco.co.kr/kor/CMS/Board/Board.do?mCode=MN236&mode=view&board_seq=13138
https://www.bexco.co.kr/kor/CMS/Board/Board.do?mCode=MN236&mode=view&board_seq=13137
https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=89982

Exterior only. The fins, mast, folded screen, two lit ribbons and suspended
canopy follow the photographs. Spacing, heights including the mast within the
existing skyline, number of leaves, finishes and lighting are estimates.
No photographs, adverts or logos are used in the asset.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, destination = map(Path, sys.argv[sys.argv.index("--") + 1:])
layout = json.loads(source.read_text())
stations, ridge, floor = layout["stations"], layout["ridge"], layout["floor"]
entrances = layout["entrances"]
# Slots in the local procedural atlas. Slot 0 retains the original three finishes.
DOOR, SHADE, ICE, TEAL, RIBBON, DARK, METAL, STONE, LOBBY, FRAME, SOFFIT, LAMP, PLAZA, POST, BLUE = range(1, 16)
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
solids = []


def at(s, o, y):
    """s is in structural bays running south, o in metres towards the square."""
    i = max(0, min(47, math.floor(2 * s)))
    t = 2 * s - i
    x, z, nx, nz = (a + t * (b - a) for a, b in zip(stations[i], stations[i+1]))
    return x + o * nx, y, z + o * nz


def face(slot, points, tint=7, fine=False):
    parts[fine].append((points, slot, tint))


def front(a, b, near, low, top, slot, tint=7, fine=False, lean=0):
    face(slot, [at(a, near, low), at(b, near, low), at(b, near + lean, top),
                at(a, near + lean, top)], tint, fine)


def side(s, back, end, low, top, slot, tint=7, fine=False, rise=0):
    face(slot, [at(s, back, low), at(s, end, low + rise),
                at(s, end, top + rise), at(s, back, top)], tint, fine)


def deck(a, b, back, end, height, slot, tint=7, fine=False, rise=0):
    face(slot, [at(a, back, height), at(b, back, height),
                at(b, end, height + rise), at(a, end, height + rise)], tint, fine)


def block(a, b, back, end, low, top, slot, tint=7, fine=False, lean=0):
    for o in (back, end):
        front(a, b, o, low, top, slot, tint, fine, lean)
    for s in (a, b):
        face(slot, [at(s, back, low), at(s, end, low), at(s, end + lean, top),
                    at(s, back + lean, top)], max(0, tint - 2), fine)
    if low > floor:
        deck(a, b, back, end, low, slot, tint, fine)
    deck(a, b, back + lean, end + lean, top, slot, tint, fine)


def footprint(a, b, back, end, top, low=None):
    inside = [k/2 for k in range(49) if a < k/2 < b]
    path = [a, *inside, b]
    pts = [at(s, o, 0)[::2] for o, run in ((end, path), (back, reversed(path))) for s in run]
    solids.append(dict(pts=pts, h=top, **({"low": low} if low is not None else {})))


# Inclined glass roof on the retained ridge and its upper and lower returns.
# Keep the division points of the original lattice so its ribs still sit on glass.
for k in range(48):
    a, b = k / 2, (k + 1) / 2
    face(ICE, [at(a, -.9, 22.2), at(b, -.9, 22.2), ridge[k+1], ridge[k]], 4 + k*7 % 4)
    front(a, b, -1.5, -9, 0, STONE, 2)
    if k//2 in entrances:
        # Set the leaves behind the plane of the adjoining glazing. The
        # transom and deep soffit close the setback on top.
        l, r = (a+.26, b) if k % 2 else (a, b-.26)
        front(l, r, -1.5, 0, 3.18, LOBBY, 5)
        front(a, b, -1.5, 3.18, 6.7, LOBBY, 5)
    else:
        front(a, b, -1.5, 0, 6.7, LOBBY if 12 <= k < 36 else TEAL, 3 + k*3 % 5)
    deck(a, b, -1.5, 1.18 if 12 <= k < 36 else .45, 6.7, SOFFIT)
    if 12 <= k < 36:
        # Two rows of recessed ribbon windows separated by horizontal sunshades.
        front(a, b, 1.18, 6.7, 8.1, METAL)
        deck(a, b, .48, 1.18, 8.1, METAL)
        for y0, y1 in ((8.1, 12.3), (14.45, 18.68)):
            screen = SHADE if (k + (3 if y0 > 10 else 0)) % 7 in (2, 3, 6) else RIBBON
            front(a, b, .48, y0, y1, screen, 4 + k*3 % 4)
        for y0, y1 in ((12.3, 14.45), (18.68, 20.35)):
            front(a, b, .48, y0, y1, DARK)
        lip = 1.2
    else:
        front(a, b, .45, 6.7, 7.02, METAL)
        deck(a, b, -.28, .45, 7.02, METAL)
        front(a, b, -.28, 7.02, 20.35, TEAL, 4 + k % 4)
        lip = .47
    deck(a, b, -.28, lip, 20.35, METAL, 4)
    front(a, b, lip, 20.35, 22.2, METAL)
    deck(a, b, -.9, lip, 22.2, METAL)

# The north gallery has freestanding light fins. The central strip projects
# beyond the wings. A narrow navy spine terminates in a glazed lantern.
for a, b in ((0, 6), (18, 24)):
    footprint(a, b, -1.5, .45, 7.02, 6.67)
for k in (1, 2, 3, 4, 5, 21, 22, 23):
    block(k-.022, k+.022, -1.48, -.85, -9, 6.7, METAL)
    block(k-.02, k+.02, -.35, .17, 7, 18.95, METAL)
    footprint(k-.022, k+.022, -1.48, -.85, 6.7)
for k in (6, 18):
    side(k, -.28, 1.18, 6.7, 22.2, METAL)
block(5.53, 5.86, -1.46, 1.75, -.4, 37.9, METAL)
front(5.61, 5.78, 1.79, .06, 37.92, DARK)
side(5.526, .54, 1.79, .06, 37.92, DARK)
for y in range(2, 38, 2):
    front(5.53, 5.86, 1.81, y, y + .045, FRAME, 7, True)
    side(5.522, -1.46, 1.81, y, y + .045, FRAME, 7, True)
block(5.609, 5.781, .48, 1.76, 37.9, 38.76, LAMP, 5)
block(5.592, 5.797, .4, 1.85, 38.76, 38.95, DARK)
footprint(5.53, 5.86, -1.46, 1.8, 38.95)

# South blue glass return. Leave the gap below open except at its actual pier.
block(18, 20, -1.2, 6, 8.2, 27.7, BLUE)
for s in (18, 20):
    side(s, -1.2, 6.1, 6.9, 8.21, METAL)
    for y in (10, 13.6, 17.2, 20.8, 24.4):
        side(s + (-.015 if s == 18 else .015), 0, 6.22, y, y+.14, FRAME)
front(18, 20, 6.1, 6.9, 8.21, METAL)
for k in range(18, 20):
    deck(k, k + 1, -1.2, 6.1, 6.9, SOFFIT)
    for y in range(9, 28):
        front(k, k + 1, 6.16, y, y+.095, FRAME, 5, y % 3 != 0)
block(19.6, 20, 2.4, 6, -.4, 6.9, METAL)
footprint(18, 20, -1.2, 6.16, 27.7, 6.87)
footprint(19.6, 20, 2.4, 6, 6.9)

# Paired doors, recessed glass, separate pull bars and shallow shadow reveals.
# The doors stop a walker. No interior is implied by the three entrance groups.
for k in range(6, 18):
    for y in range(9, 21):
        front(k, k+1, .82, y, y+.105, FRAME, 5, y % 3 != 0)
        deck(k, k+1, .47, .83, y+.1, FRAME, 4, True)
    block(k-.012, k+.012, .475, .76, 8.1, 20.35, FRAME, 4, True)
    door = k in entrances
    if door:
        for a in (.24, .76):
            block(k+a-.009, k+a+.009, -2.03, -1.2, floor, 3.18, FRAME)
        block(k+.491, k+.509, -2.03, -1.84, floor, 2.82, FRAME)
        block(k+.23, k+.77, -2.03, -1.17, 2.82, 3.18, METAL)
        for a in (.26, .54):
            deck(k+a, k+a+.2, -1.63, -1.38, 2.805, LAMP)
        front(k+.24, k+.76, -2, .01, 2.82, DOOR)
        for a in (.25, .51):
            block(k+a+.113, k+a+.121, -2.025, -1.91, floor, 2.82, FRAME, 6)
            for s in (k+a+.086, k+a+.151):
                block(s-.0038, s+.0038, -1.787, -1.72, .78, 1.48, FRAME, 7, True)
                for y in (.86, 1.38):
                    block(s-.0035, s+.0035, -2.005, -1.786, y, y+.057, FRAME, 7, True)
        for y in (.16, 1.03, 1.12):
            front(k+.24, k+.76, -1.976, y, y+(.07 if y == .16 else .037), FRAME)
        front(k+.28, k+.72, -1.15, 2.9, 2.96, LAMP)
        footprint(k+.23, k+.77, -2.03, -1.15, 5.51, 2.79)
    else:
        for a in (.08, .5):
            front(k+a, k+a+.42, -1.455, floor, 4.62, STONE if k % 2 else TEAL, 6)
    for y in (3.24, 4.68, 6.03):
        front(k, k+1, -1.372, y, y+.12, FRAME, 6)
    for a in (0, .24, .5, .76):
        front(k+a, k+a+.013, -1.351, 3.18 if door else 0, 6.7, FRAME)
    if not door:
        front(k, k+1, -1.34, 0, .135, FRAME, 5)
    # The soffit slopes up towards the square. Light falls off between lamps.
    deck(k, k+1, .8, 7.46, 5.91, SOFFIT, rise=.94)
    deck(k, k+1, .8, 7.46, 6.16, METAL, 5, rise=.94)
    front(k, k+1, 7.46, 6.77, 7.24, METAL)
    for a in (.13, .39, .65, .91):
        y = 6.16 + .94*a
        front(k, k+1, .8 + 6.66*a, y, y+.23, FRAME, 5, True)
    for a in (.22, .5, .78):
        for s in (k+a-.012, k+a+.012):
            side(s, .79, 7.69, 5.68, 6.09, METAL, 6, True, .974)
        deck(k+a-.012, k+a+.012, .79, 7.69, 5.68, FRAME, 7, True, .974)
    for s in (k+.24, k+.76):
        block(s-.036, s+.036, 6.52, 6.83, 6.42, 6.82, LAMP)
        side(s, 1.16, 6.63, 8.05, 8.14, FRAME, rise=-1.09)
        front(s-.006, s+.006, 6.7, 6.8, 7.36, FRAME)
for k in range(6, 19):
    block(k-.05, k+.05, .26, 1.2, -.17, 6.73, POST, lean=.88)
    block(k-.058, k+.058, .25, 1.27, -.15, .35, STONE)
    for s in (k-.026, k+.026):
        side(s, .8, 7.75, 5.51, 6.4, METAL, 6, rise=.98)
    deck(k-.026, k+.026, .8, 7.75, 5.51, FRAME, rise=.98)
    front(k-.026, k+.026, 7.75, 6.49, 7.38, METAL)
    # The tilted pier projects farther out at camera height. Keep the space
    # by the foot clear and catch the upper section with its own lower edge.
    footprint(k-.058, k+.058, .25, 1.53, 6.73)
    footprint(k-.052, k+.052, 1.51, 2.08, 6.73, 2.48)
footprint(5.97, 18.03, -1.5, 7.76, 7.38, 5.48)

# The square is paved beneath and beyond the canopy, including under the mast.
for j in range(11, 36):
    a, b = j/2, (j+1)/2
    deck(a, b, -2.06, 8.18, floor, PLAZA, 6 + j % 2)
    front(a, b, 8.18, -.23, floor, STONE, 4)
for a in (5.5, 18):
    side(a, -2.06, 8.18, -.23, floor, STONE, 4)

# Triangulate Blender's flat-shaded loops, keeping UV seams and both LODs.
def make_mesh(quads, name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for points, *_ in quads for x, y, z in points], [],
                     [tuple(range(4*i, 4*i+4)) for i in range(len(quads))])
    if mesh.validate(verbose=True):
        raise ValueError("Invalid gallery mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="Swatches")
    for face in mesh.polygons:
        slot = quads[face.index][1]
        for j, (u, v) in zip(face.loop_indices, [(2, 61), (61, 61), (61, 2), (2, 2)]):
            uv.data[j].uv = ((slot % 4 * 64 + u)/255, 1 - (slot//4 * 64 + v)/255)
    mesh.calc_loop_triangles()
    rows = []
    for j, loop in enumerate(mesh.loops):
        x, z, y = mesh.vertices[loop.vertex_index].co
        nx, nz, ny = mesh.polygons[j//4].normal
        u, v = uv.data[j].uv
        rows.append([x, y, -z, nx, ny, -nz, quads[j//4][2], round(255*u), round(255*(1-v))])
    return [rows, [j for tr in mesh.loop_triangles for j in tr.loops]]


meshes = [make_mesh(group, label) for group, label in zip(parts, ("Gallery", "Close-up"))]
destination.write_text(json.dumps({"meshes": meshes, "solids": solids}, separators=(",", ":")))
