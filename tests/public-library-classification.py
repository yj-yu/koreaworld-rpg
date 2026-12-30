"""Offline contract for the public classification join."""

import json
import runpy
from pathlib import Path
import sys
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(SCRIPTS))
module = runpy.run_path(str(SCRIPTS / "import-public-libraries.py"))
classify = module["classify"]
source = module["SOURCE"]
snapshot = json.dumps({"groups": {"library": {
    "url": source.url, "license": module["LICENSE"],
    "rows": [["하늘도서관", 37.123456, 127.111222]],
}}}).encode()
record = dict(name="하늘 도서관", lat=37.123456, lon=127.111222,
              province="경기도", district="양평군", date="2026-03-14",
              unavailable=False, kind="공공도서관")


class LibraryClassification(unittest.TestCase):
    def test_only_public_fields_reach_archive(self):
        rows = classify(snapshot, [dict(record, website="irrelevant")])
        self.assertEqual(rows["rows"], [[0, "경기도", "양평군", "2026-03-14", None, None]])
        self.assertNotIn("irrelevant", json.dumps(rows))

    def test_exclude_ambiguous_and_ineligible_pins(self):
        for change in ({"name": "다른도서관"}, {"lat": None}, {"lon": 127.111223},
                       {"kind": "작은도서관"}, {"kind": "학교도서관"},
                       {"unavailable": True}, {"date": "2024-12-31"},
                       {"district": "양평군 1"}):
            with self.subTest(change=change):
                self.assertEqual(classify(snapshot, [dict(record, **change)])["rows"], [])
        self.assertEqual(classify(snapshot, [record, record])["rows"], [])

    def test_sejong_has_no_county(self):
        row = dict(record, province="세종특별자치시", district="없음")
        self.assertEqual(classify(snapshot, [row])["rows"][0][2], "세종시")

    def test_digest_only_tracks_the_library_pin_sequence(self):
        archive = json.loads(snapshot)
        digest = classify(snapshot, [record])["sha256"]
        archive["groups"]["village"] = {}
        self.assertEqual(classify(json.dumps(archive).encode(), [record])["sha256"], digest)
        pins = archive["groups"]["library"]["rows"]
        pins.append(["숲도서관", 36.0, 127.0])
        before = classify(json.dumps(archive).encode(), [record])["sha256"]
        pins.reverse()
        self.assertNotEqual(classify(json.dumps(archive).encode(), [record])["sha256"], before)

    def test_match_the_portal_importer_at_half_microdegree_boundaries(self):
        # These values round to opposite sides of a tie when scaled first.
        for value in ("127.6497515", "127.4996815", "127.1112225"):
            archive = json.loads(snapshot)
            pin = archive["groups"]["library"]["rows"][0]
            pin[2] = round(float(value), 6)
            exact = dict(record, lon=value)
            body = json.dumps(archive).encode()
            self.assertEqual(classify(body, [exact])["rows"], [[0, "경기도", "양평군", "2026-03-14", None, None]])
            self.assertEqual(classify(body, [exact, record | {"lon": pin[2]}])["rows"], [])
            pin[2] = round(pin[2] + 0.000001, 6)
            self.assertEqual(classify(json.dumps(archive).encode(), [exact])["rows"], [])

    def test_use_the_archived_punctuation(self):
        archive = json.loads(snapshot)
        archive["groups"]["library"]["rows"][0][0] = "하늘,숲도서관"
        body = json.dumps(archive).encode()
        self.assertEqual(len(classify(body, [dict(record, name="하늘\u00b7숲 도서관")])["rows"]), 1)

    def test_reported_inventory_is_not_live_availability(self):
        raw = dict(record, seats="158", books="65281", website="omit", contact="omit")
        result = classify(snapshot, [raw])
        self.assertEqual(result["rows"][0][4:], [158, 65281])
        self.assertNotIn("omit", json.dumps(result))
        for value in [None, "", -1, 0, 3.1, "200석", "99999999"]:
            row = dict(record, seats=value, books=value)
            self.assertEqual(classify(snapshot, [row])["rows"][0][4:], [None, None])

    def test_reject_changed_source(self):
        with self.assertRaises(ValueError):
            classify(snapshot.replace(b"15013109", b"99999999"), [record])


class PohangRecords(unittest.TestCase):
    def setUp(self):
        helper = runpy.run_path(str(SCRIPTS / "review-pohang-library.py"))
        self.review = helper["review"]
        self.rows = [
            {"도서관명": name, "시군구명": "포항시", "제공기관명": "경상북도 포항시",
             "소재지도로명주소": "경상북도 포항시 " + area + " 예시로", "도서관유형": "공공도서관",
             "데이터기준일자": "2026-03-05", "위도": lat, "경도": lon,
             "열람좌석수": seats, "자료수(도서)": books}
            for name, (area, lat, lon, seats, books) in helper["EXPECTED"].items()
        ]
        self.columns = {k: k for k in self.rows[0]}

    def test_check_requires_both_records_exactly_once(self):
        self.review(reversed(self.rows), self.columns)
        for records in (self.rows[1:], self.rows + self.rows[:1]):
            with self.assertRaises(ValueError):
                self.review(records, self.columns)

    def test_recheck_when_address_pin_edition_or_counts_change(self):
        for key, replacement in (("소재지도로명주소", "경상북도 포항시 북구 다른면 예시로"),
                                 ("경도", 129.355121), ("데이터기준일자", "2026-11-11"),
                                 ("자료수(도서)", 27492), ("열람좌석수", 43)):
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.review([{**self.rows[0], key: replacement}, self.rows[1]], self.columns)


class CountyLibraryInventory(unittest.TestCase):
    def test_only_the_two_verified_chilgok_submissions_can_be_combined(self):
        archive = json.loads(snapshot)
        pin = ["칠곡군립도서관", 35.975295, 128.399556]
        archive["groups"]["library"]["rows"] = [pin]
        raw = json.dumps(archive).encode()
        new = dict(record, name=pin[0], province="경상북도", district="칠곡군",
                   lat="35.97529549", lon="128.3995557", date="2026-08-19",
                   seats="582", books="94567")
        old = dict(new, date="2025-09-16")
        for rows in ([old, new], [new, old]):
            self.assertEqual(classify(raw, rows)["rows"],
                             [[0, "경상북도", "칠곡군", "2026-08-19", 582, 94567]])
        for rows in ([old, old], [new, new], [old, new, old]):
            self.assertEqual(classify(raw, rows)["rows"], [])
        for k, v in dict(date="2026-08-20", unavailable=True, seats="583", books="94566",
                         kind="작은도서관", district="다른군", province="경상남도",
                         lon="128.3995558", lat="35.97529548").items():
            with self.subTest(field=k):
                self.assertEqual(classify(raw, [old, {**new, k: v}])["rows"], [])


class CountyLibrarySources(unittest.TestCase):
    def setUp(self):
        self.checks = runpy.run_path(str(SCRIPTS / "review-county-libraries.py"))
        self.rows = []
        for name, (address, lat, lon, dates) in self.checks["EXPECTED"].items():
            for stamp in dates:
                self.rows.append({"도서관명": name, "시군구명": address.split()[0],
                                  "소재지도로명주소": "경상북도 " + address, "도서관유형": "공공도서관",
                                  "데이터기준일자": stamp, "위도": lat, "경도": lon,
                                  "열람좌석수": "582", "자료수(도서)": "94567"})
        self.columns = {key: key for key in self.rows[0]}

    def test_recheck_changed_or_missing_evidence(self):
        review = self.checks["review"]
        review(reversed(self.rows), self.columns)
        for rows in [self.rows[:-1], self.rows + self.rows[:1]]:
            with self.assertRaises(ValueError):
                review(rows, self.columns)
        for key, value in [("소재지도로명주소", "경상북도 칠곡군 북삼읍 인평2길 2"),
                           ("위도", 36.074499), ("데이터기준일자", "2026-11-01")]:
            with self.subTest(field=key), self.assertRaises(ValueError):
                review([{**self.rows[0], key: value}, *self.rows[1:]], self.columns)
        with self.assertRaises(ValueError):
            review([{**row, "열람좌석수": "600"} for row in self.rows], self.columns)


if __name__ == "__main__":
    unittest.main()
