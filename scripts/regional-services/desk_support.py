"""Extract dated tourist desk amenities without storing raw descriptions."""

import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode

from portal_source import ROOT, LICENSE, TABLES, get, header_codes

REPO = Path(__file__).resolve().parents[2]
TABLE = TABLES["touristinfo"]
SNAPSHOT = REPO / "data/places/desk-services.json"


def fetch():
    if not re.search(r"이용허락범위\s*제한 없음", get(TABLE.terms)):
        raise ValueError("Check desk services reuse conditions")
    header = json.loads(get(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    cols = header_codes(header, TABLE)
    keys = ["관광안내소명", "시도명", "시군구명", "부가서비스정보",
            "소재지도로명주소", "위도", "경도", "데이터기준일자"]
    count = int(header["totalCount"])
    if not TABLE.minimum <= count <= 10000:
        raise ValueError("Check desk export size")
    args = dict(publicDataPk=TABLE.pk, colNmList=[cols[k] for k in keys], totalCount=count,
                svcTableNm=header["tableVO"]["svcTableNm"], perPage=10000, page=1)
    rows = json.loads(get(ROOT + "/download/standard.json?" + urlencode(args, doseq=True)))
    if not isinstance(rows, list) or len(rows) != count:
        raise ValueError("Incomplete desk export")
    for row in rows:
        yield {k: (row.get(cols[k]) or "").strip() for k in keys}


def compact(text):
    return "".join(text.split())


def source_key(row):
    try:
        return (compact(row["관광안내소명"]), round(round(float(row["위도"]), 6) * 1e6),
                round(round(float(row["경도"]), 6) * 1e6), row["데이터기준일자"])
    except (ValueError, OverflowError):
        return None


# Bit order matches the selector in regional-pass/desks/services.js.
terms = {
    'wheelchair': '휠체어대여|휠체어대여(입구)|휠체어대여(보관부스)',
    'stroller': '유모차대여|유모차대여(입구)|유모차대여(보관부스)',
    'nursing': '수유실',
    'wheelpower': '전동휠체어충전|전동휠체어충전기',
    'braille': '점자관광안내책자|점자안내도',
    'magnifier': '돋보기안경',
    'toilet': '개방화장실',
    'locker': '물품보관함|물품보관함제공',
    'luggage': '수하물보관|수화물보관|캐리어보관|짐보관',
    'mobile': '핸드폰충전|휴대폰충전|휴대전화충전|휴대폰충전기|전자기기충전',
    'wifi': '와이파이|와이파이제공|무료와이파이|무료와이파이이용|공공와이파이|wifi',
    'guidance': '문화관광해설|문화관광해설사해설|문화관광해설안내|문화관광해설사상시배치',
    'interpreting': '통역서비스',
    'interpretBooking': '관광통역(예약)',
    'guideBooking': '동행해설(예약)',
    'crutches': '목발대여',
}
labels = {w: 1 << list(terms).index(k) for (k, values) in terms.items() for w in values.split('|')}
for item in ('유모차\u00b7휠체어대여', '휠체어및유모차대여', '유모차및휠체어무료대여'):
    labels[item] = 3


def support(raw):
    clean = compact(raw).lower()
    if re.search('불가|없음|미제공|안됨|못함|종료|중단|미운영|폐쇄|준비중|폐지', clean):
        return 0
    result = 0
    for field in re.split('[+,]', clean):
        result |= labels.get(field, 0)
    return result


aliases = {}
for key, value in {
    '경상남도': '경남',
    '경상북도': '경북', '강원특별자치도': '강원', '강원도': '강원', '전북특별자치도': '전북', '전라북도': '전북',
    '경기도': '경기', '충청남도': '충남', '충청북도': '충북',
    '전남광주통합특별시': '전남광주', '전라남도': '전남', '광주광역시': '광주', '제주특별자치도': '제주',
    '대전광역시': '대전', '대구광역시': '대구', '부산광역시': '부산', '울산광역시': '울산', '인천광역시': '인천'
}.items():
    aliases[key] = aliases[value] = value


def match_province(p, source):
    return aliases.get(source) == p or (source == '전남광주통합특별시' and p in ('전남', '광주'))


def match(town, district, r):
    if not town:
        return False
    (p, region, _) = town.split('|')
    prefix, area = district.split(' ', 1)
    if area != region or (prefix != p and not (prefix == '전남광주' and p in ('전남', '광주'))):
        return False
    if not match_province(p, r['시도명']):
        return False
    return r['시군구명'] in [region, region.split()[0], compact(region)]


def road(town, address):
    (p, region, sub) = town.split('|')
    words = (address or '').split()
    if len(words) < 4 or not match_province(p, words[0]):
        return ''
    text = ' '.join(words[1:])
    if not text.startswith(region + ' '):
        return ''
    suffix = text[len(region) + 1:]
    m = re.fullmatch('(?:([가-힣]{1,9}[읍면]) )?([가-힣0-9.]{1,30}(?:로|길)) ([1-9]\\d{0,4}(?:-\\d{1,4})?)(?:\\s*\\([^()]*\\))?', suffix)
    if not m:
        return ''
    (locality, name, building) = m.groups()
    if not re.search('[가-힣]', name[:-1]) or ((locality or sub.endswith(('읍', '면'))) and locality != sub):
        return ''
    return ' '.join(t for t in m.groups() if t)


def select(register, records):
    groups = defaultdict(list)
    point_dates = Counter()
    for record in records:
        key = source_key(record)
        if key is not None:
            groups[key].append(record)
            point_dates[key[1:]] += 1
    selected = []
    buildings = Counter()
    for row, town in zip(register["rows"], register["towns"], strict=True):
        area, name, lat, lon, day = row[:5]
        district = register["districts"][area]
        candidates = groups[compact(name), lat, lon, day]
        # Directional labels can collapse to one map pin in the upstream import.
        if len(candidates) != 1 or point_dates[lat, lon, day] != 1:
            continue
        raw = candidates[0]
        # Count shared buildings even for addresses outside our display grammar,
        # for example 문화의거리 28. Never publish this unfiltered comparison key.
        parts = raw["소재지도로명주소"].split(maxsplit=1)
        building = compact(re.sub(r"\([^()]*\)", "", parts[1])) if len(parts) == 2 else ""
        if building:
            buildings[district, building] += 1
        selected.append((row, district, town, building, raw))
    for row, district, town, building, raw in selected:
        if row[4] < "2025-01-01" or not match(town, district, raw):
            continue
        if building and buildings[district, building] != 1:
            continue
        address = road(town, raw["소재지도로명주소"])
        mask = support(raw["부가서비스정보"])
        if mask or address:
            yield [*row[1:5], address, mask]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    areas = subprocess.check_output(["node", "scripts/journey/desk-register.mjs", "--source-areas"], cwd=REPO)
    items = list(select(json.loads(areas), fetch()))
    if len(items) < 350:
        raise ValueError("Review desk coverage")
    snapshot = dict(version=1, source=TABLE.url, terms=TABLE.terms, license=LICENSE, rows=items)
    body = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        if SNAPSHOT.read_text(encoding="utf8") != body:
            raise ValueError("Review the dated desk service snapshot")
    else:
        SNAPSHOT.write_text(body, encoding="utf8", newline="\n")
    print(len(items), "dated tourist desk records")
