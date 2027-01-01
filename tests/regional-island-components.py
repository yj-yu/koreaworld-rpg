"""python tests/regional-island-components.py (Python 3.10+, Shapely 2.x)"""
import sys
from pathlib import Path
import unittest

from shapely import Polygon, box

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/regional-services'))
from island_components import IslandFilter, centre, isolated


def candidate(x, z=20):
    return dict(x=x, z=z, distance=0, height=.5, cover=10, path=[[x, z], [x, z + 12]])


class IslandComponents(unittest.TestCase):
    def setUp(self):
        self.land = {(20, 20), (60, 20), (100, 20)}
        self.outer = box(-80, -80, 240, 120)
        self.row = dict(x=-11, z=20, water=True, area=3, candidates=[candidate(90), candidate(60)])

    def choose(self, poly=None, others=(), parts=()):
        parts = [(3, self.outer if poly is None else poly), *parts]
        check = IslandFilter(parts, lambda x, z: (x, z) in self.land, [self.row, *others])
        return check.choose(self.row)

    def test_nearest_verified_cell_and_negative_coordinates(self):
        self.assertEqual(centre(-1, -41), (-20, -60))
        self.row['candidates'].extend([candidate(70), candidate(20)])
        # A closer cell with only one dry neighbour is not enough.
        self.assertEqual(self.choose(), [71, 0])
        self.row['candidates'] = [candidate(60, 21), candidate(60, 20)]
        self.row['candidates'][1]['path'][-1][1] -= 1
        self.assertEqual(self.choose(), 0)

    def test_no_other_pin_overlap_or_large_district(self):
        self.assertEqual(self.choose(others=[dict(x=140, z=20, water=False)]), 0)
        self.assertEqual(self.choose(parts=[(4, box(-40, 0, 10, 40))]), 0)
        self.assertEqual(self.choose(box(-100, -100, 1000, 1000)), 0)
        self.row['area'] = 0
        self.assertEqual(self.choose(), 0)

    def test_no_holes_or_boundary_shortcuts(self):
        hole = box(5, 10, 15, 30)
        self.assertEqual(self.choose(Polygon(self.outer.exterior, [hole.exterior])), 0)
        self.row['candidates'][1]['path'] = [[60, 20], [60, 120], [72, 20]]
        self.assertEqual(self.choose(), 0)
        self.row['candidates'] = [candidate(60)]
        self.assertEqual(self.choose(box(-80, 15, 240, 120)), 0)

    def test_reject_dry_bridge_to_mainland_or_unknown_edge(self):
        self.land.update((x, 20) for x in range(140, 300, 40))
        self.assertEqual(self.choose(), 0)
        self.assertFalse(isolated((20, 20), lambda x, z: None, lambda x, z: True))
        self.assertFalse(isolated((20, 20), lambda x, z: True, lambda x, z: True))

    def test_radius_is_computed_from_coordinates(self):
        self.row['x'] = -60
        self.assertEqual(self.choose(), [120, 0])
        self.row['x'] -= 1
        self.assertEqual(self.choose(), 0)


if __name__ == '__main__':
    unittest.main()
