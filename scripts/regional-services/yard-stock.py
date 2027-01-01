"""Extract only the eight count columns, bound to the reviewed location snapshot."""
import argparse
from datetime import date
from hashlib import sha256
import json
import re
from pathlib import Path
from runpy import run_path

source = run_path(str(Path(__file__).with_name("import-machinery.py")))
data = Path(__file__).resolve().parents[2] / "data/places"
locations = data / "official-machinery.json"
target = data / "machinery-stock.json"


def extract(rows, raw):
    meta = json.loads(raw)
    if meta != source["snapshot"](rows, date.fromisoformat(meta["asOf"])):
        raise ValueError("Review changed locations and refresh towns first")
    stock = {}
    for row in rows:
        key = source["project"](row, date.fromisoformat(meta["asOf"]))
        if key is None:
            continue
        values = []
        for field in source["COUNTS"]:
            value = row.get(field)
            if value is None or value == "":
                values.append(None)
            elif str(value).isascii() and str(value).isdecimal() and int(value) < 10000:
                values.append(int(value))
            elif isinstance(value, str) and re.fullmatch(r"[0-9]{1,4}\+[0-9]{1,4}", value):
                values.append(value)  # Keep separate machine and implement figures as supplied.
            else:
                raise ValueError("Unexpected machine count")
        if tuple(key) in stock:
            raise ValueError("Ambiguous register key")
        stock[tuple(key)] = values
    return dict(locations=sha256(raw).hexdigest(), columns=source["COUNTS"],
                counts=[stock[tuple(point)] for point in meta["rows"]])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--download", action="store_true", required=True)
    cli.add_argument("--check", action="store_true")
    options = cli.parse_args()
    snapshot = extract(source["records"](), locations.read_bytes())
    encoded = (json.dumps(snapshot, separators=(",", ":")) + "\n").encode()
    if options.check:
        if encoded != target.read_bytes():
            raise SystemExit("Machinery counts changed")
    else:
        target.write_bytes(encoded)
    print(len(snapshot["counts"]), "verified machine counts")
