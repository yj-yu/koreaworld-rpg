"""Chojijin on Ganghwa, the restored oval battery above the strait.

World frame: blender x east, y north. The outline follows the mapped fort.
The 4 m wall, three gun places and about 100 musket loops are documented,
the gate side, stairs, gun shelter and pines are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import Ground, Site, dondae, hypot, plane_at, save, shelter, start, tree

OUTER = [(x, -z) for x, z in [
    (7.1, -13.2), (-4.6, -20), (-8.7, -20.8), (-11.1, -20.8), (-13.5, -18.8), (-14.8, -15.4), (-14.5, -12.7), (-11.4, -4.9),
    (-8.9, 10), (-8.2, 16), (-6.7, 19.3), (-3.6, 22), (-.3, 22), (2.8, 20.3), (11.4, 13), (14.7, 6.2), (15.6, 2.8), (13.8, -5.3), (10.2, -10)]]
MID = (0, 0)
INNER = [(x*(1-3.7/hypot(x, y)), y*(1-3.7/hypot(x, y))) for x, y in OUTER]
GROUND = Ground(-20, -25, 10, 9.15, '''
9.0 8.8 8.4 7.8 7.4
9.2 9.1 8.9 8.4 8.0
9.7 9.5 9.1 8.8 8.5
10.0 9.7 9.1 8.8 8.4
10.0 9.7 9.1 8.5 8.1
10.0 9.7 9.1 8.4 8.0''')
FLOOR = (.25, -.045, .0)


def main():
    stone, wood, lamps = start()
    site = Site()
    dondae(stone, lamps, site, GROUND, FLOOR, OUTER, INNER, MID, 44,
           {200: 'gate', 332: 'port', 5: 'port', 42: 'port', 95: 'stair', 262: 'stair'}, walk=2.95, wall=1.1, cannon=wood, every=1.24)
    shelter(wood, site, -1.5, 3.5, plane_at(FLOOR, (-1.5, 3.5)), -.2)
    # Two old pines stand on the lawn south of the wall.
    pads = [(.55, 2.2, .6, 2.0), (.7, -2.1, .9, 2.1), (.82, 1.2, -1.5, 2.2), (.97, 0, .2, 2.4), (.62, -.6, -2.2, 1.9), (.88, -1.4, -.4, 2), (.9, .9, 1.5, 1.9)]
    for x, y, h, lean, seed in ((6.5, -25.8, 11, (1.5, .4), 3), (10.8, -31.5, 9.6, (-1.2, -.8), 8)):
        z = GROUND(x, y)
        tree(wood, x, y, z, h, lean, pads, '6d4f3d', '4c6339', seed)
        site.block([(x-.3, y-.3), (x+.3, y-.3), (x+.3, y+.3), (x-.3, y+.3)], z+5)
    save('fort-ganghwa-chojijin', site, stone, wood, lamps)


if __name__ == '__main__':
    main()
