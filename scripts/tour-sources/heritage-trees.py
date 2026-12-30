"""Select public village trees for offline site and road review.

Source: local governments via 전국보호수표준데이터 (이용허락범위 제한 없음).
https://www.data.go.kr/data/15013194/standard.do
Run python scripts/tour-sources/heritage-trees.py --fetch to cache the records.
These are protected trees as of each record's reference date. A public owner
is not a guarantee of pedestrian access. Never infer visitor hours or tree age.
"""
import argparse
import json
import re
from pathlib import Path

CACHE = Path(__file__).resolve().parents[2] / "raw/tour-sources"
VILLAGE = re.compile(r"(?:^|\s)([가-힣][가-힣0-9]+[리동])(?=\s|$)")
UNSAFE = re.compile(r"학교|군사|부대|보호구역|사유지|병원|묘지|출입|염전|철도|공장|종교")
CODE = re.compile(r"[0-9A-Za-z가-힣 _./()-]+")


def coordinate(value, minimum, maximum):
    try:
        number = float(value)
    except (ValueError, TypeError):
        return None
    return round(number, 6) if minimum < number < maximum else None


def extract(rows):
    latest = {}
    for row in rows:
        code = (row["APPN_NO"] or "").strip()
        agency = row["INSTT_CODE"]
        date = row["REFERENCE_DATE"]
        if not agency or not CODE.fullmatch(code) or not date:
            continue
        key = (agency, code)
        if key not in latest or latest[key]["REFERENCE_DATE"] < date:
            latest[key] = row
    for (agency, code), row in sorted(latest.items()):
        if row["OWNER_SE"] != "공공" or row["NRSTR_TRMNAT_DATE"]:
            continue
        address = row["LNMADR"] or ""
        if UNSAFE.search(address + (row["LNDCGR"] or "")):
            continue
        village = VILLAGE.search(address)
        if not village or not row["SIGNGU_NM"] or row["SIGNGU_NM"] not in address:
            continue
        lat = coordinate(row["LATITUDE"], 33, 38.7)
        lon = coordinate(row["LONGITUDE"], 124.5, 132)
        if lat is None or lon is None:
            continue
        # The district and village qualify the label. Do not infer species
        # from conflicting common and scientific names in the published rows.
        yield dict(name=village[1] + " 보호수", lat=lat, lon=lon,
                   address=address, source="15013194", kind="tree",
                   ref=f"{agency}:{row['REFERENCE_DATE']}:{code}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true")
    if parser.parse_args().fetch:
        from civic import download

        rows = download("15013194", "APPN_NO")
        CACHE.mkdir(parents=True, exist_ok=True)
        (CACHE / "15013194.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf8")
    data = json.loads((CACHE / "15013194.json").read_text(encoding="utf-8-sig"))
    candidates = list(extract(data if isinstance(data, list) else data["records"]))
    (CACHE / "heritage-local.json").write_text(json.dumps(candidates, ensure_ascii=False), encoding="utf8")
    print(len(candidates), "public protected trees for review")
