"""Andong Station. Build the visible viaduct and hall as one indexed Blender mesh.

Lengths are in metres, X east and Z south in the station's own frame.
The two platforms and tracks come from the live railway. See station.mjs.
"""
import bpy
import json
import sys
from math import cos, pi, sin, sqrt

source, result = sys.argv[sys.argv.index("--") + 1:]
with open(source, encoding="utf8") as f:
    cfg = json.load(f)
colours = cfg["colours"]
hall = cfg["hall"]
F, E, W = hall["floor"], hall["front"], hall["back"]
N, S = hall["north"], hall["south"]
vertices, faces, groups = [], [], []
indices = {}


def index(p):
    x, y, z = p
    v = (x, -z, y)
    if v not in indices:
        indices[v] = len(vertices)
        vertices.append(v)
    return indices[v]


def face(col, corners, fine=False):
    faces.append([index(p) for p in corners])
    groups.append((int(fine), colours[col]))


def east(x, y, top, z, end, col, fine=False, sign=1):
    face(col, [(x, y, z), (x, top, z), (x, top, end), (x, y, end)][::sign], fine)


def north(z, x, end, y, top, col, fine=False, sign=1):
    face(col, [(x, y, z), (x, top, z), (end, top, z), (end, y, z)][::sign], fine)


def deck(y, x, end, z, back, col, fine=False, sign=1):
    face(col, [(x, y, z), (x, y, back), (end, y, back), (end, y, z)][::sign], fine)


def box(x, end, y, top, z, back, col, fine=False, omit=""):
    if "e" not in omit:
        east(end, y, top, z, back, col, fine)
    if "w" not in omit:
        east(x, y, top, z, back, col, fine, -1)
    if "n" not in omit:
        north(z, x, end, y, top, col, fine)
    if "s" not in omit:
        north(back, x, end, y, top, col, fine, -1)
    if "u" not in omit:
        deck(top, x, end, z, back, col, fine)
    if "d" not in omit:
        deck(y, x, end, z, back, col, fine, -1)


def blade(y, top, z, end, x, back, col, fine=False):
    # Hollow louvres. Only their three exposed faces catch sunlight.
    box(x, back, y, top, z, end, col, fine, "wud")


def column(x, z, bottom, top, radius, col):
    def pt(i, y):
        a = (i + .5) * pi / 6
        return (x + radius*cos(a), y, z + radius*sin(a))
    for i in range(12):
        face(col, [pt(i, bottom), pt(i, top), pt(i+1, top), pt(i+1, bottom)])


def entrance(z):
    # Stainless vestibule. Recesses, clear strip and two sliding leaves
    # remain visible when small glazing bars are suppressed.
    a, b = z - 3.12, z + 3.12
    D = 19.0
    box(E, D+.04, F, F+3.44, a, b, "reveal", omit="wed")
    for i in range(6):
        l = a + 1.04*i
        east(D, F, F+2.7, l, l+1.04, "door" if 1 < i < 4 else "foyer")
        east(D, F+2.7, F+3.44, l, l+1.04, "celadon", True)
        east(D+.028, F+1.02, F+1.13, l, l+1.04, "frost")
        east(D+.028, F+.035, F+.17, l, l+1.04, "bronze", True)
        if i in (2, 3):
            u = z + (i-2.5)*.48
            box(D+.045, D+.102, F+.84, F+1.69, u-.028, u+.028, "brass", True)
    for i in range(7):
        u = a+i*1.04
        w = .077 if i in (0, 2, 4, 6) else .037
        blade(F, F+3.46, u-w, u+w, D-.03, D+.055, "sash")
    for h in (2.64, 3.37):
        box(D, D+.09, F+h, F+h+.097, a-.08, b+.08, "sash", omit="wns")
    box(E, D+.38, F+3.46, F+3.68, a-.27, b+.27, "copper", omit="w")
    deck(F+3.45, D+.11, D+.27, a+.06, b-.06, "strip", True, -1)


def concourse():
    box(W, E-.04, -6, 2.72, N, S, "limestone", omit="eud")
    east(E-.03, -6, F+.27, N, S, "granite")
    east(E-.03, F+.27, .33, N, S, "foyer")
    for i in range(25):
        z = N + (S-N)*(i+.5)/25
        if min(abs(z-d) for d in hall["doors"]) < 3.15:
            continue
        blade(F+.14, .35, z-.043, z+.043, E-.05, E+.069, "sash")
        for u in (.15, 1.85, 2.71, 3.64):
            east(E+.012, F+u, F+u+.06, max(N, z-1.04), min(S, z+1.04), "sash", True)
        east(E+.016, F+.25, F+.95, max(N, z-1), min(S, z+1), "amber", True)
    # Narrow high strip of windows and layered stone spandrel under the deck.
    for y, h, c in ((.33, .44, "clay"), (.77, .41, "limestone"),
                    (1.18, .58, "celadon"), (1.76, .21, "bronze"), (1.97, .63, "clay")):
        east(E, y, y+h, N, S, c)
        for z, sign in ((N-.02, 1), (S+.02, -1)):
            north(z, W, E, y, y+h, c, False, sign)
        east(W-.01, y, y+h, N, S, c, False, -1)
    for i in range(20):
        z = N+i*2.58
        blade(1.17, 1.8, z, z+.125, E-.01, E+.08, "bronze", True)
    for z in (N, S-.46, -26, -10.6, -.5, 10.6):
        box(E-.04, E+.15, -4.85, 2.5, z, z+.46, "clay", omit="wud")
    # Repeated deep reveals around the south corner, seen across the
    # opening. A darker service wall and windows on the west elevation.
    for z, sign in ((N-.024, 1), (S+.024, -1)):
        for i in range(8):
            x = W+4.2*i+.34
            north(z, x, x+3.54, F+.48, .08, "side", False, sign)
            for u in (.1, 1.2, 2.3, 3.41):
                north(z-sign*.03, x+u, x+u+.067, F+.48, .08, "bronze", True, sign)
            north(z-sign*.02, x, x+3.54, F+1.84, F+1.94, "bronze", True, sign)
            north(z-sign*.025, x-.12, x+3.66, .08, .26, "copper", False, sign)
    for i in range(10):
        z = N+i*5.16+.63
        east(W-.02, -1.4, .12, z, z+3.88, "side", False, -1)
        east(W-.03, -1.51, -1.39, z-.1, z+3.98, "bronze", True, -1)
    for z in hall["doors"]:
        entrance(z)


def shelter():
    box(E, hall["curb"], -5.5, F, -25, 17.4, "granite", omit="uw")
    deck(F, E, hall["curb"], -25, 17.4, "square")
    for z in hall["doors"]:
        deck(F+.011, 19.28, 22.38, z-.252, z+.252, "tactile", True)
        for x in (19.28, 21.96):
            deck(F+.015, x, x+.42, z-.61, z+.61, "honey", True)
    box(E-.01, 22.65, .19, .42, -25, 15, "bronze", omit="w")
    box(E-.01, 22.71, .42, .56, -25.12, 15.12, "zinc", omit="wd")
    east(22.662, .26, .345, -25, 15, "frost")
    for i in range(10):
        z = -25+i*4
        deck(.178, 18, 22.29, z+.13, z+3.87, "soffit", False, -1)
        for x in (19.58, 21.8):
            deck(.16, x, x+.16, z+.59, z+3.41, "strip", True, -1)
        north(z, E, 22.6, .08, .2, "sash", True)
    for z in hall["posts"]:
        column(21.4, z, F, .19, .196, "copper")
        column(21.4, z, F, F+.61, .232, "granite")
        box(18.15, 22.51, -.015, .175, z-.13, z+.13, "bronze", True, "u")

def viaduct_approach():
    # Two existing live pier centres in rw_9_6. A plinth wraps each
    # footing, even when the loose railway tile is not resident.
    for x, z, foot in hall["feet"]:
        box(x-1.49, x+1.49, foot-.52, foot+.46, z-1.29, z+1.29, "granite", omit="d")
        box(x-1.15, x+1.15, foot+.46, 2.61, z-.99, z+.99, "concrete", omit="ud")
        for side in (-1, 1):
            east(x+1.16*side, foot+.5, foot+.72, z-.98, z+.98, "joint", True, side)
            north(z+.999*side, x-1.15, x+1.15, foot+.5, foot+.72, "joint", True, -side)

    # The narrow painted strip on the approach climbs west. Locate each
    # vertex in the same two planes as the apron grid, not along the rails.
    def stripe(z, end, y, col, fine):
        def point(u, v):
            x = u-1.8
            return (x*cos(.0455)-v*sin(.0455), y+max(0, 12.2388434-u)*.05,
                    x*sin(.0455)+v*cos(.0455))
        for a, b in ((-17.76, 12.2388434), (12.2388434, 22.24)):
            face(col, [point(a, z), point(a, end), point(b, end), point(b, z)], fine)
    stripe(25.2, 34.7, -3.911, "tar", False)
    stripe(29.22, 30.15, -3.887, "jade", False)
    for z in (26.03, 33.82):
        stripe(z, z+.12, -3.895, "edge", True)

    # Return the folded metal under the front face of the screen.
    for i in range(194):
        z = N+.41*i
        box(16.91, 17.90, 2.34, 2.56, z, z+.07, "bluegrey", i % 3 != 0, "uw")
    # The windscreen rises above the parapet of the live viaduct.
    for side in (-1, 1):
        for i in range(32):
            z = -34.35+2.495*i
            east(17.25*side, 8.36, 9.94, z, z+2.495, "upper", False, side)
            east(17.344*side, 8.35, 10.02, z, z+.1, "silver", False, side)
        box(side*17.25-.107, side*17.25+.107, 9.91, 10.03, -34.4, 45.6, "zinc", omit="ns")
        for h in (6.29, 8.09, 9.57):
            east(17.373*side, h, h+.047, -34.3, 45.5, "alloy", True, side)
        # Red-brown capitals, horizontal ties, glazing uprights and a
        # shallow lattice in the shadow gap. No column in a running track.
        for h, col in ((10.82, "bronze"), (11.08, "maroon"), (12.51, "bluegrey")):
            box(16.71*side-.103, 16.71*side+.103, h, h+.14, -3.9, 46.9, col, omit="ns")
        for i in range(20):
            a, b = -3.9+i*2.54, -3.9+(i+1)*2.54
            h, t = (11.22, 12.51) if i % 2 == 0 else (12.51, 11.22)
            x = 16.68*side
            face("bronze", [(x, h-.06, a), (x, h+.06, a),
                            (x, t+.06, b), (x, t-.06, b)][::side], True)
            if i % 2 == 0:
                box(x-.07, x+.07, 9.99, 12.55, a, a+.122, "maroon", True, "ud")
        # Recessed fittings hung below both platform canopies.
        x = 8.25*side
        for i in range(15):
            z = -59+i*10
            for d in (-1.56, 1.56):
                a = x+d
                deck(10.35, a-.14, a+.14, z, z+5.9, "sash", True, -1)
                deck(10.32, a-.09, a+.09, z+.09, z+5.81, "strip", True, -1)


def caption():
    # The existing station name sits on the blades. On site the Korean
    # name has a much smaller second line, legible only from the pavement.
    curve = bpy.data.curves.new("Station caption", "FONT")
    curve.body = "Andong Station"
    curve.size = .553
    curve.resolution_u = 3
    curve.fill_mode = "BOTH"
    text = bpy.data.objects.new("Caption", curve)
    bpy.context.collection.objects.link(text)
    bpy.context.view_layer.update()
    mesh = text.to_mesh()
    mesh.calc_loop_triangles()
    def letter(i):
        a, b, _ = mesh.vertices[i].co
        return (18.859, 2.837+b, 32.39-a)
    for t in mesh.loop_triangles:
        # Blender's flat glyph tessellation includes collinear split
        # edges. Drop only subpixel slivers before the 1/256 m bake.
        a, b, c = [letter(i) for i in t.vertices]
        area = (b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2])
        if abs(area) > .00009:
            face("title", [a, b, c], True)
    text.to_mesh_clear()
    bpy.data.objects.remove(text, do_unlink=True)
    # Hand laid strokes of 安東驛. The sign uses a short interpunct space.
    glyphs = [
        [[(7, 0), (8, 2)], [(1, 5), (1, 2), (14, 2), (14, 5)], [(0, 7), (15, 7)],
         [(7, 4), (4, 10), (13, 14)], [(11, 7), (10, 10), (7, 13), (1, 15)]],
        [[(0, 2), (15, 2)], [(2, 10), (2, 4), (13, 4), (13, 10), (2, 10)],
         [(2, 7), (13, 7)], [(7.5, 0), (7.5, 15)], [(6, 10), (3, 13), (0, 14)],
         [(9, 10), (12, 13), (15, 14)]],
        [[(6, 1), (1, 1), (1, 9), (6, 9), (5.6, 15), (4, 15)],
         [(1, 3.6), (5.5, 3.6)], [(1, 6.3), (5.5, 6.3)], [(3.4, 1), (3.4, 9)],
         [(0, 13.6), (.7, 10.5)], [(2, 10.5), (2, 13)], [(3.2, 10.5), (3.6, 12.5)],
         [(4.6, 10.5), (5, 12)], [(7, 4), (7, .8), (14.5, .8), (14.5, 4), (7, 4)],
         [(9.5, .8), (9.5, 4)], [(12, .8), (12, 4)], [(7, 6), (15, 6)],
         [(6.2, 8), (15.7, 8)], [(10.8, 4), (10.8, 8)], [(8.3, 8), (9.1, 10.4)],
         [(13.3, 8), (12.5, 10.4)], [(7, 10.4), (15, 10.4)], [(6.5, 12.7), (15.4, 12.7)],
         [(10.8, 10.4), (10.8, 15.7)]]
    ]
    for i, glyph in enumerate(glyphs):
        for line in glyph:
            for (x, y), (u, v) in zip(line, line[1:]):
                n = .4/sqrt((x-u)**2+(y-v)**2)
                dy, dx = n*(x-u), n*(v-y)
                def at(s, h):
                    return (18.855, 3.183-h*.022, 28.19-i*.425-s*.022)
                face("title", [at(x+dx, y+dy), at(u+dx, v+dy),
                               at(u-dx, v-dy), at(x-dx, y-dy)], True)


def viaduct():
    # The row of piers occupies just one end of the opening. The shafts
    # have splayed caps so the eye can still follow the path to the west.
    for x in hall["piers"]:
        z = 41.6
        column(x, z, -5.5, 1.16, 1.12, "concrete")
        column(x, z, -.06, .065, 1.137, "joint")
        for i in range(12):
            def cap(j, r, y):
                a = (j+.5)*pi/6
                return (x+r*cos(a), y, z+r*sin(a))
            face("limestone", [cap(i, 1.12, 1.16), cap(i, 2.07, 2.6),
                               cap(i+1, 2.07, 2.6), cap(i+1, 1.12, 1.16)])
    box(-17.8, 17.8, 2.91, 4.29, -34.4, 45.6, "concrete")
    for x in range(-16, 17, 4):
        box(x-.58, x+.58, 2.52, 2.91, 17.6, 45.5, "granite", omit="u")
        for z in (19, 28.7, 38.4):
            deck(2.50, x-.109, x+.109, z, z+4, "strip", True, -1)
    for x in (-17.25, 17.25):
        box(x-.56, x+.56, 4.08, 5.7, -34.4, 45.6, "granite", omit="d")
        box(x-.72, x+.72, 5.49, 5.76, -34.5, 45.7, "capping", omit="d")
        sign = 1 if x > 0 else -1
        east(x, 5.76, 8.31, -34.28, 45.48, "glass", False, sign)
        for y in (5.88, 7.27, 8.3):
            box(x-.107, x+.107, y, y+.114, -34.4, 45.6, "zinc", omit="ns")
        for i in range(33):
            z = -34.35+2.495*i
            east(x+.094*sign, 5.76, 8.4, z, z+.105, "silver", False, sign)
            east(x-.041*sign, 5.76, 8.4, z, z+.09, "sash", True, -sign)
    # Folded blades in front of the fascia. Intermediate fins are drawn
    # only at street distance. The name is on the open side of the hall.
    east(17.91, 2.49, 5.52, N, 45.6, "screen")
    for i in range(194):
        z = N+.41*i
        fine = i % 3 != 0
        r = 18.32+.36*min(1, max(0, (z-13)/6))
        side = .07
        face("alloy", [(r, 2.56, z), (r, 5.51, z), (r, 5.51, z+side), (r, 2.56, z+side)], fine)
        for u, c, sign in ((z, "bluegrey", 1), (z+side, "zinc", -1)):
            face(c, [(17.88, 2.39, u), (17.88, 5.51, u),
                     (r, 5.51, u), (r, 2.56, u)][::sign], fine)
        face("capping", [(17.88, 2.39, z), (r, 2.56, z),
                         (r, 2.56, z+side), (17.88, 2.39, z+side)], fine)
    for y in (2.66, 4.94):
        east(18, y, y+.104, N, 45.6, "sash", True)


def canopy():
    # A shallow arch over both island platforms. On the outer sections
    # the two bands separate, exposing the tracks. Keep above the platform
    # roof supplied by railways.js and outside both wire corridors.
    r = cfg["roof"]
    crown = [(r["z0"], 13.19), (-41, 13.19), (-25, 13.25), (-14, 13.41),
             (r["m0"], 13.69), (6, 14.13), (14, 14.53), (21, 14.69),
             (27, 14.68), (35, 14.35), (r["m1"], 13.79),
             (59, 13.35), (72, 13.19), (r["z1"], 13.19)]
    for (u, p), (v, q) in zip(crown, crown[1:]):
        centre = r["m0"] <= u < r["m1"]
        bands = [(-17.4, 17.4)] if centre else [(-13.58, -3.1), (3.1, 13.58)]
        for a, b in bands:
            def panel(x0, x1, y, col, fine=False, sign=1):
                face(col, [(x0, p+y, u), (x0, q+y, v), (x1, q+y, v), (x1, p+y, u)][::sign], fine)
            panel(a, b, 0, "pearl")
            panel(a, b, -.29, "soffit", False, -1)
            for x, side in ((b, 1), (a, -1)):
                face("silver", [(x, p-.37, u), (x, p+.04, u),
                                (x, q+.04, v), (x, q-.37, v)][::side])
                face("maroon", [(x, p-.54, u), (x, p-.37, u),
                                (x, q-.37, v), (x, q-.54, v)][::side])
            for z, y, sign in ((u, p, 1), (v, q, -1)):
                if z in r.values():
                    north(z, a, b, y-.36, y, "capping", False, sign)
            count = 28 if centre else 8
            for i in range(1, count):
                x = a+i*(b-a)/count
                panel(x-.042, x+.042, .024, "seam", True)
            for x in ((-15, 15) if centre else ((a+b)*.5,)):
                panel(x-.073, x+.073, -.316, "strip", True, -1)
    # Columns over the centre of each platform. Brackets and truss are
    # above the live shelter so the passenger loading gauge stays free.
    for side in (-1, 1):
        x = side*8.25
        for z in range(-62, 99, 10):
            (u, p), (v, q) = next((a, b) for a, b in zip(crown, crown[1:]) if a[0] <= z < b[0])
            y = p+(q-p)*(z-u)/(v-u)-.29
            box(x-.19, x+.19, 6.46, y, z-.2, z+.2, "maroon", omit="ud")
            lo, hi = (x-5.28, x+5.28)
            if r["m0"] < z < r["m1"]:
                lo, hi = sorted((0, side*17.4))
            box(lo, hi, y-.36, y+.035, z-.13, z+.13, "maroon",
                omit="uw" if lo == 0 else "ue" if hi == 0 else "u")
            for out in (-1, 1):
                end = x+2.88*out
                face("copper", [(x, y-1.6, z), (x, y-1.31, z),
                                (end, y-.17, z), (end, y-.46, z)], True)
    # Visible through the glass barrier.
    for side in (-1, 1):
        for z in (-21, 10):
            x = side*8.25
            box(x-1.39, x+1.39, 6.61, 10.39, z, z+7, "celadon", omit="d")
            box(x-1.48, x+1.48, 10.35, 10.57, z-.09, z+7.09, "bronze", omit="d")
            for i in range(6):
                east(x+side*1.41, 6.81, 10.4, z+i*1.38, z+i*1.38+.075, "sash", True, side)


concourse()
shelter()
viaduct()
canopy()
viaduct_approach()
caption()

mesh = bpy.data.meshes.new("Andong viaduct, hall and platforms canopy")
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate(verbose=True) or len(mesh.polygons) != len(groups):
    raise ValueError("Invalid station mesh")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()


def local(i):
    x, b, y = mesh.vertices[i].co
    return [round(x, 5), round(y, 5), round(-b, 5)]


parts = [[*groups[t.polygon_index], *map(local, t.vertices)] for t in mesh.loop_triangles]
with open(result, "w", encoding="utf8") as out:
    json.dump(parts, out, separators=(",", ":"))
