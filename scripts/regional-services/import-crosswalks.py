"""Download the ordinary pedestrian crossing survey used by the offline tile fit."""
from collections import Counter
from datetime import date
import argparse
import gzip
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import ROOT, Table, get

TABLE = Table(15028201, '전국횡단보도표준데이터', '횡단보도관리번호', 45000)
TARGET = Path(__file__).resolve().parents[2] / 'data' / 'roads' / 'survey-crosswalks.json.gz'
FIELDS = ['CTPRVN_NM', 'SIGNGU_NM', 'CRSLK_KND', 'LATITUDE', 'LONGITUDE',
          'CARTRK_CO', 'BT', 'ET', 'TFCLGHT_YN', 'TFCILND_YN', 'HIGHLAND_YN',
          'BCYCL_CRSLK_CMBNAT_YN', 'REFERENCE_DATE']


def area(province, local):
    if province.startswith('서울'):
        return
    if province.startswith('전남광주'):
        p = '광주' if local.endswith('구') else '전남'
    elif province[:3] in ('충청남', '충청북', '경상남', '경상북', '전라남', '전라북'):
        p = province[0] + province[2]
    else:
        p = province[:2]
    if p == '세종':
        local = '세종시'
    if re.fullmatch('[가-힣]{2}', p) and re.fullmatch('[가-힣]{1,9}[시군구]', local):
        return p + '|' + local


def coords(row):
    try:
        lat, lon = map(float, row[3:5])
    except ValueError:
        return
    if 33 <= lat < 39 and 124 < lon < 132:
        return round(lon, 6), round(lat, 6)


def select(rows):
    # Hundreds of records can reuse municipal or junction coordinates.
    # Remove all collisions, including those outside the retained category.
    counts = Counter(map(coords, rows))
    points = []
    for row in rows:
        position = coords(row)
        if not position or counts[position] != 1:
            continue
        district = area(*row[:2])
        if not district or row[2] not in ('1', '01') or row[9:11] != ['N', 'N'] or row[11] == 'Y':
            continue
        try:
            day = date.fromisoformat(row[-1])
            n, width, length = map(float, row[5:8])
        except ValueError:
            continue
        if day.year < 2025 or not (n.is_integer() and 1 <= n <= 8 and 2.4 <= width <= 8 and 3 <= length <= 40):
            continue
        if row[8] not in {'N', 'Y'}:
            continue
        points.append([*position, district, int(n), round(width, 1), round(length, 1), row[8], day.isoformat()])
    return sorted(points, key=lambda p: (int((p[0] - 126.978) * 88237.38064104556 // 16000),
                                        int((37.5665 - p[1]) * 110950 // 16000), p[0], p[1]))


def release(read=get):
    if not re.search(r'이용허락범위\s*제한 없음', read(TABLE.terms)):
        raise ValueError('Check data use terms')
    h = json.loads(read(f'{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON'))
    count = int(h['totalCount'])
    if h['fileName'] != TABLE.title or not TABLE.minimum <= count <= 50000:
        raise ValueError('Review the changed release')
    if not set(FIELDS) <= set(h['tableVO']['colNmList']):
        raise ValueError('Changed survey fields')
    records = []
    for page in range(1, 1 + (count + 4999) // 5000):
        query = {'publicDataPk': TABLE.pk, 'colNmList': FIELDS, 'totalCount': count,
                 'svcTableNm': h['tableVO']['svcTableNm'], 'perPage': 5000, 'page': page}
        data = json.loads(read(ROOT + '/download/standard.json?' + urlencode(query, doseq=True)))
        records.extend([str(item[k] or '').strip() for k in FIELDS] for item in data)
    if len(records) != count:
        raise ValueError('Incomplete export')
    return {'source': TABLE.url, 'rows': count, 'points': select(records)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    selected = release()
    text = json.dumps(selected, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if gzip.decompress(TARGET.read_bytes()).decode('utf-8') != text:
            raise ValueError('Review changed municipal crossing data')
    else:
        TARGET.write_bytes(gzip.compress(text.encode('utf-8'), mtime=0))
    print(selected['rows'], 'rows,', len(selected['points']), 'candidate sites')
