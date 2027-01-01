import importlib.util
from pathlib import Path
import sys
import unittest

MODULES = Path(__file__).resolve().parents[1] / 'scripts' / 'regional-services'
sys.path.insert(0, str(MODULES))
SPEC = importlib.util.spec_from_file_location('crosswalks', MODULES / 'import-crosswalks.py')
survey = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(survey)


class CrossingSurvey(unittest.TestCase):
    def setUp(self):
        self.row = ['전북특별자치도', '진안군', '01', '35.8', '127.44', '2', '4',
                    '7', 'N', 'N', 'N', 'N', '2026-08-07']

    def test_schema(self):
        result = survey.select([self.row])
        self.assertEqual(result, [[127.44, 35.8, '전북|진안군', 2, 4., 7., 'N', '2026-08-07']])
        self.assertNotIn('PHONE_NUMBER', survey.FIELDS)
        self.assertEqual(survey.area('전남광주통합특별시', '동구'), '광주|동구')
        self.assertEqual(survey.area('전남광주통합특별시', '보성군'), '전남|보성군')

    def test_conflicting_point(self):
        other = self.row.copy()
        other[2] = '04'
        self.assertFalse(survey.select([self.row, other]))
        other[4] = '127.44000002'
        self.assertFalse(survey.select([other, self.row]))

    def test_rejections(self):
        for k, v in [(0, '서울특별시'), (2, '02'), (2, '03'), (2, '4'), (3, 'nan'), (4, ''),
                     (5, '1.5'), (6, '22'), (7, '74'), (8, 'unknown'), (9, 'Y'), (10, 'Y'),
                     (11, 'Y'), (12, '2024-10-05'), (12, '2026-02-30')]:
            row = self.row.copy()
            row[k] = v
            self.assertFalse(survey.select([row]))


if __name__ == '__main__':
    unittest.main()
