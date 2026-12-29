"""Import dimensional measurements for open pedestrian overpasses outside Seoul.

The dataset is not a survey of orientation, stairs, landing positions or
deck clearance. Never publish unsupported accessibility or safety claims.
"""
import argparse
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import ROOT, Table, get

SOURCE = Table(15025444, '전국육교정보표준데이터', '육교명', 1200)
TARGET = Path(__file__).resolve().parents[2] / 'data' / 'roads' / 'pedestrian-overpasses.json'
FIELDS = ('위도', '경도', '육교연장', '육교폭', '사용제한구분', '데이터기준일자',
          '소재지도로명주소', '소재지지번주소', '육교명')


def district(address):
    parts = address.split()
    if len(parts) < 2:
        return
    province, local = parts[:2]
    if province == '세종특별자치시':
        return '세종|세종시'
    if not re.fullmatch(r'[가-힣]{1,8}[시군구]', local):
        return
    if province == '전남광주통합특별시':
        area = '광주' if local.endswith('구') else '전남'
    elif province[:3] in ('경상남', '경상북', '충청남', '충청북', '전라남', '전라북'):
        area = province[0] + province[2]
    elif province[:2] in ('강원', '경기', '경북', '경남', '전북', '전남', '충북', '충남', '제주', '대구', '부산', '인천', '광주', '울산', '대전'):
        area = province[:2]
    else:
        return
    if local.endswith('시') and len(parts) > 2 and re.fullmatch(r'[가-힣]{1,6}구', parts[2]):
        local += ' ' + parts[2]
    return area + '|' + local


def candidate(fields):
    lat, lon, length, width, mode, reference, street, lot, name = fields
    if mode != '제한없음' or not name or not (street or lot):
        return
    if any(x.startswith(('서울', '서을')) for x in (street, lot)):
        return
    area = district(street or lot)
    if not area or (street and lot and district(lot) not in (area, None)):
        return
    if re.search('철거|폐쇄|공사중|사용중지|계획|예정|임시|지하|출렁다리|하늘다리', name.replace(' ', '')):
        return
    try:
        day = date.fromisoformat(reference)
        lat, lon, length, width = map(float, (lat, lon, length, width))
    except (ValueError, TypeError):
        return
    if day.year < 2025 or not (124 <= lon <= 132 and 33 <= lat <= 38.7):
        return
    if 14 <= length <= 90 and 1.6 <= width <= 7:
        return (round(lon, 6), round(lat, 6), round(length, 1), round(width, 1), day.isoformat(), area)


def release(read=get):
    if not re.search(r'이용허락범위\s*제한 없음', read(SOURCE.terms)):
        raise ValueError('Review portal terms')
    h = json.loads(read(f'{ROOT}/download/columList.json?pk={SOURCE.pk}&ext=JSON'))
    count = int(h['totalCount'])
    if h['fileName'] != SOURCE.title or not SOURCE.minimum <= count <= 10000:
        raise ValueError('Unexpected release')
    codes = {c['columNm']: c['columCode'] for c in h['columList']}
    names = [codes[f] for f in FIELDS]
    query = {
        'publicDataPk': SOURCE.pk, 'colNmList': h['tableVO']['colNmList'],
        'totalCount': count, 'svcTableNm': h['tableVO']['svcTableNm'], 'perPage': 10000, 'page': 1
    }
    rows = json.loads(read(ROOT + '/download/standard.json?' + urlencode(query, doseq=True)))
    if len(rows) != count:
        raise ValueError('Incomplete pedestrian overpass list')
    points, conflicts = {}, set()
    for row in rows:
        point = candidate([(row[k] or '').strip() for k in names])
        if not point:
            continue
        key = point[:2]
        if key in points and (point[2:4], point[5]) != (points[key][2:4], points[key][5]):
            conflicts.add(key)
        points[key] = max(points.get(key, point), point)
    return dict(source=SOURCE.url, rows=count, points=[points[k] for k in sorted(points.keys() - conflicts)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = release()
    print(data['rows'], 'records,', len(data['points']), 'candidate sites')
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if TARGET.read_text(encoding='utf8') != text:
            raise ValueError('Review changes to the source')
    else:
        TARGET.write_bytes(text.encode('utf-8'))
