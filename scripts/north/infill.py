"""Estimated houses for northern settlements which no open footprint covers.

WorldCover shows where the built-up land is. A regressor learns how much of
each 10 m Sentinel-2 pixel is roofed from places that are fully mapped, and
rows of houses fill the remainder. Sizes, heights and roofs are drawn from
mapped hectares that look alike. No single position, door or household is a
record. Every added volume has 1 in byte 3 of its header.

    python infill.py --check      hide a fifth of the mapped 16 km cells, change nothing
    python infill.py              rebuild the building layer of public/north
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
import math
from multiprocessing import get_context
import os
from pathlib import Path
import pickle
import struct
import zlib

import numpy as np
from rasterio.features import rasterize
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import shapely as geom
from sklearn.ensemble import HistGradientBoostingRegressor

from paging import encode
from rail_clearance import centreline
from regional_roofs import classes
from settlements import (CACHE, NORTH, PAD, PIX, SIZE, atlas, buildings, grid, packets,
                         polygons, roads, slots)
from sources import KX, KZ, LAT, LON, MACRO, country, project

BUILT = 50
BLOCK = 135           # metres between block centres
HA = 10               # pixels along a hectare
FINE = 4              # raster cells per pixel when measuring roof cover
MIN_GAP = 1.6         # half of the lane left between two blocks
OVERDRAW = 1.9
ONE_FLOOR = 9.5       # metres across, see cottage()
SEED = 20260
WINDOWS = (3, 7, 15)


def noise(*key):
    """Stable random stream for one block, independent of the build order."""
    return np.random.default_rng([SEED, *(int(k) & 0xffffffff for k in key)])


def load():
    global index, mapped, streets, rails, heights
    index = atlas()
    mapped = {(x, z): raw for x, z, raw in packets(index, 'm')}
    streets = {(x, z): raw for x, z, raw in packets(index, 'r')}
    rails = {(x, z): json.loads(raw) for x, z, raw in packets(index, 'rw')}
    heights = {(x, z): raw for x, z, raw in packets(index, 't')}


def worker(scene_scale, model_, library_):
    """Fresh interpreters. Forking after an OpenMP fit can hang the children."""
    global scale, model, border, keys, mixes
    load()
    scale, model = scene_scale, model_
    looks, mixes = library_
    keys = cKDTree(looks)
    border = project(country())
    geom.prepare(border)


def workers(jobs, *state):
    return ProcessPoolExecutor(jobs, mp_context=get_context('spawn'), initializer=worker, initargs=state)


def around(tile):
    return [(tile[0]+i, tile[1]+j) for j in (-1, 0, 1) for i in (-1, 0, 1)]


def surveyed(tile):
    """Mapped volumes near a cell. Earlier estimates never count as evidence."""
    a = grid(*tile)
    shapes, heads = [], []
    for t in around(tile):
        if t not in mapped:
            continue
        rings, h = buildings(*t, mapped[t])
        keep = h[:, 2] == 0
        if t != tile:
            first = np.array([r[0] for r in rings])
            keep &= ((first > (a.c-250, a.f-250)) & (first < (a.c+SIZE*PIX+250, a.f+SIZE*PIX+250))).all(1)
        keep = np.flatnonzero(keep)
        shapes.append(polygons([rings[i] for i in keep]))
        heads.append(h[keep])
    if not shapes:
        return np.empty(0, object), np.empty((0, 4), 'i4')
    return np.concatenate(shapes), np.concatenate(heads)


def roofed(tile, shapes):
    if not len(shapes):
        return np.zeros((SIZE, SIZE), 'f4')
    n = SIZE * FINE
    a = rasterize(shapes, (n, n), transform=grid(*tile, PIX/FINE), dtype='u1')
    return a.reshape(SIZE, FINE, SIZE, FINE).mean((1, 3), dtype='f4')


def box(a, n):
    return ndi.uniform_filter(a, n, mode='nearest')


def picture(tile, scale):
    with np.load(CACHE / f'{tile[0]}_{tile[1]}.npz') as z:
        cover, rgb, scene = z['cover'], z['rgb'], z['scene']
    mean, spread = scale
    c = (rgb.astype('f4') - mean[scene].transpose(2, 0, 1)) / spread[scene].transpose(2, 0, 1)
    return cover == BUILT, rgb, scene, c


def features(built, rgb, c, at):
    """Colour, texture and how large the settlement is. No map features, which
    would teach the model where volunteers have been working."""
    f = rgb.astype('f4')
    total = f.sum(0) + 1
    light = c.mean(0)
    cols = [*c, (2*f[1]-f[0]-f[2])/total, (f[2]-f[0])/total]
    for n in WINDOWS:
        m = box(light, n)
        cols += [m, np.sqrt(np.maximum(box(light*light, n) - m*m, 0)), box(cols[3], n), box(cols[4], n)]
    b = built.astype('f4')
    cols += [box(b, n) for n in (5, 15, 51)]
    return np.stack([a[at] for a in cols], 1)


def complete(built, cover):
    """Built land where every pixel is close to a mapped volume."""
    near = ndi.distance_transform_edt(cover < .05) <= 2.5 if (cover >= .05).any() else np.zeros_like(built)
    b = box(built.astype('f4'), 15)
    share = box((built & near).astype('f4'), 15) / np.maximum(b, 1e-3)
    return built & (share > .97) & (b > .08) & (box(cover, 15) > .10*b)


def colours(tile):
    """Per scene sums over built pixels, for a common exposure."""
    with np.load(CACHE / f'{tile[0]}_{tile[1]}.npz') as z:
        cover, rgb, scene = z['cover'], z['rgb'], z['scene']
    m = (cover == BUILT) & (scene > 0)
    v, s = rgb[:, m].astype('f8'), scene[m]
    return np.stack([np.stack([np.bincount(s, w, 32) for w in (np.ones(len(s)), *v, *(v*v))])])


def exposure(tiles, pool):
    n, *rest = sum(pool.map(colours, tiles, chunksize=8))[0]
    total = np.maximum(n, 1)
    mean = np.stack(rest[:3], 1) / total[:, None]
    var = np.stack(rest[3:], 1) / total[:, None] - mean**2
    return mean.astype('f4'), np.sqrt(np.maximum(var, 1)).astype('f4')


def rectangles(shapes):
    r = geom.get_coordinates(geom.oriented_envelope(shapes)).reshape(-1, 5, 2)
    a, b = r[:, 1]-r[:, 0], r[:, 2]-r[:, 1]
    la, lb = np.hypot(*a.T), np.hypot(*b.T)
    v = np.where((la >= lb)[:, None], a, b)
    return np.maximum(la, lb), np.minimum(la, lb), np.arctan2(v[:, 1], v[:, 0])


def hectares(a):
    n = SIZE // HA * HA
    return a[:n, :n].reshape(n//HA, HA, n//HA, HA).mean((1, 3))


def sample(job):
    """Training pixels and the building mix of each fully mapped hectare."""
    tile, scale = job
    if tile not in mapped:
        return None
    built, rgb, scene, c = picture(tile, scale)
    shapes, heads = surveyed(tile)
    cover = roofed(tile, shapes)
    ok = complete(built, cover) & (scene > 0)
    ok[:PAD] = ok[-PAD:] = ok[:, :PAD] = ok[:, -PAD:] = False
    at = np.flatnonzero(ok)
    if len(at) < 60:
        return None
    rng = noise(*tile, 1)
    at = rng.choice(at, min(len(at), 5000), replace=False)
    at = np.unravel_index(np.sort(at), ok.shape)
    x = features(built, rgb, c, at)
    # Hectares for the library of building mixes.
    full = hectares(ok.astype('f4')) > .55
    long, wide, _ = rectangles(shapes)
    g = grid(*tile)
    xy = geom.get_coordinates(geom.centroid(shapes))
    i = ((xy[:, 1]-g.f) // (PIX*HA)).astype(int)
    j = ((xy[:, 0]-g.c) // (PIX*HA)).astype(int)
    inside = (i >= 0) & (j >= 0) & (i < full.shape[0]) & (j < full.shape[1])
    inside[inside] &= full[i[inside], j[inside]]
    groups = defaultdict(list)
    # Mapped civic and commercial uses stay with the buildings they describe.
    for k in np.flatnonzero(inside & (wide >= 3.2) & (long <= 80) & (wide <= 21)):
        groups[i[k], j[k]].append((long[k], wide[k], heads[k, 0], heads[k, 1]))
    look = summary(built, rgb, c)
    mixes = [(look[q], np.array(v, 'f4')) for q, v in groups.items() if len(v) >= 3]
    return tile, x, cover[at], mixes


def summary(built, rgb, c):
    """Coarse appearance of a hectare, used to find a mapped look-alike."""
    f = rgb.astype('f4')
    light = c.mean(0)
    m = hectares(light)
    return np.stack([m, np.sqrt(np.maximum(hectares(light**2)-m*m, 0)),
                     8*hectares((2*f[1]-f[0]-f[2])/(f.sum(0)+1)),
                     2*hectares(built.astype('f4')), 2*hectares(box(built.astype('f4'), 51))], -1)


def fit(x, y):
    m = HistGradientBoostingRegressor(max_iter=220, learning_rate=.07, max_leaf_nodes=31,
                                      min_samples_leaf=200, l2_regularization=1., random_state=SEED)
    return m.fit(x, y)


def obstacles(tile, shapes):
    """Everything an estimated wall must stay clear of."""
    g = grid(*tile)
    frame = geom.box(g.c, g.f, g.c+SIZE*PIX, g.f+SIZE*PIX)
    solid = [geom.buffer(shapes, 2.6, quad_segs=1)] if len(shapes) else []
    lines, seg = [], []
    for t in around(tile):
        for kind, width, p in roads(*t, streets[t]) if t in streets else ():
            line = geom.LineString(p)
            if line.intersects(frame):
                lines.append(line.buffer(width/2 + (3.2 if kind < 6 else 1.6), cap_style='flat', quad_segs=2))
                d = np.diff(p, axis=0)
                seg.append(np.c_[(p[1:]+p[:-1])/2, np.hypot(*d.T), np.arctan2(d[:, 1], d[:, 0])])
        for _, buf in rails.get(t, {}).get('t', ()):
            q = centreline(buf)
            line = geom.LineString(q) if len(q) > 1 else None
            if line is not None and line.intersects(frame):
                lines.append(line.buffer(8, quad_segs=1))
    # Open apron on the square side of the Haeju Hotel (w1024098227).
    # See the photographs and the estimate boundary in NORTH_PHOTOS.md.
    if tile == (-8, -4):
        lines.append(geom.Polygon([
            (-112106.20, -52743.48), (-112048.49, -52725.66),
            (-112069.12, -52658.87), (-112126.83, -52676.70)
        ]))
    # OSM park w1024098223 around Taebong Pavilion in Haeju.
    # Keep the path from the stele towards Puyong clear of inferred
    # houses. The mapped building layer stays intact.
    if tile == (-8, -4):
        lines.append(geom.Polygon([
            (-112581.84, -52731.28), (-112492.85, -52693.41),
            (-112450.06, -52850.91), (-112546.62, -52879.78)
        ]))
    # Shore of Chongjin Youth Park and the riding circuit. Keep the
    # surveyed buildings. A roof fit in the tree canopy here puts
    # inferred homes across the 8 m loop (NORTH_PHOTOS.md).
    if tile == (15, -30):
        park = np.array([
            (370, 234), (358, 232), (348, 235), (315, 260), (290, 274),
            (279, 283), (245, 293), (217, 313), (170, 336), (162, 346),
            (157, 361), (157, 378), (160, 397), (173, 421), (234, 513),
            (258, 556), (273, 571), (369, 622), (426, 659), (438, 662),
            (461, 662), (495, 657), (525, 646), (564, 629), (577, 621),
            (583, 611), (588, 586), (587, 557), (572, 511), (563, 466),
            (536, 406), (526, 359), (513, 338), (476, 300), (443, 272),
            (416, 255)
        ])
        lines.append(geom.Polygon(park + [249000, -468000]))
    for s in index['sites']:
        x, z = (s['lon']-LON)*KX, (LAT-s['lat'])*KZ
        if not frame.buffer(600).contains(geom.Point(x, z)):
            continue
        a = math.radians(s['angle'])
        turn = lambda q: np.c_[x+q[:, 0]*math.cos(a)-q[:, 1]*math.sin(a), z+q[:, 0]*math.sin(a)+q[:, 1]*math.cos(a)]
        lines.append(geom.Point(x, z).buffer(55))
        for px, pz, w, d, *_ in [*s.get('pads', ()), *s.get('clear', ())]:
            r = np.array([[px-w, pz-d], [px+w, pz-d], [px+w, pz+d], [px-w, pz+d]], 'f8')
            lines.append(geom.Polygon(turn(r)).buffer(4))
        for w in s.get('walks', ()):
            lines.append(geom.LineString(turn(np.array(w, 'f8').reshape(-1, 2))).buffer(3))
    solid.append(np.array(lines, dtype=object))
    solid = np.concatenate(solid)
    return geom.STRtree(solid), np.concatenate(seg) if seg else np.empty((0, 4))


def relief(tile):
    """Slope and contour direction from the published surface."""
    raw = heights[tile]
    cell, _ = struct.unpack_from('<HH', raw, 4)
    n = MACRO//cell + 1
    lo, hi = np.frombuffer(raw, 'u1', 2*n*n, 8).reshape(2, n, n)
    h = (lo | hi.astype('u2') << 8).astype('<u2').view('<i2').astype('i4').cumsum(0).cumsum(1) * .5
    dz, dx = np.gradient(ndi.gaussian_filter(h.astype('f4'), 60/cell), cell)
    return cell, np.hypot(dx, dz), np.arctan2(dx, -dz)


def centres(x0, z0, x1, z1):
    """Jittered block centres shared by neighbouring cells."""
    i, j = np.meshgrid(np.arange(math.floor(x0/BLOCK), math.floor(x1/BLOCK)+1),
                       np.arange(math.floor(z0/BLOCK), math.floor(z1/BLOCK)+1))
    i, j = i.ravel().astype('i8'), j.ravel().astype('i8')
    h = (i*73856093 ^ j*19349663 ^ SEED) & 0xffffffff
    h = (h ^ h >> 15) * 2246822519 & 0xffffffff
    h = (h ^ h >> 13) * 3266489917 & 0xffffffff
    h ^= h >> 16
    u, v = (h & 0xffff)/65536, (h >> 16)/65536
    return np.c_[(i+.2+.6*u)*BLOCK, (j+.2+.6*v)*BLOCK], i, j


def direction(x, z, seg, segs, tree, wall, slope, rng):
    """Row direction from the nearest streets, contours or mapped neighbours."""
    def mode(angles, weight):
        v = (np.exp(4j*angles)*weight).sum()
        return np.angle(v)/4
    near = segs.query_ball_point((x, z), 150) if segs is not None else ()
    if len(near):
        a = mode(seg[near, 3], seg[near, 2] / (20+np.hypot(seg[near, 0]-x, seg[near, 1]-z)))
    elif slope[0] > .09:
        a = slope[1]
    else:
        d, k = tree.query((x, z), 6, distance_upper_bound=420) if tree is not None else (np.array([np.inf]), None)
        ok = np.isfinite(d)
        if ok.any():
            a = mode(wall[k[ok]], 1/(30+d[ok]))
        else:
            # A slow drift around east to west leaves neighbouring blocks related.
            a = .3*math.sin(x/1300+1.7)*math.cos(z/1100) + rng.normal(0, .04)
    a = (a + math.pi/4) % (math.pi/2) - math.pi/4
    # Most mapped long walls run east to west, facing south. Some rows follow the lane.
    return a if rng.random() < .8 else a + math.pi/2


def rows(x, z, angle, mix, want, rng):
    """Candidate rectangles in parallel rows. They never overlap."""
    size = np.median(mix[:, 0])*np.median(mix[:, 1])
    # Start with more than needed. Walls cut by a lane and the least likely ones go.
    pitch = max(size/max(want*OVERDRAW, .05), 60) / (np.median(mix[:, 0])+3)
    yard = min(max(pitch-np.median(mix[:, 1]), 2.6), 13)
    reach = BLOCK*.95
    out, v = [], -reach + rng.uniform(0, 6)
    while v < reach:
        lead = mix[rng.integers(len(mix))]
        row = mix[(mix[:, 1] > lead[1]*.8) & (mix[:, 1] < lead[1]*1.25)]
        deep = 0
        u = -reach + rng.uniform(0, 9)
        while u < reach:
            b = row[rng.integers(len(row))]
            w = b[1]*rng.uniform(.95, 1.05)
            l = max(b[0]*rng.uniform(.94, 1.06), w)
            deep = max(deep, w)
            out.append((u+l/2, v, l, w, b[2], b[3]))
            gap = rng.random()
            u += l + (1.6 if gap < .45 else 2.6 if gap < .85 else 4.5)
        v += deep*1.03 + yard*rng.uniform(.85, 1.15)
    a = np.array(out)
    # Centre every wall on its row, up to a small setback.
    c, s = math.cos(angle), math.sin(angle)
    setback = a[:, 1] + rng.uniform(-.35, .35, len(a))
    turn = rng.normal(0, .012, len(a)) + angle
    a[:, 0], a[:, 1] = x + a[:, 0]*c - setback*s, z + a[:, 0]*s + setback*c
    return a, turn


def corners(a, turn):
    c, s = np.cos(turn), np.sin(turn)
    u, v = np.stack((c, s), 1)*a[:, 2:3]/2, np.stack((-s, c), 1)*a[:, 3:4]/2
    p = a[:, :2]
    return np.stack((p-u-v, p+u-v, p+u+v, p-u+v), 1)


def inside_block(pts, seeds, tree, own):
    """Distance of each corner to the nearest side of its own convex block."""
    _, k = tree.query(pts, 4)
    s = seeds[own]
    o = seeds[k]
    gap = np.hypot(o[..., 0]-s[0], o[..., 1]-s[1])
    with np.errstate(divide='ignore', invalid='ignore'):
        side = (((o-pts[..., None, :])**2).sum(-1) - ((s-pts)**2).sum(-1)[..., None]) / (2*gap)
    side[gap == 0] = np.inf
    return (side.min((-1, -2)) >= MIN_GAP) & (k == own).any(-1).all(-1)


def generate(job):
    """Estimated volumes whose block centre lies in this cell."""
    tile, blind = job
    built, rgb, scene, c = picture(tile, scale)
    stats = Counter()
    if built[PAD:-PAD, PAD:-PAD].sum() < 12 or tile not in heights:
        return tile, [], stats, None
    shapes, _ = surveyed(tile)
    truth = roofed(tile, shapes)
    if blind:
        # Forget every mapped building. Streets and slopes stay visible.
        shapes = shapes[:0]
    cover = truth if not blind else np.zeros_like(truth)
    at = np.nonzero(built)
    x = features(built, rgb, c, at)
    guess = np.zeros((SIZE, SIZE), 'f4')
    guess[at] = np.clip(model.predict(x), 0, .8)
    guess[scene == 0] = 0
    # River banks, hedges, orchards and pitches inside the built class, and
    # smooth pale school yards. Neither carries a roof at this resolution.
    f = rgb.astype('f4')
    light = f.mean(0)
    rough = np.sqrt(np.maximum(box(light*light, 3) - box(light, 3)**2, 0))
    open_ground = (f[1] > 1.07*np.maximum(f[0], f[2])) | ((f[0] > 1.22*f[2]) & (light > 105) & (rough < 9)) | (box(light, 3) < 56)
    looks = summary(built, rgb, c)
    solid, seg = obstacles(tile, shapes)
    segs = cKDTree(seg[:, :2]) if len(seg) else None
    wall, tree = None, None
    if len(shapes):
        *_, wall = rectangles(shapes)
        tree = cKDTree(geom.get_coordinates(geom.centroid(shapes)))
    g = grid(*tile)
    seeds, bi, bj = centres(g.c, g.f, g.c+SIZE*PIX, g.f+SIZE*PIX)
    lattice = cKDTree(seeds)
    # Sum the estimate and the mapped roofs over every block.
    px = np.c_[g.c+(at[1]+.5)*PIX, g.f+(at[0]+.5)*PIX]
    _, own = lattice.query(px)
    n = len(seeds)
    count = np.bincount(own, minlength=n)
    want = np.bincount(own, guess[at], n)
    have = np.bincount(own, np.minimum(cover[at], .8), n)
    cell, slope, contour = relief(tile)
    kept = []
    home = (seeds // MACRO == tile).all(1)
    todo = np.flatnonzero(home & (count >= 6) & (want-have > .45*want) & ((want-have)*PIX*PIX > 45))
    for b in todo:
        x, z = seeds[b]
        i, j = round((z-tile[1]*MACRO)/cell), round((x-tile[0]*MACRO)/cell)
        if slope[i, j] > .40:
            stats['steep'] += 1
            continue
        rng = noise(bi[b], bj[b])
        look = looks[min(int((z-g.f)//(PIX*HA)), looks.shape[0]-1), min(int((x-g.c)//(PIX*HA)), looks.shape[1]-1)]
        near = keys.query(look, 6)[1]
        mix = mixes[near[rng.integers(6)]]
        density = want[b]/count[b]
        angle = direction(x, z, seg, segs, tree, wall, (slope[i, j], contour[i, j]), rng)
        a, turn = rows(x, z, angle, mix, density, rng)
        pts = corners(a, turn)
        ok = inside_block(pts, seeds, lattice, b)
        a, pts = a[ok], pts[ok]
        if not len(a):
            continue
        # Mean estimate under the centre and corners. Off settlement land is zero.
        probe = np.concatenate((pts, a[:, None, :2]), 1)
        q = ((probe - (g.c, g.f))//PIX).astype(int)
        score = guess[q[..., 1], q[..., 0]].mean(1)
        land = built[q[..., 1], q[..., 0]].mean(1)
        bare = open_ground[q[..., 1], q[..., 0]].mean(1)
        walls = geom.polygons(pts)
        hit = np.unique(solid.query(walls, predicate='intersects')[0])
        ok = (land >= .6) & (bare < .35) & (score > .5*density)
        ok[hit] = False
        ok &= geom.contains(border, walls)
        order = np.flatnonzero(ok)[np.argsort(-(score[ok]+rng.normal(0, .04, ok.sum())), kind='stable')]
        area = a[order, 2]*a[order, 3]
        budget = (want[b]-have[b])*PIX*PIX
        take = order[np.cumsum(area)-area/2 <= budget]
        stats['blocks'] += 1
        for k in take:
            col, row = q[k, 4]
            kept.append((pts[k], a[k], rgb[:, row, col]))
    out = [record(*k) for k in kept]
    stats['volumes'] = len(out)
    report = None
    if blind:
        added = roofed(tile, geom.polygons([k[0] for k in kept])) if kept else np.zeros_like(truth)
        inner = np.zeros_like(built)
        inner[PAD:-PAD, PAD:-PAD] = True
        good = hectares((complete(built, truth) & inner).astype('f4')) > .55
        number = np.zeros(good.shape)
        real = np.zeros(good.shape)
        for q, m in ((number, np.array([k[1][:2] for k in kept]).reshape(-1, 2)),
                     (real, geom.get_coordinates(geom.centroid(surveyed(tile)[0])))):
            i, j = ((m[:, 1]-g.f)//(PIX*HA)).astype(int), ((m[:, 0]-g.c)//(PIX*HA)).astype(int)
            ok = (i >= 0) & (j >= 0) & (i < good.shape[0]) & (j < good.shape[1])
            np.add.at(q, (i[ok], j[ok]), 1)
        report = np.c_[hectares(truth)[good], hectares(guess)[good], hectares(added)[good], real[good], number[good],
                       hectares(box(built.astype('f4'), 51))[good]]
    return tile, out, stats, report


def cottage(ring, code, shape):
    """Assume that anything as narrow as a farmhouse has one floor and a pitched roof.

    The satellite heights behind the mapped mixes run high on small roofs and
    would turn such houses into slim towers. Blocks of flats are deeper.
    """
    a, b = sorted(math.dist(ring[k], ring[k+1])/64 for k in (0, 1))
    if a > ONE_FLOOR:
        return code, shape
    if code > 11:
        code = 8 + round(.35*a)
    return code, shape or (2 if a*b > 78 else 1)


def record(pts, a, colour):
    """World slot and packed volume. Byte 3 separates estimates from mapped outlines."""
    head, code = int(a[4]), int(a[5])
    kind, roof, shape = head >> 4 & 7, head >> 8 & 15, head >> 13 & 3
    # Nothing here can confirm a school, a shop or a tower.
    kind = {1: 0, 3: 0, 4: 0}.get(kind, kind)
    code = min(max(code, 7), 31)
    if a[2]*a[3] >= 65:
        roof = int(classes(colour.reshape(3, 1), np.full(1, 5))[0]) or roof
    if shape == 3:
        shape = 1
    cx, cz = a[:2]
    tx, tz = math.floor(cx/500), math.floor(cz/500)
    q = np.rint((pts - (tx*500-250, tz*500-250))*64).astype(int)
    if kind in (0, 2):
        code, shape = cottage(q, code, shape)
    header = 4 | kind << 4 | roof << 8 | 1 << 12 | shape << 13 | 1 << 15
    return (tx, tz), struct.pack('<HBB8H', header, code, 1, *q.ravel().tolist())


def clear_kilju(extra):
    """Leave the bend of stream w205783845 and the sloping bank open.

    Only generated footprints. See docs/NORTH_PHOTOS.md#kilju.
    """
    channel = geom.box(206953, -379025, 206974, -379000)
    for (tx, tz), item in extra:
        if (tx, tz) == (413, -759) and item[3] == 1 and item[0] & 15 == 4:
            corners = np.frombuffer(item, '<u2', 8, 4).reshape(4, 2)
            points = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            if channel.intersects(geom.Polygon(points)):
                continue
        yield (tx, tz), item


def library(got):
    looks = [(k, v) for *_, mixes in got for k, v in mixes]
    return np.array([k for k, _ in looks]), [v for _, v in looks]


def check(got, jobs, scale, test=.2):
    """Hide the buildings of whole cells and compare the generated hectares."""
    draw = {s[0]: int(hashlib.sha256(repr(s[0]).encode()).hexdigest()[:8], 16) / 2**32 for s in got}
    seen = [s for s in got if draw[s[0]] >= test]
    m = fit(np.concatenate([s[1] for s in seen]), np.concatenate([s[2] for s in seen]))
    with workers(jobs, scale, m, library(seen)) as pool:
        jobs_ = [(s[0], True) for s in got if draw[s[0]] < test]
        rows_ = [r for *_, r in pool.map(generate, jobs_) if r is not None]
    print(len(jobs_), 'hidden cells', flush=True)
    r = np.concatenate(rows_)
    result = {}
    town = r[:, 5]
    for name, m in {'all': town >= 0, 'city': town > .75, 'town': (town > .4) & (town <= .75), 'village': town <= .4}.items():
        q = r[m]
        result[name] = dict(hectares=int(m.sum()), mappedCover=q[:, 0].mean(), predictedCover=q[:, 1].mean(),
                            placedCover=q[:, 2].mean(), mappedCount=q[:, 3].mean(), placedCount=q[:, 4].mean(),
                            coverError=np.median(abs(q[:, 2]-q[:, 0])), correlation=np.corrcoef(q[:, 0], q[:, 1])[0, 1])
        result[name] = {k: round(float(v), 3) for k, v in result[name].items()}
        print(name, result[name], flush=True)
    return result


def clear_eojeok(extra):
    """The four blocks on both sides of the lane at Eojeok.

    Leave mapped houses in place. See docs/NORTH_PHOTOS.md#eojeok.
    """
    lots = geom.Polygon([(-216146.16, -294520.80),
                         (-216072.09, -294578.67),
                         (-216036.38, -294532.97),
                         (-216110.45, -294475.09)])
    for (tx, tz), item in extra:
        if tx == -433 and tz in (-589, -590) and item[3] == 1 and item[0] & 15 == 4:
            corners = np.frombuffer(item, '<u2', 8, 4).reshape(4, 2)
            points = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            if lots.intersects(geom.Polygon(points)):
                continue
        yield (tx, tz), item


def clear_hoeryong(extra):
    """The row of eateries on the north side of w199577919.

    Keep mapped buildings, including w132158491 at the eastern end.
    See docs/NORTH_PHOTOS.md#hoeryong-food.
    """
    strip = geom.box(-132, -27, 118, -14)
    heading = np.deg2rad(51.83634)
    c, s = np.cos(heading), np.sin(heading)
    axes = np.array([[c, -s], [s, c]])
    for (tx, tz), item in extra:
        if (tx, tz) == (491, -1080) and item[3] == 1 and item[0] & 15 == 4:
            corners = np.frombuffer(item, '<u2', 8, 4).reshape(4, 2)
            points = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            local = (points - (245516.23, -539600.61)) @ axes
            if strip.intersects(geom.Polygon(local)):
                continue
        yield (tx, tz), item


def clear_chongjin_tram(extra):
    """The two tracks run outside AH6. The road gap misses one or both.

    Keep the mapped outlines. Only generated rectangles on the path
    of the car and its mirrors are excluded. Allow for track rounding
    and the difference between the axle line and a tight bend.
    """
    data = (NORTH / 'transit.bin').read_bytes()
    routes = json.loads(zlib.decompress(data, -15))
    route = next(t for t in routes if t['city'] == '청진시')
    points = np.asarray(route['path']).reshape(-1, 2) / 10
    corridor = geom.LineString(points).buffer(2.34)
    geom.prepare(corridor)
    for (tx, tz), record in extra:
        if 480 <= tx <= 488 and -933 <= tz <= -922 and record[3] == 1 and record[0] & 15 == 4:
            corners = np.frombuffer(record, '<u2', 8, 4).reshape(4, 2)
            footprint = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            if corridor.intersects(geom.Polygon(footprint)):
                continue
        yield (tx, tz), record


def clear_tanchon_platform(extra):
    """Keep the apron of Tanchon Chongnyon clear of estimated houses.

    Between the station wall (w1025520335) and track w180303150.
    The apron ends are estimates from the platform photograph.
    """
    apron = geom.Polygon([(170031.32, -320401.47), (170108.57, -320390.67),
                          (170106.35, -320374.77), (170029.01, -320384.88)])
    for (tx, tz), record in extra:
        if (tx, tz) == (340, -641) and record[3] == 1 and record[0] & 15 == 4:
            corners = np.frombuffer(record, '<u2', 8, 4).reshape(4, 2)
            points = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            if apron.intersects(geom.Polygon(points)):
                continue
        yield (tx, tz), record


def clear_musan_service_centre(extra):
    """Reserve the forecourt and two wings of the service centre.

    Estimated site on the north side of w199781702, west of
    w203932052. Preserve mapped buildings and the nearest rear row.
    """
    apron = geom.Polygon([(197388.93, -517381.88), (197447.45, -517321.62),
                          (197383.60, -517259.62), (197325.08, -517319.88)])
    for (tx, tz), record in extra:
        if (tx, tz) == (394, -1035) and record[3] == 1 and record[0] & 15 == 4:
            corners = np.frombuffer(record, '<u2', 8, 4).reshape(4, 2)
            points = corners / 64 + (tx * 500 - 250, tz * 500 - 250)
            if apron.intersects(geom.Polygon(points)):
                continue
        yield (tx, tz), record


def merge(tile, extra):
    """Mapped records byte for byte, followed by the current estimates."""
    if tile == (12, -24):
        extra = clear_kilju(extra)
    if tile == (15, -34):
        extra = clear_hoeryong(extra)
    if tile in ((15, -30), (15, -29)):
        extra = clear_chongjin_tram(extra)
    if tile == (10, -21):
        extra = clear_tanchon_platform(extra)
    if tile == (-14, -19):
        extra = clear_eojeok(extra)
    raw = mapped.get(tile)
    slot = defaultdict(list)
    if raw:
        for i, o, n in slots(raw):
            for _ in range(n):
                size = 4 + 4*(raw[o] & 15)
                if raw[o+3] == 0:
                    slot[i].append(raw[o:o+size])
                o += size
    if tile == (12, -33):
        extra = clear_musan_service_centre(extra)
    for (tx, tz), buf in extra:
        slot[(tz & 31)*32 + (tx & 31)].append(buf)
    if tile == (-2, -2):
        # Preserve the fitted houses on every rebuild, with the same
        # estimate bit as the generated rows. Mapped outlines win.
        from rimhan import add_rows
        add_rows(slot)
    body, offsets = bytearray(), [4104]
    if tile == (-8, -15):
        from sinanju import clear_station
        clear_station(slot)
    for i in range(1024):
        if slot.get(i):
            body.extend(struct.pack('<H', len(slot[i])) + b''.join(slot[i]))
        offsets.append(4104+len(body))
    return tile, struct.pack('<4s1025I', b'SKRB', *offsets) + bytes(body), max(map(len, slot.values()), default=0)


def packed(job):
    tile, raw = job
    return tile, encode('m', zlib.compress(raw, 9, wbits=-15))


def publish(layer):
    """Replace building cells inside their pages. Other layers keep their bytes."""
    a = index
    pages, fresh, seen = [], [], set()
    for name, *entries in a['pages']:
        data = (NORTH / f'p_{name}.bin').read_bytes()
        out, items, start = bytearray(), [], 0
        for i in range(0, len(entries), 4):
            k, x, z, end = entries[i:i+4]
            blob = data[start:end]
            start = end
            if k == 3 and (x, z) in layer:
                blob = layer[x, z]
                seen.add((x, z))
            out.extend(blob)
            items.extend((k, x, z, len(out)))
        pages.append((items, bytes(out)))
    # A settled cell without a single mapped building gets its own page.
    items, out = [], bytearray()
    for x, z in sorted(set(layer)-seen):
        out.extend(layer[x, z])
        items.extend((3, x, z, len(out)))
    if items:
        pages.append((items, bytes(out)))
    for items, data in pages:
        name = hashlib.sha256(data).hexdigest()[:16]
        (NORTH / f'p_{name}.bin').write_bytes(data)
        fresh.append([name, *items])
    active = {f'p_{e[0]}.bin' for e in fresh}
    for f in NORTH.glob('p_' + '[0-9a-f]'*16 + '.bin'):
        if f.name not in active:
            f.unlink()
    a['pages'] = fresh
    a['tiles']['m'] = [v for t in sorted((e[i+1], e[i+2]) for e in fresh for i in range(1, len(e), 4) if e[i] == 3) for v in t]
    (NORTH / 'atlas.bin').write_bytes(zlib.compress(json.dumps(a, separators=(',', ':'), ensure_ascii=False).encode(), 9, wbits=-15))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--preview', type=Path, help='store the volumes here and leave public/north alone')
    args = parser.parse_args()
    os.environ['OMP_NUM_THREADS'] = '1'
    load()
    tiles = sorted(heights)
    with ProcessPoolExecutor(args.jobs) as pool:
        scale = exposure(tiles, pool)
        got = [s for s in pool.map(sample, [(t, scale) for t in tiles], chunksize=4) if s]
    print(len(got), 'cells with complete mapping,', sum(len(s[2]) for s in got), 'pixels', flush=True)
    if args.check:
        Path('infill-check.json').write_text(json.dumps(check(got, args.jobs, scale), indent=1)+'\n')
        return
    model = fit(np.concatenate([s[1] for s in got]), np.concatenate([s[2] for s in got]))
    extra, stats = defaultdict(list), Counter()
    with workers(args.jobs, scale, model, library(got)) as pool:
        for tile, out, n, _ in pool.map(generate, [(t, False) for t in tiles]):
            stats.update(n)
            for key, buf in out:
                extra[key[0] >> 5, key[1] >> 5].append((key, buf))
        print(stats, flush=True)
        if args.preview:
            args.preview.write_bytes(pickle.dumps(dict(extra)))
            return
        raws, most = {}, 0
        for t in sorted(set(mapped) | set(extra)):
            _, raw, n = merge(t, extra.get(t, ()))
            raws[t], most = raw, max(most, n)
        layer = dict(pool.map(packed, [(t, r) for t, r in raws.items() if r != mapped.get(t)]))
    publish(layer)
    print(len(layer), 'cells rebuilt, at most', most, 'volumes in 500 m')


if __name__ == '__main__':
    main()
