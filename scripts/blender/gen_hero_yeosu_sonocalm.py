"""Sono Calm Yeosu. Generate with build-modern.mjs yeosu-sonocalm.

Local +X runs SSE, Blender +Y faces the water. The two sails have their
own oblique axis. The drive passes under the podium's curved soffit.
OSM anchors and the published overall height constrain a photo estimate.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jeju_dream_tower import Bay, bays, rect, solid
from gen_hero_gangneung_skybay import Finish, skin


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/yeosu-sonocalm.glb'
SKIRT, DECK, STEP, RIDGE = -4.7, 12.6, 3.57, 100.2
ICE, SILVER, STEEL = 'e4e4dd', 'bfcbd0', '596b79'
SPANDREL = '25415a'
rng = Random(311)


def beam(a, b, r, tint=SILVER, sides=4):
    """Open ends bed into adjacent beams or floors."""
    n = (Vector(b) - Vector(a)).normalized()
    u = n.orthogonal().normalized()
    v = n.cross(u)
    rim = [r*(cos(i*2*pi/sides)*u + sin(i*2*pi/sides)*v) for i in range(sides)]
    for j, p in enumerate(rim):
        q = rim[j-1]
        metal.face(tint, [Vector(a)+q, Vector(a)+p, Vector(b)+p, Vector(b)+q])


def oval(x, y, w, d, n=24):
    return [(x+w*cos(i*2*pi/n), y+d*sin(i*2*pi/n)) for i in range(n)]


def axis(u, v):
    # u increases from the external truss to the shorter landward sail.
    return -37 + .4*u + .916515*v, 55.3 - .916515*u + .4*v


def tower_plan(short):
    if short:
        depths = [(34, 9.15), (38, 9.5), (42, 9.35), (46, 8.86), (49.2, 7.96)]
    else:
        depths = [(-1, 5), (3, 5.96), (7, 6.8), (11, 7.48), (15, 8.03),
                  (19, 8.39), (23, 8.6), (27, 8.7), (31, 8.66), (35, 8.47)]
    return [(u, -v) for u, v in depths] + list(reversed(depths))


def hotel_sail(short):
    uv = tower_plan(short)
    plan = [axis(*p) for p in uv]
    floors = 11 if short else 20
    top = DECK + STEP*floors
    palette = ('416986', '426786', '4b738c', '436986', '385f7b', '4a798e')
    for i, wall in enumerate(bays(plan)):
        w = wall.width
        rooms = max(1, round(w/4))
        for j in range(floors):
            h = DECK + STEP*j
            # Deep blue slab shadow and silver drip on the curved curtain wall.
            wall.panel(glass, SPANDREL, 0, w, h, h+.86)
            # The seaward truss is dark. Blue ribbons light the long
            # sides and the face of the low sail after sunset.
            strip = edge_light if rooms == 1 or (short and i == 4) else metal
            wall.panel(strip, SILVER, 0, w, h+.14, h+.305, .064)
            for k in range(rooms):
                tint = rng.choice(palette)
                if rng.random() < .08:
                    tint = '798991'
                x, span = w*k/rooms, w/rooms
                wall.panel(glass, [tint]*2+['31506b']*2, x, span, h+.86, h+STEP)
                if rng.random() < (.43 if j == floors-1 else .31):
                    # Alternate a drawn curtain with a partly open bay.
                    lit = span*rng.choice((.305, .42, .71))
                    wall.panel(glow, [tint]*2+['3f556a']*2, x+.21, lit,
                               h+1.02, h+STEP-rng.choice((.32, .93)), .044)
                    wall.panel(metal, '72909c', x+lit+.21, .091,
                               h+.87, h+STEP, .058)
        for b in range(3*rooms):
            wall.panel(metal, '2a405a', b*w/(3*rooms), .083, DECK, top, .087)
        if short and i in (0, len(uv)-2):
            wall.panel(metal, ICE, 0, .28, DECK, top, .12)

    # The two inclined end screens rise in opposite directions. The high
    # curtain wall recedes from its truss above the last hotel rooms.
    def tip(u, v):
        if short:
            return (*axis(u, v), top+.48+(u-34)*.28)
        return (*axis(4.4+(u+1)*.85, .969*v), RIDGE-.19-.184*(u+1))

    crown = [tip(*p) for p in uv]
    for i, q in enumerate(crown):
        p = crown[i-1]
        a, b = (*plan[i-1], top), (*plan[i], top)
        if short:
            glass.face(['38536b']*2+['7294a9']*2, [a, b, q, p])
        else:
            # The sky lounge runs level even where the roof grid slopes.
            def row(start, end, h):
                return Vector(start).lerp(end, h/(end[2]-top))
            x, y = row(a, p, 1.02), row(b, q, 1.02)
            v, w = row(a, p, 3.47), row(b, q, 3.47)
            glass.face('324e64', [a, b, y, x])
            glass.face('273e55', [x, y, w, v])
            glass.face(['4e6a81']*2+['7294a9']*2, [v, w, q, p])
            beam(v, w, .084, STEEL)
        beam(p, q, .15, SILVER if short else STEEL)
        beam(a, p, .12, STEEL)
        for t in (.25, .5, .75):
            if not short:
                beam(Vector(a).lerp(b, t), Vector(p).lerp(q, t), .056, '354c65')
            beam(Vector(a).lerp(p, t), Vector(b).lerp(q, t), .075, STEEL)
    for k in range(len(uv)//2-1):
        metal.face('778b92', [crown[k], crown[k+1], crown[-k-2], crown[-k-1]])
    if short:
        for u in (34, 49.2):
            beam((*axis(u, -8.15), top+.39+(u-34)*.28),
                 (*axis(u, 8.15), top+.39+(u-34)*.28), .24, ICE)
        # Narrow white lintel at the upper end of the small fin.
        for sign in (-1, 1):
            beam((*axis(34, sign*9.2), top+.55), (*axis(49.2, sign*8.11), top+4.82), .23, ICE)


def truss():
    # Exposed white outriggers and a double-height cross brace grid.
    heights = [DECK+i*STEP*2 for i in range(11)] + [92.1, RIDGE-.18]
    for j, h in enumerate(heights):
        inner = max(-.85, -1+(h-84)*.337)
        beam((*axis(-5, -5.1), h), (*axis(-5, 5.1), h), .15)
        for sign in (-1, 1):
            v = 5.1*sign
            beam((*axis(-5, v), h), (*axis(inner, v*.90), h-.04), .18)
            if j:
                beam((*axis(-5, v), heights[j-1]), (*axis(-5, v), h), .173, ICE)
                beam((*axis(-5, -v), heights[j-1]), (*axis(-5, v), h), .105)
                beam((*axis(-4.95, v), heights[j-1]), (*axis(inner, v*.91), h), .103)
    # Two deeper ribs sweep back over the glass crown.
    for sign in (-1, 1):
        beam((*axis(4.4, sign*4.85), 100.04), (*axis(28, sign*7.6), 95.13), .2, ICE)
    for u in range(7, 28, 4):
        w, h = 4.85+(u-4.4)*.116, 100.04-(u-4.4)*.208
        beam((*axis(u, -w), h), (*axis(u, w), h), .19, ICE)


def lift_core():
    """White split lift shaft, inclined cheeks and projecting roof apron."""
    for sign in (-1, 1):
        wing = [axis(u, v) for u, v in rect(32.4, 5.02*sign, 6.46, 7.64)]
        solid(stone, 'd5d8d6', wing, 50, 93.92)
        side = [(*axis(u, 8.9*sign), z) for u, z in
                [(29.26, 78), (35.64, 78), (35.64, 94), (21, 94)]]
        stone.face(ICE, side if sign < 0 else side[::-1])
        beam(side[0], side[-1], .18, ICE)
        beam((*axis(35.57, 5*sign), 85), (*axis(39, 5*sign), 90), .23, '92684b')
    panel = Bay(axis(35.13, -1.16), axis(35.13, 1.16))
    panel.panel(glass, '23425b', 0, panel.width, 51, 93.3)
    for j in range(12):
        panel.panel(metal, '75838a', 0, panel.width, 51+j*STEP, 51.2+j*STEP, .124)
    rim = [axis(u, v) for u, v in oval(29.2, 0, 10.79, 10.46, 32)]
    solid(metal, '987149', rim, 89.75, 90.23, True)
    apron = [axis(u, v) for u, v in rect(29.4, 0, 13.2, 17.8, 2.2)]
    solid(stone, ICE, apron, 90.18, 94.09)
    for v in (-4.5, .1, 4.7):
        solid(metal, '768081', [axis(u, s) for u, s in rect(33.6, v, 3, 3.5)], 94.08, 95.1)


# x, z in game metres, measured from the hotel relation. The relation
# follows the canopy. Recess the entrance clear of the approach loop.
WEST = [(-89, 10), (-88.7, 14), (-87, 18), (-84, 21), (-80, 23), (-54, 30),
        (-50, 30), (-46, 29), (-42, 26.6), (-39, 23)]
LOBBY = [(-32, 12), (-26, 5), (-20, .4), (-15.5, -2), (-5, -2), (3, 1), (10, 9), (15, 23)]
CANOPY = [(-31, 13), (-24, 8), (-17, 5.3), (-12, 4.7), (-6, 5.1), (.2, 7.9),
          (6, 14), (14, 28)]
EAST = [(19, 35), (21, 37), (25, 40.5), (30, 43), (35, 43), (40, 42),
        (65, 35), (69, 32), (71, 29), (74, 5), (73, -.5), (71, -5), (40, -21),
        (29, -25), (6, -27), (-21, -49), (-31, -54), (-35, -62), (-41, -62),
        (-44, -57), (-44, -50), (-54, -36), (-87, 4)]
GARDEN = [(-89, 10), (-88.7, 14), (-87, 18), (-84, 21), (-80, 23), (-76, 24),
          (-71, 23), (-67, 20), (-40, -19), (-38.9, -24), (-52, -34), (-86.7, 4)]
HALL = [(19.1, 30.5), (26, 36), (32, 37), (61, 29), (64, 26), (66, 3),
        (65, -1), (43, -13), (26, -17), (15, -12), (13, -4), (13, 19)]


def footprint(points):
    return [(x, -z) for x, z in points]


def ribbon(wall, lo, hi, pitch):
    n = max(1, round(wall.width/pitch))
    w = wall.width/n
    for i in range(n):
        tint = rng.choice(['476072', '587281', '48636c', '465765'])
        wall.panel(glass, [tint]*2+['203543']*2, i*w, w, lo, hi)
        wall.panel(metal, '869697', i*w, .109, lo, hi, .054)
        if rng.random() < .2:
            wall.panel(glow, '869591', i*w+.2, .66*w, lo+.12, hi-.37, .03)


def portholes(wall, index):
    """Tapered, handed reveals in the white shell of the convention centre."""
    n = max(1, round(wall.width / 6.1))
    w = wall.width/n
    for j in range(n):
        for level in (0, 1):
            if (j+level+index) % 5 == 0:
                continue
            hand = 1 if (j+index+level) % 2 else -1
            points = []
            for k in range(12):
                t = k*pi/6
                dx, dy = cos(t), sin(t)
                x = w*(j+.5+.385*dx)
                h = 5.47 + level*3.55 + 1.27*dy*(1-.52*dx*hand)
                points.append((x, h))
            outer = [wall.at(x, h, .09) for x, h in points]
            inner = [wall.at(x, h, .16) for x, h in points]
            glass.face(['506a83']*7+['1e394e']*5, outer)
            for k in range(12):
                metal.face('8e999e' if k < 6 else 'd3d3d0',
                           [inner[k-1], inner[k], outer[k], outer[k-1]])
            wall.panel(metal, STEEL, w*(j+.49), .084, 4.2+level*3.55, 6.74+level*3.55, .11)


def arrival():
    # The lobby sits under the canopy, with flush glazed screens beside
    # the two drum doors. Keep hardware behind the driveway.
    wall = Bay((-15.5, 2), (-5, 2))
    wall.panel(glass, '294156', 0, wall.width, .05, 4.6, .071)
    for i in range(9):
        wall.panel(metal, 'a8a49d', .17+i*1.26, .094, .04, 4.59, .124)
    for a in (0, 2.19, 3.35):
        wall.panel(metal, 'b3b7b7', .08, 10.21, a+.018, a+.128, .165)
    for x in (-11.98, -8.46):
        drum = oval(x, 3.26, 1.58, 1.627, 16)
        solid(glass, '456479', drum, .03, 3.47)
        solid(metal, 'b3b3ac', drum, 3.46, 3.8)
        for px, py in drum[10:15]:
            beam((px, py, .03), (px, py, 3.45), .061, ICE)
    wall.ledge(metal, '948576', .37, 9.77, 4.17, 4.46, .376)
    wall.panel(glow, 'ba9c76', .41, 9.64, 4.18, 4.25, .389)
    for j in range(14):
        x = -13.49+.5*j
        metal.box(STEEL, x, 1.793, .11, .29, 4.46, 4.61)


def podium():
    ground = footprint(WEST + LOBBY + EAST)
    edge = footprint(WEST + CANOPY + EAST)
    for i, wall in enumerate(bays(ground)):
        w = wall.width
        wall.panel(stone, ['616465']*2+['9a9b96']*2, 0, w, SKIRT, .39)
        wall.panel(metal, STEEL, 0, w, .39, .59)
        if 17 <= i <= 30:
            ribbon(wall, .59, 3.7, 2.86)
            wall.panel(stone, ICE, 0, w, 3.7, 10.9)
            portholes(wall, i)
        else:
            ribbon(wall, .59, 5.07, 2.59)
            wall.panel(stone, 'c0c3c0', 0, w, 5.07, 6.91)
            ribbon(wall, 6.91, 9.92, 2.46)
            wall.panel(stone, 'abaeae', 0, w, 9.92, 10.9)
            wall.panel(metal, STEEL, 0, w, 5.03, 5.18, .103)
            if 9 <= i <= 16:
                wall.panel(glow, 'b1a588', 0, w, 5.2, 5.33, .077)
                for j in range(max(1, round(w/3.6))):
                    wall.ledge(stone, 'bebeba', j*3.6, .238, .24, 10.9, .279)
        if 9 <= i <= 16:
            for h in (1.55, 3.43):
                wall.panel(metal, '7c888f', 0, w, h, h+.088, .16)
            for j in range(10):
                h = 7.03+.279*j
                wall.panel(metal, '51616e', 0, w, h, h+.074, .126)
            wall.panel(stone, 'ded6c6', 0, w, 5.35, 6.87, .128)
    # The extended roof is a single continuous taper around the drive.
    for i in range(10, 19):
        corners = [ground[i-1], ground[i], edge[i], edge[i-1]]
        underside = list(dict.fromkeys(corners))
        stone.face(['656c72']*2+['aaaca9']*(len(underside)-2),
                   [(*p, 10.9) for p in underside])
        # Slender seams and inset lights follow the soffit fan.
        if i < 18:
            beam((*ground[i], 10.894), (*edge[i], 10.894), .032, STEEL)
        for p in (.35, .74):
            c = Vector(edge[i-1]).lerp(edge[i], p)
            inner = Vector(ground[i-1]).lerp(ground[i], p)
            lamp = c.lerp(inner, .42)
            glow.face('ede1ce', [(*p, 10.849) for p in reversed(oval(*lamp, .154, .154, 8))])
        fascia = Bay(edge[i-1], edge[i])
        fascia.panel(glow, 'e0d1b2', 0, fascia.width, 10.96, 11.14, .04)
        for k in range(4):
            fascia.panel(stone, 'b0b5b6', k*fascia.width/4, .062, 11.16, DECK, .032)
    skin(stone, edge, edge, 10.9, DECK, 'c9c9c4', ICE)
    stone.face('97a59d', [(*p, DECK) for p in edge])
    # Narrow safety rails and flagstaffs above the canopy.
    for i in range(10, 19):
        beam((*edge[i-1], 13.55), (*edge[i], 13.55), .047)
        beam((*edge[i], 12.6), (*edge[i], 13.55), .052)
    for i in range(10, 14):
        beam((*edge[i], 12.6), (*edge[i], 16.62), .074, ICE)
    arrival()


def roof_garden():
    # Long ocean-facing pavilion and the planted terrace beside it.
    garden = footprint(GARDEN)
    for wall in bays(garden):
        w = wall.width
        wall.panel(stone, ICE, 0, w, DECK, 13.75)
        ribbon(wall, 13.75, 16.35, 2.64)
        wall.panel(stone, ICE, 0, w, 16.35, 18)
        wall.panel(metal, STEEL, 0, w, 16.31, 16.5, .06)
    stone.face('4c785f', [(*p, 18) for p in garden])
    for i, p in enumerate(garden):
        beam((*garden[i-1], 18), (*p, 18), .28, ICE)
    line = Bay(garden[7], garden[8])
    line.ledge(stone, 'a2a898', .18, line.width-.4, 12.68, 13.07, .6)
    for k in range(6):
        center = line.at(4+6*k, 18, -7.8)[:2]
        solid(stone, ICE, oval(*center, .67, .67, 8), 17.92, 19.04)
        solid(metal, STEEL, oval(*center, .41, .41, 8), 19.04, 19.112)
    # Garden path connects the two terraces. The curved rim follows the
    # grass, with low canopies of uneven colour along its inner edge.
    solid(stone, 'beb5a7', [(-57, -22), (-49, -22), (-28, 10),
                            (-32, 10), (-45, -2)], DECK, 12.68)
    for x, y, w, d in [(-52, -17, 10.3, 9), (-44, -3.3, 6.64, 5.9)]:
        solid(stone, 'd7d8cb', oval(x, y, w, d), DECK, 12.83)
        solid(stone, '8b5a59' if x < -50 else '738449', oval(x, y, w-.61, d-.61), 12.83, 12.93)


def plantings():
    # Keep detail on the roof. Approach ground and the public street are
    # supplied by the game, including the full turning circle.
    for x, y in [(-49, -10), (-47, -8.2), (-45.2, -9), (-38, -.2),
                 (-36, .4), (-33, 3.3), (-31, 4.25), (-29, 5.4)]:
        bed = oval(x, y, 1.25, 1.19, 8)
        cap = oval(x-.1, y, .74, .76, 8)
        h = 13.24+.088*(int(x)%4)
        skin(stone, bed, cap, 12.58, h, '465938', '799051')
        stone.face('849955', [(*p, h) for p in cap])


def convention():
    hall = footprint(HALL)
    for wall in bays(hall):
        w = wall.width
        wall.panel(stone, 'c9ccc8', 0, w, DECK, 15)
        wall.panel(glass, '45596b', 0, w, 15, 16.83)
        wall.panel(stone, ICE, 0, w, 16.83, 17.6)
        for j in range(round(w/2.2)):
            wall.panel(metal, '989c99', j*2.2, .091, 14.96, 16.87, .091)
    stone.face('a6a79a', [(*p, 17.6) for p in hall])
    for i, p in enumerate(hall):
        beam((*hall[i-1], 17.6), (*p, 17.6), .17, ICE)
    metal.box('899394', 40, -9, 36.4, 26.2, 17.58, 19.18)
    for i in range(6):
        for j in range(4):
            stone.box('c7cbcb' if (i+j)%4 else 'b1bcc1',
                      25+6*i, .72-6.48*j, 5.85, 6.32, 19.18, 19.5)
    for x in (28, 38, 48):
        metal.box('7f878a', x, 7.46, 7.3, 4.03, 17.58, 18.56)
        for dx in (-1.7, 1.7):
            solid(metal, STEEL, oval(x+dx, 7.46, 1.46, 1.46, 10), 18.56, 18.73)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    # Group opaque trims with the cladding to keep two independent
    # emissive colours and a dedicated specular glass finish in four draws.
    stone = metal = Finish('Ceramic panels and satin framing', .62, .125)
    edge_light = Finish('Marine blue linear glow', .46, .36, (.162, .447, .942))
    glass = Finish('Blue solar glazing', .276, .32)
    glow = Finish('Guest room and lobby glow', .33, .21, (.52, .322, .153))
    podium()
    roof_garden()
    plantings()
    convention()
    hotel_sail(False)
    hotel_sail(True)
    lift_core()
    truss()
    for material in (stone, edge_light, glass, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')
