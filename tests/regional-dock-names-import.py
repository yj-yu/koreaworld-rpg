"""Offline tests for the archived public bicycle rental labels."""
import copy
import json
from pathlib import Path
import runpy
import unittest
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
api = runpy.run_path(str(ROOT / "scripts/regional-amenities/import-dock-names.py"))
ARCHIVE = {
    "version": 1, "fields": ["latE6", "lonE6", "spaces", "features", "dateIndex"],
    "groups": [
        {"id": 15017318},
        {"id": 15017319, "title": "전국자전거대여소표준데이터",
         "url": "https://www.data.go.kr/data/15017319/standard.do",
         "license": "이용허락범위 제한 없음", "dates": ["2025-01-01", "2026-05-11"],
         "rows": [[35234567, 128876543, 8, 2, 1]]},
    ],
}
DOCK = {
    "LATITUDE": "35.2345671", "LONGITUDE": "128.876543",
    "BCYCL_LEND_NM": "국립김해박물관(김해시 구산동 241-2)", "BCYCL_LEND_SE": "유인대여소",
    "RDNMADR": "경상남도 김해시 가상로 123", "LNMADR": "경상남도 김해시 구산동 241-2",
    "INSTITUTION_NM": "경상남도 김해시청", "INSTT_NM": "경상남도 김해시",
    "REFERENCE_DATE": "2026-05-11", "PHONE_NUMBER": "excluded phone",
}


def rows(*entries):
    return api["snapshot"](ARCHIVE, entries)["rows"]


class DockNames(unittest.TestCase):
    def test_minimal_projection(self):
        result = api["snapshot"](ARCHIVE, [DOCK])
        self.assertEqual(result, {
            "version": 1, "id": 15017319, "url": ARCHIVE["groups"][1]["url"],
            "license": "이용허락범위 제한 없음",
            "fields": ["latE6", "lonE6", "name", "province", "district"],
            "rows": [[35234567, 128876543, "국립김해박물관", "경남", "김해시"]],
        })

    def test_no_nearest_point_or_date_fallback(self):
        for update in (
            dict(LATITUDE="35.234568"), dict(LONGITUDE="128.876542"),
            dict(LATITUDE=None), dict(LONGITUDE="Inf"), dict(LATITUDE="NaN"),
            dict(REFERENCE_DATE="2025-01-01"), dict(REFERENCE_DATE="2026-02-29"),
        ):
            with self.subTest(update=update):
                self.assertEqual(rows(dict(DOCK, **update)), [])

    def test_no_contact_lots_residences_or_closed_names(self):
        for name in (
            "사거리 (055)123.4567", "대여소 010-1234-5678", "공원 문의", "문의@example.com",
            "공원(구산동 241-2) 외", "가상로 150", "주공101동", "행복아파트 3동 앞",
            "새뜸마을 101호", "상점(미 운영)", "사설 대여소", "철거예정", "폐쇄",
            "전용대여소(민간)", "단지 입주민 전용", "행복바이크", "<b>공원</b>", None, "1234",
        ):
            with self.subTest(name=name):
                self.assertEqual(rows(dict(DOCK, BCYCL_LEND_NM=name)), [])

    def test_reject_unsupported_sources(self):
        for update in (
            dict(INSTITUTION_NM="개인사업자"), dict(INSTITUTION_NM="민간위탁 김해시청"),
            dict(INSTITUTION_NM=None), dict(BCYCL_LEND_SE="보관소"),
            dict(RDNMADR="서울특별시 중구"), dict(RDNMADR="경상남도 김해시10"),
            dict(RDNMADR="강원특별자치도 123"), dict(RDNMADR=None, LNMADR=None),
        ):
            with self.subTest(update=update):
                self.assertEqual(rows(dict(DOCK, **update)), [])

    def test_sgis_names_and_land_address_fallback(self):
        for source, province, district in (
            ("강원특별자치도", "강원", "고성군"), ("경기도", "경기", "과천시"),
            ("전남광주통합특별시", "전남광주", "순천시"), ("광주광역시", "전남광주", "동구"),
            ("세종특별자치시", "세종시", "세종동"), ("전라남도", "전남광주", "여수시"),
        ):
            name = unicodedata.normalize("NFD", "역사공원  정문")
            item = dict(DOCK, RDNMADR="", LNMADR=source + " " + district, BCYCL_LEND_NM=name)
            self.assertEqual(rows(item)[0][2:], ["역사공원 정문", province, district])

    def test_duplicate_conflicts_excluded_in_both_orders(self):
        self.assertEqual(rows(DOCK, DOCK), rows(DOCK))
        for other in ("정문 공원", "폐쇄"):
            variant = dict(DOCK, BCYCL_LEND_NM=other)
            self.assertEqual(rows(DOCK, variant), [])
            self.assertEqual(rows(variant, DOCK), [])
            stale = dict(variant, REFERENCE_DATE="2025-01-01")
            self.assertEqual(rows(stale, DOCK), rows(DOCK))

    def test_invalid_archive(self):
        group = ARCHIVE["groups"][1]
        for changed in (
            dict(id=15017318), dict(license="changed"), dict(url="changed"),
            dict(rows=group["rows"] * 2), dict(rows=[[35234567, 128876543, 8, 2, -1]]),
        ):
            archive = copy.deepcopy(ARCHIVE)
            archive["groups"][1].update(changed)
            with self.assertRaises(ValueError):
                api["snapshot"](archive, [DOCK])

    def test_checked_in_names(self):
        data = json.loads((ROOT / "data/amenities/regional-dock-names.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(data["rows"]), 900)
        keys = []
        for lat, lon, name, province, district in data["rows"]:
            keys.append((lat, lon))
            self.assertIn(province, api["PROVINCES"].values())
            self.assertRegex(district, "^[가-힣]+$")
            self.assertNotRegex(name, api["ADDRESS"])
            self.assertEqual(api["label"](dict(DOCK, BCYCL_LEND_NM=name))[0], name)
        self.assertEqual(keys, sorted(set(keys)))


if __name__ == "__main__":
    unittest.main()
