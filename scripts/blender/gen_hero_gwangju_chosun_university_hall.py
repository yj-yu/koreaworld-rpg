"""Chosun University Main Hall, Gwangju. Metres. Blender 4.3.

Run the companion schools-west/gwangju-chosun-university-hall.mjs for release.
The existing placement is the source of the mapped front lines, the local
coordinate system, the collision footprint and the old terrain samples.
All facade dimensions and the rear are estimates. Photo references in manifest.
"""
import json
import math
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "gwangju-chosun-university-hall"
SITE = json.loads((ROOT / f"scripts/regional-landmarks/bespoke/{ID}.json").read_text())
WALLS = SITE["meta"]["coll"]
RNG = Random(1954)
assert len(WALLS) == 21 and SITE["meta"]["ry"] == -1.4

# A school window, its blind and its transoms use the same pattern on every
# floor. The recess, the arched heads and the sills have geometry of their own.
PLASTER, TRIM, RETURN, SHEET, GLASS, BLIND, LIT, LANCET = range(8)
REAR, DOOR, STONE, GRILLE, DRUM, DRUM_LIT, ROOF, METAL = range(8, 16)
# Day colour, roughness, metalness, light after dusk. No downloaded imagery.
FINISHES = (
    ("f1ede5", .85, .00, "7d807f"), ("fffdf6", .75, .01, "888988"),
    ("d2cfc6", .88, .00, "252728"), ("abb6c1", .53, .41, "000000"),
    ("465564", .23, .18, "000000"), ("8b928e", .36, .08, "000000"),
    ("737e82", .26, .15, "f7d999"), ("384757", .32, .12, "000000"),
    ("63717a", .31, .13, "000000"), ("354552", .19, .26, "856b4c"),
    ("9a9390", .85, .02, "090807"), ("8e9598", .6, .32, "000000"),
    ("455c66", .24, .17, "000000"), ("657680", .24, .17, "f7dba7"),
    ("929fa9", .62, .18, "000000"), ("b8bfc2", .44, .55, "0f1012"),
)


def rgb(code):
    return tuple(n / 255 for n in bytes.fromhex(code))


def paint(k, x, y):
    """Pixel coordinates in an original 64 by 64 finish swatch, bottom up."""
    base = FINISHES[k][0]
    gain = 1
    if k in (GLASS, BLIND, LIT, LANCET):
        gain = .84 + y / 190
        if k == BLIND and y > 22:
            gain = 1.19 if y % 3 else .99
        if x in (31, 32) or y in (20, 21, 47, 48) or x < 3 or x > 60 or y < 3 or y > 60:
            return rgb("cccac0")
        if y in (19, 46) or x in (3, 33):
            gain *= .67
    elif k in (DOOR, REAR, DRUM, DRUM_LIT):
        step = 32 if k == DOOR else 16
        gain = .81 + .18 * (x // step % 2) + y / 280
        if x % step < 2 or y in (0, 1, 62, 63) or (k == DOOR and y in (13, 14, 48, 49)):
            return rgb("c1c8c6")
    elif k == SHEET:
        # Shadow and shine of the standing seams down the roof pitch.
        gain = (.63, 1.14, 1, .98, .99, .98, .99, .94)[x % 8]
    elif k == STONE:
        gain = .9 if y % 20 == 0 or (x + (y // 20) * 13) % 32 == 0 else 1
    elif k == GRILLE:
        gain = .6 if y % 4 in (0, 1) else 1
    elif k in (PLASTER, RETURN):
        gain = .96 if y % 6 == 0 or (x + (y // 6) * 8) % 16 == 0 else 1
    return tuple(min(v * gain, 1) for v in rgb(base))


def image(name, size, sample, raw=False):
    data = bpy.data.images.new(name, width=size, height=size, alpha=False)
    if raw:
        data.colorspace_settings.name = "Non-Color"
    px = []
    for y in range(size):
        for x in range(size):
            values = sample(x, y)
            px.extend(values)
            px.append(1)
    data.pixels.foreach_set(px)
    data.update()
    data.pack()
    return data


def material():
    mat = bpy.data.materials.new("Lime render, metal, glazing and night glow")
    mat.use_nodes = True
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    shader = nodes.get("Principled BSDF")

    def texture(data):
        node = nodes.new("ShaderNodeTexImage")
        node.image = data
        node.interpolation = "Closest"
        node.extension = "EXTEND"
        return node.outputs["Color"]

    def k(x, y):
        return x // 64 + 4 * (y // 64)

    tiles = image("Hall finishes", 256, lambda x, y: paint(k(x, y), x % 64, y % 64))
    pbr = image("Wall and glass", 4, lambda x, y: (1, *FINISHES[x + y * 4][1:3]), True)
    # Same alignment and frame pattern as the daylight panes. Mullions stay dark.
    def glow(x, y):
        cell = k(x, y)
        if cell in (LIT, DRUM_LIT, DOOR) and paint(cell, x % 64, y % 64)[0] > .68:
            return (0, 0, 0)
        return rgb(FINISHES[cell][3])
    night = image("West elevation floodlight and occupied rooms", 256, glow)
    link(texture(tiles), shader.inputs["Base Color"])
    split = nodes.new("ShaderNodeSeparateColor")
    link(texture(pbr), split.inputs[0])
    link(split.outputs[1], shader.inputs["Roughness"])
    link(split.outputs[2], shader.inputs["Metallic"])
    link(texture(night), shader.inputs["Emission Color"])
    shader.inputs["Emission Strength"].default_value = 1
    return mat


verts, faces, uvs, tiers = [], [], [], []
UV = ((0, 0), (1, 0), (1, 1), (0, 1))


def face(k, points, coords=UV, *, tier=0):
    # The local game plane is X right, Z towards the west approach, Y up.
    # Convert it to Blender once. Exporting +Y up restores the game axes.
    # 0 common to both distances, 1 near detail, 2 distant surfaces.
    tiers.extend([tier] * len(points))
    i = len(verts)
    verts.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(i, len(verts))))
    for u, v in coords[:len(points)]:
        uvs.append(((64 * (k % 4) + 1.5 + 61*u) / 256,
                    (64 * (k // 4) + 1.5 + 61*v) / 256))


class Plane:
    """Basis of a facade from its left to its right corner as seen on approach."""
    def __init__(self, p, q):
        self.p = Vector(p)
        tangent = Vector(q) - self.p
        self.w = tangent.length
        self.t = tangent.normalized()
        self.n = Vector((-self.t.y, self.t.x))

    def at(self, u, d=0):
        return self.p + u * self.t + d * self.n

    def __call__(self, u, y, d=0):
        x, z = self.at(u, d)
        return x, y, z

    def panel(self, k, a, b, y, h, d=0, *, tier=0):
        if b > a + .005 and h > y + .005:
            face(k, [self(a, y, d), self(b, y, d), self(b, h, d), self(a, h, d)], tier=tier)

    def ledge(self, k, a, b, y, h, back, front, ends=False):
        tier = 1 if min(h-y, b-a) < .30 else 0
        self.panel(k, a, b, y, h, front, tier=tier)
        face(k, [self(a, h, front), self(b, h, front), self(b, h, back), self(a, h, back)], tier=tier)
        face(RETURN, [self(a, y, back), self(b, y, back), self(b, y, front), self(a, y, front)], tier=tier)
        if ends:
            for u, v, w in [(a, front, back), (b, back, front)]:
                face(k, [self(u, y, v), self(u, y, w), self(u, h, w), self(u, h, v)], tier=tier)


def openings(f, a, b, y, h, n, *, depth=.19, entrance=False, width=1.05):
    """Wall piers with actual openings. One continuous spandrel between rows."""
    # Beyond 493 m keep identical window counts and lighting. Collapse the
    # 19 cm deep reveals into a flush pane and a solid backing for oblique views.
    f.panel(PLASTER, a, b, y, h, tier=2)
    last = a
    for j in range(n):
        u = a + (b - a) * (j + .5) / n
        if entrance and n // 2 - 2 <= j < n // 2 + 2:
            continue
        k = RNG.choices([GLASS, BLIND, LIT], weights=[56, 29, 15])[0]
        l, r = u - width / 2, u + width / 2
        f.panel(PLASTER, last, l, y, h, tier=1)
        f.panel(k, l, r, y, h, -depth, tier=1)
        f.panel(k, l, r, y, h, .025, tier=2)
        for x, v, w in [(l, -depth, 0), (r, 0, -depth)]:
            face(RETURN, [f(x, y, v), f(x, y, w), f(x, h, w), f(x, h, v)], tier=1)
        face(RETURN, [f(l, h), f(r, h), f(r, h, -depth), f(l, h, -depth)], tier=1)
        face(TRIM, [f(l, y, .055), f(r, y, .055), f(r, y+.025, -depth), f(l, y+.025, -depth)], tier=1)
        last = r
    f.panel(PLASTER, last, b, y, h, tier=1)


def lancets(f, top, high):
    """Four pointed attic lights per gable. Outer ones have a lower head."""
    for j in (-1.5, -.5, .5, 1.5):
        x = f.w / 2 + j * (1.62 if high else 1.45)
        y = top + (4.7 if high else 1.12)
        h = y + (2.35 if abs(j) < 1 else 1.3)
        r = .51
        coords = [(0, 0), (1, 0), (1, .73), (.84, .89), (.5, 1), (.16, .89), (0, .73)]
        def ring(t, d):
            return [f(x + (2*u-1)*(r+t), y - t + (h-y+2*t)*v, d) for u, v in coords]
        face(RETURN, ring(.135, .055), coords, tier=1)
        face(LANCET, ring(0, .086), coords)
        f.ledge(TRIM, x-r-.14, x+r+.14, y-.12, y, .02, .21)


# Streamed terrain at the two jambs of each pair of doors, in local metres.
# At coll[1, 9, 17], sample f.at(mid + u, .095) for u = -2, 0, 2 plus or
# minus .96 m, rotate by site ry, then subtract terrain at the model origin.
DOOR_GRADES = {
    1: ((-.73, -.98), (-.99, -1.21), (-1.22, -1.39)),
    9: ((-1.44, -1.57), (-1.58, -1.71), (-1.72, -1.88)),
    17: ((-8.46, -8.55), (-8.56, -8.65), (-8.65, -8.75)),
}


def entrance(f, y, wall):
    # Keep the lintel level and the sloping approach walkable between piers.
    # The closed facade needs no extra platform or raised collision surface.
    central = wall == 9
    mid, height = f.w / 2, y + 3.45
    r = 4.55 if central else 4.1
    a, b = mid - r, mid + r
    # The stored wings already include much of the projecting entrance.
    # Keep their overhangs inside the previous lip and clear of the road.
    d = min(4.2, (17.86 - max(f.at(a-.14).y, f.at(b+.14).y)) / f.n.y - .13)
    f.panel(RETURN, mid-3.32, mid+3.32, y-1, height, .05)
    for j, (left, right) in enumerate(DOOR_GRADES[wall]):
        x = mid - 2.96 + j * 2
        level = (left + right) / 2
        sill = level + .16
        # Cut only the kick plate to grade, leaving the glazing rectangular.
        face(METAL, [f(x, left-.05, .095), f(x+1.92, right-.05, .095),
                     f(x+1.92, sill, .095), f(x, sill, .095)])
        f.panel(DOOR, x, x+1.92, sill, height-.37, .095)
        f.ledge(METAL, x+.93, x+1, sill, height-.38, .09, .18)
        for u in (x+.81, x+1.09):
            f.panel(TRIM, u-.022, u+.022, level+.79, level+1.41, .145)
    for x in (a+.21, b-.86):
        f.ledge(TRIM, x, x+.65, y-2.48, height, d-.98, d-.34, True)
        f.ledge(STONE, x-.05, x+.7, y-2.68, y+.31, d-1.05, d-.29, True)
    f.ledge(PLASTER, a, b, height, height+.59, -.08, d, True)
    f.ledge(TRIM, a-.14, b+.14, height+.55, height+.72, -.09, d+.13, True)
    f.panel(RETURN, a, b, height+.11, height+.18, d+.03)
    for x in (mid-2.35, mid, mid+2.35):
        face(LIT, [f(x-.44, height-.04, .43*d), f(x+.44, height-.04, .43*d),
                   f(x+.44, height-.04, .43*d+.24), f(x-.44, height-.04, .43*d+.24)])
    if central:
        for x in (mid-2.1, mid, mid+2.1):
            f.ledge(METAL, x-.04, x+.04, height+.66, height+4.3, d-.27, d-.19, True)


def roof(f, top, peak, depth, high):
    mid = f.w / 2
    face(PLASTER, [f(0, top), f(f.w, top), f(mid, peak)])
    face(RETURN, [f(f.w, top, -depth), f(0, top, -depth), f(mid, peak, -depth)])
    for u in (0, f.w):
        # A projecting metal skin with a broad rake, stepped inner courses and
        # a separate grey drip edge. Both flanks meet at the capped ridge.
        n = math.ceil(depth / 5.5)
        slope = (peak-top)/mid
        def point(x, d, dz=0):
            return f(x, peak-abs(mid-x)*slope+dz, d)
        for i in range(n):
            a, b = -.44-depth + (depth+1.2)*i/n, -.44-depth + (depth+1.2)*(i+1)/n
            face(SHEET, [point(u,a),point(u,b),point(mid,b),point(mid,a)])
        face(RETURN, [point(u,0,-.42),point(mid,0,-.42),point(mid,.76,-.42),point(u,.76,-.42)], tier=1)
        face(METAL, [point(u,-depth-.44,-.38), point(u,.76,-.38),point(u,.76),point(u,-depth-.44)])
        layers = [(.76, 0, -.42, TRIM), (.46, -.42, -.62, PLASTER), (.27, -.62, -.78, TRIM)]
        for d, h0, h1, k in layers[:3 if high else 2]:
            face(k, [point(u,d,h1),point(mid,d,h1),point(mid,d,h0),point(u,d,h0)], tier=int(d < .7))
        face(RETURN, [point(u,-depth-.44,-.42),point(mid,-depth-.44,-.42),
                      point(mid,-depth-.44),point(u,-depth-.44)])
    f.ledge(METAL, mid-.13, mid+.13, peak-.14, peak+.08, -depth-.44, .76, True)


def hall(f, base, eaves, rise, depth, kind, south=False):
    wide, high = kind in ("tall", "centre"), kind != "link"
    n = 12 if wide else 6
    floors = {"tall": 6, "centre": 5, "end": 5, "flank": 5, "link": 4}[kind]
    fh = (eaves-base) / floors
    last = base-.12
    f.panel(STONE, 0, f.w, max(-13.53, base-5), last)
    for i in range(floors):
        y = base + i*fh + .75
        h = min(y + 2.18, base+(i+1)*fh-.31)
        f.panel(PLASTER, 0, f.w, last, y)
        openings(f, 0, f.w, y, h, n, entrance=(wide and i == 0),
                 width=min(1.05, f.w/n*.55))
        last = h
    f.panel(PLASTER, 0, f.w, last, eaves)
    if wide:
        if kind == "centre":
            # Match the actual collision face of the projecting centre doorway.
            c = WALLS[9]["pts"]
            entry = Plane(c[3], c[2])
            entry.ledge(PLASTER, 0, entry.w, base-5, base+3.92, -1.65, 0, True)
            entrance(entry, base-.47, 9)
        else:
            entrance(f, base-.47, 17 if south else 1)
        # Eight additional windows in the broad pediment. The end two are shorter.
        for i in range(8):
            x = f.w * (.203 + .594*i/7)
            f.panel(GLASS if i%3 else BLIND, x-.46, x+.46, eaves+.46, eaves+(2.19 if i in (0, 7) else 2.78), .07)
        for x in (f.w/3, 2*f.w/3):
            f.ledge(PLASTER, x-.25, x+.25, base-.16, eaves+.1, 0, .14, True)
    else:
        for offset, h, d in ((0, .24, .28), (.39, .13, .39)):
            y = eaves - fh + offset
            f.ledge(TRIM, 0, f.w, y, y+h, 0, d)
    for x in (.08, f.w-.4):
        f.ledge(PLASTER, x, x+.32, base-.34, eaves-.28, 0, .12, True)
    lancets(f, eaves, wide)
    roof(f, eaves, eaves+rise, depth, wide)
    if wide:
        c = f.w / 2
        mast = 5.5 if kind == "tall" else 2.5
        f.ledge(METAL, c-.048, c+.048, eaves+rise, eaves+rise+mast, -.98, -.88, True)
    # The hillside face is not visible in the west photographs.
    rear = Plane(f.at(f.w, -depth), f.at(0, -depth))
    rear.panel(RETURN, 0, f.w, max(-13.53, base-5), eaves)
    for i in range(max(0, floors-3), floors):
        y = base + i * fh + .89
        for j in range(3 if wide else 2):
            w = f.w / (3 if wide else 2)
            rear.panel(REAR, w*j+.59, w*(j+1)-.59, y, y+1.82, .07)
    for left in (True, False):
        p = 0 if left else f.w
        side = Plane(f.at(p, -depth), f.at(p)) if left else Plane(f.at(p), f.at(p, -depth))
        side.panel(RETURN, 0, depth, max(-13.53, base-5), eaves-.02)
        if kind == "end" and left != south:
            for i in range(floors):
                y = base + i * fh + .77
                for j in range(11):
                    u = (j+.5) * depth/11
                    side.panel(GLASS if j%3 else BLIND, u-.56, u+.56, y, y+2.1, .05)
            side.ledge(TRIM, 0, depth, eaves-fh, eaves-fh+.33, .02, .41)
        if wide:
            for i in range(floors):
                for j in range(2 if kind == "tall" else 1):
                    x = 1.05 + 2*j
                    u = depth-x if left else x
                    y = base+i*fh+.79
                    side.panel(GLASS, u-.44, u+.44, y, y+2.11, .055)


def rotunda(wall, south):
    # Ten collision samples describe the drum. Its roof edge overhangs by 1.3 m.
    center = sum((Vector(p) for p in wall["pts"]), Vector((0, 0))) / 10
    radius = (Vector(wall["pts"][0])-center).length-.6
    base, top = wall["h"]-16.5, wall["h"]+.25
    floor = max(-13.53, base-6)
    step = math.tau / 20
    angle = -.43 if south else .43

    def point(a, r, y, origin=center):
        return origin.x + math.sin(a)*r, y, origin.y + math.cos(a)*r

    def wrap(a, r1, y1, r2, y2, k, *, tier=0):
        face(k, [point(a,r1,y1), point(a+step,r1,y1), point(a+step,r2,y2), point(a,r2,y2)], tier=tier)

    for i in range(-10, 10):
        a = angle + (i-.5)*step
        if abs(i) <= 6:
            wrap(a, radius, floor, radius, base, STONE)
            for j in range(5):
                y = base + 3.35*j
                k = DRUM_LIT if RNG.random() < .13 else DRUM
                wrap(a, radius, y, radius, y+.97, RETURN)
                wrap(a, radius-.2, y+.97, radius-.2, y+2.3, k)
                wrap(a, radius, y+2.3, radius, y+3.35, RETURN)
                wrap(a, radius+.39, y+.85, radius-.2, y+.97, TRIM)
                wrap(a, radius-.2, y+2.3, radius+.39, y+2.42, RETURN)
                wrap(a, radius, y+.19, radius+.39, y+.53, TRIM, tier=1)
                wrap(a, radius+.39, y+.53, radius, y+.85, PLASTER, tier=1)
            # Free columns outside the ribbon glazing.
            shaft = center + (radius+.41)*Vector((math.sin(a), math.cos(a)))
            for j in range(8):
                u, v = math.tau*j/8, math.tau*(j+1)/8
                face(PLASTER, [point(u,.48,floor,shaft),point(v,.48,floor,shaft),
                               point(v,.43,top,shaft),point(u,.43,top,shaft)])
        else:
            wrap(a, radius, floor, radius, top, RETURN)
            for j in range(2, 5):
                y = base + j*3.35
                wrap(a, radius+.055, y+1, radius+.055, y+2.21, REAR)
        wrap(a, radius-.21, top, radius+1.3, top, RETURN)
        wrap(a, radius+1.3, top, radius+1.3, top+1, PLASTER)
        wrap(a, radius+1.3, top+1, radius+.38, top+1.5, TRIM)
        wrap(a, radius+.38, top+1.5, radius+.38, top+.64, RETURN)
        face(ROOF, [point(a,radius+.38,top+.64), point(a+step,radius+.38,top+.64),
                    (center.x,top+.64,center.y)])
    # A simple, unsigned porch and plant screen, the south return is inferred.
    f = Plane([center.x-4, center.y+radius], [center.x+4, center.y+radius])
    f.ledge(RETURN, 1.06, 6.94, base-2, base+3, -.66, .55, True)
    f.panel(DOOR, 2.03, 5.97, base-.38, base+2.73, .59)
    f.ledge(TRIM, .38, 7.62, base+2.96, base+3.63, -.64, 3.2, True)
    f.ledge(ROOF, .66, 7.34, top+.61, top+1.91, -radius-6, -radius-1, True)
    f.panel(GRILLE, 1.47, 6.55, top+.83, top+1.71, -radius-.94)


def centre():
    # The centre has a wide 12-bay front and two narrower ones. The short
    # projection in the old five-piece ground footprint forms the entry.
    section = Plane(WALLS[7]["pts"][3], WALLS[11]["pts"][2])
    a, b = section.w/2-11.87, section.w/2+11.87
    h = WALLS[9]["h"]
    for l, r, j in ((0,a,8), (b,section.w,10)):
        wall = WALLS[j]
        hall(Plane(section.at(l), section.at(r)), wall["h"]-17.5, wall["h"], 7.45, 18, "flank")
    hall(Plane(section.at(a), section.at(b)), h-21, h, 11.85, 19.4, "centre")


def wing(south):
    # Each long side has an end gable, a tall one, its companion and five low
    # gables. Six gables share the five former terrain sample intervals.
    cells = WALLS[12:19][::-1] if south else WALLS[:7]
    for j, kind in enumerate(("end", "tall")):
        item = cells[j]
        f = Plane(item["pts"][3], item["pts"][2])
        h = item["h"]
        if j == 0:
            hall(f, h-21, h-3.15, 8.21, 27, kind, south)
        else:
            hall(f, h-24.5, h, 13, 32, kind, south)
    p, q = (cells[6], cells[2]) if south else (cells[2], cells[6])
    section = Plane(p["pts"][3], q["pts"][2])
    for i in range(6):
        # Interpolate the existing ground samples without leveling the slope.
        k = 5-i if south else i
        s = k*4/5
        lo, hi = math.floor(s), math.ceil(s)
        h = cells[lo+2]["h"]*(1-s+lo) + cells[hi+2]["h"]*(s-lo)
        f = Plane(section.at(i*section.w/6), section.at((i+1)*section.w/6))
        if k == 0:
            hall(f, h-14, h+3.15, 7.28, 13, "flank")
        else:
            hall(f, h-14, h, 6.26, 13, "link")


def build():
    # The raw interchange includes alternate triangles for both distances.
    # Only the companion packer writes the final game asset.
    if "--" not in sys.argv or len(sys.argv) != sys.argv.index("--")+2:
        raise SystemExit("Supply -- path/to/intermediate.glb or run the companion school builder.")
    output = Path(sys.argv[-1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    centre()
    for south in (False, True):
        wing(south)
        rotunda(WALLS[19+south], south)
    mesh = bpy.data.meshes.new("Nineteen gables and two rotundas")
    mesh.from_pydata(verts, [], faces)
    if mesh.validate() or len(mesh.loops) != len(uvs):
        raise RuntimeError("Bad geometry")
    levels = mesh.attributes.new(name="_TIER", type="FLOAT", domain="POINT")
    levels.data.foreach_set("value", tiers)
    layer = mesh.uv_layers.new(name="Finishes")
    layer.data.foreach_set("uv", [v for uv in uvs for v in uv])
    mesh.materials.append(material())
    obj = bpy.data.objects.new(ID, mesh)
    bpy.context.collection.objects.link(obj)
    print("Triangles", len(mesh.loop_triangles), "faces", len(faces))
    if bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_yup=True,
                                 export_animations=False, export_cameras=False, export_lights=False,
                                 export_tangents=False, export_apply=True, export_attributes=True) != {"FINISHED"}:
        raise RuntimeError("GLB export failed")


if __name__ == "__main__":
    build()
