"""Keep product groups only for daily, permanent traditional markets."""

import argparse
import hashlib
import json
from pathlib import Path
import runpy

from portal_source import LICENSE, TABLES, download

DATA = Path(__file__).resolve().parents[2] / "data/places"
TABLE = TABLES["traditional"]
GROUPS = ("농산물", "축산물", "수산물", "가공식품", "음식점업", "의류/신발", "가정용품", "근린생활서비스", "기타소매업")
validate = runpy.run_path(str(Path(__file__).with_name("import-portal.py")))["validate"]


def extract(snapshot, records):
    if snapshot["url"] != TABLE.url or snapshot["license"] != LICENSE:
        raise ValueError("Unexpected traditional market source")
    pins = {tuple(row): i for i, row in enumerate(snapshot["rows"])}
    eligible = {}
    exclude = set()
    for row in records:
        point = validate(row)
        if not point:
            continue
        date, *key = point
        index = pins.get(tuple(key))
        if index is None:
            continue
        # A mixed market already has a scheduled calendar. Do not infer
        # a five-day event from a daily listing or offer game stalls here.
        if row["type"] != "상설장" or row["cycle"] != "매일":
            exclude.add(index)
            continue
        if not snapshot["dates"][0] <= date <= snapshot["dates"][1]:
            raise ValueError("Refresh traditional market coordinates before goods")
        products = set((row["goods"] or "").split("+"))
        if products.difference(GROUPS):
            raise ValueError("Review the changed product taxonomy")
        mask = sum(1 << i for i, group in enumerate(GROUPS) if group in products)
        if index in eligible and eligible[index] != (mask, date):
            exclude.add(index)
        eligible[index] = mask, date
    entries = [[i, mask] for i, (mask, _) in sorted(eligible.items()) if i not in exclude and mask]
    dates = {eligible[i][1] for i, _ in entries}
    if len(dates) != 1:
        raise ValueError("Review SEMAS reporting dates")
    raw = json.dumps(snapshot["rows"], ensure_ascii=False, separators=(",", ":"))
    return {"version": 1, "url": TABLE.url, "date": dates.pop(), "groups": GROUPS,
            "pinsSha256": hashlib.sha256(raw.encode()).hexdigest(), "rows": entries}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--download", action="store_true", required=True)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    source = json.loads((DATA / "portal-regions.json").read_bytes())["groups"]["traditional"]
    result = extract(source, download(TABLE, classify_markets=True))
    if len(result["rows"]) < 760:
        raise ValueError("Review coverage")
    print(result["date"], len(result["rows"]))
    payload = (json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n").encode()
    file = DATA / "daily-market-goods.json"
    if args.check:
        if file.read_bytes() != payload:
            raise ValueError("Daily market goods changed")
    else:
        file.write_bytes(payload)


if __name__ == "__main__":
    main()
