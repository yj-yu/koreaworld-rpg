#!/usr/bin/env python3
"""Fit the approaches of the four-arm and three-arm roundabouts in Sejong.

Use local files only. From the project root, with Python 3.11+, NumPy, SciPy and Pillow,
run python3 scripts/bake-sejong-grade.py --dem PATH [--check].
PATH is the unmodified AWS Terrain Tiles Terrarium image at 14/13986/6405.
Add --three NORTH SOUTH with images 14/13985/6405 and 14/13985/6406 to include
the western three-arm site. Without that option the two western pads are left alone.
The eastern connecting road shares the four-arm pads and the same DEM tile.
The processed NGII survey is read from a local commit or --survey-tile 7_29.jsonl.gz.
See docs/ASSETS.md for attribution. Only the fitted 10 m terrain cells belong in the atlas.
"""
import argparse
import gzip
import hashlib
from io import BytesIO
import json
import math
import os
from pathlib import Path
import struct
import subprocess
import zlib

for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "1"

import numpy as np
from PIL import Image
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree

SURVEY = "657649b55caa501460f009686f20dc0753d8617b"
CENTER = np.array([30388.61, 119066.30])
X, Z = np.meshgrid(np.arange(30170, 30741, 10), np.arange(118430, 119211, 10))
GRID = np.column_stack((X.ravel(), Z.ravel()))
EX, EZ = np.meshgrid(np.arange(30610, 31191, 10), np.arange(118480, 119211, 10))
EAST_GRID = np.column_stack((EX.ravel(), EZ.ravel()))
WEST = np.array([28375.89, 119254.72])
WX, WZ = np.meshgrid(np.arange(28170, 29031, 10), np.arange(118680, 119751, 10))
WEST_GRID = np.column_stack((WX.ravel(), WZ.ravel()))
ATLAS = Path("public/data/korea-atlas.json")


def checked(data, expected, name):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Unexpected {name}. Check source and local coverage before rebaking.")
    return data


def survey(tile, center=CENTER, reach=780):
    # NGII HD road map, processed survey collected on 2026-12-13. Coordinates are delta cm.
    data = tile.read_bytes() if tile else subprocess.check_output(
        ["git", "--no-lazy-fetch", "show", SURVEY + ":survey-3d/tiles/7_29.jsonl.gz"])
    checked(data, "ba3195f709d9c4f84da0d97680e714c84403a9922e771afa5a6b1d1105dfb6e2", "survey tile")
    points = {"A2": [], "B2": []}
    x, z = center
    for line in gzip.decompress(data).splitlines():
        layer, _, box, flags, _, paths = json.loads(line)
        if flags or layer not in points:
            continue
        x0, z0, x1, z1 = np.array(box) / 100
        if max(x0-x, z0-z, x-x1, z-z1) > reach:
            continue
        for path in paths:
            if len(path) > 3:
                points[layer].append(np.cumsum(np.reshape(path, (-1, 3)), axis=0) / 100)
    return np.vstack(points["A2"]), np.vstack(points["B2"])


def terrain(path, grid=GRID, south=None):
    # Same decimeter texels and pixel centers as sampleH16 in korea-stream.js.
    sources = {(13986, 6405): (path, "733d7435fc2a74d6e48e2eaf9f42a0054bf9351af66e93fd66f413c697ddf84a")}
    if south:
        sources = {
            (13985, 6405): (path, "4d7ddd33c4cf4413ed477a836d5f0cf6c95d0871420ba0360939186ec944ee8d"),
            (13985, 6406): (south, "1f65f92e8573f6b12d548e19a7a5fd360642f2935b1ace976a45252a3540fb21")
        }
    tiles = {}
    for key, (file, expected) in sources.items():
        data = checked(file.read_bytes(), expected, f"DEM {key}")
        rgb = np.array(Image.open(BytesIO(data)).convert("RGB"), dtype=float)
        tiles[key] = np.floor(((rgb[:, :, 0]-128)*256 + rgb[:, :, 1] + rgb[:, :, 2]/256)*10 + .5) / 10
    heights = []
    for x, z in grid:
        lat, lon = math.radians(37.5665 - z/110950), 126.978 + x/88237.38064104556
        tx, tz = (lon+180)/360*16384, (1-math.asinh(math.tan(lat))/math.pi)*8192
        pixels = tiles[math.floor(tx), math.floor(tz)]
        u, v = [min(255, max(0, (t % 1)*256 - .5)) for t in (tx, tz)]
        h = sum(pixels[min(255, int(v)+j), min(255, int(u)+i)] * abs(1-i-u%1) * abs(1-j-v%1)
                for i in (0, 1) for j in (0, 1))
        heights.append(round(h, 1))
    return np.array(heights)


def centerlines(west=False):
    # Regional pack slots used to fit the ground roads or protect a crossing.
    packed = Path("public/korea/r_1_7.bin").read_bytes()
    buf = zlib.decompress(packed, -15)
    result = {}
    slots = [(60, 237, [0, 4, 5]), (61, 237, [0, 1, 2, 3, 4, 5, 6, 7, 8, 11]),
             (60, 238, [1, 3]), (61, 238, [0, 1, 2, 4, 5, 6, 9, 10]),
             (62, 237, [5, 6]), (62, 238, [1])]
    if west:
        slots = [(56, 237, [0]), (56, 238, [0, 1, 2]), (57, 237, [0, 3, 4, 5, 6]),
                 (57, 238, range(8)), (57, 239, [0, 2])]
    for tx, tz, ids in slots:
        slot = (tz-224)*32 + tx-32
        start, end = struct.unpack_from("<II", buf, 4 + 4*slot)
        cursor = start + 2
        for index in range(struct.unpack_from("<H", buf, start)[0]):
            _, flags, _, size = struct.unpack_from("<BBHH", buf, cursor)
            cursor += 6
            if index in ids:
                # Marked bridges constrain the boundary only. Keep their original ground.
                bridge = (tx, tz) == (57, 237) and index in (3, 4)
                under = tx == 62 or ((tx, tz) == (61, 238) and index in (9, 10))
                if flags != (33 if bridge else 64 if under else 0):
                    raise ValueError("Road flags changed. Check bridge and tunnel clearance.")
                pts = np.frombuffer(buf, "<i2", 2*size, cursor).reshape(-1, 2) / 10
                pts += [tx*500+250, tz*500+250]
                samples = [np.linspace(a, b, math.ceil(math.dist(a, b)/2)+1) for a, b in zip(pts, pts[1:])]
                result[tx, tz, index] = np.vstack(samples)
            cursor += size*4
        if cursor != end:
            raise ValueError("Unexpected regional road format")
    return result


def clip(t):
    return np.clip(t, 0, 1)


def smoothness(distance, shape=X.shape):
    # Penalize abrupt slopes and changes in slope, more strongly on road corridors.
    size = len(distance)
    basis = sparse.eye(size, format="csr")
    idx = np.arange(size).reshape(shape)
    costs = []
    triples = [(idx[:, 2:], idx[:, 1:-1], idx[:, :-2]), (idx[2:], idx[1:-1], idx[:-2]),
               (idx[2:, 2:], idx[1:-1, 1:-1], idx[:-2, :-2]), (idx[2:, :-2], idx[1:-1, 1:-1], idx[:-2, 2:])]
    for step, triple in enumerate(triples):
        i, j, k = (m.ravel() for m in triple)
        bend, slope = basis[i] - 2*basis[j] + basis[k], basis[i] - basis[j]
        road = clip((26-distance[j])/14)
        weight = .25 if step >= 2 else 1
        costs.append(bend.T @ sparse.diags((4+25*road)*weight) @ bend)
        costs.append(slope.T @ sparse.diags((.24+2.1*road)*weight) @ slope)
    return sum(costs)


def fit(raw, a2, roads):
    def distance(*ids):
        return cKDTree(np.vstack([roads[i] for i in ids])).query(GRID)[0]

    north = distance((60,237,4), (60,238,1))
    west = distance((60,237,5))
    main = distance((60,237,0), (61,237,1))
    east = distance((60,238,3), (61,238,1))
    outer = distance((61,237,2), (61,238,2), (61,237,8))
    diagonal = distance((61,237,0), (61,238,0))
    top = distance((61,237,7))
    spine = np.minimum.reduce([north, west, main, east])
    road = np.minimum.reduce([spine, diagonal, outer, top, distance((61,237,6))])

    # West bridge landing, eastern hillside, southern limit of this DEM tile stay fixed.
    x, z = (GRID-CENTER).T
    area = (x > -156) & (x < 330) & (z > -600) & (z < 142)
    area &= ((x < 175) | (z > -553)) & ((x < 209) | (z > -445))
    area &= ((x < 269) | (z < 115)) & ((x > 144) | (z < 98))
    area &= ((x < 301) | (z < 72)) & ((x < 315) | (z < -295))
    area &= (np.hypot(x+167, z+486) >= 19) & ~((x > 306) & (abs(z+124) < 25))

    # A2 relative heights. The 5.8 m local offset preserves the existing 28 m center.
    # B2 is withheld. All inferred offsets, tie grades, weights and cut limits are estimates.
    d, idx = cKDTree(a2[:, :2]).query(GRID, k=15)
    obs = np.median(a2[idx, 2], axis=1) - 5.8
    radius = np.hypot(x, z)
    anchor = clip((118-x)/90) * clip((38-spine)/21) * clip((36-d[:, 0])/18) * clip((x+135)/45) * clip((52-z)/29)
    anchor = np.maximum(anchor, clip((36-radius)/15)) * clip((z+588)/38)
    anchor *= 1-clip((x-22)/21)*clip((36-abs(z+134))/15)
    obs += (28 + .015*x + .004*z - obs)*clip((40-radius)/23)
    stay = .006 + .008*clip((x-80)/100)
    pull = anchor*11
    target = stay*raw + pull*obs

    def tie(support, height, weight):
        pull[:] += support*weight
        target[:] += support*weight*height

    # Estimated transitions back to the fixed game terrain, in meters relative to CENTER.
    # West and north meet the existing bridge approach and the uphill parallel street.
    tie(clip((-x-72)/29)*clip((155+x)/20)*clip((35-main)/16), 25.1-.029*(x+91), 8)
    tie(clip((x-86)/25)*clip((204-x)/28)*clip((27-top)/17), 25.9+.002*(x-96), 6)
    # Two east links and the north-south road between the neighboring junctions.
    tie(clip((x-20)/17)*clip((264-x)/20)*clip((23-abs(z+135-.044*(x-18)))/13), 27.61+.078*(x-24), 42)
    tie(clip((x-52)/24)*clip((242-x)/30)*clip((24-east)/12), 29.0+.053*(x-65), 13)
    tie(clip((z+395)/35)*clip((-z-131)/24)*clip((28-outer)/16), 45.5+.0735*(z+144), 22)
    tie(clip((z+119)/40)*clip((63-z)/26)*clip((28-outer)/16), 45.8-.037*(z+125), 10)
    tie(clip((31-np.hypot(x-270.88,z+125.05))/12), 45.85+.030*(x-271)-.004*(z+125), 57)
    tie(clip((28-np.hypot(x-246.16,z-71.26))/12), 38.55+.016*(x-246)-.022*(z-71), 32)
    tie(clip((x-267)/20)*clip((329-x)/12)*clip((23-diagonal)/15)*clip((-z-324)/21),
        30.0-.075*(z+354)+.018*(x-286), 15)

    system = sparse.diags(stay+pull) + smoothness(road)
    h = raw.copy()
    h[area] = spsolve(system[area][:, area], target[area] - system[area][:, ~area] @ raw[~area])
    # Fix the edge before fitting the eastern road separately.
    ramp = (x > 297) & (abs(z+124) < 21)
    h[ramp] = np.maximum(h[ramp], raw[ramp])
    return np.round(h, 1), area


def limit_grades(system, target, raw, area, roads):
    # Rows project the gradient of each 10 m land triangle onto the local road
    # direction. Include shoulders and both wheel paths, even on a diagonal.
    idx = np.arange(len(raw)).reshape(EX.shape)
    basis = sparse.eye(len(raw), format="csr")
    rows = []
    for key in [(61, 237, i) for i in (3, 4, 5, 8)] + [(61, 238, 4), (61, 238, 5)]:
        line = roads[key]
        tree = cKDTree(line)
        dx, dz = np.gradient(line, axis=0).T
        length = np.hypot(dx, dz) + 1e-9
        for sign in (1, -1):
            corners = idx[:-1, :-1] if sign == 1 else idx[1:, 1:]
            i = corners.ravel()
            d, j = tree.query(EAST_GRID[i] + sign * 10/3)
            near = d < 15.1
            i, j = i[near], j[near]
            gx = (basis[i+sign] - basis[i]).multiply((dx[j]/length[j])[:, None])
            gz = (basis[i+sign*EX.shape[1]] - basis[i]).multiply((dz[j]/length[j])[:, None])
            rows.append(gx + gz)

    # The 7.8% slope is a soft target. Increase its penalty in four passes.
    # Fixed terrain at the far junctions takes precedence over this estimate.
    slopes = sparse.vstack(rows).tocsr()
    fixed = slopes[:, ~area] @ raw[~area]
    free = slopes[:, area]
    matrix = system[area][:, area]
    rhs = target[area] - system[area][:, ~area] @ raw[~area]
    y = spsolve(matrix, rhs)
    for weight in (525, 1050, 2100, 4200):
        for _ in range(5):
            grades = free @ y + fixed
            high = abs(grades) > .78
            g = free[high]
            r = np.sign(grades[high])*.78 - fixed[high]
            step = spsolve(matrix + weight*(g.T @ g), rhs + weight*(g.T @ r))
            y = .8*step + .2*y
    result = raw.copy()
    result[area] = y
    return np.round(result, 1)


def fit_east(raw, a2, roads, prior, prior_area):
    # Keep the four-arm approaches and both connecting circles. Only two cells
    # on the far side of the eastern circle need a new tie to the hillside.
    x, z = EAST_GRID.T
    shared = prior_area & np.all((GRID >= EAST_GRID[0]) & (GRID <= EAST_GRID[-1]), axis=1)
    i, j = ((GRID[shared] - EAST_GRID[0]) // 10).T
    original = j*EX.shape[1] + i
    owned = np.zeros(len(raw), dtype=bool)
    owned[original] = True
    raw[original] = prior[shared]

    def distance(*ids):
        return cKDTree(np.vstack([roads[i] for i in ids])).query(EAST_GRID)[0]

    main = distance((61, 237, 8))
    west = distance((61, 237, 5))
    across = distance((61, 237, 3))
    side = distance((61, 237, 4))
    spur = distance((61, 238, 5))
    outer = distance((61, 238, 4))
    link = distance((61, 238, 6))
    outside = distance((61, 237, 11), (61, 237, 0))
    road = np.minimum.reduce([main, west, across, side, spur, outer, link])

    # Stop at the existing junctions and carry the cut across the adjoining lots.
    area = (road < 112) & (x >= 30690) & (x < 30980) & (z >= 118710) & (z < 119050)
    area &= (outside > 18) & (outer > 22)
    area &= ((x < 30920) | (z < 118970)) & ((x < 30950) | (z < 118930)) & ((x < 30960) | (z < 118910))
    area |= (x >= 30780) & (x <= 30860) & (z >= 119010) & (z <= 119140)
    area |= (x >= 30920) & (x <= 30960) & (z > 118910) & (z <= 118970)
    area &= link > 21
    area |= (x >= 30840) & (x <= 30930) & (z >= 118970) & (z <= 119070) & (outer > 22)
    area &= ~owned | ((x == 30690) & (z >= 118930) & (z <= 118940))
    under = distance((61, 238, 9), (61, 238, 10), (62, 237, 5), (62, 237, 6), (62, 238, 1))
    if np.min(under[area]) < 60 or np.sum(owned & area) != 2:
        raise ValueError("Recheck underpass clearance and the eastern tie")

    # This road has a different local tie from the four-arm center. The existing
    # ends are 45.9 and 57.1 m, near A2 levels of 38.2 and 49.1 m respectively.
    d, idx = cKDTree(a2[:, :2]).query(EAST_GRID, k=15)
    obs = np.median(a2[idx, 2], axis=1) + 7.7
    anchor = clip((39-main)/19)*clip((34-d[:, 0])/16)*clip((30979-x)/32)
    stay = .002 + .022*clip((road-16)/48)
    pull = anchor*30*(1+6*clip((30725-x)/22))
    target = stay*raw + pull*obs

    def tie(support, height, weight):
        pull[:] += support*weight
        target[:] += support*weight*height

    # Game roads locate the side streets. Their slopes back to the existing
    # ground and the terrace between them are estimates, outside A2 coverage.
    dx, dz = x-30874.7, z-118880.3
    tie(clip((30-west)/16)*clip((z-118944)/20), 48.38+.052*(z-118932)+.28*(x-30752)*clip((z-118977)/48), 23)
    tie(clip((29-across)/16)*clip((dz-12)/24), 52.10+.018*(dx+dz)+.08*(dz-dx)*clip((dz-26)/36), 23)
    tie(clip((25-side)/14)*clip((30930-x)/14), 54.6+.053*(30936-x), 28)
    tie(clip((25-spur)/14)*clip((z-118990)/18), 58.5+.03*(z-118990), 15)
    tie(clip((30-outer)/19)*clip((x-30775)/20)*clip((30889-x)/20)*clip((z-119025)/34),
        61.3+.028*(x-30825)-.12*(z-119086), 20)
    tie(clip((x-30850)/28)*clip((30938-x)/20)*clip((119025-z)/13)*clip((z-118948)/28),
        61.1+.065*(z-118985), 12)
    system = sparse.diags(stay+pull) + smoothness(road, EX.shape)
    h = limit_grades(system, target, raw, area, roads)
    prior[shared] = h[original]
    return h, area & ~owned


def ground_levels(h, sample, grid, width):
    # Land triangles have the diagonal from the NE corner to the SW corner.
    u, v = ((sample[:, :2] - grid[0]) / 10).T
    i = u.astype(int) + v.astype(int)*width
    j = i + width
    u, v = u % 1, v % 1
    return np.where(u+v <= 1, h[i]+(h[i+1]-h[i])*u+(h[j]-h[i])*v,
                    h[j+1]+(h[j]-h[j+1])*(1-u)+(h[i+1]-h[j+1])*(1-v))


def verify_east(h, roads, points, layer):
    near = cKDTree(roads[61, 237, 8]).query(points[:, :2])[0] < 8
    sample = points[near & (points[:, 0] > 30692) & (points[:, 0] < 30966)]
    residual = abs(ground_levels(h, sample, EAST_GRID, EX.shape[1]) - (sample[:, 2] + 7.7))
    if len(sample) < 500 or residual.mean() > .09 or residual.max() > .55:
        raise ValueError(f"Recheck {layer} alignment east of the connecting circle")
    print(f"{layer} east: {len(residual)} points, mean absolute residual {residual.mean():.3f} m")


def fit_three(raw, a2, roads):
    def distance(*ids):
        return cKDTree(np.vstack([roads[i] for i in ids])).query(WEST_GRID)[0]

    x, z = (WEST_GRID-WEST).T
    # The main road runs SW to NE. The southeast arm crosses two streets before it reaches the avenue.
    main = distance((56, 238, 1), (57, 237, 6))
    spur = distance((56, 238, 2), (57, 238, 2))
    avenue = distance((57, 238, 0), (57, 239, 0))
    side = distance((57, 238, 1), (57, 239, 2))
    across = distance((57, 238, 3))
    northwest = distance((57, 238, 4))
    northeast = distance((57, 238, 5))
    outside = distance((57, 238, 6))
    turn = distance((57, 238, 7))
    water = distance((56, 238, 0), (56, 237, 0), (57, 237, 0))
    bridge = distance((57, 237, 3), (57, 237, 4), (57, 237, 5))
    road = np.minimum.reduce([main, spur, avenue, side, across, northwest, northeast, outside, turn])

    # Preserve the bridge and the riverbank. Fit side roads back to existing terrain.
    area = (x > -139) & (z < 392) & (x < 596) & (z > -535)
    area &= (x+.72*z > np.where(z < -205, -123, -75)) & (x+.54*z < 574) & (x-.98*z < 947) & (bridge > 25)
    area &= ((z < .77*x+109) | (main < 50) | ((x > 130) & (x < 313)))
    area &= ((x < 500) | (z > 30) | (z < -39)) & ((z > -318) | (main < 115))
    area &= ((x < 400) | (z > -285)) & ((x < 320) | (z < 310)) & ((x > -10) | (z < 190))
    # Include the building lots straddling the edges of these corridors.
    area |= (x > 225) & (x < 520) & (z < -220) & (z > -432)
    area |= (x > 76) & (x < 265) & (z > 165) & (z < 342)
    area |= (outside < 56) & (x < 481) & (z < 253)
    area &= (water > 18) & ((road < 128) | ((x > 260) & (z < -218))) & ((x < 522) | (z < -150)) & ((x < 557) | (z < -213))
    # Keep the local tie from Sejong, 5.8 m below the survey.
    d, nearest = cKDTree(a2[:, :2]).query(WEST_GRID, k=13)
    obs = np.median(a2[nearest, 2], axis=1)-5.8
    radius = np.hypot(x, z)
    anchor = clip((36-main)/17)*clip((37-d[:, 0])/20)*clip((175-z)/32)*clip((z+473)/32)
    anchor = np.maximum(anchor, clip((46-radius)/14))
    stay = .002+.012*clip((road-15)/25)+.015*clip((x-425)/42)
    pull = anchor*16
    target = stay*raw + pull*obs

    def tie(support, height, weight):
        pull[:] += support*weight
        target[:] += support*weight*height

    # A2 covers the roundabout, the main road and the first 35 m southeast.
    # Interpolate the rest of the southeast approach and fit the east junctions
    # back to game terrain. Stations and section levels below are estimates.
    s = .781*x + .625*z
    east = 150 + ((z-150)-.54*(x-320))/(1+.54**2)
    tie(clip((s-21)/19)*clip((370-s)/25)*clip((32-spur)/16), 23.4+.041*(s-35), 22)
    # Cross-block connectors between the measured main route and the eastern road.
    tie(clip((27-across)/15), 29.0-.013*(z-107), 14)
    tie(clip((29-northwest)/16)*clip((x-141)/29), 22.2+.069*(x-146), 14)
    tie(clip((29-northeast)/16)*clip((x-239)/31), 22.8+.063*(x-240), 14)
    tie(clip((31-side)/19)*clip((364-z)/44), 33.0+.011*np.abs(z-172), 10)
    tie(clip((34-avenue)/19)*clip((z+285)/50)*clip((382-z)/45),
        np.interp(east, [-285, -131, 9, 150, 224, 369], [32.8, 37.8, 39.1, 40.8, 36.7, 40.4]), 30)
    tie(clip((25-outside)/12)*clip((x-311)/14)*clip((474-x)/25), 41.1+.079*(x-321)+.024*(z-151), 340)
    tie(clip((28-turn)/17)*clip((532-x)/25), 37.8+.003*(x-475), 13)
    tie(clip((29-main)/15)*clip((-z-438)/29)*clip((530+z)/16), 22.5-.070*(z+449), 32)

    # Extend the grade through the large building lots between the roads.
    tie(clip((x-305)/50)*clip((508-x)/58)*clip((z+433)/44)*clip((-z-208)/58)*clip((main-15)/22),
        27.5+.044*(x-331)+.014*(z+340), 3)
    tie(clip((x-79)/29)*clip((174-x)/24)*clip((z-246)/38)*clip((341-z)/19),
        30.6+.051*(x-116)-.005*(z-300), 5)
    system = sparse.diags(stay+pull) + smoothness(road, WX.shape)
    h = raw.copy()
    h[area] = spsolve(system[area][:, area], target[area] - system[area][:, ~area] @ raw[~area])
    return np.round(h, 1), area


def verify_three(h, roads, points, layer):
    line = np.vstack([roads[56, 238, 1], roads[57, 237, 6]])
    near = cKDTree(line).query(points[:, :2])[0] < 8
    dz = points[:, 1] - WEST[1]
    section = near & (dz > -440) & (dz < 130)
    circle = np.linalg.norm(points[:, :2] - WEST, axis=1) < 40
    for name, keep in [("main", section), ("circle", circle)]:
        sample = points[keep]
        ground = ground_levels(h, sample, WEST_GRID, WX.shape[1])
        errors = abs(ground - (sample[:, 2] - 5.8))
        if len(sample) < (600 if name == "main" else 150) or errors.mean() > .12 or errors.max() > .4:
            raise ValueError(f"Recheck {layer} alignment on the western {name}")
        print(f"{layer} west {name}: {len(errors)} points, mean absolute residual {errors.mean():.3f} m")


def verify_north(h, roads, points, layer):
    line = np.vstack([roads[60, 237, 4], roads[60, 238, 1]])
    north = CENTER[1] - points[:, 1]
    near = cKDTree(line).query(points[:, :2])[0] < 8
    sample = points[near & (north > 10) & (north < 519)]
    u, v = ((sample[:, :2] - GRID[0]) / 10).T
    i = u.astype(int) + v.astype(int)*X.shape[1]
    j = i + X.shape[1]
    u, v = u % 1, v % 1
    ground = (h[i]*(1-u)+h[i+1]*u)*(1-v) + (h[j]*(1-u)+h[j+1]*u)*v
    errors = abs(ground - (sample[:, 2] - 5.8))
    if len(sample) < 500 or errors.mean() > .15 or errors.max() > .6:
        raise ValueError(f"Recheck {layer} alignment on the north approach")
    print(f"{layer} north: {len(errors)} points, mean absolute residual {errors.mean():.3f} m")


def pads(h, area, grid=GRID, tx=30, anchor_x=30400, level=28):
    # Both 105 by 105 tiles reference one physical DEM cell. Their five shared halo rows match.
    for tz in (118, 119):
        def index(x, z):
            return int(((z-1000*tz+20)//10)*105 + (x-1000*tx+20)//10)
        q = index(anchor_x, 118990)
        # Write matching interior samples too. Earlier terrain processing can change their DEM values.
        cells = [[index(x, z)-q, round(float(y)*10)-10*level] for (x, z), y in zip(grid[area], h[area])
                 if 1000*tz-20 <= z <= 1000*tz+1020]
        yield [tx, tz, q, cells, 1, [], [], level]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dem", type=Path, required=True)
    parser.add_argument("--three", type=Path, nargs=2, metavar=("NORTH", "SOUTH"))
    parser.add_argument("--survey-tile", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    raw = terrain(args.dem)
    a2, b2 = survey(args.survey_tile)
    roads = centerlines()
    h, area = fit(raw, a2, roads)
    verify_north(h, roads, a2, "A2")
    verify_north(h, roads, b2, "B2")
    east_raw = terrain(args.dem, EAST_GRID)
    east, extension = fit_east(east_raw, a2, roads, h, area)
    verify_east(east, roads, a2, "A2")
    verify_east(east, roads, b2, "B2")
    rows = list(pads(np.r_[h, east], np.r_[area, extension], np.vstack([GRID, EAST_GRID])))
    cells = area.sum() + extension.sum()
    adjusted = np.sum(h != raw) + np.sum((east != east_raw) & extension)
    if args.three:
        raw = terrain(args.three[0], WEST_GRID, args.three[1])
        a2, b2 = survey(args.survey_tile, WEST, 720)
        roads = centerlines(west=True)
        h, area = fit_three(raw, a2, roads)
        verify_three(h, roads, a2, "A2")
        verify_three(h, roads, b2, "B2")
        rows.extend(pads(h, area, WEST_GRID, 28, 28550, 23))
        cells += area.sum()
        adjusted += np.sum(h != raw)
    text = ATLAS.read_text(encoding="utf-8")
    old = json.loads(text)["cfg"]["pads"]
    keys = {tuple(p[:3]) for p in rows}
    own = [p for p in old if tuple(p[:3]) in keys]
    if args.check:
        if len(own) != len(rows) or any(p not in own for p in rows):
            raise ValueError("Stale Sejong grades. Rebuild without --check.")
    elif own != rows:
        new = [p for p in old if tuple(p[:3]) not in keys] + rows
        def dump(obj):
            return json.dumps(obj, separators=(",", ":"))
        if text.count(dump(old)) != 1:
            raise ValueError("Unexpected atlas encoding")
        ATLAS.write_text(text.replace(dump(old), dump(new)), encoding="utf-8")
    print(f"Sejong: {cells} terrain cells ({adjusted} adjusted) in {len(rows)} pads")


if __name__ == "__main__":
    main()
