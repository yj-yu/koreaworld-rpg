"""Soryeongwon, the tomb of the royal consort Choe in Paju, facing east.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-paju-soryeongwon.
A won, one rank below a king's tomb. The satellite picture shows the hall, the
guard's room and a stele house at the foot, a second stele house halfway up the
spur and a small walled court with a rounded back about 155 m behind the hall.
Its stones, the mound and the red gate lie under trees there: their number
follows published lists, their places and all heights are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, bow_square, gate, lanes, yard
from joseon_tomb_kit import (GRANITE_DARK, PAVING, Ground, hall, keepers_house, make, small_stones, stele_house)

GROUND = Ground(-30, -50, [
    [-5.2, -6.3, -7.6, -8.8, -9.7, -10.1, -10.2], [-3.2, -4.7, -6.6, -8.1, -9, -9.3, -9.4],
    [-1.3, -3.2, -5.5, -7, -7.7, -7.8, -7.8], [-0.1, -1.8, -3.6, -4.7, -5.4, -5.8, -5.5],
    [0.3, -0.8, -1.8, -2.3, -2.7, -2.9, -2.5], [0.6, 0.1, 0, 0, 0, 0.3, 0.8], [1.8, 1.4, 1.5, 1.8, 2.6, 3.4, 4],
    [3.8, 3.6, 3.7, 4.2, 5.1, 6, 6.9], [6.5, 6.3, 6.3, 6.7, 7.4, 8.1, 9.1], [9.9, 9.3, 8.9, 8.9, 9.4, 9.9, 10.3],
    [13.1, 12.5, 11.8, 11.1, 11, 11.1, 11.1], [15.6, 15.1, 14.2, 13, 12.2, 11.8, 11.7],
    [16.4, 16, 15, 13.8, 13, 12.3, 11.9], [16.8, 16.2, 15.4, 14.4, 13.6, 13, 12.5],
    [17, 16.3, 15.7, 14.9, 14.2, 13.7, 13.6], [17.6, 16.9, 16.2, 15.6, 14.9, 14.4, 14.4],
    [18.6, 17.9, 17.2, 16.5, 15.8, 15.4, 15.5], [19.8, 19.2, 18.6, 18, 17.3, 17, 17],
    [20.5, 20.3, 20.1, 19.8, 19.5, 19.3, 19.3], [21.6, 21.5, 21.6, 21.7, 21.9, 21.9, 21.9],
    [22.9, 22.9, 23.2, 23.8, 24.3, 24.6, 24.5], [24.2, 24.6, 25.1, 25.8, 26.8, 27.2, 27.2],
    [25.9, 26.5, 27.1, 27.9, 29.1, 29.6, 29.6], [27.8, 28.5, 29.2, 30, 31.1, 31.6, 31.5]])
WALL = [(-9.4, 149.5), (-9.3, 157), (-7.7, 160.4), (-4.4, 161.7), (-1.1, 160.4), (.4, 157), (.7, 149.5)]


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.0, 3.7, 3.0), 5.4, (5.0, 4.8), 2, deck=1.0, wall_h=2.9, rise=2.5,
         plaster='c2ab8a', east=(.25, .7), west=(.5,))
    small_stones(stone, GROUND, 5.0, 7.0)
    stele_house(wood, stone, GROUND, 11.2, 10.4, 2.8, 2.9, rise=1.4, hip=1.2)
    keepers_house(wood, stone, paper, GROUND, 9.2, -20, 6.2, 2.8, -pi/2)
    yard(stone, GROUND, -3.8, 6.6, -14.2, -10)
    lanes(stone, GROUND, -36, -14.2, ((-.65, 1.6, .22, PAVING), (.75, 1.1, .12, GRANITE_DARK)))
    gate(wood, stone, GROUND, 0, -37.4, 3.6, 6.6)
    bow_square(stone, GROUND, 4.2, -34.6, 1.7)
    court = Site(GROUND, -4.4, 155, 2.6, WALL, 12.5, edges=(6.6,), slope=.08)
    court.build(stone)
    court.mound(stone, 2.2)
    court.enclosure(stone, wood, h=1.6)
    for s in (-1, 1):
        court.beast(stone, 'sheep', s*3.7, .4, -s*pi/2, .62)
        court.beast(stone, 'tiger', s*3.3, 3.4, -s*pi/4, .62)
        court.pillar(stone, s*3.9, -4.6, 2.0)
    court.table(stone, 0, -4.0, 1.9, 1.2)
    court.lantern(stone, 0, -8.6, .8, square=True)
    court.guards(stone, -8.4, 3.0, 1.7, k=.75)
    # The stele house of the consort halfway up the spur.
    stele_house(wood, stone, GROUND, 21.2, 82.2, 2.9, 2.9, plaster='bfa88a', rise=1.4, hip=1.2)


if __name__ == '__main__':
    make('tomb-paju-soryeongwon', build)
