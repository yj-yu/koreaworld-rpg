"""Offline checks for the national local heritage importer."""
import json
import unittest

import register


class RegisterTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(향토유산명="서원", 향토유산구분="유형문화유산",
                        조성시대="조선 시대", 지정일자="2020-06-12",
                        데이터기준일자="2025-05-01", 위도="35.5", 경도="128",
                        소재지지번주소="경상남도 합천군 가야면 임의리 123-4",
                        소재지도로명주소="", 소유자명="개인", 전화번호="000-0000-0000")

    def test_only_district_tokens_and_public_metadata_survive(self):
        self.assertEqual(register.project(self.row), [
            35.5, 128.0, [["경상남도", "합천군", "가야면"]], "서원", 0, 5,
            "2020-06-12", "2025-05-01"])

    def test_no_inference_from_title_or_modern_designation(self):
        for era in ["", "불명", "고려 말 조선 초", "1900년경"]:
            result = register.project(dict(self.row, 향토유산명="조선 서원", 조성시대=era))
            self.assertEqual(result[5], 0)

    def test_questionable_records_are_dropped(self):
        for key, value in [("위도", "nan"), ("경도", "0"), ("위도", "128"),
                           ("데이터기준일자", "2021-03-01"), ("지정일자", "2025-05-02"),
                           ("지정일자", "2001-02-29"), ("소재지지번주소", ""),
                           ("향토유산명", "시설 010-1234-5678"), ("향토유산명", "해제 유적"),
                           ("향토유산명", "<태그>"), ("향토유산구분", "미지정")]:
            with self.subTest(key=key, value=value):
                self.assertIsNone(register.project({**self.row, key: value}))

    def test_unknown_license_stops_before_download(self):
        with self.assertRaisesRegex(ValueError, "license"):
            list(register.harvest(lambda _: "이용허락범위 확인 필요"))

    def test_schema_drift_and_truncated_response(self):
        header = dict(fileName=register.TITLE, totalCount="4000", columList=[],
                      tableVO=dict(colNmList=["col"], svcTableNm="table"))

        def read(url):
            if "fileData.do" in url:
                return "이용허락범위 제한 없음"
            if "columList.json" in url:
                return json.dumps(header)
            return "[]"

        with self.assertRaisesRegex(ValueError, "schema"):
            list(register.harvest(read))
        header["columList"] = [dict(columNm=k, columCode=k) for k in register.FIELDS]
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            list(register.harvest(read))


if __name__ == "__main__":
    unittest.main()
