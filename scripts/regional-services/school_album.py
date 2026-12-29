"""Bake one compact table per province without introducing new map destinations."""

import argparse
from collections import defaultdict
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re

from school_source import download, providers

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/journey/school-years"
# Require both fields. The portal can contain previous names alongside the
# current office's records after a reorganisation. Keep only the reviewed one.
REGIONS = {
    ("41", "경기도"): "경기", ("51", "강원특별자치도"): "강원",
    ("43", "충청북도"): "충북", ("44", "충청남도"): "충남",
    ("52", "전북특별자치도"): "전북", ("46", "전남광주통합특별시"): "전남",
    ("47", "경상북도"): "경북", ("48", "경상남도"): "경남",
    ("50", "제주특별자치도"): "제주",
}
LEVELS = ["초등학교", "중학교", "고등학교"]


def city_ids():
    source = (ROOT / "public/journey/city-data.js").read_text("utf8")
    data = json.loads(source.split("export const CITY_DATA = ")[1].strip().removesuffix(";"))
    return {c["id"] for c in data["cities"]}


def authorized(row, offices):
    main = row["CTPV_ED_NM"]
    if main != row["CTPV_NM"] + "교육청":
        return False
    if main in offices:
        return True
    # District providers use both short names and names prefixed with
    # either the province or the parent office. Compare the entire name.
    local = row["ED_NM"].removeprefix(main).strip().removeprefix(row["CTPV_NM"])
    return main + " " + row["CTPV_NM"] + local in offices


def school(row, offices, cities):
    region = REGIONS.get((row["CTPV_CD"], row["CTPV_NM"]))
    if not region or not authorized(row, offices):
        return
    # The register repeats a district code for Cheongdo and Yecheon.
    # Use names validated against the City stamp list, never the number alone.
    if not re.fullmatch(r"[0-9]{3}", row["SGG_CD"]):
        return
    district = row["SGG_NM"].split(" ")[0]
    if region + " " + district not in cities:
        return
    name = re.sub(r"^(?:\(구\)|구[.)])\s*", "", row["CLS_CO_NM"].strip())
    name = name.replace("\u00b7", ", ")
    if not re.fullmatch("[가-힣AB() ,]{2,36}", name):
        return
    try:
        year = int(row["CLS_CO_YR"])
        level = LEVELS.index(row["SCHL_RK_SE_NM"])
        reference = date.fromisoformat(row["CRTR_YMD"])
    except (TypeError, ValueError):
        return
    if 1900 <= year <= reference.year and date(2025, 1, 1) <= reference <= date(2026, 12, 31):
        return region, district, name, year, level, reference.isoformat()


def group(rows, offices, cities):
    records = defaultdict(set)
    for row in rows:
        item = school(row, offices, cities)
        if item:
            region, district, name, *facts = item
            records[region, district, name].add(tuple(facts))
    result = defaultdict(lambda: defaultdict(list))
    for (region, district, name), entries in sorted(records.items()):
        # Do not turn duplicate or disputed years into separate schools.
        if len({(year, level) for year, level, _ in entries}) != 1:
            continue
        year, level, reference = max(entries)
        result[region][district].append([year, name, level, reference])
    return result


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def files(groups):
    listing = []
    for region, districts in groups.items():
        dates = sorted({row[3] for rows in districts.values() for row in rows})
        table = [[name, [[y, n, k, dates.index(d)] for y, n, k, d in sorted(rows)]]
                 for name, rows in districts.items()]
        data = encode([region, dates, table])
        if len(data) > 12288:
            raise ValueError("Review school page budget")
        key = sha256(data).hexdigest()[:20]
        listing.append([region, key, [name for name, _ in table]])
        yield key + ".json", data
    index = encode({"version": 1, "regions": listing})
    if len(index) > 4096:
        raise ValueError("Review school index budget")
    yield "index.json", index


def build(rows, offices, check):
    groups = group(rows, offices, city_ids())
    count = sum(len(entries) for g in groups.values() for entries in g.values())
    districts = [name for g in groups.values() for name in g]
    if len(groups) != len(REGIONS) or len(districts) < 100 or count < 900:
        raise ValueError("Review education coverage")
    pages = dict(files(groups))
    if check:
        if set(pages) != {p.name for p in OUTPUT.glob("*.json")}:
            raise ValueError("School page set has changed")
        for name, data in pages.items():
            if (OUTPUT / name).read_bytes() != data:
                raise ValueError("Unexpected school page: " + name)
    else:
        OUTPUT.mkdir(exist_ok=True)
        for name, data in pages.items():
            (OUTPUT / name).write_bytes(data)
    print(len(rows), "source rows", count, "records", len(districts), "districts",
          sum(d.endswith("군") for d in districts), "counties",
          len(pages["index.json"]), "index bytes", max(map(len, pages.values())), "max page")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    permissions = providers()
    build(download(), permissions, args.check)
