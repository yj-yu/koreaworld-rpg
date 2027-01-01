"""Read the Ministry's public railway equipment tables. No raw files are kept."""
import csv
from io import StringIO
import json
import re
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = 'https://www.data.go.kr'
TABLES = {
    15165846: ('국토교통부_철도역 화장실',
               '철도운영기관명,선명,역명,역층,게이트내외구분,출구번호,상세위치,교통약자구분,남녀구분,화장실개수'),
    15166080: ('국토교통부_철도역 점자설비',
               '철도운영기관명,선명,역명,지상구분,역층,출구번호,점자설비구분,점자설비명'),
}


def read(path):
    with urlopen(ROOT + path, timeout=45) as response:
        body = response.read(8_388_609)
    if len(body) > 8_388_608:
        raise ValueError('Review station register size')
    return body


def download(key, fetch=read):
    title, _ = TABLES[key]
    catalog = json.loads(fetch(f'/catalog/{key}/fileData.json'))
    if catalog['name'] != title or catalog['license']['name'] != '이용허락범위 제한 없음':
        raise ValueError('Review station register license')
    page = fetch(f'/data/{key}/fileData.do').decode()
    button = re.search(r"fn_fileDataDown\('"+str(key)+r"',\s*'([^']+)',\s*'[^']*',\s*'(\d+)'", page)
    if not button:
        raise ValueError('No published register download')
    query = urlencode(dict(publicDataPk=key, publicDataDetailPk=button[1], fileDetailSn=button[2]))
    response = json.loads(fetch('/tcs/dss/selectFileDataDownload.do?' + query))
    detail = response['dataSetFileDetailInfo']
    if (detail['useScopeCode'] != 'COEX07' or
            not re.fullmatch(re.escape(title) + r'_\d{8}', detail['dataNm']) or
            response['fileDataRegistVO']['atchFileExtsn'].lower() != 'csv'):
        raise ValueError('Unexpected railway facility file')
    query = urlencode(dict(atchFileId=response['atchFileId'],
                           fileDetailSn=response['fileDetailSn'] or 1, insertDataPrcus='N'))
    return detail['dataNm'].split('_')[-1], fetch('/cmm/cmm/fileDownload.do?' + query)


def rows(key, raw):
    _, header = TABLES[key]
    text = raw.decode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'cp949')
    reader = csv.DictReader(StringIO(text.replace('\r\r\n', '\n'), newline=''), strict=True)
    if reader.fieldnames != header.split(','):
        raise ValueError('Unexpected facility columns')
    for row in reader:
        if None in row or None in row.values():
            raise ValueError('Incomplete station record')
        yield row
