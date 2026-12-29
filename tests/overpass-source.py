import importlib.util
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'scripts' / 'regional-services'
sys.path.insert(0, str(ROOT))
SPEC = importlib.util.spec_from_file_location('overpass', ROOT / 'import-overpasses.py')
source = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(source)


class Candidate(unittest.TestCase):
    def setUp(self):
        self.good = ['35.6', '127.6', '35.1', '3.5', '제한없음', '2026-09-02',
                     '전남광주통합특별시 순천시', '', '보행육교']

    def test_no_identifiers(self):
        self.assertEqual(source.candidate(self.good), (127.6, 35.6, 35.1, 3.5, '2026-09-02', '전남|순천시'))

    def test_ward(self):
        row = self.good.copy()
        row[6] = '충청북도 청주시 서원구'
        self.assertEqual(source.candidate(row)[-1], '충북|청주시 서원구')
        row[7] = '충북 청주시 흥덕구'
        self.assertIsNone(source.candidate(row))

    def test_invalid(self):
        for field, value in [
            (0, '130'), (1, 'nan'), (2, '-1'), (2, '0'), (2, '100'),
            (3, '11'), (3, ''), (4, '사용제한'), (5, '2024-10-01'),
            (5, '2026-02-31'), (6, '서울시'), (7, '서을특별시'), (8, '철거 예정'),
        ]:
            row = self.good.copy()
            row[field] = value
            self.assertIsNone(source.candidate(row))


if __name__ == '__main__':
    unittest.main()
