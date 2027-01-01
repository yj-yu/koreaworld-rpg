"""Verify or regenerate the district sorting packs for township board games."""
from argparse import ArgumentParser
from collections import defaultdict
from json import dumps, loads
from pathlib import Path
from subprocess import check_output

from source import download, records

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / 'public/data/parcel-codes'
REGIONS = {
    "강원": "gw", "경기": "gg", "경남": "gn", "경북": "gb", "대구": "dg",
    "부산": "bs", "울산": "us", "인천": "ic", "전남": "jn", "전북": "jb",
    "제주": "jj", "충남": "cn", "충북": "cb",
}


def pages(office_rows, towns):
    allowed = {(province, district) for province, district, _ in towns}
    grouped = defaultdict(set)
    for province, district, name, code in office_rows:
        if (province, district) in allowed:
            grouped[province, district].add((name, code))
    if set(grouped) != allowed:
        raise ValueError("Review unmatched locker districts")
    data = {}
    for province, district in sorted(grouped):
        entries = sorted(grouped[province, district])
        if len({code for _, code in entries}) < 2:
            raise ValueError("Need two distinct postcodes per puzzle")
        page = data.setdefault(REGIONS[province], {"version": 1, "province": province, "groups": []})
        page["groups"].append([district, entries])
    return data


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    script = Path(__file__).with_name("towns.mjs")
    towns = loads(check_output(["node", str(script), "--dump"], cwd=ROOT))
    data = pages(records(download()), towns)
    if set(data) != set(REGIONS.values()) or len(towns) != 255:
        raise ValueError("Review province and board counts")
    if not args.check:
        PAGES.mkdir(parents=True, exist_ok=True)
    for slug, contents in data.items():
        payload = (dumps(contents, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        path = PAGES / (slug + ".json")
        if args.check:
            if path.read_bytes() != payload:
                raise ValueError("Refresh " + slug)
        else:
            path.write_bytes(payload)
    groups = [record for page in data.values() for record in page["groups"]]
    print(len(towns), "boards", len(groups), "districts",
          sum(len(entries) for _, entries in groups), "office codes")


if __name__ == "__main__":
    main()
