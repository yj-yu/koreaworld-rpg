"""Join two public releases in memory. Never output operator or contact details."""
import csv
import io
import json
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from collections import Counter

CULTURE = 15111395
REGISTER = 15037499
FILE = '한국문화정보원_전국 문화 여가 활동 시설(캠핑) 데이터_20221130_정비.csv'
TYPES = ('일반야영장', '자동차야영장', '글램핑', '카라반')
EXTRAS = ('전기', '온수', '산책로', '놀이터', '무선인터넷')
LIMIT = 12_000_000


def fetch(path, **params):
    url = 'https://www.data.go.kr' + path
    if params:
        url += '?' + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=30) as response:
        data = response.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError('Unexpected portal file size')
    return data


def source(pk):
    page = fetch(f'/data/{pk}/fileData.do').decode()
    item = re.search(r"FileDataDown\('\d+',\s*'([^']+)',\s*'[^']*',\s*'(\d+)'", page, re.I)
    if not item:
        raise ValueError(f'Check portal distribution {pk}')
    info = json.loads(fetch('/tcs/dss/selectFileDataDownload.do', publicDataPk=pk,
                            publicDataDetailPk=item[1], fileDetailSn=item[2]))
    if info['dataSetFileDetailInfo']['useScopeCode'] != 'COEX07':
        raise ValueError(f'Recheck licence {pk}')
    raw = fetch('/cmm/cmm/fileDownload.do', atchFileId=info['atchFileId'],
                fileDetailSn=info.get('fileDetailSn') or 1, insertDataPrcus='N')
    if pk == CULTURE:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entries = [f for f in archive.infolist() if f.filename.split('/')[-1] == FILE]
            if len(entries) != 1 or entries[0].file_size != 2620494:
                raise ValueError('Recheck the 2022 survey')
            raw = archive.read(entries[0])
    try:
        data = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        data = raw.decode('cp949')
    return list(csv.DictReader(io.StringIO(data)))


def fold(s):
    return ''.join(s.split()).casefold()


def province(name, district):
    if district == '군위군' and name == '경상북도':
        return '대구'
    return {'전라남도': '전남광주', '광주광역시': '전남광주', '전남광주통합특별시': '전남광주',
            '전라북도': '전북', '충청남도': '충남', '충청북도': '충북',
            '경상남도': '경남', '경상북도': '경북'}.get(name, name[:2])


def street(s):
    roads = re.findall(r'(?:^|\s)([가-힣0-9.]+(?:로|길))\s+(\d+(?:-\d+)?)(?=\s|$|[,(])', s)
    return roads[0] if len(roads) == 1 else None


def same_address(address, row):
    if not address.strip():
        return False
    road = street(address)
    return (road is not None and road == street(row['도로명주소'])) or fold(address) in (
        fold(row['도로명주소']), fold(row['지번주소']))


def mask(values):
    if any(v not in ('Y', 'N') for v in values):
        raise ValueError('Unknown survey flag')
    return sum(1 << i for i, v in enumerate(values) if v == 'Y')


def join(survey, register):
    counts = Counter(fold(r['시설명']) for r in survey)
    hits = Counter(fold(r['야영장명']) for r in register)
    by_name = {fold(r['야영장명']): r for r in register}
    for row in survey:
        name = ' '.join(row['시설명'].split())
        key = fold(name)
        if not key or counts[key] != 1 or hits[key] != 1 or re.search(r'\d{7}|[<>@]', key):
            continue
        district = row['시군구_명칭'].strip()
        region = province(row['시도_명칭'], district)
        other = by_name[key]
        if not district or region == '서울' or district != other['시군구'].strip():
            continue
        if region != province(other['도'], district) or not same_address(other['주소'], row):
            continue
        seasons = mask(
            [row[s + '_운영_여부'] for s in ('봄', '여름', '가을', '겨울')])
        kinds = sum(1 << TYPES.index(s) for s in set(row['카테고리3'].split(',')))
        extras = mask([row['부대시설_' + s] for s in EXTRAS])
        if seasons:
            yield [region, district, name, float(row['경도']), float(row['위도']), seasons, kinds, extras]


if __name__ == '__main__':
    json.dump(list(join(source(CULTURE), source(REGISTER))), sys.stdout, allow_nan=False)
