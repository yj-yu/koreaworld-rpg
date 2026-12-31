"""Municipal evidence must agree on the registered edition and exact pin."""
from pathlib import Path
import json
import runpy
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts/regional-services"
sys.path.insert(0, str(SCRIPTS))
review = runpy.run_path(str(SCRIPTS / "review-park-pins.py"))["review"]
data = json.loads((SCRIPTS / "park-review.json").read_bytes())
city = {"31170": "울산광역시 동구", "48330": "경상남도 양산시", "47190": "경상북도 구미시"}
source = [{"공원명": name, "위도": lat, "경도": lon, "관리번호": ref, "제공기관명": city[ref[:5]],
           "데이터기준일자": date, "소재지도로명주소": "", "소재지지번주소": city[ref[:5]] + " 예시동",
           "전화번호": "private"}
          for ref, date, name, lat, lon in data]
fields = {key: key for key in source[0]}
archive = [row[2:] for row in data]


class Review(unittest.TestCase):
    def test_no_address_or_contact_retained(self):
        self.assertEqual(review(reversed(source), fields, archive), data)

    def test_repeated_or_missing_id_and_ambiguous_snapshot(self):
        for records in (source[:-1], source + source[:1]):
            with self.assertRaises(ValueError):
                review(records, fields, archive)
        with self.assertRaises(ValueError):
            review(source, fields, archive + archive[:1])

    def test_conflicting_or_stale_evidence(self):
        for key, value in [("위도", 35.3), ("공원명", "동명이원"), ("데이터기준일자", "2025-01-01"),
                           ("소재지도로명주소", "부산광역시 기장군 예시로"), ("소재지지번주소", None),
                           ("제공기관명", "울산광역시")]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                review([{**source[0], key: value}, *source[1:]], fields, archive)


if __name__ == "__main__":
    unittest.main()
