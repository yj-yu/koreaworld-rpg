"""MOIS cross-country cycleway register. Keep the original archive out of git."""
from hashlib import sha256
from io import BytesIO, StringIO
from urllib.parse import urlencode
from urllib.request import urlopen
from xml.etree import ElementTree
from zipfile import ZipFile
import csv
import json
import re

HOST = 'https://www.data.go.kr'
SOURCE = HOST + '/data/3038533/fileData.do'
TITLE = '행정안전부_자전거길 DB_20240229'
DIGEST = 'fcd6ce245f9ad0285f45312be43b635f15f47b94d6c0ef7407bdbf11d0ac7784'


def read(url):
    with urlopen(url, timeout=40) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError('Unexpected download size')
    return raw


def download(fetch=read):
    html = fetch(SOURCE).decode()
    button = re.search(r"fn_fileDataDown\('3038533',\s*'([^']+)',\s*'[^']*',\s*'(\d+)'", html)
    if not button or '이용허락범위 제한 없음' not in html:
        raise ValueError('Review cycleway license')
    query = urlencode(dict(publicDataPk=3038533, publicDataDetailPk=button[1], fileDetailSn=button[2]))
    data = json.loads(fetch(HOST + '/tcs/dss/selectFileDataDownload.do?' + query))
    detail = data['dataSetFileDetailInfo']
    if detail['dataNm'] != TITLE or detail['useScopeCode'] != 'COEX07':
        raise ValueError('Review source edition and terms')
    query = urlencode(dict(atchFileId=data['atchFileId'], fileDetailSn=data['fileDetailSn'], insertDataPrcus='N'))
    return fetch(HOST + '/cmm/cmm/fileDownload.do?' + query)


def table(raw, header):
    text = raw.decode('cp949').replace('\r\r\n', '\n')
    rows = csv.reader(StringIO(text, newline=''), strict=True)
    if next(rows) != header.split(','):
        raise ValueError('Unexpected source columns')
    return list(rows)


def codebook(raw):
    with ZipFile(BytesIO(raw)) as workbook:
        strings = ElementTree.fromstring(workbook.read('xl/sharedStrings.xml'))
        words = [node.text for node in strings.findall('.//{*}t')]
        sheet = ElementTree.fromstring(workbook.read('xl/worksheets/sheet1.xml'))
        names = {}
        for row in sheet.findall('.//{*}row')[1:14]:
            key, name = row.findall('{*}c')[:2]
            names[int(key.findtext('{*}v'))] = words[int(name.findtext('{*}v'))]
        if set(names) != set(range(1, 14)):
            raise ValueError('Missing national routes')
        return names


def source(raw):
    # The portal reports CSV, but ships two CP949 CSVs and an XLSX together.
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError('Review new release before reading the archive')
    with ZipFile(BytesIO(raw)) as package:
        points, services, codes = map(package.read, package.infolist())
    return (codebook(codes),
            table(points, '순서,국토종주 자전거길,위도(LINE_XP),경도(LINE_YP)'),
            table(services, '구분,이름,경도,위도'))
