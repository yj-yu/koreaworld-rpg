"""Gamaksan suspension footbridge, Paju, over the road cut at Seolma-ri.

Metres, true orientation, centre of the mapped span. s runs from the car
park hill in the west to the temple path in the east. No towers: the red
ropes hang from low saddles on both hills. The deck is 1.5 m wide. Two wind
ropes bow out below it. Level 0 is 12 m
below the terrain at the west landing. Landing levels follow the terrain data. Sag, rails,
saddles, wind ropes and lamps are estimates.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_peace_paju_odusan import export, start
from site_frame_kit import Frame

SPAN = Frame((-70.15, 20.03), (70.15, -20.03))
L, WEST, EAST, SAG = SPAN.length, 14.0, 18.4, 3
RED, DEEP, ROPE, DARK, ROCK = '9c2a28', '6f2222', '9a9e9e', '4a4d4e', '9f9a8d'
PANELS = 58


def level(s):
    t = min(1, max(0, s/L))
    return WEST+(EAST-WEST)*t-4*SAG*t*(1-t)


def deck(rng):
    step, bar = L/PANELS, SPAN.bar
    for i in range(PANELS):
        a, b = i*step, (i+1)*step
        ha, hb = level(a), level(b)
        bar(steel, DEEP, (a, -1.2, ha-.1), (a, 1.2, ha-.1), .14, .18)
        for t in (-.95, .95):
            bar(steel, RED, (a, t, ha+.06), (b, t, hb+.06), .14, .26, ends=False)
        for t in (-.5, .5):
            bar(steel, ROPE, (a, t, ha-.24), (b, t, hb-.24), .07, .07, ends=False)
        grate = 24 < i < 33
        for k in range(4):
            p, q = a+step*k/4, a+step*(k+.94)/4
            c = rng.choice(['71777a', '7a8083']) if grate else rng.choice(['5f4b3f', '6a5446', '56443a', '735c4d'])
            SPAN.quad(wood, c, [(p, .86, level(p)+.03), (q, .86, level(q)+.03), (q, -.86, level(q)+.03), (p, -.86, level(p)+.03)])
        SPAN.quad(wood, '5b4c40', [(a, -.86, ha-.06), (b, -.86, hb-.06), (b, .86, hb-.06), (a, .86, ha-.06)])
        for t in (-1, 1):
            # Post, thick hand rope and the thinner ropes of the parapet.
            SPAN.block(steel, RED, a-.035, a+.035, t*1.02-.035, t*1.02+.035, ha, ha+1.36, False)
            for h, w, c in ((1.42, .11, RED), (1.08, .035, ROPE), (.8, .03, ROPE), (.54, .03, ROPE), (.28, .03, ROPE)):
                bar(steel, c, (a, t*1.02, ha+h), (b, t*1.02, hb+h), w, w, sides=(0, 1, 2, 3) if h > 1.3 else (0, 1, 3), ends=False)
            # The posts stand close together, with netting between them.
            c, hc = (a+b)/2, (ha+hb)/2
            SPAN.block(steel, RED, c-.03, c+.03, t*1.02-.03, t*1.02+.03, hc, hc+1.36, False)
        if i % 6 == 3:
            for t in (-1, 1):
                SPAN.block(glow, 'f3dfb2', a-.05, a+.05, t*.9-.05, t*.9+.05, ha+.2, ha+.3)


def wind_ropes():
    def rope(s, side):
        k = (2*s/L-1)**2
        return s, side*(1.6+10.5*k), level(s)-1.3-11*k
    n = 28
    for side in (-1, 1):
        for i in range(n):
            a, b = 5+(L-10)*i/n, 5+(L-10)*(i+1)/n
            SPAN.bar(steel, ROPE, rope(a, side), rope(b, side), .08, .08, ends=False)
            if i and i % 2 == 0:
                SPAN.bar(steel, ROPE, rope(a, side), (a, side*1.1, level(a)-.2), .035, .035, sides=(0, 2), ends=False)


def bank(west):
    """Abutment, saddle posts and a timber landing that joins the hill path."""
    d, h, reach = (-1, WEST, 11) if west else (1, EAST, 6)
    e = 0 if west else L
    def s(v):
        return e+d*v
    def block(mat, c, a, b, t0, t1, lo, hi):
        SPAN.block(mat, c, min(s(a), s(b)), max(s(a), s(b)), t0, t1, lo, hi)
    block(wood, ROCK, -.5, reach, -2.7, 2.7, h-15, h-.12)
    for k in range(int(reach/.5)):
        block(wood, ['8a7358', '7d684f', '937c61'][k % 3], .5*k, .5*k+.46, -2.6, 2.6, h-.12, h+.03)
    for t in (-1, 1):
        # Rails with timber posts, open at the path end.
        run = 3.7 if west and t < 0 else reach
        for k in range(int(run/1.7)+1):
            v = .15+1.7*k
            block(steel, RED, v, v+.13, t*2.5-.07, t*2.5+.07, h, h+1.25)
        for z in (.45, .8, 1.15):
            block(steel, DEEP, .1, run-.1, t*2.5-.03, t*2.5+.03, h+z, h+z+.07)
        # Saddle on a concrete block, back stay and anchor.
        block(wood, 'b3aea2', .3, 1.9, t*1.75-.45, t*1.75+.45, h-.1, h+.55)
        block(steel, RED, .75, 1.35, t*1.75-.2, t*1.75+.2, h+.55, h+1.5)
        block(steel, DEEP, .55, 1.55, t*1.75-.28, t*1.75+.28, h+1.5, h+1.75)
        block(steel, RED, .2, .75, t*1.75-.1, t*1.75+.1, h+.55, h+1.2)
        SPAN.bar(steel, RED, (s(1.05), t*1.75, h+1.8), (s(-2), t*1.03, level(s(-2))+1.42), .12, .12)
        SPAN.bar(steel, ROPE, (s(1.05), t*1.75, h+1.8), (s(5.2), t*2.1, h+.3), .12, .12)
        block(wood, 'b3aea2', 4.7, 5.8, t*2.1-.32, t*2.1+.32, h-.1, h+.5)
        block(glow, 'f3dfb2', .9, 1.2, t*1.75-.24, t*1.75+.24, h+1.1, h+1.25)
    if west:
        # Viewing bay beside the start, with a bench and a plain board.
        block(wood, ROCK, 3.6, reach, -7.6, -2.7, h-15, h-.12)
        for k in range(14):
            block(wood, ['8a7358', '7d684f', '937c61'][k % 3], 3.6+.53*k, 3.6+.53*k+.49, -7.5, -2.62, h-.12, h+.03)
        for z in (.45, .8, 1.15):
            block(wood, '7d6549', 3.6, reach, -7.54, -7.46, h+z, h+z+.1)
            block(wood, '7d6549', 3.6, 3.7, -7.5, -2.6, h+z, h+z+.1)
        for v in (3.6, 5.5, 7.4, 9.3, reach-.13):
            block(wood, '6d573f', v, v+.13, -7.57, -7.43, h, h+1.25)
        block(wood, '7d6549', 6, 8.6, -6.6, -6, h+.4, h+.5)
        for v in (6.2, 8.2):
            block(steel, DARK, v, v+.14, -6.55, -6.05, h, h+.4)
        block(steel, DARK, 9.6, 9.75, -5.8, -3.8, h+.7, h+2)
        for t in (-5.7, -3.9):
            block(steel, DARK, 9.6, 9.75, t-.06, t+.06, h, h+.7)


if __name__ == '__main__':
    start()
    mats = wood, steel, glow = kit.finishes('Timber deck and rock')
    deck(Random(150))
    wind_ropes()
    bank(True)
    bank(False)
    export('sky-paju-gamaksan-bridge', mats)
