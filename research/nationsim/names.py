"""Display names of NationSim agents, the same ones npc-sim.js shows (so the mind service hears the shown name).

npc-sim.js names a server agent's replica k with ident(id * 64 + k, ...): r = mix(id, 2026), sex bit (r >>> 9) & 1,
surname wpick(SUR, ((r >>> 11) % 1e4) / 1e4), then one syllable of G1[sex] at (r >>> 3) and one of G2[sex] at
(r >>> 17). The name does not depend on the age band, the role or the persona pool. The tables (SUR, G1, G2) are
not copied here: they are read from public/npc/npc-sim.js itself (the one source), and the cross check test
(tests/test_names.py) runs npc-sim in node and compares names for many ids.

    display_name(i, k=0) -> str | None   (None when npc-sim.js or its tables cannot be read)
"""
from __future__ import annotations

import functools
import json
import re
from pathlib import Path

NPC_SIM = Path(__file__).resolve().parents[2] / "public" / "npc" / "npc-sim.js"
M32 = 0xFFFFFFFF


def _imul(a: int, b: int) -> int:
    return ((a & M32) * (b & M32)) & M32


def mix(a: int, b: int) -> int:
    """npc-sim.js mix(a, b) (32 bit, unsigned result)."""
    h = _imul((a & M32) ^ 0x9E3779B9, 0x85EBCA6B) ^ _imul((b + 0x632BE5AB) & M32, 0xC2B2AE35)
    h ^= h >> 15
    return _imul(h, 0x27D4EB2F)


def wpick(arr, u: float):
    """npc-sim.js wpick: weighted pick, same float order of operations."""
    t = 0.0
    for x in arr:
        t += x[1]
    r = u * t
    for x in arr:
        r -= x[1]
        if r < 0:
            return x[0]
    return arr[-1][0]


@functools.lru_cache(maxsize=1)
def tables(path: str | None = None):
    """(SUR, G1, G2) parsed from npc-sim.js, or None if the file or a table is missing."""
    try:
        src = Path(path or NPC_SIM).read_text(encoding="utf-8")
        sur = re.search(r"^const SUR = (\[.*?\]\]);", src, re.M)
        g = {k: re.search(rf"^const {k} = \{{ m: '([^']+)', f: '([^']+)' \}};", src, re.M) for k in ("G1", "G2")}
        if not sur or not all(g.values()):
            return None
        SUR = [tuple(x) for x in json.loads(sur.group(1).replace("'", '"'))]
        G = {k: {"m": m.group(1), "f": m.group(2)} for k, m in g.items()}
        return SUR, G["G1"], G["G2"]
    except (OSError, ValueError):
        return None


def display_name(i: int, k: int = 0) -> str | None:
    """The displayName npc-sim.js gives replica k of server agent i (nsPerson -> ident(i * 64 + k))."""
    tb = tables()
    if tb is None:
        return None
    SUR, G1, G2 = tb
    r = mix(int(i) * 64 + int(k), 2026)
    sx = "f" if (r >> 9) & 1 else "m"
    g1, g2 = G1[sx], G2[sx]
    return wpick(SUR, ((r >> 11) % 10000) / 1e4) + g1[(r >> 3) % len(g1)] + g2[(r >> 17) % len(g2)]
