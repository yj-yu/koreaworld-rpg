"""Read the local heritage register. Do not cache raw portal records."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
from urllib.parse import urlencode

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "regional-services"))
from portal_source import get, ROOT, LICENSE

ID = 15021147
TITLE = "전국향토유산표준데이터"
SOURCE = f"{ROOT}/data/{ID}/standard.do"
TARGET = HERE.parents[1] / "data/places/local-heritage.json"
KINDS = {
    "유형문화유적": 0, "유형문화유산": 0, "기념물": 1,
    "무형문화유적": 2, "무형문화유산": 2, "민속자료": 3, "민속문화유산": 3,
}
FIELDS = {"향토유산명", "향토유산구분", "조성시대", "위도", "경도", "지정일자",
          "소재지지번주소", "소재지도로명주소", "데이터기준일자"}
ERAS = ["청동기", "삼국", "통일신라", "고려", "조선", "근대", "일제강점기", "현대"]


def harvest(read=get):
    if not re.search(r"이용허락범위\s*제한 없음", read(f"{ROOT}/data/{ID}/fileData.do")):
        raise ValueError("Review source license")
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={ID}&ext=JSON"))
    fields = {c["columNm"]: c["columCode"] for c in header["columList"]}
    total = int(header["totalCount"])
    if header["fileName"] != TITLE or not FIELDS <= fields.keys() or not 3500 <= total <= 10000:
        raise ValueError("Review register schema or coverage")
    table = header["tableVO"]
    params = dict(publicDataPk=ID, colNmList=table["colNmList"], totalCount=total,
                  svcTableNm=table["svcTableNm"], perPage=10000, page=1)
    items = json.loads(read(ROOT + "/download/standard.json?" + urlencode(params, doseq=True)))
    if not isinstance(items, list) or len(items) != total:
        raise ValueError("Incomplete national register")
    for item in items:
        yield {k: str(item.get(fields[k]) or "").strip() for k in FIELDS}


def era(value):
    # Do not guess from the designation date, dynasty names inside a title
    # or compound descriptions that span multiple periods.
    simple = re.sub(r"\s+", "", value)
    for i, label in enumerate(ERAS, 1):
        if simple in {label, label+"시대", label+"시기"}:
            return i
    return 0


def project(row):
    name = " ".join(unicodedata.normalize("NFC", row["향토유산명"]).split())
    name = re.sub(r"[\u00b7\u2013\u2014]", ",", name)
    kind = KINDS.get(row["향토유산구분"])
    if (kind is None or not 2 <= len(name) <= 90 or not name.isprintable()
            or not re.search("[가-힣]", name)
            or re.search(r"[<>@]|해제|말소|https?:|(?:\d[\s-]*){8}", name, re.I)):
        return None
    try:
        lat, lon = float(row["위도"]), float(row["경도"])
        ref = date.fromisoformat(row["데이터기준일자"])
        designated = date.fromisoformat(row["지정일자"])
    except (ValueError, OverflowError):
        return None
    if not (33 < lat < 39 and 124 < lon < 132 and 1900 <= designated.year
            and designated <= ref and ref.year >= 2023):
        return None
    # Only the jurisdiction tokens are needed for checking coordinates.
    addresses = [row[k].split()[:3] for k in ("소재지지번주소", "소재지도로명주소") if row[k]]
    if not addresses:
        return None
    return [lat, lon, addresses, name, kind, era(row["조성시대"]), designated.isoformat(), ref.isoformat()]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows = [p for r in harvest() if (p := project(r))]
    data = subprocess.run(["node", str(HERE / "districts.mjs")], check=True,
                          input=json.dumps(rows).encode(), stdout=subprocess.PIPE)
    groups = json.loads(data.stdout)
    snapshot = dict(version=1, url=SOURCE, license=LICENSE, groups=groups)
    if args.check:
        if json.loads(TARGET.read_text(encoding="utf8")) != snapshot:
            raise ValueError("Review changes to local heritage")
    else:
        TARGET.write_bytes((json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))+"\n").encode())
    print(len(groups), "districts,", sum(len(group) for group in groups.values()), "records")


if __name__ == "__main__":
    main()
