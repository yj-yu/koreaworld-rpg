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
(append -- --update-site to refresh the walkable volumes when dimensions change)
then node scripts/compress-heroes.mjs public/models/heroes/samsung-seocho.glb
then node scripts/watermark-assets.mjs --register public/models/heroes/samsung-seocho.glb
"""
import random
import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_gangnam import Tower, Wall, mix, walls
from landmark_site import sync_site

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


# Coordinates in the local showroom frame shared by the mesh and collider.
BEDS = [(42., -18.96, 28.8, 6.29), (26.56, -28., 5.4, 22.22),
        (60.12, -30.1, 1.72, 22.77), (33., -40.19, 13.4, 2.1),
        (45.13, -40.19, 6.5, 2.1), (54.04, -40.19, 8.8, 2.1)]
SEATS = (29.4, 34.63, 49.45, 54.36)
LAWNS = [(32.12, 8.7), (45.3, 6.4), (53.7, 8.2)]
ROWS = [(-27.92, 8.3, 0x718845, 0x52632E), (-36.24, 5.5, 0x62773B, 0x829853)]


def apply_bounds(row, shapes):
    if len(row['coll']) not in (3, 18) or len(shapes) not in (3, 4) or len(row.get('plat', [])) not in (0, 8):
        raise ValueError('Unexpected Seocho footprints. Check before replacing them.')
    # The top used to be shared by the tower and its lower exhibition wing.
    # Divide their original footprint at the back edge of the garden.
    parts = [[19.5, 74, -15.4, 65.5, 209.35], [-67.5, -26.5, -69.5, -8, 153.85],
             [-65.5, -13, 43.5, 73.8, 154.85], [19.5, 74, -48.5, -15.4, 21.88]]
    c, s = cos(row['ry']), sin(row['ry'])

    def floor(a, b, u, v, y):
        # Platforms in the runtime are relative to the site, already rotated.
        return dict(pts=[[round(x*c+z*s, 6), round(z*c-x*s, 6)]
                         for x, z in [(a,u), (a,v), (b,v), (b,u)]], h=y)

    def fixture(a, b, u, v, top):
        parts.append([round(a, 4), round(b, 4), round(u, 4), round(v, 4), top, None, 21.83])

    fixture(20.59, 20.86, -46.4, -15.4, 22.66)
    fixture(71.14, 71.41, -46.4, -15.4, 22.66)
    fixture(20.6, 71.4, -46.53, -46.27, 22.66)
    fixture(62.94, 67.8, -34.6, -27.6, 22.4)
    for (x, z, w, d), y in zip(BEDS, [27.93, 27.93, 23.24, 23.03, 23.03, 23.03]):
        fixture(x-w/2, x+w/2, z-d/2, z+d/2, y)
    for x in SEATS:
        fixture(x-1.9, x+1.9, -22.955, -22.205, 22.43)
    row['coll'] = parts
    row['plat'] = [floor(20.55, 71.45, -46.6, -14.4, 21.88), floor(24.4, 60.4, -42.34, -17.94, 21.91)]
    for x, w in LAWNS:
        for z, d, _, _ in ROWS:
            row['plat'].append(floor(x-w/2, x+w/2, z-d/2, z+d/2, 21.954))
    for tower, box in zip(shapes[:3], parts):
        tower[5] = round(box[4]-tower[2], 3)
    shapes[3:] = [['b', round(46*c-30.5*s, 3), -4.2, round(-30.5*c-46*s, 3),
                   50.9, 26.86, 32.2, row['ry'], 6062754]]


def planted_terrace(t):
    # Looking south from Seocho-daero the high planting wraps the rear and
    # right. A low border, separate lawns and a path leave the centre open.
    # The roof and rail retain their original dimensions. All garden
    # dimensions, colours and species are visual estimates from KPF P1L.
    rng = random.Random(74)
    leaves = random.Random(727)
    deck = 21.88
    t.stone.box(46., -30.5, 50.9, 32.2, 21.55, deck, 0x686967)
    for wall in walls(46., -30.5, 50.55, 31.8):
        turn = 1 if wall.dz else -1
        wall.block(t.metal, 0, wall.width+turn*.26, 21.85, 22.58, -.13, .13, 0x899AA3)
        wall.block(t.metal, 0, wall.width+turn*.4, 22.53, 22.66, -.2, .2, ALLOY)

    def bed(x, z, w, d, base, y, shade, top, path=False):
        # Omit the underside against the slab. Sloped sides blend into the
        # clipped greenery, with the shadow baked into the lower vertices.
        bottom = rectangle(x, z, w, d, base)
        rim = rectangle(x, z, w-.19, d-.19, y)
        for i in range(4):
            t.stone.face([bottom[i-1], bottom[i], rim[i], rim[i-1]], shade, top)
        if not path:
            t.stone.face(rim, top)
            return
        # Flush granite strips between the lawns. Split the paving instead
        # of overlaying coplanar lines. The joint spacing is estimated.
        right, _, far = rim[0]
        left, _, near = rim[2]

        def slab(a, b, c, d, colour):
            t.stone.face(rectangle((a+b)/2, (c+d)/2, b-a, d-c, y), colour)

        a, b = 36.63, 41.94
        slab(left, a, far, near, 0x969794)
        slab(b, right, far, near, 0x949793)
        for edge in (a,b-.14):
            slab(edge, edge+.14, far, near, 0x6A7170)
        for k in range(16):
            z1 = far+(near-far)*k/16
            z2 = far+(near-far)*(k+1)/16
            slab(a+.14, b-.14, z1, z1+.045, 0x747B79)
            slab(a+.14, b-.14, z1+.045, z2, (0xACACA4,0xA7A8A2,0xA2A49E)[k%3])

    # Closed lawn edges keep the soil in contact with the paving. The
    # lawn colour changes gradually from the path to the shaded border.
    bed(42.4, -30.14, 36., 24.4, 21.84, 21.91, 0x747875, 0x999E99, path=True)
    for x, width in LAWNS:
        for z, depth, first, last in ROWS:
            ground = rectangle(x, z, width, depth, 21.898)
            rim = rectangle(x, z, width-.085, depth-.085, 21.954)
            for i in range(4):
                t.stone.face([ground[i-1], ground[i], rim[i], rim[i-1]], 0x525947)
            t.stone.face(rim, first, last)
    # Skylight on the east side. Glass and mullions share the tower batches.
    # Seat the curb inside the slab so there is no coplanar lower face.
    t.metal.box(65.37, -31.1, 4.87, 7., deck-.06, 22.35, 0xB0B6B4)
    for x in (64.33, 66.41):
        for j in range(4):
            t.glass.face(rectangle(x, -33.5+1.6*j, 1.98, 1.49, 22.4), 0x3E596B, 0x7397A7)
    # Darker edging, then clipped hedges at the street and east side.
    for x, z, w, d in BEDS:
        bed(x, z, w, d, deck, 22.36, 0x433834, 0x835F43)
        bed(x, z, w-.32, d-.32, 22.33, 23.24 if d > 5 else 23.03, 0x213B25,
            rng.choice([0x4F712E, 0x6A8233, 0x65752D]))
    for x in SEATS:
        bed(x, -22.58, 3.8, .75, 21.91, 22.43, 0x553B27, 0xAD7747)
        # Four boards with recessed joints. A thin strip on the face facing
        # the path uses the existing warm lights. Night levels are estimated.
        for gap in (-.14, 0, .14):
            t.stone.face(rectangle(x, -22.58+gap, 3.6, .025, 22.441), 0x573A28)
        t.warm.face([(x+u, y, -22.951) for u,y in
                     [(1.55,21.98), (-1.55,21.98), (-1.55,22.025), (1.55,22.025)]], 0xAE8550)

    # Crown groups overlap the two branch tips. Vary the height, spread
    # and lighting of the small outer clusters, keeping the trunk in shade.
    def crown(x, z, y, r, n, top):
        angle = leaves.random()*tau
        width = leaves.uniform(.82, 1.13)
        points = [(x, y-.78*r, z), (x+.12*r, y+.79*r, z-.19*r)]
        shades = [mix(0x22391D, top, .17), mix(0xB8BF6F, top, .59)]
        for k, (height, extent) in enumerate(((-.30, .95), (.34, .88))):
            for i in range(n):
                a = angle+tau*(i+.42*k)/n
                radius = r*extent*leaves.uniform(.85, 1.14)
                points.append((x+width*radius*sin(a), y+r*(height+leaves.uniform(-.19,.19)), z+radius*cos(a)))
                light = leaves.uniform(.28,.60) if not k else leaves.uniform(.66,1.)
                shades.append(mix(0x253F23, top, light))
        faces = []
        for i in range(n):
            a, b = 2+(i-1)%n, 2+i
            faces.extend([(0,b,a), (a,b,a+n), (a+n,b,b+n), (a+n,b+n,1)])
        t.stone.smooth_patch(points, faces, shades)

    trees = [(x, -19.) for x in (30.4, 35.2, 39.64, 44.15, 48.88, 53.48)]
    trees += [(26.43, z) for z in (-20.4, -24.4, -28.8, -33.3, -37.3)]
    for x, z in trees:
        x += rng.uniform(-.48, .48)
        z += rng.uniform(-.48, .48)
        h, r = rng.uniform(25.42, 26.28), rng.uniform(2.19, 2.63)
        branch = (x, 23.78, z)
        t.stone.rod((x, 22.78, z), branch, .183, 0x634937)
        for j in (-1, 1):
            p, q = x+j*.88, z+rng.uniform(-.76, .76)
            t.stone.rod(branch, (p, h-.15, q), .124, 0x533F2D)
            crown(p, q, h+.24*j, r*.62, 5, rng.choice([0x69963C, 0x809B3F, 0x558642, 0x708E42]))
        crown(x-.14, z+.1, h+.56, r*.53, 4, 0x779449)
        turn = leaves.random()*tau
        for i in range(6):
            a = turn + tau*i/6
            distance = leaves.uniform(.54,.77)*r
            height = h+leaves.uniform(-.77,.22)
            colour = leaves.choice([0x6A833B, 0x98A847, 0x63893A, 0x739D56, 0x6B853F])
            crown(x+distance*sin(a), z+distance*cos(a), height, r*leaves.uniform(.32,.45), 3, colour)


def showroom(t):
    # The street drops almost four metres at the west end. Extend those
    # two handrails further than the ones by the central doors.
    hall(t, 46., -28.9, 49.6, 28.5, 3.59, 11.24, 'N', -4.2,
         (1.42, 5.22, -.41, 20), [(-2, 2), (2, 3), (10, 12), (12, 19)], half=25.24)
    t.glass.box(46., -30.48, 50.2, 31.45, 11.21, 21.63, 0x284350)
    for wall in walls(46., -30.48, 50.2, 31.45):
        if wall.side == 'S':
            continue
        # The upper shelves wrap the corners. Below them a shorter wing
        # stops over the east end of the entrance. The folds meet the
        # glazing at the back, so no hidden back face is needed.
        for j in range(12):
            y = 11.35+j*.85
            if j < 4 and wall.side == 'W':
                continue
            a, b = -wall.width/2, wall.width/2
            if wall.side == 'N':
                a -= .63
                b = -4.4 if j < 4 else b+.63
            wall.fin(t.metal, (a+b)/2, (b-a)/2, y, y+.205, .63, ALLOY, horizontal=True)
            if j < 4 and wall.side == 'N':
                p = wall.at
                t.metal.face([p(b,y),p(b,y+.205),p(b,y+.205,.63),p(b,y,.63)], ALLOY)
            if j in (2, 7):
                for u in (-.29, 0, .29):
                    wall.panel(t.warm, (u-.082)*wall.width, (u+.082)*wall.width,
                               y+.44, y+.69, 0x546C76, off=.04)
        for j in range(1, round(wall.width/2.62)):
            wall.fin(t.metal, j*2.62-wall.width/2, .036, 11.41, 21.54, .16, 0x6D828C)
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
    sync_site('samsung-seocho', apply_bounds, '--update-site' in sys.argv)
    model = Tower()
    complex_model(model)
    model.omit_enclosed_faces()
    model.export('samsung-seocho')
