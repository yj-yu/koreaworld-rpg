"""Hwigyeongwon, the tomb of the royal consort Bak in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-namyangju-hwigyeongwon.
A late Joseon won. Hall with rough paving on both sides, stele house, path and
the court with cut back corners stand where the satellite picture shows them,
the court left of the hall axis on a steep slope. The Academy of Korean Studies
lists a stone table, a lantern and one pair each of pillars, civil guards and
sheep, and shows a stone horse. Heights and timber sizes are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE_DARK, PAVING, Ground, hall, make, small_stones, stele_house)

GROUND = Ground(-40, -70, [
    [9.4, 6.3, 3.8, 2, 0.6, -0.5, -1.9, -2.8, -2.6], [9.8, 7, 4.5, 2.6, 1.2, -0.2, -1.6, -2.5, -2.7],
    [9.7, 6.8, 4.2, 2.2, 0.7, -0.5, -1.7, -2.4, -2.5], [9.1, 6, 3.1, 0.9, -0.5, -1.6, -2.7, -2.9, -2.5],
    [8.4, 5.1, 2.4, 0.3, -1.2, -2.5, -3.6, -3.7, -2.9], [8, 4.9, 2.7, 0.6, -1.4, -2.6, -3.2, -3.4, -2.6],
    [8, 4.9, 2.7, 0.6, -1.2, -2, -2, -2.3, -1.6], [8.5, 5.2, 3, 1.3, 0, -0.5, -0.5, -0.5, 0],
    [9.3, 6.1, 3.7, 2.6, 1.8, 1.1, 1, 1.1, 1.8], [10.7, 7.4, 4.8, 3.5, 2.9, 2.7, 2.7, 3, 3.7],
    [12.2, 9.3, 6.4, 4.7, 4.2, 4.3, 4.9, 5, 4.9], [13.6, 11.4, 9, 7.2, 6, 5.9, 7.9, 7.5, 8],
    [14.9, 13.4, 11.9, 9.6, 10.1, 9.5, 9.9, 10.1, 10.5], [16.2, 16.1, 15.1, 14.2, 13.4, 13, 13, 12.9, 13.3],
    [18.6, 18.2, 17.6, 16.9, 16.6, 16.5, 16.1, 15.7, 16], [21.1, 21.2, 20.2, 19.4, 19.4, 19.4, 18.9, 18.7, 18.8],
    [23, 23.1, 22.4, 21.7, 21.6, 21.3, 21.1, 21.1, 21], [24.2, 24.4, 24.1, 23.8, 23.6, 23.1, 22.7, 22.5, 22.3]])
WALL = [(-13.3, 63.2), (-13.3, 74.6), (-10.9, 78), (-1.8, 78), (.9, 74.8), (1, 63.6)]


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.4, 4.0, 3.4), 7.4, (6.4, 6.0), 2, deck=2.0, wall_h=3.2, rise=3.0,
         plaster='cdbfa2', east=(.3, .75), west=(.6,))
    small_stones(stone, GROUND, 5.6, 8.4)
    stele_house(wood, stone, GROUND, 23, -7.8, 3.3, 3.2, rise=1.5, hip=1.4)
    yard(stone, GROUND, 8, 17.6, -16.6, 8.4)
    yard(stone, GROUND, -13, -7.8, -13.6, 6)
    yard(stone, GROUND, -1.6, 8, -16.6, -11.6)
    # The path bends away to the right on its way down.
    lanes(stone, GROUND, -55, -16.6, ((-.35, 1.8, .22, PAVING), (1.25, 1.3, .12, GRANITE_DARK)), bend=-.087)
    gate(wood, stone, GROUND, 3.8, -56.4, 4.2, 7.4, -.09)
    bow_square(stone, GROUND, 8.3, -53)
    court = Site(GROUND, -6.2, 70.2, 3.9, WALL, 13.8, edges=(8.6,), slope=.12, step=.7, rise=(4.6, .3))
    court.build(stone)
    court.mound(stone, 2.8, 24)
    court.enclosure(stone, wood)
    for s in (-1, 1):
        court.beast(stone, 'sheep', s*5.5, .2, -s*pi/2, .75)
        court.pillar(stone, s*5.0, -6.0, 2.4)
    court.table(stone, 0, -6.6, 2.4, 1.5)
    court.lantern(stone, 0, -10.0, .85, square=True)
    court.guards(stone, -10.4, 4.6, 1.95, k=.8)


if __name__ == '__main__':
    make('tomb-namyangju-hwigyeongwon', build)
