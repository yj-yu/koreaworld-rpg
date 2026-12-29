"""Offline checks for the urban park register projection."""

import sys
import unittest
from pathlib import Path
from runpy import run_path

sources = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(sources))
parks = run_path(str(sources / "park-types.py"))
group = dict(url=parks["TABLE"].url, license=parks["LICENSE"], dates=["2024-01-01", "2026-10-01"],
             rows=[["샛별", 37.3, 128.4], ["샛별", 37.4, 128.4], ["솔밭공원", 37.5, 128.4]])


def row(kind, **fields):
    entry = dict(name="샛별", type=kind, province="강원특별자치도", lat="37.3", lon="128.4", date="2025-04-01")
    entry.update(fields)
    return entry


class UrbanParkTypes(unittest.TestCase):
    def test_names_do_not_substitute_for_a_coordinate_match(self):
        result = parks["classify"](group, [row("근린공원", lat="37.30000001"), row("체육공원", lat="37.400001")])
        self.assertEqual(result["codes"], "200")

    def test_shared_location_conflicts_and_unknown_types_remain_unclassified(self):
        result = parks["classify"](group, [row("어린이공원"), row("소공원"), row("기타", lat="37.4"),
                                            row("문화공원수변공원", name="솔밭공원", lat="37.5")])
        self.assertEqual(result["codes"], "000")

    def test_repeated_matching_records_are_idempotent(self):
        record = row("수변공원", name="솔밭공원", lat="37.5")
        self.assertEqual(parks["classify"](group, [record, record])["codes"], "005")

    def test_unknown_license_or_new_snapshot_needs_review(self):
        with self.assertRaises(ValueError):
            parks["classify"]({**group, "license": ""}, [])
        with self.assertRaises(ValueError):
            parks["classify"](group, [row("근린공원", date="2026-11-01")])


if __name__ == "__main__":
    unittest.main()
