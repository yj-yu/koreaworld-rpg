"""Write one opt-in historical irrigation inventory per province."""
from argparse import ArgumentParser
from collections import defaultdict
from json import dumps
from pathlib import Path
from re import fullmatch

from register import download

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / "public/data/irrigation"
PROVINCES = {
    "전라남도": "jn", "경상북도": "gb", "경상남도": "gn", "전라북도": "jb",
    "충청남도": "cn", "충청북도": "cb", "강원도": "gw", "경기도": "gg",
    "제주특별자치도": "jj", "울산광역시": "us", "광주광역시": "gj",
    "부산광역시": "bs", "대구광역시": "dg", "인천광역시": "ic",
    "대전광역시": "dj", "세종특별자치시": "sj",
}


def hundredths(value):
    if not fullmatch(r"\d{1,7}\.\d{2}", value):
        raise ValueError("Review KRC units")
    return int(value.replace(".", ""))


def pack(records, codes):
    pages = defaultdict(lambda: defaultdict(list))
    seen = set()
    for code, role, name, basin, benefit, capacity, address in records:
        if not fullmatch("[0-9]{10}", code) or code in seen or role not in ("M", "S"):
            raise ValueError("Unknown water source type or duplicate record")
        seen.add(code)
        if not fullmatch("[0-9]{10}", address) or address not in codes:
            raise ValueError("Unknown legal locality")
        area = codes[address[:5] + "00000"]
        if not (codes[address] + " ").startswith(area + " "):
            raise ValueError("District prefix mismatch")
        province, _, district = area.partition(" ")
        name = name.strip()
        if not fullmatch(r"[가-힣0-9() -]{1,24}", name) or not hundredths(capacity):
            raise ValueError("Review facility name and usable capacity")
        # No facility ID, address, current storage, coordinates or suggested route.
        pages[PROVINCES[province]][district or province].append([
            name, role, hundredths(basin), hundredths(benefit), hundredths(capacity),
        ])
    return {key: {"version": 1, "region": key, "districts": [
        [district, sorted(rows)] for district, rows in sorted(districts.items())
    ]} for key, districts in pages.items()}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    records, codes = download()
    pages = pack(records, codes)
    if len(records) != 3424 or set(pages) != set(PROVINCES.values()):
        raise ValueError("Review KRC coverage")
    if not args.check:
        PAGES.mkdir(exist_ok=True, parents=True)
    for key, page in pages.items():
        target = PAGES / (key + ".json")
        data = (dumps(page, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        if args.check:
            if target.read_bytes() != data:
                raise ValueError(f"Rebuild {key}")
        else:
            target.write_bytes(data)
    print(len(records), "facilities in", sum(len(p["districts"]) for p in pages.values()), "districts")


if __name__ == "__main__":
    main()
