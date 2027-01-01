"""Import explicitly designated child protection points from data.go.kr.
Keep no facility or police names, addresses, or camera data.
"""
import argparse
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from portal_source import ROOT, Table, get

SOURCE = Table(15012891, "전국어린이보호구역표준데이터", "대상시설명", 13000)
DEST = Path(__file__).resolve().parents[2] / 'data' / 'places' / 'school-approaches.json'
PROVINCES = {
    '전남광주통합특별시': '전남광주', '부산': '부산', '인천': '인천', '대구': '대구', '대전': '대전',
    '울산': '울산', '세종': '세종', '광주': '광주', '경기': '경기',
    '강원': '강원', '전남': '전남', '전라남': '전남', '전라북': '전북',
    '전북': '전북', '경상남': '경남', '경상북': '경북',
    '충청남': '충남', '충청북': '충북', '제주': '제주'
}


def candidate(fields):
    flag, day, lat, lon, street, parcel = fields
    if flag != 'Y' or not lat or not lon:
        return
    province = next((name for prefix, name in PROVINCES.items()
                     if (street or parcel).startswith(prefix)), None)
    if not province:
        return
    parts = (street or parcel).split()
    district = '세종시' if province == '세종' else parts[1] if len(parts) > 1 else ''
    if not re.fullmatch(r'[가-힣]{1,8}[시군구]', district):
        return
    if province == '전남광주':
        province = '광주' if district.endswith('구') else '전남'
    year = date.fromisoformat(day).year
    if year < 2025:
        return
    lat, lon = round(float(lat), 6), round(float(lon), 6)
    if 33 <= lat <= 38.7 and 124.5 <= lon <= 132:
        return lon, lat, province + '|' + district, year


def fetch(read=get):
    if not re.search(r'이용허락범위\s*제한 없음', read(SOURCE.terms)):
        raise ValueError('Check terms for 15012891')
    h = json.loads(read(f'{ROOT}/download/columList.json?pk={SOURCE.pk}&ext=JSON'))
    count = int(h['totalCount'])
    if h['fileName'] != SOURCE.title or not SOURCE.minimum <= count <= 24000:
        raise ValueError('Review release')
    codes = {c['columNm']: c['columCode'] for c in h['columList']}
    keys = [codes[f] for f in ('어린이보호구역지정여부', '데이터기준일자', '위도', '경도',
                               '소재지도로명주소', '소재지지번주소')]
    query = {
        'publicDataPk': SOURCE.pk, 'colNmList': h['tableVO']['colNmList'],
        'totalCount': count, 'svcTableNm': h['tableVO']['svcTableNm'], 'perPage': 10000
    }
    points = {}
    for offset in range(0, count, 10000):
        query['page'] = offset // 10000 + 1
        rows = json.loads(read(ROOT + '/download/standard.json?' + urlencode(query, doseq=True)))
        if len(rows) != min(10000, count - offset):
            raise ValueError('Incomplete school zone page')
        for row in rows:
            point = candidate([(row[k] or '').strip() for k in keys])
            if point:
                points[point[:3]] = max(point, points.get(point[:3], point))
    return dict(source=SOURCE.url, count=count, points=sorted(points.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = fetch()
    print('Designated non-Seoul points:', len(data['points']))
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if DEST.read_text(encoding='utf8') != text:
            raise ValueError('Review changes to the school zone release')
    else:
        DEST.write_bytes(text.encode('utf-8'))
