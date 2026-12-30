from datetime import date
import json
from runpy import run_path
import unittest
import sys
sys.path.insert(0, 'scripts/regional-services')

module = run_path("scripts/regional-services/yard-stock.py")
extract = module["extract"]
source = module["source"]


class Inventory(unittest.TestCase):
    def setUp(self):
        self.row = dict(LATITUDE="36.5", LONGITUDE="128.2", RDNMADR="경상북도 의성군", REFERENCE_DATE="2026-09-01")
        self.row.update(dict.fromkeys(source["COUNTS"], "1"))
        self.row["private"] = "EXCLUDE"
        self.raw = json.dumps(source["snapshot"]([self.row], date(2026, 12, 28))).encode()

    def test_preserve(self):
        self.row.update(TRCTOR_HOLD_CO="0", CULTVT_HOLD_CO="2+18", MANAGE_HOLD_CO="")
        result = extract([self.row], self.raw)
        self.assertEqual(result["counts"][0][:3], [0, "2+18", None])
        self.assertNotIn("EXCLUDE", json.dumps(result))

    def test_moved(self):
        self.row["LONGITUDE"] = "129.4"
        with self.assertRaises(ValueError):
            extract([self.row], self.raw)

    def test_invalid(self):
        for value in ("2+?", "00+10+1", "-2", "10000"):
            self.row["TRCTOR_HOLD_CO"] = value
            with self.assertRaises(ValueError):
                extract([self.row], self.raw)


if __name__ == "__main__":
    unittest.main()
