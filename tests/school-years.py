"""Offline tests for the education office join and the public column allowlist."""
from pathlib import Path
import json
import sys
import unittest
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
from school_source import FIELDS, TITLE, download, providers
from school_album import group, school

OFFICE = "경상북도교육청 경상북도청도교육지원청"
ROW = dict(CTPV_CD="47", CTPV_NM="경상북도", SGG_CD="900", SGG_NM="청도군",
           CTPV_ED_NM="경상북도교육청", ED_NM="청도교육지원청", CRTR_YMD="2025-11-01",
           CLS_CO_NM="(구)산골초", CLS_CO_YR="1999", SCHL_RK_SE_NM="초등학교")
CITIES = {"경북 청도군", "경북 예천군"}


class SchoolTests(unittest.TestCase):
    def test_provider_and_region(self):
        self.assertIsNone(school(ROW, {"경상북도교육청 경상북도예천교육지원청"}, CITIES))
        self.assertIsNone(school(ROW, {OFFICE}, {"경북 예천군"}))
        alt = dict(ROW, ED_NM="경상북도교육청 경상북도청도교육지원청")
        self.assertEqual(school(ROW, {OFFICE}, CITIES), school(alt, {OFFICE}, CITIES))
        self.assertEqual(school(alt, {OFFICE}, CITIES)[2], "산골초")
        self.assertIsNone(school(dict(ROW, CTPV_CD="48"), {OFFICE}, CITIES))

    def test_no_speculative_dates(self):
        for error in (dict(CLS_CO_YR="2027"), dict(CRTR_YMD="2025-04-31"),
                      dict(SCHL_RK_SE_NM="미분류"), dict(CLS_CO_NM="잘못된<input>")):
            self.assertIsNone(school(ROW | error, {OFFICE}, CITIES))

    def test_disputes_and_duplicates(self):
        later = dict(ROW, CRTR_YMD="2026-01-01")
        rows = group([ROW, later, later], {OFFICE}, CITIES)
        self.assertEqual(rows["경북"]["청도군"], [[1999, "산골초", 0, "2026-01-01"]])
        other = dict(ROW, CLS_CO_YR="1990")
        self.assertFalse(group([ROW, other], {OFFICE}, CITIES))

    def test_require_terms(self):
        def request(path, **params):
            if path == "stdFileList":
                return 'data-public-pk="uddi:11111111-0000-0000-0000-000000000000"'
            return TITLE + " 제공기관 " + OFFICE + " 관리부서명 교육청"
        with self.assertRaisesRegex(ValueError, "reuse terms"):
            providers(request)

    def test_columns(self):
        def read(url):
            if "columList" in url:
                return json.dumps(dict(fileName=TITLE, totalCount=1300,
                                       tableVO=dict(svcTableNm="TEST", colNmList=FIELDS)))
            columns = parse_qs(urlparse(url).query)["colNmList"]
            self.assertEqual(set(columns), set(ROW))
            self.assertFalse(set(columns) & {"PIC_TELNO", "RDNMADR", "LNMADR", "PIC_DEPT_NM"})
            return "[]"
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            download(read)


if __name__ == "__main__":
    unittest.main()
