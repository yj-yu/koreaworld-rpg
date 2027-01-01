import sys
from pathlib import Path
import unittest
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/metro-services'))
from portal import download, rows, TABLES
from importer import aggregate, station


class Services(unittest.TestCase):
    def setUp(self):
        self.base = dict(철도운영기관명='부산교통공사', 선명='1호선', 역명='남산(부산외국대학교)')
        self.wc = dict(self.base, 게이트내외구분='외부', 교통약자구분='교통약자',
                       화장실개수='1', 상세위치='not exported')
        self.guide = dict(self.base, 점자설비구분='점자표시', 점자설비명='엘리베이터')

    def test_branch_and_operator(self):
        self.assertIsNone(station(dict(self.base, 선명='4호선')))
        self.assertIsNone(station(dict(self.base, 철도운영기관명='서울교통공사')))
        self.assertEqual(station(self.base), ('busan-1', '남산'))

    def test_duplicate_reports_change_neither_flags_nor_counts(self):
        result = aggregate(([self.wc] * 3, [self.guide] * 5))
        self.assertEqual(result, [['busan-1', '남산', 2, 1]])

    def test_distinct_sides_and_tactile_equipment(self):
        result = aggregate(([self.wc, dict(self.wc, 게이트내외구분='내부')],
                            [self.guide, dict(self.guide, 점자설비구분='점자블록(타일)')]))
        self.assertEqual(result, [['busan-1', '남산', 10, 33]])

    def test_unknown_values_require_review(self):
        with self.assertRaises(ValueError):
            aggregate(([dict(self.wc, 게이트내외구분='')], []))
        with self.assertRaises(ValueError):
            aggregate(([], [dict(self.guide, 점자설비명='기타')]))

    def test_recheck_rights_before_following_download_button(self):
        title, _ = TABLES[15165846]
        with self.assertRaises(ValueError):
            download(15165846, lambda path: json.dumps(dict(name=title, license=dict(name='changed'))))

    def test_reject_partial_rows(self):
        _, header = TABLES[15166080]
        with self.assertRaises(ValueError):
            list(rows(15166080, (header + '\r\r\n부산교통공사,1호선').encode('cp949')))


if __name__ == '__main__':
    unittest.main()
