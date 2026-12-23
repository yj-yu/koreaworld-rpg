"""Gwangneung, the tombs of King Sejo and Queen Jeonghui in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-namyangju-gwangneung.
Two mounds on separate ridges face down into one valley with a single ritual
hall between them, in the shape of a V. Hall, side house and both walled courts
stand and turn as the satellite picture shows them. The mounds have a railing
and no screen slabs (Academy of Korean Studies). The stele house hides under
trees and is left out. Heights, timber sizes and the red gate are estimates.
"""
from math import pi

from joseon_precinct_kit import Site, gate
from joseon_tomb_kit import Ground, hall, keepers_house, make, small_stones

GROUND = Ground(-30, -70, [
    [-3.1, -3, -2.4, -1.8, -1.3, -0.6, 0.2], [-2.6, -2.9, -2.4, -1.7, -1.5, -0.9, 0.1],
    [-2.2, -2.8, -2.8, -2.3, -2.1, -1.4, -0.3], [-1.3, -2.1, -2.7, -2.8, -2.7, -2.3, -1.4],
    [-0.1, -1.1, -2.1, -2.8, -3.1, -3, -2.4], [1.1, -0.1, -1.2, -2.2, -2.7, -2.7, -2.3],
    [3, 1.3, -0.1, -1, -1.4, -1.6, -1.2], [5.2, 3, 1.1, 0, -0.2, 0, 0.7], [7.2, 5.2, 3.3, 1.9, 1.6, 2.2, 3],
    [9.1, 7.7, 6.4, 5.3, 4.5, 4.5, 4.9], [11.8, 10.7, 9.7, 8.6, 7.3, 6.6, 6.7]])
WEST = Ground(-150, 80, [
    [37.3, 36.5, 33.2, 32.7, 31.8, 30.8, 29.5, 28.2], [39.4, 38.6, 37.9, 36.8, 36.3, 32.9, 32.3, 30.7],
    [42.1, 41.6, 41.1, 40, 39, 38.1, 36.8, 35.4], [45.1, 44.4, 43.9, 43.2, 42.7, 42.3, 41.1, 38.6],
    [48.9, 47.6, 47, 46.5, 46.2, 46.1, 45, 42.4], [52.5, 51.3, 50.4, 49.9, 49.6, 49.2, 47.7, 45.2],
    [54.9, 54.3, 53.7, 53.2, 52.7, 51.8, 50.5, 48.2], [58.1, 57.6, 56.8, 56, 55.2, 54.2, 53.4, 52]])
EAST = Ground(50, 80, [
    [19.9, 21.5, 23.3, 24.4, 24.8, 25.5, 26.7], [23, 24.8, 26.7, 27.7, 27.9, 28.8, 29.8],
    [25.8, 27.6, 29.4, 30.2, 30.6, 31.3, 32.3], [28.4, 30.2, 31.8, 32.4, 33.1, 34.1, 35.1],
    [31.1, 32.9, 34.3, 35.1, 36.1, 37.4, 38.3], [33.7, 35.7, 37.3, 38.3, 39.4, 40.2, 40.8],
    [35.6, 38.3, 40.2, 41.6, 42.4, 43, 43], [39, 40.9, 43.7, 43.8, 45.5, 45.8, 45.4]])
BEASTS = (('sheep', 200), ('tiger', 170), ('sheep', 140), ('tiger', 108), ('tiger', 72), ('sheep', 40), ('tiger', 10),
          ('sheep', -20))


def tomb(wood, stone, court, ring, side, civil, armed, k):
    """Everything on one court; ring is the radius of the railing."""
    court.build(stone)
    court.mound(stone, 3.3, 18)
    court.railing(stone, ring, h=1.6)
    court.enclosure(stone, wood, h=1.8)
    court.ring_beasts(stone, BEASTS, ring+1.9, .8)
    court.table(stone, 0, -ring-1.8, 2.8, 1.7)
    for s in (-1, 1):
        court.pillar(stone, s*side, -ring-1.4, 2.8)
    court.lantern(stone, 0, -ring-6.0, 1.05)
    court.guards(stone, civil, side, 2.4, y_armed=armed, k=k)


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.5, 4.0, 3.5), 7.2, (5.5, 7.3), 2, deck=1.55, wall_h=3.2, rise=2.9,
         east=(.3, .75), west=(.55,), rib=1.05, leaves=3)
    small_stones(stone, GROUND, 5.6, 8)
    keepers_house(wood, stone, paper, GROUND, -21.9, -16.2, 7.2, 2.9, pi/2)
    gate(wood, stone, GROUND, 0, -61, 4.2, 7.6)
    king = Site(WEST, -108.6, 117, 5.2, [(-115.4, 103.3), (-121.8, 123), (-118.6, 127.6), (-111.4, 130.2), (-106.6, 129.8),
                                         (-102, 127.7), (-96, 110.5)], 21.5, turn=.32, edges=(10.2, 16.0), slope=.13, step=.7,
                rise=(6.6, .36))
    tomb(wood, stone, king, 6.4, 6.3, -13.3, -18.8, 1.0)
    queen = Site(EAST, 80.7, 120, 4.9, [(69.3, 115), (72.2, 124.4), (74.4, 129.8), (78.6, 133), (90.2, 128.6), (91.8, 122),
                                        (87.9, 108)], 18.5, turn=-.27, edges=(9.0, 13.2), slope=.13, step=.7, rise=(6.2, .36))
    tomb(wood, stone, queen, 5.9, 5.4, -10.8, -15.4, .92)


if __name__ == '__main__':
    make('tomb-namyangju-gwangneung', build)
