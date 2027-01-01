"""Extract tour candidates from the Korean public data portal, offline by default.

Run python scripts/tour-sources/civic.py --fetch from the repository root.
Keep raw downloads in ignored storage. Only selected places go to the game.
Each dataset's publisher and reuse policy are available in its catalog:
https://www.data.go.kr/data/15017323/standard.do (local governments)
https://www.data.go.kr/data/15013109/standard.do (local governments and education offices)
https://www.data.go.kr/data/15012890/standard.do (local governments)
https://www.data.go.kr/data/15013112/standard.do (tourist information centres)
https://www.data.go.kr/data/15021141/standard.do (tourist sites)
https://www.data.go.kr/data/15013111/standard.do (recreation forests)
https://www.data.go.kr/ugs/selectPortalPolicyView.do
"""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

CACHE = Path('raw/civic')
SOURCES = {
    '15017323': ('museum', 'FCLTY_NM'),
    '15013109': ('library', 'LBRRY_NM'),
    '15012890': ('park', 'PARK_NM'),
}
EXTRA = {
    '15013112': ('landmark', 'TRSMIC_NM'),
    '15021141': ('landmark', 'TRRSRT_NM'),
    '15013111': ('landmark', 'RCRFRST_NM'),
}
CATALOG = {**SOURCES, **EXTRA}
PARK_TYPES = {'수변공원', '역사공원', '문화공원', '근린공원', '체육공원', '소공원'}


def portal(endpoint, **params):
    url = f'https://www.data.go.kr/download/{endpoint}.json?' + urlencode(params, doseq=True)
    with urlopen(url, timeout=90) as response:
        return json.load(response)


def download(source, field=None):
    # Follow the public standard-data JSON export's 1-based pagination.
    header = portal('columList', pk=source, ext='JSON')
    table, total = header['tableVO'], header['totalCount']
    if (field or CATALOG[source][1]) not in table['colNmList'] or not 0 < total <= 50000:
        raise ValueError(f'Check portal schema and export limit for {source}')
    rows = []
    for page in range(1, (total + 9999) // 10000 + 1):
        data = portal('standard', publicDataPk=source, colNmList=table['colNmList'],
                      totalCount=total, svcTableNm=table['svcTableNm'], perPage=10000, page=page)
        if not isinstance(data, list) or len(data) != min(10000, total - len(rows)):
            raise ValueError(f'Incomplete export for {source}, page {page}')
        rows.extend(data)
    return rows


def posted_hours(start, end):
    clock = r'([01][0-9]|2[0-3]):[0-5][0-9]'
    return all(re.fullmatch(clock, t or '') for t in (start, end)) and start < end


def candidates(source, rows):
    kind, field = CATALOG[source]
    for row in rows:
        name = ' '.join((row.get(field) or '').split())
        address = (row.get('RDNMADR') or row.get('LNMADR') or '').strip()
        if not name or not address or not row.get('REFERENCE_DATE') or not row.get('INSTT_CODE'):
            continue
        if re.search(r'폐관|폐쇄|휴관중|미조성|예정|공사중|조성중|미개방|출입금지', name.replace(' ', '')):
            continue
        ref = f"{row['INSTT_CODE']}:{row['REFERENCE_DATE']}:{name}"
        if kind == 'landmark':
            if field == 'RCRFRST_NM' and row.get('RCRFRST_TYPE') not in {'국유림', '공유림'}:
                continue
            if field == 'TRSMIC_NM' and not any(
                posted_hours(row.get(season + '_OPER_OPEN_HHMM'), row.get(season + '_OPER_CLOSE_HHMM'))
                for season in ('SUMMER', 'WINTER')
            ):
                continue
        elif kind == 'park':
            if row.get('PARK_SE') not in PARK_TYPES or not row.get('MANAGE_NO'):
                continue
            ref = row['MANAGE_NO']
        else:
            if kind == 'museum' and row.get('FCLTY_TYPE') not in {'국립', '공립'}:
                continue
            if kind == 'library' and row.get('LBRRY_SE') != '공공도서관':
                continue
            # Posted hours indicate visitor use, not current opening status.
            start = row.get('WEEKDAY_OPER_OPEN_HHMM') or ''
            end = row.get('WEEKDAY_OPER_COLSE_HHMM') or ''
            if not posted_hours(start, end):
                continue
        try:
            lat, lon = float(row['LATITUDE']), float(row['LONGITUDE'])
        except (ValueError, KeyError, TypeError):
            continue
        if 33 < lat < 39 and 124 < lon < 132:
            yield dict(name=name, lat=lat, lon=lon, address=address, source=source, ref=ref, kind=kind)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--extra', action='store_true', help='Extract tourism candidates to extra.json instead')
    args = parser.parse_args()
    CACHE.mkdir(exist_ok=True, parents=True)
    result = []
    for source in (EXTRA if args.extra else SOURCES):
        path = CACHE / f'{source}.json'
        if args.fetch:
            rows = download(source)
            path.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf8')
        rows = json.loads(path.read_text(encoding='utf8'))
        accepted = list(candidates(source, rows))
        print(source, len(accepted), 'of', len(rows))
        result.extend(accepted)
    result.sort(key=lambda item: (item['source'], item['ref'], item['address']))
    path = CACHE / ('extra.json' if args.extra else 'candidates.json')
    path.write_text(json.dumps(result, ensure_ascii=False), encoding='utf8')


if __name__ == '__main__':
    main()
