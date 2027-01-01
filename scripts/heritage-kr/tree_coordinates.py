"""Verify the reviewed coordinates against both public sources, optionally apply.

The original joins sometimes contain parcel coordinates far outside the county.
Require unique designation numbers from both sources, the same parcel, species
and measurements. Never infer a location by converting a suspicious number.
"""
import argparse
import csv
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlencode

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data" / "heritage"
sys.path.insert(0, str(HERE.parent / "regional-services"))
from portal_source import ROOT, get

REVISION = "d8a664a2bc963178bbb66443703524f3ffc1c873"
BLOB = "aed16238e084094db08e3d58bf4b9d78e0b8ac52"
TABLE = 15013194


def register():
    html = get(f"https://raw.githubusercontent.com/cirmax82-beep/boho-finder/{REVISION}/index.html")
    raw = html.encode()
    if hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest() != BLOB:
        raise ValueError("Review changed register snapshot")
    line, = [s for s in html.splitlines() if s.startswith("  const D = ")]
    data = json.loads(line.split(" = ", 1)[1].rstrip(";"))
    if data["baseYear"] != 2025:
        raise ValueError("Review inventory year")
    for row in data["rows"]:
        yield {key: data["tables"][key][value] if key in data["tables"] else value
               for key, value in zip(data["cols"], row, strict=True)}


def portal():
    if not re.search(r"이용허락범위\s*제한 없음", get(f"{ROOT}/data/{TABLE}/standard.do")):
        raise ValueError("Review terms of use")
    header = json.loads(get(f"{ROOT}/download/columList.json?pk={TABLE}&ext=JSON"))
    total = int(header["totalCount"])
    if header["fileName"] != "전국보호수표준데이터" or not 10000 <= total <= 50000:
        raise ValueError("Review table identity and size")
    table = header["tableVO"]
    size = 10000
    query = dict(publicDataPk=TABLE, colNmList=table["colNmList"], totalCount=total,
                 svcTableNm=table["svcTableNm"], perPage=size)
    for offset in range(0, total, size):
        query["page"] = 1 + offset // size
        rows = json.loads(get(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
        if not isinstance(rows, list) or len(rows) != min(size, total - offset):
            raise ValueError("Incomplete page")
        yield from rows


def clean(value):
    return "".join(str(value or "").split())


def index(rows, columns, wanted):
    selected = {}
    for row in rows:
        province, county, number = (clean(row[k]) for k in columns)
        key = province[:2], county, number
        if key in wanted:
            if key in selected:
                raise ValueError(f"Ambiguous designation {key}")
            selected[key] = row
    if selected.keys() != wanted:
        raise ValueError(f"Missing designations {wanted - selected.keys()}")
    return selected


def coordinates(row, x="lat", y="lon"):
    return Decimal(str(row[x])), Decimal(str(row[y]))


def verify(repair, forest, standard, local):
    if forest["cnt"] != 1 or forest["cmatch"] != "lot" or standard["TREE_CO"] != "1":
        return False
    if standard.get("NRSTR_TRMNAT_DATE") or standard["NRSTR_TYPE"] == "희귀목":
        return False
    # Read full addresses only in memory. Do not log or export them.
    lot = clean(forest["lot"])
    if not re.fullmatch(r"산?\d+(?:-\d+)?", lot):
        return False
    suffix = clean(forest["sgg"]) + clean(forest["emd"]) + clean(forest["ri"]) + lot
    if not clean(standard["LNMADR"]).endswith(suffix):
        return False
    height = Decimal(standard["TREE_HG"])
    girth = Decimal(standard["BREAST_HG_CRCMFRNC"])
    return (
        forest["sido"] == repair["province"] == local["province"]
        and forest["sgg"] == local["county"]
        and forest["emd"] == local["town"] and forest["ri"] == local["village"]
        and forest["sp"] == standard["TREE_KND"] == local["species"]
        and height == Decimal(str(forest["h"])) == Decimal(local["height_m"])
        and Decimal(str(forest["girth"])) == Decimal(local["girth_cm"]) in (girth, girth * 100)
        and local["count"] == "1"
        and coordinates(forest, "lat", "lng") == coordinates(repair, "previous_lat", "previous_lon")
        and coordinates(standard, "LATITUDE", "LONGITUDE") == coordinates(repair)
        and standard["REFERENCE_DATE"] == repair["reference_date"]
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="update only verified coordinate cells")
    options = parser.parse_args()
    with (DATA / "tree-coordinate-repairs.csv").open(encoding="utf8") as file:
        repairs = list(csv.DictReader(file))
    keys = [(r["province"][:2], r["county"], r["designation"]) for r in repairs]
    if not keys or len(keys) != len(set(keys)):
        raise ValueError("Missing or duplicate repair")
    forest = index(register(), ("sido", "sgg", "no"), set(keys))
    standard = index(portal(), ("CTPRVN_NM", "SIGNGU_NM", "APPN_NO"), set(keys))
    path = DATA / "protected-trees.csv"
    lines = path.read_text(encoding="utf8").splitlines()
    rows = list(csv.DictReader(lines))
    if len(rows) + 1 != len(lines):
        raise ValueError("Expected one tree per line")
    for key, repair in zip(keys, repairs):
        old = coordinates(repair, "previous_lat", "previous_lon")
        new = coordinates(repair)
        matches = [i for i, row in enumerate(rows) if coordinates(row) in (old, new)]
        if len(matches) != 1 or old == new:
            raise ValueError(f"Ambiguous coordinates {key}")
        i = matches[0]
        if not verify(repair, forest[key], standard[key], rows[i]):
            raise ValueError(f"Source mismatch {key}")
        if coordinates(rows[i]) != new:
            if not options.apply:
                raise ValueError(f"Reapply corrections for {key}")
            prefix = lines[i + 1].rsplit(",", 2)[0]
            lines[i + 1] = f"{prefix},{new[0]},{new[1]}"
    if options.apply:
        path.write_text("\n".join(lines) + "\n", encoding="utf8", newline="\n")
    print(f"{len(keys)} protected tree locations verified")


if __name__ == "__main__":
    main()
