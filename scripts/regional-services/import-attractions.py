"""Use data.go.kr standard records for officially listed tourism destinations.

python -B scripts/regional-services/import-attractions.py --download [--check]
"""

import argparse
import importlib.util
import json
from pathlib import Path
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get

TABLE = Table(15021141, "전국관광지정보표준데이터", "관광지명", 650)
FILE = Path(__file__).resolve().parents[2] / "data/places/portal-attractions.json"
# Share coordinate plausibility, closure and label filtering with the other
# national standards. Tourism tables identify regions by supplying agency.
spec = importlib.util.spec_from_file_location("portal", Path(__file__).with_name("import-portal.py"))
portal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portal)


def project(row):
    if row["TRRSRT_SE"] not in {"관광지", "관광단지"}:
        raise ValueError("Review tourism classifications")
    area = row["INSTT_NM"].split()[0]
    if area == "구미도시공사":
        area = "경상북도"
    return {"name": row["TRRSRT_NM"], "province": area, "date": row["REFERENCE_DATE"],
            "lat": row["LATITUDE"], "lon": row["LONGITUDE"]}


def download():
    if LICENSE not in get(TABLE.terms):
        raise ValueError("Review conditions at " + TABLE.terms)
    head = json.loads(get(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    size = int(head["totalCount"])
    if head["fileName"] != TABLE.title or not TABLE.minimum <= size <= 10000:
        raise ValueError("Unexpected tourism export")
    query = {"publicDataPk": TABLE.pk, "colNmList": head["tableVO"]["colNmList"],
             "totalCount": size, "svcTableNm": head["tableVO"]["svcTableNm"],
             "perPage": 10000, "page": 1}
    data = json.loads(get(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
    if len(data) != size:
        raise ValueError("Incomplete tourism export")
    return portal.snapshot(TABLE, list(map(project, data)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = download()
    text = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if FILE.read_text(encoding="utf-8") != text:
            raise SystemExit("Tourism data changed, review before refreshing")
    else:
        FILE.write_text(text, encoding="utf-8")
    print(result["inputRows"], "read,", len(result["rows"]), "regional tourism destinations")
