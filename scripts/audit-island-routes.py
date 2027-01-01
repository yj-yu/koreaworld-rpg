"""Check the small game network against two unmodified public downloads.

python scripts/audit-island-routes.py MOF.zip KOMSA.csv [--tiles public/korea]
MOF 15134237 file 2026-06-07, KOMSA 15042771 file 2026-05-26.
Both datasets have unrestricted reuse according to data.go.kr. Keep original
files outside the game. This report cannot certify that a ferry still runs.
"""

import argparse
import csv
import io
import json
import math
from pathlib import Path
import struct
import subprocess
from zipfile import ZipFile
import zlib

ROOT = Path(__file__).resolve().parents[1]
# Ministry of Oceans and Fisheries route spelling, KOMSA ship register route.
# Reviewed manually because names, order, route extent and spellings differ.
SOURCES = {
    'gaochi/saryang': ('도산-사량', '가오치/사량'),
    'unjin/mara': ('모슬포-가파도-마라도', '모슬포/마라'),
    'sani/mara': ('산이수동-마라살레덕', '산이수동/마라'),
    'songgong/heuksan': ('송공-흑산', '송공/흑산'),
    'singi/yeocheon': ('신기-여천2', '신기/여천'),
    'hwaheung/soan': ('화흥포-동천-소안', '화흥포/소안'),
    'junghwa/yokji': ('중-욕-연-중(순)', '중화/욕지'),
    'tong/dumi': ('통영-두미(오전)', '통영/두미'),
    'mukho/sadong': ('묵호-울릉(사동)', '묵호/울릉'),
    'incheon/deok': ('인천-덕적-소야(익스)', '인천/덕적'),
    'daebu/deok': ('대부-덕적', '대부/덕적'),
    'sammok/jangbong': ('삼목-장봉(신도)', '장봉/삼목'),
    'gudo/gopa': ('구도-고파도', '구도/고파'),
    'sinjin/gaui': ('안흥신항-가의도', '안흥/가의'),
    'daecheon/janggo': ('대천-장고도', '대천/장고'),
    'hyang/songi': ('향화-송이', '향화/송이'),
    'hyang/nak': ('향화-낙월', '향화/낙월'),
    'docho/ui': ('목포-도초-우이', '도초/우이'),
    'mokpo/docho': ('목포-도초', '도초/목포'),
    'mokpo/hong': ('목포-홍도', '목포/홍도'),
    'mokpo/jeju': ('목포-제주', '목포/제주'),
    'wando/cheong': ('완도-청산', '완도/청산'),
    'wando/jeju': ('제주-완도', '제주/완도'),
    'wando/chuja': ('제주-추자도-완도', None),
    'chuja/jeju': ('제주-추자도-완도', None),
    'paeng/chang': ('팽목-창유-관매', None),
    'chang/gwan': ('팽목-창유-관매', None),
    'nok/jeju': ('녹동-제주', '녹동/제주'),
    'nok/geo': ('녹동-거문(정기)', '녹동/거문'),
    'yeosu/geo': ('여수-거문13', '여수/거문'),
    'tong/somae': ('통영-매물도(한솔1)', None),
    'jeogu/somae': ('저-소-대-당-저(순)', '저구/소매물'),
    'tong/dang': ('통영-매물도(한솔1)', '통영/당금'),
    'gunsan/eocheong': ('군산-어청(직)', '군산/어청'),
    # The old Gunsan line documents Maldo. Only KOMSA lists Jangja as origin.
    'jangja/mal': ('군산-말도', '장자/말도'),
    'pohang/jeo': ('포항-저동(2항로)', '포항/울릉'),
    'gang/jeo': ('강릉-울릉(저동)', '강릉/울릉'),
}
# These links are interpreted from Visit Jeju, not an import of its content.
# https://www.visitjeju.net/kr/detail/view?contentsid=CNTS_300000000014703
UDO = {'seong/udo', 'seong/udo2'}


def runtime():
    query = """
        import { piers } from './public/journey/islands/piers.js';
        import { sailings } from './public/journey/islands/network.js';
        console.log(JSON.stringify({piers, sailings}));
    """
    data = subprocess.check_output(
        ['node', '--input-type=module', '-e', query], cwd=ROOT
    )
    return json.loads(data)


def vessel_type(ships, name):
    if name is None:
        return 'unknown'
    types = {row['선종'] for row in ships if row['운항항로명'] == name}
    if not types or types - {'차도선', '카페리', '여객전용여객선'}:
        raise ValueError(f'Unreviewed vessel type for {name}: {types}')
    if types == {'여객전용여객선'}:
        return 'foot'
    return 'mixed' if '여객전용여객선' in types else 'car'


# Independent municipal data for the added stops, not vessel classifications.
# tests/regional-pass-ferry.mjs checks the source ids and the order of calls.
YEOSU = (
    'nangdo sado chudo sanghwa hahwa',
    'yeosu jedo gaedo jabong songgo hamgumi',
    'yeocheon yusong uhak ando seogoji yeokpo',
    'yeosu sonjuk daedong dongdo seodo geo',
    # Selected municipal calls from scripts/regional-pass/port-courses.mjs.
    'baegya yeoseok mojeon dunbyeong',
    'gunnae dsongdo wolho dokjeong',
    'daedura nabal woljeon hoenggan',
    'sonjuk sogeomun gwangdo',
)


def sources(mof, komsa):
    with ZipFile(mof) as archive:
        csv_name, = [s for s in archive.namelist() if s.endswith('WAYPOINT.csv')]
        rows = csv.DictReader(io.StringIO(archive.read(csv_name).decode('utf-8-sig')))
        routes = {r['면허항로'] for r in rows if r['경도'] and r['위도']}
    with komsa.open(encoding='cp949', newline='') as stream:
        ships = list(csv.DictReader(stream))
    result = {}
    for route, (name, register) in SOURCES.items():
        if name not in routes:
            raise ValueError(f'No waypoint record for {route} ({name})')
        result[route] = vessel_type(ships, register)
    for chain in YEOSU:
        stops = chain.split()
        for a, b in zip(stops, stops[1:]):
            result[f'{a}/{b}'] = 'unknown'
    return {**result, **{k: 'restricted' for k in UDO}}


def check_anchor(tiles, key, point):
    # Match scripts/lib/korea-cells.mjs. The dry cell alone is insufficient:
    # also require a non-bridge road vertex within a metre of the destination.
    x = (point['lon'] - 126.978) * 88237.38064104556
    z = (37.5665 - point['lat']) * 110950
    tx, tz = math.floor(x / 500), math.floor(z / 500)

    def tile(kind):
        file = tiles / f'{kind}_{tx // 32}_{tz // 32}.bin'
        return zlib.decompress(file.read_bytes(), -15)

    cover = tile('lc')
    magic, size = struct.unpack_from('<IH', cover)
    if magic != 0x434C4B53 or size != 400:
        raise ValueError('Unexpected WorldCover tile')
    cell = 8 + (math.floor(z / 40) % size) * size + math.floor(x / 40) % size
    if cover[cell] in {13, 255}:
        raise ValueError(f'Water or missing coverage: {key}')
    # A road polyline can extend over the edge of its source slot.
    for i in range(tx - 1, tx + 2):
        for j in range(tz - 1, tz + 2):
            path = tiles / f'r_{i // 32}_{j // 32}.bin'
            if path.exists() and road_near(zlib.decompress(path.read_bytes(), -15), i, j, x, z):
                return
    raise ValueError(f'No nearby road vertex: {key}')


def road_near(roads, tx, tz, x, z):
    slot = 32 * (tz % 32) + tx % 32
    start, end = struct.unpack_from('<II', roads, 4 + slot * 4)
    if end <= start + 2:
        return False
    count, = struct.unpack_from('<H', roads, start)
    offset = start + 2
    for _ in range(count):
        kind, flags, _, length = struct.unpack_from('<BBHH', roads, offset)
        offset += 6
        for _ in range(length):
            a, b = struct.unpack_from('<hh', roads, offset)
            offset += 4
            if kind > 7 or flags & 1:
                continue
            dx = tx * 500 + 250 + a / 10 - x
            dz = tz * 500 + 250 + b / 10 - z
            if math.hypot(dx, dz) < 1:
                return True
    return False


# Ministry of Oceans and Fisheries 15147764. Compare exact calls separately
# from the ship register, whose route labels often omit intermediate stops.
def check_calls(path):
    expected = {
        '가오치-사량': ('가오치', '금평'),
        '모슬포(남)항-가파도/마라도': ('모슬포(남)항', '마라도'),
        '산이수동-마라도': ('산이수동', '마라도'),
        '송공-흑산': ('송공항', '흑산항'),
        '신기-여천': ('신기', '여천'),
        '화흥포-소안': ('화흥포항', '소안도'),
        '중화-욕지': ('통영(중화)', '욕지'),
        '통영-두미': ('통영', '두미북구'),
        '묵호-울릉': ('묵호', '울릉(사동)'),
    }
    calls = {name: set() for name in expected}
    with path.open(encoding='cp949', newline='') as stream:
        for row in csv.DictReader(stream):
            name = row['항로명칭']
            if name in calls:
                calls[name].add(row['기항지명'])
    for name, pair in expected.items():
        missing = set(pair) - calls[name]
        if missing:
            raise ValueError(f'{name}: missing calls {missing}')
    print(len(expected), 'route endpoint pairs')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mof', type=Path)
    parser.add_argument('komsa', type=Path)
    parser.add_argument('--tiles', type=Path)
    parser.add_argument('--calls', type=Path)
    args = parser.parse_args()
    if args.calls:
        check_calls(args.calls)
    game = runtime()
    expected = sources(args.mof, args.komsa)
    actual = {line['id']: line['vessel'] for line in game['sailings']}
    if actual != expected:
        raise ValueError(f'Vessel or route mismatches: {actual.items() ^ expected.items()}')
    # Prohibit drawing unvalidated tracks at all. Source legs are incomplete
    # or rounded and can cut through land. The game makes endpoint jumps.
    for line in game['sailings']:
        if set(line) != {'a', 'b', 'minutes', 'interval', 'vessel', 'id', 'schedule'}:
            raise ValueError('Review any geometry against rendered sea before use')
        if line['schedule'] != 'estimate':
            raise ValueError('Neither source supplies a passenger timetable')
    print(len(expected), 'links, including', len(UDO), 'Visit Jeju calls')
    if args.tiles:
        for key, point in game['piers'].items():
            check_anchor(args.tiles, key, point)
        print(len(game['piers']), 'dry road anchors')


if __name__ == '__main__':
    main()
