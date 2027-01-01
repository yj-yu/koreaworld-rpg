"""File export eligibility and privacy checks. No network access."""

from pathlib import Path
import runpy
import sys
import unittest

root = Path(__file__).resolve().parents[1] / "scripts/regional-services"
sys.path.insert(0, str(root))
source = runpy.run_path(str(root / "village-halls.py"))


class Halls(unittest.TestCase):
    sample = {
        "시설명": "솔나무마을회관", "시설유형": "마을회관", "영업상태명": "영업",
        "위도": "36.123456", "경도": "126.425689", "건립일자": "1996-05-10",
        "데이터기준일자": "2026-05-04", "소재지도로명주소": "충청남도 예시군 가상로 50",
        "소재지지번주소": "", "전화번호": "discard", "관리기관명": "discard",
    }

    def result(self, **changes):
        record = dict(self.sample, **changes)
        return source["select"](record, {k: k for k in record})

    def test_only_public_fields(self):
        self.assertEqual(self.result(), ["솔나무마을회관", "충남", 36123456, 126425689, 0, 1996, "2026-05-04"])
        item = self.result(시설유형="마을회관및경로당", 소재지도로명주소="", 소재지지번주소="충청남도 예시군")
        self.assertEqual(item[4], 1)

    def test_rejections(self):
        for new, reason in [
            (dict(시설명="가상경로당"), "label"), (dict(시설유형="경로당"), "kind"),
            (dict(영업상태명="휴업"), "inactive"), (dict(영업상태명="폐업"), "inactive"),
            (dict(시설명="농장01012345678회관"), "label"), (dict(시설명="<예시>마을회관"), "label"),
            (dict(소재지도로명주소="서울특별시 예시구"), "region"), (dict(데이터기준일자="2026-02-30"), "date"),
            (dict(위도="nan"), "position"), (dict(경도="37"), "position"), (dict(위도=None), "position"),
        ]:
            self.assertEqual(self.result(**new), reason)

    def test_year_is_optional(self):
        for raw in ("", "1000-01-01", "1900-01-01", "2019-02-29", "2026-12-31"):
            self.assertEqual(self.result(건립일자=raw)[5], 0)

    def test_restricted_or_unknown_terms_stop_before_download(self):
        with self.assertRaisesRegex(ValueError, "licence"):
            source["snapshot"](lambda url: "{}")


if __name__ == "__main__":
    unittest.main()
