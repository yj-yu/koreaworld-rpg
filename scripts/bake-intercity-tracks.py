"""Estimate game corridors from local OSM / Overture tiles (ODbL).
Run from the repository root with Node and Python 3.10 or later.
See docs/metro-platforms/intercity.md for the approximations used here.
"""

import argparse
import math
import glob
import json
import heapq
import collections
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument(
    "--check-seoul-yard", action="store_true",
    help="check the Seoul tile without routing or writing files",
)
check_yard = parser.parse_args().check_seoul_yard

# Read the very same pin IDs, service order and projection as the client.

net = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            """
import {railNetwork} from './public/metro/intercity.js';
import {readFileSync} from 'node:fs';
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
console.log(JSON.stringify(railNetwork(origin)));
""",
        ]
    )
)
stations = {s["id"]: (round(s["x"]), round(s["z"])) for s in net["stations"]}
# Deltas are decimetres. Bin the class 0 mainline samples in 65 m squares.
# fit-seoul-station-yard.mjs adds the individual platform tracks under
# the halls. They stay in the scene. Feeding those detail rails back into
# the 65 m routing grid replaces the through line to Yongsan. Match the
# entire plan in decimetres so adjacent mainline tracks are kept.
yard = json.loads(Path("data/transit/seoul-station-yard.json").read_text())
yard_tracks = {
    tuple(v - prev for v, prev in zip(xz, [0, 0] + xz[:-2]))
    for xz in yard["tracks"]
}

grid = {}
seoul_tile = Path("public/rail/s_-1_0.json")
removed = []
files = [seoul_tile] if check_yard else sorted(
    glob.glob("public/korea/rw_*.json") + glob.glob("public/rail/s*.json")
)
for file in map(Path, files):
    tracks = json.loads(file.read_text())["t"]
    if isinstance(tracks, dict):
        tracks = sum(tracks.values(), [])
    for cls, pts in tracks:
        if cls != 0:
            continue
        if file == seoul_tile:
            plan = tuple(v for i, v in enumerate(pts) if i % 3 != 2)
            if plan in yard_tracks:
                removed.append(plan)
                continue
        x = z = s = 0
        for k in range(0, len(pts), 3):
            x += pts[k]
            z += pts[k + 1]
            s += pts[k + 2]
            grid[round(x / 650), round(z / 650)] = (
                round(x / 10),
                round(z / 10),
                2 if s & 1 else 1,
            )
if check_yard:
    if not yard_tracks or collections.Counter(removed) != collections.Counter(yard_tracks):
        raise SystemExit("Seoul yard tracks do not match the fitted tile")
    # Through-line samples for 0-30, 0-1 and 0-39 before route smoothing.
    for x, z in [(-558, 1395), (-575, 1460), (-574, 1592)]:
        cell = (round(x / 65), round(z / 65))
        if grid.get(cell) != (x, z, 1):
            raise SystemExit(f"Seoul main line at {cell}: {grid.get(cell)}")
    print(f"Seoul main line retained, excluded {len(removed)} yard tracks")
    raise SystemExit(0)

nodes = list(grid.values())
print("nodes", len(nodes), flush=True)
cells = collections.defaultdict(list)
for j, (x, z, kind) in enumerate(nodes):
    cells[x // 500, z // 500].append(j)
links = [[] for _ in nodes]
for i, (x, z, k) in enumerate(nodes):
    for a in range(x // 500 - 1, x // 500 + 2):
        for b in range(z // 500 - 1, z // 500 + 2):
            for j in cells[a, b]:
                u, v, _ = nodes[j]
                d = math.hypot(u - x, v - z)
                if d and d < 480:
                    links[i].append((j, d + max(0, d - 110) * 0.85))
# Gaps in surface data include tunnels, covered station throats and tile boundaries.
coarse = {}
for i, (x, z, k) in enumerate(nodes):
    coarse[x // 1100, z // 1100] = i
for (a, b), i in coarse.items():
    x, z, _ = nodes[i]
    for u in range(a - 5, a + 6):
        for v in range(b - 5, b + 6):
            if (u, v) not in coarse:
                continue
            j = coarse[u, v]
            X, Z, _ = nodes[j]
            d = math.hypot(x - X, z - Z)
            if d > 200:
                links[i].append((j, 1.82 * d + 290))


# A* penalises jumps over missing data. Both ends may be off the
# sampled alignment, so include the distance from the pin at each end.
def path(A, B):
    ax, az = A
    bx, bz = B

    def h(j):
        return math.hypot(nodes[j][0] - bx, nodes[j][1] - bz)

    dist = {}
    prev = {}
    queue = []
    for i, (x, z, k) in enumerate(nodes):
        d = math.hypot(x - ax, z - az)
        if d < 2000:
            dist[i] = d * 1.7
            prev[i] = None
            queue.append((dist[i] + h(i), dist[i], i))
    heapq.heapify(queue)
    best = math.dist(A, B) * 1.72
    end = None
    while queue:
        f, d, i = heapq.heappop(queue)
        if f >= best:
            break
        if d > dist[i]:
            continue
        if d + h(i) * 1.7 < best:
            best = d + h(i) * 1.7
            end = i
        for j, c in links[i]:
            if d + c < dist.get(j, 1e12):
                dist[j] = d + c
                prev[j] = i
                heapq.heappush(queue, (d + c + h(j), d + c, j))
    points = [(*B, 1)]
    while end is not None:
        p = nodes[end]
        if math.dist(p[:2], points[-1][:2]) > 95 and math.dist(p[:2], A) > 100:
            points.append(p)
        end = prev[end]
    points.append((*A, 1))
    points.reverse()
    return points


# Keep structure boundaries and a point at least every 550 m.
def reduce(p):
    if len(p) <= 2:
        return p
    a, b = p[0], p[-1]
    dx = b[0] - a[0]
    dz = b[1] - a[1]
    d = max(1, math.hypot(dx, dz))
    dev, j = max(
        (
            abs((x - a[0]) * dz - (z - a[1]) * dx) / d
            + (80 if k != a[2] and k != b[2] else 0),
            i,
        )
        for i, (x, z, k) in enumerate(p[1:-1], 1)
    )
    if dev < 22 and d < 550:
        return [a, b]
    if dev < 22:
        j = len(p) // 2
    return reduce(p[: j + 1])[:-1] + reduce(p[j:])


def fit_gwangmyeong(points, seoul):
    # Controls, not track positions. Fit the *rounded* median from
    # trackBetween to the rail tiles and building footprints. The two
    # origin distances give slightly different sample spacing in the bends.
    def splice(start, end, controls):
        i = points.index(start)
        j = points.index(end, i + 1)
        points[i + 1 : j] = controls

    if seoul:
        splice((-575, 1460, 1), (-619, 1993, 1), [(-504, 1592, 1)])
        splice((-601, 2367, 1), (-1335, 4122, 1), [
            (-605, 2634, 1), (-603, 3090, 1), (-586, 3477, 1), (-967, 3855, 1),
        ])
    # Han bridge, Noryangjin yard and the Daebang to Singil S-curve.
    splice((-1335, 4122, 1), (-6445, 5753, 1), [
        (-1622, 4448, 1), (-1944, 4783, 2), (-2174, 5026, 2), (-2503, 5427, 2),
        (-2820, 5828, 1), (-3052, 5705, 1), (-3240, 5799 if seoul else 5796, 1),
        (-3481, 5848, 1), (-3844, 5867, 1), (-4200, 5874, 1), (-4500, 5885, 1),
        (-4710, 5970, 2), (-4890, 5830, 1), (-5140, 5542, 1),
        (-5310, 5481 if seoul else 5476, 1), (-5460, 5468, 1), (-5680, 5485, 1),
        (-5960, 5495, 1), (-6170, 5730, 1),
    ])
    # Guro junction and the approach to the tunnel.
    splice((-8285, 6848, 1), (-8717, 7770, 1), [
        (-8481, 7055, 1), (-8571, 7194, 2), (-8676, 7371, 1),
    ])
    splice((-7977, 10695, 1), (-7421, 12318, 1), [
        (-7788, 11106, 1), (-7704, 11411, 1), (-7553, 11912, 1),
    ])

    # Regional building tiles take over before the Gwangmyeong portal.
    splice((-6898, 13742, 1), (-7104, 14402, 1), [
        (-6873, 13949, 1), (-7110, 14248, 1),
    ])
    splice((-7247, 15067, 1), (-7677, 15514, 0), [(-7670, 15359, 1)])


out = {}
for service in net["services"]:
    for u, v in zip(service["stops"], service["stops"][1:]):
        key = u[5:] + "-" + v[5:]
        if key in out:
            continue
        pts = path(stations[u], stations[v])
        if key == "1-2":
            # Tie the long Gwangmyeong tunnel to the high speed corridor west of Suwon.
            pts = (
                [
                    (*stations[u], 0),
                    (-7990, 19180, 0),
                    (-6120, 24950, 0),
                    (-4760, 28400, 0),
                ]
                + path((-3860, 30640), stations["rail-29"])[:-1]
                + path(stations["rail-29"], stations[v])
            )
        if u == "rail-27" or u == "rail-28":
            pts = [pts[0], pts[-1]]
        flat = []
        for a, b in zip(pts, pts[1:]):
            flat.append(a)
            if math.dist(a[:2], b[:2]) > 550:
                for f in [0.12, 0.88]:
                    flat.append(
                        (
                            round(a[0] + (b[0] - a[0]) * f),
                            round(a[1] + (b[1] - a[1]) * f),
                            0,
                        )
                    )
        flat.append(pts[-1])
        short = reduce(flat)
        if key in ("0-1", "10-1"):
            fit_gwangmyeong(short, key == "0-1")
        out[key] = [n for pt in short[1:-1] for n in pt]
        print(
            key,
            len(pts),
            len(short),
            round(sum(math.dist(a[:2], b[:2]) for a, b in zip(pts, pts[1:])) / 1000, 1),
            flush=True,
        )
if not nodes or not out:
    raise RuntimeError("Missing rail tiles or services")
with open("public/metro/intercity-tracks.js", "w") as f:
    print(
        "// OpenStreetMap contributors via Overture (ODbL), public/rail and public/korea/rw tiles.\n// Estimated corridors [world X, Z, structure]. 0 covered gap, 1 surface, 2 bridge.\nexport const corridors={",
        file=f,
    )
    for k, v in out.items():
        print("  '" + k + "':" + json.dumps(v, separators=(",", ":")) + ",", file=f)
    print("};", file=f)
