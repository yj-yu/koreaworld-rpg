"""Yeongjong Grand Bridge, the self-anchored suspension spans of 125, 300 and 125 m.

Run node scripts/regional-landmarks/build-bespoke.mjs yeongjong-bridge.
Metres in true orientation, origin on the middle of the road deck at midspan.
a runs along the deck toward Seoul, d is across it (north positive).
The cables lean in from the edges of the upper deck to the tops of the steel
towers. Site.deck(a) is the upper road of the game (public/structs/sea-decks.js),
which also draws the trusses and the lower deck. Deck level, leg sections, hanger spacing and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_bridge_pylon_west import (
    SEA_BED, Site, brick, edge_girder, fender, finish_file, loft, rod, start)


AXIS = (.9269558, -.3751704)
SPAN, SIDE, TOP = 150, 125, 107
HALF_ROAD, CABLE_EDGE = 11.5, 19.9
JOIN = 97
BEND, GAP = 48, 7.5
SADDLE = 103.6


def leg(h):
    return 26.4+(24-26.4)*h/BEND if h < BEND else 24+(2.7-24)*(h-BEND)/(JOIN-BEND)


def tower(s, a, concrete, steel, glow, rng):
    foot = [s.ring(a, 0, 21, 64, h, 6) for h in (SEA_BED, .7, 1.4, 1.9)]
    loft(concrete, ['55564e', '7c7c73', 'b0afa7'], foot)
    tones = ['cfd3d2', 'c8cdcd', 'd5d8d6']
    for side in (1, -1):
        loft(concrete, 'a3a29a', [s.ring(a, side*leg(2.4), 9.4, 8, 1.9, 1), s.ring(a, side*leg(2.4), 8.8, 7.4, 3.2, 1)])
        rings = [s.ring(a, side*leg(h), 6.2-1.5*h/JOIN, 4.4-1.1*h/JOIN, h, .5) for h in [3.2+(JOIN-3.2)*k/16 for k in range(17)]]
        loft(steel, [rng.choice(tones) for _ in range(16)], rings, top=False)
        # Bolted splices, stiffener lines and a door at the foot.
        for k in range(1, 16, 2):
            h = 3.2+(JOIN-3.2)*k/16
            w, t = 6.2-1.5*h/JOIN, 4.4-1.1*h/JOIN
            loft(steel, 'a7afb0', [s.ring(a, side*leg(h-.4), w+.14, t+.14, h-.4, .5), s.ring(a, side*leg(h+.4), w+.14, t+.14, h+.4, .5)], bottom=True)
        for f in (1, -1):
            brick(steel, '56636a', s, a+f*3.1, side*leg(4.4), .14, 1, 3.2, 5.3)
            brick(glow, 'ffe9c0', s, a+f*3.2, side*leg(5.6), .2, .6, 5.5, 5.7)
            for i in range(8):
                p, q = [3.4+(JOIN-3.4)*(i+j)/8 for j in (.09, .91)]
                x = [f*(3.1-.75*h/JOIN+.025) for h in (p, q)]
                d = [side*leg(h) for h in (p, q)]
                steel.face('aab2b4', [s.at(a+x[0], d[0]-.2*f, p), s.at(a+x[0], d[0]+.2*f, p),
                                      s.at(a+x[1], d[1]+.2*f, q), s.at(a+x[1], d[1]-.2*f, q)])
    brick(steel, 'b9c0c0', s, a, 0, 4.6, 2*leg(32)-3.6, s.deck(a)-GAP-7, s.deck(a)-GAP-1.6)
    # Joined head with the two cable saddles.
    loft(steel, ['cfd3d2', 'c3c9c9', 'cfd3d2'], [s.ring(a, 0, 4.8, 9.6, JOIN-6, .5), s.ring(a, 0, 4.7, 8.6, JOIN, .5),
         s.ring(a, 0, 4.9, 7.2, SADDLE-2.2, .5), s.ring(a, 0, 5.2, 7.2, SADDLE-1.1, .5)], bottom=True)
    for side in (1, -1):
        loft(steel, 'b3babb', [s.ring(a, side*2.2, 5, 1.7, SADDLE-1.1), s.ring(a, side*2.2, 2.6, 1.5, SADDLE+1.1)])
        brick(steel, '8f989b', s, a, side*3.3, .12, .12, SADDLE-1.1, TOP-.5)
        brick(glow, 'ff8060', s, a, side*3.3, .45, .45, TOP-.5, TOP)
    rod(steel, '8f989b', s.at(a, -3.3, TOP-1.6), s.at(a, 3.3, TOP-1.6), .06, 4)
    for f in (1, -1):
        for side in (1, -1):
            fender(s, concrete, steel, glow, a+f*9, side*42.5, 7, top=4.2, sides=16)


def cable(s, a):
    """Distance from the axis and height of a main cable."""
    x = abs(a)
    if x <= SPAN:
        k = (x/SPAN)**2
        low = s.deck(0)+3.2
    else:
        k = 1-(x-SPAN)/SIDE
        k = k-.32*k*(1-k)
        low = s.deck(a)
    return CABLE_EDGE+(2.2-CABLE_EDGE)*k, low+(SADDLE-low)*k


def main_cables(s, steel, glow):
    stations = [-SPAN-SIDE+12.5*i for i in range(45)]
    for side in (1, -1):
        for a, b in zip(stations, stations[1:]):
            (d, h), (e, g) = cable(s, a), cable(s, b)
            rod(steel, 'e0e2df', s.at(a, side*d, h), s.at(b, side*e, g), .32, 6)
        for a in stations[1:-1]:
            d, h = cable(s, a)
            if abs(abs(a)-SPAN) < 1:
                continue
            rod(steel, 'd3d7d6', s.at(a, side*CABLE_EDGE, s.deck(a)-.5), s.at(a, side*d, h), .08)
            brick(steel, 'a4acad', s, a, side*d, .9, .8, h-.45, h+.4)
            brick(glow, 'ffe9c0', s, a, side*d, .36, .36, h+.4, h+.7)
            brick(steel, '8b9497', s, a, side*CABLE_EDGE, .8, .5, s.deck(a)-.6, s.deck(a)+.5)
        # Anchorage at the end of the stiffening girder.
        for f in (1, -1):
            a = f*(SPAN+SIDE)
            loft(steel, 'aab2b2', [s.ring(f*(SPAN+SIDE-2), side*(CABLE_EDGE-.6), 9, 3, s.deck(a)-2.4, .5),
                                   s.ring(f*(SPAN+SIDE-1), side*(CABLE_EDGE-.6), 6, 2.2, s.deck(a)+.9, .5)], bottom=True)


def end_pier(s, a, concrete):
    loft(concrete, ['55564e', '7c7c73', 'b0afa7'], [s.ring(a, 0, 9, 50, h, 2) for h in (SEA_BED, .7, 1.4, 1.9)])
    for d in (-15, 0, 15):
        loft(concrete, 'bdbbb3', [s.ring(a, d, 4, 7, 1.9, 1), s.ring(a, d, 4, 8, s.deck(a)-GAP-2, 1)])


def build():
    s = Site(*AXIS, top=46, crest=275)
    concrete, steel, glow = start(.2)
    rng = Random(300)
    for a in (-SPAN, SPAN):
        tower(s, a, concrete, steel, glow, rng)
    for a in (-SPAN-SIDE, SPAN+SIDE):
        end_pier(s, a, concrete)
    main_cables(s, steel, glow)
    edge_girder(s, steel, -SPAN-SIDE, SPAN+SIDE, HALF_ROAD+.35, 21, 12.5)
    finish_file('yeongjong-bridge', (concrete, steel, glow))


if __name__ == '__main__':
    build()
