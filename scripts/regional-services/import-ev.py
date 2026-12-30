"""Fetch the historical nationwide charging-point standard export.

Keep only location, year, a capacity class and province for cross-checking.
No station names, private addresses, operator details or phone numbers.
"""
import argparse
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from portal_source import ROOT, Table, get

SOURCE = Table(15013115, '전국전기차충전소표준데이터', '충전소명', 5000)
DEST = Path(__file__).resolve().parents[2] / 'data' / 'places' / 'ev-standard.json'
EXCLUDE = re.compile('지하|아파트|공동주택|주거|입주|사택|오피스텔|빌라|연립|차고지|전용|사유지|관계자|직원|영내|지상[2-9]|[2-9]층|B[1-9]|APT', re.I)
PROVINCES = {
    '강원도': '강원', '경기도': '경기', '충청북도': '충북', '충청남도': '충남',
    '전라북도': '전북', '전라남도': '전남', '경상북도': '경북', '경상남도': '경남',
    '제주특별자치도': '제주', '세종특별자치시': '세종', '부산광역시': '부산',
    '대구광역시': '대구', '인천광역시': '인천', '광주광역시': '광주',
    '대전광역시': '대전', '울산광역시': '울산'
}


def clean(row):
    province = PROVINCES.get(row['설치시도명'])
    text = row['충전소명'] + ' ' + row['충전소위치상세']
    if not province or EXCLUDE.search(text):
        return
    year = date.fromisoformat(row['데이터기준일자']).year
    if not 2015 <= year <= 2020:
        raise ValueError('Review survey dates')
    if not row['경도'] or not row['위도']:
        return
    lon, lat = (round(float(row[key]), 6) for key in ('경도', '위도'))
    if not (124.5 <= lon <= 132 and 33 <= lat <= 38.7):
        return
    capacity = sum(int(row[key + '충전기대수'] or 0)
                   for key in ['완속', '급속'] if row[key + '충전가능여부'].upper() == 'Y')
    if capacity > 0:
        return (lon, lat, province, year, min(4, capacity))


def fetch(read=get):
    if '출처표시 (제 1유형)' not in read(SOURCE.url):
        raise ValueError('Review KOGL attribution terms')
    header = json.loads(read(f'{ROOT}/download/columList.json?pk={SOURCE.pk}&ext=JSON'))
    total = int(header['totalCount'])
    if header['fileName'] != SOURCE.title or not SOURCE.minimum <= total <= 10000:
        raise ValueError('Review standard data release')
    codes = {c['columNm']: c['columCode'] for c in header['columList']}
    fields = ['설치시도명', '충전소명', '충전소위치상세', '데이터기준일자', '경도', '위도',
              '완속충전가능여부', '급속충전가능여부', '완속충전기대수', '급속충전기대수']
    query = {
        'publicDataPk': SOURCE.pk, 'colNmList': header['tableVO']['colNmList'],
        'totalCount': total, 'svcTableNm': header['tableVO']['svcTableNm'],
        'perPage': 10000, 'page': 1
    }
    rows = json.loads(read(ROOT + '/download/standard.json?' + urlencode(query, doseq=True)))
    if len(rows) != total:
        raise ValueError('Incomplete standard export')
    sites = {}
    for row in rows:
        item = clean({key: str(row[codes[key]] or '').strip() for key in fields})
        if item:
            # Many providers repeat their pin once per charger. Never sum
            # repeated reports. Prefer the latest year, then its largest count.
            sites[item[:3]] = max(item, sites.get(item[:3], item))
    return dict(source=SOURCE.url, provider='한국환경공단', terms='KOGL Type 1',
                count=total, rows=sorted(sites.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    snapshot = fetch()
    text = json.dumps(snapshot, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if DEST.read_text(encoding='utf8') != text:
            raise ValueError('Review updated EV source')
    else:
        DEST.write_bytes(text.encode())
    print('EV sites', len(snapshot['rows']))
