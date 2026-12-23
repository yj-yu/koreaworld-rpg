"""Olleung, the tomb of Queen Dangyeong in Yangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-yangju-olleung.
Laid out in 1739: one plain mound without screen slabs or railing, half the
beasts and no armed guards (Academy of Korean Studies). Hall, stele house, path,
the bare footings of the lost guard's room and the narrow court, turned a little
to the left at the top of the slope, stand where the satellite picture shows
them. Heights, timber sizes, the gate and the stone figures are estimates.
"""
from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE, GRANITE_DARK, PAVING, Ground, hall, make, shade, small_stones, stele_house)

GROUND = Ground(-30, -60, [
    [-2.1, -1.4, -1, -0.6, 0.3, 0.8, 0.8, 0], [-3.5, -2.7, -2.4, -1.7, -0.3, 0.6, 0.5, -0.2],
    [-4.5, -3.5, -2.9, -2, -0.7, 0, 0, -0.2], [-4.6, -3.6, -2.5, -1.3, -0.2, 0.2, 0, -0.2],
    [-4, -2.7, -1.6, -0.4, 0.5, 0.9, 0.7, 0.5], [-3.6, -2.1, -1, -0.2, 0.7, 1, 0.9, 0.9],
    [-3.2, -1.8, -0.9, 0, 0.9, 0.9, 0.8, 0.9], [-2.5, -1.6, -1.1, -0.2, 0.8, 1, 0.8, 0.9],
    [-1.8, -1.3, -1.1, -0.6, 0.5, 1.2, 1.3, 1], [-0.7, -0.1, 0, 0.2, 1.1, 2.2, 2.4, 2.1],
    [1.2, 1.7, 1.9, 2.1, 2.8, 3.6, 3.7, 3.8], [3.3, 3.8, 4.1, 4.7, 5.4, 5.7, 5.5, 5.7],
    [5.4, 5.8, 6.3, 7.3, 7.8, 7.7, 7.6, 7.9], [7.4, 7.9, 8.3, 9, 9.3, 9.3, 9.6, 9.9],
    [9.2, 10, 10.3, 10.6, 10.5, 10.8, 11.6, 12.1], [10.9, 11.8, 12.5, 12.6, 12.4, 12.6, 13.6, 14.2],
    [12.8, 13.6, 14.5, 14.8, 15, 15.4, 15.8, 16.1], [14.7, 15.2, 15.9, 16.3, 17.1, 17.6, 17.8, 18.3]])
WALL = [(-7, 75.6), (-8.1, 84), (-7.9, 88.6), (-6, 91.4), (-.2, 91.4), (2.4, 88.8), (3.9, 83), (5.2, 75.4)]


def footings(stone, x, y, w, d, bays):
    """Bare foundation stones of a lost house, in rows across its plan."""
    for i in range(bays+1):
        b = y-d/2+d*i/bays
        stone.box(shade(GRANITE), x, b, w, .4, GROUND(x, b)-.4, GROUND(x, b)+.2)
        if i < bays:
            for s in (-1, 1):
                stone.box(shade(GRANITE), x+s*(w/2-.2), b+d/bays/2, .4, d/bays-.4, GROUND(x, b)-.4, GROUND(x, b)+.2)


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (2.9, 3.6, 2.9), 5.8, (5.4, 4.6), 2, deck=1.35, wall_h=3.0, rise=2.6,
         plaster='c6b08f', east=(.25, .8), west=(.5,))
    small_stones(stone, GROUND, 5.2, 7.4)
    stele_house(wood, stone, GROUND, 24.6, 6.2, 3.4, 3.4, rise=1.5)
    footings(stone, 17.9, -16.4, 2.6, 7.4, 3)
    yard(stone, GROUND, -8.6, 8, -15, -9)
    yard(stone, GROUND, -8.6, -5.8, -9, 8)
    lanes(stone, GROUND, -44, -15, ((-3.15, 1.7, .22, PAVING), (-1.6, 1.3, .12, GRANITE_DARK)))
    gate(wood, stone, GROUND, -2.4, -45.4, 3.8, 7.0)
    bow_square(stone, GROUND, 2, -42.8)
    court = Site(GROUND, -2, 84.6, 3.7, WALL, 14.6, turn=.11, edges=(9.0,), slope=.08)
    court.build(stone)
    court.mound(stone, 2.6)
    court.enclosure(stone, wood)
    court.ring_beasts(stone, (('tiger', 215), ('sheep', 165), ('sheep', 15), ('tiger', -35)), 4.75, .7)
    court.table(stone, 0, -6.6, 2.4, 1.5)
    for s in (-1, 1):
        court.pillar(stone, s*4.6, -7.0, 2.3)
    court.lantern(stone, 0, -10.4, .95, square=True)
    court.guards(stone, -11.4, 4.2, 2.0, k=.8)


if __name__ == '__main__':
    make('tomb-yangju-olleung', build)
