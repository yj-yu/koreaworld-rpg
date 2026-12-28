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
