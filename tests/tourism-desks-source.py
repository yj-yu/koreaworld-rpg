"""Exercise joins without fetching or writing the national source table."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
from desk_support import road, support, select
from desk_services import join, window
from portal_source import TABLES, download


class DeskDetails(unittest.TestCase):
    def setUp(self):
        self.record = dict(date="2025-04-16", province="강원특별자치도", name="군 안내소",
                           lat="37.1234561", lon="128.1234562", languages=["Y", "N", " "],
                           summer=["09:00", "17:30"], winter=["10:00", "16:30"],
                           holidays="연중무휴", phone="private", address="private")
        self.pin = ["군 안내소", 37.123456, 128.123456]

    def test_projection(self):
        self.assertEqual(join([self.record], [self.pin]),
                         [[*self.pin, "2025-04-16", "YN?", [540, 1050], [600, 990], True]])

    def test_conflicting_agencies(self):
        other = dict(self.record, languages=["N", "N", "Y"],
                     holidays="설날", winter=["09:00", "16:30"])
        for records in ([self.record, other], [other, self.record]):
            self.assertEqual(join(records, [self.pin])[0][4:], ["?N?", [540, 1050], None, False])

    def test_latest_match_only(self):
        other = dict(self.record, date="2026-01-29", languages=["N", "Y", "N"])
        for records in ([self.record, other], [other, self.record]):
            self.assertEqual(join(records, [self.pin])[0][3:5], ["2026-01-29", "NYN"])

    def test_matching_requires_both_name_and_coordinates(self):
        for fields in [dict(name="시 안내소"), dict(lat=37.123459), dict(lon=128.123461),
                       dict(province="서울특별시")]:
            with self.assertRaises(ValueError):
                join([dict(self.record, **fields)], [self.pin])

    def test_no_overnight_or_guessed_hours(self):
        for pair in [[None, "16:00"], ["09:60", "16:00"], ["10:00", "10:00"],
                     ["18:00", "06:00"], ["09:00", "24:00"]]:
            self.assertIsNone(window(pair))

    def test_download_flags_are_scoped(self):
        with self.assertRaises(ValueError):
            download(TABLES["forest"], read=lambda url: self.fail(url), classify_desks=True)


class DeskSupport(unittest.TestCase):
    def test_positive_only(self):
        for raw in ("휠체어보관함", "휠체어", "휠체어바퀴충전", "유실물보관", "폐쇄+휠체어대여",
                    "유모차대여불가", "휴대폰충전없음", "전기차충전소", "유모차보관", "휠체어 이용 가능", "관광통역"):
            self.assertEqual(support(raw), 0, raw)
        self.assertEqual(support("휠체어 대여+유모차대여"), 3)
        self.assertEqual(support("휠체어, 유모차 대여"), 2)
        self.assertEqual(support("전동휠체어충전"), 8)
        self.assertEqual(support("관광통역(예약)"), 8192)

    def test_address(self):
        town = "충남|홍성군|서부면"
        self.assertEqual(road(town, "충청남도 홍성군 서부면 남당항로213번길 1-1"), "서부면 남당항로213번길 1-1")
        for text in ["전북특별자치도 홍성군 서부면 남당항로 1", "충청남도 홍성군 홍성읍 남당항로 1",
                     "충청남도 예산군 서부면 남당항로 1", "충청남도 홍성군 서부면 장항리 11",
                     "충청남도 홍성군 서부면 남당항로 1,2", "충청남도 홍성군 서부면 남당항로 1 별관 203호"]:
            self.assertFalse(road(town, text), text)

    def test_identity_and_ambiguity(self):
        row = [0, "군 안내소", 36123456, 126765432, "2025-06-13"]
        register = dict(rows=[row], towns=["충남|홍성군|서부면"], districts=["충남 홍성군"])
        raw = dict(관광안내소명="군안내소", 위도="36.123456", 경도="126.765432", 데이터기준일자=row[4],
                   시도명="충청남도", 시군구명="홍성군", 부가서비스정보="수유실", 소재지도로명주소="충남 홍성군 서부면 남당항로 1")
        self.assertEqual(list(select(register, [raw])), [[*row[1:], "서부면 남당항로 1", 4]])
        self.assertFalse(list(select(register, [raw, raw])))
        for change in [dict(위도="36.123457"), dict(시군구명="예산군"), dict(데이터기준일자="2026-06-13")]:
            self.assertFalse(list(select(register, [dict(raw, **change)])))
        # East and west counters share coordinates and a survey day.
        west = dict(raw, 관광안내소명="군안내소(서편)")
        self.assertFalse(list(select(register, [raw, west])))
        prior = dict(west, 데이터기준일자="2025-05-15")
        self.assertEqual(len(list(select(register, [raw, prior]))), 1)
        register["rows"].append([0, "다른 안내소", row[2] + 400, *row[3:]])
        register["towns"] *= 2
        other = dict(raw, 관광안내소명="다른 안내소", 위도="36.123856")
        self.assertFalse(list(select(register, [raw, other])))
        # Do not transfer equipment between distinct pins in one building.
        first = dict(raw, 소재지도로명주소="충남 홍성군 서부면 문화의거리 28")
        second = dict(other, 소재지도로명주소="충청남도 홍성군 서부면 문화의거리28 (안내소)")
        self.assertEqual(len(list(select(register, [first]))), 1)
        self.assertFalse(list(select(register, [first, second])))


if __name__ == "__main__":
    unittest.main()
