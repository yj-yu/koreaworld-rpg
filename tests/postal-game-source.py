"""Synthetic fixtures. No postal address or telephone value should be exported."""
import csv
from hashlib import sha256
from io import StringIO
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/postal-game"))
import source
from bake import pages


class Postcodes(unittest.TestCase):
    def test_skip_unavailable_offices(self):
        out = StringIO()
        data = csv.writer(out)
        data.writerow(source.FIELDS)
        for area, branch in [
            ("경상남도 남해군", "남쪽우체국"), ("(운영중지) 경상남도 남해군", "중단우체국"),
            ("경상남도 남해군", "군사우편출장소"), ("경상남도 남해군", "남쪽우편집중국"),
            ("서울특별시 서초구", "서울우체국"), ("경상남도 남해군", "해변우편취급국"),
        ]:
            data.writerow(["", "총괄국", branch, "00123", area+" 임의주소", "연락처"])
        raw = out.getvalue().encode("utf-8-sig")
        with self.assertRaises(ValueError):
            list(source.records(raw))
        with patch.object(source, "SHA", sha256(raw).hexdigest()):
            self.assertEqual(list(source.records(raw)), [
                ("경남", "남해군", "남쪽우체국", "00123"),
                ("경남", "남해군", "해변우편취급국", "00123"),
            ])

    def test_same_district_name_does_not_cross_province(self):
        towns = [("강원","고성군","간성읍")]
        rows = [("경남","고성군","A","00001"), ("강원","고성군","B","11111")]
        with self.assertRaises(ValueError):
            pages(rows, towns)
        rows.append(("강원","고성군","C","22222"))
        self.assertEqual(pages(rows, towns)["gw"]["groups"], [["고성군", [("B","11111"),("C","22222")]]])


if __name__ == "__main__":
    unittest.main()
