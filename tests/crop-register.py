from runpy import run_path
import unittest

module = run_path("scripts/regional-services/crop-register.py")
district, aggregate = module["district"], module["aggregate"]


class Crops(unittest.TestCase):
    def test_district(self):
        self.assertEqual(district("강원특별자치도 고성군"), "강원 고성군")
        self.assertEqual(district("경상남도 고성군"), "경남 고성군")
        self.assertEqual(district("충청북도 청주시 상당구"), "충북 청주시")
        self.assertEqual(district("전남광주통합특별시 광산구"), "광주 광산구")
        self.assertEqual(district("전남광주통합특별시 장성군"), "전남 장성군")
        self.assertEqual(district("세종특별자치시"), "세종 세종시")
        self.assertIsNone(district("서울특별시 강남구"))
        self.assertIsNone(district("경상북도 ?"))

    def test_aggregate(self):
        rows = [[ident, "경상북도 의성군 상세주소", name, "600", "11"]
                for ident in ("c1","c2","c2","c3") for name in ("복숭아","사과")]
        self.assertEqual(aggregate(rows), (8, [["경북 의성군","복숭아",3], ["경북 의성군","사과",3]]))
        self.assertEqual(aggregate(rows[:6]), (6, []))
        rows[0][2] = "<tag>"
        self.assertEqual(aggregate(rows)[1], [["경북 의성군","사과",3]])
        with self.assertRaises(ValueError):
            aggregate([["bad"]])


if __name__ == "__main__":
    unittest.main()
