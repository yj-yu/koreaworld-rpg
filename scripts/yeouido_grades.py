"""Constrained terrain fit for Yeouido. All heights and XY distances are in metres.

The TIN and NGII spot heights are the elevation targets. The HD network and
the game's road ribbons describe where the restrictions on slope apply.
Only used by the offline bake. No evaluation points are inputs to the fit.
"""

import numpy as np
import shapely as s
from numba import njit
from scipy.ndimage import distance_transform_edt as edt
from scipy.ndimage import maximum_filter as expand


@njit(cache=True)
def relax(initial, target, weight, limit, indices, count):
    # Accelerated gradient descent on measured height residual and excess grade.
    width = initial.shape[1]
    q = initial.flatten()
    y = q.copy()
    t = target.ravel()
    w = weight.ravel()
    cap = limit.ravel()
    temp = np.empty(len(indices), np.float32)
    for k in range(count):
        momentum = min(0.98, k / (k + 3.0))
        for j, i in enumerate(indices):
            v = y[i]
            force = w[i] * (t[i] - v)
            for d in (-1, 1, -width, width):
                b = i + d
                if cap[b] < 0:
                    continue
                budget = max(cap[b], cap[i])
                e = y[b] - v
                force += (
                    (0.001 if w[i] else 0.0)
                    if budget > 0.08
                    else (1.0 if budget <= 0.036 else 0.45)
                    if not w[i]
                    else 1.0
                ) * (e - 0.9999 * max(-budget, min(budget, e)))
            temp[j] = v + force * 0.124
        for j, i in enumerate(indices):
            y[i] = temp[j] + momentum * (temp[j] - q[i])
            q[i] = temp[j]
    return q.reshape(initial.shape)


def solve(h, terrain, ng, core, fp, join, rigid, deck, road, walk, x0, z0):
    # Distinguish the underlying river from the ground beside it.
    inside = h > 0
    wet = inside & (h <= 3.55)
    dry = inside & ~wet
    edge = edt(np.pad(inside, 1))[1:-1, 1:-1].astype("f") - 1
    dist = edt(~wet).astype("f")
    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    X = x + x0 + 4152.5
    Z = z + z0 - 4031.9
    abut = (np.abs(X * 0.78695 - Z * 0.61701 + 165) < 64) & (np.abs(X * 0.61701 + Z * 0.78695 - 1) < 24)
    for X, Z in [(-4936.434, 3768.32), (-3530.102, 4828.961)]:
        abut |= (x + x0 - X) ** 2 + (z + z0 - Z) ** 2 < 8**2
    lock = expand(rigid, 3) | abut
    free = dry & ~lock & (edge > 0)
    # Preserve the common outer row. Transition gradually to the surveyed TIN.
    blend = np.clip(edge / 8, 0, 1) * np.clip(edt(~lock) / 9, 0, 1).astype("f") * np.clip(dist / 6, 0, 1)
    delta = np.clip(terrain - h, -4, 4)
    target = h + 1.0 * blend * delta
    target[~free] = h[~free]
    target[free] = np.maximum(3.61, target[free])
    weight = np.full_like(h, 0.011)
    # Spot elevations are independent of the contour triangulation spacing.
    for a, b, c in ng:
        i, j = round(a - x0), round(b - z0)
        if not free[j, i] or c < 3.55:
            continue
        window = np.s_[max(j - 12, 0) : j + 13, max(i - 12, 0) : i + 13]
        dz, dx = np.ogrid[max(j - 12, 0) : j + 13, max(i - 12, 0) : i + 13]
        importance = np.exp(-((dx - a + x0) ** 2 + (dz - b + z0) ** 2) / 35)
        target[window] += importance * (c - target[window]) * free[window]
        weight[window] += 0.038 * importance
    # Maximum height change per cardinal metre. All carriageways and mapped
    # junctions share one surface. Do not use bridge deck heights below bridges.
    cap = np.full_like(h, 0.31)
    cap[(road | walk) & ~deck] = 0.104
    cap[fp] = 0.062
    cap[expand(core, 5)] = 0.041
    cap[expand(join, 11)] = 0.03
    cap[wet] = 0.48
    cap[~inside] = -1
    cap[wet & expand(join, 9)] = 0.06
    cap[wet & expand(core, 3)] = 0.055
    weight[cap > 0.12] += 0.065
    weight[cap < 0.07] *= 0.26
    weight[expand(join, 11)] *= 0.05
    # Start at the data surface, without introducing changes in protected areas.
    q = relax(h, target, weight, cap, np.flatnonzero(free).astype("i"), 305)
    q[free] = np.maximum(q[free], 3.60)
    # Resolve remaining constraints close to mapped centre lines.
    target = q.copy()
    wetedge = wet & expand(core | join, 9) & (edge > 0)
    q[wetedge] = 3.53
    weight.fill(0)
    cap[fp] = 0.11
    cap[expand(core, 5)] = 0.052
    cap[expand(join, 11)] = 0.030
    cap[~inside] = -1
    cap[wet] = 0.5
    cap[wet & expand(join, 11)] = 0.035
    s = (cap < 0.08) & free
    q = relax(q, target, weight, cap, np.flatnonzero(s).astype("i"), 570)
    # Refine the part affected by the shoreline.
    s &= dist < 85
    q = relax(q, target, weight, cap, np.flatnonzero(s).astype("i"), 360)
    q[free] = np.maximum(q[free], 3.6)
    return q


def transition(h, terrain, public, prior, x0, z0):
    # Continue the approach beyond the coarse DEM ridge. The outer row
    # is interpolated from the unchanged neighbouring coarse tile.
    coarse_tile = np.frombuffer(
        (public / "chunks/height_-4_5.bin").read_bytes(), "<i2", 105**2, 16
    ).reshape(105, 105)
    for i in range(-66, -62):
        for j in [111, 112]:
            if (i, j) in prior:
                continue
            a, b = i * 50 - x0, j * 50 - z0
            u, v = np.meshgrid(np.arange(51) / 10, np.arange(51) / 10)
            patch = h[b : b + 51, a : a + 51]
            coarse = (
                np.array(
                    [
                        [10 * int(coarse_tile[j * 5 + l - 498, i * 5 + k + 402]) for k in range(6)]
                        for l in range(6)
                    ]
                )
                / 100
            )
            from scipy.ndimage import map_coordinates

            z = map_coordinates(coarse, [v, u], order=1)
            patch[patch == 0] = z[patch == 0]
            prior[i, j] = coarse
            # This strip has no new survey observations. Use the coarse DEM prior.
            zone = terrain[b : b + 51, a : a + 51]
            zone[zone == 0] = patch[zone == 0]


def prepare(paths, hd, mask, pool, bays, shades):
    # Rasterize road centre lines and their junctions separately from pavement.
    corridors = []
    lines = []
    for kind, width, coords in paths:
        if kind > 7 or len(coords) < 4:
            continue
        line = s.LineString(np.reshape(coords, (-1, 2)))
        if line.length > 0:
            lines.append(line)
            corridors.append(line.buffer(max(width * 0.5, 1.6), quad_segs=2))
    links = [s.LineString([r[:2], r[2:4]]) for r in hd["links"]]
    core = mask(lines + links)
    footprint = mask(corridors + links)
    # Cover junctions regardless of whether the data contains an explicit node.
    from collections import Counter

    nodes = []
    for ls in [lines, links]:
        ends = Counter(
            tuple(np.round(p, 2))
            for line in s.get_parts(s.node(s.MultiLineString(ls)))
            for p in (line.coords[0], line.coords[-1])
        )
        nodes.extend(s.Point(x, z) for (x, z), n in ends.items() if n >= 3)
    nodes.extend(s.Point(x, z) for x, z, *_ in hd["crossings"])
    join = mask(nodes)
    rigid = mask([pool] + [s.Point(x, z) for x, _, z, *_ in bays + shades])
    return core, footprint, join, rigid


@njit(cache=True)
def sweep(values, budget, domain):
    f = values.ravel()
    b = budget.ravel()
    stride = values.shape[1]
    for k in range(28):
        changed = False
        for it in range(len(domain)):
            i = domain[it if k % 2 == 0 else len(domain) - 1 - it]
            p = f[i]
            for d in (
                1,
                stride,
                stride + 1,
                stride - 1,
                -1,
                -stride,
                -stride - 1,
                -stride + 1,
            ):
                t = i + d
                if b[t] > 0:
                    p = min(
                        p,
                        f[t] + max(b[i], b[t]) * (1 if abs(d) == 1 or abs(d) == stride else 1.41421356),
                    )
            if p < f[i] - 0.00001:
                f[i] = p
                changed = True
        if not changed:
            break
    return values


def shore_envelope(h, q, core, join, rigid):
    wet = (h > 0) & (h <= 3.55)
    d = edt(~wet)
    inside = q > 0
    border = edt(np.pad(inside, 1))[1:-1, 1:-1] - 1
    free = (q > 3.55) & (border > 0) & ~expand(rigid, 3)
    road = expand(core, 5)
    strong = expand(join, 11)
    cap = np.full_like(h, 0.32)
    cap[road] = 0.083
    cap[road & (d < 35)] = 0.069
    cap[strong] = 0.077
    cap[~inside] = -1
    nodes = free & (d < 200)
    r = sweep(q.copy(), cap, np.flatnonzero(nodes).astype("i"))
    alpha = np.clip((d - 30) / 95, 0, 1)
    edge = np.clip((border - 1) / 40, 0, 1)
    return q + (r - q) * (1 - alpha) ** 2 * edge


def shoreline(h, q, core, join, rigid):
    wet = (h > 0) & (h <= 3.55)
    d = edt(~wet)
    inside = q > 0
    border = edt(np.pad(inside, 1))[1:-1, 1:-1] - 1
    free = (q > 3.55) & (border > 0) & ~expand(rigid, 3)
    road = expand(core, 5)
    strong = expand(join, 11)
    cap = np.full_like(h, 0.5)
    cap[road] = 0.057
    cap[road & (d < 34)] = 0.046
    cap[strong] = 0.036
    cap[~inside] = -1
    nodes = free & (cap < 0.08) & (d < 210)
    q = grade_only(q, cap, np.flatnonzero(nodes).astype("i"), 1200)
    q[free] = np.maximum(q[free], 3.6)
    return q


@njit(cache=True)
def grade_only(initial, limit, indices, count, elevation=None):
    width = initial.shape[1]
    q = initial.flatten()
    y = q.copy()
    cap = limit.ravel()
    temp = np.empty(len(indices), np.float32)
    for k in range(count):
        momentum = min(0.988, k / (k + 3.0))
        for j, i in enumerate(indices):
            v = y[i]
            force = 0.0
            if elevation is not None and elevation[i] > 3.55:
                force = 0.00013 * max(-2.0, min(2.0, elevation[i] - v))
            for d in (-1, 1, -width, width):
                b = i + d
                if cap[b] < 0:
                    continue
                budget = max(cap[b], cap[i])
                if budget > 0.08:
                    continue
                strength = 1.0 if budget < 0.039 else (0.78 if budget < 0.055 else 0.3)
                e = y[b] - v
                force += strength * (e - max(-budget, min(budget, e)))
            temp[j] = v + force * 0.124
        for j, i in enumerate(indices):
            y[i] = temp[j] + momentum * (temp[j] - q[i])
            q[i] = temp[j]
    return q.reshape(initial.shape)


def spread(h, q, fp, core, join, rigid, x0, z0, terrain):
    # Relax the full road width including shoulders without pulling down the centre line.
    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    dx = x + x0 + 3530.102
    dz = z + z0 - 4828.961
    distance = np.hypot(dx, dz)
    q += np.clip((32 - distance) / 18, 0, 1) * 0.32 * (q > 3.55)
    a = expand(fp, 5)

    dry = q > 3.55
    shore = edt(~((h > 0) & (h <= 3.55)))
    active = a & ~expand(rigid, 3) & dry & (edt(np.pad(q > 0, 1))[1:-1, 1:-1] > 1)
    cap = np.full_like(h, 0.5)
    cap[a] = 0.057
    cap[expand(core, 5)] = 0.052
    cap[expand(core, 5) & (shore < 34)] = 0.043
    cap[expand(join, 11)] = 0.036
    cap[~dry] = -1
    # Keep river-side approach anchors while fitting the width.
    active &= ~((shore < 32) & expand(core, 5))
    # Do not project ground elevations onto bridge approaches.
    approach = expand(
        (distance < 30) | ((x + x0 + 4936.434) ** 2 + (z + z0 - 3768.32) ** 2 < 30**2),
        39,
    )
    control = np.where((shore > 67) & ~approach, terrain, 0)
    return grade_only(q, cap, np.flatnonzero(active).astype("i"), 1460, control.ravel())


@njit(cache=True)
def extend(height, reference, caps, weight, nodes, count):
    a = height.flatten()
    w = weight.ravel()
    t = reference.ravel()
    b = caps.ravel()
    stride = height.shape[1]
    for k in range(count):
        for j in range(len(nodes)):
            i = nodes[j if k % 2 == 0 else len(nodes) - 1 - j]
            v = a[i]
            e = w[i] * (t[i] - v)
            for d in (-1, 1, -stride, stride):
                p = i + d
                if b[p] < 0:
                    continue
                limit = max(b[p], b[i])
                delta = a[p] - v
                e += delta - 0.94 * max(-limit, min(limit, delta))
            a[i] = max(3.60, v + 0.375 * e)
    return a.reshape(height.shape)


def feather(h, q, terrain, ng, core, fp, join, rigid, deck, road, walk, x0, z0):
    inside = q > 0
    edge = edt(np.pad(inside, 1))[1:-1, 1:-1] - 1
    critical = expand(core, 5) | expand(join, 11)
    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    X = x + x0 + 4152.5
    Z = z + z0 - 4031.9
    lock = expand(rigid, 3) | (
        (np.abs(X * 0.78695 - Z * 0.61701 + 165) < 64) & (np.abs(X * 0.61701 + Z * 0.78695 - 1) < 24)
    )
    for X, Z in [(-4936.434, 3768.32), (-3530.102, 4828.961)]:
        lock |= (x + x0 - X) ** 2 + (z + z0 - Z) ** 2 < 8**2
    free = (edge > 0) & ~critical & ~lock & (q > 3.55)
    free &= ~expand(fp, 5)
    caps = np.full_like(q, 0.26)
    caps[fp | ((road | walk) & ~deck)] = 0.063
    caps[~inside] = -1
    caps[(q <= 3.55) & inside] = 0.36
    weight = np.full_like(h, 0.043)
    weight[fp] = 0.0025
    # Outside the rigid road cross sections, restore reliable elevation controls.
    ref = q.astype("f")
    influence = np.clip(edge / 7, 0, 1) * np.clip(edt(~lock) / 6, 0, 1)
    ref += np.clip(terrain - ref, -2.5, 2.5) * influence * 0.85 * (terrain > 0)
    for a, b, c in ng:
        i, j = round(a - x0), round(b - z0)
        if not free[j, i] or c < 3.55:
            continue
        win = np.s_[j - 1 : j + 2, i - 1 : i + 2]
        ref[win] = c
        weight[win] = 0.8
    return extend(q, ref, caps, weight, np.flatnonzero(free).astype("i"), 75)


def abutments(q, initial, x0, z0):
    # Preserve the centre line fit close to the fixed parking slab.
    z, x = np.ogrid[: q.shape[0], : q.shape[1]]
    dry = q > 3.55
    dz = z + z0 - 4213
    dx = x + x0 + 4091
    radius = np.hypot(dx, dz)
    w = np.clip((45 - radius) / 34, 0, 1) * dry
    q += (initial - q) * w * 0.46
    # Match the ground to the two ends of the Wonhyo approach.
    dx = x + x0 + 3530.102
    dz = z + z0 - 4828.961
    along = dx * 0.83276 - dz * 0.55364
    lateral = dx * 0.55364 + dz * 0.83276
    w = np.clip((54 - np.abs(lateral)) / 40, 0, 1) * np.clip((50 - np.abs(along - 4)) / 38, 0, 1)
    q += 0.75 * w * dry
    return q


def tie_mapo(h, q, x0, z0):
    # Restore the surveyed approach where the bridge profile meets the
    # ground road. Only the shoulders and the covered part receive a taper.
    z, x = np.ogrid[: h.shape[0], : h.shape[1]]
    dx = x + x0 + 4152.5
    dz = z + z0 - 4031.9
    station = dx * 0.78695 - dz * 0.61701
    lateral = dx * 0.61701 + dz * 0.78695 - 1
    w = np.clip((52 - np.abs(lateral)) / 31, 0, 1)
    w *= np.clip((station + 230) / 16, 0, 1) * np.clip((-87 - station) / 28, 0, 1)
    q += w * (h - q)
    return q


def reconstruct(
    h,
    terrain,
    layer,
    links,
    hd,
    deck,
    mask,
    pool,
    bays,
    shades,
    paths,
    public,
    prior,
    x0,
    z0,
):
    core, fp, join, rigid = prepare(paths, hd, mask, pool, bays, shades)
    ng = np.array([(p.x, p.y, v[0]) for p, v in layer["N1P_F002"] if not deck.intersects(p)])
    common = (
        core,
        fp,
        join,
        rigid,
        mask([deck]),
        mask([g for g, v in layer["N1A_A001"]] + [links]),
        mask([g for g, v in layer["N1A_A003"]]),
    )
    # Include the coarse outer boundary before constraining the Saetgang approach.
    padded = h.copy()
    dem = terrain.copy()
    transition(padded, dem, public, prior, x0, z0)
    q = solve(padded, dem, ng, *common, x0, z0)
    del dem
    q = shore_envelope(h, np.round(q, 2), core, join, rigid)
    centre = shoreline(h, q, core, join, rigid)
    centre = np.round(centre, 2).astype("f")
    q = spread(h, centre.copy(), fp, core, join, rigid, x0, z0, terrain)
    q = feather(h, q, terrain, ng, *common, x0, z0)
    q = abutments(np.round(q, 2), centre, x0, z0)
    q = shoulders(tie_mapo(h, q, x0, z0), x0, z0)
    if not np.isfinite(q).all() or np.any(q[h == 0] < 0):
        raise ValueError("Invalid elevation after road fit")
    return q


def shoulders(q, x0, z0):
    # Local cm corrections from fitting the full-width rendered triangles.
    # Store differences, not replacement elevations. Re-audit this table
    # when road alignments, subdivision or survey inputs change.
    import json
    from pathlib import Path

    rows = json.loads(Path(__file__).with_name("yeouido-shoulders.json").read_bytes())
    x, z, delta = np.asarray(rows, dtype=int).T
    q = np.round(q, 2)
    q[z - z0, x - x0] += delta / 100
    return q


def outer_shoulders(result, x0, z0, public):
    # Two road edges fall just outside the survey rectangle. Extend their
    # end sections, then taper to the original 10 m DEM over the next 45 m.
    patches = {}
    for i, j, west in [(-124, 70, True), (-55, 107, False)]:
        tx, tz = i // 20, j // 20
        buf = (public / f"chunks/height_{tx}_{tz}.bin").read_bytes()
        tile = np.frombuffer(buf, "<i2", 105**2, 16).reshape(105, 105)
        row, col = 2 + 5 * (j % 20), 2 + 5 * (i % 20)
        coarse = tile[row : row + 6, col : col + 6].astype(float) * 10
        u = np.arange(51) / 10
        line = np.arange(6)
        patch = np.array([np.interp(u, line, v) for v in coarse])
        patch = np.array([np.interp(u, line, v) for v in patch.T]).T
        b = j * 50 - z0
        a = (i + int(west)) * 50 - x0
        edge = result[b : b + 51, a]
        if west:
            patch = patch[:, ::-1]
        t = np.clip((50 - np.arange(51)) / 45, 0, 1)
        t = t * t * (3 - 2 * t)
        patch = patch * (1 - t) + edge[:, None] * t
        patches[i, j] = np.rint(patch[:, ::-1] if west else patch).astype("<i2")
    # Fit the two transition cells to the road profiles. Their water and shared
    # boundaries stay fixed. The western rim returns to the 18.6 m coarse
    # DEM node at (-6190,3550) instead of extrapolating the lower bank.
    from pathlib import Path

    with np.load(Path(__file__).with_name("yeouido-inland.npz")) as fit:
        for key, delta in zip([(-124, 70), (-55, 107)], fit["flanks"], strict=True):
            if delta[0].any() or delta[:, [0, -1]].any() or (key[0] == -55 and delta[-1].any()):
                raise ValueError("Outer alignment changed the shared DEM rim")
            patches[key] += delta
    return patches
