"""Keep reported equipment categories, with no coordinates, directions or free text."""
from collections import defaultdict
from datetime import datetime
import json
from pathlib import Path
import re
import sys

from portal import TABLES, download, rows

TARGET = Path(__file__).resolve().parents[2] / 'data/amenities/metro-services.json'
OPERATORS = {'부산교통공사': ('busan', 3), '대구교통공사': ('daegu', 2),
             '대전교통공사': ('daejeon', 1), '광주교통공사': ('gwangju', 1)}
CATEGORIES = ['점자표시', '점자블록(타일)']
PLACES = ['엘리베이터', '출구 계단', '장애인 화장실', '화장실', '승강장']


def station(row):
    operator = OPERATORS.get(row['철도운영기관명'])
    line = re.fullmatch(r'([1-9])호선', row['선명'])
    if not operator or not line or int(line[1]) > operator[1]:
        return
    name = row['역명'].strip()
    if not re.fullmatch(r'[가-힣0-9A-Za-z. ]{1,36}(?:\([^()]*\))?', name):
        raise ValueError('Review station name: ' + name)
    return operator[0] + '-' + line[1], name.split('(')[0].strip()


def toilets(record):
    gate = ['외부', '내부'].index(record['게이트내외구분'])
    kind = ['일반', '교통약자'].index(record['교통약자구분'])
    if int(record['화장실개수']) <= 0:
        raise ValueError('Review empty restroom records')
    # Levels are unsigned in this table. Never infer a floor or step-free path.
    return 1 << (gate * 2 + kind)


def tactile(record):
    kind = CATEGORIES.index(record['점자설비구분'])
    place = PLACES.index(record['점자설비명'])
    return 1 << (kind * len(PLACES) + place)


def aggregate(tables):
    combined = defaultdict(lambda: [0, 0])
    for index, (records, encode) in enumerate(zip(tables, (toilets, tactile), strict=True)):
        for record in records:
            key = station(record)
            if key:
                combined[key][index] |= encode(record)
    return [[line, name, *flags] for (line, name), flags in sorted(combined.items())]


def build(get=download):
    tables, sources = [], []
    for key, (title, _) in TABLES.items():
        day, raw = get(key)
        date = datetime.strptime(day, '%Y%m%d').date().isoformat()
        records = list(rows(key, raw))
        if len(records) < 3500 or len(records) > 15000:
            raise ValueError('Review national file coverage')
        tables.append(records)
        sources.append(dict(key=key, title=title, reference=date, records=len(records)))
    return dict(version=1, sources=sources, license='이용허락범위 제한 없음',
                fields=['line', 'station', 'toilets', 'tactile'], rows=aggregate(tables))


if __name__ == '__main__':
    data = build()
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        if TARGET.read_text(encoding='utf8') != text:
            raise ValueError('Station source changed')
    else:
        TARGET.write_bytes(text.encode())
    print(len(data['rows']), 'station and line combinations')
