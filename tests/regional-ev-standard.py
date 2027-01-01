"""Historical station export tests with synthetic rows only."""
import json
from pathlib import Path
import runpy
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / 'scripts' / 'regional-services'
sys.path.insert(0, str(SCRIPTS))
ev = runpy.run_path(str(SCRIPTS / 'import-ev.py'))


class StandardEV(unittest.TestCase):
    record = {
        '설치시도명': '전라남도', '충전소명': '체육관', '충전소위치상세': '북문 앞',
        '경도': '126.001002123', '위도': '34.900001', '데이터기준일자': '2020-01-01',
        '급속충전가능여부': 'y', '급속충전기대수': '1',
        '완속충전가능여부': 'N', '완속충전기대수': '7', '전화번호': 'PRIVATE'
    }

    def test_exclusions(self):
        clean = ev['clean']
        for field, value in [('설치시도명', '서울특별시'), ('충전소위치상세', 'B1층'),
                             ('충전소명', '가상아파트'), ('위도', '0'), ('경도', ''),
                             ('급속충전가능여부', 'N')]:
            self.assertIsNone(clean({**self.record, field: value}))
        with self.assertRaisesRegex(ValueError, 'survey dates'):
            clean({**self.record, '데이터기준일자': '2026-01-01'})

    def test_export(self):
        source = ev['SOURCE']

        def read(url):
            if url == source.url:
                return '출처표시 (제 1유형)'
            if 'columList.json' in url:
                return json.dumps({
                    'fileName': source.title, 'totalCount': source.minimum,
                    'columList': [{'columNm': key, 'columCode': key} for key in self.record],
                    'tableVO': {'colNmList': list(self.record), 'svcTableNm': 'EV'}
                })
            return json.dumps([self.record] * (source.minimum - 1) +
                              [{**self.record, '데이터기준일자': '2019-01-01', '급속충전기대수': '9'}])

        result = ev['fetch'](read)
        self.assertEqual(result['rows'], [(126.001002, 34.900001, '전남', 2020, 1)])
        self.assertNotIn('PRIVATE', str(result))
        with self.assertRaisesRegex(ValueError, 'KOGL'):
            ev['fetch'](lambda _: 'unknown licence')
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            ev['fetch'](lambda url: '[]' if '/standard.json?' in url else read(url))


if __name__ == '__main__':
    unittest.main()
