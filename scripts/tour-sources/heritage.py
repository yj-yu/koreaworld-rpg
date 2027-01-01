"""Extract candidate points from a complete Korea Heritage Service catalogue.

Run python scripts/tour-sources/heritage.py --fetch to cache the list from
https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1
Source attribution: 국가유산청, 국가유산검색 목록 Open API, ccbaCpno.
Use only catalogue facts. Images, descriptions, owner and administrator data
are excluded. Catalogue points are not guarantees of public entry. Check the
game's actual access geometry before selecting a candidate for a route.
"""
import argparse
import json
import re
from pathlib import Path
from xml.etree import ElementTree

CACHE = Path(__file__).resolve().parents[2] / "raw/tour-sources"
# Include local fixed heritage classes omitted by the original discovery bake.
# Avoid matching e.g. a scroll merely mentioning the name of a temple.
STRUCTURE = re.compile(
    "(?:지석묘군?|석탑|산성|읍성|향교|서원|석교|고인돌|성곽|사지|고분군?|정자|누각|"
    "대웅전|극락전|극락보전|봉수대|석등|마애불|당간지주|객사|동헌|탑비|석불|"
    "삼층탑|성지|역사|관아|관청|불탑|비각|산성지|매향비|산성터|정려각|선사유적|"
    "기념비|순절비|전적지|사찰|사당|금당|서당|사적비|기념관|성당|교회|석빙고|"
    "석조여래좌상|마애여래입상|마애여래좌상|적멸보궁|누문|홍살문|[가-힣]{2}[루정])$"
)
EXCLUDE = re.compile(
    r"해역|해저|수중|보호구역|출입|군사|비무장|개인|소장|학교|주택|가옥|고택|"
    r"사택|생가|관사|교도소|감옥|전쟁터|유물|초상|문서|기록물|동굴|서식지|"
    r"대통령|국경|병원|교정시설|[<>\u00b7\u2013\u2014]"
)
PROVINCES = set("경기 강원 충북 충남 전북 전남 경북 경남 제주 부산 대구 광주 인천 대전 울산 세종".split())


def candidates(path):
    doc = ElementTree.parse(path)
    items = doc.findall("item")
    if not items or len(items) != int(doc.findtext("totalCnt")):
        raise ValueError("Incomplete KHS catalogue")
    for item in items:
        row = {field.tag: (field.text or "").strip() for field in item}
        if row["ccbaCncl"] != "N" or row["ccbaKdcd"] in {"17", "22", "80"}:
            continue
        name = " ".join(row["ccbaMnm1"].split())
        if not name or len(name) > 31 or EXCLUDE.search(name):
            continue
        if row["ccbaKdcd"] not in {"13", "15"} and not STRUCTURE.search(name):
            continue
        province, district = row["ccbaCtcdNm"], row["ccsiName"]
        if province == "전남광주":
            province = "광주" if district.endswith("구") else "전남"
        if province not in PROVINCES or not district.endswith(("시", "군", "구")):
            continue
        lat = round(float(row["latitude"] or 0), 5)
        lon = round(float(row["longitude"] or 0), 5)
        ref = row["ccbaCpno"]
        if 33 < lat < 38.7 and 124.5 < lon < 132 and re.fullmatch(r"[0-9]{13}", ref):
            yield dict(name=name, lat=lat, lon=lon, address=f"{province} {district}",
                       source="khs", ref=ref, kind="heritage")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true")
    if parser.parse_args().fetch:
        from urllib.request import urlopen

        url = "https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1"
        with urlopen(url, timeout=90) as response:
            payload = response.read()
        CACHE.mkdir(parents=True, exist_ok=True)
        pending = CACHE / "khs-all.xml.pending"
        pending.write_bytes(payload)
        # Never overwrite a good snapshot with a truncated or paginated export.
        if not list(candidates(pending)):
            raise ValueError("No matching KHS records")
        pending.replace(CACHE / "khs-all.xml")
    selected = sorted(candidates(CACHE / "khs-all.xml"), key=lambda row: row["ref"])
    (CACHE / "heritage.json").write_text(json.dumps(selected, ensure_ascii=False), encoding="utf8")
    print(len(selected), "fixed heritage candidates")
