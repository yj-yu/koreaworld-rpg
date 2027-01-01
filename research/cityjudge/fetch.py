"""Download Seoul Living Population files (hourly headcounts on 250 m cells) from the Seoul open data portal.

    python fetch.py --out DIR 2511 2603                    # Korean nationals: whole months, about 0.5 GB each
    python fetch.py --out DIR 261217 261220                # single days, about 15 MB each
    python fetch.py --out DIR --who residents 2603         # foreigners who live in Korea, about 60 MB a month
    python fetch.py --out DIR --who visitors 2603          # foreigners on a short stay, about 50 MB a month

Files appear four days after the day they describe. The portal cuts long downloads now and then and cannot resume, so a cut
file is fetched again. Ask for one file at a time: it cuts parallel downloads much more often.
Terms: derived statistics may be published with the source line in README.md; the raw files stay out of this repository.
"""
from __future__ import annotations

import argparse
import subprocess
import time
import zipfile
from pathlib import Path

URL = "https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false"
PAGE = "https://data.seoul.go.kr/dataList/{}/F/1/datasetView.do"
WHO = {"koreans": "OA-22784", "residents": "OA-22785", "visitors": "OA-22786"}


def good(path: Path) -> bool:
    try:
        with zipfile.ZipFile(path) as z:
            return bool(z.namelist())
    except (OSError, zipfile.BadZipFile):
        return False


def fetch(seq: str, out: Path, who: str = "koreans", tries: int = 12, wait: float = 5.0) -> Path:
    if not (seq.isdigit() and len(seq) in (4, 6)):
        raise ValueError(f"expected yymm or yymmdd, got {seq!r}")
    out.mkdir(parents=True, exist_ok=True)
    name = seq if who == "koreans" else f"{seq}-{who}"
    done, part = out / f"{name}.zip", out / f"{name}.part"
    if good(done):
        return done
    for k in range(tries):
        subprocess.run(["curl", "-sS", "-m", "3000", "-o", str(part), "-X", "POST", URL, "-e", PAGE.format(WHO[who]),
                        "--data", f"infId={WHO[who]}&seqNo=&seq={seq}&infSeq=1"], check=False)
        if good(part):
            part.replace(done)
            return done
        print(f"{name}: cut at {part.stat().st_size if part.exists() else 0} bytes, try {k + 1}")
        time.sleep(wait)
    raise RuntimeError(f"{name}: no complete file after {tries} tries")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("seq", nargs="+")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--who", choices=list(WHO), default="koreans")
    a = ap.parse_args()
    for s in a.seq:
        print(fetch(s, a.out, a.who))
