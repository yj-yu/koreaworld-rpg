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

    def test_mobility_distinctions(self):
        for description in ["장애인 편의시설 및 주차장", "휠체어", "휠체어 2대", "휠체어 이용가능",
                            "장애인 화장실 없음", "인근 승강기", "휠체어 대여+중단", "승강기 점검",
                            "장애인 전담도우미 안내", "장애인 주차 불가", "휠체어 미제공"]:
            self.assertTrue(set(source.labels(description)).isdisjoint(source.MOBILITY), description)
        self.assertEqual(source.labels("장애인 주차구역"), ["reservedParking"])
        self.assertEqual(source.labels("장애인시설(승강기)"), ["lift"])
        self.assertEqual(source.labels("장애인 휠체어 리프트"), ["wheelchairLift"])
        self.assertEqual(source.labels("휠체어 제공 등"), ["wheelchairService"])
        self.assertEqual(source.labels("장애인화장실+유모차/휠체어 대여"),
                         ["wc", "accessibleWC", "wheelchairLoan"])
        self.assertEqual(self.matches({**self.row, "facilities": "장애인 화장실"},
                                      {**self.row, "facilities": "화장실"})[0][-1], ["wc"])

    def test_wards_require_agreement(self):
        current = {**self.row, "area": ("충청북도", "청주시", "청원구")}
        days = (source.date(2025, 11, 26) - source.date(2019, 1, 1)).days
        page = {"province": "충북", "rows": [["청주시", *self.pins["rows"][0]]], "facts": [days * 4096 + 2]}
        get = lambda *rows: source.ward_snapshot(rows, [page])["rows"]
        self.assertEqual(get(current)[0][-1], "청원구")
        for change in [{"date": "2025-11-25"}, {"area": ("충청북도", "청주시", "이정골로")},
                       {"operator": "공립"}, {"area": ("충청남도", "청주시", "청원구")}]:
            self.assertEqual(get({**current, **change}), [])
        self.assertEqual(get(current, {**current, "area": ("충청북도", "청주시", "상당구")}), [])

    def test_explicit_only(self):
        for text in [None, "없음", "주차장 공사중", "주변 카페", "카페테리아",
                     "장난감도서관", "음료 판매", "주차 가능", "카페 이용 불가"]:
            self.assertEqual(source.labels(text), [], text)
        self.assertEqual(source.labels("수유실+물품보관함+어린이체험실"),
                         ["nursing", "locker", "experience"])


if __name__ == "__main__":
    unittest.main()
