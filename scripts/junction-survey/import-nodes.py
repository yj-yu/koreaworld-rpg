"""Extract surveyed junction names, projected locations and identifiers.

No link geometry or other attributes are copied. Read aligned point and
attribute records in small batches. Fail closed if MOLIT changes the schema.
"""
from pathlib import Path
from struct import unpack_from
from zipfile import ZipFile
import json
import re
import argparse

from pyproj import CRS, Transformer

NAME = re.compile(r'[가-힣0-9]{2,11}(?:[삼사오육칠네]거리|교차로|로터리|로타리)')
ENDING = tuple(s.encode('cp949') for s in ('거리', '교차로', '로타리', '로터리'))
POINT = 28
BATCH = 4096


def schema(dbf):
    header = dbf.read(32)
    count, start, width = unpack_from('<IHH', header, 4)
    columns = dbf.read(start - 32)
    fields = {}
    offset = 1
    for i in range(0, len(columns) - 1, 32):
        key = columns[i:i+11].split(b'\x00')[0].decode('ascii')
        end = offset + columns[i + 16]
        fields[key] = slice(offset, end)
        offset = end
    if offset != width or columns[-1] != 13 or not 100_000 < count < 3_000_000:
        raise ValueError('Unexpected node table')
    return count, width, fields


def read_nodes(archive):
    projection = CRS.from_wkt(archive.read('MOCT_NODE.prj').decode('ascii'))
    transform = Transformer.from_crs(projection, 4326, always_xy=True)
    with archive.open('MOCT_NODE.dbf') as dbf, archive.open('MOCT_NODE.shp') as shp:
        count, size, keys = schema(dbf)
        head = shp.read(100)
        if unpack_from('<I', head, 32)[0] != 1 or unpack_from('>I', head, 24)[0] * 2 != 100 + POINT * count:
            raise ValueError('Expected a point per row')
        for base in range(0, count, BATCH):
            length = min(BATCH, count - base)
            records = dbf.read(length * size)
            geometry = shp.read(length * POINT)
            if len(records) != length * size or len(geometry) != length * POINT:
                raise ValueError('Truncated node layer')
            for index in range(length):
                row = records[index*size:(index+1)*size]
                name = row[keys['NODE_NAME']].strip()
                if row[0] != 32 or not name.endswith(ENDING):
                    continue
                name = name.decode('cp949')
                if not NAME.fullmatch(name):
                    continue
                node = row[keys['NODE_ID']].decode('ascii').strip()
                kind = row[keys['NODE_TYPE']].decode('ascii').strip()
                at = index * POINT
                if unpack_from('>II', geometry, at) != (base + index + 1, 10):
                    raise ValueError('Misaligned node record')
                shape, x, y = unpack_from('<Idd', geometry, at+8)
                if shape != 1:
                    raise ValueError('Expected point')
                lon, lat = transform.transform(x, y, errcheck=True)
                if kind == '101' and re.fullmatch('[0-9]{10}', node):
                    yield [node, name, round(lon, 7), round(lat, 7)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path, help='MOLIT national node/link ZIP, 2026-12-17')
    parser.add_argument('output', type=Path, help='Temporary JSON outside the public directory')
    args = parser.parse_args()
    with ZipFile(args.archive) as archive:
        rows = sorted(read_nodes(archive))
    if not rows or len(set(row[0] for row in rows)) != len(rows):
        raise ValueError('No named intersections or duplicate node identifiers')
    text = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
    args.output.write_text(text + '\n', encoding='utf8')
    print(f'{len(rows)} named junction nodes')


if __name__ == '__main__':
    main()
