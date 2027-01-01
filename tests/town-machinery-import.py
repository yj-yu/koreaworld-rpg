"""Run offline with python -B tests/town-machinery-import.py."""
from datetime import date
import json
from pathlib import Path
import runpy
import sys
import unittest

scripts = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(scripts))
api = runpy.run_path(str(scripts / "import-machinery.py"))
as_of = date(2026, 12, 28)


class MachineryImport(unittest.TestCase):
    def setUp(self):
        self.row = dict(RDNMADR="전남광주통합특별시 강진군 도암면 Sample", LNMADR="",
                        REFERENCE_DATE="2025-12-28", LATITUDE="34.5200012", LONGITUDE="126.721000",
                        OFFICE_PHONE_NUMBER="private", OFFICE_NM="private", TRCTOR_HOLD_CO="3")

    def test_projection_keeps_no_address_contact_or_inventory(self):
        source = api["snapshot"]([self.row], as_of)
        self.assertEqual(source["rows"], [[34.520001, 126.721, "2025-12-28", "전남", "강진군"]])
        self.assertNotIn("private", json.dumps(source))
        self.assertNotIn("Sample", json.dumps(source))
        fallback = dict(self.row, RDNMADR="", LNMADR="강원특별자치도 정선군 화암면")
        self.assertEqual(api["project"](fallback, as_of)[3:], ["강원", "정선군"])

    def test_rejects_old_future_and_incomplete_reports(self):
        for change in [
            dict(REFERENCE_DATE="2025-12-27"), dict(REFERENCE_DATE="2026-12-29"),
            dict(REFERENCE_DATE="2026-02-31"), dict(LATITUDE="nan"),
            dict(LONGITUDE=None), dict(TRCTOR_HOLD_CO="0"), dict(TRCTOR_HOLD_CO="-1"),
            dict(RDNMADR="강진군"), dict(RDNMADR="전라남도 강진군1 길"),
        ]:
            with self.subTest(change=change):
                self.assertIsNone(api["project"](dict(self.row, **change), as_of))

    def test_export_requires_explicit_terms_schema_and_complete_page(self):
        table = api["SOURCE"]
        fields = [*self.row, *api["COUNTS"]]
        header = dict(fileName=table.title, totalCount=table.minimum,
                      columList=[dict(columCode=k) for k in fields],
                      tableVO=dict(colNmList=fields, svcTableNm="fixture"))
        with self.assertRaisesRegex(ValueError, "terms"):
            api["records"](lambda _: "review the licence")

        def read(url):
            if url == table.terms:
                return api["LICENSE"]
            return json.dumps(header if "columList.json" in url else [self.row])

        with self.assertRaisesRegex(ValueError, "Incomplete"):
            api["records"](read)
        header["columList"] = []
        with self.assertRaisesRegex(ValueError, "schema"):
            api["records"](read)


if __name__ == "__main__":
    unittest.main()
