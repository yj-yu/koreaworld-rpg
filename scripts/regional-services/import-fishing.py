"""Build historical fishing-place markers from the national standard table.

python -B scripts/regional-services/import-fishing.py --download [--check]

The reference dates belong to the individual records. The date on the
portal's catalogue does not establish that a site is currently operating.
"""

import argparse
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get


TABLE = Table(15021144, "전국낚시터정보표준데이터", "낚시터명", 380)
TERMS = f"{ROOT}/catalog/{TABLE.pk}/standard.json"
TARGET = Path(__file__).resolve().parents[2] / "data/places/regional-fishing.json"
OUTDOOR = {"저수지", "바다", "계곡", "평지"}
INDOOR = re.compile("실내|카페|까페|피싱방|낚시방|스크린|키즈|게임장")
spec = importlib.util.spec_from_file_location("portal", Path(__file__).with_name("import-portal.py"))
portal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portal)


def project(item):
    # "Other" includes indoor fishing cafes and has no reliable outdoor flag.
    name = item["FSHLC_NM"] or ""
    if item["FSHLC_TYPE"] not in OUTDOOR or INDOOR.search("".join(name.split())):
        return None
    # Some local authorities provide a city name without the province in both
    # address fields. Use their supplying authority only if neither is usable.
    for field in ("RDNMADR", "LNMADR", "INSTT_NM"):
        tokens = (item.get(field) or "").strip().split()
        if not tokens:
            continue
        province = tokens[0].replace("전라", "전")
        if province.startswith("서울"):
            return None
        if province.startswith(tuple(portal.ENVELOPES)):
            return {"name": name, "province": province, "date": item["REFERENCE_DATE"],
                    "lat": item["LATITUDE"], "lon": item["LONGITUDE"]}
    return None


def download(read=get):
    terms = json.loads(read(TERMS))
    if terms.get("name") != TABLE.title or terms.get("license", {}).get("name") != LICENSE:
        raise ValueError("Recheck licence and source " + TERMS)
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    total = int(header["totalCount"])
    if header["fileName"] != TABLE.title or not TABLE.minimum <= total <= 10000:
        raise ValueError("Unexpected fishing export")
    table = header["tableVO"]
    query = {"publicDataPk": TABLE.pk, "colNmList": table["colNmList"],
             "totalCount": total, "svcTableNm": table["svcTableNm"], "perPage": 10000, "page": 1}
    data = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
    if not isinstance(data, list) or len(data) != total:
        raise ValueError("Incomplete fishing export")
    records = [row for item in data if (row := project(item))]
    result = portal.snapshot(TABLE, records)
    # The visible period label must be reviewed before accepting later data.
    if any(not "2017" <= value[:4] <= "2020" for value in result["dates"]):
        raise ValueError("Review fishing reference dates and update the displayed period")
    return {**result, "version": 1, "fields": ["name", "lat", "lon"], "terms": TERMS, "inputRows": total}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    snapshot = download()
    text = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if TARGET.read_text(encoding="utf-8") != text:
            raise SystemExit("Fishing data changed, review before refreshing")
    else:
        TARGET.write_text(text, encoding="utf-8")
    print(snapshot["inputRows"], "read,", len(snapshot["rows"]), "regional fishing locations", snapshot["dates"])
