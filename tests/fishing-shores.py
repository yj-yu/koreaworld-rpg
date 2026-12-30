"""Run with python tests/fishing-shores.py when refreshing the MOF releases."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from import_fishing_shores import local, small  # noqa: E402


class FishingShores(unittest.TestCase):
    def setUp(self):
        # Row 1 of 15148635. The header says latitude then longitude.
        self.row = {"소규모항위도": "126.4223", "소규모항경도": "35.3638",
                    "소규모항주소": "",
                    "공간정보": "MULTIPOINT ((902093.410444724 1708106.2494081224))"}

    def test_reversed_labels_match_the_grid(self):
        lon, lat, county = small(self.row)
        self.assertAlmostEqual(lon, 126.4223, 4)
        self.assertAlmostEqual(lat, 35.3638, 4)
        self.assertEqual(county, "")

    def test_reject_changed_headers_and_distant_geometry(self):
        with self.assertRaises(ValueError):
            small(dict(self.row, 소규모항위도="35.3638", 소규모항경도="126.4223"))
        with self.assertRaises(ValueError):
            small(dict(self.row, 소규모항위도="126.425"))
        with self.assertRaises(ValueError):
            small(dict(self.row, 공간정보="MULTIPOINT ((0 0),(1 1))"))

    def test_local_ports_need_a_point_and_keep_only_the_district(self):
        self.assertIsNone(local({"공간정보": ""}))
        self.assertEqual(local({"공간정보": "POINT (128.51153 38.366839)",
                                "항구지번주소": "강원도 고성군 죽왕면 가진리"}),
                         [128.51153, 38.366839, "강원 고성군"])


if __name__ == "__main__":
    unittest.main()
