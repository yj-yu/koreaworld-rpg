"""Read only selected MCST register cells. Do not retain the source workbook."""

from hashlib import sha256
from io import BytesIO
import re
from urllib.request import urlopen
from xml.etree import ElementTree
from zipfile import ZipFile

PAGE = 'https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02'
TITLE = '2026 전국 문화기반시설 총람'
TERMS = '공공누리 1유형(출처표시)'
STAMP = '2026-01-01'
FILE = 'DEPTDATA_20261203092512088798.xlsx'
HASH = 'fe43d868943edd327b1244e00169837b0568d200218d291d9084517c9629ed24'
SHEETS = ['생활문화센터', '문예회관', '지방문화원', '문화의집', '문학관']


def get(url):
    with urlopen(url, timeout=25) as response:
        data = response.read(4_000_001)
    if len(data) > 4_000_000:
        raise ValueError('Source size changed')
    return data


def download(read=get):
    page = read(PAGE).decode('utf8')
    link = re.search(r"file_download\('([^']+?xlsx)', '([^']+)', '(\d+)'\)", page)
    if TITLE not in page or TERMS not in page or not link or link[2] != FILE or link[3] != '0417000000':
        raise ValueError('Review MCST attribution, edition and download link')
    return read('https://www.mcst.go.kr/servlets/eduport/front/upload/UplDownloadFile?pFileName='
                + link[1] + '&pRealName=' + FILE + '&pPath=' + link[3] + '&pFlag=')


def cells(data, selected, columns):
    # Numeric worksheet row IDs are valid only within this exact edition.
    if sha256(data).hexdigest() != HASH:
        raise ValueError('Review changed MCST workbook before using worksheet row numbers')
    with ZipFile(BytesIO(data)) as book:
        tree = ElementTree.fromstring(book.read('xl/workbook.xml'))
        if [s.get('name') for s in tree.findall('.//{*}sheet')][4:9] != SHEETS:
            raise ValueError('Unrecognized worksheet order')
        strings = [''.join(t.text or '' for t in item.iterfind('.//{*}t'))
                   for item in ElementTree.fromstring(book.read('xl/sharedStrings.xml'))]
        for sheet, include in selected.items():
            with book.open('xl/worksheets/sheet' + sheet + '.xml') as file:
                for _, row in ElementTree.iterparse(file):
                    if not row.tag.endswith('}row'):
                        continue
                    line = int(row.get('r'))
                    if line in include:
                        values = {}
                        for cell in row.findall('{*}c'):
                            key = re.sub(r'\d', '', cell.get('r'))
                            if key not in columns[sheet]:
                                continue
                            value = cell.findtext('{*}v')
                            if value:
                                values[key] = strings[int(value)] if cell.get('t') == 's' else value
                        yield sheet, line, values
                    row.clear()
