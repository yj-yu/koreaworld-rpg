"""Projection and failure cases for the public calendar importer."""

import json
from pathlib import Path
from runpy import run_path
import sys
import unittest

path = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(path))
module = run_path(str(path / "culture-dates.py"))
project = module["project"]
entry = dict(EVENT_START_DATE="2024-02-29", EVENT_END_DATE="2024-03-02",
             LATITUDE="37.91", LONGITUDE="128.52", RDNMADR="강원특별자치도 양양군", LNMADR="")


class Calendar(unittest.TestCase):
    def test_legal_date_and_land_address(self):
        self.assertEqual(project({**entry, "RDNMADR": "", "LNMADR": "강원도 양양군 주소"}, "EVENT"),
                         (("강원 양양군", 37910000, 128520000), 20240229))

    def test_bad_days_outside_cutoff_and_invalid_locations(self):
        for change in [dict(EVENT_START_DATE="2024-02-30"), dict(EVENT_END_DATE="2023-12-31"),
                       dict(EVENT_END_DATE="2026-12-01"), dict(EVENT_START_DATE="2017-01-01"),
                       dict(LATITUDE="NaN"), dict(LONGITUDE=""), dict(RDNMADR="서울특별시 강남구")]:
            self.assertIsNone(project({**entry, **change}, "EVENT"))

    def test_deduplicates_and_discards_non_calendar_fields(self):
        t = module["Table"](15013106, "fixture", "장소", 1)
        fixture = dict(fileName=t.title, totalCount=2, tableVO=dict(svcTableNm="fixtures", colNmList=list(entry)))

        def read(url):
            if url == t.terms:
                return "이용허락범위 제한 없음"
            if "columList" in url:
                return json.dumps(fixture)
            return json.dumps([{**entry, "PHONE_NUMBER": "omit", "EVENT_NM": "omit"}, entry])

        output = module["download"](t, "EVENT", read)
        self.assertEqual(output["rows"], [["강원 양양군", 37910000, 128520000, [20240229]]])
        fixture["totalCount"] = 3
        with self.assertRaises(ValueError):
            module["download"](t, "EVENT", read)

    def test_reject_changed_terms_before_export(self):
        with self.assertRaises(ValueError):
            module["download"](*module["TABLES"][0], read=lambda url: "")


if __name__ == "__main__":
    unittest.main()
