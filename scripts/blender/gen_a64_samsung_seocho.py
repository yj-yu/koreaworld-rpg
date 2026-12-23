"""Samsung Seocho complex at Gangnam station, local Y up, -Z to Seocho-daero.

https://www.kpf.com/project/samsung-seocho (architect, especially view P1L)
shows the contrasting vertical and horizontal mullions joining across deeply
recessed slots, flat projecting roof, low glazed showroom and planted terrace.
https://commons.wikimedia.org/wiki/File:Samsung_headquarters.jpg shows their
proportions from the intersection. No source imagery or logos are embedded.

Retains the three local footprints, clear street and existing roof elevations.
Reveal sizes, stair flights and lighting are estimates fitted to terrain 4_7.
Esri World Imagery Wayback 51127 (18/101579/223569 and adjacent 223570)
shows B's south pad and north grilles, and C's pale north platform and
row of round housings. Equipment heights and grille subdivisions are estimates.
The layout is scaled to the existing roofs. No reference image is embedded.
Run blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a64_samsung_seocho.py
then node scripts/compress-heroes.mjs public/models/heroes/samsung-seocho.glb
then node scripts/watermark-assets.mjs --file public/models/heroes/samsung-seocho.glb
"""
import random
import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_gangnam import Tower, Wall, walls

ALLOY = 0xADBDC3
CHARCOAL = 0x223039
SLATE = 0x525F69


def office(t, rng, x, z, w, d, lo, hi, floors, vertical=False, omit='', well=0.):
    # Solid shadow caster behind the day/night panes. Unseen faces joining
    # the interlocked pieces are culled at generation time.
    t.stone.box(x, z, w-.56, d-.56, lo, hi-well, CHARCOAL)
    for wall in walls(x, z, w, d):
        if wall.side not in omit:
            t.office(wall, rng, lo, hi, floors, vertical=vertical)
    if not well:
        t.metal.box(x, z, w+.19, d+.19, hi-.16, hi+.12, ALLOY)
    t.metal.box(x, z, w+.16, d+.16, lo-.06, lo+.18, SLATE)


def reveal(t, x, z, w, d, lo, hi):
    t.glass.box(x, z, w, d, lo-.1, hi+.1, 0x101D26)
    for i in range(1, 6):
        y = lo+(hi-lo)*i/6
        t.metal.box(x, z, w+.35, d+.35, y, y+.16, 0x35424A)


def approach(t, wall, level, skirt, pitch, access, rails, half, extra):
    # The road rises across all four entrances. End each flight just
    # inside its collision line. The ground buries some of the lower treads.
    start, reach, toe, n = access
    half = half or 4.5*pitch
    rise = (level-toe)/n
    # Break up C's long ascent with a level resting place.
    mid = (n+1)//2
    going = (reach-start-extra)/n
    p = wall.at

    def edge(i):
        return start+i*going+(extra if i >= mid else 0.)

    for i in range(n):
        a, b = edge(i), edge(i+1)
        low = level-(i+1)*rise
        # The top riser is the exposed edge of the landing itself.
        if i:
            wall.panel(t.stone, -half, half, low, low+rise,
                       0x69737C if i % 2 else 0x757F86, off=a)
        t.stone.face([p(-half, low, b), p(half, low, b),
                      p(half, low, a), p(-half, low, a)], 0xA6ABA9)
        for u in [-half, half]:
            side = [p(u, skirt, a), p(u, skirt, b), p(u, low, b), p(u, low, a)]
            t.stone.face(side if u < 0 else side[::-1], 0x525A60)
    wall.panel(t.stone, -half, half, skirt, toe, SLATE, off=reach)
    for bay, last in rails:
        def rail(i, extra=0., height=.95):
            return p(bay*pitch, level-i*rise+height, start+(i-.35)*going+extra)

        # The landing is level, the other two rail sections follow the steps.
        corners = [(0, 0), (last, extra)]
        if extra:
            corners[1:1] = [(mid, 0), (mid, extra)]
        for i, j in corners:
            t.metal.rod(rail(i, j, -.05), rail(i, j), .055, ALLOY)
        for (a, k), (b, m) in zip(corners, corners[1:]):
            if b-a > 5:
                i = (a+b)//2
                t.metal.rod(rail(i, k, -.05), rail(i, k), .053, ALLOY)
            t.metal.rod(rail(a, k), rail(b, m), .072, 0xC7D0D2)


def hall(t, x, z, width, depth, y, top, entry, skirt, access, rails,
         *, half=None, landing=0., threshold=0.):
    # Support the full 1.32 m projection of the feet. On the two shorter
    # landings the entry columns continue independently down into the plinth.
    direction = Wall(x, z, entry, width)
    cut = 1.42-access[0]
    a, _, b = direction.at(0., y, -cut/2)
    w = width+2.84-abs(direction.dx)*cut
    d = depth+2.84-abs(direction.dz)*cut
    t.stone.box(a, b, w-.12, d-.12, skirt, y, 0x535C62)
    t.stone.box(a, b, w, d, y-.44, y+.09, 0x929798)
    t.glass.box(x, z, width-.12, depth-.12, y, top, 0x203341)
    t.metal.box(x, z, width+2.84, depth+2.84, top-.19, top+.02, 0x727F87)
    for wall in walls(x, z, width, depth):
        length = wall.width
        n = 2*round(length/4.)
        step = length/n
        for j in range(n):
            a = j*step-length/2
            wall.panel(t.glass, a, a+step, y+.09, top,
                       0x16323F if j % 5 else 0x244250, 0x7396A2)
            if wall.side == entry and abs(j-n//2) <= 4:
                wall.fin(t.metal, a, .057, y, top, .235, ALLOY)
            else:
                wall.fin(t.metal, a, .0425, y, top, .15, 0x8B9CA3)
        for dy in (3.5, 6.8, 9.9):
            if y+dy < top-.4:
                wall.fin(t.metal, 0, length/2, y+dy, y+dy+.17, .22, ALLOY, horizontal=True)
        for j in range(-n//2+2, n//2, 4):
            u = step*j
            wall.cylinder(t.metal, u, .79, .53, y+.51, top, ALLOY, 10, caps=False)
            base = skirt if wall.side == entry and cut > 0 else y
            wall.cylinder(t.stone, u, .79, .53, base, y+.51, SLATE, 10, caps=False)
        if wall.side != entry:
            for j in range(1, n, 4):
                u = j*step-length/2
                wall.panel(t.cool, u-step*.8, u+step*.8, y+2.95, y+3.35, 0x6F898B, off=.025)
            continue
        # B's approach rises above the original kickplates. Adjust only
        # the lower door and sill, leaving the lintel and every floor fixed.
        sill = y+threshold
        if threshold:
            wall.block(t.stone, 0, 9*step, y+.09, sill+.09, -.04, access[0], 0x929798)
        approach(t, wall, sill+.09, skirt, step, access, rails, half, landing)
        # Flush, glazed entry pairs, kickplates, pulls and transom lights.
        for j in range(-4, 4):
            u = (j+.5)*step
            wall.panel(t.glass, u-.48*step, u+.48*step, sill+.13, y+2.97,
                       0x203847, 0x6B8C93, .13)
            wall.fin(t.metal, u, step*.5, sill+.09, sill+.28, .21, ALLOY, horizontal=True)
            wall.panel(t.metal, u-.48*step, u+.48*step, sill+1.14, sill+1.20, ALLOY, off=.16)
            wall.block(t.metal, u+step*.37*(-1)**j, .071, sill+.77, sill+1.7, .11, .32, 0xCED7D1)
            wall.panel(t.warm, u-.475*step, u+.475*step, y+3., y+3.48, 0x8FA4A2, off=.08)
        wall.fin(t.metal, 0, 4*step, y+2.93, y+3.035, .23, ALLOY, horizontal=True)
        wall.block(t.metal, 0, 9*step, y+4.12, y+4.39, .03, 3.84, 0x889DA3)
        wall.block(t.glass, 0, 9*step, y+4.37, y+4.55, .04, 3.78, 0x4E747D)
        for offset in [1.1, 3.38]:
            wall.block(t.metal, 0, 8*step-.42, y+4.075, y+4.14,
                       offset-.13, offset+.13, 0x596975)
        for j in range(-4, 5):
            wall.block(t.metal, j*step, .16, y+4.02, y+4.16, .08, 3.86, 0xBED0CE)
            if j < 4:
                u = (j+.5)*step
                for offset in [1.1, 3.38]:
                    t.warm.face([wall.at(u+a, y+4.05, offset+b) for a, b in
                                 [(-.58, -.08), (.58, -.08), (.58, .08), (-.58, .08)]],
                                0xD3D6CE)
            if j % 2 == 0:
                t.metal.rod(wall.at(j*step, y+4.55, 3.66), wall.at(j*step, y+6.9, .12), .048, ALLOY)
        # The upper sill catches a restrained wash of light after dark.
        wall.panel(t.cool, -length/2, length/2, top-.59, top-.26, 0x8FA7B2, off=.04)


def planted_terrace(t):
    # Hedges and planters only on the podium, leaving public circulation
    # and ground vegetation to the street system.
    rng = random.Random(74)
    t.stone.box(46., -30.5, 50.9, 32.2, 21.55, 21.88, 0x899591)
    for wall in walls(46., -30.5, 50.55, 31.8):
        # Return the cap round each corner without doubling its top faces.
        turn = 1 if wall.dz else -1
        wall.block(t.metal, 0, wall.width+turn*.26, 21.85, 22.58, -.13, .13, 0x899AA3)
        wall.block(t.metal, 0, wall.width+turn*.4, 22.53, 22.66, -.2, .2, ALLOY)
    for x in [34., 56.]:
        t.stone.box(x, -30., 15., 18., 21.8, 22.38, 0x766250)
        t.stone.box(x, -30., 14.35, 17.36, 22.37, 22.71, 0x38583C)
        for k in range(6):
            u = x+(-3.9 if k % 2 else 3.9)+rng.uniform(-1, 1)
            z = -35.+k//2*5.2+rng.uniform(-.9, .9)
            y = rng.uniform(25.4, 27.8)
            radius = rng.uniform(2.3, 3.45)
            t.stone.box(u, z, .29, .29, 22.6, y, 0x574638)
            def leaves(h, size):
                return [(u+size*sin(tau*i/8), h+rng.uniform(-.47, .47),
                         z+size*cos(tau*i/8)) for i in range(8)]
            mid = leaves(y, radius)
            top = leaves(y+radius*.62, radius*.69)
            for i in range(8):
                t.stone.face([(u, y-radius*.68, z), mid[i], mid[i-1]], 0x2E5037)
                t.stone.face([mid[i-1], mid[i], top[i], top[i-1]], 0x36593A, 0x597440)
                t.stone.face([top[i-1], top[i], (u, y+radius*.89, z)], 0x68894A)


def showroom(t):
    # The street drops almost four metres at the west end. Extend those
    # two handrails further than the ones by the central doors.
    hall(t, 46., -28.9, 49.6, 28.5, 3.59, 11.24, 'N', -4.2,
         (1.42, 5.22, -.41, 20), [(-2, 2), (2, 3), (10, 12), (12, 19)], half=25.24)
    t.glass.box(46., -30.48, 50.2, 31.45, 11.21, 21.63, 0x284350)
    for wall in walls(46., -30.48, 50.43, 31.68):
        if wall.side == 'S':
            continue
        # Slats break up the long, low exhibition volume at street level.
        length = wall.width + (1.04 if wall.dz else -.24)
        for j in range(12):
            y = 11.35+j*.85
            wall.block(t.metal, -.12*wall.dx, length, y, y+.26, -.24, .52, ALLOY)
            if j in [2, 7]:
                for u in (-.29, 0, .29):
                    wall.panel(t.warm, (u-.082)*wall.width, (u+.082)*wall.width,
                               y+.44, y+.69, 0x546C76)
        for j in range(1, round(wall.width/2.62)):
            wall.block(t.metal, j*2.62-wall.width/2, .072, 11.41, 21.54, -.16, .05, 0x6D828C)
    planted_terrace(t)


def rectangle(x, z, w, d, y):
    return [(x+a*w/2, y, z+b*d/2) for a, b in [(1, -1), (-1, -1), (-1, 1), (1, 1)]]


def surround(t, outside, inside, tone):
    for i in range(len(outside)):
        t.metal.face([outside[i-1], outside[i], inside[i], inside[i-1]], tone)


def ring(x, z, r, y, count):
    return [(x+r*sin(tau*i/count), y, z+r*cos(tau*i/count)) for i in range(count)]


def tray(t, x, z, w, d, low, high, y, tone):
    # Keep the original external cornice. Recess the equipment and deck
    # inside that outline so no roof silhouette or collision top moves.
    a = rectangle(x, z, w, d, max(low, y))
    b = rectangle(x, z, w, d, high)
    c = rectangle(x, z, w-1.12, d-1.12, high)
    surround(t, a, b, tone)
    surround(t, b, c, ALLOY)
    surround(t, c, rectangle(x, z, w-1.12, d-1.12, y-.02), SLATE)
    if y < low:
        surround(t, rectangle(x, z, w-1.12, d-1.12, low), a, SLATE)
        t.stone.box(x, z, w-.82, d-.82, y-.15, y, 0x828984)
    else:
        t.metal.box(x, z, w, d, low, y, tone)


def west_roof(t):
    # B: the square is in the southern half of the narrow western blade.
    x = -57.9
    tray(t, x, -38.7, 17.99, 60.29, 153.57, 153.85, 152.73, ALLOY)
    z = -26.55
    t.stone.box(x, z, 15.4, 16., 152.68, 153.05, 0x616D65)
    paint = 0xD5D2BE
    surround(t, rectangle(x, z, 14.22, 14.22, 153.085),
             rectangle(x, z, 13.75, 13.75, 153.085), paint)
    surround(t, ring(x, z, 4.44, 153.085, 24), ring(x, z, 4.11, 153.085, 24), paint)
    for a in (-1.6, 1.6):
        t.metal.face(rectangle(x, z+a, 4.7, .48, 153.085), paint)
    t.metal.face(rectangle(x, z, .51, 2.72, 153.085), paint)
    t.metal.box(x-4.64, -53.5, 5.3, 22., 152.69, 153.35, SLATE)
    for i in range(9):
        t.metal.face(rectangle(x-4.64, -62.8+i*2.33, 4.7, 1.73, 153.39), CHARCOAL)
    for i in range(2):
        t.metal.box(x+2.72, -59.+i*7., 7.6, 6.65, 152.69, 153.5, 0x727F80)
        for j in range(4):
            t.metal.face(rectangle(x-.07+j*1.85, -59.+i*7., 1.35, 5.71, 153.54), CHARCOAL)


def east_roof(t):
    # C: a much lighter northern square. The centre glyph is too faint
    # to resolve. The seven housings and long side banks sit to the south.
    tray(t, 59., 23.6, 30., 81.6, 208.12, 209.35, 208.28, 0x8396A0)
    t.stone.box(59., -.8, 26.7, 27.9, 208.25, 208.91, 0xC5CBC5)
    surround(t, rectangle(59., -.8, 24.8, 24.8, 208.95),
             rectangle(59., -.8, 24.1, 24.1, 208.95), 0xACB9B8)
    surround(t, ring(59., -.8, 7., 208.95, 28), ring(59., -.8, 6.55, 208.95, 28), 0xDFD9B9)
    t.metal.box(59., 35.4, 8.1, 41.5, 208.23, 208.44, CHARCOAL)
    for i in range(7):
        z = 18.4+i*5.66
        a = ring(59., z, 2.58, 209.18, 10)
        b = ring(59., z, 2.12, 209.18, 10)
        surround(t, ring(59., z, 2.58, 208.41, 10), a, 0x778687)
        surround(t, a, b, ALLOY)
        inner = ring(59., z, 2.12, 208.84, 10)
        surround(t, b, inner, 0x525C62)
        t.metal.face(inner, 0x273538)
    for x in [50.6, 67.8]:
        t.metal.box(x, 35.4, 5.84, 39.4, 208.23, 209.05, 0x758180)
        for i in range(8):
            t.metal.face(rectangle(x, 18.6+i*4.8, 5.21, 4.3, 209.085), 0x42545D)


def complex_model(t):
    rng = random.Random(2008)
    # C, east of the through street. Narrow continuous western blade
    # engages a wide projecting horizontal stack above a dark sky lobby.
    hall(t, 49.5, 23.5, 44., 73.2, 4.16, 15.3, 'W', -4.2,
         (1.42, 7.82, .58, 19), [(-4, 17), (0, 17), (4, 17)], landing=.64)
    office(t, rng, 49.5, 23.5, 45.8, 75.7, 15.3, 66.3, 11, True)
    reveal(t, 58.2, 23., 22., 68.4, 66.32, 72.95)
    reveal(t, 44.5, 23.5, 6.4, 66., 66.3, 177.6)
    office(t, rng, 35., 23.3, 16.6, 71.2, 66.4, 178.4, 24, True, 'E')
    office(t, rng, 59.0, 23.6, 26.8, 76.9, 72.9, 205.45, 29)
    t.metal.box(59., 23.6, 24.6, 73.2, 205.4, 208.13, CHARCOAL)
    east_roof(t)
    for x in [45., 73.]:
        t.warm.box(x, 23.6, .28, 80., 207.97, 208.14, ALLOY)
    showroom(t)

    # B has a reverse joint. Pale vertical glazing wraps the western
    # corner with a setback revealing a dark band halfway up the north end.
    hall(t, -47.2, -38.5, 36.6, 56., 1.21, 15.72, 'E', -7.8,
         (.58, 2.32, .02, 9), [(-4.4, 8), (-2, 6)], threshold=.43)
    office(t, rng, -47.2, -38.5, 38.2, 58., 15.72, 76.4, 14)
    reveal(t, -56.8, -38., 15.6, 51., 76.4, 82.5)
    reveal(t, -47.8, -38.5, 6., 49., 76.4, 143.)
    office(t, rng, -37.2, -38.5, 18.8, 55.4, 76.5, 144.7, 16, omit='W')
    office(t, rng, -57.9, -38.7, 17.8, 60.1, 82.4, 153.73, 16, True, well=1.11)
    west_roof(t)
    t.metal.box(-37., -38., 14., 42., 144.8, 147.52, SLATE)

    # A is the shorter east-west volume on the south side of the court.
    hall(t, -39.2, 58.6, 48.7, 26., 2.33, 13.72, 'N', -4.5,
         (.58, 2.02, .94, 8), [(-4, 7), (0, 6), (4, 4)])
    office(t, rng, -39.2, 58.6, 50.6, 28.7, 13.72, 45.1, 7, True)
    reveal(t, -39.4, 58.7, 44.4, 23.2, 45.1, 51.3)
    office(t, rng, -39.3, 58.6, 50.9, 28.9, 51.2, 149.77, 23)
    t.metal.box(-39., 62., 44., 19.6, 149.87, 154.85, SLATE)


if __name__ == '__main__':
    model = Tower()
    complex_model(model)
    model.export('samsung-seocho')
