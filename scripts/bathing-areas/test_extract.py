"""python -m unittest discover -s scripts/bathing-areas"""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import shapely

from extract import CURATED, OUTPUT, accepted_name, compile_sites, coverage, polygons, read_areas


class BeachTests(unittest.TestCase):
    def test_names_and_exclusions(self):
        tags = {"natural": "beach", "name": "English", "name:ko": "  작은  해변 "}
        self.assertEqual(accepted_name(tags), "작은 해변")
        for key, value in (("access", "private"), ("swimming", "no"), ("area", "no"),
                           ("natural", "bay"), ("military", "yes"), ("construction", "yes"),
                           ("name:ko", "폐쇄 해변"), ("name:ko", "관측소"), ("name:ko", "해변")):
            with self.subTest(key=key, value=value):
                self.assertIsNone(accepted_name({**tags, key: value}))

    def test_preserves_curated_and_omits_invalid_geometry(self):
        beach = shapely.box(127, 35, 127.1, 35.1)
        curated = {"old": {"ring": list(beach.exterior.coords)}}
        raw = [
            ("way/1", "old", beach),
            ("way/2", "partial", shapely.box(127.09, 35, 127.11, 35.1)),
            ("way/3", "empty", shapely.Polygon()),
            ("way/4", "outside", shapely.box(10, 10, 11, 11)),
            ("way/5", "new", shapely.box(128, 35, 128.01, 35.01)),
        ]
        sites, counts = compile_sites(raw, curated)
        self.assertEqual([row["id"] for row in sites], ["way/5"])
        self.assertEqual(counts, {"curated overlap": 2, "invalid": 1, "outside": 1})
        self.assertEqual(sites, compile_sites(reversed(raw), curated)[0])
        self.assertEqual(curated["old"]["ring"], list(beach.exterior.coords))

    def test_rejects_duplicate_outer_that_would_cover_an_inner_ring(self):
        outer = shapely.box(126, 36, 126.03, 36.03)
        inner = shapely.box(126.01, 36.01, 126.02, 36.02)
        with self.assertRaisesRegex(ValueError, "overlapping"):
            compile_sites([("way/1", "outer", outer),
                           ("relation/2", "lagoon", outer.difference(inner))], {})

    def test_relation_assembly_without_closing_open_ways(self):
        # The outer ring uses two open ways. A separate named line has
        # no known landward boundary and must not become a filled beach.
        xml = """<osm version="0.6">
          <node id="1" lon="126" lat="36"/>
          <node id="2" lon="126.03" lat="36"/>
          <node id="3" lon="126.03" lat="36.03"/>
          <node id="4" lon="126" lat="36.03"/>
          <node id="5" lon="126.01" lat="36.01"/>
          <node id="6" lon="126.02" lat="36.01"/>
          <node id="7" lon="126.02" lat="36.02"/>
          <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/></way>
          <way id="11"><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
          <way id="12"><nd ref="5"/><nd ref="6"/><nd ref="7"/><nd ref="5"/></way>
          <way id="13">
            <nd ref="1"/><nd ref="2"/><nd ref="3"/>
            <tag k="name" v="동쪽해변"/><tag k="natural" v="beach"/>
          </way>
          <relation id="20">
            <member type="way" ref="10" role="outer"/>
            <member type="way" ref="11" role="outer"/>
            <member type="way" ref="12" role="inner"/>
            <tag k="type" v="multipolygon"/>
            <tag k="natural" v="beach"/><tag k="name" v="작은해변"/>
          </relation>
        </osm>"""
        with TemporaryDirectory() as temp:
            src = Path(temp) / "shore.osm"
            src.write_text(xml, encoding="utf8")
            (key, name, shape), = list(read_areas(src))
        self.assertEqual((key, name), ("relation/20", "작은해변"))
        rings, = polygons(shape)
        self.assertEqual(len(rings), 2)
        self.assertTrue(shape.equals(shapely.Polygon(rings[0], rings[1:])))
        self.assertFalse(shape.contains(shapely.Point(126.018, 36.012)))

    def test_count_feature_once_and_never_guess_a_region(self):
        coast = shapely.box(126, 36, 127, 37)
        a = shapely.box(126.1, 36.1, 126.2, 36.2)
        b = shapely.box(126.3, 36.3, 126.4, 36.4)
        sites = [{"polygons": polygons(shapely.MultiPolygon([a, b]))}]
        self.assertEqual(coverage(sites, [("A", coast)]), {"A": 1})
        self.assertEqual(coverage(sites, []), {"unassigned": 1})
        self.assertEqual(coverage(sites, [("A", coast), ("B", coast)]), {"unassigned": 1})

    def test_source_round_trip(self):
        stored = json.loads(OUTPUT.read_text(encoding="utf8"))["sites"]
        curated = json.loads(CURATED.read_text(encoding="utf8"))["beaches"]
        rows = []
        for site in stored:
            shape = shapely.MultiPolygon([
                shapely.Polygon(p[0], p[1:]) for p in site["polygons"]
            ])
            self.assertTrue(shape.is_valid, site["id"])
            rows.append((site["id"], site["name"], shape))
        replay, skipped = compile_sites(reversed(rows), curated)
        self.assertFalse(skipped)
        self.assertEqual(json.loads(json.dumps(replay)), stored)
