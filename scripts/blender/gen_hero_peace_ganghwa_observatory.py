"""Ganghwa Peace Observatory on Jejeokbong hill, facing the river border.

Metres, true orientation, north is the river side. Level 0 is the brick
terrace. A round observation drum with two bowed glass storeys stands north of
a stair tower, and a deck under a thin green roof plate runs south from it.
Plan and roof colours follow the satellite picture, corrected for its lean,
the west side follows a tourism photo. The east side is an estimate.
"""
from math import atan2, cos, degrees, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_peace_paju_odusan import circle, edges, export, offset, railing, ring, start
from site_frame_kit import Frame

PANEL, PALE, SEAM, DARK = 'c4c2b8', 'd3d1c8', '96948a', '2a3942'
SOFFIT, BRICK, WHITE, TURF, STEEL = '9fbcae', 'a0583f', 'dcdcd4', '2f7d5c', 'b9bfc0'
BLUES = ['2f6d94', '296487', '3a7ba1', '34739a']
C = (3, 32)                                   # centre of the drum
WEST = Frame((-9.3, 17.5), (-13.5, -2))        # s runs south, t points west
FLOOR2, FLOOR3, FLOOR4, DRUM, DECK = 4.9, 8.4, 12, 15.6, 8.9


def cladding(bay, lo, hi, rows=1.2, cols=1.8, x0=0, x1=None):
    """Joints of the pale stone panels."""
    x1 = bay.width if x1 is None else x1
    z = lo+rows
    while z < hi-.2:
        bay.panel(stone, SEAM, x0, x1-x0, z, z+.045, .015)
        z += rows
    n = max(1, round((x1-x0)/cols))
    for k in range(1, n):
        bay.panel(stone, SEAM, x0+(x1-x0)*k/n, .045, lo, hi, .015)


def block(s0, s1, t0, t1, lo, hi, color=PANEL, seams=True, bottom=False):
    plan = [WEST.xy(*p) for p in ((s0, t1), (s1, t1), (s1, t0), (s0, t0))]
    solid(stone, color, plan, lo, hi, bottom=bottom)
    if seams:
        for bay in edges(plan):
            if bay.width > 1:
                cladding(bay, lo, hi)


def drum(rng):
    n = 36
    def glazed(r, lo, hi, first, last, lit):
        """Curved window from angle first to last, in degrees from east."""
        for bay in edges(circle(C, r, n)):
            mid = bay.at(bay.width/2, 0)
            a = angle(mid[0]-C[0], mid[1]-C[1])
            if not (first <= a <= last or first <= a+360 <= last):
                cladding(bay, lo-.6, hi+.6)
                continue
            on = rng.random() < lit
            tint = '86a6b0' if on else rng.choice(BLUES)
            bay.panel(glow if on else trim, [tint]*2+['1f4a68']*2, 0, bay.width, lo, hi, .03)
            bay.panel(trim, '22384a', 0, .08, lo, hi, .07)
            for z in (lo, lo+(hi-lo)*.32, hi-.07):
                bay.panel(trim, '22384a', 0, bay.width, z, z+.07, .06)
    # Ground storey stands back behind an open colonnade.
    solid(stone, 'aaa79b', circle(C, 5.6, 24), -.2, FLOOR2-.8)
    for bay in edges(circle(C, 5.6, 24)):
        bay.panel(stone, '8d8a7f', 0, .08, 0, 4, .02)
        for z in (1, 2, 3):
            bay.panel(stone, '8d8a7f', 0, bay.width, z, z+.06, .02)
    for k in range(9):
        solid(stone, '5b4033', circle((C[0]+7.6*cos(2*pi*k/9), C[1]+7.6*sin(2*pi*k/9)), .3, 8), -.2, FLOOR2-.8)
    # Second storey.
    solid(stone, PANEL, circle(C, 8.2, n), FLOOR2-.9, FLOOR2+3.1, bottom=True)
    glazed(8.2, FLOOR2+.5, FLOOR2+2.9, -80, 262, .22)
    # Third storey, the widest, on a thin green plate.
    ring(stone, SOFFIT, circle(C, 9.7, n), circle(C, 8, n), FLOOR3-.35, FLOOR3)
    solid(stone, PANEL, circle(C, 9.2, n), FLOOR3, FLOOR4+.35)
    glazed(9.2, FLOOR3+.05, FLOOR3+2.8, -80, 262, .2)
    ring(stone, PALE, circle(C, 9.32, n), circle(C, 9, n), FLOOR3+2.85, FLOOR4+.5)
    # Fourth storey stands back, with a corner window towards the river.
    solid(stone, PANEL, circle(C, 7.7, n), FLOOR4+.35, DRUM)
    glazed(7.7, FLOOR4+.7, FLOOR4+2.6, 10, 190, .3)
    ring(stone, PALE, circle(C, 7.82, n), circle(C, 7.3, n), DRUM-.25, DRUM+.3)
    solid(stone, TURF, circle(C, 7.3, n), DRUM, DRUM+.04)
    railing(trim, circle(C, 7.4, 18), DRUM+.3, .8, 3, STEEL)
    stone.box(WHITE, C[0]-.2, C[1]+4.8, 3.6, 3, DRUM, DRUM+1.7)
    trim.box('7f8a8c', C[0]+3.4, C[1]+1, 1.6, 1.1, DRUM, DRUM+1)
    trim.box('d6d8d4', C[0]-1.6, C[1]-1.6, 1.1, .8, DRUM, DRUM+.9)
    solid(trim, 'd6d8d4', circle((C[0]+1.2, C[1]-2.6), .6, 10), DRUM+.7, DRUM+1.2)
    # Coin telescopes along the outer walk of the third floor plate.
    for k in range(5):
        a = pi*(.3+.1*k)
        x, y = C[0]+10.8*cos(a), C[1]+10.8*sin(a)
        trim.box('566068', x, y, .16, .16, 0, 1.1)
        trim.box('8b979d', x, y, .28, .6, 1.1, 1.45)
    # Square pier that carries the west edge of the plate.
    plan = [WEST.xy(*p) for p in ((-19.6, .9), (-17.2, .9), (-17.2, -1.6), (-19.6, -1.6))]
    solid(stone, PANEL, plan, -.2, FLOOR3-.35)
    for bay in edges(plan):
        cladding(bay, 0, FLOOR3-.35)
    plate = [WEST.xy(*p) for p in ((-19.9, 1.2), (-9.5, .2), (-9.5, -5), (-19.9, -5))]
    solid(stone, SOFFIT, plate, FLOOR3-.3, FLOOR3+.02, bottom=True)


def angle(x, y):
    return degrees(atan2(y, x))


def tower():
    """Stair tower with one full height strip of blue glass on the west."""
    s0, s1, t = -8.6, -.4, -1.2
    block(s0, s1, -8.8, t, -.3, 18.4)
    block(s0+1.4, s1, -7.6, t-.35, 18.4, 20.1)
    solid(stone, PALE, [WEST.xy(*p) for p in ((s0+1.3, t-.25), (s1+.1, t-.25), (s1+.1, -7.7), (s0+1.3, -7.7))], 20.1, 20.28, bottom=True)
    trim.box('8d9699', *WEST.xy(s0+3.4, -3), .07, .07, 20.2, 21.7)
    face = WEST.bay((s0, t), (s1, t))
    x, w = 2.5, 2.7
    face.panel(trim, '1d3547', x, w, .9, 17.4, .02)
    rows = 15
    for k in range(rows):
        z = .95+16.4*k/rows
        for j in range(3):
            lit = k in (4, 5, 9) and j == 1
            face.panel(glow if lit else trim, '7f9fa8' if lit else BLUES[(k*2+j) % 4], x+.05+.88*j, .82, z, z+16.4/rows-.07, .035)
    for k in range(4):
        a, b = (x+.1, x+w-.1) if k % 2 else (x+w-.1, x+.1)
        z = 2+3.8*k
        q = [face.at(a, z, .05), face.at(b, z+1.9, .05), face.at(b, z+2.05, .05), face.at(a, z+.15, .05)]
        trim.face('8fb0c2', q if k % 2 else q[::-1])
    block(-11.5, s0, -8, -3, 0, 14.6)


def roof_plate(d=0, n=8):
    """Trapezoid with a rounded south end, counterclockwise."""
    west = [(0, 0+d), (14.5, 0+d)]
    c0, c1 = 17.3, -3.6
    bend = [(c0+(3.6+d)*sin(pi*k/n), c1+(3.6+d)*cos(pi*k/n)) for k in range(n+1)]
    pts = west+bend[1:-1]+[(17.3, -7.4-d), (2.8-d, -13.2-d), (-d, 0+d)][:2]
    return [WEST.xy(*p) for p in pts]


def deck(rng):
    """Two floors with outside stairs, then an open deck under the roof plate."""
    core = [WEST.xy(*p) for p in ((-.6, -.8), (19, -.8), (19.8, -3.5), (19, -6.4), (3.2, -11.8), (-.6, -11.8))]
    solid(stone, PANEL, core, -4, DECK)
    for i, bay in enumerate(edges(core)):
        cladding(bay, 0, DECK)
    ring(stone, PALE, offset(core, .15), offset(core, -.25), DECK-.1, DECK+.95)
    railing(trim, offset(core, -.05), DECK+.95, .3, 3, STEEL)
    face = WEST.bay((-.6, -.8), (19, -.8))
    face.panel(trim, DARK, 2.4, 2, FLOOR2+.3, FLOOR2+3, .03)
    for j in range(2):
        for k in range(3):
            face.panel(trim, '5a8a86', 2.45+j, .92, FLOOR2+.35+.88*k, FLOOR2+1.15+.88*k, .05)
    # Roof plate on piers, hollow in the middle.
    plate = roof_plate()
    solid(stone, SOFFIT, plate, 11.75, 12.2, bottom=True)
    solid(stone, '35a07a', offset(plate, -.3), 12.2, 12.24)
    hole = [WEST.xy(*p) for p in ((5.3, -3.3), (12.8, -3.1), (13.2, -5.4), (5.9, -6.6))]
    ring(stone, WHITE, offset(hole, .3), hole, 12.2, 12.75)
    stone.face('8a7f73', [(*p, 12.27) for p in hole])
    for s, t in ((1.2, -1.9), (12.4, -1.9), (18, -3.4), (4.2, -10.4), (11, -8.6)):
        block(s-.6, s+.6, t-.5, t+.5, DECK, 11.75, seams=False)
    # Wall blade that rises through the roof near the south end.
    q = [WEST.xy(*p) for p in ((15.2, -.9), (18, -.9), (18, -2.6), (15.2, -2.6))]
    solid(stone, PANEL, q, DECK, 14.4)
    for bay in edges(q):
        cladding(bay, 12.2, 14.4)
    solid(stone, PALE, offset(q, .08), 14.4, 14.55, bottom=True)
    # Lower terrace in front, over a store and an open bay.
    block(-1, 11.5, -1, 5, 3.6, FLOOR2)
    block(-1, 1.6, -1, 5, -4, 3.6)
    block(1.6, 6.8, -1, 4.2, -4, 3.6, 'b2b0a5')
    block(9.6, 11.5, -1, 5, -4, 3.6)
    WEST.bay((6.8, -.7), (9.6, -.7)).panel(stone, '4f4d48', 0, 2.8, -1, 3.6, .02)
    WEST.block(stone, PALE, -1.1, 12.2, 4.75, 5.05, FLOOR2, FLOOR2+1)
    WEST.block(stone, PALE, -1.1, -.8, -1, 5.05, FLOOR2, FLOOR2+1)
    WEST.bar(trim, STEEL, (-1, 4.9, FLOOR2+1.3), (12, 4.9, FLOOR2+1.3), .07, .07)
    # Stair with a solid side wall up to the deck.
    top = DECK
    for k in range(12):
        s = 11.5+k*.5
        WEST.block(stone, '55534d', s, s+.5, 1.6, 4.75, FLOOR2+(k-1)*.33, FLOOR2+(k+1)*.333)
    def sloped(t, lo0, hi0, lo1, hi1, s0, s1, color=PANEL):
        w = .3
        p = [(s0, lo0), (s1, lo1), (s1, hi1), (s0, hi0)]
        WEST.quad(stone, color, [(s, t+w, z) for s, z in p])
        WEST.quad(stone, color, [(s, t, z) for s, z in p][::-1])
        WEST.quad(stone, PALE, [(s0, t+w, hi0), (s1, t+w, hi1), (s1, t, hi1), (s0, t, hi0)])
        WEST.quad(stone, SEAM, [(s0, t, lo0), (s1, t, lo1), (s1, t+w, lo1), (s0, t+w, lo0)])
    sloped(4.75, 3.4, FLOOR2+1, 7, top+1, 11.5, 17.5)
    WEST.bar(trim, STEEL, (12, 4.9, FLOOR2+1.3), (17.5, 4.9, top+1.3), .07, .07)
    block(17.5, 20, -1, 5, 6.6, top, seams=False)
    WEST.block(stone, PANEL, 17.5, 20.3, 4.75, 5.05, 6.6, top+1)
    WEST.block(stone, PANEL, 20, 20.3, -1, 5.05, 6.6, top+1)
    block(18.4, 20.3, 3.6, 5.05, -4, 6.6)
    # Lower flight from the ground to the terrace.
    for k in range(13):
        s = 18-k*.5
        WEST.block(stone, '6a6861', s, s+.5, 1.2, 3.2, -1, .1+k*.36)
    sloped(3.2, -1, 1.1, 3.6, 5.6, 18.5, 12, PALE)
    # Balcony box that projects under the roof edge.
    block(3.6, 8.6, -1, 2.4, DECK-1.1, DECK+1.05, bottom=True)
    WEST.bar(trim, STEEL, (3.7, 2.3, DECK+1.4), (8.5, 2.3, DECK+1.4), .07, .07)
    for k in range(3):
        WEST.block(trim, '2f7d5c', 3.6+1.6*k, 4.9+1.6*k, -.6, 1.6, DECK+1.9, DECK+2)
    # Porch with a curved glass roof at the foot of the tower.
    for k in range(4):
        a, b = pi/2*k/4, pi/2*(k+1)/4
        q = [(-3.2, -1+3.4*sin(a), 2.3+.9*cos(a)), (-.9, -1+3.4*sin(a), 2.3+.9*cos(a)), (-.9, -1+3.4*sin(b), 2.3+.9*cos(b)), (-3.2, -1+3.4*sin(b), 2.3+.9*cos(b))]
        WEST.quad(trim, '4c8c7c', q)
        WEST.quad(trim, '39705f', q[::-1])
    for s in (-3.2, -.95):
        WEST.block(trim, STEEL, s, s+.07, 2.3, 2.37, 0, 2.3)
    WEST.bay((-3.2, -1.15), (-.9, -1.15)).panel(glow, 'a9a58c', .3, 1.6, .05, 2.2, .03)


def east(rng):
    """Lower halls on the car park side, read from their roofs only."""
    link = [(-4, 21), (-4.5, 15), (4, 11.5), (10.2, 13.5), (7.5, 20.5), (0, 24)]
    solid(stone, PANEL, link, -4, 7.6)
    ring(stone, PALE, offset(link, .1), offset(link, -.4), 7.6, 8.3)
    for bay in edges(link):
        cladding(bay, 0, 7.6)
    bay = edges(link)[3]
    bay.panel(trim, DARK, .8, bay.width-1.6, .3, 6.8, .02)
    for k in range(4):
        for j in range(4):
            lit = rng.random() < .25
            bay.panel(glow if lit else trim, '8fa9aa' if lit else rng.choice(BLUES), .9+(bay.width-1.8)*k/4, (bay.width-1.8)/4-.1, .4+1.6*j, 1.9+1.6*j, .04)
    hall = [(-6.5, -.4), (.8, -8.8), (7.6, -11.6), (14.6, -2.6), (3.4, 8.2), (-2.4, 7)]
    solid(stone, PANEL, hall, -4, 5)
    ring(stone, PALE, offset(hall, .12), offset(hall, -.35), 5, 5.8)
    stone.face('c9b697', [(*p, 5.05) for p in offset(hall, -.35)])
    for i, bay in enumerate(edges(hall)):
        cladding(bay, -.5, 5)
        if i in (1, 2):
            n = max(1, int(bay.width/2.6))
            for k in range(n):
                x = bay.width*(k+.5)/n-.95
                lit = rng.random() < .3
                bay.panel(trim, DARK, x-.08, 2.06, .5, 3.6, .02)
                bay.panel(glow if lit else trim, ['9aa79c' if lit else rng.choice(BLUES)]*2+['1f4a68']*2, x, 1.9, .6, 3.5, .04)
    beam = Frame((-.8, -7.6), (9.2, 1.6))
    beam.block(stone, WHITE, 0, beam.length, -.2, .2, 5.05, 5.7)
    for x, y, w, d in ((3.6, 5.4, 2.4, 1.4), (6.4, 2.6, 1.6, 2.2), (8.6, .6, 1.4, 1.2)):
        trim.box('9b9c94', x, y, w, d, 5.05, 6.1)
        trim.box('5f6560', x, y, w-.4, d-.4, 6.1, 6.16)
    # Glass lean-to along the north east wall, sloping to the brick terrace.
    a, b = Frame((3.4, 9), (15, -2.2)), 9
    for k in range(b):
        s0, s1 = a.length*k/b, a.length*(k+.94)/b
        for j in range(2):
            q = [(s0, -2.7+1.45*j, 3+.85*j), (s0, -1.35+1.45*j, 3.8+.85*j), (s1, -1.35+1.45*j, 3.8+.85*j), (s1, -2.7+1.45*j, 3+.85*j)]
            a.quad(trim, ['3b4f58', '445a63'][(k+j) % 2], q)
        a.quad(glow if k % 4 == 1 else trim, '8ea59c' if k % 4 == 1 else '3a5a68', [(s0, -2.7, .1), (s1, -2.7, .1), (s1, -2.7, 3), (s0, -2.7, 3)][::-1])
    for s, side in ((0, 1), (a.length*.994, -1)):
        a.quad(stone, PANEL, [(s, .2, 0), (s, -2.6, 0), (s, -2.6, 3), (s, .2, 4.7)][::side])
    a.bar(trim, '8f989a', (0, -2.7, 3.05), (a.length, -2.7, 3.05), .16, .16)
    # Small round room at the south end.
    c = (-6.6, -6)
    solid(stone, PANEL, circle(c, 4.8, 20), -4, 3.8)
    ring(stone, PALE, circle(c, 4.95, 20), circle(c, 4.3, 20), 3.8, 4.4)
    solid(stone, TURF, circle(c, 4.3, 20), 3.8, 3.85)
    for i, bay in enumerate(edges(circle(c, 4.8, 20))):
        if 9 <= i <= 18:
            lit = i in (12, 15)
            bay.panel(glow if lit else trim, '93a79f' if lit else BLUES[i % 4], .04, bay.width-.08, .5, 3, .03)


def ground():
    """Brick terrace on white retaining walls, lawn, glass house and kiosk."""
    west = [WEST.xy(*p) for p in ((-25, 4), (-10, 5.6), (-1, 6.5), (-1, -10), (-25, -10))]
    solid(stone, WHITE, west, -9, -.02)
    stone.face(BRICK, [(*p, .03) for p in offset(west, -.35)])
    curve = [WEST.xy(-2+.1*k*k, 6-1.5*k) for k in range(5)]
    for p, q in zip(curve, curve[1:]):
        f = Frame(p, q)
        f.block(stone, 'b98b64', 0, f.length, -.35, .35, 0, .05, bottom=False)
    for bay in edges(west)[:1]+edges(west)[-1:]:
        bay.ledge(stone, WHITE, 0, bay.width, 0, .35, -.3)
    railing(trim, [west[3], west[4], west[0], west[1]][1:], .3, .85, 2.4, STEEL, False)
    # Round walk below the drum and the wall that carries it.
    walk = circle(C, 12.4, 32)
    solid(stone, WHITE, walk, -12, -.05)
    stone.face('b9ab93', [(*p, 0) for p in circle(C, 12.1, 32)])
    railing(trim, circle(C, 12.1, 24), 0, 1.1, 3.2, STEEL)
    # East brick terrace with a lighter band of paving.
    yard = [(3, 20), (3, 10), (13, -1), (15.4, -5), (17.4, 1), (16.4, 8), (18.4, 13.6), (12.4, 19.4), (10, 22)]
    solid(stone, WHITE, yard, -10, -.03)
    stone.face(BRICK, [(*p, .02) for p in offset(yard, -.3)])
    for p, q in zip([(6, 16.4), (9.6, 13.4), (13, 9), (15.2, 4), (15.4, -1)], [(9.6, 13.4), (13, 9), (15.2, 4), (15.4, -1)]):
        f = Frame(p, q)
        f.block(stone, 'b98b64', 0, f.length, -.4, .4, 0, .05, bottom=False)
    bays = edges(yard)
    for bay in bays[4:7]:
        bay.ledge(stone, WHITE, 0, bay.width, 0, .3, -.3)
    railing(trim, [yard[k] for k in (4, 5, 6, 7)], .3, .85, 2.6, STEEL, False)
    solid(stone, '5a8f4c', [(9.6, 19.3), (12.2, 21), (9.5, 23.4), (3, 23.4), (3, 21.6)], 0, .25)
    # Long glass house with a barrel roof below the terrace.
    way = Frame((11.6, 23.4), (21.2, 16.2))
    n, m = 10, 6
    way.block(stone, WHITE, 0, way.length, -1.6, 1.6, -10, -3.8)
    for k in range(n):
        a, b = way.length*k/n, way.length*(k+.95)/n
        for t, turn in ((-1.5, 1), (1.5, -1)):
            q = [(a, t, -3.8), (b, t, -3.8), (b, t, -1.8), (a, t, -1.8)]
            way.quad(trim, '3f6a68', q if t > 0 else q[::-1])
        arch = [(1.5*cos(pi*j/m), -1.8+.95*sin(pi*j/m)) for j in range(m+1)]
        for (t0, z0), (t1, z1) in zip(arch, arch[1:]):
            way.quad(trim, '2f5a5a' if k % 2 else '376664', [(a, t0, z0), (b, t0, z0), (b, t1, z1), (a, t1, z1)])
    for s, turn in ((0, 1), (way.length*.995, -1)):
        q = [(s, 1.5, -3.8), (s, 1.5, -1.8)]+[(s, 1.5*cos(pi*j/m), -1.8+.95*sin(pi*j/m)) for j in range(1, m)]+[(s, -1.5, -1.8), (s, -1.5, -3.8)]
        way.quad(trim, '4f7a77', q)
        way.quad(trim, '4f7a77', q[::-1])
    # White stair house on the road side.
    lift = Frame((17.6, 14), (22.6, 10))
    lift.block(stone, WHITE, 0, 4.6, 0, 3.6, -10, .9)
    lift.block(trim, '7d8786', .4, 4.2, .4, 3.2, .9, 1)
    # Ticket kiosk with a dark blue roof.
    k = Frame((9.6, -10.6), (12.6, -13.6))
    k.block(stone, 'b8a78e', .3, 3.7, .3, 3.2, -4, 2.3)
    k.block(trim, '2c3350', 0, 4, 0, 3.5, 2.3, 2.6)
    # Brick path to the south.
    p = Frame((-1.8, -9.6), (13.6, -21.5))
    p.block(stone, BRICK, 0, p.length, -1.9, 1.9, -5, 0)
    p.block(stone, 'b98b64', 0, p.length, .2, .6, 0, .04, bottom=False)
    around = circle((-6.6, -6), 7, 24)
    solid(stone, BRICK, around, -5, -.02)


if __name__ == '__main__':
    start()
    mats = stone, trim, glow = kit.finishes('Panels and stone')
    rng = Random(2008)
    drum(rng)
    tower()
    deck(rng)
    east(rng)
    ground()
    export('peace-ganghwa-observatory', mats)
