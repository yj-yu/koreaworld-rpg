"""Yeongneung, the west facing twin tomb of the Samneung group in Paju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-paju-samneung.
The satellite picture shows two mounds side by side in one walled court east of
the hall and two stele houses beside it: this is the tomb of the crown prince
later named King Jinjong and of his wife. Published descriptions give a tomb
kept as a prince's grave: no railing, no screen slabs, one lantern, one pair
each of civil guards, horses, sheep and tigers. The other two tombs, Gongneung
and Sulleung, are not modelled. Red gate and all heights are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE_DARK, PAVING, Ground, hall, make, small_stones, stele_house)

GROUND = Ground(-40, -70, [
    [-4.5, -4.6, -4.3, -3.6, -2.4, -1, 0.4, 2.1, 4.1], [-4.5, -4.6, -4.4, -4, -2.9, -1.6, -0.3, 1, 2.8],
    [-4.5, -4.5, -4.3, -3.8, -2.9, -2, -1, -0.1, 1.5], [-4.1, -4, -3.7, -3.3, -2.8, -2.2, -1.7, -0.9, 0.6],
    [-3.4, -2.9, -2.7, -2.6, -2.5, -2.4, -2, -1, 0.3], [-2.8, -2.2, -1.9, -1.9, -2, -2, -1.7, -0.9, 0.3],
    [-2.4, -1.8, -1.4, -1.3, -1.1, -1, -1, -0.5, 0.3], [-2.3, -1.7, -1.1, -0.5, 0, 0.2, 0.2, 0.2, 0.4],
    [-1.8, -1.2, -0.5, 0.1, 0.8, 1, 0.9, 0.6, 0.2], [-0.9, -0.2, 0.4, 1.1, 1.7, 1.8, 1.5, 0.9, 0.2],
    [0.3, 1, 1.7, 2.4, 2.9, 2.8, 2.2, 1.5, 0.5], [1.3, 2.3, 3, 3.7, 4.3, 4, 3.3, 2.2, 1],
    [2.2, 3.5, 4.5, 5.3, 5.8, 5.6, 4.7, 3.3, 1.9], [3.5, 4.8, 6.1, 7.2, 7.7, 7.4, 6.4, 4.7, 3.1],
    [4.3, 5.7, 7.2, 8.6, 9.2, 8.9, 7.9, 6, 4.4], [5.2, 6.6, 8.3, 9.6, 10.1, 9.9, 9.1, 7.3, 5.7]])
WALL = [(-10.7, 50), (-10.7, 59.8), (-7.6, 63.4), (8.4, 63.4), (11.6, 59.8), (11.6, 50)]


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.1, 3.8, 3.1), 6.2, (5.2, 5.8), 2, deck=1.4, wall_h=3.1, rise=2.8,
         east=(.3, .8), west=(.55,))
    small_stones(stone, GROUND, 5.6, 7.8)
    stele_house(wood, stone, GROUND, 21.8, 7.6, 3.2, 3.2, rise=1.4, hip=1.3)
    # The second house holds two steles side by side and opens to the path.
    stele_house(wood, stone, GROUND, 24.2, -6.2, 6.4, 3.0, turn=-pi/2, steles=2)
    yard(stone, GROUND, -6.8, 6, -33, -14.4, .07, '9d978b')
    lanes(stone, GROUND, -46, -10.8, ((-.75, 1.9, .24, PAVING), (.95, 1.3, .14, GRANITE_DARK)))
    gate(wood, stone, GROUND, .1, -47.2)
    bow_square(stone, GROUND, 4.6, -44.6)
    court = Site(GROUND, .5, 55.4, 3.3, WALL, 15.5, edges=(6.2, 10.4))
    court.build(stone)
    for s in (-1, 1):
        court.mound(stone, 2.6, 22, 0, 3.3, s*3.45)
        court.table(stone, s*3.45, -5.0, 2.3, 1.4)
        court.pillar(stone, s*8.6, -5.0, 2.3)
        court.beast(stone, 'sheep', s*8.6, 1.4, -s*pi/2, .8)
        court.beast(stone, 'tiger', s*8.3, 5.0, -s*pi/4, .8)
    court.enclosure(stone, wood, h=1.75)
    court.lantern(stone, 0, -8.4, .95, square=True)
    court.guards(stone, -8.6, 6.2, 1.9, k=.85)


if __name__ == '__main__':
    make('tomb-paju-samneung', build)
