"""Stream the 2026-09-14 NAQS file and emit district aggregates only."""
from argparse import ArgumentParser
from collections import defaultdict
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

TABLE = "https://www.data.go.kr/catalog/15050404/fileData.json"
SERVICE = "https://data.mafra.go.kr/opendata/data/"
OFFICE = "20181019000000000974"
SERIAL = 10
DAY = "2026-09-14"
DIGEST = "d5c6bef4ce22d3e2364539a10e65e1382599446b22f2bf6a8d47f51af0532537"
TARGET = Path(__file__).resolve().parents[2] / "data/places/crop-register.json"
PROVINCE = {
    "경기도": "경기", "경상북도": "경북", "경상남도": "경남", "전북특별자치도": "전북",
    "강원특별자치도": "강원", "충청남도": "충남", "충청북도": "충북", "부산광역시": "부산",
    "울산광역시": "울산", "인천광역시": "인천", "대전광역시": "대전", "대구광역시": "대구",
    "제주특별자치도": "제주",
}


def district(location):
    address = location.split()
    if address and address[0] == "세종특별자치시":
        return "세종 세종시"
    if len(address) < 2 or not re.fullmatch(r"[가-힣]{1,9}[시군구]", address[1]):
        return None
    province, county = address[:2]
    if province == "전남광주통합특별시":
        label = "광주" if county.endswith("구") else "전남"
    else:
        label = PROVINCE.get(province)
    return label + " " + county if label else None


def aggregate(rows):
    # A certificate can cover many rows. Neither rows nor certificate numbers
    # measure individual farms, production quantity or currently available food.
    grouped = defaultdict(set)
    count = 0
    for fields in rows:
        count += 1
        if len(fields) != 5:
            raise ValueError("Check the register layout")
        code, location, crop = (value.strip() for value in fields[:3])
        region = district(location)
        if region and re.search(r"[0-9]", code) and re.fullmatch(r"[가-힣0-9() ]{1,25}", crop):
            grouped[region, crop].add(code)
    return count, [[region, crop, len(codes)]
                   for (region, crop), codes in sorted(grouped.items()) if len(codes) >= 3]


def download():
    with urlopen(TABLE, timeout=30) as response:
        licence = json.load(response)["license"]["name"]
    if licence != "이용허락범위 제한 없음":
        raise ValueError("Recheck redistribution terms")
    page = SERVICE + "indexOpenDataDetail.do?data_id=" + OFFICE
    with urlopen(page, timeout=30) as response:
        if not any(f"filedownload('{OFFICE}', 'file', '{SERIAL}')" in line and
                   "인증농가 현황_20260914.csv" in line
                   for line in response.read().decode("utf-8").splitlines()):
            raise ValueError("Review the release date")
    form = urlencode(dict(data_id=OFFICE, file_ty_code="file", file_sn=SERIAL)).encode()
    digest = sha256()

    def lines(stream):
        for raw in stream:
            digest.update(raw)
            if raw.strip():
                yield raw.decode("cp949").rstrip("\r\n")

    with urlopen(SERVICE + "downloadOpenDataWebFile.do", form, timeout=60) as response:
        rows = csv.reader(lines(response))
        if next(rows) != ["인증번호", "소재지", "품목", "재배면적(㎡)", "생산계획량(톤)"]:
            raise ValueError("New source columns")
        count, result = aggregate(rows)
    if digest.hexdigest() != DIGEST or count != 623371:
        raise ValueError("Review changed source before building regional records")
    return dict(version=1, file=page, release=DAY, serial=SERIAL, digest=DIGEST,
                terms=TABLE, licence=licence, inputRows=count, records=result)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--download", required=True, action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = download()
    encoded = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if TARGET.read_bytes() != encoded:
            raise SystemExit("District data changed")
    else:
        TARGET.write_bytes(encoded)
    print(len(data["records"]), "district and crop combinations")
