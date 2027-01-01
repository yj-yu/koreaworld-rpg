"""Combined rail network (Seoul subway plus regional metro, light rail, Donghae line, KTX and SRT): numpy only.

Used by roadgraph.build_regional (offline, station to station times for the travel table) and by roadpath (rail legs
of the path block), so both follow the same graph:

- Stations: the 307 Seoul subway stations of public/data/subway-stations.json in their order, then the stations of
  research/nationsim/data/regional_rail.json (build_regional_rail.py; CURATED order, approximate positions) that do
  not merge into a Seoul station (same name within regional_rail MERGE_M: the KTX stations 서울역, 용산, 수서,
  청량리).
- Node graph as roadgraph.build_subway: node s = entry of station s, S + s = exit, then one node per (station,
  line). Seoul lines keep their links (OSM links plus the Euclidean minimum spanning tree fill of each line) and the
  roadgraph.SUB_* times; regional lines link consecutive stations of their curated order with the ASSUMED values of
  their kind (regional_rail.json params.kinds): entry -> line node wait + vertical, line node -> exit vertical,
  ride straight x track detour / speed + dwell, change to a line at the same station its kind's transfer time
  (Seoul to Seoul stays roadgraph.SUB_TRANSFER_S).

The default travel table keeps the Seoul only subway arrays (st_*) unchanged; this network is an extra set (rg_*),
and a trip takes the faster of road, Seoul subway and this network (travel.py).
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
DEFAULT_PATH = Path(__file__).resolve().parent / "data" / "regional_rail.json"
SEOUL_KIND = "seoul"


def load(path: Path | str = DEFAULT_PATH) -> dict | None:
    path = Path(path)
    return json.loads(path.read_text("utf8")) if path.exists() else None


def network(repo: Path | str = REPO, path: Path | str = DEFAULT_PATH) -> dict | None:
    """The combined network (see the module doc): {S, x, z, names, kinds (per station line set), n (nodes), ei,
    ej, ew (directed node edges, float64 seconds), owner (station of every node), line_of (line id of every line
    node, "" for entry and exit), seoul_S (number of Seoul stations)} or None without regional_rail.json."""
    from . import roadgraph as RG
    from .regions import to_xz
    from .roadpath import _mst
    repo = Path(repo)
    rr = load(path)
    if rr is None:
        return None
    d = json.loads((repo / "public/data/subway-stations.json").read_text("utf8"))
    st = d["stations"]
    ids = [s_["id"] for s_ in st]
    pos = {k: i for i, k in enumerate(ids)}
    x, z = to_xz(np.array([s_["lat"] for s_ in st], np.float64), np.array([s_["lon"] for s_ in st], np.float64))
    xs, zs = [float(v) for v in np.asarray(x, np.float64)], [float(v) for v in np.asarray(z, np.float64)]
    names = [s_["name"] for s_ in st]
    S0 = len(st)
    # Seoul links: OSM links plus the spanning tree fill (as roadpath._station_graph)
    links = {line: [tuple(ab) for ab in v if ab[0] in pos and ab[1] in pos] for line, v in d.get("links", {}).items()}
    for line in sorted({ln for s_ in st for ln in s_["lines"]}):
        mem = [i for i, s_ in enumerate(st) if line in s_["lines"]]
        if len(mem) < 2:
            continue
        have = {frozenset(ab) for ab in links.get(line, [])}
        for i, j in sorted(_mst(np.asarray(x)[mem], np.asarray(z)[mem])):
            i, j = min(i, j), max(i, j)
            ab = (ids[mem[i]], ids[mem[j]])
            if frozenset(ab) not in have:
                links.setdefault(line, []).append(ab)
                have.add(frozenset(ab))
    # regional stations: merge into a Seoul station of the same name nearby, else append
    merge_m = float(rr["params"]["merge_m"])
    by_name = {}
    for i, nm in enumerate(names):
        by_name.setdefault(nm, []).append(i)
    ridx = []
    for s_ in rr["stations"]:
        rx, rz = (float(v) for v in to_xz(s_["lat"], s_["lon"]))
        hit = -1
        for i in by_name.get(s_["name"], []):
            if i < S0 and math.hypot(xs[i] - rx, zs[i] - rz) <= merge_m:
                hit = i
                break
        if hit < 0:
            hit = len(xs)
            xs.append(rx)
            zs.append(rz)
            names.append(s_["name"])
        ridx.append(hit)
    S = len(xs)
    X, Z = np.array(xs, np.float64), np.array(zs, np.float64)
    kinds = rr["params"]["kinds"]
    detour = float(rr["params"]["track_detour"])
    # line nodes
    sl = {}                       # (station, line key) -> node
    lkind = {}                    # line key -> kind params (None = Seoul)
    seoul_lines = sorted(links)
    for line in seoul_lines:
        key = "seoul:" + line
        lkind[key] = None
        for a, b in links[line]:
            for k in (a, b):
                sl.setdefault((pos[k], key), 2 * S + len(sl))
    for ln in rr["lines"]:
        key = ln["id"]
        lkind[key] = kinds[ln["kind"]]
        for si in ln["stations"]:
            sl.setdefault((ridx[si], key), 2 * S + len(sl))
    ei, ej, ew = [], [], []

    def add(i, j, w):
        ei.append(i)
        ej.append(j)
        ew.append(float(w))
    for (s, key), nid in sl.items():
        p = lkind[key]
        if p is None:
            add(s, nid, RG.SUB_WAIT_S + RG.SUB_VERTICAL_S)
            add(nid, S + s, RG.SUB_VERTICAL_S)
        else:
            add(s, nid, p["wait_s"] + p["vertical_s"])
            add(nid, S + s, p["vertical_s"])
    for line in seoul_lines:
        key = "seoul:" + line
        for a, b in links[line]:
            i, j = pos[a], pos[b]
            w = math.hypot(X[i] - X[j], Z[i] - Z[j]) * RG.SUB_TRACK_DETOUR / RG.SUB_SPEED_MS + RG.SUB_DWELL_S
            add(sl[(i, key)], sl[(j, key)], w)
            add(sl[(j, key)], sl[(i, key)], w)
    for ln in rr["lines"]:
        key, p = ln["id"], kinds[ln["kind"]]
        ms = p["speed_kmh"] / 3.6
        seq = [ridx[si] for si in ln["stations"]]
        for i, j in zip(seq[:-1], seq[1:]):
            if i == j:
                continue
            w = math.hypot(X[i] - X[j], Z[i] - Z[j]) * detour / ms + p["dwell_s"]
            add(sl[(i, key)], sl[(j, key)], w)
            add(sl[(j, key)], sl[(i, key)], w)
    by_station = {}
    for (s, key), nid in sl.items():
        by_station.setdefault(s, []).append((nid, key))
    for s in sorted(by_station):
        nodes = by_station[s]
        for p_, _kp in nodes:
            for q_, kq in nodes:
                if p_ != q_:
                    pk = lkind[kq]
                    add(p_, q_, RG.SUB_TRANSFER_S if pk is None else pk["transfer_s"])
    n = 2 * S + len(sl)
    owner = np.concatenate([np.arange(S), np.arange(S), np.zeros(len(sl), np.int64)])
    line_of = [""] * n
    for (s, key), nid in sl.items():
        owner[nid] = s
        line_of[nid] = key
    return {"S": S, "seoul_S": S0, "x": X, "z": Z, "names": names, "n": n,
            "ei": np.array(ei, np.int64), "ej": np.array(ej, np.int64), "ew": np.array(ew, np.float64),
            "owner": owner, "line_of": line_of, "regional_index": ridx, "lines": len(seoul_lines) + len(rr["lines"]),
            "line_nodes": len(sl)}


def csr(net: dict) -> dict:
    """CSR adjacency of the node graph for heapq searches (roadpath): start, nbr, w, owner, S, x, z."""
    a, b, w = net["ei"], net["ej"], net["ew"]
    o = np.lexsort((b, a))
    return {"S": net["S"], "x": net["x"], "z": net["z"],
            "start": np.searchsorted(a[o], np.arange(net["n"] + 1)).tolist(),
            "nbr": b[o].tolist(), "w": w[o].tolist(), "owner": net["owner"].tolist()}
