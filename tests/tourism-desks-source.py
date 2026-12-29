"""Exercise joins without fetching or writing the national source table."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
from desk_services import join, window
from portal_source import TABLES, download


class DeskDetails(unittest.TestCase):
    def setUp(self):
        self.record = dict(date="2025-04-16", province="강원특별자치도", name="군 안내소",
                           lat="37.1234561", lon="128.1234562", languages=["Y", "N", " "],
                           summer=["09:00", "17:30"], winter=["10:00", "16:30"],
                           holidays="연중무휴", phone="private", address="private")
        self.pin = ["군 안내소", 37.123456, 128.123456]

    def test_projection(self):
        self.assertEqual(join([self.record], [self.pin]),
                         [[*self.pin, "2025-04-16", "YN?", [540, 1050], [600, 990], True]])

    def test_conflicting_agencies(self):
        other = dict(self.record, languages=["N", "N", "Y"],
                     holidays="설날", winter=["09:00", "16:30"])
        for records in ([self.record, other], [other, self.record]):
            self.assertEqual(join(records, [self.pin])[0][4:], ["?N?", [540, 1050], None, False])

    def test_latest_match_only(self):
        other = dict(self.record, date="2026-01-29", languages=["N", "Y", "N"])
        for records in ([self.record, other], [other, self.record]):
            self.assertEqual(join(records, [self.pin])[0][3:5], ["2026-01-29", "NYN"])

    def test_matching_requires_both_name_and_coordinates(self):
        for fields in [dict(name="시 안내소"), dict(lat=37.123459), dict(lon=128.123461),
                       dict(province="서울특별시")]:
            with self.assertRaises(ValueError):
                join([dict(self.record, **fields)], [self.pin])

    def test_no_overnight_or_guessed_hours(self):
        for pair in [[None, "16:00"], ["09:60", "16:00"], ["10:00", "10:00"],
                     ["18:00", "06:00"], ["09:00", "24:00"]]:
            self.assertIsNone(window(pair))

    def test_download_flags_are_scoped(self):
        with self.assertRaises(ValueError):
            download(TABLES["forest"], read=lambda url: self.fail(url), classify_desks=True)


if __name__ == "__main__":
    unittest.main()
