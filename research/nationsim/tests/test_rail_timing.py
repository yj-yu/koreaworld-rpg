"""Rail legs of the path block keep the station graph timing leg by leg: the agent holds at the entry station for
the wait (and any change made there), holds at every change station for the change, and rides between stations at
line speed (roadpath.regional_timed, station_timed, _rail_parts)."""
import json
import math
from pathlib import Path

import numpy as np
import pytest

from nationsim import regional, roadpath
from nationsim.plans import DETOUR, WALK_MS

ROOT = Path(__file__).resolve().parents[3]
RP = roadpath.RoadPaths.load(window=60, max_wp=255)
HAVE_RG = RP is not None and regional.network() is not None
HAVE_SW = RP is not None and (ROOT / "public/data/subway-stations.json").exists()


def _walk(ax, az, bx, bz):
    return math.hypot(ax - bx, az - bz) * DETOUR / WALK_MS


def _ends(s, e, g, off=(100.0, 50.0, 80.0, -60.0)):
    """Trip ends a little off station s and station e of graph g."""
    fx, fz = float(g["x"][s]) + off[0], float(g["z"][s]) + off[1]
    tx, tz = float(g["x"][e]) + off[2], float(g["z"][e]) + off[3]
    return fx, fz, tx, tz


def _timeline(rp, timed, g, s, e, sub):
    """Waypoints (points, seconds from the trip start, underground flags) of the record of a rail trip from near s
    to near e (record span = the trip time of _rail_parts, snapshot at the start) and the walk to s."""
    fx, fz, tx, tz = _ends(s, e, g)
    wo = _walk(fx, fz, g["x"][s], g["z"][s])
    T = wo + timed[1] + _walk(tx, tz, g["x"][e], g["z"][e])
    tile = (math.floor(fx / 1000), math.floor(fz / 1000))
    w = rp.waypoints(tile, [3], [fx], [fz], [tx], [tz], [0.0], [T], 0.0, sub=[sub], speed=[1.0])[0]
    assert w is not None and len(w) == 3
    P, G, U = w
    return P, G * T, U, wo


def _holds(P, sec, U):
    """(seconds, start second, point) of every underground hold: consecutive waypoints at one point."""
    out = []
    for k in range(P.shape[0] - 1):
        if U[k] and np.hypot(*(P[k + 1] - P[k])) < 1e-6 and sec[k + 1] > sec[k]:
            out.append((float(sec[k + 1] - sec[k]), float(sec[k]), P[k]))
    return out


@pytest.mark.skipif(not HAVE_RG, reason="no road path graph or regional rail data")
def test_seoul_station_to_busan_station_waits_at_origin_then_rides():
    g = RP._regional()
    names = regional.network()["names"]
    s, e = names.index("서울역"), names.index("부산역")
    timed = RP.regional_timed(s, e)
    chain, ride, h0, h1, times = timed
    assert names[chain[0]] == "서울역" and names[chain[-1]] == "부산역"
    assert RP.regional_chain(s, e) == timed[:4]                       # the old view is unchanged
    assert times[0][0] == 0.0 and times[-1][1] == ride
    assert abs(times[0][1] - 1440.0) < 1.0                            # graph: 1,440 s at Seoul Station first
    S0 = RP._subway()["S"]
    P, sec, U, wo = _timeline(RP, timed, g, s, e, (s + S0, e + S0))
    st = np.array([g["x"][s], g["z"][s]])
    under = np.flatnonzero(U)
    k0 = under[0]
    assert np.hypot(*(P[k0] - st)) < 1.0 and abs(sec[k0] - wo) < 1.0     # enters at the end of the walk
    # it stays at the station for the whole wait, then the first train movement starts
    at = np.hypot(P[:, 0] - st[0], P[:, 1] - st[1]) < 1.0
    k1 = k0
    while k1 + 1 < P.shape[0] and at[k1 + 1]:
        k1 += 1
    assert abs((sec[k1] - sec[k0]) - 1440.0) < 1.0, (sec[k0], sec[k1])
    assert k1 + 1 < P.shape[0] and U[k1] and not at[k1 + 1]
    # then it rides at line speed: from leaving Seoul Station to reaching the second station of the chain takes
    # the graph's ride time for that pair (not a share of the trip spread by distance)
    s2 = np.array([g["x"][chain[1]], g["z"][chain[1]]])
    k2 = next(k for k in range(k1 + 1, P.shape[0]) if np.hypot(*(P[k] - s2)) < 1.0)
    assert abs((sec[k2] - sec[k1]) - (times[1][0] - times[0][1])) < 1.0
    v = np.hypot(*np.diff(P[k1:k2 + 1], axis=0).T) / np.diff(sec[k1:k2 + 1])
    assert v.max() - v.min() < 1e-3 * v.max()                      # constant speed between the two stations


@pytest.mark.skipif(not HAVE_SW, reason="no road path graph or subway stations")
def test_seoul_subway_transfer_keeps_its_wait():
    sw = RP._subway()
    names = [s_["name"] for s_ in json.loads((ROOT / "public/data/subway-stations.json").read_text("utf8"))["stations"]]
    found = None
    for a, b in (("강남", "시청"), ("잠실", "시청"), ("건대입구", "시청"), ("신도림", "잠실")):
        s, e = names.index(a), names.index(b)
        timed = RP.station_timed(s, e)
        if timed is not None and any(y > x for x, y in timed[4][1:-1]):
            found = (s, e, timed)
            break
    assert found is not None, "expected a route with a change of line"
    s, e, timed = found
    chain, ride, h0, h1, times = timed
    assert RP.station_chain(s, e) == timed[:2]
    assert h0 == 240.0 and h1 == 60.0 and times[0] == (0.0, 240.0)
    mids = [(c, y - x, x) for c, (x, y) in zip(chain[1:-1], times[1:-1]) if y > x]
    P, sec, U, wo = _timeline(RP, timed, sw, s, e, (s, e))
    holds = _holds(P, sec, U)
    for c, dur, t_in in mids:
        pt = np.array([sw["x"][c], sw["z"][c]])
        hit = [h for h in holds if np.hypot(*(h[2] - pt)) < 1.0]
        assert hit and abs(hit[0][0] - dur) < 1.0 and abs(hit[0][1] - (wo + t_in)) < 1.0, (names[c], hit, dur)
        assert abs(dur - 240.0) < 1.0                                 # roadgraph.SUB_TRANSFER_S
    assert abs(holds[0][0] - 240.0) < 1.0 and abs(holds[0][1] - wo) < 1.0     # wait at the entry
