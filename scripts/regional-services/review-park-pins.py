"""Check the reviewed national park identifiers before refreshing either directory."""
import argparse
import json
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode
from portal_source import ROOT, LICENSE, get, Table, header_codes

T = Table(15012890, "전국도시공원정보표준데이터", "공원명", 12000)
BASE = Path(__file__).resolve().parents[2] / 'data/places'
REVIEW = {
    '48330': ('경상남도 양산시', '2026-11-20', {149, 152, 153, 154, 155, 156, 157}),
    '31170': ('울산광역시 동구', '2026-07-01', {36}),
    '47190': ('경상북도 구미시', '2026-04-02', {175}),
}


def review(records, fields, archive):
    expect = {f'{code}-{i:05d}': (provider, stamp)
              for code, (provider, stamp, ids) in REVIEW.items() for i in ids}
    reviewed = set(expect)
    rows = []
    lookup = Counter(map(tuple, archive))
    for rec in records:
        def value(key):
            return str(rec.get(fields[key]) or '').strip()
        ref = value('관리번호')
        if ref not in reviewed:
            continue
        if ref not in expect:
            raise ValueError("Unexpected or duplicate park identifier")
        provider, stamp = expect.pop(ref)
        addresses = [value(k).split() for k in ('소재지도로명주소', '소재지지번주소') if value(k)]
        if (not addresses or any(len(a) < 3 or a[:2] != provider.split() for a in addresses)
                or value('제공기관명') != provider or value('데이터기준일자') != stamp):
            raise ValueError("Recheck park address, publisher and edition")
        key = value("공원명"), float(value('위도')), float(value('경도'))
        if lookup[key] != 1:
            raise ValueError("Recheck archived point")
        rows.append([ref, stamp, *key])
    if expect:
        raise ValueError("Missing park record")
    return sorted(rows)


def download():
    meta = json.loads(get(f'{ROOT}/catalog/{T.pk}/fileData.json'))
    if meta['license']['name'] != LICENSE or meta['name'] != T.title or meta['url'] != T.terms:
        raise ValueError('Recheck title and licence')
    head = json.loads(get(f'{ROOT}/download/columList.json?pk={T.pk}&ext=JSON'))
    fields = header_codes(head, T)
    n = head['totalCount']
    if not T.minimum <= n < 50000:
        raise ValueError("Recheck source coverage")

    def records():
        for off in range(0, n, 10000):
            args = dict(publicDataPk=T.pk, colNmList=head['tableVO']['colNmList'],
                        totalCount=n, svcTableNm=head['tableVO']['svcTableNm'],
                        perPage=10000, page=off // 10000 + 1)
            rows = json.loads(get(ROOT + '/download/standard.json?' + urlencode(args, doseq=True)))
            if len(rows) != min(n - off, 10000):
                raise ValueError("Incomplete park data")
            yield from rows

    source = json.loads((BASE / 'portal-leisure.json').read_bytes())['groups']['park']
    if source['license'] != LICENSE or source['url'] != T.url:
        raise ValueError("Incorrect park source")
    return review(records(), fields, source['rows'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    target = Path(__file__).with_name("park-review.json")
    body = (json.dumps(download(), ensure_ascii=False, indent=2) + "\n").encode()
    if args.check:
        if target.read_bytes().replace(b"\r\n", b"\n") != body:
            raise SystemExit("Review changes to park evidence")
    else:
        target.write_bytes(body)
