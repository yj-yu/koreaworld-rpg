"""Gwangneung, the T-shaped ritual hall of King Sejo's tomb in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-namyangju-gwangneung.
Metres, Blender -Y is the porch side. The T outline comes from Overture; the
three bay hall with a two bay porch follows the Academy of Korean Studies.
Heights, timber sizes and the distance of the red gate are estimates.
"""
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay
from gen_hero_tomb_namyangju_hongyureung import (
    GRANITE, GRANITE_DARK, GREEN, OCHRE, RED, at, door, finish, post, red_gate, roof,
    shade, start, steps, terrace)

DECK, TOP = 1.55, 4.75
HALL, XS, YS = 3.0, (-5.5, -2.0, 2.0, 5.5), (-.6, 3.0, 6.6)
PORCH_X, PORCH_Y = 2.75, (-7.9, -4.4)


def beams(wood, x0, y0, x1, y1):
    cx, cy = (x0+x1)/2, (y0+y1)/2
    along = abs(x1-x0) > abs(y1-y0)
    for color, d, lo, hi in ((RED, .24, -.72, -.42), (GREEN, .3, -.38, 0), (OCHRE, .38, 0, .18)):
        w, k = (abs(x1-x0)+.4, d) if along else (d, abs(y1-y0)+.4)
        wood.box(color, cx, cy, w, k, TOP+lo, TOP+hi)


def hall(wood, stone, paper):
    terrace(stone, 0, HALL, 13.2, 10.2, -2.2, DECK)
    # The porch deck keeps its own paving and meets the hall terrace flush.
    terrace(stone, 0, -5.7, 7.8, 7.0, -3.2, DECK)
    for y, w in ((-7.4, 1.5), (-4.6, 1.3)):
        at(3.98, y, 0, pi/2)
        steps(stone, 0, 0, w, DECK, -.6)
    at(-3.98, -5.6, 0, -pi/2)
    steps(stone, 0, 0, 1.4, DECK, -.6)
    at()
    for x in XS:
        for y in YS:
            if abs(x) > 5 or y != HALL:
                post(wood, stone, x, y, DECK, TOP, .21)
    for x in (-PORCH_X, PORCH_X):
        for y in PORCH_Y:
            post(wood, stone, x, y, DECK, TOP, .21)
            wood.box(GREEN, x, y, .5, .5, TOP-.22, TOP)
            wood.box(OCHRE, x, y, 1.0, .3, TOP, TOP+.16)
            wood.box(OCHRE, x, y, .3, 1.0, TOP, TOP+.16)
        beams(wood, x, PORCH_Y[0], x, YS[0])
    beams(wood, -PORCH_X, PORCH_Y[0], PORCH_X, PORCH_Y[0])
    for y in (YS[0], YS[-1]):
        beams(wood, XS[0], y, XS[-1], y)
    for x in (XS[0], XS[-1]):
        beams(wood, x, YS[0], x, YS[-1])
    for a, b in zip(XS, XS[1:]):
        door(wood, paper, (a+.2, YS[0]), (b-.2, YS[0]), DECK+.12, TOP-.72, 4)
    # Three closed sides: stone fire wall, then lime plaster in a timber frame.
    sides = [((XS[-1], a), (XS[-1], b)) for a, b in zip(YS, YS[1:])]
    sides += [((b, YS[-1]), (a, YS[-1])) for a, b in zip(XS, XS[1:])]
    sides += [((XS[0], b), (XS[0], a)) for a, b in zip(YS, YS[1:])]
    for i, (p, q) in enumerate(sides):
        bay = Bay(p, q)
        for r in range(4):
            for c in range(5):
                bay.panel(stone, shade('a08c78', .1), bay.width*c/5, bay.width/5-.015,
                          DECK+.36*r, DECK+.36*(r+1)-.015, .08)
        bay.panel(stone, '77695b', 0, bay.width, DECK, DECK+1.44, .06)
        bay.panel(stone, 'c9b79b' if i != 3 else 'c4b194', 0, bay.width, DECK+1.44, TOP-.72, .02)
        bay.panel(wood, RED, 0, bay.width, DECK+1.44, DECK+1.58, .09)
        bay.panel(wood, RED, bay.width/2-.07, .14, DECK+1.58, TOP-.72, .07)
    # Ceilings close the view up into the roof.
    wood.box('5d4a38', 0, -4.3, 5.4, 7.4, TOP+.1, TOP+.16)
    for y in (-7.2, -6.1, -5, -3.9, -2.8, -1.7):
        wood.box(GREEN, 0, y, 5.4, .14, TOP-.02, TOP+.1)
    wood.box('5d4a38', 0, HALL, 10.8, 7, TOP+.1, TOP+.16)


def roofs(wood):
    at(0, HALL)
    peak = roof(wood, 13.8, 10.0, TOP+.18, 2.9, 0, .35, .42, .3, rows=6)
    # The porch ridge dies into the front slope of the hall roof.
    at(0, -3.65, 0, pi/2)
    roof(wood, 11.9, 7.9, TOP+.1, 2.35, 0, .3, .42, .22, rows=5)
    at()
    return peak


def fire_pit(stone):
    """Small stone box behind the hall where the prayer text was burned."""
    at(-4.6, 10.6, 1.7)
    for x, y, w, d in ((0, -.5, 1.3, .22), (0, .5, 1.3, .22), (-.54, 0, .22, .8), (.54, 0, .22, .8)):
        stone.box(GRANITE, x, y, w, d, -1.4, .35)
    stone.box(GRANITE_DARK, 0, 0, .9, .8, -1.2, -.1)
    at()


if __name__ == '__main__':
    wood, stone, paper = start()
    hall(wood, stone, paper)
    print('top', roofs(wood))
    fire_pit(stone)
    # The path between gate and hall is left as bare ground.
    at(0, -58, -1.25)
    red_gate(wood, stone, 4.2, 7.6)
    finish('tomb-namyangju-gwangneung', wood, stone, paper)
