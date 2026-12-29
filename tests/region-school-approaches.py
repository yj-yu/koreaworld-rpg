"""Designation and data-minimization checks with synthetic inputs."""
from pathlib import Path
import runpy
import sys
import unittest

scripts = Path(__file__).resolve().parents[1] / 'scripts' / 'regional-services'
sys.path.insert(0, str(scripts))
candidate = runpy.run_path(str(scripts / 'import-school-approaches.py'))['candidate']


class SchoolApproaches(unittest.TestCase):
    def test_designation_must_be_explicit_and_recent(self):
        for flag, day in [('', '2026-01-01'), ('N', '2026-01-01'), ('Y', '2024-12-31')]:
            self.assertIsNone(candidate([flag, day, '35', '126', '전라남도 함평군', '']))

    def test_district_only(self):
        sample = ['Y', '2026-01-01', '35.321', '126.1234561']
        for address, key in [('전남광주통합특별시 함평군 예시길 1', '전남|함평군'),
                             ('세종특별자치시 예시로 2', '세종|세종시'),
                             ('경상북도 봉화군 예시길 3', '경북|봉화군')]:
            self.assertEqual(candidate([*sample, '', address]), (126.123456, 35.321, key, 2026))
        self.assertIsNone(candidate([*sample, '서울특별시 종로구', '']))
        self.assertIsNone(candidate([*sample, '경기도', '']))
        self.assertIsNone(candidate(['Y', '2026-01-01', '0', '126', '경상북도 봉화군', '']))


if __name__ == '__main__':
    unittest.main()
