"""Offline contract tests for the public fishing-place snapshot."""

import importlib.util
import json
from pathlib import Path
import sys
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(SCRIPTS))
SPEC = importlib.util.spec_from_file_location("fishing", SCRIPTS / "import-fishing.py")
fishing = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(fishing)


def record(**overrides):
    return {
        "FSHLC_NM": "산골낚시터", "FSHLC_TYPE": "저수지",
        "RDNMADR": "", "LNMADR": "양산시", "INSTT_NM": "경상남도 양산시",
        "REFERENCE_DATE": "2019-12-14", "LATITUDE": "35.393619", "LONGITUDE": "129.010911",
        "PHONE": "omit-me", **overrides
    }


class FishingSnapshot(unittest.TestCase):
    def test_authority_fallback_and_data_minimization(self):
        self.assertEqual(fishing.project(record()), {
            "name": "산골낚시터", "province": "경상남도", "date": "2019-12-14",
            "lat": "35.393619", "lon": "129.010911"
        })
        self.assertIsNone(fishing.project(record(RDNMADR="서울특별시 강서구")))
        self.assertIsNone(fishing.project(record(LNMADR="서울시 강서구")))
        self.assertIsNone(fishing.project(record(INSTT_NM="")))

    def test_unverified_types_and_indoor_facilities_are_excluded(self):
        for category in ["기타", "", "분류전"]:
            self.assertIsNone(fishing.project(record(FSHLC_TYPE=category)))
        for label in ["저수지 실 내낚시", "어린이낚시카페", "테마낚시방", "스크린낚시터"]:
            self.assertIsNone(fishing.project(record(FSHLC_NM=label)))

    def test_shared_coordinate_validation_and_newest_record_wins(self):
        rows = [
            record(), record(FSHLC_NM="산골 낚시터", LATITUDE="35.393711", REFERENCE_DATE="2020-01-06"),
            record(LATITUDE="NaN"), record(LONGITUDE="36"), record(FSHLC_NM="낚시터(폐업)")
        ]
        self.assertEqual(fishing.portal.clean(map(fishing.project, rows)),
                         [("2020-01-06", "산골 낚시터", 35.393711, 129.010911)])

    def test_licence_is_checked_before_fetching_the_records(self):
        def read(url):
            self.assertEqual(url, fishing.TERMS)
            return json.dumps({"name": fishing.TABLE.title, "license": {"name": "restricted"}})

        with self.assertRaisesRegex(ValueError, "licence"):
            fishing.download(read)

    def test_truncated_export_is_not_published(self):
        replies = iter([
            {"name": fishing.TABLE.title, "license": {"name": fishing.LICENSE}},
            {"fileName": fishing.TABLE.title, "totalCount": 672,
             "tableVO": {"colNmList": ["FSHLC_NM"], "svcTableNm": "fixture"}},
            [record()]
        ])
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            fishing.download(lambda _: json.dumps(next(replies)))

    def test_reference_period_and_representative_coastal_and_inland_sites(self):
        data = json.loads(fishing.TARGET.read_text(encoding="utf-8"))
        self.assertEqual(data["version"], 1)
        self.assertEqual(data["fields"], ["name", "lat", "lon"])
        self.assertEqual(data["title"], "전국낚시터정보표준데이터")
        self.assertEqual(data["url"], "https://www.data.go.kr/data/15021144/standard.do")
        self.assertEqual(data["terms"], "https://www.data.go.kr/catalog/15021144/standard.json")
        self.assertEqual(data["license"], "이용허락범위 제한 없음")
        self.assertEqual(data["dates"], ["2017-12-01", "2020-09-29"])
        self.assertGreater(data["inputRows"], len(data["rows"]))
        self.assertGreaterEqual(len(data["rows"]), fishing.TABLE.minimum)
        self.assertEqual(data["rows"], sorted(data["rows"]))
        self.assertEqual(len(data["rows"]), len(set(map(tuple, data["rows"]))))
        self.assertIn(["나곡바다낚시공원", 37.118259, 129.376892], data["rows"])
        self.assertIn(["그린낚시터(전수저수지)", 37.481271, 127.427986], data["rows"])
        for name, lat, lon in data["rows"]:
            self.assertTrue(33.02 <= lat <= 38.68 and 124.48 <= lon <= 131.97)
            self.assertNotRegex(name, fishing.INDOOR)
            self.assertNotRegex(name, fishing.portal.REJECT)


if __name__ == "__main__":
    unittest.main()
