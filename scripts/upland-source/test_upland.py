"""Run with python -m unittest discover -s scripts/upland-source."""

import tempfile
import unittest
from pathlib import Path

from extract import extract
from upland import classify, english_name, korean_name


class UplandLabels(unittest.TestCase):
    def test_ko_preferred_over_mixed_label(self):
        self.assertEqual(korean_name({"name": "Gaya", "name:ko": "가야산"}), "가야산")
        self.assertEqual(korean_name({"name": "가야산 (Gayasan)"}), "가야산")
        self.assertEqual(korean_name({"name": "벌문재(벼슬이재)"}), "벌문재(벼슬이재)")
        self.assertEqual(korean_name({"name": "제1연화봉"}), "제1연화봉")

    def test_summit_codes_do_not_pollute_search(self):
        self.assertEqual(korean_name({"name": "봉화산 HL/CN-084 SOTA"}), "봉화산")
        self.assertEqual(english_name({"name:en": "Eungboksan(HL/GW-031 SOTA)"}), "Eungboksan")
        self.assertEqual(english_name({"name": "봉화산"}), "")

    def test_reject_generic_or_unsafe_names(self):
        for name in ("삼각점", "전망대", "제2전망대", "1032.3봉(삼각점)", "931 봉",
                     "국사봉\n상점", "<산봉우리>", "무명봉", "HL/GW-031", "봉우리01012345678"):
            with self.subTest(name=name):
                self.assertEqual(korean_name({"name": name}), "")

    def test_landform_precedence_and_access(self):
        self.assertEqual(classify({"natural": "peak", "tourism": "viewpoint"}), "peak")
        self.assertEqual(classify({"natural": "saddle"}), "pass")
        self.assertEqual(classify({"mountain_pass": "yes"}), "pass")
        self.assertIsNone(classify({"mountain_pass": "no"}))
        for restricted in ({"access": "private"}, {"foot": "no"}, {"military": "range"}):
            self.assertIsNone(classify({"natural": "peak", **restricted}))


class UplandReader(unittest.TestCase):
    def test_same_name_different_places_preserved(self):
        source = """<osm version="0.6">
          <node id="1" lat="35.4" lon="127.1">
            <tag k="natural" v="peak"/><tag k="name" v="국사봉"/>
            <tag k="name:en" v="Guksabong"/>
          </node>
          <node id="2" lat="36.1" lon="128.5">
            <tag k="natural" v="peak"/><tag k="name" v="국사봉"/>
          </node>
          <node id="3" lat="36.2" lon="128.5">
            <tag k="tourism" v="viewpoint"/><tag k="name" v="중앙사거리"/>
          </node>
          <node id="4" lat="36.3" lon="128.5">
            <tag k="tourism" v="viewpoint"/><tag k="name" v="신선대"/>
          </node>
          <node id="5" lat="36.4" lon="128.5">
            <tag k="natural" v="saddle"/><tag k="name" v="장고개"/>
          </node>
          <node id="6" lat="36.5" lon="128.5">
            <tag k="natural" v="tree"/><tag k="name" v="솔나무"/>
          </node>
        </osm>"""
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "peaks.osm"
            path.write_text(source, encoding="utf8")
            rows = list(extract(path))
        self.assertEqual(rows[0], {
            "id": "n1", "kind": "peak", "name": "국사봉", "en": "Guksabong",
            "lon": 127.1, "lat": 35.4,
        })
        self.assertEqual([(p["id"], p["kind"]) for p in rows], [
            ("n1", "peak"), ("n2", "peak"), ("n4", "viewpoint"), ("n5", "pass"),
        ])
