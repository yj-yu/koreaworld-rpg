"""Sareung, the small tomb of Queen Jeongsun in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-namyangju-sareung.
A single mound without screen slabs or railing, one pair each of sheep, tigers,
civil guards and horses and no armed guards, as described by the Academy of
Korean Studies. Hall, stele house, the two small houses either side of the path
and the walled court about 90 m up the clearing stand where the satellite
picture shows them. Heights, timber sizes and the red gate are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE_DARK, PAVING, Ground, hall, keepers_house, make, small_stones, stele_house)

GROUND = Ground(-40, -60, [
    [-2, -2, -2.3, -2.9, -3.6, -4.4, -5.5, -6.1, -6.1], [-2.1, -2.1, -2.1, -2.5, -3.4, -4.4, -5.2, -6, -6.2],
    [-2, -2.2, -2, -2.3, -3.2, -4.5, -5.4, -5.8, -5.7], [-1.4, -1.9, -2.2, -2.7, -3.5, -4.3, -5, -5.1, -4.8],
    [-1.1, -1.8, -2.1, -2.2, -2.7, -3, -3.7, -4.1, -3.9], [-1.1, -1.4, -1.2, -0.9, -1.3, -1.6, -1.9, -2.8, -3],
    [-0.9, -0.8, -0.4, 0, 0, 0, 0, -0.7, -1.4], [-0.3, 0.1, 0.5, 0.9, 1.3, 1.5, 1.2, 0.7, 0],
    [0.7, 0.8, 1.2, 1.7, 2.5, 2.9, 2.5, 2.4, 2.7], [0.9, 0.9, 1.7, 2.8, 3.8, 4.5, 4.5, 4.8, 5.8],
    [0.8, 1, 2.1, 3.7, 4.8, 5.4, 5.8, 6.7, 8], [1.3, 1.7, 2.9, 4.2, 5.2, 5.8, 6.6, 7.9, 9.6],
    [2.1, 2.9, 3.9, 4.6, 5.3, 6, 7.1, 8.6, 10.5], [2.8, 3.6, 4.6, 5, 5.5, 6.3, 7.6, 9.4, 11.3],
    [3.8, 4.2, 5.3, 5.8, 6.1, 6.9, 8.5, 10.6, 12.4], [4.8, 5.1, 6.2, 6.8, 7.4, 8.7, 10.1, 11.8, 13.2],
    [5.6, 6.2, 7.4, 8.3, 9.2, 10.5, 11.4, 12.5, 13.6], [6.4, 7.4, 8.6, 9.5, 10.2, 11.4, 12.5, 13.2, 14]])
WALL = [(-10, 82.4), (-10, 92.4), (-7.4, 95.2), (-3.4, 96.7), (-.8, 96.2), (2.1, 92.6), (2.4, 82)]


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (2.4, 3.1, 2.4), 4.8, (4.2, 3.6), 1, deck=1.2, wall_h=2.9, rise=2.2,
         east=(.35,), west=(.6,), leaves=3)
    small_stones(stone, GROUND, 4.4, 6.2)
    stele_house(wood, stone, GROUND, 13.4, -9.6, 2.8, 2.8, rise=1.4, hip=1.2)
    keepers_house(wood, stone, paper, GROUND, 14.8, -18.4, 5.8, 2.7, -pi/2)
    keepers_house(wood, stone, paper, GROUND, -14, -19.6, 5.8, 2.7, pi/2)
    yard(stone, GROUND, -9, 8, -14.6, -8.6)
    yard(stone, GROUND, -9, -5.8, -8.6, -.6)
    yard(stone, GROUND, 5.8, 8, -8.6, -.6)
    lanes(stone, GROUND, -47, -14.6, ((-.75, 1.9, .24, PAVING), (.95, 1.4, .13, GRANITE_DARK)))
    gate(wood, stone, GROUND, 0, -48.4, 3.6, 6.8)
    bow_square(stone, GROUND, 4.4, -46)
    court = Site(GROUND, -3.8, 89.2, 3.6, WALL, 11.4, edges=(7.8,), slope=.07)
    court.build(stone)
    court.mound(stone, 2.7)
    court.enclosure(stone, wood)
    court.ring_beasts(stone, (('sheep', 205), ('sheep', -25), ('tiger', 150), ('tiger', 30)), 4.9, .7)
    court.table(stone, 0, -6.2, 2.2, 1.35)
    for s in (-1, 1):
        court.pillar(stone, s*4.6, -5.8, 2.2)
    court.lantern(stone, 0, -8.7, .85)
    court.guards(stone, -8.9, 4.0, 1.75, k=.75)


if __name__ == '__main__':
    make('tomb-namyangju-sareung', build)
