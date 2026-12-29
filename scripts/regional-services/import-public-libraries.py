"""Project public library status and registered holdings onto existing pins. Never save raw records."""

import argparse
from collections import defaultdict
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from portal_source import LICENSE, TABLES, download

ROOT = Path(__file__).resolve().parents[2] / "data/places"
SOURCE = TABLES["library"]
MIN_DATE = "2025-01-01"
PUNCT = str.maketrans({"\u00b7": ",", "\u2014": "-", "\u2013": "-"})


def key(name, lat, lon):
    # Same order as import-portal.py. Scaling before rounding loses
    # matches when a coordinate is close to half a microdegree.
    label = unicodedata.normalize("NFC", name).translate(PUNCT)
    return "".join(label.split()), round(float(lat), 6), round(float(lon), 6)


def pin_digest(rows):
    # Ignore unrelated groups and formatting. Preserve library order and all
    # six decimal places from the archive in an identical JS/Python encoding.
    pins = [[n, round(lat * 1e6), round(lon * 1e6)] for n, lat, lon in rows]
    payload = json.dumps(pins, ensure_ascii=False, separators=(",", ":")).encode()
    return hashlib.sha256(payload).hexdigest()


def reported(value, limit):
    # Missing, zero and out-of-range counts should not rank as inventory.
    if not re.fullmatch("[0-9]{1,8}", str(value)):
        return None
    number = int(value)
    return number if 0 < number <= limit else None


def classify(snapshot, records):
    pins = json.loads(snapshot)["groups"]["library"]
    if pins["url"] != SOURCE.url or pins["license"] != LICENSE:
        raise ValueError("Recheck library archive")
    found = defaultdict(list)
    for record in records:
        try:
            identity = key(record["name"], record["lat"], record["lon"])
        except (TypeError, ValueError, AttributeError, OverflowError):
            continue
        found[identity].append(record)
    rows = []
    for index, pin in enumerate(pins["rows"]):
        matches = found[key(*pin)]
        if len(matches) != 1:
            continue
        record = matches[0]
        if record["kind"] != "공공도서관" or record["unavailable"]:
            continue
        stamp = str(record["date"])
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", stamp) or stamp < MIN_DATE:
            continue
        date.fromisoformat(stamp)
        district = "".join((record["district"] or "").split())
        province = record["province"]
        if district in ("", "없음") and province.startswith("세종"):
            district = "세종시"
        if not all(re.fullmatch("[가-힣]{2,16}", v) for v in [province, district]):
            continue
        rows.append([index, province, district, stamp,
                     reported(record.get("seats"), 10000), reported(record.get("books"), 10000000)])
    # Pin IDs are indexes into the immutable place snapshot. A digest prevents
    # silently retargeting IDs after a refresh reorders or changes its records.
    return {
        "version": 1, "url": SOURCE.url, "license": LICENSE,
        "classification": "공공도서관", "minimumDate": MIN_DATE,
        "sha256": pin_digest(pins["rows"]),
        "fields": ["pin", "province", "district", "date", "seats", "books"], "rows": rows,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    snapshot = (ROOT / "portal-regions.json").read_bytes()
    result = classify(snapshot, download(SOURCE, classify_library=True))
    if len(result["rows"]) < 750:
        raise ValueError("Check library refresh coverage before replacing source")
    path = ROOT / "public-libraries.json"
    text = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        if path.read_text(encoding="utf8") != text:
            raise ValueError("Review public library register changes before updating")
    else:
        path.write_text(text, encoding="utf8", newline="\n")
    print("Public library matches", len(result["rows"]))


if __name__ == "__main__":
    main()
