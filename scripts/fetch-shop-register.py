# Shops of the national shop register outside Seoul, ground floor to third floor -> raw/shops/register-korea.jsonl
#   Source: 소상공인시장진흥공단 상가(상권)정보 (KOGL type 1, https://www.data.go.kr/data/15083033/fileData.do, one zip with a CSV for each province)
#   Used by scripts/build-regional-shops.mjs. Addresses, telephone numbers and register numbers are not kept, only the
#   names of the city, the district and the street, which branch names are made of.
#   Kinds that have no shop window are left out: companies, consultants, cleaners, staffing, mail order, funeral halls, warehouses.
# Use: python3 scripts/fetch-shop-register.py ZIP
import csv, io, json, os, re, sys, zipfile
from concurrent.futures import ProcessPoolExecutor

ZIP, OUT = sys.argv[1], 'raw/shops/register-korea.jsonl'
FLOOR = {'': 0, '1': 1, '2': 2, '3': 3}
GROUPS = {'I1', 'I2', 'G2', 'L1', 'P1', 'Q1', 'R1', 'S2'}
# Offices and services people do walk into from the street
ALSO = {'사진촬영업', '세무사', '법무사', '동물병원', '여행사', '만화방', '복사업', '의류 대여업', '명함/간판/광고물 제작', '인테리어 디자인업'}
NOT = {'구내식당', '펜션', '캠핑/글램핑', '기숙사/고시원', '장례식장', '화장터/묘지/납골당', '교육컨설팅업', '기타 교육지원 서비스업', '직원 훈련기관',
       '청소년 수련시설', '낚시터 운영업', '수상/해양 레저업', '출장 음식 서비스업', '이동 음식업', '주유소', '가스 충전소', '그 외 기타 숙박업', '결혼 상담 서비스업'}


def places(a):
    """Words a branch name of this shop can be made of: 광주, 동구, 충장로, 충장."""
    out = set()
    for w in a[12].split() + a[14].split() + [a[16], a[18], a[26].split(' ')[-1], a[30]]:
        w = re.sub(r'\d.*$', '', w)
        for v in (w, re.sub(r'(특별자치도|특별자치시|통합특별시|광역시|특별시|[시군구동읍면로길])$', '', w)):
            if len(v) > 1:
                out.add(v)
    return sorted(out)


def read(name):
    out = []
    with zipfile.ZipFile(ZIP) as z:
        rows = csv.reader(io.TextIOWrapper(z.open(name), 'utf-8-sig'))
        next(rows)
        for a in rows:
            if len(a) < 39 or a[35].strip() not in FLOOR or a[8] in NOT or a[3] not in GROUPS and a[8] not in ALSO:
                continue
            try:
                lat, lon = round(float(a[38]), 6), round(float(a[37]), 6)
            except ValueError:
                continue
            out.append(json.dumps([lat, lon, FLOOR[a[35].strip()], a[3], a[6], a[8], a[1], a[2], places(a)], ensure_ascii=False))
    return out


if __name__ == '__main__':
    with zipfile.ZipFile(ZIP) as z:
        names = sorted(n for n in z.namelist() if n.endswith('.csv') and '_서울_' not in n)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    total = 0
    with ProcessPoolExecutor(3) as pool, open(OUT, 'w', encoding='utf-8') as f:
        for rows in pool.map(read, names):
            f.write('\n'.join(rows) + '\n')
            total += len(rows)
    print(total, 'shops from', len(names), 'files')
