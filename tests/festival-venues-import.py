"""Offline contract tests. Run python -B tests/festival-venues-import.py."""
from dataclasses import replace
import json
from pathlib import Path
import runpy
import subprocess
import sys
import unicodedata
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(SCRIPTS))
import portal_source

api = runpy.run_path(str(SCRIPTS / "import-festival-venues.py"))
table = replace(api["TABLE"], minimum=1)
review = dict(name="중원체육공원", district="경기 성남시 중원구", x=10765, z=18473, kind="park")
record = dict(
    OPAR="중원 체육공원 일원", LATITUDE="37.4", LONGITUDE="127.1",
    FSTVL_START_DATE="2025-04-11", REFERENCE_DATE="2026-01-01",
    RDNMADR="경기도 성남시 중원구 가상로", FSTVL_CO="private details",
    PHONE_NUMBER="private phone", HOMEPAGE_URL="private URL",
)


def capture(records, entries=(review,), terms=api["LICENSE"], **overrides):
    columns = api["COLUMNS"]
    head = {
        "columList": [{"columNm": k, "columCode": v} for k, v in columns.items()],
        "fileName": table.title, "totalCount": len(records),
        "tableVO": {"colNmList": list(columns.values()), "svcTableNm": "mock"},
        **overrides,
    }

    def read(url):
        if url == table.terms:
            return terms
        if "/download/columList.json?" in url:
            return json.dumps(head)
        if "/download/standard.json?" in url:
            return json.dumps(records)
        raise AssertionError("Unexpected request")

    return api["download"](entries, read, table)


class FestivalImport(unittest.TestCase):
    def test_reviewed_columns_only(self):
        row = {k.lower(): v for k, v in record.items()}
        row["opar"] = unicodedata.normalize("NFD", "중원 체육공원 주변")
        result = capture([row, dict(record, OPAR="다른도시공원")])
        self.assertEqual(result["inputRows"], 2)
        self.assertEqual(result["fields"], [
            "province", "district", "name", "lat", "lon", "start", "reference", "kind",
        ])
        self.assertEqual(result["rows"], [[
            "경기도", "경기 성남시 중원구", "중원체육공원", 37.4, 127.1,
            "2025-04-11", "2026-01-01", "park",
        ]])
        self.assertNotIn("private", json.dumps(result))
        self.assertNotIn("가상로", json.dumps(result, ensure_ascii=False))

    def test_fallback_and_latest_occurrence(self):
        later = dict(record, FSTVL_START_DATE="2026-06-01", RDNMADR="", LNMADR=record["RDNMADR"])
        result = capture([later, record])
        self.assertEqual(result, capture([record, later]))
        self.assertEqual(result["rows"][0][5], "2026-06-01")

    def test_drift_requires_review(self):
        for changed in (
            dict(LATITUDE="NaN"), dict(LONGITUDE=127.1001), dict(OPAR="중원공원"),
            dict(RDNMADR="경기도 성남시 분당구"), dict(RDNMADR="경기도 수원시"),
            dict(RDNMADR="경상남도 성남시"), dict(RDNMADR="서울특별시 중원구"),
            dict(REFERENCE_DATE="2026-02-29"), dict(FSTVL_START_DATE="2022-05-01"),
        ):
            with self.subTest(changed=changed), self.assertRaisesRegex(ValueError, "unmatched"):
                capture([dict(record, **changed)])

    def test_exclude_nonvenues(self):
        for label in ("12345678공원", "전화문의체육관", "온라인미술관", "마을 일원", "휴관박물관"):
            self.assertIsNone(api["project"](dict(record, OPAR=label)))

    def test_bad_reviews(self):
        for entries in ([], [review, review], [dict(review, x=True)], [dict(review, kind="market")]):
            with self.subTest(entries=entries), self.assertRaises(ValueError):
                capture([record], entries)

    def test_bad_export(self):
        for kwargs in (
            dict(terms="changed"), dict(columList=[]), dict(fileName="other"),
            dict(totalCount=0), dict(totalCount=50001), dict(totalCount=2),
        ):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                capture([record], **kwargs)

    def test_projection_matches_game(self):
        points = [(37.4, 127.1), (38.376322739, 128.4650421201), (34.626, 126.773)]
        root = Path(portal_source.__file__).resolve().parents[2]
        script = """
            import {xz} from './scripts/lib/korea-cells.mjs';
            const points = JSON.parse(process.argv[1]);
            console.log(JSON.stringify(points.map(([a,b]) => xz(b,a).map(Math.round))));
        """
        expected = json.loads(subprocess.check_output(
            ["node", "--input-type=module", "-e", script, json.dumps(points)], cwd=root,
        ))
        for (lat, lon), pair in zip(points, expected, strict=True):
            key, _, _ = api["project"](dict(record, LATITUDE=lat, LONGITUDE=lon))
            self.assertEqual(list(key[1:]), pair)


if __name__ == "__main__":
    unittest.main()
