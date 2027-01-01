"""Seoul 250 m statistical grid: cell ids, EPSG:5179 metres and WGS84 degrees.

A cell id such as ``다사54505150`` names the lower-left corner of a 250 m cell: x = 900000 + 5450 * 10,
y = 1900000 + 5150 * 10 in EPSG:5179 (Korea 2000 / Unified CS). No GIS library is needed.
"""
from __future__ import annotations

import numpy as np

CELL = 250.0
_A, _F = 6378137.0, 1 / 298.257222101            # GRS80
_K0, _LAT0, _LON0, _FE, _FN = 0.9996, np.radians(38.0), np.radians(127.5), 1_000_000.0, 2_000_000.0
_E2 = _F * (2 - _F)
_EP2 = _E2 / (1 - _E2)


def _arc(p):
    e2, e4, e6 = _E2, _E2**2, _E2**3
    return _A * ((1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * p
                 - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * np.sin(2 * p)
                 + (15 * e4 / 256 + 45 * e6 / 1024) * np.sin(4 * p)
                 - (35 * e6 / 3072) * np.sin(6 * p))


def to_metres(lat, lon):
    """WGS84 degrees to EPSG:5179 (x east, y north)."""
    p, l = np.radians(np.asarray(lat, float)), np.radians(np.asarray(lon, float))
    n = _A / np.sqrt(1 - _E2 * np.sin(p)**2)
    t, c, a = np.tan(p)**2, _EP2 * np.cos(p)**2, (l - _LON0) * np.cos(p)
    x = _FE + _K0 * n * (a + (1 - t + c) * a**3 / 6 + (5 - 18 * t + t**2 + 72 * c - 58 * _EP2) * a**5 / 120)
    y = _FN + _K0 * (_arc(p) - _arc(_LAT0) + n * np.tan(p) * (
        a**2 / 2 + (5 - t + 9 * c + 4 * c**2) * a**4 / 24
        + (61 - 58 * t + t**2 + 600 * c - 330 * _EP2) * a**6 / 720))
    return x, y


def to_degrees(x, y):
    """EPSG:5179 metres to WGS84 degrees (lat, lon)."""
    m = _arc(_LAT0) + (np.asarray(y, float) - _FN) / _K0
    mu = m / (_A * (1 - _E2 / 4 - 3 * _E2**2 / 64 - 5 * _E2**3 / 256))
    e1 = (1 - np.sqrt(1 - _E2)) / (1 + np.sqrt(1 - _E2))
    p1 = (mu + (3 * e1 / 2 - 27 * e1**3 / 32) * np.sin(2 * mu) + (21 * e1**2 / 16 - 55 * e1**4 / 32) * np.sin(4 * mu)
          + (151 * e1**3 / 96) * np.sin(6 * mu) + (1097 * e1**4 / 512) * np.sin(8 * mu))
    c1, t1 = _EP2 * np.cos(p1)**2, np.tan(p1)**2
    n1 = _A / np.sqrt(1 - _E2 * np.sin(p1)**2)
    r1 = _A * (1 - _E2) / (1 - _E2 * np.sin(p1)**2)**1.5
    d = (np.asarray(x, float) - _FE) / (n1 * _K0)
    lat = p1 - (n1 * np.tan(p1) / r1) * (d**2 / 2 - (5 + 3 * t1 + 10 * c1 - 4 * c1**2 - 9 * _EP2) * d**4 / 24
                                       + (61 + 90 * t1 + 298 * c1 + 45 * t1**2 - 252 * _EP2 - 3 * c1**2) * d**6 / 720)
    lon = _LON0 + (d - (1 + 2 * t1 + c1) * d**3 / 6
                   + (5 - 2 * c1 + 28 * t1 - 3 * c1**2 + 8 * _EP2 + 24 * t1**2) * d**5 / 120) / np.cos(p1)
    return np.degrees(lat), np.degrees(lon)


def centres(cells):
    """Centre of every cell in EPSG:5179 metres, one row per id."""
    xy = np.array([(900000 + int(c[2:6]) * 10, 1900000 + int(c[6:10]) * 10) for c in map(str, cells)], float)
    return xy + CELL / 2


def within(xy, lat, lon, radius, inner=0.0):
    """Mask of cells whose centre lies between two distances (metres) of a point."""
    x, y = to_metres(lat, lon)
    r = np.hypot(xy[:, 0] - x, xy[:, 1] - y)
    return (r <= radius) & (r >= inner)
