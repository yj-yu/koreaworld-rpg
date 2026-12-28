"""Bake the Seoul riverbank overlay. Run from repository root with a directory of NGII SHP archives."""

import sys, tempfile
import json, base64, subprocess
from pathlib import Path
import shapely as s, numpy as np

archives = Path(sys.argv[1]).resolve()
tmp = tempfile.TemporaryDirectory()
scratch = Path(tmp.name)


def decode(a):
    val = shift = 0
    v = [0, 0]
    out = []
    for c in base64.b64decode(a):
        val |= (c & 127) << shift
        if c & 128:
            shift += 7
            continue
        i = len(out) % 2
        v[i] += (val >> 1) ^ -(val & 1)
        out.append(v[i])
        val = shift = 0
    x, y = np.reshape(out, (-1, 2)).T
    return np.c_[
        (126.7 + x / 50000 - 126.978) * 88237.380641,
        (37.5665 - 37.4 - y / 50000) * 110950,
    ]


districts = {
    k: s.union_all(
        [
            s.make_valid(s.Polygon(decode(o), [decode(h) for h in holes]))
            for o, *holes in polygons
        ]
    )
    for k, polygons in json.load(
        open("public/data/seoul-district-boundaries.json", encoding="utf8")
    ).items()
}
city = s.union_all(list(districts.values())).buffer(2).buffer(-2)
han = json.loads(Path("public/data/han-river.json").read_bytes())
spine = np.array(
    [
        [(lon - 126.978) * 88237.380641, (37.5665 - lat) * 110950, w]
        for lat, lon, w in han["spine"]
    ]
)
line = s.LineString(spine[:, :2])
corridor = s.union_all(
    [
        s.LineString([a[:2], b[:2]]).buffer(max(a[2], b[2]) * 0.5 + 510)
        for a, b in zip(spine, spine[1:])
    ]
).intersection(city)
if __name__ == "__main__":
    files = set(
        subprocess.check_output(
            [
                "git",
                "ls-tree",
                "-r",
                "--name-only",
                "HEAD",
                "public/chunks",
                "public/data/hd",
            ]
        )
        .decode()
        .splitlines()
    )
    out = ["/public/data/seoul-district-boundaries.json"]
    for prefix, unit in [
        ("data/hd/", 2000),
        ("chunks/bake_", 1000),
        ("chunks/c_", 500),
    ]:
        n = 0
        for x in range(-20000 // unit, 20000 // unit):
            for z in range(-6500 // unit, 10000 // unit):
                if s.box(x * unit, z * unit, (x + 1) * unit, (z + 1) * unit).intersects(
                    corridor
                ):
                    f = (
                        f"public/{prefix}{x}_{z}.bin"
                        if unit != 1000
                        else f"public/{prefix}{x}_{z}.json"
                    )
                    if f in files:
                        out.append("/" + f)
                        n += 1
        print(prefix, n)
    (scratch / "files.txt").write_text("\n".join(out) + "\n")


subprocess.run(["node", "scripts/han-bank-input.mjs", str(scratch)], check=True)
import shapely as s, numpy as np, json, io, re, zipfile, hashlib, pyproj, shapefile
from collections import defaultdict
from pathlib import Path
from shapely.geometry import shape

layers = defaultdict(list)
tr = pyproj.Transformer.from_crs(5186, 4326, always_xy=True)


def game(a):
    x, y = tr.transform(a[:, 0], a[:, 1])
    return np.column_stack(((x - 126.978) * 88237.380641, (37.5665 - y) * 110950))


files = {}
expected = json.loads(Path("scripts/han-bank-sheets.json").read_bytes())
edge_files = json.loads(Path("scripts/han-bank-edge-sheets.json").read_bytes())
assert expected.keys().isdisjoint(edge_files)
expected.update(edge_files)
edge = defaultdict(list)
local = {
    hashlib.sha256(p.read_bytes()).hexdigest(): p
    for p in archives.glob("*.zip")
    if (m := re.search(r"\d{9}", p.name)) and m[0] in expected
}
for count, (key, digest) in enumerate(expected.items()):
    filename = local[digest]
    files[key] = hashlib.sha256(filename.read_bytes()).hexdigest()
    with zipfile.ZipFile(filename) as z:
        names = z.namelist()
        assert (
            pyproj.CRS.from_wkt(
                z.read(next(n for n in names if n.endswith(".prj"))).decode()
            ).to_epsg()
            == 5186
        )
        for f in names:
            k = Path(f).stem[:8]
            if not f.endswith(".shp") or k not in [
                "N1P_F002",
                "N1L_F001",
                "N1L_F004",
                "N1A_E003",
                "N1A_A001",
                "N1A_A003",
                "N1L_A003",
                "N1A_A006",
                "N1A_A007",
                "N1A_A009",
                "N1A_B001",
            ]:
                continue

            def read(ext):
                return io.BytesIO(z.read(f[:-3] + ext))

            sh = shapefile.Reader(
                shp=read("shp"),
                dbf=read("dbf"),
                encoding="cp949",
                encodingErrors="replace",
            )
            vals = []
            geom = []
            for rec in sh.iterShapeRecords():
                if not rec.shape.points:
                    continue
                g = shape(rec.shape.__geo_interface__)
                val = (
                    rec.record[0]
                    if k == "N1P_F002"
                    else (
                        rec.record[1]
                        if k == "N1L_F001"
                        else (
                            list(rec.record)[:4]
                            if k == "N1L_F004"
                            else list(rec.record)[:3] if k == "N1L_A003" else None
                        )
                    )
                )
                geom.append(g)
                vals.append(val)
            if geom:
                gg = s.transform(np.array(geom, dtype=object), game)
                (edge if key in edge_files else layers)[k].extend(
                    zip(gg, vals, [key] * len(gg))
                )
    if count % 50 == 0:
        print(count, flush=True)
print({k: len(v) for k, v in layers.items()})
import struct
from scipy import ndimage as nd
from rasterio.features import rasterize
from affine import Affine

data = scratch
features = json.loads((data / "features.json").read_bytes())
chunks = Path("public/chunks")


def geometry(k):
    return [g for g, v, f in layers[k]]


def paint(gs, x, z, step, n):
    return rasterize(
        gs,
        out_shape=n,
        transform=Affine(step, 0, x - step / 2, 0, step, z - step / 2),
        dtype="uint8",
    )


guards = []
for row in han["packed"]:
    _, w, x, z, u, v, *_ = row
    a = min(0, *row[9::7]) - 145
    b = max(row[13::7]) + 145
    guards.append(
        s.LineString([(x + t * u, z + t * v) for t in [a, b]]).buffer(w / 2 + 80)
    )
for tracks in han["rail"].values():
    for track in tracks:
        guards.append(s.LineString(np.array(track)[:, :2]).buffer(85))
guard = s.union_all(guards)
old = set()


def base(p):
    b = p.read_bytes()
    o = 33091
    if b[o : o + 4] == b"YDM1":
        count = struct.unpack_from("<H", b, o + 4)[0]
        for k in range(count):
            old.add(struct.unpack_from("<hh", b, o + 6 + k * 5206))
        o += 6 + count * 5206
    assert len(b) == o or b[o : o + 4] == b"HBM1"
    return b[:o]


for i, j in features["keys"]:
    base(chunks / f"height_{i}_{j}.bin")
guard = s.union_all(
    [
        guard,
        s.box(-6600, 2900, -2400, 6100),
        *[s.box(i * 50 - 1, j * 50 - 1, i * 50 + 51, j * 50 + 51) for i, j in old],
    ]
)
s.prepare(guard)
X, Z = -17000, -5000
shape = (1300, 3500)
water = paint(geometry("N1A_E003"), X, Z, 10, shape)
mask = paint([corridor], X, Z, 10, shape)
lab, _ = nd.label(water)
large = np.bincount(lab.ravel()) > 550
large[0] = False
wet = large[lab]
near = nd.distance_transform_edt(~wet)[2::5, 2::5]
inside = nd.distance_transform_edt(wet)[2::5, 2::5]
hills = paint([g for g, v, f in layers["N1L_F001"] if v and v >= 30], X, Z, 10, shape)
hill = nd.maximum_filter(hills, 21)[2::5, 2::5] > 0
jj, ii = np.where(
    ((near <= 29) | (hill & (near <= 43))) & (inside <= 4) & (mask[2::5, 2::5] > 0)
)
ii += X // 50
jj += Z // 50
valid = ~s.intersects(guard, s.box(ii * 50, jj * 50, ii * 50 + 50, jj * 50 + 50))
keys = set(map(tuple, features["keys"]))
cells = {
    (int(i), int(j)) for i, j in zip(ii[valid], jj[valid]) if (i // 20, j // 20) in keys
}
tiles = sorted({(i // 20, j // 20) for i, j in cells})
print(
    "wet",
    wet.sum(),
    "protected",
    (~valid).sum(),
    "old",
    len(old),
    "cells",
    len(cells),
    "tiles",
    len(tiles),
    flush=True,
)

from numba import njit

# Ground transport masks. The HD link layer is planimetric only.
paths = [
    g.buffer(max(1.45, (v[0] or 0) / 2))
    for g, v, f in layers["N1L_A003"]
    if v[2] == "자전거전용도로"
]
surfaces = [
    (g, k)
    for k, gs in enumerate([geometry("N1A_A001"), geometry("N1A_A003"), paths], 1)
    for g in gs
]
trees = []


def index(gs):
    trees.append(s.STRtree(gs))


index([g for g, k in surfaces])
deck = []
center = []
ground = []
for c, w, b, pts in features["roads"]:
    if len(pts) < 4:
        continue
    g = s.LineString(np.reshape(pts, (-1, 2)))
    if b and c < 6:
        deck.append(g.buffer(w / 2 + 4))
        center.append(g.buffer(3.0))
    elif c < 8:
        ground.append(g.buffer(max(2, w / 2)))
links = []
# HD tiles intersecting the extended hillside patches beyond the initial corridor.
hd_files = set((scratch / "files.txt").read_text().splitlines())
hd_files.update(["/public/data/hd/-4_-1.bin", "/public/data/hd/0_1.bin"])
for f in sorted(hd_files):
    if not f.startswith("/public/data/hd/"):
        continue
    buf = Path(f[1:]).read_bytes()
    assert buf[:4] == b"HDR1"
    off = 28
    for w, n in zip([4, 3, 5, 5, 6], struct.unpack_from("<5I", buf, 4)):
        if w == 6:
            a = (
                np.frombuffer(buf, "<i2", n * w, off)
                .reshape(n, w)[:, :4]
                .reshape(-1, 2, 2)
                / 10
                + np.array(list(map(int, Path(f).stem.split("_")))) * 2000
            )
            links.extend(s.linestrings(a))
        off += 2 * w * n
index(deck)
index(ground)
index(links)
index(geometry("N1A_E003"))
contours = [(g, v) for g, v, f in layers["N1L_F001"] if v and v >= 3]
spots = [(g, v) for g, v, f in layers["N1P_F002"] if v and v >= 3]
index([g for g, v in contours])
index([g for g, v in spots])
print("links", len(links), "paths", len(paths), flush=True)
H = np.full((1501, 3801), np.nan, "f")
CV = np.zeros_like(H, "u1")
for i, j in sorted(features["keys"]):
    if -18 <= i < 20 and -6 <= j < 9:
        p = data / f"height_{i}_{j}.bin"
        a = (i + 18) * 100
        b = (j + 6) * 100
        for M, dt, off in [(H, "<f4", 0), (CV, "u1", 44100)]:
            M[b : b + 101, a : a + 101] = np.fromfile(
                p, dt, 105**2, offset=off
            ).reshape(105, 105)[2:103, 2:103]
if np.isnan(H).any():
    ids = nd.distance_transform_edt(
        np.isnan(H), return_indices=True, return_distances=False
    )
    H = H[tuple(ids)]
    CV = CV[tuple(ids)]


@njit
def sample(X, Z, n, step, H, CV):
    out = np.empty((n, n), np.float32)
    for j in range(n):
        r, v = divmod(Z + 6000 + j * step, 10)
        v /= 10.0
        for i in range(n):
            c, u = divmod(X + 18000 + i * step, 10)
            u /= 10.0
            a, b, h, d = H[r, c], H[r, c + 1], H[r + 1, c], H[r + 1, c + 1]
            e, f, g, k = (
                CV[r, c] == 3,
                CV[r, c + 1] == 3,
                CV[r + 1, c] == 3,
                CV[r + 1, c + 1] == 3,
            )
            diff = abs(a - d) - abs(b - h)
            if not (e == f == g == k) and (
                diff < -0.01 or (diff <= 0.01 and e == k and f != g)
            ):
                out[j, i] = (
                    a + (b - a) * u + (d - b) * v
                    if u >= v
                    else a + (h - a) * v + (d - h) * u
                )
            else:
                out[j, i] = (
                    a + (b - a) * u + (h - a) * v
                    if u + v <= 1
                    else d + (h - d) * (1 - u) + (b - d) * (1 - v)
                )
    return out


# Keep the reference footprint for paired tests. Extend only where there is
# space on the landward side for a surveyed grade to meet the coarse mesh.
reference = cells.copy()
extra = set()
tree_high = s.STRtree([g for g, v in contours if v >= 30])
for point, value in spots:
    i = int(point.x // 50)
    j = int(point.y // 50)
    if (i, j) not in reference or value >= 180:
        continue
    radius = (
        130 if len(tree_high.query(point.buffer(80), predicate="intersects")) else 55
    )
    for a in range(i - 3, i + 4):
        for b in range(j - 3, j + 4):
            if (a, b) in reference or (a // 20, b // 20) not in keys:
                continue
            cell = s.box(a * 50, b * 50, a * 50 + 50, b * 50 + 50)
            if point.distance(cell) > radius or guard.intersects(cell):
                continue
            if corridor.contains(cell.centroid) or (
                point.distance(cell) < 15 and corridor.distance(cell) < 15
            ):
                extra.add((a, b))
cells = reference | extra
tiles = sorted({(a // 20, b // 20) for a, b in cells})
print("transition", len(extra), len(cells), len(tiles), flush=True)

# Follow high-relief contours across the edges of the original survey.
# Do not end a transition on a hilltop if the same sheets continue inland.

high = [(g, v) for g, v in contours if 25 <= v < 180]
points, owners = s.get_coordinates(
    s.segmentize([g for g, v in high], 6), return_index=True
)
x, z = points.T
ref = nd.map_coordinates(
    H, [(z + 6000) / 10, (x + 18000) / 10], order=1, mode="nearest"
)
gap = np.abs(ref - np.array([v for g, v in high])[owners])
seeds = set(
    zip(np.floor(x[gap > 13] / 50).astype(int), np.floor(z[gap > 13] / 50).astype(int))
)


def allowed(a, b):
    rect = s.box(50 * a, 50 * b, 50 * a + 50, 50 * b + 50)
    return (
        (a // 20, b // 20) in keys
        and not guard.intersects(rect)
        and city.contains(rect.centroid)
    )


s.prepare(city)
leading = cells & seeds
seen = set(leading)
for _ in range(10):
    leading = {
        (i + a, j + b)
        for i, j in leading
        for a, b in ((-1, 0), (1, 0), (0, 1), (0, -1))
        if (i + a, j + b) in seeds
        and (i + a, j + b) not in seen
        and allowed(i + a, j + b)
    }
    seen.update(leading)
original = cells.copy()
cells.update(
    (int(i + a), int(j + b))
    for i, j in seen
    for a in range(-2, 3)
    for b in range(-2, 3)
    if (i + a, j + b) not in original and allowed(i + a, j + b)
)
tiles = sorted({(i // 20, j // 20) for i, j in cells})
print("hills", len(cells), len(cells - original), flush=True)


# Add perimeter data only after fixing the comparison footprint and ordering.
assert len(cells) == 11058
comparison_cells = cells.copy()
base_points = len(spots)
contours.extend((g, v) for g, v, _ in edge["N1L_F001"] if v and v >= 3)
spots.extend((g, v) for g, v, _ in edge["N1P_F002"] if v and v >= 3)
layers["N1L_F004"].extend(edge["N1L_F004"])
trees[5] = s.STRtree([g for g, v in contours])
trees[6] = s.STRtree([g for g, v in spots])
# Extend across the survey cut only where it splits a steep contour run.
# Keep the outer seam on available terrain, never in a bridge exclusion.
adjacent = set(tiles)
rim = set()
for i, j in cells:
    if (i, j) not in seeds or city.boundary.distance(
        s.Point(i * 50 + 25, j * 50 + 25)
    ) > 140:
        continue
    for a in range(i - 2, i + 3):
        for b in range(j - 2, j + 3):
            if (a, b) in cells or (a // 20, b // 20) not in adjacent:
                continue
            rect = s.box(a * 50, b * 50, a * 50 + 50, b * 50 + 50)
            if city.distance(rect.centroid) < 80 and not guard.intersects(rect):
                rim.add((a, b))
# Spot observations must have a full interpolation stencil even on the
# last row of a tile. Only extend where the entire patch clears the guard.
inside = cells | rim
for point, _ in spots:
    i, j = int(point.x // 50), int(point.y // 50)
    if (i, j) not in inside:
        continue
    for a in range(i - 1, i + 2):
        for b in range(j - 1, j + 2):
            if (a // 20, b // 20) not in adjacent or (a, b) in cells:
                continue
            rect = s.box(a * 50, b * 50, a * 50 + 50, b * 50 + 50)
            if (
                point.distance(rect) < 12
                and city.distance(rect.centroid) < 80
                and not guard.intersects(rect)
            ):
                rim.add((a, b))
cells.update(rim)
print("seam", len(rim), flush=True)
walls = [(g, min(5, v[3])) for g, v, _ in layers["N1L_F004"] if v[3] and v[3] > 0]
index([g for g, v in walls])
index(center)


def shoulder(H, CV, contours, trees, tiles, cells, guard):
    # Shared 10 m lattice. Match both sides of the transition to the 1 m mesh.
    tile_set = set(tiles)
    mask = np.zeros(H.shape, bool)
    for i, j in cells:
        x, z = 1800 + i * 5, 600 + j * 5
        mask[z : z + 5, x : x + 5] = True
    border = mask | np.roll(mask, 1, 0)
    border = border | np.roll(border, 1, 1)
    inner = mask & np.roll(mask, 1, 0)
    inner = inner & np.roll(inner, 1, 1)
    seam = border & ~inner
    delta = np.zeros_like(H)
    # Limit the transition to covered tiles and their identical 20 m halos.
    for i, j in tiles:
        l, r = i * 1000 - 130, j * 1000 - 130
        box = s.box(l, r, l + 1260, r + 1260)
        ids = sorted(trees[5].query(box))
        gs = [
            (contours[k][0], float(contours[k][1])) for k in ids if contours[k][1] < 180
        ]
        if not gs:
            continue

        def burn(gs):
            return rasterize(
                gs,
                out_shape=(127, 127),
                transform=Affine(10, 0, l - 5, 0, 10, r - 5),
                dtype="float32",
            )

        def shapes(k):
            return [(trees[k].geometries[n], 1) for n in sorted(trees[k].query(box))]

        # Aggregate contours by fractional support to avoid aliasing narrow ridges.
        y, x = (r + 6000) // 10, (l + 18000) // 10
        if y < 0 or x < 0 or y + 127 > H.shape[0] or x + 127 > H.shape[1]:
            continue
        sl = np.s_[y : y + 127, x : x + 127]
        base = H[sl]
        contour = rasterize(
            gs,
            out_shape=(635, 635),
            transform=Affine(2, 0, l - 5, 0, 2, r - 5),
            dtype="float32",
        )

        def total(v):
            return v.reshape(127, 5, 127, 5).sum(axis=(1, 3)).astype("f")

        obs = total(contour > 0)
        sums = total(contour)
        wet = shapes(4) + shapes(8)
        keep = (CV[sl] != 3) & (base > 3.58)
        if wet:
            keep &= burn(wet) == 0
        obs[~keep] = 0
        sums[~keep] = 0

        def blur(a, sigma):
            return nd.gaussian_filter(a, sigma, truncate=3)

        def estimate(sigma, prior, w):
            return (blur(sums, sigma) + prior * w) / (blur(obs, sigma) + w)

        broad = estimate(3, base, 0.02)
        target = estimate(0.77, broad, 0.075)
        err = target - base
        bad = seam[sl] & (abs(err) > 3.2) & (obs > 0) & keep
        if not bad.any():
            continue
        distance = nd.distance_transform_edt(~bad)
        weight = np.clip((9 - distance) / 6, 0, 1)
        weight = weight * weight * (3 - 2 * weight)
        # Every incident quad must clear the bridge exclusion, including corners.
        iz, ix = np.nonzero((weight > 0) & keep)
        px = l + ix * 10
        pz = r + iz * 10
        clear = ~s.intersects(guard, s.box(px - 10, pz - 10, px + 10, pz + 10))
        for dx in (-20, 20):
            for dz in (-20, 20):
                clear &= np.array(
                    [
                        ((x + dx) // 1000, (z + dz) // 1000) in tile_set
                        for x, z in zip(px, pz)
                    ]
                )
        weight[iz[~clear], ix[~clear]] = 0
        fixed = (weight == 0) | ~keep
        margin = nd.distance_transform_edt(~fixed)
        proposed = err * weight * np.minimum(1, margin / 2.35)
        proposed = np.clip(proposed, -margin * 9, margin * 9)
        proposed[fixed] = 0
        # Constrained smoothing outside the seam; limit transverse road gradients.
        surface = base + proposed
        road = shapes(3) + shapes(2)
        drive = burn(road) > 0 if road else np.zeros_like(keep)
        for k in range(18):
            change = 0.0
            for axis in (0, 1):
                for d in (-1, 1):
                    diff = np.roll(surface, d, axis) - surface
                    limit = np.where(drive & np.roll(drive, d, axis), 2.0, 6.0)
                    change += diff - np.clip(diff, -limit, limit)
            surface += (0.16 * change + 0.036 * (base + proposed - surface)) * (~fixed)
        # Retain relief at extreme cut faces, bounded by the available
        # run to a fixed node and the original observation.
        support = np.clip((abs(err) - 19) / 8, 0, 1) * weight
        surface += support * np.clip(base + proposed - surface, -1.65, 1.65)
        delta[y + 13 : y + 113, x + 13 : x + 113] = (surface - base)[13:113, 13:113]
    # Missing adjacent tiles cannot carry a matching halo.
    rr, cc = np.nonzero(delta)
    for dx in (-21, 21):
        for dz in (-21, 21):
            missing = [
                ((x * 10 - 18000 + dx) // 1000, (z * 10 - 6000 + dz) // 1000)
                not in tile_set
                for x, z in zip(cc, rr)
            ]
            delta[rr[missing], cc[missing]] = 0
    # A bank may be dry in its owner tile but fall into the filtered water
    # mask of a neighbour's halo. Leave such vertices unchanged everywhere.
    for i, j in tiles:
        x, z = 1800 + i * 100 - 2, 600 + j * 100 - 2
        if x < 0 or z < 0:
            continue
        cover = np.fromfile(
            data / f"height_{i}_{j}.bin", "u1", 105**2, offset=44100
        ).reshape(105, 105)
        delta[z : z + 105, x : x + 105][cover == 3] = 0
    rr, cc = np.nonzero(delta)
    px = cc * 10 - 18000
    pz = rr * 10 - 6000
    assert not np.any(s.intersects(guard, s.box(px - 10, pz - 10, px + 10, pz + 10)))
    return np.rint(delta * 100).astype("<i2")


correction = shoulder(H, CV, contours, trees, tiles, cells, guard)
# The outer edge of each fine patch must interpolate exactly the same
# centimetre-quantised nodes that the client receives in HTM1.
adjusted = H.copy()
modified = correction != 0
adjusted[modified] = (np.rint(H[modified] * 100) + correction[modified]) / 100


def append_transition(body, i, j):
    x, z = 1800 + i * 100 - 2, 600 + j * 100 - 2
    sl = np.s_[z : z + 105, x : x + 105]
    ids = np.flatnonzero(correction[sl])
    if len(ids):
        heights = np.rint(adjusted[sl].ravel()[ids] * 100)
        assert np.all(abs(heights) < 32767)
        body += struct.pack("<4sH", b"HTM1", len(ids))
        body += np.column_stack([ids, heights]).astype("<i2").tobytes()


def prep(i, j):
    x = i * 1000
    z = j * 1000
    X = x - 120
    Z = z - 120
    n = 621
    box = s.box(X - 2, Z - 2, X + 1242, Z + 1242)

    def ids(k):
        return sorted(trees[k].query(box))

    def burn(gs):
        return paint(gs, X, Z, 2, (n, n))

    mat = paint([surfaces[k] for k in ids(0)], x, z, 1, (1001, 1001))
    # Keep the old test population even after separating medians from verges.
    exclude = burn(trees[1].geometries[ids(1)]) > 0
    protect = burn(trees[8].geometries[ids(8)]) > 0
    links = burn(trees[3].geometries[ids(3)]) > 0
    road = (
        burn(trees[2].geometries[ids(2)]) | burn(trees[0].geometries[ids(0)]) | links
    ) > 0
    road = nd.maximum_filter(road, 5)
    water = burn(trees[4].geometries[ids(4)]) > 0
    orig = sample(X, Z, n, 2, adjusted, CV)
    wet = water & (orig <= 3.56)
    pad = np.array(
        [
            [(a, b) in cells for a in range(i * 20 - 3, i * 20 + 23)]
            for b in range(j * 20 - 3, j * 20 + 23)
        ]
    )
    full = pad.repeat(25, 0).repeat(25, 1)
    valid = nd.minimum_filter(full, 2)[15:636, 15:636]
    free = valid & ~protect & ~wet
    gs = [(contours[k][0], float(contours[k][1])) for k in ids(5)]
    a = (
        rasterize(
            gs,
            out_shape=orig.shape,
            transform=Affine(2, 0, X - 1, 0, 2, Z - 1),
            dtype="float32",
        )
        if gs
        else np.zeros_like(orig)
    )
    a[(a >= 180) | water | protect] = 0
    points = []
    for k in ids(6):
        p, h = spots[k]
        u = (p.x - X) / 2
        v = (p.y - Z) / 2
        r, c = round(v), round(u)
        if not (0 <= r < n and 0 <= c < n) or exclude[r, c] or water[r, c]:
            continue
        points.append(
            (
                u,
                v,
                h,
                k < base_points and k % 5 == 0,
                k < base_points and (int(p.x // 50), int(p.y // 50)) in reference,
            )
        )
    orig1 = sample(x, z, 1001, 1, adjusted, CV)
    walls_here = [walls[k] for k in ids(7)]
    wall = (
        rasterize(
            walls_here,
            out_shape=orig.shape,
            transform=Affine(2, 0, X - 1, 0, 2, Z - 1),
            dtype="float32",
        )
        if walls_here
        else np.zeros_like(orig)
    )
    return orig, road, links, free, mat, a, np.array(points), orig1, wall


@njit(nogil=True)
def smooth(y, prior, weight, free, roads, hd, wall, niter):
    # Node-centred relaxation. Estimate local gradient in both axes on the
    # same face so diagonal streets are not allowed a steeper grade.
    coords = np.nonzero(free[1:-1, 1:-1])
    for k in range(niter):
        for p in range(len(coords[0])):
            l = p if k % 2 else len(coords[0]) - 1 - p
            r = coords[0][l] + 1
            c = coords[1][l] + 1
            h = y[r, c]
            force = weight[r, c] * (prior[r, c] - h)
            mass = weight[r, c]
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                i = r + dr
                j = c + dc
                d = y[i, j] - h
                cross = 0.25 * (
                    y[i + dc, j + dr]
                    + y[r + dc, c + dr]
                    - y[i - dc, j - dr]
                    - y[r - dc, c - dr]
                )
                mag = (d * d + cross * cross) ** 0.5
                route = roads[r, c] and roads[i, j]
                hard = hd[r, c] and hd[i, j]
                w = 7.0 if hard else 3.0 if route else 1.0
                if wall[r, c] or wall[i, j]:
                    w *= 0.44
                # Limit diffusion across abrupt terrain breaks, while still damping
                # excessively steep steps and preserving the shape of a mapped wall.
                lim = 0.118 if route else 0.15
                if mag <= lim:
                    w *= 0.027
                else:
                    excess = mag - lim
                    w *= (
                        0.027
                        + min(excess, 0.113) / mag
                        + 0.096 * max(0.0, mag - 1.18) / mag
                    )
                force += w * d
                mass += w
            y[r, c] += 1.17 * force / mass
    return y


@njit(nogil=True)
def grade_surface(h, free, road, link):
    # Final projection on the actual 1 m mesh. Preserve breaks at embankments
    # and minimise crossfall on the interior of mapped road strips.
    rows, cols = np.nonzero(free[1:-1, 1:-1])
    # Both right triangles use a single planar gradient, exactly as in the mesh.
    for k in range(66):
        for q in range(len(rows)):
            j, i = rows[q] + 1, cols[q] + 1
            for step in (1, -1):
                r, c = j + step, i + step
                if not (free[r, i] and free[j, c]):
                    continue
                u, v = h[j, c] - h[j, i], h[r, i] - h[j, i]
                g = (u * u + v * v) ** 0.5
                if g < 0.074:
                    continue
                path = road[j, i] and road[r, i] and road[j, c]
                hd = link[j, i] and link[r, i] and link[j, c]
                if k < 11:
                    d = 0.38 * max(0.0, g - 0.348)
                elif g < 0.532:
                    d = 0.22 * max(0.0, g - 0.348)
                else:
                    d = 0.20 * max(0.0, g - 0.624)
                if g < 0.309:
                    d += 0.84 * max(0.0, g - 0.175)
                if k > 59 and g > 0.17:
                    d *= 0.39
                if g < 0.14:
                    d += 0.42 * (g - 0.074)
                if path:
                    if k < 38:
                        d = max(d, 0.49 * (g - 0.07))
                    if g < 0.17:
                        d = max(d, 0.69 * (g - 0.072))
                if hd:
                    if k < 55:
                        d = max(d, 0.50 * (g - 0.07))
                    if g < 0.193:
                        d = max(d, 0.7 * (g - 0.07))
                if not path and (road[j, i] or road[r, i] or road[j, c]) and g < 0.66:
                    d *= 0.018
                if not hd and (link[j, i] or link[r, i] or link[j, c]) and g < 0.62:
                    d *= 0.018
                # Limit abrupt drops even across the road shoulder.
                d = max(d, 0.43 * max(0.0, g - 0.75))
                # Least-squares change of the three vertices at fixed mean.
                a = d / g
                shift = a * (u + v) / 3
                h[j, i] += shift
                h[j, c] += shift - a * u
                h[r, i] += shift - a * v
    return h


@njit(nogil=True)
def ease(h, inside):
    for k in range(48):
        for j in range(1, 1000):
            for i in range(1, 1000):
                if not inside[j, i]:
                    continue
                y = h[j, i]
                diff = 0.0
                for r, c in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                    d = h[r, c] - y
                    if abs(d) > 0.54:
                        diff += np.copysign(abs(d) - 0.54, d)
                h[j, i] += 0.235 * diff
    return h


@njit(nogil=True)
def redistribute(h, rows, cols):
    for k in range(285):
        for q in range(len(rows)):
            l = q if k % 2 else len(rows) - 1 - q
            r, c = rows[l], cols[l]
            y = h[r, c]
            d = 0.0
            for dr, dc in (
                (0, -1),
                (0, 1),
                (1, 0),
                (-1, 0),
                (1, 1),
                (1, -1),
                (-1, 1),
                (-1, -1),
            ):
                delta = h[r + dr, c + dc] - y
                limit = 1.11 if dr and dc else 0.78
                if abs(delta) > limit:
                    d += np.copysign(abs(delta) - limit, delta)
            h[r, c] += 0.18 * d
    return h


def cliffs(surface, inside):
    # Use diagonal constraints too. The cardinal limit alone permits much
    # steeper diagonal cuts on the sides of hills.
    steep = np.hypot(*np.gradient(surface)) > 0.855
    steep = nd.maximum_filter(steep, 31) & inside
    steep[[0, -1], :] = False
    steep[:, [0, -1]] = False
    return redistribute(surface, *np.nonzero(steep))


def cleanup(fine, road, links, free, points):
    def expand(m):
        return m[60:561, 60:561].repeat(2, axis=0).repeat(2, axis=1)[:1001, :1001]

    mobile = expand(nd.minimum_filter(free, 3))
    for u, v, h, test, p in points:
        # Keep the interpolation footprint of spot heights fixed.
        r, c = round(2 * v - 120), round(2 * u - 120)
        if 0 <= r <= 1000 and 0 <= c <= 1000:
            mobile[max(0, r - 2) : r + 3, max(0, c - 2) : c + 3] = False
    updated = grade_surface(
        fine.astype("f") * 0.01,
        mobile,
        expand(road),
        expand(nd.maximum_filter(links, 3)),
    )
    taper = np.minimum(1, nd.distance_transform_edt(mobile) / 4)
    change = np.clip(updated * 100 - fine, -110, 110) * taper
    surface = (fine + change).astype("f") * 0.01
    # Ease cliffs into the fixed perimeter without moving a boundary vertex.
    inside = nd.zoom(free[60:561, 60:561].astype("f"), 1001 / 501, order=1) > 0.01
    for u, v, h, test, p in points:
        r, c = round(2 * v - 120), round(2 * u - 120)
        if 0 <= r <= 1000 and 0 <= c <= 1000:
            inside[max(0, r - 1) : r + 2, max(0, c - 1) : c + 2] = False
    return np.rint(cliffs(ease(surface, inside), inside) * 100).astype("<i2")


@njit(nogil=True)
def balance(y, free, road, hd, weight, count):
    # Relax the 2 m grid before projecting faces on the final 1 m surface.
    rows, cols = np.nonzero(free[1:-1, 1:-1])
    for k in range(count):
        for l in range(len(rows)):
            pos = l if k % 2 else len(rows) - 1 - l
            r, c = rows[pos] + 1, cols[pos] + 1
            for dr, dc in (
                (0, 1),
                (1, 0),
                (1, 1),
                (1, -1),
                (0, -1),
                (-1, 0),
                (-1, -1),
                (-1, 1),
            ):
                j, i = r + dr, c + dc
                if (dr < 0 or dr == 0 and dc < 0) and free[j, i]:
                    continue
                delta = y[j, i] - y[r, c]
                scale = 1.41421356 if dr and dc else 1.0
                d = abs(delta) / scale
                if d <= 0.13:
                    continue
                on = road[r, c] and road[j, i]
                trunk = hd[r, c] and hd[j, i]
                # Limit large height discontinuities first.
                lift = 0.24 * max(0.0, d - 0.75)
                if trunk:
                    lift += 0.28 * (d - 0.13)
                elif on:
                    lift += 0.22 * (d - 0.13)
                if road[r, c] != road[j, i] or hd[r, c] != hd[j, i]:
                    lift = 0.255 * max(0.0, d - 0.815)
                if not free[j, i] and d < 0.85:
                    lift *= 0.06
                if k > 26:
                    if d < 0.72:
                        lift = 0
                    if trunk:
                        lift += 0.16 * max(0.0, d - 0.13)
                    if on and d < 0.48:
                        lift += 0.19 * (d - 0.13)
                    if d < 0.27:
                        lift += 0.13 * (d - 0.13)
                if k > 9 and free[j, i] and dr + dc == 1 and dr >= 0 and dc >= 0:
                    # Use the grade vector, including slope transverse to the edge.
                    cross = 0.25 * (
                        y[j + dc, i + dr]
                        + y[r + dc, c + dr]
                        - y[j - dc, i - dr]
                        - y[r - dc, c - dr]
                    )
                    mag = (d * d + cross * cross) ** 0.5
                    if mag < 0.295:
                        lift += 0.22 * d * max(0.0, 1 - 0.132 / mag)
                    elif mag < 0.58:
                        lift += 0.24 * d * max(0.0, 1 - 0.31 / mag)
                    elif mag > 0.67:
                        lift += 0.21 * d * (1 - 0.67 / mag)
                    if (road[r, c] != road[j, i] or hd[r, c] != hd[j, i]) and mag < 1.0:
                        lift *= 0.05
                corr = np.copysign(lift * scale, delta)
                y[r, c] += corr / (1 + weight[r, c])
                if free[j, i]:
                    y[j, i] -= corr / (1 + weight[j, i])
    return y


@njit(nogil=True)
def pave(h, free, road, hd):
    r, c = np.nonzero((road & free)[1:-1, 1:-1])
    for k in range(124):
        for q in range(len(r)):
            j, i = r[q] + 1, c[q] + 1
            for a, b in ((j + 1, i), (j, i + 1), (j + 1, i + 1), (j + 1, i - 1)):
                if not road[a, b] or not free[a, b]:
                    continue
                d = h[a, b] - h[j, i]
                limit = 0.131 * (1.414 if a != j and b != i else 1.0)
                if abs(d) < limit:
                    continue
                w = 0.30 if k < 59 or abs(d) < limit * 1.85 else 0.09
                if hd[a, b] != hd[j, i]:
                    w *= 0.01
                corr = w * np.copysign(abs(d) - limit, d)
                h[j, i] += corr
                h[a, b] -= corr
    return h


def estimate(orig, a, controls):
    def blur(y, s):
        return nd.gaussian_filter(y, s, truncate=3)

    obs = (a > 0).astype("f")
    data = a.copy()
    for u, v, h in controls:
        r, c = round(v), round(u)
        obs[r, c] = 21
        data[r, c] = 21 * h
    # Integrate with a larger kernel when few nearby observations exist.
    broad = (blur(data, 34) + orig * 0.00025) / (blur(obs, 34) + 0.00025)
    interp = (blur(data, 12) + 0.002 * broad) / (blur(obs, 12) + 0.002)
    small = blur(obs, 4)
    near = (blur(data, 4) + interp * 0.002) / (small + 0.002)
    target = near + 0.42 * np.clip(near - interp, -4, 4) * np.minimum(1, small * 110)
    return target


def solve(inputs, hold=True):
    orig, road, links, free, mat, a, points, orig1, wall = inputs
    controls = []
    check = []
    for u, v, h, test, p in points:
        r, c = round(v), round(u)
        if h >= 180:
            continue
        if p and 60 <= u < 560 and 60 <= v < 560:
            check.append((u, v, h, test))
        if (test and hold) or not free[r, c]:
            continue
        controls.append((u, v, h))
    target = estimate(orig, a, controls)
    dist = nd.distance_transform_edt(free).astype("f")
    y = orig + np.minimum(1.0, dist / 18) * (target - orig)
    hd = nd.maximum_filter(links, 7)
    obs = (a > 0).astype("f")
    weight = 0.009 + 0.35 * obs
    prior = (0.009 * target + 0.35 * a) / weight
    weight *= np.minimum(1.0, dist / 8) ** 2
    for u, v, h in controls:
        r, c = round(v), round(u)
        s = np.s_[max(0, r - 2) : r + 3, max(0, c - 2) : c + 3]
        mask = free[s] & (a[s] == 0)
        prior[s][mask] = h
        weight[s][mask] = 8
        weight[r, c] = 250
        prior[r, c] = h
    y = smooth(y, prior, weight, free, road, hd, wall, 90)

    # Redistribute sharp breaks, preserving absolute observations.
    # Recover the regional slope with a weighted local mean, limiting the
    # displacement of locally surveyed heights.
    den = nd.gaussian_filter(free.astype("f"), 9)
    mean = nd.gaussian_filter(y * free, 9) / np.maximum(0.001, den)
    # Retain local relief at mapped ridges and depressions.
    relief = nd.maximum_filter(target, 13) - nd.minimum_filter(target, 13)
    gain = 0.86 - 0.78 * np.clip((abs(target - mean) - relief * 0.35) / 2, 0, 1)
    y += np.clip(mean - y, -4, 4) * np.minimum(1, dist / 11) * gain
    # Bring back the coherent part of contour residuals before relaxing faces.
    support = obs * free
    density = nd.gaussian_filter(support, 3)
    offset = nd.gaussian_filter((a - y) * support, 3) / (0.025 + density)
    y += 0.315 * np.clip(offset, -4.0, 4.0) * np.minimum(1.0, dist / 10)
    # Propagate the relief at the high and low ends of a stack of contours.
    # An unbiased local mean otherwise erodes isolated knolls and raises valleys.
    slope_support = nd.gaussian_filter(obs, 9)
    local = nd.gaussian_filter(a, 9) / np.maximum(slope_support, 0.0001)
    difference = np.clip(target - local, -4, 4) * np.minimum(1, slope_support * 75)
    ridge = target + 0.52 * difference
    regional = y.copy()
    grid = balance(y, free, road, nd.maximum_filter(links, 5), weight, 83)
    offset = nd.gaussian_filter((regional - grid) * free, 3)
    grid += (
        np.sign(offset) * np.maximum(0, abs(offset) - 0.81) * np.minimum(1.0, dist / 10)
    )

    # Correct only sustained regional bias, retaining local gradients.
    bias = nd.gaussian_filter((ridge - grid) * free, 5)
    grid += (
        np.sign(bias)
        * np.maximum(0, np.minimum(5, abs(bias)) - 2.6)
        * np.minimum(1, dist / 8)
        * 0.64
    )
    # Restore observed relief at isolated hilltops, using the highest local
    # contour only if surrounding contours descend away from it.
    crest = nd.maximum_filter(a, 25)
    lower = nd.minimum_filter(np.where(a > 0, a, 200), 45)
    summit = (
        (crest >= 25)
        & (target > crest - 0.9)
        & (crest - lower >= 5)
        & (target >= nd.maximum_filter(target, 19) - 0.7)
    )
    upper = nd.gaussian_filter(np.clip(crest + 2.1 - grid, 0, 4.5) * summit, 5)
    grid += np.minimum(3.5, upper * 2.3) * np.minimum(1, dist / 11)
    low = np.where(
        (target < 10.5) & (target + 3.2 < grid), np.clip(grid - target - 1.0, 0, 6), 0
    )
    grid -= nd.gaussian_filter(low, 3) * 1.12 * np.minimum(1, dist / 5)
    # Regularise short oscillations between contours before grading roads.
    broad = nd.gaussian_filter(grid * free, 4) / np.maximum(
        0.01, nd.gaussian_filter(free.astype("f"), 4)
    )
    grid += np.clip(broad - grid, -2, 2) * np.minimum(1, dist / 10) * 0.68
    sparse = nd.gaussian_filter(obs, 9)
    relief = (
        np.clip(orig - target, -3, 3)
        * np.clip(1 - sparse * 35, 0, 1)
        * (target <= 15)
        * (target >= 9)
        * (orig > target)
        * (difference > 0)
    )
    grid += nd.gaussian_filter(relief, 7) * np.minimum(1, dist / 11) * 0.95
    grid = pave(grid, free, road, nd.maximum_filter(links, 5))

    def blur(y, s):
        return nd.gaussian_filter(y, s, truncate=3)

    for u, v, h in controls:
        r, c = round(v), round(u)
        if not (10 <= r < len(grid) - 10 and 10 <= c < len(grid) - 10):
            continue
        section = np.s_[r - 10 : r + 11, c - 10 : c + 11]
        dr, dc = np.ogrid[-10:11, -10:11]
        radius = min(6, max(2.6, dist[r, c] / 2))
        w = (
            np.maximum(0, 1 - ((dr + r - v) ** 2 + (dc + c - u) ** 2) / (4 * radius**2))
            ** 2
            * free[section]
        )
        # Use a local weighted patch, with no extra peak at the closest grid point.
        smoothed = blur(grid[section], 0.85)
        grid[section] += 0.85 * w * (smoothed - grid[section])
        residual = h - nd.map_coordinates(grid, [[v], [u]], order=1)[0]
        influence = nd.map_coordinates(w, [[v - r + 10], [u - c + 10]], order=1)[0]
        grid[section] += np.clip(residual / max(0.45, influence), -9, 9) * w

    def up(x):
        return nd.zoom(x[60:561, 60:561], 1001 / 501, order=1, prefilter=False)

    mix = np.minimum(1, up(free.astype("f")) * 2)
    fine = np.rint((orig1 + (up(grid) - orig1) * mix) * 100).astype("<i2")

    fine = cleanup(
        fine,
        road,
        links,
        free,
        [p for p in points if p[2] < 180 and not (hold and p[3])],
    )
    tint = mat.copy()
    tint[(mix < 0.3) | (fine < 360)] = 0
    checks = []
    for u, v, h, test in check:
        coord = [[v * 2 - 120], [u * 2 - 120]]
        checks.append(
            [
                u * 2 - 120,
                v * 2 - 120,
                h,
                test,
                float(nd.map_coordinates(orig1, coord, order=1)[0]),
                float(nd.map_coordinates(fine, coord, order=1, output=np.float64)[0])
                / 100,
            ]
        )
    return (
        fine,
        tint,
        checks,
        orig1,
        road[60:561, 60:561],
        links[60:561, 60:561],
        free[60:561, 60:561],
        orig,
        a,
        points,
    )


from concurrent.futures import ThreadPoolExecutor

validation = "--holdout" in sys.argv
out = scratch / "built"
out.mkdir()


from threading import Lock

# Rasterio uses shared GDAL state. Keep the independent numerical solves parallel.
paint_lock = Lock()


def build(ij):
    i, j = ij
    with paint_lock:
        inputs = prep(i, j)
    result = solve(inputs, validation)
    for row in result[2]:
        row[0] += i * 1000
        row[1] += j * 1000
    np.savez(out / f"{i}_{j}.npz", *result)


with ThreadPoolExecutor(4) as pool:
    list(pool.map(build, tiles))


@njit(nogil=True)
def finish(h, inside):
    # Shallow relaxation of the remaining steep triangle faces.
    rows, cols = np.nonzero(inside[1:-1, 1:-1])
    for rep in range(14):
        for t in range(len(rows)):
            r, c = rows[t] + 1, cols[t] + 1
            for k in (1, -1):
                if not (inside[r + k, c] and inside[r, c + k]):
                    continue
                dx = h[r, c + k] - h[r, c]
                dz = h[r + k, c] - h[r, c]
                mag = dx * dx + dz * dz
                if not 0.335**2 < mag < 0.56**2:
                    continue
                rate = 0.40 * (1 - 0.335 / mag**0.5)
                move = rate * (dx + dz) / 3
                h[r, c] += move
                h[r, c + k] += move - rate * dx
                h[r + k, c] += move - rate * dz
    return h


@njit(nogil=True)
def relax_routes(h, inside, path):
    rows, cols = np.nonzero((inside & path)[1:-1, 1:-1])
    for k in range(85):
        for q in range(len(rows)):
            l = q if k % 2 else len(rows) - q - 1
            r, c = rows[l] + 1, cols[l] + 1
            for a, b in ((r + 1, c), (r, c + 1), (r + 1, c + 1), (r + 1, c - 1)):
                if not (inside[a, b] and path[a, b]):
                    continue
                delta = h[a, b] - h[r, c]
                length = 1.414 if a != r and b != c else 1.0
                if abs(delta) < 0.071 * length:
                    continue
                rate = 0.31
                if k > 50 and abs(delta) > 0.19 * length:
                    rate = 0.08
                v = rate * np.copysign(abs(delta) - 0.071 * length, delta)
                h[r, c] += v
                h[a, b] -= v
    return h


@njit(nogil=True)
def relax_faces(h, mask, path):
    rows, cols = np.nonzero(mask[1:-1, 1:-1])
    for k in range(24):
        for t in range(len(rows)):
            r, c = rows[t] + 1, cols[t] + 1
            for step in (1, -1):
                a, b = r + step, c + step
                if not (mask[a, c] and mask[r, b]):
                    continue
                u, v = h[r, b] - h[r, c], h[a, c] - h[r, c]
                g = (u * u + v * v) ** 0.5
                if g < 0.07:
                    continue
                if path[r, c] and path[a, c] and path[r, b]:
                    rate = 0.38 if k < 16 else 0.12
                    if g < 0.147:
                        rate = 0.64
                    d = rate * (g - 0.07)
                elif g < 0.51:
                    d = 0.34 * max(0.0, g - 0.342)
                else:
                    d = 0.24 * max(0.0, g - 0.60)
                m = d / g
                move = m * (u + v) / 3
                h[r, c] += move
                h[r, b] += move - m * u
                h[a, c] += move - m * v
    return h


@njit(nogil=True)
def transitions(h, inside, path, limit0=0.336):
    rows, cols = np.nonzero((inside & path)[1:-1, 1:-1])
    for k in range(38):
        for t in range(len(rows)):
            l = t if k % 2 else len(rows) - 1 - t
            r, c = rows[l] + 1, cols[l] + 1
            for a, b in (
                (r + 1, c),
                (r, c + 1),
                (r - 1, c),
                (r, c - 1),
                (r + 1, c + 1),
                (r + 1, c - 1),
                (r - 1, c + 1),
                (r - 1, c - 1),
            ):
                if not path[a, b]:
                    continue
                if inside[a, b] and (a < r or a == r and b < c):
                    continue
                limit = limit0 if r == a or c == b else 1.35 * limit0
                d = h[a, b] - h[r, c]
                if abs(d) < limit:
                    continue
                delta = 0.40 * np.copysign(abs(d) - limit, d)
                h[r, c] += delta
                if inside[a, b]:
                    h[a, b] -= delta
    return h


@njit(nogil=True)
def soften(h, mask, path):
    rows, cols = np.nonzero(mask[1:-1, 1:-1])
    for k in range(22):
        for t in range(len(rows)):
            r, c = rows[t] + 1, cols[t] + 1
            for step in (1, -1):
                a, b = r + step, c + step
                if not (mask[a, c] and mask[r, b]):
                    continue
                u, v = h[r, b] - h[r, c], h[a, c] - h[r, c]
                g = (u * u + v * v) ** 0.5
                if g < 0.07:
                    continue
                if g < 0.142:
                    d = 0.54 * (g - 0.07)
                elif g < 0.30:
                    d = 0.72 * max(0.0, g - 0.171)
                elif g < 0.50:
                    d = 0.23 * max(0.0, g - 0.351)
                else:
                    continue
                if path[r, c] != path[a, c] or path[r, c] != path[r, b]:
                    d *= 0.20
                m = d / g
                move = m * (u + v) / 3
                h[r, c] += move
                h[r, b] += move - m * u
                h[a, c] += move - m * v
    return h


@njit(nogil=True)
def trim(h, inside, path):
    rows, cols = np.nonzero(inside[1:-1, 1:-1])
    for k in range(7):
        for t in range(len(rows)):
            r, c = rows[t] + 1, cols[t] + 1
            for a, b in ((r, c + 1), (r + 1, c), (r + 1, c + 1), (r + 1, c - 1)):
                if not (inside[a, b] and path[r, c] == path[a, b]):
                    continue
                d = h[a, b] - h[r, c]
                size = 1.414 if r != a and c != b else 1.0
                u = abs(d) / size
                if u < 0.07:
                    continue
                if path[r, c]:
                    rate = 0.38 if u < 0.153 else 0.25
                    change = rate * max(0.0, u - (0.07 if u < 0.153 else 0.14))
                elif u < 0.135:
                    change = 0.32 * (u - 0.07)
                elif u < 0.22:
                    change = 0.27 * max(0.0, u - 0.151)
                else:
                    continue
                v = np.copysign(change * size, d)
                h[r, c] += v
                h[a, b] -= v
    return h


def settle_routes(h, route, link, inside):
    # Settle longitudinal grades in the inner ribbon first, then spread the
    # adjustment across the verge. Never move the fixed edge or anchor stencil.
    # The two narrower HD passes constrain crossfall where the road network
    # contains a more precise surveyed alignment.
    path = nd.maximum_filter(route | link, 7)
    smooth = relax_routes(h.copy(), inside, path)
    diff = np.clip(smooth - h, -2.1, 2.1)
    ext = nd.gaussian_filter(diff, 2.2)
    new = h + (0.73 * ext + 0.27 * diff) * inside
    grad = np.hypot(*np.gradient(h))
    mask = inside & (nd.maximum_filter(path, 7) | (nd.minimum_filter(grad, 3) > 0.213))
    new = relax_faces(new, mask, path)
    new = transitions(new, inside, nd.maximum_filter(path, 3))
    new = relax_faces(new, mask, path)
    new = soften(new, mask, path)
    new = transitions(new, inside, nd.maximum_filter(route | link, 5))
    new = trim(new, inside, nd.maximum_filter(route | link, 3))
    new = transitions(new, inside, nd.maximum_filter(link, 3), 0.149)
    new = transitions(new, inside, nd.maximum_filter(link, 3), 0.072)
    new = cliffs(new, inside)
    return finish(
        new, inside & (nd.minimum_filter(np.hypot(*np.gradient(new)), 3) > 0.182)
    )


# Sample non-bridge centre lines by arc length. The 1 m pass below uses
# this ribbon and HD links, while the coarse solve includes paved polygons.
def route_samples(features):
    samples = defaultdict(list)
    for kind, width, bridge, pts in features["roads"]:
        if bridge or kind >= 8:
            continue
        points = np.asarray(pts).reshape(-1, 2)
        for p, q in zip(points, points[1:]):
            delta = q - p
            length = np.linalg.norm(delta)
            if length < 1:
                continue
            u = np.arange(0.5, length) / length
            x = p[0] + delta[0] * u
            z = p[1] + delta[1] * u
            for i, j in set(zip((x // 1000).astype(int), (z // 1000).astype(int))):
                sel = (x // 1000 == i) & (z // 1000 == j)
                samples[i, j].append(
                    np.column_stack(
                        [
                            x[sel] % 1000,
                            z[sel] % 1000,
                            np.full(sel.sum(), delta[0] / length),
                            np.full(sel.sum(), delta[1] / length),
                        ]
                    )
                )
    return samples


routes = route_samples(features)


# Measure grades along each mapped route with the game triangle diagonal.
def route_grades(y, region, samples):
    if not samples:
        return np.zeros(4, dtype=np.int64)
    x, z, dx, dz = np.vstack(samples).T
    use = (
        (x > 1)
        & (z > 1)
        & (x < 999)
        & (z < 999)
        & (region[z.astype(int), x.astype(int)] != 0)
    )
    x, z, dx, dz = (a[use] for a in (x, z, dx, dz))

    def at(x, z):
        c, r = x.astype(int), z.astype(int)
        u, v = x - c, z - r
        return np.where(
            u + v <= 1,
            y[r, c] * (1 - u - v) + y[r, c + 1] * u + y[r + 1, c] * v,
            y[r + 1, c + 1] * (u + v - 1)
            + y[r, c + 1] * (1 - v)
            + y[r + 1, c] * (1 - u),
        )

    grade = abs(at(x + dx, z + dz) - at(x - dx, z - dz)) / 200
    return np.array([len(x), *((grade > v).sum() for v in (0.1, 0.2, 0.4))])


def road_surface(h, inside, l, i, j):
    route = np.zeros_like(inside)
    if routes[i, j]:
        x, z = np.rint(np.vstack(routes[i, j])[:, :2]).astype(int).T
        route[z, x] = True
    link = l.repeat(2, 0).repeat(2, 1)[:1001, :1001]
    return settle_routes(h, route, link, inside)


def relief_field(contour, controls, coarse):
    # Extrapolate from the outermost contour at a local summit or foot.
    # In a bracketing interval retain the existing interpolated gradient.
    if not contour.any():
        return coarse.copy()
    dist, rc = nd.distance_transform_edt(contour == 0, return_indices=True)
    closest = contour[tuple(rc)]
    upper = nd.maximum_filter(contour, 37)
    lower = nd.minimum_filter(np.where(contour > 0, contour, 200), 37)
    sign = (closest == upper).astype("f") - (closest == lower)
    relief = np.minimum(2.7, dist * 0.43) * sign
    single = (upper == lower) & (closest == upper)
    relief += (
        single * np.clip((coarse - closest) * 0.5, -2.1, 2.1) * np.minimum(1, dist / 5)
    )
    weight = np.clip((33 - dist) / 14, 0, 1)
    # Do not extend the crest across a lower terrace.
    relief *= np.clip(1.25 + np.sign(relief) * (coarse - closest) * 0.45, 0.4, 1)
    height = closest + relief
    height = np.maximum(height, 3.55)
    # For sparse floodplain contours, use the closest measured ground
    # as a secondary constraint, never a held-out observation.
    markers = np.zeros_like(contour)
    for u, v, h in controls:
        markers[round(v), round(u)] = h
    if markers.any():
        d, idx = nd.distance_transform_edt(markers == 0, return_indices=True)
        spot = markers[tuple(idx)]
        w = np.maximum(0, 1 - d / 135) * np.clip((dist - 1) / 6, 0, 1)
        w *= np.clip((8 - abs(spot - height)) / 4, 0, 1)
        height += w * (spot - height)
        weight = np.maximum(weight, np.sqrt(w))
    return (height - coarse) * weight + coarse


@njit(nogil=True)
def gentle(h, mask):
    # Leave cut faces intact. Blend short ramps into adjacent flat areas,
    # using symmetric corrections to avoid changing the local mean.
    rows, cols = np.nonzero(mask[1:-1, 1:-1])
    for k in range(44):
        for t in range(len(rows)):
            p = t if k % 2 else len(rows) - 1 - t
            r, c = rows[p] + 1, cols[p] + 1
            if not (
                mask[r - 1, c] and mask[r + 1, c] and mask[r, c - 1] and mask[r, c + 1]
            ):
                continue
            dx = (h[r, c + 1] - h[r, c - 1]) * 0.5
            dz = (h[r + 1, c] - h[r - 1, c]) * 0.5
            mag = dx * dx + dz * dz
            if mag < 0.071**2 or mag > 0.59**2:
                continue
            g = np.sqrt(mag)
            a = (
                0.66 * (1 - 0.069 / g)
                if g < 0.146
                else (
                    0.61 * max(0.0, 1 - 0.15 / g)
                    if g < 0.255
                    else 0.58 * max(0.0, 1 - 0.337 / g)
                )
            )
            h[r, c + 1] -= a * dx
            h[r, c - 1] += a * dx
            h[r + 1, c] -= a * dz
            h[r - 1, c] += a * dz
    return h


@njit(nogil=True)
def along_lane(h, free, points, prior):
    # Each sample constrains the grade along travel, not the cross-slope.
    # Use the same two triangular interpolants as the runtime terrain mesh.
    rows = np.empty((len(points), 6), np.int32)
    cols = np.empty_like(rows)
    coeff = np.empty((len(points), 6), np.float32)
    limits = np.empty(len(points), np.float32)
    n = 0
    for x, z, dx, dz in points:
        if not (2 < x < 998 and 2 < z < 998):
            continue
        before = 0.0
        movable = False
        for k in (0, 1):
            u, v = x + (2 * k - 1) * dx, z + (2 * k - 1) * dz
            c, r = int(u), int(v)
            u, v = u - c, v - r
            flip = u + v > 1
            for j in range(3):
                a, b = r + int(j == 2 or (j == 0 and flip)), c + int(
                    j == 1 or (j == 0 and flip)
                )
                p = 3 * k + j
                rows[n, p], cols[n, p] = a, b
                w = (
                    abs(1 - u - v)
                    if j == 0
                    else ((1 - v if flip else u) if j == 1 else (1 - u if flip else v))
                )
                coeff[n, p] = (2 * k - 1) * w
                before += prior[a, b] * coeff[n, p]
                movable |= free[a, b]
        if movable:
            g = abs(before)
            limits[n] = (
                0.148
                if g < 0.27
                else 0.32 if g < 0.51 else 0.60 if g < 1.36 else g * 0.85
            )
            n += 1
    for step in range(65):
        for q in range(n):
            i = q if step % 2 else n - 1 - q
            diff = 0.0
            norm = 0.0
            for p in range(6):
                v = coeff[i, p]
                diff += h[rows[i, p], cols[i, p]] * v
                if free[rows[i, p], cols[i, p]]:
                    norm += v * v
            limit = limits[i]
            if abs(diff) < limit or norm < 0.13:
                continue
            gain = 0.58 * np.copysign(min(abs(diff) - limit, 0.18), diff) / norm
            for p in range(6):
                r, c = rows[i, p], cols[i, p]
                if free[r, c]:
                    h[r, c] -= gain * coeff[i, p]
    return h


@njit(nogil=True)
def fair(y, mask, road):
    rows, cols = np.nonzero(mask[1:-1, 1:-1])
    h = y.copy()
    # Centre differences constrain both sides of the grade, including diagonal roads.
    for k in range(26):
        for t in range(len(rows)):
            p = t if k % 2 else len(rows) - 1 - t
            r, c = rows[p] + 1, cols[p] + 1
            if not (
                mask[r - 1, c] and mask[r + 1, c] and mask[r, c - 1] and mask[r, c + 1]
            ):
                continue
            dx = (h[r, c + 1] - h[r, c - 1]) * 0.5
            dz = (h[r + 1, c] - h[r - 1, c]) * 0.5
            g = np.sqrt(dx * dx + dz * dz)
            if road[r, c]:
                lim = 0.073
                rate = 0.45
            elif g < 0.138:
                lim = 0.079
                rate = 0.44
            elif g < 0.29:
                lim = 0.16
                rate = 0.51
            elif g < 0.51:
                lim = 0.34
                rate = 0.42
            else:
                lim = 0.74
                rate = 0.36
            if g > lim:
                scale = rate * (1 - lim / g)
                h[r, c + 1] -= scale * dx
                h[r, c - 1] += scale * dx
                h[r + 1, c] -= scale * dz
                h[r - 1, c] += scale * dz
            h[r, c] += 0.032 * (y[r, c] - h[r, c])
    return h


def adjust(y, field, contour, free):
    sample = y[::2, ::2]
    delta = np.clip(field - sample, -5, 5)
    strong = contour > 0
    obs = nd.gaussian_filter(strong.astype("f"), 2)
    diff = nd.gaussian_filter(delta * strong, 2) / (0.04 + obs)
    bias = nd.gaussian_filter(delta, 2.6)
    offset = 0.51 * bias + 0.12 * diff
    fade = np.minimum(1, nd.distance_transform_edt(free[::2, ::2]) / 9)
    # Blend the relief correction over several metres. In dense contour
    # stacks constrain it by the available run to the nearest fixed edge.
    offset = nd.gaussian_filter(
        np.sign(offset) * np.maximum(0, np.minimum(abs(offset), 2.0) - 0.56), 2.8
    )
    return offset * fade * fade * (3 - 2 * fade)


def refit(y, free, drive, road):

    updated = fair(y, free, drive)
    change = updated - y
    fade = np.clip((nd.distance_transform_edt(free) - 2) / 3, 0, 1)
    y += (0.6 * change + 0.4 * nd.gaussian_filter(change, 0.84)) * fade
    # Reconcile the inward normal at a fixed boundary without moving
    # the shared vertex or the coarser surface across it.
    edge = free & ~nd.minimum_filter(free, 3)
    shift = np.zeros_like(y)
    for axis in (0, 1):
        for d in (-1, 1):
            outside = np.roll(~free, d, axis)
            ref = np.roll(y, d, axis)
            delta = ref - y
            shift += np.sign(delta) * np.clip(abs(delta) - 0.275, 0, 0.13) * outside
    shift *= edge & road.repeat(2, 0).repeat(2, 1)[:1001, :1001]
    y += 0.34 * (shift + nd.gaussian_filter(shift, 1.0)) * free
    return np.rint(cliffs(y, free) * 100).astype("<i2")


def apply_survey(h, free, i, j, road, link, data, contour, points, raw):
    # Keep the extrapolation inside the original survey corridor. The
    # peripheral strips already share a separate 10 m contour solution.
    interior = np.zeros((501, 501), bool)
    for a in range(20):
        for b in range(20):
            if (20 * i + a, 20 * j + b) in reference:
                interior[b * 25 : b * 25 + 25, a * 25 : a * 25 + 25] = True
    y = h.astype("f") * 0.01
    centre = np.s_[60:561, 60:561]
    data[centre] = y[::2, ::2]
    controls = [
        (u, v, e)
        for u, v, e, test, _ in points
        if e < 180 and not (validation and test)
    ]
    if interior.any():
        field = relief_field(contour, controls, data)[centre]
        available = np.zeros_like(free)
        available[::2, ::2] = interior
        available = nd.minimum_filter(nd.maximum_filter(available, 3), 7) & raw
        available[[0, -1], :] = False
        available[:, [0, -1]] = False
        for u, v, e in controls:
            r, c = round(2 * v - 120), round(2 * u - 120)
            if 0 <= r <= 1000 and 0 <= c <= 1000:
                available[max(0, r - 2) : r + 3, max(0, c - 2) : c + 3] = False
        offset = adjust(y, field, contour[centre], available)
        y += nd.zoom(offset, 1001 / 501, order=1) * available
    drive = nd.maximum_filter(link.repeat(2, 0).repeat(2, 1)[:1001, :1001], 5)
    lane = np.zeros_like(free)
    if routes[i, j]:
        x, z = np.rint(np.vstack(routes[i, j])[:, :2]).astype(int).T
        lane[z, x] = True
    lane = nd.maximum_filter(lane, 5)
    # Spread longitudinal corrections away from the centre line.
    revised = relax_routes(y.copy(), free, lane)
    delta = np.clip(revised - y, -0.70, 0.70)
    active = np.zeros_like(free)
    for a in range(20):
        for b in range(20):
            if (20 * i + a, 20 * j + b) in comparison_cells:
                active[b * 50 : b * 50 + 50, a * 50 : a * 50 + 50] = True
    pad = nd.minimum_filter(active, 7) & free
    taper = np.minimum(1, nd.distance_transform_edt(pad) / 5)
    y += (0.67 * delta + 0.33 * nd.gaussian_filter(delta, 1.8)) * taper
    revised = fair(y, pad, lane | drive)
    y += (revised - y) * 0.72
    fitted = refit(y, free, drive | (lane & pad), road)
    base = fitted.astype("f") * 0.01
    change = gentle(base.copy(), pad) - base
    # Keep the displacement out of existing steep cut faces.
    severity = nd.maximum_filter(np.hypot(*np.gradient(base)), 3)
    strength = np.clip((0.51 - severity) / 0.18, 0, 1)
    y = base + change * taper * strength
    fitted = np.rint(cliffs(y, free) * 100).astype("<i2")
    if routes[i, j]:
        base = fitted.astype("f") * 0.01
        corr = (
            along_lane(base.copy(), pad, np.vstack(routes[i, j]), h.astype("f") * 0.01)
            - base
        )
        field = nd.gaussian_filter(corr, 1.2)
        fitted += np.rint((corr + 0.03 * field) * pad * 100).astype("<i2")
    # Remove small quantisation and interpolation residuals on a 4 m
    # footprint, retaining fixed tile boundaries and measured elevations.
    for u, v, e in controls:
        x, z = 2 * u - 120, 2 * v - 120
        if not (1 <= x < 999 and 1 <= z < 999):
            continue
        c, r = int(x), int(z)
        a, b = x - c, z - r

        def at(grid):
            if a + b <= 1:
                return (
                    grid[r, c] * (1 - a - b) + grid[r, c + 1] * a + grid[r + 1, c] * b
                )
            return (
                grid[r + 1, c + 1] * (a + b - 1)
                + grid[r, c + 1] * (1 - b)
                + grid[r + 1, c] * (1 - a)
            )

        residual = e * 100 - at(fitted)
        if not (0.5 < abs(residual) < 12 and raw[r : r + 2, c : c + 2].all()):
            continue
        win = np.s_[max(1, r - 4) : min(1000, r + 6), max(1, c - 4) : min(1000, c + 6)]
        dr, dc = np.ogrid[win]
        weight = (
            np.maximum(
                0,
                1
                - (
                    np.maximum(abs(dr - r - 0.5) - 0.5, 0) ** 2
                    + np.maximum(abs(dc - c - 0.5) - 0.5, 0) ** 2
                )
                / 16,
            )
            ** 2
        )
        fitted[win] += np.rint(weight * residual * raw[win]).astype("<i2")
    return fitted


def recover_cuts(h, free, contour, lane, i, j):
    # Where a high contour crosses a cut face, extend the sustained part
    # of its residual over the face. Leave fixed edges and road strips alone.
    heights = h[::2, ::2].astype("f") * 0.01
    error = contour - heights
    rim = np.zeros_like(contour, bool)
    for x, z in cells - comparison_cells:
        if x // 20 == i and z // 20 == j:
            r, c = z % 20 * 25, x % 20 * 25
            rim[r : r + 26, c : c + 26] = True
    near = nd.maximum_filter(rim, 15)
    support = (contour > 0) & (np.abs(error) > np.where(near, 3.5, 9.0))
    if not support.any():
        return
    blur = lambda v: nd.gaussian_filter(v, 4, truncate=3)
    w = blur(support.astype("f"))
    offset = blur(np.clip(error, -9, 9) * support) / (0.05 + w)
    mask = free & ~lane
    if (i, j) == (1, 6):
        mask[277:414, 517:674] = False
    mask[:2, :] = mask[-2:, :] = False
    mask[:, :2] = mask[:, -2:] = False
    fade = np.minimum(1, nd.distance_transform_edt(mask[::2, ::2]) / 6)
    # Avoid pushing existing cliffs past their limiting gradient.
    grade = np.hypot(*np.gradient(heights)) * 0.5
    cap = np.clip((0.82 - nd.maximum_filter(grade, 5)) / 0.17, 0, 1)
    offset *= nd.gaussian_filter(cap, 1.3)
    offset *= fade * fade * (3 - 2 * fade)
    h += np.rint(24 * nd.zoom(offset, 1001 / 501, order=1) * mask).astype("<i2")


def preserve_banpo(h, path):
    # The stacked southern ramps have a separate collision surface. Inherit
    # ground beneath them verbatim, feathering only outside the footprint.
    data = path.read_bytes()
    if data[33091:33095] != b"HBM1":
        raise ValueError("Banpo requires the existing approach terrain")
    core = np.s_[300:391, 540:651]
    prior = np.full_like(h, -32768)
    for k in range(struct.unpack_from("<H", data, 33095)[0]):
        pos = 33097 + k * 5858
        x, z = struct.unpack_from("<hh", data, pos)
        if not (30 <= x <= 33 and 126 <= z <= 127):
            continue
        lo, hi = np.frombuffer(data, "u1", 5202, pos + 4).reshape(2, 51, 51)
        delta = lo + (hi.astype("<i2") << 8)
        delta[:, 0] = delta[:, 0].cumsum()
        r, c = (z - 120) * 50, (x - 20) * 50
        prior[r : r + 51, c : c + 51] = delta.cumsum(axis=1)
    if (prior[core] == -32768).any():
        raise ValueError("Incomplete Banpo approach terrain")
    diff = np.pad(prior[core].astype(float) - h[core], 23, mode="edge")
    r, c = np.mgrid[277:414, 517:674]
    t = np.maximum(
        0,
        1
        - np.hypot(np.maximum(abs(r - 345) - 45, 0), np.maximum(abs(c - 595) - 55, 0))
        / 23,
    )
    h[277:414, 517:674] += np.rint(diff * t**2 * (3 - 2 * t)).astype("<i2")


# Suppress 1 m ledges at 1 km solve boundaries. Taper the mismatch over
# 12 m, once per axis, before assigning the shared row to both meshes.
def reconcile(out, tiles):
    for axis in (1, 0):
        for i, j in tiles:
            ni, nj = i + axis, j + 1 - axis
            if (ni, nj) not in tiles:
                continue

            def get(a, b):
                with np.load(out / f"{a}_{b}.npz") as f:
                    return [f[k] for k in f.files]

            left, right = get(i, j), get(ni, nj)

            def orient(m):
                return m if axis else m.T

            a, b = orient(left[0]), orient(right[0])
            diff = b[:, 0].astype("i4") - a[:, -1]
            if not np.any(diff):
                continue
            for d in range(1, 12):
                shift = np.rint(diff * 0.5 * (1 - d / 12) ** 2).astype("i2")
                for dat, side, direction in [(left, -1 - d, 1), (right, d, -1)]:
                    # Exclude fixed edges and the centres of elevated roadways.
                    weight = orient(dat[6])[:, side // 2]
                    safe = np.repeat(weight, 2)[:1001] & np.roll(
                        np.repeat(weight, 2)[:1001], -1
                    )
                    orient(dat[0])[:, side] += direction * shift * safe
            a[:, -1] = b[:, 0] = np.rint(a[:, -1] + diff * 0.5).astype("i2")
            np.savez(out / f"{i}_{j}.npz", *left)
            np.savez(out / f"{ni}_{nj}.npz", *right)


reconcile(out, tiles)


results = {}
totals = np.zeros(4, int)
stats = []
grades = np.zeros((3, 5), dtype=np.int64)
driving = np.zeros(4, dtype=np.int64)
checks = []
edges = {}
gap = 0
for i, j in tiles:
    f = np.load(out / f"{i}_{j}.npz")
    h, m, points, o, r, l, w, prior, iso, spot = [f[k] for k in f.files]
    f.close()

    # Limit the first redistribution to the interiors of steep slopes.
    # Otherwise a steep face can push its flatter neighbour into a sharp grade.
    surface = h.astype("f") * 0.01
    inside = nd.zoom(w.astype("f"), 1001 / 501, order=1) > 0.01
    raw = inside.copy()
    steep = nd.minimum_filter(np.hypot(*np.gradient(surface)), 3) > 0.245
    # Leave tile joins and the interpolation stencil of every survey point fixed.
    inside[[0, -1], :] = False
    inside[:, [0, -1]] = False
    for k in trees[6].query(
        s.box(i * 1000, j * 1000, i * 1000 + 1000, j * 1000 + 1000)
    ):
        point = spots[k][0]
        rr, cc = round(point.y - j * 1000), round(point.x - i * 1000)
        inside[max(0, rr - 1) : rr + 2, max(0, cc - 1) : cc + 2] = False
    h = np.rint(
        road_surface(finish(surface, inside & steep), inside, l, i, j) * 100
    ).astype("<i2")
    h = apply_survey(h, inside, i, j, r, l, prior, iso, spot, raw)
    if (i, j) == (1, 6):
        preserve_banpo(h, chunks / "height_1_6.bin")
    recover_cuts(
        h, inside, iso[60:561, 60:561], r.repeat(2, 0).repeat(2, 1)[:1001, :1001], i, j
    )
    active = np.zeros_like(h, bool)
    region = np.zeros_like(h, np.uint8)
    group = []
    for a, b in sorted(cells):
        if a // 20 != i or b // 20 != j:
            continue
        x = a % 20 * 50
        z = b % 20 * 50
        sl = np.s_[z : z + 51, x : x + 51]
        region[z : z + 50, x : x + 50] = (
            1 if (a, b) in reference else 2 if (a, b) in comparison_cells else 3
        )
        active[sl] = True
        d = h[sl]
        c = m[sl]
        for key, side, code in [
            ((a, b, 0), d[0], c[0]),
            ((a, b + 1, 0), d[-1], c[-1]),
            ((a, b, 1), d[:, 0], c[:, 0]),
            ((a + 1, b, 1), d[:, -1], c[:, -1]),
        ]:
            if key in edges:
                oldh, oldc = edges.pop(key)
                gap = max(gap, int(np.abs(oldh - side).max()))
                side[:] = oldh
                code[:] = oldc
            else:
                edges[key] = (side.copy(), code.copy())
        group.append((a, b, sl))
    # Half-open 50 m patches count shared vertices once. Keep the fixed dry
    # mask from the original coarse terrain across all three generations.
    o = sample(i * 1000, j * 1000, 1001, 1, H, CV)
    driving += route_grades(h, region, routes[i, j])
    slope1 = np.hypot(*np.gradient(h.astype("f") / 100))
    for k in range(3):
        values = slope1[(region == k + 1) & (o > 3.55)]
        grades[k] += [values.size, *[(values > t).sum() for t in (0.1, 0.2, 0.4, 1.0)]]
    # Match the diagonal used in fineHeight, including fractional survey coordinates.
    for px, pz, h0, test, original, _ in points:
        x, z = px - i * 1000, pz - j * 1000
        a, b = int(x), int(z)
        u, v = x - a, z - b
        value = (
            h[b, a] * (1 - u - v) + h[b, a + 1] * u + h[b + 1, a] * v
            if u + v <= 1
            else h[b + 1, a + 1] * (u + v - 1)
            + h[b, a + 1] * (1 - v)
            + h[b + 1, a] * (1 - u)
        )
        checks.append([px, pz, h0, test, original, value / 100])
    p = chunks / f"height_{i}_{j}.bin"
    body = bytearray(struct.pack("<4sH", b"HBM1", len(group)))
    for a, b, sl in group:
        d = h[sl].copy()
        d[:, 1:] -= d[:, :-1]
        d[1:, 0] -= d[:-1, 0]
        mat = np.zeros(2608, "u1")
        mat[:2601] = m[sl].ravel()
        codes = np.bitwise_or.reduce(
            mat.reshape(-1, 4) << np.array([0, 2, 4, 6], "u1"), axis=1
        )
        body += (
            struct.pack("<hh", a, b)
            + d.astype("u1").tobytes()
            + (d >> 8).astype("u1").tobytes()
            + codes.tobytes()
        )
    append_transition(body, i, j)
    results[p] = body
    totals += np.bincount(m[:-1, :-1][active[:-1, :-1]], minlength=4)
    sel = active[::2, ::2] & (o[::2, ::2] > 3.55)
    vals = []
    for surf in [o, h.astype("f") / 100]:
        dz, dx = np.gradient(surf)
        slope = np.hypot(dx[::2, ::2], dz[::2, ::2])
        for mask in [sel & r, sel & l, sel]:
            v = slope[mask]
            vals.extend(
                [len(v), int((v > 0.1).sum()), int((v > 0.2).sum()), float(v.sum())]
            )
    stats.append(vals)
print(
    "material", totals, "max gap cm", gap, "stats", np.sum(stats, axis=0).reshape(-1, 4)
)
a = np.array(checks)
for k in [0, 1]:
    b = a[(a[:, 3] == k) & (a[:, 2] < 180)]
    for j in [4, 5]:
        err = np.abs(b[:, j] - b[:, 2])
        print(
            "calibration" if not validation or not k else "validation",
            k,
            len(err),
            np.mean(err),
            np.percentile(err, [50, 95, 100]),
        )
        print(b[err.argmax()])
assert len(checks) == 348 and sum(row[3] for row in checks) == 69
assert len(reference) == 8961 and len(cells) == 11139 and len(old) == 1241
print("1m dry / >10%, >20%, >40%, >100% (core, extension, seam)", grades)
assert all(
    not guard.intersects(s.box(50 * x, 50 * z, 50 * x + 50, 50 * z + 50))
    for x, z in cells
)
print("non-bridge road grades", driving)
if validation:
    if "--report" in sys.argv:
        Path(sys.argv[sys.argv.index("--report") + 1]).write_text(json.dumps(checks))
    assert np.abs(a[a[:, 3] == 1, 5] - a[a[:, 3] == 1, 2]).max() < 4.67537
    sys.exit(0)
fixed = grades[:2].sum(axis=0)
assert driving[0] == 579649
assert np.all(driving[1:] < [37860, 9165, 639]), driving
assert fixed[0] == 24389457
assert grades[1, 0] == 4760223
assert np.all(grades[1, 1:] < [2899998, 1902924, 715724, 857]), grades[1]
assert np.all(fixed[1:] < [8092943, 4863316, 1956081, 8715]), fixed
assert np.all(grades[2, 1:] < [135035, 97525, 43161, 23])
assert np.abs(a[:, 5] - a[:, 2]).max() < 0.006
for p, b in results.items():
    payload = base(p) + b
    if "--check" in sys.argv:
        assert p.read_bytes() == payload, p
    else:
        p.write_bytes(payload)
