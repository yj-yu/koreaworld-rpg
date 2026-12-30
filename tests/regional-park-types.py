"""Run without a network or raw portal files."""

import runpy
from pathlib import Path
import sys
import unittest

folder = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(folder))
parser = runpy.run_path(str(folder / "import-park-types.py"))
park = ["가온공원", 37.13579, 127.23789]
source = dict(url=parser["PUBLIC"].url, license=parser["LICENSE"], rows=[park])
record = [*park, "근린공원", "2026-07-12"]


class ParkTypes(unittest.TestCase):
    def test_projection(self):
        output = parser["project"](source, [record])
        self.assertEqual(output["rows"], [[0, 0, "2026-07-12"]])
        self.assertEqual(output["fields"], ["park", "type", "date"])

    def test_reject_ambiguous_or_unmatched(self):
        for candidates in [[record] * 2, [[*park, "어린이공원", record[-1]]],
                           [[*record[:-1], "2024-12-31"]], [["다른 공원", *record[1:]]],
                           [[park[0], None, *record[2:]]], [[park[0], 37.135799, *record[2:]]]]:
            with self.subTest(rows=candidates):
                self.assertEqual(parser["project"](source, candidates)["rows"], [])

    def test_licence_change_stops_refresh(self):
        with self.assertRaises(ValueError):
            list(parser["records"](lambda _: "changed terms"))
        with self.assertRaises(ValueError):
            parser["project"](dict(source, license="changed"), [record])


if __name__ == "__main__":
    unittest.main()
