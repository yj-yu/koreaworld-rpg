"""Offline checks for the bike infrastructure import. Run python -B tests/regional-bike-import.py."""

from contextlib import redirect_stdout
import importlib.util
from io import StringIO
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit


script = Path(__file__).resolve().parents[1] / "scripts/regional-amenities/import-bicycles.py"
spec = importlib.util.spec_from_file_location("bicycle_import", script)
bikes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bikes)


def point(**extra):
    return {"LATITUDE": "36.4800001", "LONGITUDE": "127.2890001", "CSTDY_CO": "8",
            "REFERENCE_DATE": "2020-02-29", "INSTT_NM": "세종특별자치시", **extra}


class Records(unittest.TestCase):
    def test_missing_nonfinite_swapped_or_foreign_points_are_skipped(self):
        rows = [point(LATITUDE=v) for v in ("", None, "NaN", "Infinity", 32.99, 39)]
        rows += [point(LONGITUDE=v) for v in ("bad", None, 124, 132, "-Infinity")]
        rows += [point(LATITUDE=127.25, LONGITUDE=36.4), {}]
        self.assertEqual(bikes.extract(rows, "CSTDY_CO"), {})

    def test_seoul_exclusion_uses_each_available_location_field(self):
        rows = [point(**{key: " 서울특별시 "}) for key in ("RDNMADR", "LNMADR", "INSTT_NM")]
        rows.append(point(LATITUDE=37.97, LONGITUDE=124.66, INSTT_NM="인천광역시 옹진군"))
        self.assertEqual(list(bikes.extract(rows, "CSTDY_CO")), [(37970000, 124660000)])

    def test_newest_pin_wins_in_both_orders_without_adding_capacities(self):
        older = point(CSTDY_CO="50", REPAIR_STAND_YN="Y")
        newer = point(LATITUDE=36.4800002, REFERENCE_DATE="2021-05-01", AIR_INJECTOR_YN="y")
        peer = {**newer, "CSTDY_CO": "4", "REPAIR_STAND_YN": "Y"}
        expected = {(36480000, 127289000): ("2021-05-01", 8, 8)}
        for rows in ([older, newer, peer], [peer, newer, older]):
            self.assertEqual(bikes.extract(rows, "CSTDY_CO"), expected)

    def test_flags_keep_unknown_absent_and_present_distinct(self):
        row = point(AWNINGS_YN=" n ", REPAIR_STAND_YN="Y", AIR_INJECTOR_YN="?")
        result = bikes.extract([row], "CSTDY_CO")
        self.assertEqual(next(iter(result.values()))[2], 1 | (2 << 4))

    def test_dates_are_required_even_for_singletons(self):
        for invalid in ("2021-02-29", "", None):
            with self.assertRaisesRegex(ValueError, "reference date"):
                bikes.extract([point(REFERENCE_DATE=invalid)], "CSTDY_CO")

    def test_snapshot_hides_contact_data_and_preserves_unknown_capacity(self):
        pk, title, field, _ = bikes.TABLES[1]
        samples = [point(LONGITUDE=127 + i / 100, PHONE_NUMBER="do not retain", HOLDER_CO=v)
                   for i, v in enumerate([0, "65536", "3.5", "-1", None, " 0065535 "])]
        samples.append(point())  # missing rental count must not fall back to storage spaces
        with patch.object(bikes, "TABLES", [(pk, title, field, 1)]), \
                patch.object(bikes, "pages", return_value=samples), redirect_stdout(StringIO()):
            snapshot = bikes.snapshot()
        group = snapshot["groups"][0]
        self.assertNotIn("do not retain", json.dumps(snapshot))
        self.assertEqual(group["dates"], ["2020-02-29"])
        self.assertEqual([row[2] for row in group["rows"]], [None] * 5 + [65535, None])
        self.assertTrue(all(len(row) == 5 and row[-1] == 0 for row in group["rows"]))


class Downloads(unittest.TestCase):
    def test_unknown_license_or_title_stops_before_any_data_request(self):
        for pk, title, *_ in bikes.TABLES:
            for license_info in (None, {}, "free", {"name": "review required"}):
                schema = {"name": title, "license": {"name": bikes.RIGHTS}}
                bad = {"name": title, "license": license_info}
                replies = [schema, bad] if pk == 15017319 else [bad]
                with patch.object(bikes, "read", side_effect=replies) as read:
                    with self.assertRaisesRegex(ValueError, "Review terms"):
                        list(bikes.pages(pk, title))
                    self.assertEqual(read.call_count, len(replies))
            with patch.object(bikes, "read", return_value={"name": "wrong", "license": {"name": bikes.RIGHTS}}):
                with self.assertRaisesRegex(ValueError, "Review terms"):
                    list(bikes.pages(pk, title))

    def test_complete_page_then_short_last_page(self):
        pk, title, *_ = bikes.TABLES[0]
        meta = {"fileName": title, "totalCount": 10001,
                "tableVO": {"colNmList": ["LATITUDE", "LONGITUDE"], "svcTableNm": "test"}}
        replies = [{"name": title, "license": {"name": bikes.RIGHTS}}, meta,
                   [point()] * 10000, [point(LATITUDE=35)]]
        with patch.object(bikes, "read", side_effect=replies) as read:
            rows = list(bikes.pages(pk, title))
            calls = [parse_qs(urlsplit(c.args[0]).query) for c in read.call_args_list[-2:]]
        self.assertEqual([q["page"] for q in calls], [["1"], ["2"]])
        self.assertEqual(calls[1]["colNmList"], ["LATITUDE", "LONGITUDE"])
        self.assertEqual(len(rows), 10001)
        self.assertEqual(rows[-1]["LATITUDE"], 35)
        with patch.object(bikes, "read", side_effect=replies[:-1] + [[]]):
            with self.assertRaisesRegex(ValueError, "Incomplete"):
                list(bikes.pages(pk, title))

    def test_too_few_unique_sites_stops_before_publishing(self):
        with patch.object(bikes, "pages", return_value=[point()] * 7100):
            with self.assertRaisesRegex(ValueError, "coverage"):
                bikes.snapshot()


if __name__ == "__main__":
    unittest.main()
