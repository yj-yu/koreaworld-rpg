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


if __name__ == "__main__":
    unittest.main()
