from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/waterways"))
from bake import pack
from register import facilities


class Waterways(unittest.TestCase):
    def setUp(self):
        self.codes = {"4678000000": "전라남도 보성군", "4678031025": "전라남도 보성군 예시리"}
        self.record = ["1234567890", "S", "예시 ", "55.90", "0.00", "741.20", "4678031025"]

    def test_preserve_historical_values(self):
        other = ["1234567891", "M", "예시", "11.23", "13.00", "5.80", "4678031025"]
        groups = pack([self.record, other], self.codes)
        self.assertEqual(groups["jn"]["districts"], [["보성군", [
            ["예시", "M", 1123, 1300, 580], ["예시", "S", 5590, 0, 74120],
        ]]])

    def test_reject_bad_records(self):
        with self.assertRaises(ValueError):
            facilities(b"replaced feed")
        with self.assertRaises(ValueError):
            pack([self.record, self.record], self.codes)
        for index, value in [(0, "1"), (1, "X"), (2, ""), (3, "6.300"), (4, "-0.50"),
                             (5, "0.00"), (6, "4678000999")]:
            row = self.record.copy()
            row[index] = value
            with self.assertRaises(ValueError):
                pack([row], self.codes)
        self.codes["4678000000"] = "전라남도 영암군"
        with self.assertRaises(ValueError):
            pack([self.record], self.codes)


if __name__ == "__main__":
    unittest.main()
