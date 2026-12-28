"""Run with python -B -m unittest discover -s scripts/inland-source."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from shapely.geometry import MultiPolygon, Polygon, LineString

from extract import extract
from water_anchor import shore_vertex, waterfall_vertex
from water_tags import classify, labels


class TagTests(unittest.TestCase):
    def test_explicit_tags(self):
        self.assertEqual(classify({"waterway": "waterfall", "natural": "spring"}), "waterfall")
        self.assertEqual(classify({"landuse": "reservoir"}), "reservoir")
        self.assertEqual(classify({"natural": "water", "water": "lake"}), "lake")
        self.assertEqual(classify({"natural": "wetland", "wetland": "bog"}), "wetland")
        self.assertEqual(classify({"natural": "spring"}), "spring")

    def test_exclude_unrelated_or_inaccessible_features(self):
        for tags in [
            {"natural": "wetland", "wetland": "tidalflat"},
            {"natural": "water", "water": "river", "name": "남산호"},
            {"landuse": "reservoir", "access": "private"},
            {"waterway": "waterfall", "disused": "yes"},
            {"natural": "spring", "military": "range"},
            {"natural": "spring", "name": "하늘온천"},
            {"natural": "spring", "name": "하늘폭포"},
        ]:
            with self.subTest(tags=tags):
                self.assertIsNone(classify(tags))

    def test_labels(self):
        tags = {"name:ko": "푸른  호수;별칭", "name": "Green", "name:en": "Green Lake"}
        self.assertEqual(labels(tags), ("푸른 호수", "Green Lake"))
        self.assertEqual(labels({"name": "푸른호", "name:en": "푸른호"}), ("푸른호", ""))
        for value in ["샘 Saem", "약수터", "폭포", "Old spring", "샘터-폐쇄", "동쪽<샘>", "남\u200b쪽"]:
            with self.subTest(value=value):
                self.assertIsNone(labels({"name": value}))


class GeometryTests(unittest.TestCase):
    def test_ignores_holes_and_minor_components(self):
        large = Polygon([(0, 0), (10, 0), (10, 10), (0, 10), (0, 5)],
                        [[(2, 2), (2, 8), (8, 8), (8, 2)]])
        small = Polygon([(11, 0), (11, 1), (12, 0)])
        self.assertEqual(shore_vertex(MultiPolygon([small, large])), (0, 5))

    def test_invalid_geometry_is_dropped(self):
        crossing = Polygon([(0, 0), (2, 2), (0, 2), (2, 0)])
        self.assertIsNone(shore_vertex(MultiPolygon([crossing])))
        self.assertIsNone(shore_vertex(MultiPolygon([])))

    def test_waterfall_prefers_mapped_midpoint(self):
        self.assertEqual(waterfall_vertex(LineString([(0, 1), (2, 1), (5, 1)])), (2, 1))

    def test_stream_preserves_node_way_and_relation_identifiers(self):
        data = """<osm version="0.6">
          <node id="1" lat="35" lon="127"/>
          <node id="2" lat="35" lon="127.1"/>
          <node id="3" lat="35.1" lon="127.1"/>
          <node id="4" lat="35.1" lon="127">
            <tag k="natural" v="spring"/><tag k="name:ko" v="푸른샘"/>
          </node>
          <way id="4">
            <nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="1"/>
            <tag k="landuse" v="reservoir"/><tag k="name" v="마을저수지"/>
          </way>
          <way id="5"><nd ref="1"/><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
          <relation id="4">
            <member type="way" ref="5" role="outer"/>
            <tag k="type" v="multipolygon"/><tag k="natural" v="wetland"/>
            <tag k="name" v="푸른늪"/>
          </relation>
        </osm>"""
        with TemporaryDirectory() as folder:
            path = Path(folder) / "fixture.osm"
            path.write_text(data, encoding="utf-8")
            rows = extract(path)
        self.assertEqual([(r["id"], r["kind"]) for r in rows],
                         [("n4", "spring"), ("r4", "wetland"), ("w4", "reservoir")])
        self.assertEqual(rows[0]["name"], "푸른샘")
        self.assertEqual((rows[0]["lon"], rows[0]["lat"]), (127, 35.1))


if __name__ == "__main__":
    unittest.main()
