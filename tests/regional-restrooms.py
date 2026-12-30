"""Offline tests. Run python -B tests/regional-restrooms.py."""

import importlib.util
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlsplit


path = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(path))
spec = importlib.util.spec_from_file_location("restrooms", path / "import-restrooms.py")
rest = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rest)


def sample(**fields):
    return {"TOILET_TYPE": "공중화장실", "TOILET_NM": "선착장 공중화장실",
            "RDNMADR": "인천광역시 옹진군", "LNMADR": "", "INSTT_NM": "인천광역시 옹진군",
            "LATITUDE": "37.611231", "LONGITUDE": "125.707756",
            "REFERENCE_DATE": "2019-01-01", **fields}


class RestroomSource(unittest.TestCase):
    def test_block_unverified_terms_before_table_download(self):
        for terms in (None, {}, {"name": "unknown"}, {"name": rest.LICENSE + "?"}):
            read = Mock(return_value=json.dumps({"name": rest.TABLE.title, "license": terms}))
            with self.assertRaisesRegex(ValueError, "terms"):
                list(rest.download(read))
            read.assert_called_once_with(rest.TERMS)

    def test_removed_coordinates_are_not_replaced_with_address_guesses(self):
        header = {"fileName": rest.TABLE.title, "totalCount": 20000,
                  "columList": [{"columCode": k} for k in rest.MIN_DISTRICT_FIELDS - {"LATITUDE"}]}
        read = Mock(side_effect=[json.dumps({"name": rest.TABLE.title, "license": {"name": rest.LICENSE}}),
                                 json.dumps(header)])
        with self.assertRaisesRegex(ValueError, "coordinate"):
            list(rest.download(read))
        self.assertEqual(read.call_count, 2)

    def test_partial_last_page_is_rejected(self):
        table = rest.Table(15012892, rest.TABLE.title, rest.TABLE.name, 1)
        header = {"fileName": rest.TABLE.title, "totalCount": 10002,
                  "columList": [{"columCode": k} for k in rest.MIN_DISTRICT_FIELDS],
                  "tableVO": {"svcTableNm": "test", "colNmList": ["LATITUDE", "LONGITUDE"]}}
        read = Mock(side_effect=[json.dumps({"name": table.title, "license": {"name": rest.LICENSE}}),
                                 json.dumps(header), json.dumps([{}] * 10000), "[{}]"])
        with patch.object(rest, "TABLE", table), self.assertRaisesRegex(ValueError, "Incomplete"):
            list(rest.download(read))
        query = parse_qs(urlsplit(read.call_args.args[0]).query)
        self.assertEqual(query["page"], ["2"])
        self.assertEqual(query["colNmList"], ["LATITUDE", "LONGITUDE"])


class RestroomSelection(unittest.TestCase):
    def test_exclude_seoul_private_mobile_temporary_and_closed_facilities(self):
        for category in ("개방화장실", "간이화장실", "이동화장실", "unknown", None):
            self.assertIsNone(rest.site(sample(TOILET_TYPE=category)))
        for column in ("RDNMADR", "LNMADR", "INSTT_NM"):
            self.assertIsNone(rest.site(sample(**{column: " 서울특별시"})))
        for name in ("터미널(폐쇄)", "이동식 화장실", "마을 화장실 사용 중지", "개인주택", "기타"):
            self.assertIsNone(rest.site(sample(TOILET_NM=name)))

    def test_no_contact_details_in_result(self):
        for name in ("관리사무소 000-0000-0000", "메일 info@example.invalid", "상담 www.example.invalid"):
            self.assertIsNone(rest.site(sample(TOILET_NM=name)))
        table = rest.Table(15012892, rest.TABLE.title, rest.TABLE.name, 1)
        with patch.object(rest, "TABLE", table):
            doc = rest.snapshot([sample(PHONE_NUMBER="excluded", INSTITUTION_NM="excluded")])
        self.assertNotIn("excluded", json.dumps(doc))
        self.assertEqual(doc["rows"], [["선착장 공중화장실", 37.611231, 125.707756]])

    def test_missing_coordinates_and_province_outliers_are_skipped(self):
        for lat, lon in ((None, 125.8), ("NaN", 125.8), (125.7, 37.6), (33.4, 126.5)):
            self.assertIsNone(rest.site(sample(LATITUDE=lat, LONGITUDE=lon)))

    def test_near_duplicates_use_latest_pin_and_keep_other_entrances(self):
        rows = [sample(), sample(TOILET_NM="선착장공중화장실", LATITUDE="37.611232",
                                 REFERENCE_DATE="2020-02-01"), sample(LATITUDE="37.612")]
        count, result = rest.places(rows)
        self.assertEqual(count, 3)
        self.assertEqual([p[2] for p in result], [37.611232, 37.612])
        self.assertEqual(rest.places(reversed(rows)), (count, result))
        self.assertEqual(rest.places([sample(TOILET_NM=f"공원{i}") for i in range(3)])[1], [])

    def test_snapshot_retains_island_and_county_landmarks(self):
        doc = json.loads(rest.OUT.read_text(encoding="utf-8"))
        self.assertEqual(doc["fields"], ["name", "lat", "lon"])
        self.assertEqual(doc["terms"], rest.TERMS)
        self.assertEqual(doc["license"], rest.LICENSE)
        self.assertGreaterEqual(len(doc["rows"]), rest.TABLE.minimum)
        self.assertEqual(sorted(doc["rows"]), doc["rows"])
        names = {name for name, lat, lon in doc["rows"]}
        for name in ("증평군 군립도서관", "순창군공용터미널", "소연평 선착장 공중화장실"):
            self.assertIn(name, names)
        for name in names:
            self.assertNotRegex(name, rest.PRIVATE)
            self.assertNotRegex(name, rest.OMIT)


if __name__ == "__main__":
    unittest.main()
