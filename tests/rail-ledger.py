import json
import sys
from pathlib import Path
from unittest import TestCase, main

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/journey"))
from rail_sources import register, COUNTS
from rail_history import events
from rail_ledger import build, close_to

STATION = ["시골역", 36.0, 129.0, "경북"]
TOTAL = {"역명": "시골", "승차인원": "214", "하차인원": "74", "단위": "명"}
PROFILE = {"역이름": "시골역", "경도좌표": "129.0", "위도좌표": "36.001",
           "역연혁": "1946.10.22 역사 준공 1920.02.29 보통역으로 영업개시 1950.11.17 시골역으로 역명 변경"}


class RailwayTests(TestCase):
    def test_exact_day_and_event(self):
        rows = build([STATION], [TOTAL], [PROFILE])
        self.assertEqual(rows, [["시골역", 214, 74, 19200229, 0, 19461022, 1, 19501117, 2]])
        self.assertEqual(events("1920.02.29 보통역으로 영업개시 " * 2, "시골"), [(19200229, 0)])

    def test_partial_dates_and_unrelated_works(self):
        for entry in ["1938.02.29 영업개시", "1983.08 역사 준공", "2027.01.01 역명변경",
                      "1980.09.01 역 앞 광장 준공", "1912.02.01 근처역 영업개시",
                      "1921.03.12 공사 시작 1921.09 영업개시"]:
            self.assertEqual(events(entry, "시골"), [])

    def test_unmatched_history_does_not_remove_totals(self):
        for other in [dict(PROFILE, 위도좌표="36.005"), dict(PROFILE, 경도좌표=""),
                      dict(PROFILE, 역이름="별도역"), dict(PROFILE, 경도좌표="nan")]:
            self.assertEqual(build([STATION], [TOTAL], [other]), [["시골역", 214, 74]])
        self.assertTrue(close_to(PROFILE, 36, 129))
        self.assertEqual(build([STATION], [TOTAL], [PROFILE, PROFILE]), [["시골역", 214, 74]])

    def test_unambiguous_station_key(self):
        self.assertEqual(build([STATION], [TOTAL, TOTAL], [PROFILE]), [])
        self.assertEqual(build([STATION], [dict(TOTAL, 역명="시골(경기)")], [PROFILE]), [])
        self.assertEqual(build([STATION, STATION], [TOTAL], [PROFILE]), [])
        self.assertEqual(build([[*STATION[:3], ""]], [TOTAL], [PROFILE]), [])
        self.assertEqual(build([[*STATION[:3], "서울 중구"]], [TOTAL], [PROFILE]), [])
        with self.assertRaises(ValueError):
            build([STATION], [dict(TOTAL, 단위="천명")], [])

    def test_fail_closed_on_release_or_license_change(self):
        payload = dict(alternateName=COUNTS[1], encodingFormat="CSV", license={"name": "review"})
        with self.assertRaisesRegex(ValueError, "reuse terms"):
            register(COUNTS, lambda _: json.dumps(payload))


if __name__ == "__main__":
    main()
