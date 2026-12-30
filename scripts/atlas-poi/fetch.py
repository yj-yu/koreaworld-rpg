"""Fetch current regional atlas inputs from the public data portal's grid export."""

import argparse
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from time import sleep
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen

SOURCES = {
    "museum": (15017323, "FCLTY_NM"),
    "library": (15013109, "LBRRY_NM"),
    "tourism": (15021141, "TRRSRT_NM"),
    "info": (15013112, "TRSMIC_NM"),
    "park": (15012890, "PARK_NM"),
    "village": (15013113, "EXPRN_VILAGE_NM"),
    "forest": (15013111, "RCRFRST_NM"),
    "fishing": (15021144, "FSHLC_NM"),
    "camp": (15021139, "CAMPG_NM"),
}
FIELDS = {
    "LATITUDE", "LONGITUDE", "RDNMADR", "LNMADR", "REFERENCE_DATE", "INSTT_NM",
    "CTPRVN_NM", "SIGNGU_NM", "PARK_SE", "PARK_AR", "LBRRY_SE", "FSHLC_TYPE",
    "PER_CANCLE_DATE", "CLOSED_DATE", "TMP_CLOSED_DATE", "REOPENING_DATE", "business_ST_CD",
}
PAGE_SIZE = 10000
GRID_LIMIT = 50000


def request(endpoint, **params):
    query = urlencode(params, doseq=True)
    url = f"https://www.data.go.kr/download/{endpoint}.json?{query}"
    for attempt in range(3):
        try:
            with urlopen(url, timeout=30) as response:
                return json.load(response)
        except (OSError, json.JSONDecodeError) as error:
            if isinstance(error, HTTPError) and error.code < 500 and error.code != 429:
                raise
            if attempt == 2:
                raise
            sleep(2 ** attempt)


def fetch(pk, name):
    # Mirror the grid's CSV export, reading the JSON pages before CSV escaping.
    header = request("columList", pk=pk, ext="CSV")
    table = header["tableVO"]
    total = int(header["totalCount"])
    if not 0 < total <= GRID_LIMIT:
        raise ValueError(f"{pk}: unexpected grid size {total}")
    required = {name, "LATITUDE", "LONGITUDE", "RDNMADR", "REFERENCE_DATE"}
    if not required.issubset(table["colNmList"]) or str(table["publicDataPk"]) != str(pk):
        raise ValueError(f"{pk}: dataset or columns changed")

    rows = []
    page_hashes = set()
    for offset in range(0, total, PAGE_SIZE):
        page = offset // PAGE_SIZE + 1
        batch = request(
            "standard", publicDataPk=pk, colNmList=table["colNmList"],
            totalCount=total, svcTableNm=table["svcTableNm"], perPage=PAGE_SIZE, page=page,
        )
        if not isinstance(batch, list) or len(batch) != min(PAGE_SIZE, total - offset):
            raise ValueError(f"{pk}: incomplete page {page}")
        projected = []
        for record in batch:
            if not isinstance(record, dict) or not required.issubset(record):
                raise ValueError(f"{pk}: missing fields on page {page}")
            # Exclude personal names, phone numbers, third-party text and media.
            projected.append({k: v for k, v in record.items() if k == name or k in FIELDS})
        digest = hashlib.sha256(encode(projected)).digest()
        if digest in page_hashes:
            raise ValueError(f"{pk}: repeated page {page}")
        page_hashes.add(digest)
        rows.extend(projected)
    return rows


def encode(rows):
    return json.dumps(rows, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="New working directory outside the checkout")
    args = parser.parse_args()
    target = args.directory.resolve()
    if target.is_relative_to(Path(__file__).resolve().parents[2]):
        parser.error("Keep source data outside the checkout")
    if target.exists():
        parser.error("Use a new directory to keep previous downloads intact")
    target.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as tmp:
        staged = Path(tmp) / "inputs"
        staged.mkdir()
        for slug, (pk, name) in SOURCES.items():
            rows = fetch(pk, name)
            data = encode(rows)
            (staged / f"{slug}.json").write_bytes(data)
            print(slug, pk, len(rows), hashlib.sha256(data).hexdigest(), flush=True)
        staged.rename(target)


if __name__ == "__main__":
    main()
