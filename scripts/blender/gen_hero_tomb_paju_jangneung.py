"""Jangneung, the shared mound of King Injo and Queen Inyeol in Paju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-paju-jangneung.
Places and plan sizes were read off a satellite picture: one axis from the red
gate over a broad paved approach and the large hall, whose front wing ends in a
hip and gable roof, to the court with its rounded wall. Two small houses flank
the path. Screen slabs with flower bosses, the railing and two stone tables
follow published descriptions. Heights, timber sizes and masses are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE_DARK, PAVING, Ground, hall, keepers_house, make, small_stones, stele_house)

GROUND = Ground(-40, -100, [
    [-5.5, -6.4, -6.9, -7.1, -6.8, -6.1, -5.9, -6, -6], [-5.2, -6.1, -6.6, -6.8, -6.4, -5.7, -5.4, -5.7, -5.8],
    [-4.4, -5.3, -5.9, -6, -5.8, -5.4, -5.2, -5.1, -5.2], [-3.4, -4.2, -4.7, -4.8, -4.9, -4.9, -4.5, -4.3, -4.4],
    [-2.4, -2.9, -3.3, -3.6, -3.8, -3.7, -3.4, -3.4, -3.8], [-1.6, -1.9, -2.3, -2.7, -2.8, -2.7, -2.7, -3, -3.5],
    [-0.7, -1.1, -1.5, -1.7, -1.7, -1.8, -2, -2.4, -3], [0.2, -0.2, -0.6, -0.9, -0.8, -0.8, -1.2, -1.5, -2.1],
    [0.9, 0.5, 0.2, -0.1, -0.2, -0.2, -0.4, -0.7, -1.1], [1.5, 0.9, 0.7, 0.3, 0, -0.1, 0, -0.2, -0.7],
    [2, 1, 0.5, 0, 0, 0.1, 0.4, 0.1, -0.2], [2.5, 1.3, 0.5, 0, -0.1, 0.3, 0.7, 0.7, 0.6],
    [2.8, 1.7, 0.8, 0.2, 0.1, 0.6, 0.9, 1.3, 1.6], [3.4, 2.4, 1.2, 0.4, 0.4, 1.2, 1.9, 2.3, 2.8],
    [4.1, 3.4, 2, 1.4, 1.4, 2.2, 3.1, 3.6, 4], [4.9, 4.1, 3.2, 3, 3, 3.6, 4.3, 4.9, 5.4],
    [5.7, 5, 4.6, 4.8, 5, 5.5, 6, 6.6, 7.2], [7.3, 6.6, 6.3, 6.7, 7.3, 7.8, 8.1, 8.3, 8.7],
    [9.1, 8.4, 8.2, 8.6, 9.4, 10.1, 10.2, 9.8, 9.9], [10.8, 10.4, 10.4, 10.9, 11.8, 12.2, 12.1, 11.4, 11]])
WALL = [(-13, 50), (-12.8, 58), (-11.6, 63.5), (-8.8, 67.4), (-4.6, 69.6), (0, 70.1), (4.8, 69.7), (9, 67.8), (12.1, 64),
        (13.3, 59), (13.3, 48.8)]


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.6, 4.4, 3.6), 8.6, (10.6, 10.6), 3, deck=1.4, wall_h=3.3, rise=3.3,
         plaster='cbb795', east=(.3, .62), west=(.45,), rib=.95, porch_gable=3.6, porch_posts=(-2.1, 2.1))
    small_stones(stone, GROUND, 6.4, 9.6)
    stele_house(wood, stone, GROUND, 20.5, 7.0, 3.6, 5.2, rise=1.6, hip=1.6)
    keepers_house(wood, stone, paper, GROUND, 18.6, -38.6, 8.6, 3.1, -pi/2)
    keepers_house(wood, stone, paper, GROUND, -15.8, -38.6, 8.6, 3.1, pi/2)
    yard(stone, GROUND, -7.6, 13.6, -25, -16.4)
    yard(stone, GROUND, 8.4, 13.6, -16.4, 4)
    # Spirit lane and royal lane between two rough side strips.
    lanes(stone, GROUND, -90, -25, ((-.35, 1.5, .1, 'a69f92'), (1.45, 2.0, .24, PAVING), (3.25, 1.5, .14, GRANITE_DARK),
                                    (4.85, 1.6, .1, 'a69f92')))
    gate(wood, stone, GROUND, 2.6, -91.2, 4.6, 7.8)
    bow_square(stone, GROUND, 8.2, -88)
    court = Site(GROUND, .2, 57.8, 4.9, WALL, 18, edges=(9.6, 13.6))
    court.build(stone)
    court.screen(stone, 4.75)
    court.mound(stone, 2.9, 24, 1.4, 4.5)
    court.railing(stone, 6.0, h=1.5)
    court.enclosure(stone, wood, h=1.9)
    court.ring_beasts(stone, (('sheep', 200), ('tiger', 168), ('sheep', 138), ('tiger', 110), ('tiger', 70), ('sheep', 42),
                              ('tiger', 12), ('sheep', -20)), 8.9, .85)
    for s in (-1, 1):
        court.table(stone, s*1.65, -8.0, 2.7, 1.6)
        court.pillar(stone, s*10.2, -7.2, 2.9)
    court.lantern(stone, 0, -11.4, 1.1, square=True)
    court.guards(stone, -12.2, 9.6, 2.4, y_armed=-15.6, k=1.05)


if __name__ == '__main__':
    make('tomb-paju-jangneung', build)
