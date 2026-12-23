"""Korea Manhwa Museum, Bucheon, with the studio building it is paired with.

Metres. Plan points are (x east, z south) from a point between the two mapped
outlines. From the architect: two slivers that fit together, four and six
levels, south tips floating over glazed lobbies, a sky bridge and a stepped
roof garden. From a satellite view: the white museum roof with its leaf shaped
garden cut, the slate long side of the studio with thin slit windows, its roof
line rising from north to south, the crescent glass roof, the slatted east
terrace and the pale folded south edge. Heights and bays are estimates.
"""
from math import hypot
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import Bay, rect, solid
from gen_hero_incheon_g_tower import clipped
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import ccw, edges, export, offset, railing, ring, start

CX, CZ, BASE = 31, -10, -8.5
MUSEUM = [(.5, 16.8), (4.3, 5.4), (7.5, -2.7), (11.7, -11.4), (16.5, -19.6), (26.8, -34.9), (35.2, -44.3),
          (47.9, -57.6), (51.4, -63.1), (54, -67.9), (58.9, -82.6), (62.6, -101.4), (46.2, -92.7), (40.2, -88.9),
          (27.5, -79.4), (20.8, -73.9), (13.6, -67.1), (6.5, -59.6), (-3.2, -47.6), (-4.4, -30.2), (-4.3, -22),
          (-3, -3.9), (-1.8, 5.3)]
STUDIO = [(13.7, 81), (17.9, 77.3), (42.4, 50.5), (45.2, 36.2), (50, 18.9), (55.9, 2.6), (59.6, -6.2), (67.7, -22.4),
          (43.4, -30), (36.7, -17.3), (34, -11), (28.5, 3.3), (22.3, 22.3), (17.5, 43.8), (16, 52.4), (13.9, 70.7)]
STONES = ['c6c8c5', 'bec1be', 'cccdc9', 'babdbb', 'c3c5c2']
SLATES = ['737c7e', '7a8385', '6d7678', '777f81']
TINTS = ['4c636f', '55707c', '435963', '5e7883']
WHITE, DARK, FRAME = 'e6e8e6', '2f3a41', '8b9498'


def local(plan):
    return ccw([(x-CX, z-CZ) for x, z in plan])


def split(plan, long=5.3, lines=()):
    """Short straight pieces, so windows and joints follow the curve."""
    out = []
    for a, b in zip(plan, plan[1:]+plan[:1]):
        n = max(1, round(hypot(b[0]-a[0], b[1]-a[1])/long))
        out += [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    for line in lines:
        # Extra points where a step in the roof crosses the outline.
        new = []
        for a, b in zip(out[-1:]+out[:-1], out):
            u, v = line(*a), line(*b)
            if u*v < 0 and min(abs(u), abs(v)) > .05:
                new.append((a[0]+(b[0]-a[0])*u/(u-v), a[1]+(b[1]-a[1])*u/(u-v)))
            new.append(b)
        out = new
    return out


def half(plan, line):
    pts = clipped(plan, line)
    return [p for i, p in enumerate(pts) if hypot(p[0]-pts[i-1][0], p[1]-pts[i-1][1]) > .05]


def courses(bay, lo, hi, tones, rng, rise=2.1):
    """Stone panels in level courses with a shadow line between them."""
    n = max(1, round((hi-lo)/rise))
    h = (hi-lo)/n
    for k in range(n):
        c = rng.choice(tones)
        shade = bytes(int(v*.86) for v in bytes.fromhex(c)).hex()
        bay.panel(stone, [shade, shade, c, c], 0, bay.width, lo+k*h, lo+k*h+h)


def slot(bay, lo, hi, a, b, rng, lit, deep=.4):
    """Recessed window from a to b along the bay, open to its neighbours at the ends."""
    w = bay.width
    for u, v in ((0, a), (b, w)):
        if v-u > .02:
            bay.panel(stone, STONES[1], u, v-u, lo, hi)
    p, q = [bay.at(u, 0, -deep)[:2] for u in (a, b)]
    f, g = [bay.at(u, 0)[:2] for u in (a, b)]
    stone.face('b7b3a9', [(*f, lo), (*g, lo), (*q, lo), (*p, lo)])
    stone.face('6f6c67', [(*p, hi), (*q, hi), (*g, hi), (*f, hi)])
    if a > .02:
        stone.face('8f8b83', [(*f, lo), (*p, lo), (*p, hi), (*f, hi)])
    if b < w-.02:
        stone.face('8f8b83', [(*q, lo), (*g, lo), (*g, hi), (*q, hi)])
    mat = glow if rng.random() < lit else glass
    c = rng.choice(TINTS)
    bay.panel(mat, ['a79a7c' if mat is glow else c]*2+['33434c']*2, a, b-a, lo, hi, -deep)
    n = max(1, round((b-a)/2.2))
    for i in range(n):
        bay.panel(glass, FRAME, a+(b-a-.07)*i/n, .07, lo, hi, .06-deep)


def curtain(bay, lo, hi, rng, lit=.35, module=2.1, rail=3):
    """Lobby glazing with mullion fins and one transom."""
    n = max(1, round(bay.width/module))
    w = bay.width/n
    for i in range(n):
        for a, b in ((lo, lo+rail), (lo+rail, hi)):
            mat = glow if rng.random() < lit else glass
            bay.panel(mat, ['a89c80' if mat is glow else rng.choice(TINTS)]*2+['40525b']*2, i*w, w, a, b)
        bay.ledge(glass, FRAME, i*w, .08, lo, hi, .16)
    bay.ledge(glass, FRAME, 0, bay.width, lo+rail-.06, lo+rail+.06, .1)


def cap(plan, z, deck, h=1.1, thick=.55):
    """Parapet and roof surface."""
    inner = offset(plan, -thick)
    ring(stone, WHITE, plan, inner, z-.1, z+h, under=False)
    stone.face(deck, [(*p, z) for p in inner])


def lobby(plan, floor, top, rng, back, entry):
    """Glazed ground storey set back below a floating tip."""
    inner = offset(plan, -2.3)
    solid(stone, 'a7a49c', plan, BASE, floor)
    stone.face('d8d6d0', [(*p, top) for p in reversed(plan)])
    for bay in edges(inner):
        if bay.width > .4 and not back(bay):
            curtain(bay, floor, top, rng, .45)
            x, y, _ = bay.at(bay.width/2, 0)
            if any(hypot(x-px, y-py) < bay.width/2 for px, py in entry) and bay.width > 3.6:
                doors(bay, bay.width/2-1.35, floor, top, 2)
    # Ceiling lights and round columns under the edge.
    for bay in edges(offset(plan, -1.1)):
        if bay.width < 2 or back(bay):
            continue
        for k in range(int(bay.width/6.5)+1):
            x, y, _ = bay.at(min(bay.width-.5, 1+6.5*k), 0)
            solid(stone, 'dad7cf', kit.circle((x, y), .36, 10), floor, top)
        for k in range(int(bay.width/2.4)):
            x, y, _ = bay.at(1.2+2.4*k, 0)
            glow.box('efe2c0', x, y, .34, .34, top-.05, top+.01)


def near(plan, spots):
    """Middle of the lobby bay closest to each map point."""
    mids = [b.at(b.width/2, 0)[:2] for b in edges(offset(plan, -2.3)) if b.width > 3.6]
    return [min(mids, key=lambda m: hypot(m[0]-x+CX, m[1]-CZ+z)) for x, z in spots]


def doors(bay, u, floor, top, n=4):
    """Entrance: lit doors in a dark metal portal under the floating storey."""
    w = 1.35*n
    bay.ledge(glass, DARK, u-.3, w+.6, floor, floor+3.3, .5)
    for i in range(n):
        bay.panel(glow, ['c9bc9b']*2+['8f8a78']*2, u+1.35*i+.06, 1.23, floor+.05, floor+2.6, .54)
        bay.ledge(glass, 'c3c8c9', u+1.35*i+(1.05 if i % 2 == 0 else .2), .06, floor+.8, floor+1.7, .64)
        bay.panel(glass, '5a707a', u+1.35*i+.06, 1.23, floor+2.7, floor+3.2, .54)


def museum(rng):
    top, lift = 21.2, 6.2
    cut = CZ+13              # the line z = -13 on the map
    plan = split(local(MUSEUM), lines=[lambda x, y: y-cut])
    north, south = half(plan, lambda x, y: y-cut), half(plan, lambda x, y: cut-y)
    seam = lambda bay: abs(bay.out.y) > .99 and abs(bay.at(0, 0)[1]-cut) < .1
    south_in = lambda bay: bay.out.y > .9 and bay.start.y > cut-3
    lobby(south, 0, lift, rng, south_in, near(south, ((4.5, 5), (-1, 0))))
    # Wall of the solid part that closes the lobby.
    for bay in edges(north):
        if seam(bay):
            bay.panel(stone, 'b5b1a7', 0, bay.width, BASE, lift)
    for bay in edges(plan):
        mid = bay.at(bay.width/2, 0)
        city = bay.out.x < -.2
        south_part = mid[1] < cut
        if not south_part:
            courses(bay, BASE, 0, SLATES, rng, 4.2)
            y = -mid[1]+CZ
            if not city and mid[1] < 55 and bay.width > 3:
                # Lower level opens to the plaza where the ground falls away.
                courses(bay, 0, .9, STONES, rng)
                slot(bay, .9, 4.1, 0, bay.width, rng, .3, .5)
                courses(bay, 4.1, lift, STONES, rng)
            else:
                courses(bay, 0, lift, STONES, rng)
        # Few openings. Low bands run along each side at shifted levels.
        s = round((mid[1]+60)/4.4)
        z, bands = lift, []
        if city:
            if s % 13 in (1, 2, 3, 4, 5, 6):
                bands.append((8.3, 9.8))
            if s % 11 in (6, 7, 8, 9):
                bands.append((14.2, 15.7))
        else:
            if s % 9 < 6:
                bands.append((7.6, 9.9))
            if s % 12 > 5:
                bands.append((13, 15.3))
        for lo, hi in bands:
            courses(bay, z, lo, STONES, rng)
            slot(bay, lo, hi, 0, bay.width, rng, .22)
            z = hi
        courses(bay, z, top, STONES, rng)
    garden(plan, top)


# Rim of the garden cut, west end first. The two lines meet at the east tip.
CUT_N = [(-18.8, -33), (-11, -38.5), (-3.5, -45), (4.5, -53.5), (11.5, -62)]
CUT_S = [(-25.5, -19), (-17, -26.5), (-8.5, -35), (1.5, -47), (11.5, -62)]


def garden(plan, top):
    """White roof with a leaf shaped, stepped garden sunk into it."""
    here = lambda p: (p[0], -p[1])
    north, south = [here(p) for p in CUT_N], [here(p) for p in CUT_S]
    hole = south+north[-2::-1]
    if area(hole) < 0:
        hole = hole[::-1]
    # One sheet: outline, seam to the nearest rim point, rim in reverse, seam back.
    i, j = min(((i, j) for i in range(len(plan)) for j in range(len(hole))),
               key=lambda q: hypot(plan[q[0]][0]-hole[q[1]][0], plan[q[0]][1]-hole[q[1]][1]))
    k = len(hole)
    sheet = plan[i:]+plan[:i+1]+[hole[(j-n) % k] for n in range(k+1)]
    stone.face('eef0ee', [(*p, top) for p in sheet])
    ring(stone, WHITE, plan, offset(plan, -.55), top-.1, top+1.1, under=False)
    # Steps climb from the west window to the tip.
    levels = [12.4, 14.8, 17.2, 19.4, top]
    for n in range(4):
        p, q, r, t = south[n], south[n+1], north[n+1], north[n]
        z = levels[n]
        quad = [p, q, r, t] if n < 3 else [p, q, t]
        stone.face(('9c8468', 'a68d70', '937c62')[n % 3], [(*v, z) for v in quad])
        if n < 3:
            stone.face('b9b5ab', [(*q, levels[n+1]), (*r, levels[n+1]), (*r, z), (*q, z)][::-1])
        for a, b, turn in ((p, q, 1), (t, r, -1)):
            f = [(*a, z), (*b, z), (*b, top+.9), (*a, top+.9)]
            stone.face(STONES[n], f[::turn] if turn > 0 else f[::-1])
            stone.face(STONES[n], f[::-1] if turn > 0 else f)
        for u, v, side in ((p, q, .16), (t, r, .16)):
            for m in range(2):
                e = (m+.5)/2
                c = (u[0]+(v[0]-u[0])*e, u[1]+(v[1]-u[1])*e)
                o = ((t[0]+r[0])/2, (t[1]+r[1])/2) if u is p else ((p[0]+q[0])/2, (p[1]+q[1])/2)
                x, y = c[0]+(o[0]-c[0])*side, c[1]+(o[1]-c[1])*side
                if n < 3:
                    solid(stone, 'a9a59b', kit.circle((x, y), .85, 8), z, z+.5)
                    solid(stone, ('5f7a48', '6c8551')[m], kit.circle((x, y), .72, 8), z+.5, z+1.2)
    # Glazed west end of the cut, seen from the garden.
    a, b = north[0], south[0]
    w = Bay(a, b) if Bay(a, b).out.x > 0 else Bay(b, a)
    n = 6
    for k in range(n):
        for lo, hi in ((12.4, 15.4), (15.4, 18.4), (18.4, top+.3)):
            w.panel(glow if (k+int(lo)) % 5 == 0 else glass, ['7f9aa5']*2+['4a626e']*2, k*w.width/n, w.width/n, lo, hi, .1)
        w.ledge(glass, FRAME, k*w.width/n, .1, 12.4, top+.3, .25)
    # Raised joint where the two roof leaves meet at the city corner.
    j = Bay((-34.6, 34.6), north[0])
    p = [j.at(u, 0, d)[:2] for u, d in ((0, .35), (j.width, .35), (j.width, -.35), (0, -.35))]
    solid(stone, 'cfd2d0', p, top, top+1.1)
    for x, y, u, d, h in ((17, 72, 6, 4.4, 1.7), (-27, 9, 3.4, 5, 1.5)):
        glass.box('c4c9c8', x, y, u, d, top, top+h)
        for k in range(3):
            glass.box('8d9698', x, y, u+.12, d+.12, top+.3+.42*k, top+.44+.42*k)


def area(p):
    return sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))


WEST = [(12.4, -20, 7), (5.7, -7.3, 9.5), (3, -1, 11), (-2.5, 13.3, 15), (-8.7, 32.3, 21), (-13.5, 53.8, 25.6), (-15, 62.4, 26.2),
        (-17, 80.6, 26.2), (-17.3, 91, 26.2)]
EAST = [(36.8, -12.5, 14.5), (28.6, 3.8, 14.5), (25, 12.6, 15.5), (19, 28.9, 20), (14.2, 46.2, 25.2), (11.5, 60.5, 26.2), (-17.3, 91, 26.2)]


def along(line, z):
    """Point and height of a long side at one z (south) station."""
    for a, b in zip(line, line[1:]):
        if a[1] <= z <= b[1]:
            t = (z-a[1])/(b[1]-a[1])
            return tuple(a[i]+(b[i]-a[i])*t for i in (0, 1, 2))
    return line[0] if z < line[0][1] else line[-1]


def rising(bay, ha, hb, lo, rows, tone):
    """Wall courses cut off by a sloping roof line. tone gives material, colour and slit per course."""
    w = bay.width
    for k, (z0, z1) in enumerate(zip(rows, rows[1:])):
        z0 = max(z0, lo)
        if z1 <= z0 or max(ha, hb) <= z0:
            continue
        mat, color, slits = tone(k)
        q = [bay.at(0, z0), bay.at(w, z0), bay.at(w, max(z0, min(z1, hb))), bay.at(0, max(z0, min(z1, ha)))]
        mat.face(color, q)
        if min(ha, hb) < z1+.3:
            continue
        for a, b, h, m in slits:
            c = 'a79a7c' if m is glow else DARK
            bay.panel(m, [c]*2+['27343b' if m is glass else c]*2, a*w, (b-a)*w, z0+h, z0+h+.42, .03)
            bay.panel(stone, '9aa2a3', a*w, (b-a)*w, z0+h-.07, z0+h, .06)


def studio(rng):
    floor, tip = 1.6, 52
    put = lambda x, z: (x, -z)
    plan = [put(x, z) for x, z, _ in WEST]+[put(x, z) for x, z, _ in EAST[-2::-1]]
    plan = split(plan if area(plan) > 0 else plan[::-1], 4.6)
    tall = {}
    lo_part = half(plan, lambda x, y: -tip-y)
    lobby(lo_part, floor, floor+5.4, rng, lambda b: b.out.y > .95, near(lo_part, ((16+CX-31, 60+CZ+10),)))
    for bay in edges(half(plan, lambda x, y: y+tip)):
        if bay.out.y < -.95:
            bay.panel(stone, 'b5b8b6', 0, bay.width, BASE, floor+5.4)
    rows = [BASE, .6]+[.6+2.05*k for k in range(1, 14)]
    for bay in edges(plan):
        mid = bay.at(bay.width/2, 0)
        west = bay.out.x < -.5
        ends = []
        for u in (0, bay.width):
            x, y, _ = bay.at(u, 0)
            hw, he = along(WEST, -y), along(EAST, -y)
            t = 0 if west else min(1, max(0, (x-hw[0])/max(.1, he[0]-hw[0])))
            ends.append(hw[2]+(he[2]-hw[2])*t)
        lo = floor+5.4 if -mid[1] > tip else BASE
        if west:
            def tone(k):
                slits = []
                if k > 1 and rng.random() < .62:
                    a = rng.uniform(0, .25)
                    slits = [(a, min(1, a+rng.uniform(.5, .8)), rng.choice((.5, 1.1)), glow if rng.random() < .16 else glass)]
                return stone, rng.choice(SLATES), slits
            rising(bay, *ends, lo, rows, tone)
        else:
            def tone(k):
                if k > 1 and k % 2 == 1:
                    c = rng.choice(TINTS)
                    return (glow, 'a19c88', []) if rng.random() < .14 else (glass, c, [])
                return stone, rng.choice(STONES), []
            rising(bay, *ends, lo, rows, tone)
        # Folded metal edge along the roof line.
        a, b = bay.at(0, ends[0], .12), bay.at(bay.width, ends[1], .12)
        c, d = bay.at(bay.width, ends[1], -.9), bay.at(0, ends[0], -.9)
        up = lambda p, h: (*p[:2], p[2]+h)
        stone.face('d5d8d6', [up(a, -.5), up(b, -.5), up(b, .5), up(a, .5)])
        stone.face('e2e4e2', [up(a, .5), up(b, .5), up(c, .5), up(d, .5)])
        stone.face('b4b8b7', [up(c, -1), up(d, -1), up(d, .5), up(c, .5)])
    studio_roof()


def studio_roof():
    """Crescent of glass, slatted terrace, then the flat south roof."""
    share = [(-12.5, .1), (0, .27), (15, .46), (33, .76), (46, 1)]     # part of the width taken by the east leaf

    def leaf(z):
        for (a, p), (b, q) in zip(share, share[1:]):
            if a <= z <= b:
                return p+(q-p)*(z-a)/(b-a)
        return share[0][1] if z < 0 else 1

    def at(z, t, h=None):
        w, e = along(WEST, z), along(EAST, z)
        return (w[0]+(e[0]-w[0])*t, -z, w[2]+(e[2]-w[2])*t if h is None else h)
    zs = [-12+58*k/16 for k in range(17)]
    for i, (a, b) in enumerate(zip(zs, zs[1:])):
        p, q = 1-leaf(a), 1-leaf(b)
        ga, gb = along(WEST, a)[2]-1.2, along(WEST, b)[2]-1.2      # glass lies just under the west edge
        parts = 4
        for k in range(parts):
            if q*k/parts > .97:
                continue
            f = [at(a, .03+(p-.03)*k/parts, ga), at(b, .03+(q-.03)*k/parts, gb), at(b, .03+(q-.03)*(k+1)/parts, gb), at(a, .03+(p-.03)*(k+1)/parts, ga)]
            glass.face(('3f5663', '4a626f', '445c68')[(i+k) % 3], f)
            beam(glass, 'a9b4b7', f[0], f[1], .14, .14)
        beam(glass, 'c2c9ca', at(a, .03, ga), at(a, p, ga), .2, .22)
        # Curved wall of the leaf above the glass.
        da, db = (along(EAST, z)[2]-(2.6 if z < 18 else .4) for z in (a, b))
        x, y = at(a, p, ga), at(b, q, gb)
        for side in (1, -1):
            stone.face('d9dcda', [x, y, (*y[:2], db+(2.6 if b < 18 else .4)), (*x[:2], da+(2.6 if a < 18 else .4))][::side])
        deck = [at(a, p, da), at(b, q, db), at(b, .985, db), at(a, .985, da)]
        stone.face('8f8a7c' if b < 18 else 'e4e7e6', deck)
        if b < 18:
            for k in range(3):
                z = a+(b-a)*(k+.5)/3
                h = along(EAST, z)[2]+.1
                beam(stone, 'c9ccc9', at(z, 1-leaf(z), h), at(z, .985, h), .32, .5)
    # Glass and deck in the narrow north corner, roof over the south tip.
    a = zs[0]
    g, p, tip = along(WEST, a)[2]-1.2, 1-leaf(a), (12.4, 19.4, 5.8)
    for q in ([tip, at(a, .03, g), at(a, p, g)], [tip, at(a, p, g), at(a, .985, 13)]):
        glass.face('445c68', q[::-1])
        glass.face('445c68', q)
    stone.face('e4e7e6', [at(80, .06, 25.6), (-17.1, -90.4, 25.6), at(80, .94, 25.6)])
    # South roof with its sunken plant court.
    edge = [at(46, 0, 25.3), at(54, 0, 25.6), at(62, 0, 25.6), at(80, .06, 25.6), at(80, .94, 25.6), at(60.5, .985, 25.6), at(53, .985, 25.5), at(46, .985, 25)]
    stone.face('e4e7e6', edge)
    c = [(-5, 47), (-10.5, 66), (-3.5, 68.5), (4, 51)]
    solid(stone, '8c9596', [put for put in [(x, -z) for x, z in c]], 25.6, 26.1)
    solid(glass, '5b676c', [(x*.94-.2, -z*.985-.8) for x, z in c], 26.1, 26.25)
    for k in range(6):
        t = (k+.5)/6
        a = (c[0][0]+(c[1][0]-c[0][0])*t, -(c[0][1]+(c[1][1]-c[0][1])*t), 26.5)
        b = (c[3][0]+(c[2][0]-c[3][0])*t, -(c[3][1]+(c[2][1]-c[3][1])*t), 26.5)
        beam(stone, 'b7bcba', a, b, .3, .5)
    for x, z in ((6, 57), (0, 70)):
        glass.box('b4babb', x, -z, 3.2, 2.4, 25.6, 27.2)


def bridge():
    """Glazed sky bridge between the third levels, on a pair of trusses."""
    a, b = (-6.4, 22.4), (4.4, 4.2)
    run = Bay(a, b)
    z, h, w = 6.6, 3.2, 3.6
    q = [run.at(u, 0, d)[:2] for u, d in ((-1.2, w/2), (run.width+1.2, w/2), (run.width+1.2, -w/2), (-1.2, -w/2))]
    solid(stone, WHITE, q, z-.5, z, bottom=True)
    solid(stone, WHITE, q, z+h, z+h+.35, bottom=True)
    for side in (Bay(q[0], q[1]), Bay(q[2], q[3])):
        n = 9
        for i in range(n):
            s = side.width/n
            side.panel(glow if i % 3 == 1 else glass, ['a89c80' if i % 3 == 1 else '6a8590']*2+['49606b']*2, i*s, s, z, z+h, -.1)
            side.ledge(glass, 'c5c9c9', i*s, .1, z, z+h, .06)
            u, v = (i*s, i*s+s) if i % 2 else (i*s+s, i*s)
            beam(glass, 'd0d3d2', side.at(u, z+.05, .02), side.at(v, z+h, .02), .12, .16)


if __name__ == '__main__':
    start()
    mats = stone, glass, glow = kit.finishes('Pale stone panels')
    rng = Random(2009)
    museum(rng)
    studio(rng)
    bridge()
    export('bucheon-manhwa-museum', mats)
