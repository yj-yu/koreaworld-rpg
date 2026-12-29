"""The coordinates release must not disclose the facility records."""
import importlib.util
from pathlib import Path
import sys
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts' / 'regional-services'
sys.path.insert(0, str(SCRIPTS))
SPEC = importlib.util.spec_from_file_location('care', SCRIPTS / 'import-care.py')
care = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(care)


class CareSource(unittest.TestCase):
    def setUp(self):
        self.ok = dict(lon='128.1030565', lat='36.529', date='2026-10-30',
                       province='경상북도', name='예천군', contact='excluded')

    def test_no_personal_fields(self):
        latest = care.release([self.ok, dict(self.ok, date='2025-01-01')])
        self.assertEqual(latest, {
            'rows': 2, 'source': 'https://www.data.go.kr/data/15034532/standard.do',
            'points': [[round(float(self.ok['lon']), 6), 36.529, '경북|예천군', '2026-10-30']]
        })

    def test_invalid(self):
        for patch in (dict(lon='nan'), dict(lat='127'), dict(lon=None),
                      dict(date='2024-12-31'), dict(date='2026-02-30'), dict(name=None),
                      dict(province='서울특별시'), dict(name='행정동')):
            self.assertIsNone(care.point({**self.ok, **patch}))

    def test_province(self):
        for name, expected in [('함평군', '전남|함평군'), ('광산구', '광주|광산구')]:
            self.assertEqual(care.point(dict(self.ok, province='전남광주통합특별시', name=name))[2], expected)


if __name__ == '__main__':
    unittest.main()
