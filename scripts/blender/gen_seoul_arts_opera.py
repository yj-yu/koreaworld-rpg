"""Seoul Arts Center Opera House and the separate Vitamin Station road entrance.

Build from repo root with Blender 4.3.2, Pillow, Noto Sans CJK, Node and gen_a69_seoul_arts_center.py.
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_arts_opera.py -- out/seoul-arts-opera.glb
node scripts/compress-heroes.mjs out/seoul-arts-opera.glb

seoul-arts-opera at 37.479277575431645, 127.01374401986556, ry .34.
Height origin 75.65882 m. In the Music Hall's rotated frame the centre of
the circular auditorium is (178.94547, -5.26196). Its cladding wraps all
52 vertices of the former c_6_19 footprint. That shell was removed in
#112. Use the original plan in projected metres, independent of chunk slots.
The public street entrance lies between #1 and #2 to the north. The white
canopy over the street facade is not part of the Opera House's gat.

References viewed 2026-12-16, photos undated unless noted:
https://www.sac.or.kr/site/main/welcome/welcome (plan, site and fly tower)
https://www.sac.or.kr/site/main/content/spaceGuideMap (section relationships)
https://www.sac.or.kr/site/main/content/musicFountain (west portico at night)
https://www.sac.or.kr/site/main/content/stairsSquare (north arcade)
https://english.visitseoul.net/entertainment/Seoul-Arts-Center/ENP003986
(daylight western entrance and eave profile, night colonnade, Vitamin Station)
https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_20.JPG
(2014 road view and radial centreline)
https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_08.JPG
(2014 lower plaza)
https://en.wikipedia.org/wiki/File:Seoul_Arts_Center.jpg (2009, context)
OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright
(ways 606624824 and 343504377 plus the in-game outlines and heightfield).

Generated surfaces, plain typography, no banners or copied images. Dimensions
above the base, stage/service elevations, underside spacing, reflections, time
of day lighting and the extent of the street canopy are visual estimates.
The concert screen is an original, unlettered graphic. The threshold follows
the continuous walk from the sidewalk seen in the Visit Seoul photograph.
As-built levels are unknown. Eight 10 m height samples in height_3_9.bin
approximate the forecourt based on the road grade at the crossing.
The rear and staff entrances are simplified on the sloping game terrain.
"""
from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_a69_seoul_arts_center import (  # noqa: E402
    OPERA, UP, DOWN, TAU, Wall, atlas, box, cap, column, crop, edges, local, music_square,
    glass, ground, interval, lift, light, loop, metal, mitres, pole, radial,
    save, stairs, stone, sweep,
)


# The existing eastern campus polygon includes the round public side and
# asymmetric back-of-house structures. The upper glazed drum is concentric
# with the exposed 50.59 m radius arc, not with the entire site's centroid.
COLUMNS = 44
N = 2*COLUMNS
PITCH = TAU/COLUMNS
WEST = -12*PITCH
BASE_TOP = 13.49
SOFFIT = 21.45
CROWN = 42.31


def grade(p):
    return ground(*p, origin=OPERA)


def drum_bay(f, i):
    """Keep the sidewalk doors at grade as the western plaza rises by 12 m."""
    w = f.w
    centre = f.xy(w/2)
    h = grade(centre)
    f.tiles(0, w, -14.35, 4.36, 0, 'granite' if 9 <= i <= 14 else 'ashlar')
    if i in range(3, 11):
        # Lower plaza, under the round lobby. Tall piers bracket a two-level
        # glazed front, landing on a continuous retained base.
        y = -9.08
        f.face(.042, w-.042, y-.12, -4.21, .052, 'door' if i in (5, 6, 7) else 'bay', glass)
        f.face(.042, w-.042, -4.17, 3.95, .052, 'bay', glass)
        f.band(0, w, -4.33, -4.11, .02, .38, 'rim', metal)
        f.band(0, w, 3.82, 4.36, -.013, .42, 'pale')
        f.band(0, w, y-.86, y, -.02, .41, 'granite')
        for x in (w*.33, w*.66):
            f.post(x, .122, y, 3.97, .04, .166, 'zinc', metal)
        column(f.xy(.47, -.248), y-.62, 4.37, .545, .88, 10)
        if i in (5, 6, 7):
            f.band(.16, w-.11, -5.21, -4.93, .23, 1.91, 'rim', metal,
                   ends=True, underside='lightwell', underside_batch=light)
            stairs(f, 0, w, y+.01, .4, 3, .14, .284)
    elif i in (16, 17, 18, 19):
        # West vestibule. Its approach is a sloping path in the terrain mesh.
        # Short independent threshold sections follow the existing outline.
        seams = interval(.018, w-.018, 2)
        for j, (l, r) in enumerate(zip(seams, seams[1:])):
            y = grade(f.xy((l+r)*.5))+.09
            is_door = i in (17, 18)
            key = 'door' if is_door else 'bay'
            f.face(l, r, y-.154, y+3.46, .053, key, glass)
            f.face(l, r, y+3.46, 4.29, .053, 'sky', glass)
            f.face(l, r, y+3.412, y+3.56, .119, 'edge', metal)
            f.band(l, r, y-.67, y, -.02, .35, 'granite', ends=True)
            for u in (l+.082, r-.082):
                f.post(u, .137, y, 4.31, .04, .244, 'rim', metal)
            if is_door:
                for k in (-1, 1):
                    x = (l+r)*.5+k*.142
                    pole(f.p(x, y+1.024, .168), f.p(x, y+1.94, .168), .038, 'brass', metal, 5)
                f.band(l+.09, r-.09, y+3.46, y+3.563, .16, .265, 'blue', light)
        f.face(0, w, 4.29, 4.37, .025, 'rim', metal)
        # West entry columns are engaged to keep the approach unobstructed.
        if i != 16:
            column(f.xy(.56, -.238), grade(f.xy(.56, .24))-.42, 4.38, .526, .25)
    elif i in (15, 20):
        y = h+2.82
        u = w*(.7 if i == 15 else .3)
        pole(f.p(u, y, -.04), f.p(u, y, .29), .96, 'rim', metal, 20)
        pole(f.p(u, y, .27), f.p(u, y, .31), .78, 'frost', glass, 20, True)
    elif 11 <= i < 15:
        # Retaining wall wrapping into the higher Music Plaza.
        f.tiles(0, w, -12.12, -4.8, .043, 'base')
        f.band(0, w, -4.91, -4.66, -.01, .29, 'trim')
        f.face(0, w, -3.52, -1.63, .072, 'ribbon', glass)
        f.band(0, w, -1.66, -1.51, 0, .32, 'pale')
    elif i >= 21:
        f.band(0, w, .28, .56, -.023, .206, 'trim')
        if i in (23, 24):
            f.face(w*.25, w*.52, 3.11, 3.72, .057, 'louvre', metal)
    # A backing face closes the void below the sloping clerestory window.
    f.tiles(0, w, 4.36, BASE_TOP, 0, 'fluted')


def rear_wall(f, i):
    """Stepped loading elevations following the 52-point polygon."""
    w = f.w
    p = f.xy(w*.5)
    g = grade(p)
    f.tiles(0, w, -16.52, BASE_TOP, 0, 'ashlar', dx=10.52, dy=8.84)
    f.tiles(0, w, -16.52, min(10.28, g+1.22), .036, 'base', dx=11, dy=8.1)
    f.band(0, w, BASE_TOP-.63, BASE_TOP-.26, -.03, .223, 'trim', ends=True)
    if w < 2:
        return
    if i in (0, 1, 2, 47, 44, 49):
        for j in range(max(1, round(w/7.2))):
            span = w/max(1, round(w/7.2))
            l, r = j*span, (j+1)*span
            y = grade(f.xy((l+r)/2))+.093
            if w > 8:
                f.face(l+.34, r-.34, y-.076, y+5.17, .087, 'louvre', metal)
                f.band(l+.158, r-.158, y+5.06, y+5.32, .06, .83, 'rim', metal,
                       ends=True, underside='soft', underside_batch=light)
                f.band(l+.308, r-.308, y-.91, y+.031, .043, .361, 'base', ends=True)
            for yy in (-2.1, 3.51, 9.04):
                if yy < y+5.46:
                    continue
                f.face(l+.71, r-.71, yy, yy+1.87, .046, 'ribbon', glass)
                f.band(l+.6, r-.6, yy-.112, yy, -.02, .234, 'trim', ends=True)
            f.post(l+.23, .32, min(g-1.1, y-.45), BASE_TOP-.63, -.02, .233, 'pale')
    elif i in (26, 27, 28, 42, 45, 46, 48):
        if w > 4.6:
            f.face(.34, w-.34, 9.44, 11.37, .052, 'ribbon', glass)
            if i in (26, 42):
                f.face(.43, min(w-.45, 5.97), g+.087, g+3.8, .1, 'door', glass)
                f.band(.28, min(w-.28, 6.12), g+3.8, g+4.1, .019, .99, 'zinc', metal,
                       ends=True, underside='lightwell', underside_batch=light)
                f.band(.35, min(w-.34, 5.95), g-.88, g+.106, .015, .33, 'trim', ends=True)
        f.post(.21, .326, g-1.75, BASE_TOP-.41, -.014, .281, 'granite')
    else:
        # Natural hillside along the outer curved service wing.
        if w > 3.5:
            f.face(.54, w-.54, 10.45, 12.29, .082, 'ribbon', glass)
            f.band(.43, w-.43, 10.28, 10.45, -.024, .194, 'pale', ends=True)
            if i in (36, 37, 38, 39, 40):
                f.face(.54, w-.54, 7.01, 8.98, .11, 'bay', glass)
        f.post(.34, .5, min(g-2.03, 7), BASE_TOP-.56, -.014, .288, 'granite')


# Previous map footprint, checked against OSM relation 8439129.
# Preserve map precision at the service road.
PLAN = [
    (3196.5, 9611.3), (3207.3, 9619.2), (3209.4, 9618.4), (3210.7, 9622.9),
    (3214.2, 9627.2), (3233.8, 9620.1), (3238.4, 9632.8), (3238.9, 9632.6),
    (3246.4, 9654.0), (3237.9, 9657.9), (3241.1, 9670.3), (3232.0, 9674.7),
    (3232.4, 9679.6), (3233.0, 9684.0), (3231.9, 9685.6), (3228.4, 9698.5),
    (3225.0, 9709.3), (3220.6, 9718.5), (3215.8, 9725.4), (3206.3, 9735.7),
    (3201.1, 9739.9), (3195.2, 9744.0), (3184.6, 9749.5), (3172.1, 9753.7),
    (3168.7, 9743.5), (3160.9, 9746.2), (3154.9, 9727.9), (3147.3, 9727.5),
    (3143.0, 9726.7), (3134.6, 9724.1), (3129.8, 9721.8), (3122.0, 9716.5),
    (3116.5, 9711.4), (3113.9, 9708.2), (3108.2, 9698.8), (3105.2, 9690.6),
    (3103.7, 9683.4), (3103.4, 9677.8), (3104.5, 9666.8), (3107.1, 9658.2),
    (3109.8, 9652.6), (3112.8, 9647.9), (3116.4, 9643.4), (3120.4, 9639.5),
    (3124.9, 9635.9), (3129.3, 9633.1), (3136.7, 9629.8), (3141.8, 9628.2),
    (3148.8, 9627.0), (3154.0, 9626.8), (3180.1, 9617.5), (3185.7, 9605.6),
]


def cladding():
    from mathutils import Vector
    ring = [local(*Vector(p), OPERA) for p in PLAN]
    if sum(x*v-z*u for (x, z), (u, v) in edges(ring)) > 0:
        ring = ring[:1]+ring[:0:-1]
    assert len(ring) == 52 and abs(ring[6][1]+50.56) < .08
    normals = mitres(ring)
    # The rear hillside road approaches to 25 cm from the original wall.
    # Compress the reveals around that corner and keep the old collision line.
    class ServiceWall(Wall):
        def xy(self, u, d=0):
            if d > .018:
                d = .018+.084*(d-.018)/(.08+d-.018)
            return super().xy(u, d)

    shell = []
    for i, ((x, z), (nx, nz)) in enumerate(zip(ring, normals)):
        dist = .103 if 35 <= i <= 45 else .154
        shell.append((x+dist*nx, z+dist*nz))
    for i, (a, b) in enumerate(edges(shell)):
        f = (ServiceWall if 35 <= i <= 44 else Wall)(a, b)
        if 3 <= i <= 25:
            drum_bay(f, i)
        else:
            rear_wall(f, i)
        # The visible portion of this podium is star-shaped from the drum.
        # Close the top under the balcony. The lift core is inside.
        p = [a, b, (0, 0)]
        stone.face([lift(q, BASE_TOP) for q in p], 'paving', UP,
                   [((x+53)/150, (z+60)/141) for x, z in p])
    return ring


def clerestory():
    # Dark tilted roof lights are tucked below the fluted gallery parapet.
    start, end = radians(-163), radians(20.6)
    angles = interval(start, end, 56)
    for a, b in zip(angles, angles[1:]):
        # The south hillside rises by nearly three metres. Taper the apron
        # under the continuous window band to leave room for passing walkers.
        y, h = [max(4.337, grade(radial(0, 0, 53.01, t))+2.55) for t in (a, b)]
        A, B = radial(0, 0, 53.01, a), radial(0, 0, 53.01, b)
        stone.face([lift(A, y), lift(B, h), lift(radial(0, 0, 50.22, b), h),
                    lift(radial(0, 0, 50.22, a), y)], 'shadow', DOWN)
        stone.face([lift(A, y), lift(B, h), lift(B, 6.119), lift(A, 6.119)],
                   'ashlar', (sin(a), 0, -cos(a)), crop(w=.35, h=.24))
    sweep(0, 0, 56, [(53.01, 6.119, metal, 'zinc'),
                      (52.91, 6.27, glass, 'sky'),
                      (50.968, 8.96, metal, 'rim'),
                      (51.05, 9.11, light, 'fluted'),
                      (51.05, 12.97, stone, 'trim'),
                      (51.21, 13.04, stone, 'ivory'),
                      (51.21, 13.59, stone, 'pale'),
                      (50.29, 13.59, stone, 'reveal'), (50.29, 13.285)], start, end)
    for t in angles:
        pole(lift(radial(0, 0, 52.91, t), 6.23), lift(radial(0, 0, 50.993, t), 9.07),
             .067, 'zinc', metal, 4)
    # Small curved relief under the centre column, as seen from the fountain.
    x, z = radial(0, 0, 50.62, WEST)
    sweep(x, z, 12, [(1.94, 6.09, glass, 'sky'), (1.66, 9.04, light, 'fluted'),
                      (1.66, 13.16, stone, 'trim'), (1.51, 13.62, stone, 'ivory'),
                      (.445, 13.62)], WEST-1.46, WEST+1.46)


def vestibule():
    """The shallow semicircular overdoor returns into the west curtain wall."""
    x, z = radial(0, 0, 47.61, WEST)
    a, b = WEST-pi/2, WEST+pi/2
    sweep(x, z, 28, [(10.11, 4.279, stone, 'fluted'), (10.11, 6.207, metal, 'zinc'),
                      (9.86, 6.307, metal, 'pewter'), (1.89, 6.307)], a, b)
    arcs = interval(a, b, 28)
    for i, (t, v) in enumerate(zip(arcs, arcs[1:])):
        for h, r0, r1, key in ((4.279, .49, 9.48, 'coolwell'), (4.279, 9.48, 10.11, 'soft')):
            light.face([lift(radial(x, z, r, q), h) for r, q in [(r0, t), (r1, t), (r1, v), (r0, v)]],
                       key, DOWN)
        if i % 2 == 0:
            pole(lift(radial(x, z, 1.88, t), 4.245), lift(radial(x, z, 9.55, t), 4.245),
                 .055, 'zinc', metal, 4)


def colonnade():
    """Stone columns, back wall and an individually modelled rafter course."""
    for i in range(COLUMNS):
        t = i*PITCH
        a, b = t+PITCH, t
        f = Wall(radial(0, 0, 46.31, a), radial(0, 0, 46.31, b))
        w = f.w
        # The full-height bay is recessed behind the gallery line.
        key = 'bay' if i % 5 != 3 else 'sky'
        f.face(0, w, BASE_TOP-.04, SOFFIT+.01, 0, key, glass)
        f.face(0, w, BASE_TOP-.05, BASE_TOP+.22, .056, 'rim', metal)
        for h in (16.27, 19.32):
            f.face(0, w, h, h+.111, .073, 'zinc', metal)
        for u in (w*.25, w*.5, w*.75):
            f.post(u, .097, BASE_TOP, SOFFIT, .002, .147, 'edge', metal)
        # Skip only the columns entirely contained within the fly tower.
        if 6 <= i <= 10:
            continue
        column(radial(0, 0, 49.15, t), BASE_TOP-.12, SOFFIT, .796, .446, 12)
        if i % 3 == 0:
            f.post(.194, .38, BASE_TOP-.04, SOFFIT, -.02, 2.98, 'ivory')
        # The ceiling lamps sit behind the stone gallery.
        f.face(.17, w-.17, SOFFIT-.36, SOFFIT-.21, .1, 'lamp', light)
        if i <= 4 or i > 22:
            for k in range(5):
                q = t+PITCH*(k+.5)/5
                r = Wall(radial(0, 0, 46.26, q), radial(0, 0, 54.23, q))
                r.face(0, r.w, SOFFIT-.242, SOFFIT+.04, .149, 'trim')
                r.jamb(r.w, SOFFIT-.242, SOFFIT+.04, -.149, .149, 1, 'pale')
                stone.face([r.p(0, h, -.149) for h in (SOFFIT-.242, SOFFIT+.04)] +
                           [r.p(r.w, h, -.149) for h in (SOFFIT+.04, SOFFIT-.242)],
                           'trim', tuple(-n for n in r.n))
                r.soffit(0, r.w, SOFFIT-.242, -.149, .149, 'soft', light)


def roof():
    """Two rolled edges, shallow central field and a small flared gat crown."""
    sweep(0, 0, N, [
        (45.98, SOFFIT, light, 'coffer'), (54.53, SOFFIT, metal, 'rim'),
        (54.61, 21.77, metal, 'pewter'), (54.34, 22.39, metal, 'pewter'),
        (53.62, 23.22, metal, 'pewter'), (52.57, 23.87, metal, 'pewter'),
        (51.44, 24.21, metal, 'rim'), (49.82, 24.23, metal, 'pewter'),
        (49.38, 24.99, metal, 'pewter'), (48.55, 25.65, metal, 'pewter'),
        (47.38, 26.08, metal, 'pewter'), (46.11, 26.18, metal, 'rim'),
        (45.71, 25.79, metal, 'pewter'), (44.59, 25.61, metal, 'pewter'),
        (25.4, 26.48, metal, 'pewter'), (10.73, 27.21),
    ])
    for i in range(COLUMNS):
        t = i*PITCH
        for r, y, R, Y in ((11, 27.28, 44.4, 25.65), (51.44, 24.25, 53.67, 23.28),
                           (53.67, 23.28, 54.43, 22.4)):
            pole(lift(radial(0, 0, r, t), y), lift(radial(0, 0, R, t), Y), .052, 'rim', metal, 4)
    # Central cylindrical lantern and chocolate-brown rolled course at the foot.
    sweep(0, 0, 44, [
        (10.98, 27.11, metal, 'rim'), (10.98, 27.41, stone, 'fluted'),
        (10.67, 30.17, stone, 'trim'), (10.35, 30.48, stone, 'ivory'),
        (9.27, 30.65, metal, 'bronze'), (9.16, 31.09, metal, 'bronze'),
        (8.64, 31.61, metal, 'bronze'), (8.08, 31.86, metal, 'rim'),
        (7.68, 31.96, metal, 'cap'), (6.75, 39.7, metal, 'cap'),
        (6.49, 41.28, metal, 'cap'), (6.1, 41.94, metal, 'cap'),
        (5.26, CROWN),
    ])
    cap(loop(0, 0, 5.26, 44), CROWN, 'cap', metal)
    for i in range(44):
        t = TAU*i/44
        pole(lift(radial(0, 0, 9.29, t), 30.61), lift(radial(0, 0, 8.57, t), 31.74),
             .084, 'bronze', metal, 4)
    pole((0, CROWN, 0), (0, CROWN+2.1, 0), .044, 'rim', metal, 6, True)


def stage():
    """Tall fly volume aligned to the east service axis and smaller plant rooms."""
    box(40.8, 65.7, -34.9, -7.3, BASE_TOP-.02, 34.52, 'ashlar', tile=True)
    box(40.32, 66.18, -35.22, -6.97, 34.32, 34.8, 'trim', roof='pewter', roof_batch=metal)
    box(50.73, 70.76, -26.7, -8.14, BASE_TOP-.05, 25.4, 'ashlar', tile=True)
    box(65.55, 87.32, -20.4, 6.19, BASE_TOP-.037, 18.47, 'granite', tile=True)
    for x0, x1, z0, z1 in [(40.34, 41.66, -35.48, -6.83), (64.73, 66.04, -35.4, -6.94)]:
        box(x0, x1, z0, z1, BASE_TOP-.044, 35.12, 'granite', tile=True)
        box(x0-.088, x1+.089, z0-.088, z1+.085, 35.12, 35.46, 'pale')
    f = Wall((65.69, -34.93), (40.8, -34.93))
    for u in (2.2, 3.6, 5.0, 19.89, 21.29, 22.69):
        f.post(u, .38, BASE_TOP-.01, 34.04, -.01, .42, 'trim')
    for y in (16.9, 30.27):
        f.face(5.61, f.w-5.6, y, y+1.87, .062, 'louvre', metal)
        f.band(5.52, f.w-5.49, y+1.88, y+2.04, 0, .24, 'pale', ends=True)
    # Return ribs and shallow ventilation plant.
    g = Wall((87.37, 6.19), (87.37, -20.4))
    for k in range(4):
        a = .79+6.44*k
        g.face(a, a+5.78, 14.32, 17.94, 0, 'louvre', metal)
        g.post(a-.19, .21, BASE_TOP, 18.44, -.053, .36, 'trim')
    for z in (-26.5, -16.71):
        box(45.8, 60.66, z-2.53, z+2.51, 34.78, 35.49, 'louvre', metal, 'zinc', metal)
        for x in (48.5, 53.2, 57.88):
            pole((x, 35.49, z), (x, 35.66, z), 1.51, 'rim', metal, 10, True)
    for z in (-5, 3.2):
        box(52.55, 66.24, z, z+4.8, BASE_TOP-.07, 15.38, 'louvre', metal, 'zinc', metal)
    # A curved utility bay lies inside the southern retaining wall.
    a, b = radians(122), radians(177)
    sweep(0, 0, 16, [(70.8, BASE_TOP-.04, stone, 'ashlar'), (70.8, 16.24, metal, 'rim'),
                      (70.7, 16.58, metal, 'pewter'), (56.8, 16.58, stone, 'granite'),
                      (56.8, BASE_TOP-.04)], a, b)
    for t, sign in ((a, 1), (b, -1)):
        p, q = radial(0, 0, 56.8, t), radial(0, 0, 70.8, t)
        f = Wall(p, q) if sign < 0 else Wall(q, p)
        f.face(0, f.w, BASE_TOP, 16.58, 0, 'ashlar')
    for i in range(8):
        t = a+(b-a)*(i+.5)/8
        f = Wall(radial(0, 0, 70.88, t+.041), radial(0, 0, 70.88, t-.041))
        f.face(0, f.w, 14.04, 15.73, .033, 'ribbon', glass)


def street_lamp():
    # Five directions and staggered heads around the high black stem.
    # The placement is approximate. Leave the east path to the annex open.
    x, z = 17.13, -115.3
    y = ground(x, z, OPERA)+.166
    for a, b, radius, key in ((-.24, .61, .238, 'rim'), (.61, 5.6, .107, 'dark'),
                             (.57, .68, .243, 'brass'), (4.37, 4.62, .165, 'brass')):
        pole((x, y+a, z), (x, y+b, z), radius, key, metal, 7, True)
    for i in range(5):
        u, v = cos(i*TAU/5), sin(i*TAU/5)
        h = y+5.12+i*.208
        a, b = x+.59*u, z+.59*v
        pole((x, y+4.46, z), (a, h, b), .084, 'dark', metal, 4)
        pole((a, h-.088, b), (a, h+.143, b), .142, 'brass', metal, 6)
        pole((a, h+.1, b), (a, h+.651, b), .124, 'lamp', light, 6, True, .182)
        pole((a, h+.665, b), (a, h+.764, b), .206, 'dark', metal, 6, True, .044)
    for x in (12.4, 14.92):
        z = -117.03
        y = ground(x, z, OPERA)+.155
        pole((x, y-.1, z), (x, y+.435, z), .258, 'rim', metal, 8, True, .404)
        pole((x, y+.41, z), (x, y+.53, z), .431, 'dark', metal, 8, True)
        for j, (a, b) in enumerate(((.21, .345), (.345, .41), (.41, .354), (.354, .116))):
            h = y+.51+j*.178
            pole((x, h, z), (x, h+.178, z), a, 'hedge', stone, 8, j == 3, b)


def station():
    """An independent low glass station at the street, aligned to the gap."""
    left, right, front, rear = -20.07, 19.32, -111.53, -76.47
    f = Wall((right, front), (left, front))
    # Street, lobby and elevated terrace meet at two distinct heights.
    # The sloping hillside resumes behind the entrance, under the upper deck.
    # Keep the street door on the current baked terrain. The base tile has
    # changed since the first export, so a fixed historic offset can float
    # the entrance above the path.
    deck, top, upper = grade((0, -112.53)) + .182, -13.27, -10.62
    # Stone plinth on either side of the deeper, glazed vestibule.
    box(left, right, front+.32, rear, -20.54, top, 'granite', tile=True, roof='paving')
    box(left, right, -91.64, rear, top-.012, upper, 'granite', tile=True, roof='paving')
    for k in range(8):
        l, r = f.w*k/8, f.w*(k+1)/8
        w = r-l
        f.face(l, r, -20.57, deck, .033, 'base')
        f.face(l, r, deck, deck+3.37, .033, 'lobby' if 2 <= k <= 5 else 'cafe', glass)
        f.band(l, r, deck, deck+.093, .052, .126, 'zinc', metal)
        f.band(l+.21, r-.04, deck+3.216, deck+3.26, .074, .22, 'lamp', light)
        f.face(l, r, deck+3.37, deck+4.34, .033, 'bay' if k % 2 else 'sky', glass)
        f.band(l, r, deck+3.31, deck+3.43, .016, .143, 'zinc', metal)
        for s in (.25, .5, .75):
            f.post(l+w*s, .093, deck-.04, deck+4.36, .016, .19, 'zinc', metal)
        if k in (2, 3, 4, 5):
            for q in (.25, .75):
                for x in (-.094, .094):
                    t = l+q*w+x
                    pole(f.p(t, deck+.798, .226), f.p(t, deck+1.71, .226), .036, 'brass', metal, 5)
        f.post(l+.09, .19, deck-.72, top-.23, -.34, .251, 'trim')
        f.tiles(l, r, deck+4.34, top, .269, 'ashlar')
        f.band(l, r, top-.21, top+.026, -.56, .41, 'trim')
        if k in (0, 7):
            f.tiles(l, r, -20.52, deck+4.34, .298, 'base')
            f.jamb(l, -20.52, deck+4.34, -.33, .298, -1, 'granite')
            f.jamb(r, -20.52, deck+4.34, -.33, .298, 1, 'granite')
    for u in (6.53, 32.86):
        # Freestanding luminous information cases at the end of the glazed run.
        f.post(u, 1.38, deck-.29, deck+2.2, .09, .374, 'rim', metal)
        f.face(u-.596, u+.596, deck+.39, deck+1.727, .389, 'programme', light)
        f.face(u-.614, u+.614, deck+1.8, deck+2.09, .389, 'name3', light)
        f.soffit(u-.69, u+.69, deck+2.2, .09, .374, 'dark', metal, UP)
    street_lamp()
    for u, sign in ((.01, -1), (f.w-.01, 1)):
        f.jamb(u, deck+4.34, top, -.36, .287, sign, 'ashlar')
    # Twin signs separated by a stone panel. The suspended front glass awning
    # is supported by a continuous open lattice, lit from below after dark.
    for a, b, key in ((6.86, 14.81, 'name0'), (20.36, 31.02, 'name1')):
        f.band(a, b, top-1.99, top-.216, .231, .389, 'trim', ends=True)
        f.face(a+.064, b-.064, top-1.963, top-.24, .423, key, light)
    y = deck+3.53
    spans = interval(4.54, 34.87, 15)
    for left_u, right_u in zip(spans, spans[1:]):
        f.soffit(left_u, right_u, y, .077, 2.74, 'coolwell', light)
        f.soffit(left_u+.13, right_u-.13, y-.025, .834, .95, 'spark', light)
        f.soffit(left_u, right_u, y+.042, .077, 2.74, 'sky', glass, UP)
        f.post(left_u, .074, y-.079, y+.057, .096, 2.81, 'zinc', metal)
        for u, v in ((left_u, right_u), (right_u, left_u)):
            pole(f.p(u, y, 2.77), f.p(v, y+.613, 2.77), .053, 'zinc', metal, 4)
        pole(f.p(left_u, y, 2.77), f.p(left_u, y+.61, 2.77), .057, 'zinc', metal, 4)
        pole(f.p(left_u, y+.65, .253), f.p(left_u, y+.65, 2.77), .056, 'zinc', metal, 4)
    for h in (y, y+.61):
        pole(f.p(4.48, h, 2.78), f.p(34.94, h, 2.78), .096, 'zinc', metal, 4, True)
    for i in range(6):
        u = 4.56+6.06*i
        pole(f.p(u, y+.99, .323), f.p(u, y+.672, 2.78), .083, 'steel', metal, 4)
    # Retaining blocks and narrow light strips along the sides away from
    # the adjacent galleries. The masonry follows the hillside.
    for g in (Wall((left, front+.33), (left, rear)), Wall((right, rear), (right, front+.33))):
        for i in range(7):
            a = g.w*i/7
            b = g.w*(i+1)/7
            g.face(a, b, top-.91, top-.39, .035, 'louvre', metal)
            g.band(a, b, top-.34, top-.14, -.02, .15, 'trim')
            g.post(a+.18, .24, -20.47, top-.34, -.01, .163, 'trim')
    # The semicircular display sits just behind the exposed steel web at
    # the street. A continuous white roof reaches back to the upper deck.
    c = f.w/2
    arches = interval(0, pi, 32)

    def roof(t, size, d):
        return f.p(c+11.31*size*cos(t), top+7.43*size*sin(t), d)

    def poster(a):
        return .5+.5*cos(a), sin(a)

    for i, (t, v) in enumerate(zip(arches, arches[1:])):
        mid = (t+v)*.5
        norm = -cos(mid), sin(mid), 0
        light.face([roof(t, .878, -2.54), roof(v, .878, -2.54), f.p(c, top, -2.54)],
                   'score', f.n, [poster(t), poster(v), (.5, 0)])
        stone.face([roof(t, 1, -2.1), roof(v, 1, -2.1), roof(v, 1, -16.56), roof(t, 1, -16.56)],
                   'ivory' if i % 4 else 'pale', norm)
        stone.face([roof(t, .985, -2.1), roof(v, .985, -2.1),
                    roof(v, .985, -16.56), roof(t, .985, -16.56)],
                   'ivory', tuple(-n for n in norm))
        for d in (-2.126, -16.49):
            for scale in (1, .885):
                pole(roof(t, scale, d), roof(v, scale, d), .093, 'steel', metal, 4)
            pole(roof(t, 1, d), roof(v, .885, d), .054, 'zinc', metal, 4)
            pole(roof(t, .885, d), roof(v, 1, d), .054, 'zinc', metal, 4)
        if i % 2 == 0:
            pole(roof(t, .979, -2.14), roof(t, .979, -16.52), .106, 'steel', metal, 4)
            if i % 4 == 0:
                pole(roof(t, .928, -2.33), roof(t, .928, -16.38), .059, 'lamp', light, 4)
    # Roof service bands and low bulkheads.
    box(-17.51, 16.98, -82.36, -79.98, upper, upper+.52, 'louvre', metal, 'pewter', metal)
    for x in (-16.33, 15.6):
        box(x-1.32, x+1.32, -105.7, -91.68, top, top+.45, 'zinc', metal, 'sky', glass)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    maps = atlas(east=True)
    cladding()
    clerestory()
    vestibule()
    colonnade()
    roof()
    stage()
    station()
    music_square(east=True)
    save(out, maps)


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(build, 'seoul-arts-opera')
