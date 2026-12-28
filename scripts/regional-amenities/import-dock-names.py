"""Refresh official rental names without keeping addresses or contact details.

python -B scripts/regional-amenities/import-dock-names.py --download [--check]
python -B tests/regional-dock-names-import.py
"""
from argparse import ArgumentParser
from datetime import date
import json
from pathlib import Path
import re
import runpy
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / "data/amenities/regional-dock-names.json"
ID = 15017319
TITLE = "전국자전거대여소표준데이터"
URL = f"https://www.data.go.kr/data/{ID}/standard.do"
LICENSE = "이용허락범위 제한 없음"
PROVINCES = {
    "경기도": "경기", "강원특별자치도": "강원", "강원도": "강원",
    "경상남도": "경남", "경상북도": "경북", "충청남도": "충남", "충청북도": "충북",
    "전북특별자치도": "전북", "전라북도": "전북", "전라남도": "전남광주",
    "광주광역시": "전남광주", "전남광주통합특별시": "전남광주",
    "부산광역시": "부산", "대구광역시": "대구", "인천광역시": "인천",
    "울산광역시": "울산", "대전광역시": "대전", "세종특별자치시": "세종시",
    "제주특별자치도": "제주",
}
UNAVAILABLE = re.compile(
    "폐쇄|미운영|미개방|미사용|임시휴|철거|예정|폐지|폐업|휴업|휴무중|중단|중지|"
    "영업종료|운영종료|운영안함|이용정지|영업정지|불가|이전중|공사중|점검중|사설|민간|민영|개인|사유지|회원전용|입주민전용"
)
PUBLIC_OPERATOR = re.compile(
    r"(?:[시군구]청|[읍면동]사무소|행정복지센터|시설관리공단|시설공단|도시관리공단|"
    r"도시공사|공원사업소|[시군구]장$|[시군구] 건설정책과$)"
)
# Some Gimhae labels append a parenthesized cadastral address. Keep only
# the published venue prefix. Never infer the name from a street address.
LOT_SUFFIX = re.compile(r"\s*\((?:[가-힣]+[시군구읍면] )?[가-힣]+[동리] [0-9]+(?:-[0-9]+)?\)$")
ADDRESS = re.compile(
    r"[0-9]+[-.][0-9]+|[0-9]+(?:번지|호실)|[0-9]{2,}동|[0-9]+호(?:$|[ )])|"
    r"[동리로길] *[0-9]+(?:$|[ )])|(?:^|[ (])[0-9]+동(?:[ )-]|$)"
)


def archived_dates(archive):
    if (archive.get("version") != 1 or archive.get("fields") !=
            ["latE6", "lonE6", "spaces", "features", "dateIndex"]):
        raise ValueError("Check bicycle archive format")
    groups = [g for g in archive["groups"] if g["id"] == ID]
    if len(groups) != 1:
        raise ValueError("Expected one rental group")
    group = groups[0]
    if group["title"] != TITLE or group["url"] != URL or group["license"] != LICENSE:
        raise ValueError("Review archived rental source")
    dates = [date.fromisoformat(day).isoformat() for day in group["dates"]]
    points = {}
    for lat, lon, _, _, index in group["rows"]:
        if (type(lat) is not int or type(lon) is not int or (lat, lon) in points
                or type(index) is not int or not 0 <= index < len(dates)
                or not 33020000 <= lat <= 38680000 or not 124480000 <= lon <= 131970000):
            raise ValueError("Invalid archived rental point")
        points[lat, lon] = dates[index]
    return points


def label(item):
    operator = item.get("INSTITUTION_NM")
    if not isinstance(operator, str) or UNAVAILABLE.search("".join(operator.split())):
        return None
    if not (PUBLIC_OPERATOR.search(operator) or
            operator == item.get("INSTT_NM") and operator.endswith(("시", "군", "구"))):
        return None
    if item.get("BCYCL_LEND_SE") not in ("유인대여소", "무인대여소", "무인\u00b7유인대여소"):
        return None
    raw = item.get("BCYCL_LEND_NM")
    if not isinstance(raw, str) or len(raw) > 100:
        return None
    name = LOT_SUFFIX.sub("", " ".join(unicodedata.normalize("NFC", raw).split()))
    if (not re.fullmatch("[가-힣0-9a-zA-Z ()\u00b7._-]{2,42}", name)
            or not re.search("[가-힣]", name) or ADDRESS.search(name)
            or len(re.findall("[0-9]", name)) >= 7
            or re.search(r"전화|연락처|문의|바이크|대여점|자전거점|https?|www[.]", name, re.I)
            or UNAVAILABLE.search(re.sub("[^가-힣]", "", name))):
        return None
    address = item.get("RDNMADR") or item.get("LNMADR")
    if not isinstance(address, str):
        return None
    parts = address.split()
    if len(parts) < 2 or parts[0] not in PROVINCES:
        return None
    province, district = PROVINCES[parts[0]], parts[1]
    suffix = "[읍면동]" if province == "세종시" else "[시군구]"
    if not re.fullmatch("[가-힣]{1,11}" + suffix, district):
        return None
    return name, province, district


def snapshot(archive, records):
    points = archived_dates(archive)
    matches = {}
    for item in records:
        try:
            key = round(float(item["LATITUDE"]) * 1e6), round(float(item["LONGITUDE"]) * 1e6)
            day = date.fromisoformat(item["REFERENCE_DATE"]).isoformat()
        except (TypeError, ValueError, OverflowError):
            continue
        if points.get(key) != day:
            continue
        # Conflicting labels on a shared pin cannot be distinguished. An
        # excluded duplicate must not be silently replaced by a safer name.
        matches.setdefault(key, set()).add(label(item))
    rows = []
    for (lat, lon), choices in sorted(matches.items()):
        if len(choices) == 1 and None not in choices:
            rows.append([lat, lon, *next(iter(choices))])
    return {"version": 1, "id": ID, "url": URL, "license": LICENSE,
            "fields": ["latE6", "lonE6", "name", "province", "district"], "rows": rows}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--download", required=True, action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--source-root", type=Path, default=ROOT,
                        help="Checkout containing the bicycle importer and its archive")
    args = parser.parse_args()
    helper = runpy.run_path(str(args.source_root / "scripts/regional-amenities/import-bicycles.py"))
    archive = args.source_root / "data/amenities/regional-bicycles.json"
    data = snapshot(json.loads(archive.read_text(encoding="utf-8")), helper["pages"](ID, TITLE))
    if len(data["rows"]) < 900:
        raise ValueError("Review rental coverage and refresh the archived points first")
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if text != TARGET.read_text(encoding="utf-8"):
            raise SystemExit("Review updated bicycle rental names")
    else:
        TARGET.write_text(text, encoding="utf-8")
    print(ID, len(data["rows"]), "official rental names")


if __name__ == "__main__":
    main()
