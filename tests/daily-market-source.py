"""Check permanent market criteria without downloading any register rows."""

from pathlib import Path
import runpy
import sys
import unittest

root = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(root))
source = runpy.run_path(str(root / "daily-markets.py"))
extract = source["extract"]


class MarketGoods(unittest.TestCase):
    snapshot = {
        "rows": [["강변시장", 36.1, 127.4], ["남문시장", 36.3, 127.2]],
        "license": source["LICENSE"], "url": source["TABLE"].url,
        "dates": ["2026-11-09", "2026-11-09"],
    }
    row = dict(name="강변시장", lat=36.1, lon=127.4, province="충청남도",
               date="2026-11-09", type="상설장", cycle="매일", goods="농산물+수산물")
    other = dict(row, name="남문시장", lat=36.3, lon=127.2, goods="축산물")

    def test_other_tables_do_not_request_market_fields(self):
        with self.assertRaisesRegex(ValueError, "traditional market"):
            source["download"](source["TABLES"]["library"], self.fail, classify_markets=True)

    def test_require_both_type_and_cycle(self):
        for change in [dict(type="상설장+5일장"), dict(cycle="1일+6일"), dict(cycle=""),
                       dict(type="5일장", cycle="3일장+8일"), dict(lat=36.2), dict(name="다른시장")]:
            data = extract(self.snapshot, [dict(self.row, **change), self.other])
            self.assertEqual(data["rows"], [[1, 2]])

    def test_reject_ambiguous_pin_or_taxonomy(self):
        self.assertEqual(extract(self.snapshot, [self.row, self.row])["rows"], [[0, 5]])
        for change in [dict(goods="농산물"), dict(type="상설장+3일장")]:
            data = extract(self.snapshot, [self.row, self.other, dict(self.row, **change)])
            self.assertEqual(data["rows"], [[1, 2]])
        for change in [dict(date="2025-11-01"), dict(goods="새 분류")]:
            with self.assertRaises(ValueError):
                extract(self.snapshot, [dict(self.row, **change)])
        with self.assertRaises(ValueError):
            extract(dict(self.snapshot, license="검토 필요"), [self.row])


if __name__ == "__main__":
    unittest.main()
