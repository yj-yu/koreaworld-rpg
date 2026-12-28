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
    def test_only_classification_reaches_archive(self):
        rows = classify(snapshot, [dict(record, website="irrelevant")])
        self.assertEqual(rows["rows"], [[0, "경기도", "양평군", "2026-03-14"]])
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

    def test_reject_changed_source(self):
        with self.assertRaises(ValueError):
            classify(snapshot.replace(b"15013109", b"99999999"), [record])


if __name__ == "__main__":
    unittest.main()
