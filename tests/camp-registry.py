"""Small synthetic records exercise the public-data join without network access."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'camping'))
from registry import EXTRAS, join, same_address, street


class Registry(unittest.TestCase):
    def setUp(self):
        self.survey = {
            '시설명': '예시 야영장', '시도_명칭': '강원도', '시군구_명칭': '고성군',
            '도로명주소': '강원도 고성군 예시길 81-2', '지번주소': '',
            '경도': '128.47', '위도': '38.33', '카테고리3': '글램핑,일반야영장',
            '봄_운영_여부': 'Y', '여름_운영_여부': 'N', '가을_운영_여부': 'Y', '겨울_운영_여부': 'Y',
            **{'부대시설_' + facility: 'N' for facility in EXTRAS}, '부대시설_놀이터': 'Y',
        }
        self.register = {
            '야영장명': '예시야영장', '도': '강원특별자치도', '시군구': '고성군',
            '주소': '강원특별자치도 고성군 예시길 81-2 (가상리)', '운영자': '비공개',
        }

    def test_projection(self):
        self.assertEqual(list(join([self.survey], [self.register])), [
            ['강원', '고성군', '예시 야영장', 128.47, 38.33, 13, 5, 8]])

    def test_ambiguous_name(self):
        for a, b in [(1, 2), (2, 1), (2, 2)]:
            self.assertFalse(list(join([self.survey] * a, [self.register] * b)))

    def test_mismatched_province_or_district(self):
        for patch in [{'도': '경상남도'}, {'시군구': '양양군'}]:
            self.assertFalse(list(join([self.survey], [self.register | patch])))

    def test_road_and_building_numbers(self):
        for address in ['', '예시길 81', '예시길 81-21', '예시길 81-2가', '새예시길 81-2']:
            self.assertFalse(same_address(address, self.survey))
        self.assertIsNone(street('예시길 81-2 다른길 12'))

    def test_unknown_season_is_not_yes(self):
        with self.assertRaises(ValueError):
            list(join([self.survey | {'봄_운영_여부': '?'}], [self.register]))


if __name__ == '__main__':
    unittest.main()
