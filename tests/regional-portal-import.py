"""Offline tests for public exports. Run python -B tests/regional-portal-import.py."""

import importlib.util
import json
from pathlib import Path
import sys
import unittest

MODULES = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(MODULES))
spec = importlib.util.spec_from_file_location("import_portal", MODULES / "import-portal.py")
portal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portal)
import portal_source as src


def place(name, **changes):
    record = {"province": "강원특별자치도", "lat": 37.65, "lon": 128.5,
              "name": name, "date": "2026-10-21"}
    return {**record, **changes}


class RegionalPortalTest(unittest.TestCase):
    def test_province_checks_do_not_drop_remote_islands(self):
        for province, lat, lon in [
            ("인천광역시", 37.97, 124.66), ("제주특별자치도", 33.12, 126.27),
            ("경상북도", 37.49, 130.9), ("전라남도", 34.6, 125.3)
        ]:
            self.assertIsNotNone(portal.validate(place("마을문고", province=province, lat=lat, lon=lon)))
        for invalid in [{"province": "서울특별시"}, {"province": "제주특별자치도"},
                        {"lat": None}, {"lon": "not known"}, {"lon": float("nan")}]:
            self.assertIsNone(portal.validate(place("도서관", **invalid)))

    def test_duplicate_locations_prefer_recent_real_coordinates(self):
        points = portal.clean([
            place("작은 도서관", lat=37.6501, date="2026-11-01"),
            place("작은도서관", lat=37.6502),
            place("작은도서관", lat=37.7),
        ])
        self.assertEqual(sorted(p[2] for p in points), [37.6501, 37.7])

    def test_skip_generic_default_pins_closed_labels_and_personal_details(self):
        records = [place(name) for name in ["문화마을", "숲체험마을", "숲속공방"]]
        self.assertEqual(portal.clean(records), [])
        for name in ["마을문고(휴관)", "휴양림-미 운영", "관광안내소 000-0000-0000", "문고<script>"]:
            self.assertIsNone(portal.validate(place(name)))

    def test_venue_uses_parent_without_releasing_individual_room_or_contact(self):
        table = src.Table(15013117, "전국공공시설개방정보표준데이터", "개방장소명", 1)
        item = {"개방장소명": "산골문화센터", "개방시설명": "산골문화센터 대회의실",
                "사용안내전화번호": "private", "소재지도로명주소": "강원특별자치도 예시로",
                "소재지지번주소": "", "위도": 37.65, "경도": 128.5, "데이터기준일자": "2026-10-21"}
        header = {"fileName": table.title, "totalCount": 1,
                  "tableVO": {"colNmList": [], "svcTableNm": "demo"},
                  "columList": [{"columNm": k, "columCode": k} for k in item]}

        def read(url):
            if url == table.terms:
                return src.LICENSE
            return json.dumps(header if "columList.json" in url else [item])

        self.assertEqual(src.download(table, read), [place("산골문화센터")])
        header["columList"] = header["columList"][1:]
        with self.assertRaisesRegex(ValueError, "Missing portal fields"):
            src.download(table, read)

    def test_public_export_projects_only_the_columns_used_in_bake(self):
        table = src.Table(123, "시장", "시장명", 1)
        fields = ["위도", "경도", "시장명", "소재지도로명주소", "소재지지번주소", "데이터기준일자"]
        header = {"fileName": table.title, "totalCount": 1,
                  "columList": [{"columNm": f, "columCode": f} for f in fields],
                  "tableVO": {"svcTableNm": "test", "colNmList": fields}}
        sample = {"시장명": "농산물시장", "위도": "37.65", "경도": "128.5",
                  "소재지도로명주소": "", "소재지지번주소": "강원특별자치도 임의주소",
                  "대표자명": "excluded", "데이터기준일자": "2026-10-21"}
        rows = [sample]

        def read(url):
            if url == table.terms:
                return src.LICENSE
            if "columList.json" in url:
                return json.dumps(header)
            return json.dumps(rows)

        self.assertEqual(src.download(table, read), [place("농산물시장", lat="37.65", lon="128.5")])
        rows.clear()
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            src.download(table, read)
        with self.assertRaisesRegex(ValueError, "terms"):
            src.download(table, lambda _: "")


if __name__ == "__main__":
    unittest.main()
