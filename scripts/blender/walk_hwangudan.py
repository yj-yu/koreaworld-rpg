"""Hwanggungu and the three arch gate, Sogong-dong, Seoul.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/walk_hwangudan.py
node scripts/compress-heroes.mjs public/models/heroes/palace-hwangudan.glb

Original Blender model. Metres in game space, up +Y, the existing landmark
origin, octagon centre and west wall. The recorded footpath sets the axis.
Overture Maps 2026-11-18.0, OSM contributors, ODbL, building 4bf4a5fe.
Korea Heritage Service, 1989-06-01 repair drawings and 2023 inspection
https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331101570000
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929786
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929797
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929784
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929799
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929790
https://www.heritage.go.kr/heri/cul/chartImgHeritage.do?file_seq=2929792
https://commons.wikimedia.org/wiki/File:Hwangudan_1.jpg
https://commons.wikimedia.org/wiki/File:Hwangungu_Hall_of_the_Wongudan_Altar.jpg
https://commons.wikimedia.org/wiki/File:Hwangudan_Gate_02.JPG
https://commons.wikimedia.org/wiki/File:Hwangudan_Stone_drums.JPG
Westin Josun Seoul, Temple of Heaven (hotel side, lighting reference)
https://www.marriott.com/en-us/hotels/selwi-the-westin-josun-seoul/photos/
OpenStreetMap contributors, ODbL, 2026-12-16, approximate turf boundaries
https://www.openstreetmap.org/way/767869619
Dimensions follow the section and floor plans. Gate location, rail
profiles, painted patterns, ornaments and evening light are estimates.
No imagery or plans are embedded in the model.
"""
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from painted_timber import Timber, make_atlas
from sky_hyperion import Plane

OUTPUT = ROOT / 'public/models/heroes/palace-hwangudan.glb'
PI = math.pi
sin, cos, tan = math.sin, math.cos, math.tan
SPLAY = tan(PI / 8)
AXIS = .4355
ORIGIN = 1.98, 5.065
GATE = 29.68
WALK = 9.315
PILLAR = 6.915
MIDDLE = 5.415
SHRINE = 3.705
LIMESTONE, ASH, CAP, SHADE = 0xcabeaa, 0xa69988, 0xddd0ba, 0x887866
CHARCOAL, MAUVE, RIDGE = 0x323338, 0x5e5a5a, 0xd8cdb9
LACQUER, CINNABAR = 0x763125, 0xa74e32
TEAL, JADE, DARK, OCHRE = 0x275951, 0x548673, 0x263c39, 0xd19855

structure = Timber('Hwanggungu_court')
painted = Timber('Hwanggungu_glow', 1)


def identity(x, y, z):
    return x, y, z


court = Plane(identity, *ORIGIN, cos(AXIS), -sin(AXIS))


def lathe(p, x, z, profile, n=8, top=True, mat=structure):
    """Turn stone, timber or bronze. Radius is measured to flats."""
    rings = []
    corners = [(sin((2*i-1)*PI/n)/cos(PI/n), cos((2*i-1)*PI/n)/cos(PI/n))
               for i in range(n)]
    for height, radius, finish in profile:
        ring = [p(x + u*radius, height, z + d*radius) for u, d in corners]
        if rings:
            prev = rings[-1]
            for i in range(n):
                mat.add([prev[i-1], prev[i], ring[i], ring[i-1]], finish)
        rings.append(ring)
    if top:
        mat.add(ring, finish if isinstance(finish, int) else ASH)


def side(index):
    a = index * PI/4
    return Plane(court, 0, 0, cos(a), -sin(a))


def masonry(p, a, b, y, h, z, inset, color):
    p.panel(structure, a, b, y, y+h, z, color)
    for u, sign in ((a, -1), (b, 1)):
        structure.add([p(u, y, z), p(u, y, z-inset), p(u, y+h, z-inset),
                       p(u, y+h, z)][::sign], color, .72)
    structure.add([p(a, y+h, z), p(b, y+h, z), p(b, y+h, z-inset),
                   p(a, y+h, z-inset)], color, 1.03)


def guardian(p, x, z, y, rotation):
    """Scalloped stone post with a seated, forward-facing animal finial."""
    q = Plane(p, x, z, cos(rotation), -sin(rotation))
    lathe(q, 0, 0, [(y, .178, ASH), (y+.14, .18, LIMESTONE),
                     (y+.23, .13, ASH), (y+.70, .13, LIMESTONE),
                     (y+.77, .18, ASH), (y+.83, .165, CAP)], 4)
    lathe(q, 0, -.025, [(y+.83, .132, ASH), (y+.89, .158, LIMESTONE),
                          (y+1.04, .127, ASH), (y+1.10, .105, LIMESTONE)], 6)
    lathe(q, 0, .046, [(y+1.04, .084, ASH), (y+1.12, .133, LIMESTONE),
                         (y+1.225, .12, CAP), (y+1.28, .064, LIMESTONE)], 6)
    q.box(structure, 0, y+1.08, .18, .14, .072, .079, LIMESTONE)
    for i in (-1, 1):
        q.panel(structure, .068*i-.018, .068*i+.018, y+1.156, y+1.18, .184, SHADE)
        q.box(structure, .102*i, y+.85, .117, .079, .133, .077, ASH)


def balustrade(p, a, b, d, n):
    base = 1.25
    p.box(painted, (a+b)/2, base+.52, d, b-a, .13, .22, CAP)
    p.box(structure, (a+b)/2, base+.49, d, b-a, .045, .18, ASH)
    for i in range(n):
        x = a+(b-a)*(i+.5)/n
        lathe(p, x, d, [(base, .147, ASH), (base+.06, .15, ASH),
                        (base+.23, .076, LIMESTONE), (base+.31, .107, ASH),
                        (base+.43, .167, LIMESTONE), (base+.51, .158, ASH)], 4, False)


def stairs(p):
    # Six exposed stone risers and the last rise to the terrace.
    outer = WALK + 2.14
    for i in range(7):
        height = (i+1)*1.25/7
        masonry(p, -.876, .876, height-.28, .28, outer-.315*i, .35, LIMESTONE)
        p.panel(structure, -.877, .877, height-.032, height, outer-.315*i+.008, CAP)
    for sign in (-1, 1):
        x = sign*1.022
        z = WALK-.15
        guardian(p, x, z, 1.25, 0)
        lathe(p, x, outer-.07, [(-.17, .172, ASH), (.13, .18, LIMESTONE),
                                 (.24, .121, ASH), (.82, .12, LIMESTONE),
                                 (.94, .154, CAP), (1.12, .055, LIMESTONE)], 4)
        for k in (-1, 1):
            u = x+.105*k
            structure.add([p(u, -.13, z), p(u, 1.61, z), p(u, .47, outer),
                           p(u, -.13, outer)][::k], ASH)
        for lo, hi, drop, col in [(1.61, 1.77, 1.14, LIMESTONE), (1.77, 1.91, 1.14, CAP)]:
            for k in (-1, 1):
                u = x+.122*k
                structure.add([p(u, lo, z), p(u, hi, z), p(u, hi-drop, outer),
                               p(u, lo-drop, outer)][::k], col)
            structure.add([p(x-.122, hi-drop, outer), p(x+.122, hi-drop, outer),
                           p(x+.122, hi, z), p(x-.122, hi, z)], col)
    for i in range(4):
        masonry(p, -1.31, 1.31, 1.15+i*.18, .28, 7.54-i*.31, .34, LIMESTONE)


def platform():
    for i in range(8):
        p = side(i)
        # Dressed courses and a flush paving strip on top of the plinth.
        for y, h, r, tone in ((-.33, .78, 9.47, .82), (.45, .47, WALK, .89),
                              (.92, .33, 9.46, 1)):
            w = SPLAY*r
            p.panel(painted, -w, w, y, y+h, r, 'granite', tone)
            if y != .45:
                structure.add([p(-w, y+h, r), p(w, y+h, r), p(3, y+h, 7.22),
                               p(-3, y+h, 7.22)], 'paving' if y > .4 else ASH)
        for h, r, col in ((.42, 9.485, ASH), (.909, 9.34, SHADE), (1.186, 9.48, CAP)):
            p.panel(structure, -r*SPLAY, r*SPLAY, h, h+.063, r, col)
        w = WALK*SPLAY
        guardian(p, w, WALK, 1.25, PI/8)
        if i in (0, 2, 6):
            balustrade(p, -w, -1.02, WALK, 3)
            balustrade(p, 1.02, w, WALK, 3)
            stairs(p)
        else:
            balustrade(p, -w, w, WALK, 8)
    lathe(court, 0, 0, [(1.17, 7.31, ASH), (1.60, 7.31, 'granite'),
                         (1.64, 7.33, CAP), (1.64, 5.74, 'paving'),
                         (1.98, 5.74, ASH), (1.98, 4.12, 'paving'),
                         (2.36, 4.12, LIMESTONE), (2.39, 4.15, CAP)])


def column(p, u, base, z, height, r):
    lathe(p, u, z, [(base-.04, r+.09, ASH), (base+.145, r+.09, LIMESTONE),
                    (base+.20, r+.041, CAP), (base+.23, r+.019, ASH)], 8)
    lathe(p, u, z, [(base+.20, r, LACQUER), (height-.32, r*.92, 'timber'),
                    (height-.16, r, TEAL), (height, r+.03, JADE)], 8, False, painted)


def gongpo(p, x, h, z, reach):
    # Stepped projecting arms. Flat reveals are packed into the shared pigment layer.
    for j, width in enumerate((.28, .46, .69)):
        y = h-.51+.153*j
        extent = reach*(.48+j*.24)
        a, b = z-.07, z+extent
        for sign in (-1, 1):
            u = x+sign*.081
            structure.add([p(u, y, a), p(u, y+.157, a), p(u, y+.218, b),
                           p(u, y+.062, b)][::sign], 'lotus')
        p.panel(painted, x-.082, x+.082, y+.061, y+.218, b, JADE if j != 1 else OCHRE)
        p.panel(painted, x-width/2, x+width/2, y-.024, y+.114, b-.127, 'lotus')
        structure.add([p(x-.084, y, a), p(x+.084, y, a), p(x+.084, y+.062, b),
                       p(x-.084, y+.062, b)], DARK)


def shrine():
    for i in range(8):
        p = side(i)
        w = SHRINE*SPLAY
        # Three lattice bays and two red frame courses between the upper eaves.
        for base, top in ((2.35, 6.55), (8.28, 10.99)):
            p.panel(structure, -w, w, base, top, SHRINE, 'timber', .75)
            for j in range(-1, 2):
                u = j*.949
                lo, hi = ((2.98, 4.38) if base < 4 else (9.04, 9.91))
                p.box(structure, u, lo-.036, SHRINE+.052, .885, hi-lo+.07, .115, DARK)
                p.panel(painted, u-.4, u+.4, lo, hi, SHRINE+.114, 'lattice')
            for y, h, col in ((lo-.32, .18, 'lotus'), (hi+.055, .135, LACQUER),
                              (hi+.19, .24, 'peony')):
                p.panel(painted, -w, w, y, y+h, SHRINE+.08, col)
        for j in (-1, 1):
            p.panel(structure, .472*j-.04, .472*j+.04, 8.7, 10.14, SHRINE+.132, LACQUER)
        column(p, w, 2.38, SHRINE, 10.91, .148)
        for j in (-1, 1):
            column(p, 1.89*j, 1.64, PILLAR, 4.54, .143)
        column(p, SPLAY*PILLAR, 1.64, PILLAR, 4.55, .149)
        column(p, SPLAY*MIDDLE, 1.98, MIDDLE, 6.94, .153)
        p.panel(painted, -SPLAY*MIDDLE, SPLAY*MIDDLE, 4.2, 6.93, MIDDLE, 'timber', .67)
        for radius, beam, amount in ((PILLAR, 4.62, 5), (MIDDLE, 7.046, 4), (SHRINE, 11.38, 3)):
            w = radius*SPLAY
            p.box(structure, 0, beam-.66, radius-.03, 2*w, .42, .28, DARK)
            p.panel(painted, -w, w, beam-.58, beam-.275, radius+.147, 'peony')
            p.panel(painted, -w, w, beam-.693, beam-.604, radius+.134, CINNABAR)
            for j in range(amount):
                gongpo(p, w*(2*j/amount-1), beam, radius, .67 if radius == PILLAR else .96)


def roof(outer, eave, core, peak, curl, bays):
    """Independent swept tile beds, arched hips, gapped ends and painted soffits."""
    for i in range(8):
        p = side(i)

        def point(u, t, up=0, inset=0):
            r = outer + (core-outer)*t - inset
            lift = curl*abs(u)**3.15*(1-t)**2.3
            y = eave + (peak-eave)*(.53*t+.47*t*t) + lift
            return p(u*r*SPLAY, y+up, r)

        count = 9
        sections = 4
        for j in range(count):
            l, r = 2*j/count-1, 2*(j+1)/count-1
            # Matched endpoints let the painted underside meet the cap at the corner.
            for k in range(sections):
                lo, hi = k/sections, (k+1)/sections
                a, b = (j*bays % count)/count, (j*bays % count+bays)/count
                structure.add([point(l, lo), point(r, lo), point(r, hi), point(l, hi)],
                              'tile', 1.13, [(a, lo), (b, lo), (b, hi), (a, hi)])
            for up, h, d, mat, finish in ((-.075, .195, 0, painted, 'edge'),
                                         (-.15, .079, .107, painted, JADE),
                                         (-.285, .154, .211, painted, 'lotus')):
                mat.add([point(l, 0, up, d), point(r, 0, up, d),
                         point(r, 0, up+h, d), point(l, 0, up+h, d)], finish)
            for outer_d, inner_d, up, rise, mat in ((0, .115, -.075, 0, structure),
                    (.11, .22, -.15, 0, structure), (.21, .93, -.285, .064, painted),
                    (.93, outer-core, -.221, min(.74, (peak-eave)*.39), structure)):
                mat.add([point(l, 0, up, outer_d), point(l, 0, up+rise, inner_d),
                         point(r, 0, up+rise, inner_d), point(r, 0, up, outer_d)],
                        'soffit', .86, [(0, 1), (0, 0), (.42, 0), (.42, 1)])
        # White lime on the hip and along the return into the upper storey.
        for j in range(8):
            t, u = j/8, (j+1)/8
            a = min(.88, .18/((outer+(core-outer)*t)*SPLAY))
            b = min(.88, .18/((outer+(core-outer)*u)*SPLAY))
            for k in (-1, 1):
                painted.add([point(k*(1-a), t, -.025), point(k, t, .218),
                               point(k, u, .218), point(k*(1-b), u, -.025)][::k], RIDGE)
        structure.add([point(.93, 0, 0), point(1, 0, 0), point(1, 0, .22)], MAUVE)
        if core > 1:
            structure.add([point(-1, 1, -.077), point(1, 1, -.077),
                           point(1, 1, .19), point(-1, 1, .19)], RIDGE)
            structure.add([point(-1, 1, .19), point(1, 1, .19), point(1, 1, .19, .28),
                           point(-1, 1, .19, .28)], RIDGE)


def spire():
    lathe(court, 0, 0,
          [(14.27, .68, CHARCOAL), (14.59, .77, MAUVE), (14.73, .7, RIDGE),
           (14.86, .72, MAUVE), (15.01, .49, ASH), (15.14, .66, LIMESTONE),
           (15.26, .67, CAP), (15.28, .49, ASH), (15.98, .47, LIMESTONE),
           (16.2, .31, ASH), (16.46, .387, 0xb69254), (16.62, .38, 0xc29854),
           (16.92, .22, 0xd1ac66), (17.04, .177, 0x6e5732), (17.18, .22, OCHRE),
           (17.66, .014, 0xb9915a)], 12)
    for i in range(8):
        p = side(i)
        structure.add([p(-.28, 14.74, .7), p(.28, 14.74, .7), p(0, 15.25, .85)], ASH)


def border_arch(p, u, radius, h):
    """Dressed voussoirs with a continuous reveal. A real opening from either side."""
    spring, n = 1.68, 14
    for j in range(n):
        a, b = PI*j/n, PI*(j+1)/n

        def arc(angle, z, extra=0):
            return p(u+(radius+extra)*cos(angle), spring+(radius+extra)*sin(angle), z)

        structure.add([arc(a, -.45), arc(a, .45), arc(b, .45), arc(b, -.45)], SHADE)
        for sign in (-1, 1):
            d = .45*sign
            lit = painted if sign > 0 else structure
            lit.add([arc(a, d), arc(a, d, .27), arc(b, d, .27), arc(b, d)][::sign],
                          LIMESTONE if (j % 3) else ASH, .78)
            l, r = [u+(radius+.269)*cos(t) for t in (b, a)]
            left, right = [spring+(radius+.269)*sin(t) for t in (b, a)]
            surface = [p(l, left, d-.01*sign), p(r, right, d-.01*sign),
                       p(r, h, d-.01*sign), p(l, h, d-.01*sign)]
            s, t = (l-u+radius+.27)/(radius+.27), (r-u+radius+.27)/(radius+.27)
            if j < n//2:
                s, t = s-1, t-1
            uv = [(s, (left-spring)/(h-spring)), (t, (right-spring)/(h-spring)),
                  (t, 1), (s, 1)]
            lit.add(surface[::sign], 'brick', .92, uv[::sign])


def tiled_ridge(p, x, w, y, z, h):
    half = w/2
    p.box(structure, x, y-.08, z, w-.12, .13, 1.18, MAUVE)
    for side_sign in (-1, 1):
        a, b = z+side_sign*.731, z+side_sign*.056
        n = max(1, round(w/1.48))
        for j in range(n):
            l, r = x-half+j*w/n, x-half+(j+1)*w/n
            structure.add([p(l, y, a), p(r, y, a), p(r, y+h, b), p(l, y+h, b)][::side_sign],
                          'tile', 1.3)
            structure.add([p(l, y-.123, a), p(r, y-.123, a),
                           p(r, y+.02, a), p(l, y+.02, a)][::side_sign], 'edge')
        end = x+side_sign*half
        structure.add([p(end, y-.074, z+.736), p(end, y-.074, z-.736),
                       p(end, y+h, z)][::side_sign], MAUVE)
    p.box(structure, x, y+h-.026, z, w+.03, .074, .132, RIDGE)


def three_arch_gate():
    """The central span is 2.795 m on centre, both side spans are 2.495 m."""
    p = Plane(court, 0, GATE)
    h = 3.447
    for u, radius in ((-2.645, .9775), (0, 1.1275), (2.645, .9775)):
        border_arch(p, u, radius, h)
    for x in (-3.8925, -1.3975, 1.3975, 3.8925):
        p.box(painted, x, -.42, 0, .54, 2.102, .903, 'brick', .96)
        p.box(painted, x, -.22, 0, .583, .36, .948, ASH)
        p.box(painted, x, 1.62, 0, .545, .057, .925, SHADE)
    p.box(painted, 0, h-.014, 0, 8.168, .182, .92, 'brick')
    p.box(painted, 0, h+.116, 0, 8.195, .059, 1.01, ASH)
    p.box(painted, 0, h+.137, 0, 3.10, .502, 1.04, 'brick')
    for sign in (-1, 1):
        x = sign*4.02
        p.box(painted, x, 1.677, 0, .276, 1.774, .88, 'brick')
        tiled_ridge(p, sign*2.839, 2.76, h+.2, 0, .38)
        p.box(painted, sign*5.042, -.39, 0, 1.78, 2.69, .694, 'brick')
        p.box(painted, sign*5.039, -.28, 0, 1.78, .791, .77, 'granite')
        tiled_ridge(p, sign*5.056, 1.792, 2.35, 0, .247)
    tiled_ridge(p, 0, 3.332, h+.69, 0, .346)


def precinct():
    # Short surviving wall in the west strip of the existing exclusion area.
    p = Plane(identity, -51.285, 6.105, cos(.739), sin(.739))
    p.box(structure, 0, -1.6, 0, 4.66, 3.21, .6, 'brick')
    p.box(structure, 0, -1.07, 0, 4.68, 1.211, .667, 'granite')
    tiled_ridge(p, 0, 4.89, 1.66, 0, .343)




def stone_drums():
    # Long axis of the three drums on the western lawn in the 1989 site plan.
    p = Plane(court, -36.5, 16, cos(.975), -sin(.975))
    p.box(structure, 0, -.66, 0, 7.12, .49, 2.16, 'granite')
    p.box(structure, 0, -.38, 0, 7.25, .285, 2.21, LIMESTONE)
    for x in (-2.18, 0, 2.18):
        p.box(structure, x, -.11, 0, 1.76, .129, 1.13, ASH)
        p.box(structure, x, .017, 0, 1.226, .289, .711, SHADE)
        p.box(structure, x, .30, 0, 1.475, .126, .831, LIMESTONE)
        # Projected cylindrical relief and continuous dark faces, radius 0.84 m.
        def circular(depth, radius, y):
            return p(x + radius*math.cos(y), 1.117 + radius*math.sin(y), depth)

        n = 24
        for j in range(n):
            a, b = 2*PI*j/n, 2*PI*(j+1)/n
            structure.add([circular(-.358, .835, a), circular(-.358, .835, b),
                           circular(.358, .835, b), circular(.358, .835, a)],
                          'relief', .96, [(0, 0), (0, 1), (1, 1), (1, 0)])
            for sign in (-1, 1):
                d = .359*sign
                structure.add([p(x, 1.117, d), circular(d, .838, a),
                               circular(d, .838, b)][::sign], 0x918879)
        for sign in (-1, 1):
            p.box(structure, x, .014, sign*.36, 1.16, .27, .071, 'relief')

    for u in (-3.324, -1.096, 1.096, 3.324):
        for d in (-.962, .962):
            lathe(p, u, d, [(-.38, .147, SHADE), (-.07, .182, ASH),
                             (.061, .127, LIMESTONE), (.195, .166, LIMESTONE),
                             (.285, .11, ASH), (.43, .03, CAP)], 4)
            if u < 3:
                for i in range(7):
                    def sag(j):
                        return (u+j*.316, .24 - .122*sin(j*PI/7))
                    a, y = sag(i)
                    b, v = sag(i+1)
                    structure.add([p(a, y, d), p(b, v, d), p(b, v+.028, d),
                                   p(a, y+.028, d)][::1 if d > 0 else -1], CAP)


def garden():
    """Baked on the levelled summit of the local height tile. No runtime plane."""
    # Approximate width in 2 m slices of the garden from north to south,
    # clipped on the west by the hotel. Leave a worn strip along the path.
    west = [8, 13, 15, 16, 18, 19, 20, 21, 21, 21, 21, 21, 21, 20, 20, 20, 19, 19, 19, 19]
    east = [4, 8, 12, 14, 15, 17, 18, 19, 20, 21, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22]

    for sign, span in ((-1, west), (1, east)):
        def patch(i, j):
            x, z = sign*j*span[i]/11, i*2-14
            h = .049 - .0061*max(0, z-11)*max(0, -x/10)
            return court(x, h, z)

        def tint(i, j):
            x, z = j*span[i]/11, i*2-14
            margin = math.hypot(x, z)-10.2
            if z > 0:
                margin = min(margin, x-3.4)
            # Variation follows usage and the shade under the shrub borders.
            mottling = sin(x*2.12 + z) * cos(z*1.22) + .36*sin(sign*x-z)
            turf = min(1., max(0., margin*.25 + .10*mottling))
            light = (1-.18*math.exp(-((x-15.4)**2))) * (.94+.054*mottling)
            return tuple((1.-k*turf)*light for k in (.67, .45, .87)) + (1.,)

        def skirt(a, b):
            x, h, z = patch(*a)
            u, v, d = patch(*b)
            structure.add([(x, h, z), (u, v, d), (u, v-.34, d), (x, h-.34, z)][::sign],
                          ASH)

        for i in range(len(span)-1):
            for j in range(11):
                corners = [(i+1, j), (i+1, j+1), (i, j+1), (i, j)][::sign]
                structure.add([patch(*k) for k in corners], 'sand')
                structure.colors[-4:] = [tint(*k) for k in corners]
            skirt((i, 11), (i+1, 11))
        for j in range(11):
            skirt((0, j), (0, j+1))
            skirt((len(span)-1, j+1), (len(span)-1, j))
        a = sign*15.42
        for z in (-3, 4, 11, 18):
            court.box(structure, a, -.168, z, 1.007, .248, 6.972, 0x69714a)
            court.box(structure, a-.53*sign, -.15, z, .117, .254, 6.972, ASH)
            for j in range(5):
                # Lightly clipped ornamental shrubs.
                g = z-2.7+j*1.35
                r = .49-.077*sin(j*1.93+z)
                lathe(court, a, g, [(.04, r*.81, DARK), (.22, r, 0x415737),
                                    (.43, .92*r, 0x51683d), (.58+.074*sin(z*j), .65*r, 0x617442)], 6)
    for j in range(17):
        z = 11.29+1.07*j
        drop = max(0, j-13) * .031
        court.box(structure, 0, -.151-drop, z+.535, 1.87, .256, 1.066, 'paving', .92)
        for sign in (-1, 1):
            court.box(structure, sign*.99, -.16-drop, z+.535, .11, .253, 1.066, ASH)


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    platform()
    shrine()
    roof(8.28, 4.75, MIDDLE, 5.94, .48, 3)
    roof(7.82, 7.21, SHRINE, 8.82, .71, 3)
    roof(5.91, 11.42, .51, 14.62, .83, 3)
    spire()
    three_arch_gate()
    precinct()
    stone_drums()
    garden()
    atlas = make_atlas()
    triangles = [m.export(atlas) for m in (structure, painted)]
    print('Hwanggungu', triangles, sum(triangles), 'triangles')
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_yup=True,
        export_normals=True, export_texcoords=True, export_tangents=False,
        export_materials='EXPORT', export_attributes=True, export_vertex_color='ACTIVE',
        export_animations=False, export_lights=False, export_cameras=False)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUTPUT)
