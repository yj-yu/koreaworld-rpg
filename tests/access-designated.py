"""Offline fixtures for the supplementary MOIS importer. python -B tests/access-designated.py"""
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
spec = spec_from_file_location("designated", ROOT / "scripts/regional-access/import-designated.py")
module = module_from_spec(spec)
spec.loader.exec_module(module)


def record(**changes):
    return {
        "TOILET_TYPE": "개방화장실",
        "OPEN_TIME": "09:00~17:00",
        "TOILET_NM": "푸른공원",
        "REFERENCE_DATE": "2019-04-01",
        "LATITUDE": "37.20",
        "LONGITUDE": "128.30",
        "RDNMADR": "강원도 평창군 가상로 77",
        "PHONE_NUMBER": "010-1234-5678",
        **changes,
    }


class DesignatedTests(unittest.TestCase):
    def test_hours_filter(self):
        for field in ["연중무휴", "상시", "00:00~24:00", "8~18", "09:00 - 15:30"]:
            self.assertTrue(module.listed_interval(field))
        for field in [None, ":~:", "24:00~25:00", "고객만", "09:00~09:00",
                      "09:00~18:00 회원 전용", "09:00~24:01", "사전 문의"]:
            self.assertFalse(module.listed_interval(field))

    def test_no_private_or_temporary_sites(self):
        for name in ["휴업 중", "1단지 입주민 전용", "담당자 010-1234-5678", "회원전용",
                     "어린이집", "푸른초등학교", "임시 화장실", "폐쇄", "개인주택"]:
            self.assertIsNone(module.candidate(record(TOILET_NM=name)), name)
        for kind in ["공중화장실", "간이화장실", "이동화장실", None]:
            self.assertIsNone(module.candidate(record(TOILET_TYPE=kind)))

    def test_metadata_only(self):
        accepted = module.reduce_rows([record()])
        self.assertEqual(accepted, {"gw": [["평창군", "푸른공원", 37.2, 128.3, "2019-04-01"]]})
        text = module.encode(accepted)
        for private in ["가상로", "010-1234", "09:00", "PHONE_NUMBER"]:
            self.assertNotIn(private, text)
        self.assertEqual(json.loads(text)["groups"], accepted)

    def test_geometry_and_window(self):
        for item in [record(LATITUDE="128.3"), record(LATITUDE=""), record(LONGITUDE="125"),
                     record(REFERENCE_DATE="2020-06-03"), record(REFERENCE_DATE="2016-12-31"),
                     record(RDNMADR="서울특별시 종로구"), record(RDNMADR="강원도")]:
            self.assertIsNone(module.candidate(item))
        self.assertEqual(module.reduce_rows([record(), record(TOILET_NM="다른센터")]), {})
        latest = record(REFERENCE_DATE="2020-06-02")
        self.assertEqual(module.reduce_rows([record(), latest]), module.reduce_rows([latest]))

    def test_snapshot_columns(self):
        data = json.loads(module.OUT.read_text(encoding="utf8"))
        self.assertEqual(set(data["groups"]), set(module.PROVINCES.values()))
        for province, rows in data["groups"].items():
            for district, name, lat, lon, issued in rows:
                self.assertTrue(district.endswith(("군", "시")))
                self.assertLessEqual(module.WINDOW[0], issued)
                self.assertLessEqual(issued, module.WINDOW[1])
                self.assertIsNone(module.registry.PRIVATE.search(name))
                self.assertIsNone(module.RESTRICTED.search(name.replace(" ", "")))


if __name__ == "__main__":
    unittest.main()
