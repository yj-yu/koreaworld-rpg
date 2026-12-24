"""Gangnam Finance Center, Yeoksam station. Blender 4, local Y up, -Z to Teheran-ro.

https://www.gfckorea.co.kr/intro/intro2018.asp gives KRJDA, 45 floors, 206 m.
https://www.gfckorea.co.kr/images/main2025/main_visual.jpg shows the blue grid,
two projecting cornices, sloping upper stories, paired masts and corner pavilion.
https://www.gfckorea.co.kr/fileUp/wBbs_10/110.jpg shows the stepped granite
jambs, revolving doors and suspended canopies. See 111.jpg for the lit crown.

Facade dimensions, rear, podium terraces adapted to game DEM, and lit office
pattern are estimates. Stair counts, safety rails and panel joints are
inferred details. The north canopy seams follow the three modeled panes.
Bronze tones, trim sections and spacing are estimates. The three entrance
grades use the 5_7 terrain tile.
Keep the existing colliders, far shape and 208.15 m tip above the local
datum. No reference imagery is embedded.
Run blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_hero_gfc_tower.py
then node scripts/compress-heroes.mjs public/models/heroes/gfc-tower.glb
then node scripts/watermark-assets.mjs --file public/models/heroes/gfc-tower.glb
"""
import random
import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_gangnam import Tower, Wall, walls

GRANITE = 0x777A7D
TRIM = 0xABABA7
DARK = 0x2B333A


def drum(t, wall, x, y):
    # Front half and returns. The remaining sectors are inside the granite core.
    def arc(radius, i, h):
        a = i*tau/16
        return wall.at(x+radius*sin(a), y+h, .4+radius*cos(a))

    def band(mat, r, lo, hi, col, tint=None):
        for i in range(-5, 5):
            mat.face([arc(r, i, lo), arc(r, i+1, lo), arc(r, i+1, hi),
                      arc(r, i, hi)], col, tint)

    for i in range(-5, 5):
        tint = (0x688996, 0x547882, 0x45606B, 0x527481, 0x688995)[int(abs(i+.5))]
        t.glass.face([arc(2.06, i, .13), arc(2.06, i+1, .13),
                      arc(2.06, i+1, 2.67), arc(2.06, i, 2.67)], 0x192E3C, tint)
    band(t.metal, 2.08, 1.05, 1.12, 0x98A4A0)
    band(t.warm, 2.12, 2.65, 2.71, 0xC8B483)
    for lo, hi in [(0, .16), (2.71, 3.42)]:
        band(t.metal, 2.12, lo, hi, 0x867D6A, 0xC7BDA9)
        t.metal.face([arc(2.12, i, hi) for i in range(-5, 6)], 0x8D8575)
    t.metal.face([arc(2.12, i, 2.65) for i in range(5, -6, -1)], 0x61594D)
    for j in range(-4, 5):
        t.metal.rod(arc(2.06, j, .12), arc(2.06, j, 2.68), .069, 0xC5BAA8)


def canopy_trim(t, wall, x, h):
    """Fold the bronze edging back into the three inclined panes."""
    def at(u, y, d):
        return wall.at(x+u, h+y, d)

    def depth(y):
        return .25+(y-.40)*2.30/2.02

    # Ribs close the 7 cm open joints and frame the outer edges. Their feet
    # sit inside the flat canopy. Cap each raised nose at the existing rod.
    for u in [-5.19, -1.775, 1.775, 5.19]:
        def section(y):
            d = depth(y)
            return at(u-.09, y, d-.012), at(u, y, d+.14), at(u+.09, y, d-.012)

        a, b, c = section(.43)
        p, q, r = section(2.42)
        t.metal.face([a, b, q, p], 0x68554B, 0xA78662)
        t.metal.face([b, c, r, q], 0x937450, 0xD2BD9D)
        t.metal.face([p, q, r], 0xCCB797)

    # The lower fold starts behind the glass. As the pane slopes towards
    # the street it meets the upper edge of each horizontal blade too.
    for y in [1.26, 1.94]:
        top = y+.10
        d = depth(top)-.012
        a, b = at(-5.19, y, depth(y)-.012), at(5.19, y, depth(y)-.012)
        p, q = at(-5.19, y, d), at(5.19, y, d)
        t.metal.face([a, b, q, p], 0x584738, 0x8B7052)
        t.metal.face([p, q, at(5.19, top, d), at(-5.19, top, d)], 0x91704E, 0xD7C09A)

    # A turned edge on the canopy, short of the seven projecting beams.
    def rail(u):
        return at(u, .319, 5.426), at(u, .392, 5.514), at(u, .461, 5.426)

    a, b, c = rail(-5.49)
    p, q, r = rail(5.49)
    t.metal.face([a, p, q, b], 0x635245, 0xAD8C65)
    t.metal.face([b, q, r, c], 0xDBC8A5, 0xA68D71)
    t.metal.face([a, b, c], 0xB69B77)
    t.metal.face([r, q, p], 0xB69B77)


def vestibule(t, wall, x, y):
    # Recessed transoms, glazed sidelights and pulls beyond the curved doors.
    wall.panel(t.glass, x-5.45, x+5.45, y, 20, 0x18303B, 0x678290, .03)
    for j in range(-3, 3):
        u = x+(j+.5)*1.42
        wall.panel(t.warm, u-.66, u+.66, y+3.76, y+4.24, 0x867E71, off=.08)
        wall.panel(t.cool, u-.66, u+.66, y+6.44, y+6.68, 0x6D8695, off=.07)
    for j in range(-3, 4):
        wall.fin(t.metal, x+j*1.42, .05, y, 19.8, .26, 0xA8B0B2)
    for z in [y+3.6, y+6.7, 17.4]:
        wall.fin(t.metal, x, 4.8, z, z+.15, .23, 0x929EA0, horizontal=True)
    for sign in [-1, 1]:
        u = x+sign*3.55
        wall.panel(t.glass, u-.66, u+.66, y, y+2.63, 0x152634, 0x59808C, .09)
        wall.panel(t.warm, u-.66, u+.66, y+2.67, y+2.82, 0x708083, off=.11)
        for h in [0., 1.05, 2.58]:
            wall.panel(t.metal, u-.66, u+.66, y+h, y+h+.08, TRIM, off=.125)
        wall.block(t.metal, u-sign*.46, .06, y+.84, y+1.74, .09, .24, 0xC8C1AE)
    drum(t, wall, x, y)
    # The lintels project 3 cm past each jamb, including the middle reveal.
    for i in range(3):
        wall.block(t.stone, x, 9.6+i*.85, 19.6+i*.45, 20.12+i*.45,
                   .03+i*.44, .54+i*.47, (0x444B54, 0x5D636A, GRANITE)[i])
    h = y+4.53
    for j in range(7):
        wall.block(t.metal, x+1.72*(j-3), .27, h, h+.36, .15, 5.53, 0x757C7C)
    wall.block(t.metal, x, 11., h+.31, h+.47, .18, 5.44, 0x9CA6A3)
    for j in [-1, 1]:
        # Narrow downlights in the six spaces between the beams.
        for k in [.5, 1.5, 2.5]:
            u = x+j*k*1.72
            for d in [1.26, 4.76]:
                t.warm.face([wall.at(u+a, h+.285, d+b) for a, b in
                             [(-.56, -.09), (.56, -.09), (.56, .09), (-.56, .09)]],
                            0xE0DCCA)
        for d in [3.2, 4.2, 5.26]:
            t.metal.rod(wall.at(x+j*6.16, h+5.3, 1.9),
                        wall.at(x+j*5.18, h+.3, d), .057, TRIM)
    # Three tilted panels carried by the rear edge of the canopy.
    for j in [-1, 0, 1]:
        a, b = x+3.55*j-1.74, x+3.55*j+1.74
        p = [wall.at(a, h+.4, .25), wall.at(b, h+.4, .25),
             wall.at(b, h+2.42, 2.55), wall.at(a, h+2.42, 2.55)]
        t.glass.face(p, 0x617E86, 0xA3B3B6)
        t.metal.face(p[::-1], 0x84979D)
        t.metal.rod(p[2], p[3], .073, TRIM)
    if wall.side == 'N':
        canopy_trim(t, wall, x, h)


def portal(t, wall, floor, bays):
    span = 13.4
    half = span*bays/2
    for i in range(bays+1):
        x = i*span-half
        for j in range(4):
            w = 3.88-.88*j
            d = .51+.47*j
            top = 19.65+j*.43
            stone = (0x4D535B, 0x62666B, GRANITE, 0x818288)[j]
            wall.fin(t.stone, x, w/2, floor, top, d, stone)
            t.stone.face([wall.at(x+a, top, b) for a, b in
                          [(-w/2, d), (w/2, d), (w/2, 0), (-w/2, 0)]], stone)
            for k in range(12):
                h = floor+(.55+.58*k if k < 4 else 2.29+1.74*(k-3))
                if h > top-.2:
                    break
                wall.panel(t.stone, x-w/2, x+w/2, h, h+.064, 0x34373B, off=d+.025)
        if i < bays:
            vestibule(t, wall, x+span/2, floor)
    wall.block(t.stone, 0, 2*half+3.9, 20.91, 23.8, 0, 1.93, GRANITE)
    wall.block(t.metal, 0, 2*half+3.93, 23.79, 23.99, 0, 2.05, TRIM)

def flight(t, wall, floor, half, count, toe, reach, going, rails):
    # The 2.52 m drum projection needs a full landing. Lower treads
    # disappear into the sloping ground at different points along each bay.
    rise = (floor-toe)/count
    p = wall.at
    start = reach-count*going
    assert start > 2.6 and rise < .24
    for k in range(count+1):
        a = start+(k-1)*going if k else -.15
        b = start+k*going
        h = floor-k*rise
        stone = GRANITE if k % 2 else 0x898C8C
        t.stone.face([p(-half, h, b), p(half, h, b),
                      p(half, h, a), p(-half, h, a)], 0x999A98)
        wall.panel(t.stone, -half, half, h-rise if k < count else -3.5, h, stone, off=b)
        # Both side foundations meet the pavilion blocks at their ends.
        if wall.side != 'N':
            a = max(a, 5.65)
            if b <= a:
                continue
        for u in [-half, half]:
            cheek = [p(u, -3.5, a), p(u, -3.5, b), p(u, h, b), p(u, h, a)]
            t.stone.face(cheek if u < 0 else cheek[::-1], 0x5B6165)
    # Terminate at grade, even where the ground masks the lower steps.
    for u, n in rails:
        def at(i, dy):
            return p(u, floor-i*rise+dy, start+(i-.35)*going)
        for i in [0, n//2, n]:
            t.metal.rod(at(i, -.07), at(i, .95), .048, TRIM)
        t.metal.rod(at(0, .95), at(n, .95), .066, 0xC0C3BF)


def pavilion(t, x, z, floor):
    # Faceted corner lifts with a hipped skylight. The lower portions
    # sink into their podium, avoiding separate floating foundations.
    def ring(r, y):
        return [(x+r*sin(tau*i/8), y, z+r*cos(tau*i/8)) for i in range(8)]
    bottom, top, roof = ring(5.1, 1.), ring(5.1, 18.8), ring(2.1, 23.5)
    for i in range(8):
        j = i-1
        t.glass.face([bottom[j], bottom[i], top[i], top[j]], 0x1B303B, 0x618390)
        t.glass.face([top[j], top[i], roof[i], roof[j]], 0x354C5E, 0x839FAA)
        t.metal.rod(top[i], roof[i], .10, TRIM)
        t.metal.rod(bottom[i], top[i], .15, TRIM)
        # Returned ledges replace five suspended rings around the glass.
        for y in [5.8, 9., 12.2, 15.4, 18.6]:
            if y+.27 <= floor:
                continue
            a, b = ring(5.25, y), ring(5.25, y+.27)
            low, high = ring(5.09, y), ring(5.04, y+.27)
            t.metal.face([a[j], a[i], b[i], b[j]], GRANITE, TRIM)
            t.metal.face([b[j], b[i], high[i], high[j]], TRIM)
            t.metal.face([low[j], low[i], a[i], a[j]], 0x545A5C)
    t.metal.face(roof, TRIM)


def podium(t):
    t.stone.box(0, -7, 65.4, 40.7, -3.5, 24., 0x51585E)
    t.stone.box(0, -7, 68.2, 44.6, 23.97, 24.74, TRIM)
    # The ground rises by ~6 m across the Teheran-ro face in this DEM.
    # Set different thresholds on the east, north, and west terraces.
    front = Wall(0, -27.45, 'N', 66)
    portal(t, front, 5.04, 3)
    flight(t, front, 5.04, 22.06, 14, 1.76, 5.44, .197, [(-6.7, 8), (6.7, 12)])
    for sign, side, floor in [(1, 'E', 7.54), (-1, 'W', 1.72)]:
        edge = Wall(sign*32.8, -7, side, 43.)
        portal(t, edge, floor, 2)
        if side == 'E':
            flight(t, edge, floor, 14.4, 8, 6.1, 6.03, .37, [(0, 6)])
        else:
            flight(t, edge, floor, 14.4, 5, .82, 6.03, .43, [(0, 3)])
        for z in [-26.6, 12.8]:
            pavilion(t, sign*33.25, z, floor)
            t.stone.box(sign*33.25, z, 10.4, 10.4, -3.5, floor, 0x42494C)
        front.block(t.stone, sign*25.4, 6.72, -3.4, 23.98, -.06, 1.1, GRANITE)
        for j in range(7):
            h = floor+j*2.11
            front.panel(t.metal, sign*25.4-3.28, sign*25.4+3.28, h, h+.1, 0x454950, off=1.14)
    # Return the south wing into the core across the 1.025 m recess.
    t.stone.box(0, 13.86, 30.36, 1.2, -3.45, 23.68, 0x39464C)
    t.stone.box(0, 24.5, 30.8, 20.25, -3.5, 23.8, GRANITE)
    for w in walls(0, 24.5, 30.8, 20.25):
        if w.side == 'N':
            continue
        n = 6 if w.side == 'S' else 4
        for j in range(n):
            x = (j+.5-n*.5)*w.width/n
            w.panel(t.glass, x-2.12, x+2.12, 6.4, 20.74, 0x223540, 0x4D6D7A, .06)
        for h in [10., 13.6, 17.2, 20.8]:
            w.block(t.metal, 0, w.width, h, h+.24, -.04, .19, TRIM)


def crown(t):
    def ring(y, w, d):
        return [(w, y, -7-d), (-w, y, -7-d), (-w, y, -7+d), (w, y, -7+d)]

    def strip(mat, a, b, low, high):
        for j in range(4):
            mat.face([a[j-1], a[j], b[j], b[j-1]], low, high)

    t.stone.box(0, -7., 58., 37., 164.7, 172.5, DARK)
    for y, w, d in [(165., 31.2, 20.1), (169.8, 29.9, 19.5)]:
        a, b = ring(y, w, d), ring(y+2.64, w+1.19, d+1.19)
        if y > 165.:
            strip(t.metal, ring(y, 28.9, 18.4), a, DARK, DARK)
        # Frame the light rather than lighting both folded edges of the glass.
        lower = ring(y+.36, w+.16, d+.16)
        upper = ring(y+2.42, w+1.09, d+1.09)
        strip(t.metal, a, lower, 0x334450, 0x829198)
        strip(t.warm, lower, upper, 0x65808F, 0xACBCC7)
        strip(t.metal, upper, b, 0x84969F, TRIM)
        strip(t.metal, b, ring(y+2.99, w+1.19, d+1.19), 0x344550, TRIM)
        t.metal.face(ring(y+2.99, w+1.19, d+1.19), 0x737777)
        for j in range(4):
            for k in range(1, 16):
                blend = lambda pts: [v+(u-v)*k/16 for u, v in zip(pts[j], pts[j-1])]
                t.metal.rod(blend(a), blend(b), .058, 0x697477)

    def slope(y):
        u = (y-172.4)/25.6
        return ring(y, 31.-9.*u, 20.6-9.*u)

    # Continue the taper on both axes, intersecting the horizontal spandrels.
    for j, count in enumerate([14, 22, 14, 22]):
        def rib(y, k):
            band = slope(y)
            x, _, z = (v+(u-v)*k/count for u, v in zip(band[j], band[j-1]))
            return x*1.002, y, (z+7)*1.002-7
        for k in range(1, count):
            half = .026 if k % 2 else .046
            t.metal.face([rib(172.78, k-half), rib(172.78, k+half),
                          rib(198., k+half), rib(198., k-half)], 0x41576A, 0x7F919C)
    for i in range(8):
        y = 172.4+i*3.2
        p, q = slope(y), slope(y+2.62)
        strip(t.glass, p, q, 0x1D303F, 0x395469 if i < 6 else 0x243947)
        strip(t.metal, q, slope(y+3.2), 0x51616D, 0x8997A3)
        for j in range(4):
            count = 7 if j % 2 == 0 else 11
            for k in range(count):
                # Discontinuous short luminaires observed on the sloping roof.
                if (i+k) % 2 or i == 0:
                    continue
                def point(y, a):
                    band = slope(y)
                    x, h, z = [v+(u-v)*(k+a)/count for u, v in zip(band[j], band[j-1])]
                    return (x*1.005, h, (z+7)*1.005-7)
                t.cool.face([point(y+2.63, .16), point(y+2.63, .84),
                             point(y+2.94, .84), point(y+2.94, .16)], 0xA0BBCE)
    for i in range(4):
        t.metal.rod(slope(172.4)[i], slope(198.)[i], .18, TRIM)
    t.metal.box(0, -7, 44., 23.2, 198.15, 201.1, 0x252B32)
    for y, w in [(198., 45.), (200.8, 46.)]:
        # Light the fascia without turning the whole roof into one light.
        a, b = ring(y, w/2, 12.), ring(y+.62, w/2, 12.)
        strip(t.warm, a, b, 0x989C9E, 0x989C9E)
        t.metal.face(a[::-1], DARK)
        t.metal.face(b, 0x696F73)
        if y > 200.:
            inner = ring(y+.78, w/2-.38, 11.62)
            strip(t.metal, b, inner, 0x939C9E, TRIM)
            strip(t.metal, inner, ring(y+.62, w/2-.38, 11.62), DARK, DARK)
    for x in [-20., 20.]:
        for u in [x-.72, x+.72]:
            t.metal.box(u, -7, .18, .18, 201.32, 206.1, TRIM)
        for i in range(4):
            y = 201.4+i*1.13
            dx = .72*(-1)**i
            t.metal.rod((x-dx, y, -7), (x+dx, y+1.13, -7), .13, 0xAF433C)
        t.metal.box(x, -7, .16, .16, 201.4, 207.75, TRIM)
        t.warm.box(x, -7, .4, .4, 207.75, 208.15, 0xB64338)


if __name__ == '__main__':
    model = Tower()
    podium(model)
    # The runtime excludes lit meshes from sun shadow maps. The inner
    # core prevents their openings from punching holes in the shadow.
    model.stone.box(0, -7, 66., 43., 24.6, 165., DARK)
    rng = random.Random(152)
    for wall in walls(0, -7, 66.8, 43.8):
        model.office(wall, rng, 24.68, 165., 35, grid=7 if wall.dz else 4)
    model.metal.box(0, -7, 67.45, 44.43, 164.84, 165.08, GRANITE)
    crown(model)
    model.export('gfc-tower')
