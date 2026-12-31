"""Replay the surveyed road corrections on the 40388b28 Yeouido surface.

dx is the horizontal first difference of the height correction in centimetres.
The extra 51 x 51 patches join the corrected grid to the surrounding coarse DEM.
See yeouido-grid.md for inputs, calibration and validation limits.
"""

from pathlib import Path

import numpy as np


def calibrate(before, x0, z0):
    with np.load(Path(__file__).with_name("yeouido-inland.npz")) as inputs:
        delta = np.cumsum(inputs["dx"], axis=1, dtype=np.int32)
        edges = dict(zip(map(tuple, inputs["keys"].tolist()), inputs["patches"], strict=True))
    if delta.shape != before.shape or np.any(delta[before == 0]):
        raise ValueError("Incompatible Yeouido survey footprint")
    result = before.astype(np.int32) + delta
    if result.min() < 0 or result.max() > 32767:
        raise ValueError("Inland heights outside HDEM range")
    for (x, z), patch in edges.items():
        a, b = x * 50 - x0, z * 50 - z0
        other = result[b : b + 51, a : a + 51]
        if patch.shape != (51, 51) or other.shape != patch.shape or np.any(patch <= 0):
            raise ValueError(f"Invalid Yeouido transition cell {x}, {z}")
        if np.any((other > 0) & (patch != other)):
            raise ValueError(f"Survey boundary changed at {x}, {z}. Refit the road shoulders.")
    return result.astype("<i2"), edges


def blend(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def bank_paths(shoulder, edge):
    """Meet the two riverside paths before the 50 m slope begins.

    The routes in c_-13_6 and c_-13_7 converge towards the park.
    Preserve their ends and lose the cross slope as they draw together.
    """
    x, z = np.meshgrid(np.arange(51), np.arange(51))
    axis = np.arange(51)
    spacing = axis[::10]

    # Centre lines in the local coordinates of (-124, 70).
    inner = np.interp(z, [-32.8, 25.5, 96.9], [-30.5, 34.8, 88.4])
    outer = np.interp(z, [-24.7, 14.2, 32.8, 95.7], [-7.9, 31.8, 45.2, 93.1])

    def course(line, lower=False):
        at = line[0, 0]
        end = np.interp(50, line[:, 0], axis)
        y0 = np.interp(at, spacing, edge)
        y1 = np.interp(end, axis, shoulder[:, -1])
        # The lower strip joins the inner path's level before the bend.
        k = blend(z / 26) if lower else z / end
        tilt = np.interp(x - line + at, spacing, edge) - y0
        return y0 + (y1 - y0) * k + tilt * blend(1 - z / 1.9)

    a, b = course(inner), course(outer, True)
    deck = a + (b - a) * blend((x - inner - 2.65) / np.maximum(1, outer - inner - 5.3))
    deck += (shoulder[:, -1:] - deck) * blend((x - 47) / 3)
    # Fit the strips, then fade into the existing slope before reaching
    # the highway, water and adjoining survey. Use only the dry margin.
    weight = blend((x - inner + 12) / 9) * blend((outer + 7.5 - x) / 4.5)
    weight *= blend((50 - z) / np.clip((53 - x) * .57, 1, 5))
    weight *= blend(z) * blend(x / 3.5) * blend((shoulder - 355) / 140)
    return weight, deck


def extend_paths(buf, offset, records):
    """Retain HTM1 and blend the upstream bend into the fitted path levels."""
    import struct

    # Fitted dry posts along both routes in c_-13_6. Each row is z, first
    # x and a 10 m profile in centimetres. These estimates minimize changes
    # in longitudinal grade across the two strips. See yeouido-grid.md.
    bends = [
        (3400, -6320, [1699, 1473, 1270, 1151, 917, 746]),
        (3410, -6310, [1686, 1408, 1269, 1069, 905]),
        (3420, -6300, [1644, 1428, 1219, 1033, 757]),
        (3430, -6290, [1636, 1358, 1174, 898, 674]),
        (3440, -6280, [1652, 1452, 1122, 856, 594]),
        # The outer lane of the 20.5 m carriageway also crosses the
        # first post of each of these rows. Fit its grade as well.
        (3450, -6270, [1830, 1462, 1106, 808, 657]),
        (3460, -6260, [1823, 1437, 1075, 825, 616]),
        (3470, -6250, [1833, 1213, 967, 748, 543]),
        (3480, -6230, [1084, 864, 692, 492]),
        (3490, -6200, [622, 450]),
    ]
    posts = dict(records.tolist())
    for z, x, row in bends:
        start = ((z - 2980) // 10) * 105 + (x + 7020) // 10
        for i, h in enumerate(row):
            posts[start + i] = h
    buf[offset + 4 :] = struct.pack("<H", len(posts)) + np.array(sorted(posts.items()), dtype="<i2").tobytes()


def west_approach(buf, offset, shoulder, east):
    """Fit the two estimated Olympic-daero cells to the final DEM, in cm.

    The southwest end of the park is bounded by the surveyed column at
    x = -6150. Keep that column fixed when grading the low bank.
    """
    import struct

    if east.shape != (61,) or east.min() <= 0 or shoulder[-1, -1] != east[0]:
        raise ValueError("Check the western survey boundary")
    # The worker reads HTM1 after the 10 m posts. At the two posts where
    # the road leaves the fit, the adjacent 1 m column fixes their level.
    coarse = np.frombuffer(buf, "<i2", 105**2, 16).astype(int) * 10
    if buf[offset : offset + 4] == b"HBM1":
        offset += 6 + 5858 * struct.unpack_from("<H", buf, offset + 4)[0]
    records = None
    if buf[offset : offset + 4] == b"HTM1":
        records = np.frombuffer(buf, "<i2", offset=offset + 6).reshape(-1, 2).copy()
        for row, y in [(62, east[50]), (63, east[60])]:
            records[records[:, 0] == row * 105 + 87, 1] = y
        coarse[records[:, 0]] = records[:, 1]
    # Height tile (-7, 3), including its 2-post halo. Read the west
    # and north rims of both 50 m cells, and the last row to the south.
    terrain = coarse.reshape(105, 105)[52:63, 82:88]
    # Reset the corner from the calibrated shoulder. HTM1 may already
    # carry our adjustment when the same inputs are baked twice.
    terrain[0, 0] = shoulder[0, 0]
    spacing = np.arange(6) * 10
    x, z = np.meshgrid(np.arange(51), np.arange(51))
    # Parallel to c_-13_7's ground carriageway from (-6196.9,3538.5)
    # to (-6134.2,3609.5). Join each lane at its entry and exit points.
    slope = 62.7 / 71
    run = x + (50 - z) * slope
    start = np.interp(z - x / slope, spacing, terrain[:6, 0])
    end = np.interp(run, spacing, terrain[5])
    road = start + (end - start) * x / np.maximum(1, run)
    side = (x - 3.1 - (z - 38.5) * slope) / np.hypot(1, slope)

    # Taper into the bank beyond the barrier. Narrow the taper near
    # the cycleway at the southeast corner of the first cell.
    north = shoulder + blend((22 - side) / 10) * (road - shoulder)
    edge = np.interp(x, spacing, terrain[5])
    edge[:, -1] = east[0]
    north += (edge - north[-1]) * blend(1 - (50 - z) / np.minimum(12, 51 - x))
    shoulder[:] = np.rint(north)

    # The next 50 m need the same lane profiles. A 10 m triangle there
    # used to join the outer lane to the path below the embankment.
    terrain[-1, -1] = east[50]
    dx = np.minimum(x, z * slope)
    rest = np.minimum(50 - x, (50 - z) * slope)
    start = np.where(x <= z * slope,
                     np.interp(z - x / slope, spacing, terrain[5:, 0]),
                     np.interp(x - z * slope, np.arange(51), shoulder[-1]))
    end = np.where(50 - x <= (50 - z) * slope,
                   np.interp(z + (50 - x) / slope, np.arange(61), east),
                   np.interp(run, spacing, terrain[-1]))
    patch = np.rint(start + (end - start) * dx / np.maximum(dx + rest, 1e-6))
    # Relax creases between the profiles. Keep all four sides fixed
    # and stop before the low bank pulls down the river-facing lane.
    for _ in range(16):
        patch[1:-1, 1:-1] = (patch[1:-1, :-2] + patch[1:-1, 2:] + patch[:-2, 1:-1] + patch[2:, 1:-1]) / 4

    if records is not None:
        # Join the upstream estimates at z = 3500. The paths cross the
        # rim 11 m apart at about 7.06 and 5.56 m. Fit that cross slope
        # over four 10 m posts, preserving the water line and both ends.
        posts = 52 * 105 + np.arange(81, 85)
        indices = np.searchsorted(records[:, 0], posts)
        if np.any(indices >= len(records)) or not np.array_equal(records[indices, 0], posts):
            raise ValueError("Check the HTM1 posts above the two riverside paths")
        row = 925 - 135 * np.arange(4)
        records[indices, 1] = row
        edge = terrain[0].copy()
        edge[:3] = row[1:]
        west = np.interp(z, [0, 10], [edge[0] - terrain[0, 0], 0])
        h = shoulder + west * blend((11 - x) / 11)
        h += (np.interp(x, spacing, edge) - h[0]) * blend((12 - z) / 12)
        weight, deck = bank_paths(shoulder, edge)
        updated = np.rint(h + (deck - h) * weight)
        if np.any((updated <= 355) != (shoulder <= 355)):
            raise ValueError("The western fit moved the water line")
        shoulder[:] = updated
        extend_paths(buf, offset, records)
    return np.rint(patch).astype("<i2")
