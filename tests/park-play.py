"""Replay clean, ambiguous and unlisted play equipment without a network."""

from pathlib import Path
import runpy
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts/regional-services"))
parser = runpy.run_path(str(ROOT / "scripts/regional-services/park-play.py"))
equipment, project = parser["equipment"], parser["project"]


class EquipmentTest(unittest.TestCase):
    def test_whole_tokens_only(self):
        self.assertEqual(equipment("그네(1)+ 시소 2 + 조합놀이대외2종"), 7)
        self.assertEqual(equipment("흔들놀이기구, 미끄럼틀; 어린이 놀이터"), 56)
        self.assertEqual(equipment("그네+그네+그네"), 2)
        for text in (None, "", "그네0", "그네보호대", "그물놀이터", "그네(철거)+시소",
                     "놀이터설치예정", "시소 없음", "미끄럼틀(폐쇄)", "어린이공원"):
            self.assertEqual(equipment(text), 0, text)

    def test_exact_pin_and_unanimous_evidence(self):
        group = {"url": parser["TABLE"].url, "license": parser["LICENSE"],
                 "dates": ["2020-01-01", "2026-06-30"],
                 "rows": [["마을공원", 35.5, 127.5], ["어린이공원", 35.5, 127.5]]}
        a = dict(province="전북", name="마을공원", lat=35.5, lon=127.5, date="2025-04-12", play="그네")
        self.assertEqual(project(group, [a, a])["records"], [[0, "2025-04-12", 2]])
        for changes in (dict(play="시소"), dict(play=None), dict(date="2026-01-01")):
            self.assertEqual(project(group, [a, {**a, **changes}])["records"], [])
        for changes in (dict(lon=127.501), dict(name="다른공원"), dict(date="2024-12-31")):
            self.assertEqual(project(group, [{**a, **changes}])["records"], [])
        with self.assertRaises(ValueError):
            project(group, [{**a, "date": "2026-07-01"}])

    def test_source_is_bound_to_park_table(self):
        other = parser["Table"](15017323, "박물관", "이름", 1)
        with self.assertRaises(ValueError):
            parser["download"](other, lambda url: self.fail(url), play_equipment=True)


if __name__ == "__main__":
    unittest.main()
