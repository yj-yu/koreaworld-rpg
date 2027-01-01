"""Seoul National University Bundang Hospital. Run build-bespoke.mjs hospital-snubh-bundang.

Metres, +X east, Blender +Y north. The bent ward tower of building 1 stands on
a wide podium in the north. Building 2, eleven storeys with a double-skin
glass front, follows the hillside to the southeast. The podiums follow the
mapped outline. Tower plans, green helipad, atrium, roof gardens, raised roofs,
the curved drive canopy and island shelter follow a satellite picture. Storeys,
heights, bays and cladding are estimates. Signs and emblems are left out.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/hospital-snubh-bundang.glb'
BASE, POD1, ROOF1, CORE1 = -9, 17.6, 62, 67.5
POD2, ROOF2 = 13.8, 49.6
IVORY, WARM, GREY, DARK, STEEL = 'dcd8ce', 'c9bfae', 'a9adad', '38434a', 'b9c0c3'
PODIUM1 = [(-111.3, -6.2), (-52.7, -6.2), (-52.4, -19.4), (-14.8, -19.4), (-14.4, -6), (7.3, -12.3), (14.9, -17.4),
           (22, -10), (41, .4), (41, 26), (36.2, 26), (36.4, 40), (37.3, 54.6), (43.8, 71.2), (-10.2, 89.6),
           (-20.3, 95.6), (-44.8, 94.8), (-45.3, 83.6), (-111.1, 49.7)]
WARD = [(-81, 26), (-41, 48), (-20, 47.5), (21, 28), (28, 42), (-18, 63.5), (-19.5, 66), (-19.5, 95), (-44.8, 94.2), (-44.8, 65), (-88, 42)]
PODIUM2 = [(19.8, -27.4), (19.5, -56.9), (18.7, -82), (20.6, -89.4), (36.4, -111.5), (35.8, -117), (22.5, -126), (25.7, -156.5),
           (42, -152.7), (54.4, -127), (66.3, -125.2), (83.2, -112.8), (103.3, -90.7), (77.1, -56.1), (78.1, 6), (49.5, 10.7), (41, .4), (22, -10), (14.9, -17.4)]
TOWER2 = [(54, -66), (81, -113), (96, -101), (94.5, -98), (102, -92), (84, -62), (80.5, -46), (78, 5.5), (55, 9.4)]
FRONT2 = {0, 8}
TAUPE = 'a79d90'
rng = Random(2003)


def wards(bay, lo, floors, step, module=6.3):
    """Ivory panels, paired ward windows in reveals, a warm band per storey."""
    n = max(1, round(bay.width/module))
    w = bay.width/n
    for f in range(floors):
        z = lo+f*step
        bay.panel(skin, WARM if f % 4 == 3 else IVORY, 0, bay.width, z, z+1.05)
        bay.panel(skin, 'c4c4be', 0, bay.width, z+2.85, z+step)
        bay.panel(skin, 'f0ede5', 0, bay.width, z+.95, z+1.05, .12)
        for i in range(n):
            u = i*w
            mat = lamp if rng.random() < .3 else glass
            tint = rng.choice(['5b7886', '66838f', '516c7a', '708b95'])
            blind = rng.random() < .22
            bay.panel(skin, IVORY, u, .62, z+1.05, z+2.85)
            if w > 2.4:
                bay.panel(mat, [tint]*2+(['b7b4a8']*2 if blind else ['3e525d']*2), u+.31, min(w, bay.width-u-.54), z+.3, z+3.4, -.22)
                p, q = bay.at(u+.62, 0)[:2], bay.at(u+.62, 0, -.22)[:2]
                skin.wall(p, q, z+1.05, z+2.85, '9b978d', '8b877e')
                p, q = bay.at(u+w, 0)[:2], bay.at(u+w, 0, -.22)[:2]
                skin.wall(q, p, z+1.05, z+2.85, '9b978d', '8b877e')
            else:
                bay.panel(mat, tint, u+.62, max(.1, w-.62), z+1.05, z+2.85)


def double_skin(bay, lo, floors, step):
    """Outer glass layer with level blades in front of coloured blinds."""
    n = max(1, round(bay.width/2.8))
    w = bay.width/n
    for f in range(floors):
        z = lo+f*step
        for i in range(n):
            mat = lamp if rng.random() < .22 else glass
            tint = rng.choice(['5f8794', '6d949f', '557c8a', '7ba0a8', '8aa9ab'])
            bay.panel(mat, [tint]*2+['47656f']*2, i*w, w, z+.5, z+step)
        bay.panel(skin, '8e9da2', 0, bay.width, z, z+.5)
        bay.panel(glass, ['86a9b2']*2+['7499a4']*2, 0, bay.width, z+.5, z+1.35, .5)
        bay.ledge(skin, 'd8dddd', 0, bay.width, z+.34, z+.5, .62)
        bay.panel(skin, 'c3cbcc', 0, bay.width, z+2.3, z+2.42, .5)
    for i in range(0, n+1, 3):
        bay.ledge(skin, 'd8dddd', min(i*w, bay.width-.1), .1, lo, lo+floors*step, .56)


def podium(plan, top, floors, glazed=(), closed=()):
    step = top/floors
    for k, bay in enumerate(bays(plan)):
        if k in closed:
            continue
        bay.panel(skin, '86837c', 0, bay.width, BASE, .1)
        n = max(1, round(bay.width/4.6))
        w = bay.width/n
        for f in range(floors):
            z = f*step+(.1 if f == 0 else 0)
            hi = (f+1)*step
            if k in glazed or f == 0:
                for i in range(n):
                    mat = lamp if rng.random() < .5 else glass
                    bay.panel(mat, [rng.choice(['6d8b94', '627f89', '7a959c'])]*2+['4a616a']*2, i*w, w, z, hi-.9)
                    bay.panel(skin, STEEL, i*w, .12, z, hi-.9, .1)
                bay.panel(skin, IVORY, 0, bay.width, hi-.9, hi, .12)
                bay.panel(skin, STEEL, 0, bay.width, z+2.75, z+2.87, .1)
            else:
                bay.panel(skin, 'c8c2b6', 0, bay.width, z, z+1)
                bay.panel(skin, 'd6d1c6', 0, bay.width, z+2.75, hi)
                for i in range(n):
                    bay.panel(lamp if rng.random() < .3 else glass, ['5f7a86']*2+['415660']*2, i*w, w-.5, z+1, z+2.75)
                    bay.panel(skin, 'd6d1c6', (i+1)*w-.5, .5, z+1, z+2.75)
        bay.panel(skin, IVORY, 0, bay.width, top, top+.95)
    crown(plan, top)


def crown(plan, z, color='a5a49e'):
    skin.face(color, [(*p, z+.05) for p in plan])
    for bay in bays(plan):
        a, b = bay.at(0, 0, -.4)[:2], bay.at(bay.width, 0, -.4)[:2]
        skin.wall(b, a, z+.05, z+.95, '8d8c86', 'b3b1aa')
        skin.face('e6e3da', [bay.at(0, z+.95), bay.at(bay.width, z+.95), (*b, z+.95), (*a, z+.95)])


def plant(x, y, w, d, lo, hi):
    solid(skin, '9aa0a1', rect(x, y, w, d), lo, hi)
    for k in range(int((hi-lo-.6)/.55)):
        skin.box('747c7f', x, y, w+.2, d+.2, lo+.5+.55*k, lo+.68+.55*k)


def sheet(color, pts, z):
    skin.face(color, [(*p, z) for p in pts])


def raised(plan, lo, hi, top=TAUPE):
    """Raised roof block with a white coping."""
    solid(skin, 'd9d6cd', plan, lo, hi)
    crown(plan, hi, top)
    for bay in bays(plan):
        bay.panel(skin, IVORY, 0, bay.width, hi, hi+.95)


def along(a, b, t0, t1, d0, d1):
    """Rectangle beside the line a b: share of its length, metres to the left."""
    bay = Bay(a, b)
    w = bay.width
    return [bay.at(t*w, 0, -d)[:2] for t, d in ((t0, d0), (t1, d0), (t1, d1), (t0, d1))]


def panels(plan, z, n, m, tint):
    """Tilted-looking grid of dark panels with pale frames."""
    (ax, ay), (bx, by), (cx, cy), (dx, dy) = plan
    sheet('d7dbda', plan, z)
    for i in range(n):
        for j in range(m):
            q = []
            for u, v in ((i+.07, j+.08), (i+.93, j+.08), (i+.93, j+.92), (i+.07, j+.92)):
                u, v = u/n, v/m
                q.append((ax*(1-u)*(1-v)+bx*u*(1-v)+cx*u*v+dx*(1-u)*v, ay*(1-u)*(1-v)+by*u*(1-v)+cy*u*v+dy*(1-u)*v, z+.03))
            glass.face(tint, q)


def helipad(z):
    """Green flight deck with a square, a ring and an H."""
    deck = [(-41, 57), (-35.5, 51), (-25, 51), (-19.5, 57), (-19.5, 89), (-41, 89)]
    solid(skin, 'd5d8d2', deck, ROOF1, z)
    sheet('8fc49a', deck, z+.02)
    sheet('6d9f7b', rect(-30.3, 60, 7, 5), z+.04)
    raised(rect(-29.3, 55.4, 6.4, 5.4), z, z+3, '9fcfa8')
    x, y = -29.4, 76
    w = 'eef2ec'
    for u, v, a, b in ((0, 7.2, 14.8, .4), (0, -7.2, 14.8, .4), (7.2, 0, .4, 14), (-7.2, 0, .4, 14), (-1.1, 0, .5, 3.6), (1.1, 0, .5, 3.6), (0, 0, 1.7, .5)):
        sheet(w, rect(x+u, y+v, a, b), z+.05)
    from math import cos, pi, sin
    for i in range(20):
        t, q = i*pi/10, (i+1)*pi/10
        sheet(w, [(x+r*cos(k), y+r*sin(k)) for r, k in ((3.7, t), (4.2, t), (4.2, q), (3.7, q))], z+.05)
    for u, v in ((-41, 89), (-19.5, 89), (-41, 57), (-19.5, 57)):
        lamp.box('cfe6c8', u, v, .3, .3, z, z+.3)
    for a, b in ((deck[4], deck[5]), (deck[5], deck[0]), (deck[3], deck[4])):
        bay = Bay(a, b)
        bay.ledge(skin, STEEL, 0, bay.width, z-.3, z-.15, 1.3)


def building_one():
    podium(PODIUM1, POD1, 4, glazed=(2, 4, 5, 6))
    floors = 11
    step = (ROOF1-POD1)/floors
    for bay in bays(WARD):
        wards(bay, POD1, floors, step)
        bay.panel(skin, IVORY, 0, bay.width, ROOF1, ROOF1+.95)
    crown(WARD, ROOF1, 'bdbab2')
    # Glazed lift hall bows out where the two wings meet.
    hall = [(-42, 47.5), (-36, 45.2), (-30.5, 44.4), (-25, 45.2), (-19, 47), (-19, 52), (-42, 52)]
    solid(skin, 'e4e1d8', hall, POD1, ROOF1+1.6)
    for bay in bays(hall)[:4]:
        n = max(2, round(bay.width/2.5))
        for f in range(11):
            z = POD1+.4+f*step
            bay.panel(skin, IVORY, 0, bay.width, z+3.3, z+step, .2)
            for i in range(n):
                bay.panel(lamp if rng.random() < .35 else glass, ['6f94a1']*2+['4b6b78']*2, i*bay.width/n+.06, bay.width/n-.12, z, z+3.3, .1)
    helipad(ROOF1+4)
    # Plant floors on both wings, set back from the south edge.
    for a, b, spans in (((-81, 26), (-41, 48), ((.0, .4), (.58, .99))), ((-20, 47.5), (21, 28), ((.01, .46), (.62, 1.)))):
        for i, (t0, t1) in enumerate(spans):
            block = along(a, b, t0, t1, 4.6, 15.2)
            raised(block, ROOF1, ROOF1+3.2)
            outer = (i == 0) == (a[0] < -50)
            if outer:
                panels(along(a, b, t0+(t1-t0)*.38, t1-.02, 5.8, 13.6), ROOF1+3.4, 9, 6, '6d808c')
            else:
                for k in range(3):
                    solid(skin, ['a8705c', 'b48a74', '8f8a84'][k], along(a, b, t0+(t1-t0)*(.08+.3*k), t0+(t1-t0)*(.28+.3*k), 6.5, 12), ROOF1+3.2, ROOF1+4.6-.3*k)
        t0, t1 = spans[0][1], spans[1][0]
        for k in range(4):
            t = t0+(t1-t0)*(k+.5)/4
            solid(skin, '9aa0a1', along(a, b, t-.015, t+.02, 6+k % 2*3, 8.4+k % 2*3), ROOF1, ROOF1+2)
        sheet('d6dadb', along(a, b, .02, .97, .6, 3.8), ROOF1+.12)
    # White vaulted atrium roof, then the brick red hall with a long skylight.
    prev = None
    for i in range(9):
        y = 17+18*i/8
        z = POD1+1.2+3.2*(1-((i-4)/4)**2)
        if prev:
            skin.face('f3f4f2', [(-45, prev[0], prev[1]), (-20, prev[0], prev[1]), (-20, y, z), (-45, y, z)])
            for x, turn in ((-45, 1), (-20, 0)):
                q = [(x, prev[0], POD1), (x, y, POD1), (x, y, z), (x, prev[0], prev[1])]
                glass.face('7d99a2', q[::-1] if turn else q)
        prev = (y, z)
    for x in (-45, -36.7, -28.4, -20.2):
        skin.box('c9cdcc', x+.1, 26, .25, 18, POD1, POD1+1.3)
    skin.wall((-45, 17), (-20, 17), POD1, POD1+1.2, 'e6e7e4', 'e6e7e4')
    front = rect(-32.8, -3, 29.5, 31.6)
    solid(skin, 'd6d1c6', front, POD1, POD1+1.5)
    crown(front, POD1+1.5, '8d6a62')
    for bay in bays(front):
        bay.panel(skin, IVORY, 0, bay.width, POD1+1.5, POD1+2.45)
    solid(skin, 'dfe1de', rect(-33.4, -3.6, 5, 19.6), POD1+1.5, POD1+2.3)
    for i in range(9):
        for x in (-34.55, -32.25):
            (lamp if (i+(x > -33)) % 4 == 0 else glass).box('6f8a94', x, -12.4+2.2*i, 2.1, 2, POD1+2.3, POD1+2.42)
    # Roof gardens in front of the wings and brown decks along the parapet.
    for pts in ([(-79, 7), (-50, 7), (-50, 34), (-76, 20)], [(-16, 8), (12, 6), (30, 16), (22, 24), (-16, 40)]):
        sheet('7f8b5c', pts, POD1+.12)
    sheet('8d6a62', rect(-84, -1.5, 50, 7.4), POD1+.1)
    for pts in ([(-68, 13), (-56, 19), (-59, 25), (-71, 19)], [(-9, 20), (9, 14), (12, 21), (-10, 31)]):
        sheet('cfc6b6', pts, POD1+.16)
    for i in range(26):
        x = rng.choice([rng.uniform(-76, -51), rng.uniform(-14, 24)])
        y = rng.uniform(8, 13)
        r = rng.uniform(.8, 1.7)
        solid(skin, rng.choice(['5d6f44', '6b7c4c', '7a7f4e']), [(x+r*u, y+r*v) for u, v in ((1, 0), (.5, .87), (-.5, .87), (-1, 0), (-.5, -.87), (.5, -.87))], POD1, POD1+rng.uniform(.8, 2))
    for x in (24, 31):                              # curved plant screens at the east end
        skin.box('e4e0d2', x, 21, 5, 9, POD1, POD1+2.6)


def building_two():
    podium(PODIUM2, POD2, 3, glazed=(0, 1, 2, 3, 4, 5, 18), closed=(16, 17))
    floors = 6
    step = (ROOF2-POD2)/floors
    for k, bay in enumerate(bays(TOWER2)):
        if k in FRONT2:
            double_skin(bay, POD2, floors, step)
        else:
            wards(bay, POD2, floors, step)
        bay.panel(skin, IVORY, 0, bay.width, ROOF2, ROOF2+.95)
    crown(TOWER2, ROOF2, TAUPE)
    # Long raised roof blocks that turn with the slab, and the white light strip.
    raised([(62.5, -21.5), (72, -21.5), (72, 2.5), (62.5, 2.5)], ROOF2, ROOF2+3)
    raised([(62.5, -66), (72, -61), (72, -27), (62.5, -27)], ROOF2, ROOF2+3)
    raised([(65.5, -69), (87, -106), (95, -99.5), (73.5, -62.5)], ROOF2, ROOF2+3)
    raised([(84.4, -63.5), (100.8, -91), (95.6, -95.5), (79.8, -67.5)], ROOF2, ROOF2+2.2)
    solid(skin, 'eef0ec', [(61.4, -67.5), (82.5, -104), (84.6, -102.8), (63.6, -66)], ROOF2, ROOF2+1.6)
    for i in range(4):
        skin.box('4b5357', 67.2, -24.2, 1.6-.2*i, 4.6, ROOF2+.2+.1*i, ROOF2+.9)
    # Steel grille over the triangular court.
    sheet('3f4548', [(72.6, -59.5), (78, -69), (84, -65.5), (73, -46)], ROOF2+.1)
    for i in range(12):
        t = i/11
        a, b = (72.7+5*t, -58.5-10*t), (73.2+10.6*t, -46.5-18.5*t)
        solid(skin, 'c9cbc6', along(a, b, 0, 1, -.16, .16), ROOF2+.5, ROOF2+1.1)
    # Paved deck, trees and planting on the lower roof west of the slab.
    sheet('b9b2a6', [(20.2, -27.4), (19.9, -57), (19.1, -82), (21, -89.2), (36.8, -111.3), (52, -72), (53.9, -66), (54.9, 9), (49.4, 10.2), (41, .2), (22.2, -10.2), (15.2, -17.4)], POD2+.12)
    sheet('dedfda', [(33, -74), (31, -80), (42, -112), (46, -112), (36, -80), (45, -56), (43, -56)], POD2+.18)
    sheet('8b8a5e', [(45, -72), (52, -70), (72, -112), (60, -122), (45, -96), (41, -80)], POD2+.2)
    sheet('6f8050', [(27, -14), (32, -16), (34, -34), (28, -34)], POD2+.2)
    sheet('394536', [(56, -92), (60, -84), (66, -88), (69, -95), (62, -96.5)], POD2+.24)
    for x, y in ((28, -16), (31, -22), (29, -30), (32, -36), (26, -46), (27, -58), (30, -68), (44, -80), (49, -88), (54, -104), (60, -112), (48, -76)):
        h, r = rng.uniform(3, 5), rng.uniform(1.3, 2.2)
        ring = [(x+r*u, y+r*v) for u, v in ((1, 0), (.5, .87), (-.5, .87), (-1, 0), (-.5, -.87), (.5, -.87))]
        skin.box('6b5b49', x, y, .25, .25, POD2, POD2+h*.45)
        for p, q in zip(ring, ring[1:]+ring[:1]):
            skin.face('6a7a49', [(*p, POD2+h*.45), (*q, POD2+h*.45), (x, y, POD2+h)])
            skin.face('54633c', [(*q, POD2+h*.45), (*p, POD2+h*.45), (x, y, POD2+h*.3)])
    # Glazed link between the two buildings, above the shared lobby.
    solid(skin, STEEL, rect(28.3, 2, 14.6, 26), POD2, POD1+.2)
    sheet('a5a49e', [(28, 15), (35.6, 15), (35.6, 35), (24, 35), (22.2, 24.2), (30.2, 16.2)], POD1+.2)
    deck = rect(38.6, 13, 6.4, 40)
    solid(skin, IVORY, deck, POD1, POD1+4.4)
    for k in (1, 3):
        bay = bays(deck)[k]
        for i in range(12):
            bay.panel(lamp if i % 4 == 0 else glass, ['7597a2']*2+['527280']*2, .4+i*3.27, 3, POD1+.7, POD1+3.7, .04)


def canopy():
    """White roof that follows the curved drive, and the shelter on its island."""
    spine = [(-14.6, -9), (-4, -11.8), (6.4, -15.2), (12.6, -20.6), (16.4, -29), (17, -40), (17, -62)]
    runs = [Bay(a, b) for a, b in zip(spine, spine[1:])]
    near, far = [], []
    for i, p in enumerate(spine):
        # Mitre the edge at each bend so the roof stays one slab.
        m, q = runs[max(0, i-1)].out, runs[min(i, len(runs)-1)].out
        k = 2.5/(1+m.dot(q))
        near.append((p[0]+(m.x+q.x)*k, p[1]+(m.y+q.y)*k))
        far.append((p[0]-(m.x+q.x)*k, p[1]-(m.y+q.y)*k))
    for i in range(len(runs)):
        solid(skin, 'f1f2ef', [near[i], near[i+1], far[i+1], far[i]], 5.2, 5.7, bottom=True)
        bay = runs[i]
        n = max(1, round(bay.width/8))
        for j in range(n):
            x, y, _ = bay.at((j+.5)*bay.width/n, 0)
            skin.box('d2d4d1', x, y, .45, .45, BASE, 5.2)
            lamp.box('ece3cb', x, y, 2.2, 2.2, 5.1, 5.19)
        for j in range(1, round(bay.width/4)):
            solid(skin, 'd5d9d8', along(spine[i], spine[i+1], j*4/bay.width, j*4/bay.width+.12/bay.width, -2.4, 2.4), 5.7, 5.78)
    island = [(-1, -57), (7.4, -57), (7.4, -44), (11.4, -44), (11.4, -29.5), (7.4, -29.5), (7.4, -24), (4.6, -19.6), (-1, -26)]
    for plan in (island[:3]+[(7.4, -31), (-1, -31)], [(7.6, -44), (11.4, -44), (11.4, -29.5), (7.6, -29.5)]):
        solid(skin, 'd3d7d7', plan, 4.2, 4.6, bottom=True)
    for i in range(1, 9):
        skin.box('eceeec', 3.2, -57+i*2.9, 8.4, .14, 4.6, 4.72)
    for y in (-54, -46, -38, -33):
        for x in (.6, 5.8):
            skin.box(STEEL, x, y, .3, .3, BASE, 4.2)
        lamp.box('ece3cb', 3.2, y+2, 3, .4, 4.1, 4.19)
    solid(skin, 'c9bba6', [(-1, -31), (7.4, -31), (7.4, -24), (4.6, -19.6), (-1, -26)], 3.6, 4, bottom=True)
    for x, y in ((0, -29), (6, -29), (4.6, -22)):
        skin.box(STEEL, x, y, .3, .3, BASE, 3.6)
    for bay, u in ((bays(PODIUM1)[2], 14), (bays(PODIUM2)[0], 12), (bays(PODIUM2)[1], 9)):
        bay.ledge(skin, IVORY, u-1, 12, 3.5, 4, 2.6)
        for i in range(5):
            bay.ledge(skin, DARK, u+i*2, .12, .1, 3.5, 1.4)
            if i < 4:
                bay.panel(lamp, 'a8b1ad', u+i*2+.14, 1.84, .15, 3.4, 1.2)
                bay.panel(skin, 'd8dcda', u+i*2+1.7, .06, .9, 2.1, 1.3)
        bay.ledge(skin, 'a8a69f', u-3, 16, BASE, .12, 7)


def build():
    global glass, skin, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Hospital glazing', .26, .28)
    skin = Finish('Ivory panels and steel', .62, .08)
    lamp = Finish('Ward window glow', .34, .12, (.58, .5, .36))
    building_one()
    building_two()
    canopy()
    for finish in (glass, skin, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
