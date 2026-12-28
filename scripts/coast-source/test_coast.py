"""Run with python -m unittest discover -s scripts/coast-source."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from shapely import MultiPolygon, Point, Polygon, box

from coast_geometry import label_point, read_features
from coast_tags import select_feature
from extract import write_features


class AnchorTests(unittest.TestCase):
    def test_excludes_lagoon(self):
        lagoon = Polygon(box(0, 0, 6, 6).exterior, [box(1, 1, 5, 5).exterior])
        self.assertTrue(lagoon.contains(Point(label_point(lagoon.wkb))))

    def test_largest_component(self):
        main = box(3, 3, 6, 6)
        group = MultiPolygon([box(0, 0, 1, 1), main])
        self.assertTrue(main.contains(Point(label_point(group.wkb))))

    def test_zero_area(self):
        self.assertIsNone(label_point(Polygon([(0, 0), (1, 1), (2, 2)]).wkb))


class SelectionTests(unittest.TestCase):
    def test_specific_ferry_tag_wins(self):
        tags = {"name": "Outer harbour", "name:ko": "  외항  선착장 ",
                "harbour": "yes", "amenity": "ferry_terminal"}
        self.assertEqual(select_feature("n1", tags, 128, 36), {
            "id": "n1", "name": "외항 선착장", "en": "",
            "lon": 128, "lat": 36, "kind": "ferry",
        })

    def test_no_passenger_service_inferred(self):
        pier = {"man_made": "pier", "name": "작은포구"}
        self.assertEqual(select_feature("w1", pier, 126, 36)["kind"], "harbour")
        pier["name"] = "작은부두"
        self.assertIsNone(select_feature("w1", pier, 126, 36))

    def test_rejects_uncertain_and_restricted_features(self):
        for extra in ({"disused": "yes"}, {"access": "private"}, {"military": "naval_base"},
                      {"name": "작은섬 (추측)"}, {"name": "Island"}, {"name": "섬"}):
            with self.subTest(extra=extra):
                tags = {"place": "islet", "name": "작은섬", **extra}
                self.assertIsNone(select_feature("n2", tags, 127, 35))

    def test_korean_alias_preserved(self):
        tags = {"place": "island", "name": "큰섬(대도)", "name:en": "Big Island"}
        row = select_feature("w3", tags, 127.1234567, 35)
        self.assertEqual(row["name"], "큰섬(대도)")
        self.assertEqual(row["en"], "Big Island")
        self.assertEqual(row["lon"], 127.123457)


class ExtractionTests(unittest.TestCase):
    def test_stream(self):
        xml = """<osm version="0.6">
          <node id="1" lon="126" lat="35">
            <tag k="name" v="남쪽곶"/><tag k="natural" v="cape"/>
          </node>
          <node id="2" lon="126.1" lat="35"/>
          <node id="3" lon="126.1" lat="35.1"/>
          <way id="4">
            <nd ref="1"/><nd ref="2"/>
            <tag k="name" v="남쪽 해수욕장 (South Beach)"/><tag k="natural" v="beach"/>
          </way>
          <way id="5">
            <nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="1"/>
          </way>
          <relation id="6">
            <member type="way" ref="5" role="outer"/>
            <tag k="type" v="multipolygon"/>
            <tag k="place" v="island"/><tag k="name" v="작은섬"/>
          </relation>
        </osm>"""
        with TemporaryDirectory() as tmp:
            src = Path(tmp) / "sample.osm"
            src.write_text(xml, encoding="utf-8")
            dest = Path(tmp) / "sample.json"
            write_features(read_features(src), dest)
            rows = json.loads(dest.read_text(encoding="utf-8"))
        self.assertEqual([r["id"] for r in rows], ["n1", "r6", "w4"])
        self.assertEqual(rows[2]["name"], "남쪽 해수욕장")
        self.assertEqual(rows[2]["lon"], 126.05)
        self.assertEqual(rows[1]["kind"], "island")
