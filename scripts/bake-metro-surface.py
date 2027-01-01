"""Bake the capital network's outdoor running lines from Geofabrik Korea."""

import json
import subprocess
import sys
from pathlib import Path
from math import hypot, asinh, tan, radians, pi
from functools import lru_cache
from PIL import Image
import osmium

D = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            """
import {capitalNetwork} from './public/metro/capital-network.js';
import fs from 'node:fs';
import {decodeTerrainOverview} from './src/chunk-format.js';
const net=capitalNetwork(JSON.parse(fs.readFileSync('public/data/subway-stations.json')));
const buf=fs.readFileSync('public/data/korea-overview.bin');
const dem=decodeTerrainOverview(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length));
const {lon,lat,kx,kz}=JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
const {cell}=dem;
function bounds(f,origin){
  const coords=net.stations.map(s=>(f(s)-origin)/cell);
  return [Math.floor(Math.min(...coords))-3,Math.ceil(Math.max(...coords))+3];
}
const [left,right]=bounds(s=>(s.lon-lon)*kx,dem.x0);
const [top,bottom]=bounds(s=>(lat-s.lat)*kz,dem.z0);
const rows=[];
for(let i=top;i<=bottom;i++)
  rows.push(Array.from(dem.heights.slice(i*dem.nx+left,i*dem.nx+right+1),v=>+v.toFixed(2)));
net.grid={cell,x0:dem.x0+left*cell,z0:dem.z0+top*cell,nx:right-left+1,nz:bottom-top+1,rows};
console.log(JSON.stringify(net));
""",
        ]
    )
)
S = {s["id"]: s for s in D["stations"]}
# In capitalNetwork service order. 5 and Ui-Sinseol are entirely underground.
rel = [
    16850861,
    14181832,
    2404374,
    4729406,
    4729407,
    443803,
    2718884,
    0,
    0,
    12080315,
    12746493,
    2718901,
    7883314,
    6060963,
    14191877,
    7919000,
    5993212,
    8667955,
    0,
    11625556,
    18828089,
    8656357,
    8656364,
    10881612,
    16107776,
    10922025,
    17413294,
    19425645,
    7527497,
    6462562,
    16244688,
    10092720,
    6064093,
    13738410,
    9931363,
]
# Use contiguous parts of additional relations where the main pattern ends early.
relations = set(rel) | {12623856, 13938877}
R = {}
W = {}
ids = set()
for r in osmium.FileProcessor(sys.argv[1], osmium.osm.RELATION):
    if r.id not in relations:
        continue
    ways = [
        m.ref
        for m in r.members
        if m.type == "w" and m.role in ("", "forward", "backward")
    ]
    ids.update(ways)
    R[r.id] = ways
for w in (
    osmium.FileProcessor(sys.argv[1])
    .with_locations("flex_mem")
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
):
    if w.id in ids:
        W[w.id] = (dict(w.tags), [(n.lon, n.lat) for n in w.nodes])


def xy(x, y):
    return ((x - 126.978) * 88237.38064104556, (37.5665 - y) * 110950)


def pt(s):
    return xy(s["lon"], s["lat"])


def dist(a, b):
    return hypot(a[0] - b[0], a[1] - b[1])


def style(t):
    if t.get("tunnel", "no") != "no" or t.get("location") == "underground":
        return "T"
    if t.get("bridge", "no") != "no" or t.get("location") == "elevated":
        return "V"
    return "G"


def trace(id):
    ways = [W[i] for i in R[id]]
    pts = []
    gap = []
    d = 0
    for j, (tags, nodes) in enumerate(ways):
        p = [xy(x, y) for x, y in nodes]
        if j == 0:
            if len(ways) > 1:
                other = [xy(*ways[1][1][k]) for k in (0, -1)]
                if min(dist(p[0], q) for q in other) < min(
                    dist(p[-1], q) for q in other
                ):
                    p.reverse()
        elif dist(pts[-1], p[0]) > dist(pts[-1], p[-1]):
            p.reverse()
        if pts and dist(pts[-1], p[0]) > 2:
            gap.append(round(dist(pts[-1], p[0])))
        for a in p:
            if pts:
                d += dist(pts[-1], a)
            pts.append((*a, d, style(tags)))
    return pts, gap


def near(s, p):
    x, y = pt(s)
    best = 1e15
    for a, b in zip(p, p[1:]):
        dx = b[0] - a[0]
        dy = b[1] - a[1]
        u = max(
            0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))
        )
        h = hypot(x - a[0] - dx * u, y - a[1] - dy * u)
        if h < best:
            best = h
            result = (a[2] + (b[2] - a[2]) * u, b[3], round(h))
    return result


def simplify(path):
    # Error in metres relative to linear interpolation at equal chainage.
    if len(path) <= 2:
        return []
    a, b = path[0], path[-1]

    def error(p):
        t = (p[0] - a[0]) / (b[0] - a[0])
        return hypot(*(p[k] - a[k] - t * (b[k] - a[k]) for k in (1, 2)))

    i = max(range(1, len(path) - 1), key=lambda i: error(path[i]))
    if error(path[i]) <= 2:
        return []
    return simplify(path[: i + 1]) + [path[i]] + simplify(path[i:])


def profile(points, x, y, u, v):
    start, end = x[0], y[0]
    if abs(end - start) < 100:
        raise ValueError((start, end))

    def fraction(d):
        return (d - start) / (end - start)

    bends = [(0, 0, 0)]
    spans = []
    for a, b in zip(points, points[1:]):
        lo, hi = sorted((fraction(a[2]), fraction(b[2])))
        if hi <= 0 or lo >= 1 or lo == hi:
            continue
        spans.append((round(min(1, hi) * 10000), "TGV".index(b[3])))
        t = fraction(b[2])
        if 0 < t < 1:
            bends.append((t, *(b[k] - u[k] - t * (v[k] - u[k]) for k in (0, 1))))
    bends.append((1, 0, 0))
    intervals = []
    for t, k in sorted(spans):
        if intervals and intervals[-1][1] == k:
            intervals.pop()
        intervals.append([t, k])
    path = [
        [round(t * 10000), round(dx), round(dz)]
        for t, dx, dz in simplify(sorted(set(bends)))
    ]
    return [intervals, path]


stops = {}
edges = {}


def bake(j, rid, lo=0, hi=None):
    r = D["services"][j]
    line = r["line"]
    names = r["stops"][lo:hi]
    if not rid:
        return
    p, gaps = trace(rid)
    if gaps:
        raise ValueError((rid, gaps))
    f = [near(S[i], p) for i in names]
    if max(item[2] for item in f) > 320:
        raise ValueError((rid, max(f, key=lambda item: item[2])))
    for i, (_, kind, _) in zip(names, f):
        # Some station buildings straddle a cut or a tunnel portal.
        kind = {
            "경의선신촌": "G",
            "운연": "G",
            "광명": "T",
            "인천공항1터미널": "V" if j == 34 else "T",
            "계양": "V" if j == 27 else "G",
            "용답": "V",
        }.get(S[i]["name"], kind)
        if j == 17 and S[i]["name"] == "가좌":
            continue
        if kind != "T":
            stops[i + "/" + line] = "TGV".index(kind)
    for a, b, x, y in zip(names, names[1:], f, f[1:]):
        if j == 2 and b == names[0]:
            continue  # the seam at City Hall is underground
        if j == 9 and a == names[0]:
            continue  # Eungam loop
        key = line + "/" + a + "/" + b
        if j == 17 and S[b]["name"] == "가좌":
            key += "/local"
        if key in edges:
            continue
        intervals, path = profile(p, x, y, pt(S[a]), pt(S[b]))
        if j == 34 or (j == 3 and S[b]["name"] == "용답"):
            intervals = [[10000, 2]]
        if j == 23 and S[b]["name"] == "광명":
            intervals = [[7600, 1], [10000, 0]]
        # The roof over Unyeon's terminal is tagged tunnel=yes for 64 m.
        if S[b]["name"] == "운연":
            assert intervals[-1] == [10000, 0] and intervals[-2][1] == 1
            intervals[-2:] = [[10000, 1]]
        # Keep the covered approaches into Sinchon. Only the platform and
        # its straight approach are in the above-ground station building.
        if S[a]["name"] == "경의선신촌" or S[b]["name"] == "경의선신촌":
            throat = round(60 * 10000 / abs(x[0] - y[0]))
            if S[a]["name"] == "경의선신촌":
                intervals.insert(0, [throat, 1])
            else:
                intervals[-1][0] = 10000 - throat
                intervals.append([10000, 1])
        if any(k for t, k in intervals):
            edges[key] = [intervals, path]


assert len(rel) == len(D["services"])
for j, rid in enumerate(rel):
    if j == 1:
        bake(j, rid, 22)
    elif j == 6:
        bake(j, 13938877, 0, 4)
        bake(j, rid, 3)
    elif j == 16:
        bake(j, rid, 0, -1)
        bake(j, 12623856, -2)
    else:
        bake(j, rid)


def table(name, data):
    return (
        "export const "
        + name
        + "={\n"
        + "".join(
            "  "
            + json.dumps(k, ensure_ascii=False)
            + ":"
            + json.dumps(v, separators=(",", ":"))
            + ",\n"
            for k, v in sorted(data.items())
        )
        + "};\n"
    )



# The national 2 km grid averages the valley floor with the mountains.
# Sample Terrarium elevations around the three affected cuts only.
cache = Path(sys.argv[2] if len(sys.argv) > 2 else ".cache/rail-dem")
cache.mkdir(parents=True, exist_ok=True)


@lru_cache(None)
def tile(i, j):
    path = cache / f"{i}-{j}.png"
    if not path.exists():
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/{i}/{j}.png"
        subprocess.run(["curl", "-fsSL", "--retry", "3", url, "-o", str(path)], check=True)
    with Image.open(path) as image:
        return image.convert("RGB")


def elevation(x, z):
    lon, lat = 126.978 + x / 88237.38064104556, 37.5665 - z / 110950
    u = int((lon + 180) / 360 * 2**22)
    v = int((1 - asinh(tan(radians(lat))) / pi) * 2**21)
    r, g, b = tile(u // 256, v // 256).getpixel((u % 256, v % 256))
    return round(r * 256 + g + b / 256 - 32768)


def patch(left, top, right, bottom, cell=75):
    xs = range(left, right + 1, cell)
    zs = range(top, bottom + 1, cell)
    return dict(x0=left, z0=top, cell=cell, nx=len(xs), nz=len(zs),
                heights=[elevation(x, z) for z in zs for x in xs])


cuts = [
    patch(21900, -11700, 28500, -7950),  # Pyeongnae Hopyeong to Cheonmasan
    patch(21900, -300, 30600, 3825),  # Paldang to Ungilsan
    patch(33300, 2850, 38700, 7500),  # Sinwon to Guksu
]

grid = D["grid"]
rows = grid.pop("rows")
heights = ",\n".join(json.dumps(row, separators=(",", ":"))[1:-1] for row in rows)
Path("public/metro/metro-surface-data.js").write_text(
    "// Generated by scripts/bake-metro-surface.py from OpenStreetMap contributors (ODbL 1.0).\n"
    "// https://www.openstreetmap.org/copyright\n"
    "// 1 = surface, 2 = viaduct. Sections end at 1/10000ths of the alignment.\n"
    "// Bends store chainage and X/Z offsets in metres from the station chord.\n"
    + table("openPlatforms", stops)
    + table("openTracks", edges)
    + "// Terrain Tiles (Terrarium z14), https://registry.opendata.aws/terrain-tiles/\n"
    + "export const railCuts=" + json.dumps(cuts, separators=(",", ":")) + ";\n"
    + "// Crop of public/data/korea-overview.bin, shared before regional tiles arrive.\n"
    + "export const railTerrain={..."
    + json.dumps(grid)
    + ",heights:new Float32Array([\n"
    + heights
    + "\n])};\n"
)
print(len(stops), len(edges))
