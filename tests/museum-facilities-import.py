"""Offline tests for national museum record selection."""
from importlib import import_module
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
source = import_module("import-museum-facilities")


class Review(unittest.TestCase):
    def setUp(self):
        self.pins = {"url": source.SOURCE.url, "license": source.LICENSE,
                     "rows": [["쉐마미술관", 36.695025, 127.499681]]}
        self.row = {"name": "쉐마 미술관", "lat": "36.6950253", "lon": "127.4996815",
                    "operator": "사립", "facilities": "수유실+카페", "date": "2025-11-26"}

    def matches(self, *records):
        return source.classify(self.pins, records)["rows"]

    def test_pin_rounding(self):
        self.assertEqual(len(self.matches(self.row)), 1)
        for change in [{"name": "다른 미술관"}, {"lat": 36.695024}, {"lon": 127.499682}]:
            self.assertEqual(self.matches({**self.row, **change}), [])
        self.assertEqual(source.key("제주4\u00b73 평화기념관", 33.5, 126.5),
                         source.key("제주4,3평화기념관", 33.5, 126.5))

    def test_shared_latest(self):
        prior = {**self.row, "date": "2023-11-26", "facilities": "주차장"}
        other = {**self.row, "facilities": "물품보관함+카페"}
        self.assertEqual(self.matches(prior, self.row, other)[0][3:], ["2025-11-26", "사립", ["cafe"]])
        self.assertEqual(self.matches(other, self.row, prior), self.matches(prior, self.row, other))
        self.assertEqual(self.matches(self.row, {**other, "operator": "국립"}), [])

    def test_explicit_only(self):
        for text in [None, "없음", "주차장 공사중", "주변 카페", "카페테리아",
                     "장난감도서관", "음료 판매", "주차 가능", "카페 이용 불가"]:
            self.assertEqual(source.labels(text), [], text)
        self.assertEqual(source.labels("수유실+물품보관함+어린이체험실"),
                         ["nursing", "locker", "experience"])


if __name__ == "__main__":
    unittest.main()
