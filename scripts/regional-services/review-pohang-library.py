"""Check the paired Pohang library records, without exporting addresses."""
import argparse
from collections import Counter
import json
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, TABLES, get, header_codes

TABLE = TABLES["library"]
EXPECTED = {
    "신광면/비학산 작은도서관": ("북구 신광면", 36.006779, 129.355179, 40, 7855),
    "어린이영어도서관": ("남구", 36.006779, 129.355121, 43, 27492),
}


def review(items, columns):
    seen = Counter()
    for raw in items:
        def field(label):
            return str(raw.get(columns[label]) or "").strip()

        name = field("도서관명")
        if name not in EXPECTED or field("시군구명") != "포항시":
            continue
        seen[name] += 1
        district, *facts = EXPECTED[name]
        prefix = ("경상북도 포항시 " + district).split()
        address = field("소재지도로명주소").split()
        if (address[:len(prefix)] != prefix or len(address) <= len(prefix)
                or field("제공기관명") != "경상북도 포항시"
                or field("데이터기준일자") != "2026-03-05"
                or field("도서관유형") != "공공도서관"):
            raise ValueError("Review the reported district, edition and operator")
        if [round(float(field("위도")), 6), round(float(field("경도")), 6),
                int(field("열람좌석수")), int(field("자료수(도서)"))] != facts:
            raise ValueError("Review the published coordinates and holdings")
    if seen != Counter(EXPECTED.keys()):
        raise ValueError("Missing or duplicate Pohang record")


def check():
    meta = json.loads(get(f"{ROOT}/catalog/{TABLE.pk}/fileData.json"))
    if (meta["license"]["name"] != LICENSE or meta["name"] != TABLE.title
            or meta["url"] != TABLE.terms):
        raise ValueError("Review public library source terms")
    header = json.loads(get(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    columns = header_codes(header, TABLE)
    total = header["totalCount"]
    if not TABLE.minimum <= total <= 10000:
        raise ValueError("Review export coverage")
    source = header["tableVO"]
    args = dict(publicDataPk=TABLE.pk, colNmList=source["colNmList"], totalCount=total,
                svcTableNm=source["svcTableNm"], perPage=10000, page=1)
    items = json.loads(get(ROOT + "/download/standard.json?" + urlencode(args, doseq=True)))
    if len(items) != total:
        raise ValueError("Incomplete library register")
    review(items, columns)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", required=True, action="store_true")
    parser.parse_args()
    check()
