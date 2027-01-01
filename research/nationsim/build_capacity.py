"""Bake the nationwide 1 km capacity table (ESTIMATED) from data already in the repo.

    python research/nationsim/build_capacity.py [--out research/nationsim/data/capacity_1km.npz] [--workers 8]

Reads public/korea/m_*.bin, public/korea/lc_*.bin, public/data/citizens/capacity.bin and
public/data/korea-atlas.json (see capacity.py for formats and method). Deterministic: the same inputs give the same
file contents. No network access.
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # research/ so that "import nationsim" works

from nationsim import capacity  # noqa: E402


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=str(capacity.DEFAULT_PATH))
    ap.add_argument("--workers", type=int, default=8)
    a = ap.parse_args(argv)
    t0 = time.time()
    cells = capacity.bake(workers=a.workers)
    out = Path(a.out)
    cells.save(out)
    print(f"[capacity] {len(cells)} cells -> {out} ({out.stat().st_size / 1e6:.2f} MB) in {time.time() - t0:.1f} s")


if __name__ == "__main__":
    main()
