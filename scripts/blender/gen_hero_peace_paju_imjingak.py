"""Imjingak, the three-storey viewing building in Paju.

Metres, local x and z of the plan are along the building, turned by ry in the
placement file. The long east side looks over the park, the west side faces
the plaza by the Freedom Bridge. An open stair climbs the notch in the west
side to the upper terrace. All heights and facade details are estimates.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_peace_paju_odusan import DARK, TINTS, ccw, edges, export, offset, railing, ring, start, windows

IVORY, WARM, SLAB, DECK = 'd5d0c4', 'b9ac98', 'e2dfd6', '8f7961'
F1, F2, F3 = 4.4, 8.6, 12.6
PLAN = [(-14, -28.4), (8.9, -28.4), (8.9, 29.6), (-9.9, 29.6), (-9.9, 3.4), (-14, 3.4)]
UPPER = [(-13, -27.4), (7.1, -27.4), (7.1, 16.2), (-9.9, 16.2), (-9.9, 3.4), (-13, 3.4)]


def storeys(rng):
    plan, upper = ccw(PLAN), ccw(UPPER)
    solid(stone, WARM, plan, -4, F2)
    solid(stone, IVORY, upper, F2, F3)
    for bay in edges(plan):
        # The lower storey is mostly shop glass, the next one ribbon windows.
        bay.ledge(stone, WARM, 0, bay.width, -4, .35, .4)
        windows(bay, .35, F1-.4, .5, 3.55, 4.6, .88, rng, .3, .3, IVORY)
        windows(bay, F1, F2-.4, F1+1, F2-.95, 2.3, .8, rng, .16, .3, IVORY)
    for bay in edges(upper):
        windows(bay, F2, F3-.3, F2+.25, F3-.8, 2.9, .92, rng, .3, .18, IVORY)
        for i in range(int(bay.width/5.8)+1):
            bay.ledge(stone, IVORY, min(i*5.8, bay.width-.5), .5, F2, F3-.3, .5)
    # Projecting floor slabs give the long horizontal lines.
    ring(stone, SLAB, offset(plan, 1.3), offset(plan, -.1), F1-.4, F1)
    ring(stone, SLAB, offset(plan, 1), offset(plan, -.4), F2-.4, F2+.03)
    ring(stone, SLAB, offset(upper, 1.7), offset(upper, -.3), F3-.3, F3+.15)
    ring(stone, SLAB, offset(upper, 1.7), offset(upper, 1.45), F3+.15, F3+.5)
    railing(trim, offset(plan, .85), F2, 1.15, 2.6)
    railing(trim, offset(upper, 1.55), F3+.5, .7, 2.4)
    # Planks of the terrace and the roof deck.
    x = -9.4
    while x < 8.4:
        trim.face(rng.choice([DECK, '9a846b', '846f58']), [(x, -29.2, F2+.05), (x+.86, -29.2, F2+.05), (x+.86, -16.4, F2+.03), (x, -16.4, F2+.05)])
        trim.face(rng.choice([DECK, '9a846b', '846f58']), [(x, -15.6, F3+.18), (x+.86, -15.6, F3+.18), (x+.86, 8, F3+.18), (x, 8, F3+.18)])
        x += .9


def stair():
    """Two straight flights with a landing, open to the plaza."""
    n, run, z0 = 28, .62, 28.6
    rise, z, h = F2/n, z0, 0
    for i in range(n):
        h += rise
        depth = 3.2 if i == 13 else run
        a, b = z-depth, z
        trim.box('b5afa3', -11.85, -(a+b)/2, 3.5, depth, max(-1, h-.55), h)
        trim.box('5d6468', -11.85, -b+.03, 3.5, .06, h-.05, h+.01)
        for x in (-13.62, -10.08):
            trim.box('8d959a', x, -(a+b)/2, .05, .05, h, h+1)
        z = a
        if i in (6, 13, 20, 27):
            for x in (-13.3, -10.4):
                stone.box(IVORY, x, -(a+b)/2, .4, .5, -4, max(.2, h-.5))
    # Sloped handrails over the two flights.
    for lo, hi, a, b in ((rise, 13*rise, z0, z0-13*run), (15*rise, F2, z0-13*run-3.2, z0-26*run-3.2)):
        for x in (-13.62, -10.08):
            p, q = (x-.04, x+.04)
            for s in (0, .5):
                k = lo+.95-s, hi+.95-s
                trim.face('9aa2a6', [(p, -a, k[0]+.07), (q, -a, k[0]+.07), (q, -b, k[1]+.07), (p, -b, k[1]+.07)])
                trim.face('7d868b', [(q, -a, k[0]), (q, -b, k[1]), (q, -b, k[1]+.07), (q, -a, k[0]+.07)])
                trim.face('7d868b', [(p, -b, k[1]), (p, -a, k[0]), (p, -a, k[0]+.07), (p, -b, k[1]+.07)])
    # Bridge from the last step to the terrace.
    trim.box('b5afa3', -11.6, -(z-1.3), 4.4, 2.6, F2-.5, F2)


def roof():
    # Lift and stair tower at the north end.
    core = rect(-6, 20, 9, 8.4)
    solid(stone, WARM, core, F3, 17.2)
    ring(stone, SLAB, offset(core, .7), offset(core, -.2), 17.2, 17.7)
    for bay in edges(core):
        bay.panel(glass, '43565f', .8, bay.width-1.6, F3+.5, F3+3, .05)
        for k in range(4):
            bay.ledge(trim, 'a9adab', .8+k*(bay.width-1.7)/3, .1, F3+.5, F3+3, .12)
        for k in range(5):
            bay.panel(stone, 'a4977f', 0, bay.width, F3+3.3+.3*k, F3+3.36+.3*k, .02)
    # White steel shade over the viewing deck.
    for x in (-8.2, 5.4):
        for y in (-14.2, -7.2, -.2, 6.8):
            trim.box('dfe2e2', x, y, .22, .22, F3+.15, 16)
            trim.box('dfe2e2', x*.88, y, 1.6, .12, 15.6, 15.75)
        trim.box('dfe2e2', x, -3.7, .25, 22.4, 15.95, 16.25)
    for i in range(19):
        y = -14.6+1.21*i
        trim.box('eceded', -1.4, y, 15.8, .1, 16.25, 16.52)
        if i % 6 == 3:
            glow.box('f2e2bd', -1.4, y, 9, .12, 16.17, 16.25)
    for i in range(7):
        y = -13.6+3*i
        trim.box('566068', 7.9, y, .16, .16, F3+.15, F3+1.25)
        trim.box('7f8b91', 7.9, y, .6, .26, F3+1.25, F3+1.55)
    for y in (-11, -5, 1):
        trim.box(DECK, -3.8, y, .55, 3.2, F3+.5, F3+.6)
        for k in (-1, 1):
            trim.box('6e7578', -3.8, y+1.2*k, .5, .1, F3+.15, F3+.5)
    for x, y in ((3, 14), (3, 22)):
        trim.box('a3a8a7', x, y, 3.2, 4, F3, F3+1.7)
        for k in range(4):
            trim.box('757d80', x, y, 3.3, 4.1, F3+.3+.33*k, F3+.4+.33*k)


def entrances():
    """Glazed lobbies under canopies on both long sides, with steps down east."""
    for x, y, s in ((8.9, 4, 1), (-14, 12, -1)):
        low = -2 if s > 0 else 0
        w = 9
        stone.box('b4aea2', x+s*2.2, y, 4.2, w+1, -4, .3)
        for k in range(8 if s > 0 else 2):
            top = .3-.16*(k+1)
            stone.box('c2bcb0', x+s*(4.3+.34*(k+.5)), y, .34, w+1, -4, top)
        solid(stone, SLAB, rect(x+s*2.4, y, 5, w+2), 3.45, 3.95, bottom=True)
        glow.box('f3e4c0', x+s*2.6, y, 3, w-1, 3.38, 3.46)
        for k in (-1, 1):
            stone.box(IVORY, x+s*4.2, y+k*w*.48, .5, .5, .3, 3.45)
        glow.box('a99f86', x+s*.4, y, .2, w-.6, .35, 3.4)
        for k in range(7):
            trim.box('646d70', x+s*.55, y+(k-3)*1.38, .12, .1, .3, 3.45)
        trim.box('646d70', x+s*.55, y, .14, w-.4, 2.55, 2.68)
        for k in (-1, 1):
            trim.box('c5c9c9', x+s*.68, y+k*.2, .06, .05, 1, 1.9)


if __name__ == '__main__':
    start()
    mats = stone, trim, glow = kit.finishes('Ivory facade panels')
    glass = trim
    rng = Random(1972)
    storeys(rng)
    stair()
    roof()
    entrances()
    export('peace-paju-imjingak', mats)
