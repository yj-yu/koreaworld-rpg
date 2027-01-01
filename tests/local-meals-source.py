"""Offline MOIS parser checks. No download or source file is required."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/local-meals"))
from bake import districts, files, prices
from source import parse


class Menus(unittest.TestCase):
    def test_conditions_and_missing_prices(self):
        self.assertEqual(prices(["기본", "0", "", "", "세트 (2인)", "8400", "세트 (2인)", "8400"]),
                         (("세트 (2인)", 8400),))
        self.assertFalse(prices(["정식", "1", "국수", "6", "돈가스", "8"]))
        self.assertEqual(prices(["꽈배기", "500"]), (("꽈배기", 500),))
        for item in [["식사", ""], ["", "7000"], ["기본", "7,000"], ["기본", "-500"]]:
            with self.assertRaises(ValueError):
                prices(item)

    def test_review_new_sources(self):
        with self.assertRaises(ValueError):
            list(parse(b"new edition"))
        with self.assertRaises(ValueError):
            prices(["010-0000-0000", "8500"])

    def test_distinct_same_name_and_reproducibility(self):
        row = ("경상북도", "울릉군", "한식", "샘플")
        batch = [(*row, ["밥", "5000"]), (*row, ["국", "5000"])]
        result = districts(batch + batch)
        self.assertEqual(len(result[row[:2]]), 2)
        self.assertEqual(dict(files(result)), dict(files(districts(reversed(batch)))))


if __name__ == "__main__":
    unittest.main()
