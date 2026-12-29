"""Crossing eligibility and reversible packed-track edits, with no external requests."""
import sys
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts' / 'rail-gates'))

import fit
from patches import difference, patch as apply, unique
from tiles import decode, encode


class Crossings(unittest.TestCase):
    def setUp(self):
        self.points = [(x, -12, 0) for x in range(-100, 101, 10)]
        self.road = ((5, -40), (5, 15), 4, 0, 34)

    def select(self, *, roads=None, tracks=None):
        if roads is None:
            roads = [self.road]
        if tracks is None:
            tracks = [('0_-1', 3, 0, self.points)]
        with patch.object(fit, 'nearby_roads', return_value=roads), \
                patch.object(fit, 'nearby_tracks', return_value=tracks):
            return fit.select(5.5, -11, {})

    def test_ground_road(self):
        key, index, before, after, center = self.select()
        self.assertEqual(center, (5, -12))
        self.assertEqual(decode(before), self.points)
        points = decode(after)
        marked = [p for p in points if p[2] % 4 == 2]
        self.assertEqual(len(marked), 2)
        self.assertLess(marked[0][0], 5)
        self.assertGreater(marked[1][0], 5)
        self.assertEqual(points[0], self.points[0])
        self.assertEqual(points[-1], self.points[-1])
        self.assertEqual(encode(points), after)
        row = difference(0, key, index, before, after, center)
        work = list(before)
        apply(work, row)
        apply(work, row)
        self.assertEqual(work, after)
        apply(work, row, undo=True)
        self.assertEqual(work, before)
        work[0] += 1
        with self.assertRaises(ValueError):
            apply(work, row)
        self.assertFalse(unique([row, dict(row, site=1)]))

    def test_road_exclusions(self):
        for c, flags, width in ((2, 0, 45), (4, 1, 34), (4, 0, 25), (3, 0, 80)):
            self.assertIsNone(self.select(roads=[(*self.road[:2], c, flags, width)]))
        self.assertIsNone(self.select(roads=[]))
        self.assertIsNone(self.select(roads=[((-25, -13), (25, -11), 4, 0, 34)]))
        self.assertIsNone(self.select(roads=[self.road, ((10, -30), (10, 10), 4, 0, 34)]))

    def test_rail_exclusions(self):
        self.assertIsNone(self.select(tracks=[('x', 0, 2, self.points)]))
        self.assertIsNone(self.select(tracks=[('x', 0, 0, self.points), ('x', 1, 0, self.points)]))
        for status in (1, 2):
            self.points[11] = 10, -12, status
            self.assertIsNone(self.select())
        self.assertIsNone(fit.mark(self.points, 1, 2))
        self.assertIsNone(fit.mark(self.points, 199, 2))


if __name__ == '__main__':
    unittest.main()
