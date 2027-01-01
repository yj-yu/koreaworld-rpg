"""Extraction checks. Run python -B -m unittest discover -s scripts/trail-source."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from route_geometry import assemble, read_ways, seoul_polygon
from walking import route_metadata, walking_way


class WalkingTests(unittest.TestCase):
    def test_endpoint_pair_when_name_absent(self):
        tags = {"type": "route", "route": "hiking", "from": "오색", "to": "대청봉"}
        self.assertEqual(route_metadata(tags)["name"], "오색 - 대청봉")
        self.assertIsNone(route_metadata(dict(tags, to="")))
        self.assertIsNone(route_metadata(dict(tags, type="superroute")))
        self.assertIsNone(route_metadata(dict(tags, route="bus")))

    def test_names_and_local_access(self):
        tags = {"type": "route", "route": "foot", "name": "올레길4 (Ollegil 4)"}
        self.assertEqual(route_metadata(tags)["name"], "올레길4")
        self.assertIsNone(route_metadata(dict(tags, access="no")))
        self.assertIsNone(route_metadata(dict(tags, name="서울둘레길")))
        self.assertIsNone(route_metadata(dict(tags, name="10.81 km")))
        self.assertIsNone(route_metadata(dict(tags, name="2코스")))
        self.assertTrue(route_metadata(dict(tags, fixme="incomplete"))["partial"])

    def test_exclude_unusable_stretches(self):
        self.assertTrue(walking_way({"highway": "steps"}))
        self.assertTrue(walking_way({"highway": "cycleway", "foot": "designated"}))
        self.assertFalse(walking_way({"highway": "cycleway"}))
        self.assertFalse(walking_way({"highway": "motorway"}))
        for extra in ({"access": "private"}, {"foot": "no"}, {"access": "permit"},
                      {"construction": "yes"}, {"area": "yes"}, {"foot:conditional": "no"},
                      {"military": "range"}):
            self.assertFalse(walking_way(dict(extra, highway="path")))


class RelationTests(unittest.TestCase):
    def setUp(self):
        a, b, c, d = [(i, 127 + i, 35) for i in range(4)]
        self.ways = {1: [b, a], 2: [b, c], 3: [d, c], 4: [(8, 129, 35), d]}

    def test_join_in_either_direction(self):
        groups = []
        paths, used = assemble([(1, ""), (2, ""), (3, "")], self.ways, groups)
        self.assertEqual(groups, [[1, 2, 3]])
        self.assertEqual(used, [1, 2, 3])
        self.assertEqual(paths, [[[127, 35], [128, 35], [129, 35], [130, 35]]])

    def test_explicit_orientation_wins(self):
        paths, _ = assemble([(1, "forward"), (2, "forward")], self.ways)
        self.assertEqual(len(paths), 2)
        paths, _ = assemble([(1, "backward"), (2, "forward"), (3, "backward")], self.ways)
        self.assertEqual(len(paths), 1)

    def test_gap_breaks_even_when_next_node_matches(self):
        for middle in ((None, ""), (3, "alternative"), (999, "")):
            paths, used = assemble([(1, "backward"), middle, (2, "")], self.ways)
            self.assertEqual(len(paths), 2)
            self.assertEqual(used, [1, 2])

    def test_equal_coordinates_do_not_join_distinct_nodes(self):
        paths, _ = assemble([(2, ""), (4, "")], self.ways)
        self.assertEqual(len(paths), 2)


class OutlineTests(unittest.TestCase):
    def test_incomplete_boundary_rejected(self):
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            seoul_polygon({8}, {8: (1, 2)}, {1: (126, 37), 2: (127, 38)})

    def test_crossing_way_rejected_even_with_both_ends_outside(self):
        xml = """<osm version="0.6">
          <node id="1" lon="126.9" lat="37.5"/>
          <node id="2" lon="127.1" lat="37.5"/>
          <node id="3" lon="127.1" lat="37.7"/>
          <node id="4" lon="126.9" lat="37.7"/>
          <node id="5" lon="126.8" lat="37.6"/>
          <node id="6" lon="127.2" lat="37.6"/>
          <node id="7" lon="127.3" lat="37.6"/>
          <way id="1"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
          <way id="2"><nd ref="5"/><nd ref="6"/><tag k="highway" v="path"/></way>
          <way id="3"><nd ref="6"/><nd ref="7"/><tag k="highway" v="steps"/></way>
          <way id="4"><nd ref="6"/><nd ref="8"/><nd ref="7"/><tag k="highway" v="steps"/></way>
          <relation id="2297418">
            <member type="way" role="outer" ref="1"/>
            <tag k="boundary" v="administrative"/>
            <tag k="admin_level" v="4"/>
          </relation>
        </osm>"""
        with TemporaryDirectory() as folder:
            source = Path(folder) / "fixture.osm"
            source.write_text(xml, encoding="utf8")
            attrs = {}
            ways = read_ways(source, [1, 2, 3, 4], walking_way, attrs)
        self.assertEqual(list(ways), [3])
        self.assertEqual(attrs[3]["highway"], "steps")
