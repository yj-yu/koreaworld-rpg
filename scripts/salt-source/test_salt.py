"""Run offline with python -B -m unittest discover -s scripts/salt-source."""

from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from shapely import box

from extract import active, outlines
from pond_grid import footprint, pond, single


class GridTests(unittest.TestCase):
    def test_hole_and_disjoint_islands(self):
        outer = [
            [(0, 0), (20, 0), (20, 10)],
            [(0, 0), (0, 10), (20, 10)],
            [(30, 0), (40, 0), (40, 10), (30, 10), (30, 0)],
        ]
        hole = [[(1, 1), (9, 1), (9, 9), (1, 9), (1, 1)]]
        area = pond(outer, hole)
        self.assertEqual(footprint([area], 10, [(20, 5, 30)]),
                         [[0, 0, 3600], [1, 0, 10000], [3, 0, 10000]])

    def test_nested_and_overlapping_sources_are_not_counted_twice(self):
        full = box(-20, -10, 0, 0)
        other = box(-15, -10, 5, 0)
        self.assertEqual(footprint([full, full, other], 10, [(0, 0, 100)]),
                         [[-2, -1, 10000], [-1, -1, 10000], [0, -1, 5000]])
        self.assertEqual(footprint([full, other], 10, [(-5, -5, 3)]),
                         [[-1, -1, 10000]])

    def test_self_crossing_way_repaired(self):
        shape = single([(0, 0), (10, 10), (10, 0), (0, 10), (0, 0)])
        self.assertTrue(shape.is_valid)
        self.assertAlmostEqual(shape.area, 50)

    def test_incomplete_rings_fail_without_inventing_closing_lines(self):
        with self.assertRaisesRegex(ValueError, "Open"):
            single([(0, 0), (1, 1), (0, 1)])
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            pond([[(0, 0), (10, 0), (10, 10)]], [])
        with self.assertRaisesRegex(ValueError, "outside"):
            pond([list(box(0, 0, 1, 1).exterior.coords)],
                 [list(box(2, 2, 3, 3).exterior.coords)])


class SourceTests(unittest.TestCase):
    def test_inactive_and_non_salt_records(self):
        tags = {"landuse": "salt_pond"}
        self.assertTrue(active(tags))
        for other in ({"salt": "no"}, {"name": "폐염전"}, {"disused": "yes"},
                      {"area": "no"}, {"construction": "yes"}, {"landuse": "aquaculture"}):
            self.assertFalse(active(tags | other))

    def test_multipolygon_members_resolved_from_untagged_ways(self):
        xml = """<osm version="0.6">
          <node id="1" lon="126.0" lat="35.0"/>
          <node id="2" lon="126.1" lat="35.0"/>
          <node id="3" lon="126.1" lat="35.1"/>
          <node id="4" lon="126.0" lat="35.1"/>
          <way id="1"><nd ref="1"/><nd ref="2"/><nd ref="3"/></way>
          <way id="2"><nd ref="1"/><nd ref="4"/><nd ref="3"/></way>
          <relation id="3">
            <member type="way" ref="1" role="outer"/>
            <member type="way" ref="2" role="outer"/>
            <tag k="type" v="multipolygon"/>
            <tag k="landuse" v="salt_pond"/>
          </relation>
        </osm>"""
        with TemporaryDirectory() as directory:
            source = Path(directory) / "fixture.osm"
            source.write_text(xml, encoding="utf8")
            stats = Counter()
            result = list(outlines(source, lambda a, b: (b, a), stats))
        self.assertEqual(stats, {"relations": 1})
        self.assertEqual(len(result), 1)
        self.assertAlmostEqual(result[0].area, .01)
