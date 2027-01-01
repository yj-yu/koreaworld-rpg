"""Offline controls for the optional sports columns, fee veto and snapshot match."""

import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
import portal_source as portal
from sports import extract, mask


class SportsPortal(unittest.TestCase):
    table = portal.Table(15013117, "전국공공시설개방정보표준데이터", "개방장소명", 1)
    location = {"개방장소명": "호수 운동장", "위도": "37.70", "경도": "128.5",
                "소재지도로명주소": "강원특별자치도", "소재지지번주소": "",
                "데이터기준일자": "2026-09-22", "담당자": "제외"}
    sports = {"개방시설유형구분": "농구장", "유료사용여부": "N", "사용료": "0", "초과사용료": ""}
    snapshot = {"license": portal.LICENSE, "url": table.url,
                "rows": [["호수 운동장", 37.7, 128.5]], "dates": ["2025-01-01", "2026-09-22"]}

    def download(self, changes):
        columns = [*self.location, *self.sports]

        def read(url):
            if url == self.table.terms:
                return portal.LICENSE
            if "/columList.json?" in url:
                return json.dumps({
                    "fileName": self.table.title, "totalCount": len(changes),
                    "columList": [{"columCode": k, "columNm": k} for k in columns],
                    "tableVO": {"colNmList": columns, "svcTableNm": "fixture"},
                })
            return json.dumps([{**self.location, **self.sports, **r} for r in changes])

        return portal.download(self.table, read=read, classify_sports=True)

    def test_paid_or_uncertain_rows_veto_only_their_own_sport(self):
        for conflict in [{"사용료": "1000"}, {"초과사용료": "100"}, {"유료사용여부": "Y"},
                         {"유료사용여부": ""}, {"사용료": None}]:
            entries = self.download([{}, conflict, {"개방시설유형구분": "배드맨턴장"}])
            self.assertNotIn("담당자", entries[0])
            result = extract(self.snapshot, self.table, entries)
            self.assertEqual(result["rows"], [[0, mask("농구+배드민턴"), mask("배드민턴")]])

    def test_reuse_requires_the_same_name_and_pin(self):
        entries = self.download([{}, {"개방장소명": "다른 운동장", "개방시설유형구분": "축구장"},
                                 {"경도": "128.501", "개방시설유형구분": "테니스장"},
                                 {"데이터기준일자": "2024-12-25", "개방시설유형구분": "야구장"}])
        result = extract(self.snapshot, self.table, entries)
        self.assertEqual(result["rows"], [[0, mask("농구"), mask("농구")]])
        self.assertEqual(mask("철거 예정 농구장"), 0)
        self.assertEqual(mask("테이블테니스장"), mask("탁구"))
        with self.assertRaises(ValueError):
            extract({**self.snapshot, "license": ""}, self.table, entries)
        with self.assertRaises(ValueError):
            portal.download(portal.TABLES["library"], read=lambda _: "", classify_sports=True)


if __name__ == "__main__":
    unittest.main()
