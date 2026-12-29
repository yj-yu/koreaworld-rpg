"""Derive a township lookup from the MOIS legal district code archive."""
import argparse
import gzip
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile

ARCHIVE_SHA = "962fd4cdfb6ccf2887b745eb97db55f71112b9f9a32c1f8fbd7692fb069b1df0"
OUTPUT = Path(__file__).resolve().parents[2] / "data/places/registered-ri.json.gz"
PROVINCES = {
    "강원특별자치도": "강원", "경기도": "경기", "경상남도": "경남", "경상북도": "경북",
    "대구광역시": "대구", "부산광역시": "부산", "세종특별자치시": "세종",
    "울산광역시": "울산", "인천광역시": "인천", "전남광주통합특별시": "전남",
    "전북특별자치도": "전북", "제주특별자치도": "제주", "충청남도": "충남", "충청북도": "충북",
}


def register(lines):
    result = {}
    for line in lines:
        code, name, status = line.split("\t")
        if status != "존재" or not re.fullmatch(r"\d{10}", code):
            continue
        parts = name.split()
        if len(parts) < 3 or not parts[-2].endswith(("읍", "면")):
            continue
        if not re.fullmatch(r"[가-힣]{1,6}리", parts[-1]):
            continue
        province = PROVINCES[parts[0]]
        district = "세종시" if province == "세종" else " ".join(parts[1:-2])
        if not district:
            raise ValueError(name)
        town = "|".join([province, district, parts[-2]])
        result.setdefault(town, []).append(parts[-1])
    return {key: sorted(names) for key, names in result.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zipfile", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    with ZipFile(args.zipfile) as archive:
        [entry] = archive.infolist()
        if entry.file_size > 5_000_000:
            raise ValueError("Unexpected code table size")
        raw = archive.read(entry)
    if hashlib.sha256(raw).hexdigest() != ARCHIVE_SHA:
        raise ValueError("Review the new legal district release before refreshing")
    rows = register(raw.decode("cp949").splitlines()[1:])
    data = json.dumps(rows, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    if args.check:
        if gzip.decompress(OUTPUT.read_bytes()) != data:
            raise ValueError("Stale village names")
    else:
        OUTPUT.write_bytes(gzip.compress(data, mtime=0))
    print(len(rows), "townships,", sum(map(len, rows.values())), "registered names")


if __name__ == "__main__":
    main()
