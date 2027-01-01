"""Surveyed road paint and YDM1 terrain. Invoked from yeouido_ngii.py."""

import csv
import io
import itertools
import json
import math
import struct
import zipfile
from collections import Counter, defaultdict
from math import cos, pi, sin

import numpy as np
import pyproj
import shapefile
import shapely as s
from affine import Affine
from rasterio.features import rasterize
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import distance_transform_edt as edt
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, box, shape


def contours(path):
    with zipfile.ZipFile(path) as archive:
        f = next(i for i in archive.namelist() if i.endswith("N3L_F001.shp"))[:-3]

        def read(ext):
            return io.BytesIO(archive.read(f + ext))

        t = pyproj.Transformer.from_crs(5174, 4326, always_xy=True)
        b = pyproj.Transformer.from_crs(4326, 5174, always_xy=True)
        bound = (*b.transform(126.907, 37.512), *b.transform(126.948, 37.539))
        data = []
        for obj in shapefile.Reader(
            shp=read("shp"), dbf=read("dbf"), shx=read("shx"), encoding="cp949", encodingErrors="ignore"
        ).iterShapeRecords(bbox=bound):
            y = obj.record[2]
            if y > 26:
                continue
            l = shape(obj.shape.__geo_interface__).intersection(box(*bound))
            for g in s.get_parts(l):
                if g.length < 1:
                    continue
                coords = s.get_coordinates(s.line_interpolate_point(g, np.arange(0, g.length, 3)))
                lon, lat = t.transform(*coords.T)
                data.extend(zip((lon - 126.978) * 88237.380641, (37.5665 - lat) * 110950, [y] * len(lon)))
        a = np.array(data)
        return a


def pieces(g, kind):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from pieces(p, kind)


def fit_junctions(h, labels, steps, edge, train, x0, z0, foundations):
    """Solve one screened Poisson problem over shared road and sidewalk vertices.
    Use survey points for soft constraints, not the held-out accuracy check."""
    from scipy.ndimage import maximum_filter, uniform_filter
    from scipy.sparse import csr_matrix

    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    dx = x + x0 + 4152.5
    dz = z + z0 - 4031.9
    station = 0.78695 * dx - 0.61701 * dz
    lateral = 0.61701 * dx + 0.78695 * dz - 1
    lock = ((station > -226) & (station < -105)) & (abs(lateral) < 24)
    for X, Z in [(-4936.434, 3768.32), (-3530.102, 4828.961)]:
        lock |= (x + x0 - X) ** 2 + (z + z0 - Z) ** 2 < 19**2
    base = np.zeros_like(steps)
    for X, _, Z, *_ in foundations:
        base[round(Z - z0), round(X - x0)] = 1
    lock |= maximum_filter(base, 7)
    # The mapped river boundary also intersects elevated ground along the bank.
    # Preserve submerged cells. Extend the fit across the dry side of that boundary.
    dry = h > 3.55
    region = maximum_filter(labels > 0, 9) & (edge > 0) & dry & ~steps
    region[[0, -1], :] = False
    region[:, [0, -1]] = False
    j, i = np.where(region)
    n = len(i)
    index = np.full(h.shape, -1, "i")
    index[j, i] = np.arange(n)
    rows = []
    cols = []
    for a, b in [(0, 1), (1, 0), (1, 1), (1, -1)]:
        other = index[j + a, i + b]
        u = np.flatnonzero(other >= 0)
        rows.append(u.astype("i"))
        cols.append(other[u])
    r = np.concatenate(rows)
    c = np.concatenate(cols)

    # A light fidelity term damps long wavelength drift. Surveyed positions
    # and bridge joins carry more weight than interpolated ground.
    ref = h[j, i].astype("f")
    weight = np.full(n, 0.008, "f")
    # Keep foreshore paths low where they run alongside the river.
    bank = maximum_filter(~dry, 5)[j, i] & (ref < 4.5)
    weight[bank] = 0.06
    rhs = weight * ref
    X, Z, Y = train.T
    iz, ix = np.rint(Z - z0).astype(int), np.rint(X - x0).astype(int)
    ok = (iz >= 0) & (iz < h.shape[0]) & (ix >= 0) & (ix < h.shape[1])
    ids = index[iz[ok], ix[ok]]
    Y = Y[ok]
    use = (ids >= 0) & (abs(ref[ids] - Y) < 2.4)
    np.add.at(weight, ids[use], 0.32)
    np.add.at(rhs, ids[use], 0.32 * Y[use])
    hard = (
        lock[j, i] | (edge[j, i] <= 1) | (i <= 1) | (j <= 1) | (i >= h.shape[1] - 2) | (j >= h.shape[0] - 2)
    )
    del rows, cols, index, station, lateral, other

    q = ref
    for stage in range(2):
        conductance = np.ones(len(r), "f")
        if stage:
            # Preserve shallow slopes, only penalise the excess above a target grade.
            separation = np.where((i[r] == i[c]) | (j[r] == j[c]), 1.0, 1.414214).astype("f")
            delta = q[r] - q[c]
            cap = 0.035 * separation
            extra = 15 * np.clip((abs(delta) / separation - 0.028) / 0.03, 0, 1)
            flux = extra * np.clip(delta, -cap, cap)
            rhs += np.bincount(r, flux, minlength=n) - np.bincount(c, flux, minlength=n)
            conductance += extra
            del separation, delta, cap, extra, flux
        graph = csr_matrix((conductance, (r, c)), shape=(n, n))
        graph = graph + graph.T
        degree = np.asarray(graph.sum(axis=1)).ravel()
        inv = 0.49 / np.maximum(1, degree + weight)
        inv[hard] = 0
        v = q
        for k in range(135):
            next_q = v + inv * (graph @ v + rhs - (degree + weight) * v)
            v = next_q + (k / (k + 3)) * (next_q - q)
            q = next_q
        del graph
    del r, c
    if not np.isfinite(q).all() or np.max(abs(q - ref)) > 15:
        raise ValueError("Unstable junction solve")
    # Carry corrections into adjacent shoulders without changing the water,
    # submerged cells or the shared boundary with the 10 m terrain.
    change = np.zeros_like(h)
    change[j, i] = q - ref
    for size in [23, 13, 7, 3]:
        w = uniform_filter(region.astype("f"), size)
        d = uniform_filter(change * region, size) / np.maximum(w, 0.001)
        sel = (w > 0.005) & ~region
        change[sel] = d[sel]
    fade = np.clip((edge - 1) / 9, 0, 1) * np.clip((13 - edt(~region)) / 11, 0, 1)
    fade[region] = 1

    fade[lock | ~dry] = 0
    fade[[0, -1], :] = 0
    fade[:, [0, -1]] = 0
    return np.maximum(np.minimum(h, 3.6), h + change * fade).astype("f")


def ease_border(h, edge, steps, x0, z0):
    """Spread the approach to the locked row over the adjoining 30 m of dry road."""
    from scipy.ndimage import maximum_filter

    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    border = np.minimum(
        edge, np.minimum(np.minimum(x, h.shape[1] - 1 - x), np.minimum(z, h.shape[0] - 1 - z))
    )
    dry = (h > 3.55) & ~steps
    # Only continue a landward grade, not a river bank.
    active = (border > 0) & (border < 32) & dry & ~maximum_filter((h > 0) & (h < 3.56), 19)
    # Five HD link junctions and crossings at the 1 m / 10 m transition.
    # Keep neighbouring roads outside these approaches on the survey fit.
    anchors = np.zeros_like(active)
    for X, Z in [(-5293, 4951), (-5288, 4951), (-3853, 5733), (-3849, 4682), (-4054, 4447)]:
        anchors[Z - z0, X - x0] = 1
    distance = edt(~anchors)
    active &= distance < 44
    row = np.flatnonzero(active)
    stride = h.shape[1]
    adj = row[:, None] + np.array([-1, 1, -stride, stride])
    w = dry.ravel()[adj]
    f = h.ravel()
    strength = np.clip((32 - border.ravel()[row]) / 12, 0, 1).astype("f")
    f0 = q = v = f[row]
    for k in range(100):
        f[row] = v
        diff = (f[adj] - v[:, None]) * w
        next_q = v + 0.12 * strength * (diff - 0.87 * np.clip(diff, -0.047, 0.047)).sum(axis=1)
        v = next_q + min(0.92, k / (k + 3)) * (next_q - q)
        q = next_q
    t = np.clip((44 - distance.ravel()[row]) / 32, 0, 1)
    f[row] = f0 + t * t * (3 - 2 * t) * (q - f0)
    return h


def finish_joins(h, previous, labels, edge, steps, pool, foundations, x0, z0):
    """Feather the fixed splash plaza and spread remaining steep changes near junctions."""
    from scipy.ndimage import maximum_filter, uniform_filter

    plaza = np.clip((edt(~pool) - 2) / 14, 0, 1).astype("f")
    h = previous + (h - previous) * plaza**2 * (3 - 2 * plaza)
    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    dx = x + x0 + 4152.5
    dz = z + z0 - 4031.9
    lock = (abs(0.78695 * dx - 0.61701 * dz + 165) < 62) & (abs(0.61701 * dx + 0.78695 * dz - 1) < 24)
    for X, Z in [(-4936.434, 3768.32), (-3530.102, 4828.961)]:
        lock |= ((x + x0 - X) ** 2 + (z + z0 - Z) ** 2) < 9**2
    base = np.zeros_like(steps)
    for X, _, Z, *_ in foundations:
        base[round(Z - z0), round(X - x0)] = 1
    lock |= maximum_filter(base, 5)
    dry = h > 3.55
    # Avoid a new cliff where the raster shoreline touches an embankment.
    shore = maximum_filter(~dry & (h > 0), 3) & dry

    valid = dry & ~steps
    gy, gx = np.gradient(h)
    sel = (np.hypot(gx, gy) > 0.09) & (labels > 0)
    # Use the same weights on either side of a junction, including turn lanes.
    weight = maximum_filter(sel, 19).astype("f")
    weight = uniform_filter(weight, 13)
    weight *= (
        valid * plaza * np.clip(edge / 6, 0, 1) * np.clip((edt(~(lock | shore | steps)) - 3) / 14, 0, 1)
    )
    weight[lock | shore] = 0
    weight[[0, -1], :] = 0
    weight[:, [0, -1]] = 0
    for size in [29, 17, 9, 5]:
        target = uniform_filter(h * valid, size) / np.maximum(
            0.001, uniform_filter(valid.astype("f"), size)
        )
        h += weight * (target - h)
    # Avoid drawing a road up the side of a newly raised river bank. Keep
    # the existing elevation at wet vertices and limit added fill near water.
    d = edt(~((previous > 0) & (previous <= 3.55))).astype("f")
    cap = 3.6 + 0.28 * d
    near = (d < 25) & dry & ~lock & (edge > 0)
    bank = np.minimum(h, np.maximum(cap, previous + 0.28))
    h[near] = bank[near]
    # Ease the transition to the coarse mesh while keeping its shared row fixed.
    border = np.minimum(
        edge, np.minimum(np.minimum(x, h.shape[1] - 1 - x), np.minimum(z, h.shape[0] - 1 - z))
    )
    blend = np.clip((11 - border) / 10, 0, 1) * np.clip(border, 0, 1) * valid * ~lock * plaza
    for _ in range(16):
        mean = uniform_filter(h * valid, 3) / np.maximum(0.001, uniform_filter(valid.astype("f"), 3))
        h += blend * (mean - h)
    return h


def smooth_routes(
    result, grid_path, layer, mask, water, road, edge, pin, ease, distance, x0, z0, grade, original, bays
):
    """Fit mapped ground roads and paths without blending decks into the ground."""
    raw = json.loads((grid_path).read_bytes())["roads"]
    paths = []
    car = []
    for c, w, coords in raw:
        line = s.LineString(np.reshape(coords, (-1, 2)))
        if line.length > 0:
            (car if c < 6 else paths).append(line.buffer(max(1.5, w / 2), quad_segs=1))
    walks = mask([g for g, v in layer["N1A_A003"]])
    foot = mask(paths)
    road = road | mask(car)
    steps = mask([g for g, v in layer["N1A_C039"]])
    valid = (edge > 2) & ~steps & ~water & (result > 3.58)
    labels = np.select([road, walks, foot], [1, 2, 3], 0) * valid

    from scipy.ndimage import uniform_filter

    def average(a, size):
        for _ in range(3):
            a = uniform_filter(a, size, mode="nearest")
        return a

    base = result.astype("f")
    output = base.copy()
    for road_class, size in [(labels == 1, 32), (labels >= 2, 22)]:
        # Average only the same surface, avoiding banks and water on the other side.
        w = road_class.astype("f")
        target = average(base * w, size + 1) / np.maximum(0.0001, average(w, size + 1))
        # Leave already level streets alone.
        gx, gz = np.gradient(base)
        factor = ease((average(np.hypot(gx, gz), 7) - 0.022) / 0.056)
        output[road_class] += (factor * (target - base))[road_class]
    # Remove excess grade along and across the route, without forcing a constant elevation.
    active = labels > 0
    indices = np.flatnonzero(active)
    q = output.ravel()
    stride = output.shape[1]
    x = indices % stride
    indices = indices[(x > 0) & (x < stride - 1) & (indices >= stride) & (indices < len(q) - stride)]
    neighbours = indices[:, None] + np.array([-stride, -1, 1, stride])
    w = active.ravel()[neighbours]
    n = np.maximum(1, w.sum(axis=1))
    cap = np.where(labels.ravel()[indices] == 1, 0.031, 0.044).astype("f")
    for _ in range(18):
        gaps = (q[neighbours] - q[indices, None]) * w
        q[indices] += (
            0.72 * (gaps - np.clip(gaps, -cap[:, None], cap[:, None])).sum(axis=1) + 0.1 * gaps.sum(axis=1)
        ) / n
    # Blend adjacent shoulders. Respect steps, fixed plaza geometry and the river.
    distTo = distance(active)
    change = output - base
    for size in [13, 7, 3]:
        w = average(active.astype("f"), size)
        delta = average(output - base, size) / np.maximum(w, 0.0001)
        change = np.where((w > 0.001) & ~active, delta, change)
    # Smooth discontinuities between adjacent road classes, especially at curbs.
    change = 0.24 * average(change, 3) + 0.76 * change
    change = np.clip(change, -2.2, 2.2)
    blend = ease((12 - distTo.astype("f")) / 11) * ease(edge / 9) * ease((pin - 1.4) / 5)
    blend *= ease((distance(steps) - 0.25) / 2) * ease((base - 3.55) / 0.8)
    blend[water] = 0
    # The grade-controlled bridge join already has a smooth profile.
    z, x = np.ogrid[: base.shape[0], : base.shape[1]]
    dx = x + x0 + 4152.5
    dz = z + z0 - 4031.9
    blend *= 1 - ease((64 - abs(0.61701 * dx + 0.78695 * dz - 1)) / 29) * ease(
        (105 - abs(0.78695 * dx - 0.61701 * dz + 140)) / 40
    )
    result = np.maximum(np.minimum(base, 3.61), base + blend * change)
    # Relax the transition to pinned foundations without opening vertical seams.
    lo = np.maximum(base - 2.5, 3.61)
    hi = base + 2.5
    valid = (blend > 0) & (distTo <= 8)
    ii = np.flatnonzero(valid)
    ii = ii[(ii % stride > 0) & (ii % stride < stride - 1) & (ii >= stride) & (ii < base.size - stride)]
    r = result.ravel()

    relax = np.minimum(1, blend.ravel()[ii] * 5)
    limit = 0.033 + 0.24 * np.clip((distTo.ravel()[ii] - 0.5) / 5, 0, 1)
    for _ in range(16):
        v = r[ii]
        add = np.zeros_like(v)
        for direction in [1, -1, stride, -stride]:
            e = r[ii + direction] - v
            e *= np.where(active.ravel()[ii] & ~active.ravel()[ii + direction], 0.06, 1)
            add += e - 0.91 * np.clip(e, -limit, limit)
        r[ii] = np.clip(v + 0.215 * add * relax, lo.ravel()[ii], hi.ravel()[ii])

    # Constrain the grade itself, with protected edges and fixed foundations.

    distTo = distance(labels > 0)
    z1, x1 = np.ogrid[: base.shape[0], : base.shape[1]]
    smap = (x1 + x0 + 4152.5) * 0.78695 - (z1 + z0 - 4031.9) * 0.61701
    lmap = (x1 + x0 + 4152.5) * 0.61701 + (z1 + z0 - 4031.9) * 0.78695
    protect = (pin < 1.45) | (edge < 1) | water | steps | (base <= 3.58)
    protect |= (smap >= -180) & (smap <= -90) & (np.abs(lmap - 1) < 32)
    # The underpass is a pedestrian plaza, separate from the elevated deck.
    plazaWeight = ease((21 - np.abs(smap - 5 - 0.105 * lmap)) / 10) * ease((55 - np.abs(lmap)) / 32)
    result += plazaWeight * (10 + 0.012 * lmap - 0.019 * (smap - 4) - result) * ~protect
    # Diffuse excessive slopes across connected paths, then blend into the shoulders.
    r = result.ravel()
    stride = result.shape[1]
    ii = np.flatnonzero((distTo < 8) & ~protect)
    ii = ii[(ii % stride > 0) & (ii % stride < stride - 1) & (ii >= stride) & (ii < r.size - stride)]
    cost = (0.108 + 0.23 * np.clip((distTo - 1) / 5, 0, 1)).ravel()
    bound = np.minimum(2.35, 0.49 * distance(protect)).ravel()[ii]
    start = base.ravel()[ii]
    lo = np.maximum(3.61, start - bound)
    hi = start + bound
    for _ in range(17):
        v = r[ii]
        add = np.zeros_like(v)
        for d in [1, -1, stride, -stride]:
            threshold = 0.5 * (cost[ii] + cost[ii + d])
            e = r[ii + d] - v
            add += e - 0.975 * np.clip(e, -threshold, threshold)
        r[ii] = np.clip(v + 0.23 * add, lo, hi)

    # Maintain a continuous cross section across the entire intersection, including turn lanes.

    z, x = np.where((smap > -247) & (smap < -104) & (abs(lmap) < 112) & ~protect)
    a, b = smap[z, x], np.abs(lmap[z, x] - 1)
    weight = ease((a + 247) / 30) * ease((-104 - a) / 38) * ease((111 - b) / 44)
    target = np.interp(a, *grade) - 0.135
    weight *= (
        ease((pin[z, x] - 1.45) / 27)
        * ease((edge[z, x] - 1) / 16)
        * ease((distance(steps)[z, x] - 0.5) / 10)
    )
    result[z, x] += weight * np.clip(target - result[z, x], -0.8, 0.8)

    # Smooth the junction approaches as a single surface. Broad model bounding
    # boxes overlap the roads here, so use the road footprint and stair mask.
    from scipy.ndimage import gaussian_filter

    window = np.s_[3910 - z0 : 4400 - z0, -4600 - x0 : -3980 - x0]
    sa, la = smap[window], lmap[window]
    patch = result[window]
    valid = (~steps[window]) & (~water[window]) & (patch > 3.6)
    influence = ease((135 - abs(la)) / 43) * np.maximum(
        ease((138 - abs(sa + 182)) / 50), ease((83 - abs(sa - 4)) / 27) * ease((145 - abs(la)) / 36)
    )
    influence *= ease((distance(steps[window]) - 0.2) / 6) * ease((distance(~valid) - 0.2) / 8)
    influence *= 1 - ease((47 - abs(la - 1)) / 15) * ease((57 - abs(sa + 120)) / 24)
    # Existing shade and parking foundations on the east bank must stay aligned.
    influence *= 1 - ease((la - 32) / 12) * (1 - ease((pin[window] - 2) / 10))
    # Keep road fill against the two neighbouring bridge abutments.
    for X, Z, ux, uz, h, slope in [
        (-4936.434, 3768.32, 0.46559, -0.885, 12.3, 0.04015),
        (-3530.102, 4828.961, 0.83276, -0.55364, 16.1, -0.00875),
    ]:
        j, i = round(Z - z0), round(X - x0)
        sl = np.s_[j - 64 : j + 65, i - 64 : i + 65]
        y, x = np.ogrid[j - 64 : j + 65, i - 64 : i + 65]
        x = x + x0 - X
        y = y + z0 - Z
        d = x * ux + y * uz
        v = y * ux - x * uz
        mix = ease((45 - abs(v)) / 27) * ease((40 - abs(d - 4)) / 29)
        join = result[sl]
        join += mix * (h - 0.115 + slope * d - join)

    for spread in [11, 7]:
        ref = gaussian_filter(patch * valid, spread) / np.maximum(
            0.0001, gaussian_filter(valid.astype("f"), spread)
        )
        patch += influence * (ref - patch)

    # Restore the parking slab on the park side of the eastern approach.
    parking = ease((17 - distance(mask([Point(x, z) for x, _, z, *rest in bays]))[window]) / 15)
    patch += parking * (original[window] - patch)

    return result, labels, steps


def refine(
    cells,
    layer,
    fixed,
    zone,
    links,
    river,
    deck,
    hd,
    train,
    test,
    extra_path,
    contour_path,
    public,
    dest,
    bays,
    shades,
):
    prior = {k: np.reshape(c[2], (6, 6)) / 100 for k, c in cells.items()}
    extra = np.array(
        [
            r
            for r in json.loads(extra_path.read_bytes())
            if (math.floor(r[0] / 50), math.floor(r[1] / 50)) in cells and not deck.intersects(Point(r[:2]))
        ]
    )
    extra = extra[cKDTree(test[:, :2]).query(extra[:, :2])[0] > 10]
    x0, z0, x1, z1 = map(int, zone.bounds)
    shape = (z1 - z0 + 1, x1 - x0 + 1)

    def mask(objs):
        return rasterize(
            objs,
            out_shape=shape,
            transform=Affine.translation(x0 - 0.5, z0 - 0.5),
            dtype="uint8",
            all_touched=True,
        ).astype(bool)

    def ramp(a):
        return np.clip(a, 0, 1)

    def distance(m):
        return edt(~m).astype("f")

    def field(data):
        return np.full(shape, data, np.float32)

    def sample(img, rows):
        x, z = rows[:, :2].T
        i, j = (x - x0).astype(int), (z - z0).astype(int)
        u, v = x - x0 - i, z - z0 - j
        return np.where(
            u + v <= 1,
            img[j, i] * (1 - u - v) + img[j + 1, i] * v + img[j, i + 1] * u,
            img[j + 1, i + 1] * (u + v - 1) + img[j + 1, i] * (1 - u) + img[j, i + 1] * (1 - v),
        )

    def report(tag, y):
        dif = y - test[:, 2]
        print(
            tag,
            np.round(
                [np.mean(abs(dif)), np.median(abs(dif)), np.percentile(abs(dif), 90), max(abs(dif))], 3
            ),
            flush=True,
        )

    old = field(0)
    inside = field(0)
    u, v = np.meshgrid(np.arange(51) / 10, np.arange(51) / 10)
    i, j = u.astype(int).clip(0, 4), v.astype(int).clip(0, 4)
    u -= i
    v -= j
    for (x, z), h in prior.items():
        a, b = x * 50 - x0, z * 50 - z0
        old[b : b + 51, a : a + 51] = np.where(
            u + v <= 1,
            h[j, i] * (1 - u - v) + h[j + 1, i] * v + h[j, i + 1] * u,
            h[j + 1, i + 1] * (u + v - 1) + h[j + 1, i] * (1 - u) + h[j, i + 1] * (1 - v),
        )
        inside[b + 1 : b + 50, a + 1 : a + 50] = 1
    inside = old != 0
    report("old", sample(old, test))
    water = mask([river])
    # 3.55 m is the model river level. Use the mapped water line as a soft z constraint.
    coast = []
    for g in s.get_parts(river.boundary):
        for p in s.line_interpolate_point(g, np.arange(0, g.length, 4)):
            if zone.boundary.distance(p) > 2:
                coast.append((p.x, p.y, 3.55))
    extraContours = contours(contour_path)
    x, z, h = extraContours.T
    far = cKDTree(train[:, :2]).query(extraContours[:, :2])[0] > 9
    accepted = extraContours[
        far & (h > 0) & s.contains_xy(zone, x, z) & ~s.contains_xy(deck, x, z) & ~s.contains_xy(river, x, z)
    ]
    points = np.vstack([train, extra, coast, accepted])
    tree = cKDTree(points[:, :2])
    tri = LinearNDInterpolator(points[:, :2], points[:, 2])
    initial = tri(test[:, :2])
    report("tri", np.where(np.isnan(initial), sample(old, test), initial))
    print("coast", len(coast))
    terrain = field(0)
    dist = field(0)
    for b in range(0, shape[0], 100):
        j, i = np.where(inside[b : b + 100])
        j += b
        q = np.column_stack((i + x0, j + z0))
        d, ix = tree.query(q)
        y = tri(q)
        terrain[j, i] = np.where(np.isnan(y), points[ix, 2], y)
        dist[j, i] = d
    # Zone boundary is locked to the adjoining 10m mesh.
    edge = distance(~inside) - 1
    fixedMask = mask(fixed)
    road = mask([links] + [g for g, r in layer["N1A_A001"]]) & ~mask([deck])
    hdMask = mask([s.LineString([r[:2], r[2:4]]) for r in hd["links"]]) & road
    cross = mask([s.Point(x, z).buffer(w) for x, z, a, w, h in hd["crossings"]])
    water &= ~road

    def smooth(arr, sigma):
        return blur(arr, sigma) / np.maximum(blur(inside.astype("f"), sigma), 0.001)

    def ease(x):
        t = ramp(x)
        return t * t * (3 - 2 * t)

    surface = smooth(terrain, 1.7)
    waterD = distance(water) - distance(~water)
    shore = ease((12 - abs(waterD)) / 10)
    surface += shore * (np.maximum(3.15, 3.55 + waterD * 0.132) - surface)
    surface = np.where(water, np.minimum(surface, 3.55), np.maximum(surface, 3.6))
    # Smooth through-lanes and crossings without flattening embankments.
    mix = ease((6 - distance(road)) / 6) * 0.55 + 0.45 * ease((5 - distance(hdMask | cross)) / 5)
    surface += mix * (smooth(surface * inside, 4) - surface)
    surface += ease((dist - 65) / 95) * 0.65 * (old - surface)
    diff = np.clip(surface - old, -10, 11)
    # Preserve existing foundations for non-terrain-relative objects.
    pin = distance(fixedMask)
    diff *= ease(edge / 24) * ease((pin - 1.5) / 21)
    result = old + diff
    # Limit steep transitions away from the hard boundaries.
    for _ in range(18):
        lo = result.copy()
        hi = result.copy()
        for axis in [0, 1]:
            for d in [-1, 1]:
                other = np.roll(result, d, axis)
                lo = np.where(other > 0, np.minimum(lo, other), lo)
                hi = np.maximum(hi, other)
        free = (edge > 0) & (pin > 2)
        result = np.where(
            free,
            (
                result
                + np.maximum(hi - 0.43, np.minimum(result, lo + 0.43))
                + np.minimum(lo + 0.43, np.maximum(result, hi - 0.43))
            )
            / 3,
            result,
        )
    original = np.round(result * 100).astype("f") / 100
    # The A007 bridge crosses a lower park level. Blend only the landfall
    # and its approach into the longitudinal road profile, leaving the park below intact.
    profile = (public.parent / "src/mapo-grade.js").read_text(encoding="utf8")
    station, height = np.array(json.loads(profile.split("export const mapoGrade=")[1].strip(";\n"))).T
    iz, ix = np.nonzero(inside)
    dx, dz = ix + x0 + 4152.5, iz + z0 - 4031.9
    along = 0.78695 * dx - 0.61701 * dz
    across = 0.61701 * dx + 0.78695 * dz - 1
    weight = ease((along + 255) / 25) * ease((-36 - along) / 57)
    weight *= ease((77 - abs(across)) / 45) * ease(edge[iz, ix] / 12)
    # Road surface is 0.135 m above the terrain. Ease into the subgrade under the slab.
    target = np.interp(along, station, height) - 0.135 - 0.065 * np.maximum(0, along + 120)
    result[iz, ix] += weight * (target - result[iz, ix])
    # Keep submerged triangles below the 3.55 m water plane, including the cruise route.
    result = np.where(water & (edge > 0) & (result <= 3.555), np.minimum(result, 3.37), result)
    result, labels, steps = smooth_routes(
        np.round(result * 100).astype("f") / 100,
        extra_path.parent / "gridraw.json",
        layer,
        mask,
        water,
        road,
        edge,
        pin,
        ease,
        distance,
        x0,
        z0,
        (station, height),
        original,
        bays,
    )
    previous = np.round(result * 100).astype("f") / 100
    result = fit_junctions(previous, labels, steps, edge, train, x0, z0, bays + shades)
    result = finish_joins(
        np.round(result * 100).astype("f") / 100,
        previous,
        labels,
        edge,
        steps,
        mask([fixed[0]]),
        bays + shades,
        x0,
        z0,
    )
    result = ease_border(np.round(result * 100).astype("f") / 100, edge, steps, x0, z0)
    from yeouido_grades import reconstruct

    result = reconstruct(
        np.round(result * 100).astype("f") / 100,
        terrain,
        layer,
        links,
        hd,
        deck,
        mask,
        fixed[0],
        bays,
        shades,
        json.loads((extra_path.parent / "gridraw.json").read_bytes())["roads"],
        public,
        prior,
        x0,
        z0,
    )
    result = np.round(result * 100).astype("<i2")
    from yeouido_inland import calibrate, west_approach

    # Seoul elevations now also constrain the final fit.
    result, transitions = calibrate(result, x0, z0)
    report("calibration", sample(result, test) / 100)
    print("bias", np.mean(sample(result, test) / 100 - test[:, 2]))
    for d in [0, 1]:
        dv = np.diff(result, axis=d)
        m = (np.diff(inside, axis=d) == 0) & (np.diff(result != 0, axis=d) == 0)
        print("slope", np.percentile(abs(dv[m]), [95, 99, 99.9, 100]))
    print("heights", np.percentile(result[inside], [0, 10, 50, 90, 100]))

    def write(out, public, prior, result, x0, z0, test, old_errors):
        tiles = defaultdict(list)
        from yeouido_grades import outer_shoulders

        margins = outer_shoulders(result, x0, z0, public)
        margins.update(transitions)
        for x, z in [*prior, *margins]:
            tiles[x // 20, z // 20].append((x, z))
        retained = 0
        for (tx, tz), keys in tiles.items():
            p = public / f"chunks/height_{tx}_{tz}.bin"
            buf = p.read_bytes()
            assert struct.unpack_from("<4sHhhHHH", buf) == (
                b"HDEM",
                1,
                tx,
                tz,
                10,
                105,
                2,
            )
            end = 33091
            existing = {}
            if buf[end:end+4] == b"YDM1":
                count = struct.unpack_from("<H", buf, end + 4)[0]
                end += 6
                for _ in range(count):
                    key = struct.unpack_from("<hh", buf, end)
                    existing[key] = end
                    end += 5206
            assert end == len(buf) or buf[end:end+4] in (b"HBM1", b"HTM1")
            if (tx, tz) == (-7, 3):
                buf = bytearray(buf)
                edge = result[3550 - z0 : 3611 - z0, -6150 - x0]
                if (-124, 71) in keys:
                    raise ValueError("Survey now covers the western approach")
                margins[-124, 71] = west_approach(buf, end, margins[-124, 70], edge)
                keys.append((-124, 71))
            # Other sites use this format too. Preserve their records
            # byte for byte, including the eight cells south of the park.
            extra = existing.keys() - set(keys)
            retained += len(extra)
            payload = bytearray(struct.pack("<4sH", b"YDM1", len(keys) + len(extra)))
            for x, z in sorted([*keys, *extra]):
                if (x, z) in extra:
                    start = existing[x, z]
                    payload += buf[start : start + 5206]
                    continue
                a, b = x * 50 - x0, z * 50 - z0
                sub = margins.get((x, z), result[b : b + 51, a : a + 51])
                assert sub.shape == (51, 51) and sub.min() > 0
                # Predict from left, or above for a row start. Store low bytes together.
                d = sub.copy()
                d[:, 1:] -= sub[:, :-1]
                d[1:, 0] -= sub[:-1, 0]
                payload += (
                    struct.pack("<hh", x, z) + d.astype("u1").tobytes() + (d >> 8).astype("u1").tobytes()
                )
            p.write_bytes(buf[:33091] + payload + buf[end:])
        print(len(tiles), len(prior) + len(margins), "retained", retained)
        with (out / "Yeouido-1m.csv").open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(
                [
                    "X",
                    "Z",
                    "중심위도",
                    "중심경도",
                    "기존 높이(m)",
                    "개선 높이(m)",
                    "서울 표고(m)",
                    "기존 절대차(m)",
                    "개선 절대차(m)",
                ]
            )
            for (x, z, y), e in zip(test, old_errors):
                after = sample(result, np.array([[x, z]]))[0] / 100
                w.writerow(
                    [
                        math.floor(x / 50),
                        math.floor(z / 50),
                        round(37.5665 - z / 110950, 7),
                        round(126.978 + x / 88237.380641, 7),
                        round(y + e, 3),
                        round(after, 3),
                        round(y, 3),
                        round(abs(e), 3),
                        round(abs(after - y), 3),
                    ]
                )

    write(dest, public, prior, result, x0, z0, test, sample(old, test) - test[:, 2])

    def parts(g):
        x, z, u, v = g.bounds
        for i in range(math.floor(x / 50), math.floor(u / 50) + 1):
            for j in range(math.floor(z / 50), math.floor(v / 50) + 1):
                if (i, j) in cells:
                    yield i, j

    def stamp(g, k, axis=None):
        if g.is_empty:
            return
        for i, j in parts(g):
            clip = s.clip_by_rect(g, i * 50, j * 50, i * 50 + 50, j * 50 + 50)
            for p in pieces(clip, "Polygon"):
                if p.area < 0.02:
                    continue
                loops = []
                for r in [p.exterior, *p.interiors]:
                    coords = [
                        n
                        for x, z in list(r.coords)[:-1]
                        for n in (round((x - i * 50) * 100), round((z - j * 50) * 100))
                    ]
                    if len(coords) >= 6:
                        loops.append(coords)
                if loops:
                    cell = cells[i, j]
                    if axis is not None:
                        if len(cell) == 7:
                            cell.append({})
                        cell[7][len(cell[3])] = axis
                    cell[3].append([k, 0, *loops])

    streets = s.union_all([g for g, _ in layer["N1A_A001"]])
    walks = s.union_all([g for g, _ in layer["N1A_A003"]])
    carriage = s.union_all([streets.difference(walks), links]).difference(deck)
    crosswalks = [g for g, _ in layer["N1A_A004"] if not deck.intersects(g.centroid)]
    tree = s.STRtree(crosswalks)
    for x, z, a, l, w in hd["crossings"]:
        if deck.intersects(Point(x, z)) or len(tree.query(Point(x, z), predicate="dwithin", distance=1.5)):
            continue
        a += pi / 2
        crosswalks.append(
            Polygon(
                [
                    (x + i * cos(a) - j * sin(a), z + i * sin(a) + j * cos(a))
                    for i, j in [(-l, -w), (l, -w), (l, w), (-l, w)]
                ]
            )
        )
    cross = s.union_all(crosswalks)
    avoid = s.union_all([cross.buffer(0.45), carriage])
    s.prepare(avoid)
    removed = Counter()
    for (x, z), cell in cells.items():
        old = cell[3]
        cell[3] = []
        axes = cell[7] if len(cell) > 7 else {}
        if axes:
            cell[7] = {}
        for i, p in enumerate(old):
            if p[0] in [9, 14, 23, 24, 25, 34, 35, 38, 39, 40]:
                continue
            if str(i) in axes:
                cell[7][len(cell[3])] = axes[str(i)]
            cell[3].append(p)

        def keep(m, x=x, z=z):
            k, u, v, *q = m
            if 11 <= k <= 14 or k == 17:
                return True
            X = x * 50 + u / 100
            Z = z * 50 + v / 100
            obj = Point(X, Z)
            if k in [26, 30, 31, 32, 33]:
                a, d = q[:2]
                obj = LineString([(X, Z), (X + cos(a) * d, Z + sin(a) * d)])
            elif k in [20, 25, 7]:
                obj = obj.buffer({20: 1.5, 25: 3, 7: 2}[k])
            if s.intersects(avoid, obj.buffer(0.45 if k == 1 else 0.16)):
                removed[k] += 1
                return False
            return True

        cell[4] = [m for m in cell[4] if keep(m)]
        rails = cell[5]
        cell[5] = [
            r
            for r in rails
            if not s.intersects(
                avoid,
                LineString([(x * 50 + u / 100, z * 50 + v / 100) for u, v in [r[:2], r[2:]]]).buffer(0.12),
            )
        ]
        removed["rail"] += len(rails) - len(cell[5])
    # The park staircase continues under both carriageways. The deck mask
    # used for at-grade fixtures would leave just the daylit centre strip.
    axis = [-0.5740597, 0.8188134]
    anchor = Point(-4126, 4012)
    for g, v in layer["N1A_C039"]:
        if v[1] == "계단" and g.distance(anchor) < 1:
            stamp(g.intersection(deck).simplify(0.035), 31, axis)

    print("removed", removed)
    for poly in crosswalks:
        rect = poly.minimum_rotated_rectangle
        if rect.geom_type != "Polygon":
            continue
        pts = list(rect.exterior.coords)
        a, b = max(itertools.pairwise(pts), key=lambda p: math.dist(*p))
        length = math.dist(a, b)
        x, z = rect.centroid.coords[0]
        dx, dz = (b[0] - a[0]) / length, (b[1] - a[1]) / length

        def stripe(u, w, x=x, z=z, dx=dx, dz=dz):
            X, Z = x + dx * u, z + dz * u
            return LineString([(X - w * dz, Z + w * dx), (X + w * dz, Z - w * dx)])

        count = max(1, round(length / 0.9))
        for i in range(count):
            stamp(
                stripe((i + 0.5 - count / 2) * length / count, length)
                .buffer(0.222, cap_style=2)
                .intersection(poly),
                34,
            )
        for sign in [-1, 1]:
            for d in [0.29, 0.62]:
                stamp(
                    stripe(sign * (0.5 * length + d), 1.12)
                    .buffer(0.144, cap_style=2)
                    .intersection(walks)
                    .difference(cross),
                    35,
                )
    paint = carriage.difference(cross.buffer(0.08))
    s.prepare(paint)
    s.prepare(deck)
    for r in hd["lanes"] + hd["stops"]:
        line = LineString([r[:2], r[2:4]])
        if line.length < 0.15 or s.intersects(deck, line.centroid) or not s.intersects(paint, line):
            continue
        kind, style = map(int, r[4:]) if len(r) > 4 else (0, 0)
        k = 40 if not kind else 38 if style // 100 == 1 else 39
        for off in [-0.145, 0.145] if style // 10 % 10 == 2 else [0]:
            path = line.offset_curve(off) if off else line
            for u in np.arange(0, path.length, 7 if style % 10 == 2 else path.length + 1):
                seg = LineString(
                    [
                        path.interpolate(u),
                        path.interpolate(u + 3) if style % 10 == 2 else path.interpolate(path.length),
                    ]
                )
                band = seg.buffer(0.225 if not kind else 0.075, cap_style=2)
                stamp(
                    band
                    if s.contains(paint, band)
                    else band.intersection(
                        s.clip_by_rect(paint, *band.envelope.buffer(0.1).bounds).buffer(0)
                    ),
                    k,
                )
    print("paint", Counter(p[0] for c in cells.values() for p in c[3]))
    grid = public / "hanriver/yeouido-grid-data.js"
    grid.write_text(
        grid.read_text(encoding="utf8").split("export default")[0]
        + "export default [\n"
        + ",\n".join(json.dumps(c, separators=(",", ":")) for c in cells.values())
        + "\n];\n",
        encoding="utf8",
    )
