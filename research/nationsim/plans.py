"""Closed form daily activity plans and the brute force state function.

An agent's plan for game day d is a pure function of (seed, agent id, d, archetype table of day d). The plan is a
list of up to 8 stops (home, primary, lunch, primary again, outing, home, evening, home) with planned departure
times. Segments alternate stay, trip, stay, trip ... Times are float64 seconds relative to the start of the plan
day and every stored time is rounded to float32 (q()), so the event driven engine and the brute force evaluator
produce bit identical segments.

    stay j  : at stop j,      t0 = arrival A_j (stay 0: carried over from the previous day), t1 = D_j
    trip j  : stop j -> j+1,  t0 = D_j, t1 = A_{j+1} = q(D_j + duration * congestion multiplier)
    D_0 = 86400 if the agent has no trips that day, else q(max(dep_0, t0 + MIN_STAY))
    D_j = q(max(dep_j, A_j + MIN_STAY))
The stay at the final home stop is the next day's stay 0 (t0 = q(A_last - 86400) in that day's frame).
"""
from __future__ import annotations

import numpy as np

from .backend import Backend, hmix, uniform
from .archetypes import C, STUDENT, CHILD, RETIREE
from .meeting_places import regular

DAY = 86400.0
H = 3600.0
MIN_STAY = 600.0
N_SLOTS = 8
N_SEG = 2 * (N_SLOTS - 1)
HOME, WORK, SCHOOL, SHOP, LEISURE, TRANSIT = range(6)
ACT_NAMES = ("home", "work", "school", "shop", "leisure", "transit")
WALK_MAX_M = 1500.0       # route length below which a trip is walked (not congested)
DETOUR = 1.3              # route length / straight line
WALK_MS = 1.3
VEH_MS = 7.0              # door to door motorised speed (transit or car average), ASSUMED
VEH_OVERHEAD_S = 480.0    # access, waiting, parking


def q(B: Backend, x):
    """Round float64 times to float32 precision (the storage precision of the engine)."""
    return B.cast(B.cast(x, "f32"), "f64")


def trip_duration(B: Backend, fx, fz, tx, tz, speed_scale, travel=None):
    """Base (uncongested) duration in seconds and walk flag, float64 inputs.

    travel: None (straight line x DETOUR, the default) or a travel.TravelTable (road network and subway times);
    with a table the flag also marks subway trips (not slowed by road congestion)."""
    if travel is not None:
        return travel.trip_duration(B, fx, fz, tx, tz, speed_scale)
    dx, dz = tx - fx, tz - fz
    route = B.sqrt(dx * dx + dz * dz) * DETOUR
    walk = route < WALK_MAX_M
    dur = B.where(walk, route / WALK_MS, VEH_OVERHEAD_S + route / (VEH_MS * speed_scale))
    return B.maximum(dur, 60.0), walk


def make_plan(B: Backend, pop, ids, day, table, table_idx=None):
    """Vectorized plan for agents ids on plan day(s) day (int or int64 array). table: [K, P] float array on B.

    Returns dict of [n, 8] arrays act (i64), x, z, dep (f64, seconds of day, inf = never) after compaction of the
    enabled stops, plus m (number of stops, i64) and speed (f64).
    table may also be [D, K, P] with table_idx (i64 per agent) selecting the day table of each agent."""
    n = ids.shape[0]
    h0 = hmix(hmix(pop.seed & 0xFFFFFFFF, ids), day)
    u = [uniform(B, hmix(h0, k)) for k in range(16)]
    gauss = lambda a, b, c: (a + b + c - 1.5) * 2.0  # noqa: E731  (sd 1, bit portable)
    arch = B.cast(pop.arch[ids], "i64")
    g = B.cast(table[arch] if table_idx is None else table[table_idx, arch], "f64")
    col = lambda name: g[:, C[name]]  # noqa: E731
    role = B.cast(pop.role[ids], "i64")
    hx, hz = B.cast(pop.home_x[ids], "f64"), B.cast(pop.home_z[ids], "f64")
    wx, wz = B.cast(pop.work_x[ids], "f64"), B.cast(pop.work_z[ids], "f64")

    commuter = u[0] < col("commute_p")
    leave = B.clip(col("dep_mean_h") + col("dep_sd_h") * gauss(u[1], u[2], u[3]), 4.5, 12.0) * H
    end = (col("end_mean_h") + col("end_sd_h") * gauss(u[4], u[5], u[6])) * H
    end = B.minimum(B.maximum(end, leave + 4.0 * H), 22.5 * H)
    lunch_s = (11.8 + 0.6 * u[7]) * H
    lunch_e = lunch_s + (0.5 + 0.4 * u[8]) * H
    lunch = commuter & (u[9] < col("lunch_out_p")) & (lunch_s > leave + 1.5 * H) & (lunch_e < end - 0.5 * H)
    outing = (~commuter) & (u[10] < col("outing_p"))
    out_s = B.clip(col("outing_start_h") + gauss(u[11], u[12], u[2]), 6.0, 16.0) * H
    out_e = out_s + col("outing_dur_h") * (0.6 + 0.8 * u[13]) * H
    evening = u[14] < col("evening_p")
    ev_s = (col("evening_start_h") + 0.6 * gauss(u[15], u[5], u[8])) * H
    ev_s = B.where(commuter, B.maximum(ev_s, end + 0.25 * H), ev_s)
    ev_s = B.where(outing & evening, B.maximum(ev_s, out_e + 0.5 * H), ev_s)
    evening = evening & (ev_s <= 22.5 * H)
    ev_e = B.minimum(ev_s + col("evening_dur_h") * (0.6 + 0.8 * u[3]) * H, 23.0 * H)

    inf = float("inf")
    ones = B.full(n, True, "bool")
    en = B.stack1([ones, commuter, lunch, lunch, outing, outing & evening, evening, commuter | outing | evening])
    dep = B.stack1([
        B.where(commuter, leave, B.where(outing, out_s, B.where(evening, ev_s, inf))),
        B.where(lunch, lunch_s, end), lunch_e, end, out_e, ev_s, ev_e, B.full(n, inf, "f64")])
    # stop locations (square jitter: only adds and multiplies, bit portable)
    j1, j2, j3, j4, j5, j6 = (2.0 * u[k] - 1.0 for k in (1, 4, 7, 10, 13, 15))
    shop_r, leis_r = col("shop_radius_m"), col("leisure_radius_m")
    leisure_role = (role == RETIREE) | (role == CHILD)
    out_r = B.where(leisure_role, leis_r, shop_r)
    at_work = commuter & (u[6] < 0.4)
    ax, az = B.where(at_work, wx, hx), B.where(at_work, wz, hz)
    lx, lz, ox, oz = wx + 350.0 * j1, wz + 350.0 * j2, hx + out_r * j3, hz + out_r * j4
    if getattr(pop, "lunch", None) is not None:
        # One lookup for an existing lunch or a midday shopping stop. Keep
        # all decisions to leave, work, rest and return independent of peers.
        midday = outing & ~leisure_role & (out_s >= 10.5 * H) & (out_s < 14 * H) & (out_r >= 350)
        eligible = (lunch | midday) & (role != STUDENT) & (role != CHILD)
        daily = B.where(eligible, B.where(commuter, u[12], u[6]), 1.0)
        mx, mz = regular(B, pop.lunch, B.where(commuter, wx, hx), B.where(commuter, wz, hz),
                         daily, j1, j2, B.where(lunch, lx, ox), B.where(lunch, lz, oz))
        lx, lz = B.where(lunch, mx, lx), B.where(lunch, mz, lz)
        ox, oz = B.where(midday, mx, ox), B.where(midday, mz, oz)
    x = B.stack1([hx, wx, lx, wx, ox, hx, ax + leis_r * j5, hx])
    z = B.stack1([hz, wz, lz, wz, oz, hz, az + leis_r * j6, hz])
    prim = B.where((role == STUDENT) | (role == CHILD), SCHOOL, WORK)
    hm = B.full(n, HOME, "i64")
    act = B.stack1([hm, prim, B.full(n, SHOP, "i64"), prim, B.where(leisure_role, LEISURE, SHOP), hm,
                    B.where(u[9] < 0.5, LEISURE, SHOP), hm])
    act = B.cast(act, "i64")
    # compaction: enabled slots first, original order kept
    # destination of slot j: enabled slots to cs - 1, disabled ones to m + j - cs (cs = inclusive count of
    # enabled slots); the inverse permutation equals a stable argsort on (disabled, slot) without a sort
    en_i = B.cast(en, "i64")
    cs = B.cumsum1(en_i)
    slot = B.arange(N_SLOTS)[None, :] + 0 * en_i
    m_col = cs[:, N_SLOTS - 1:N_SLOTS]
    order = B.scatter_along1(B.where(en, cs - 1, m_col + slot - cs), slot)
    return {
        "act": B.take_along1(act, order), "x": B.take_along1(x, order), "z": B.take_along1(z, order),
        "dep": B.take_along1(dep, order), "m": cs[:, N_SLOTS - 1], "speed": col("speed_scale"),
    }


_COMPILED = {}


def compiled_make_plan():
    """make_plan fused by torch.compile (Inductor / Triton), for CUDA: about 15 times faster than eager at
    millions of rows, because eager runs a few hundred memory bound elementwise kernels.

    Bit identical to the eager function: emulate_precision_casts keeps every float32 rounding point (q()) and
    disables FMA contraction in the generated kernels; integer hashing stays in int64. dynamic=None (not True):
    with dynamic=True the Python int seed becomes a symbolic int and Inductor mistypes the xor. The engine
    always passes at least 2 rows (ids twice), so the 0 / 1 size specialisation never triggers a recompile.
    The FX graph cache is off: its key ignores the size hint of the dynamic kernel, so a graph first compiled
    for a tiny batch (tests) would be reused with a block size about 10 times too slow for big batches. Triton's
    own kernel cache (keyed by source, hints included) still makes later processes compile faster."""
    f = _COMPILED.get("make_plan")
    if f is None:
        import torch
        f = torch.compile(make_plan, dynamic=None, options={"emulate_precision_casts": True, "fx_graph_cache": False})
        _COMPILED["make_plan"] = f
    return f


def stop(plan, rows, j):
    """Gather stop j (int64 array) of plan rows (int64 array, row index into the plan arrays)."""
    return plan["x"][rows, j], plan["z"][rows, j], plan["act"][rows, j], plan["dep"][rows, j]


def chain(B: Backend, plan, start, travel=None):
    """Uncongested segment table of a plan. start: stay 0 t0 (f64). Returns T0, T1 [n, N_SEG] (inf where
    invalid), nseg [n], a_last [n] (arrival at the final home stop, or 86400 if no trips)."""
    m = plan["m"]
    T0, T1 = [], []
    a = start
    for j in range(N_SLOTS - 1):
        dep_j = plan["dep"][:, j]
        if j == 0:
            st1 = B.where(m == 1, DAY, q(B, B.maximum(dep_j, start + MIN_STAY)))
        else:
            st1 = q(B, B.maximum(dep_j, a + MIN_STAY))
        dur, _ = trip_duration(B, plan["x"][:, j], plan["z"][:, j], plan["x"][:, j + 1], plan["z"][:, j + 1],
                               plan["speed"], travel)
        tt1 = q(B, st1 + dur)
        valid = j < m - 1
        T0 += [B.where(valid | ((m == 1) & (j == 0)), a, float("inf")), B.where(valid, st1, float("inf"))]
        T1 += [B.where(valid | ((m == 1) & (j == 0)), st1, float("inf")), B.where(valid, tt1, float("inf"))]
        a = B.where(valid, tt1, a)
    nseg = B.where(m == 1, 1, 2 * (m - 1))
    a_last = B.where(m == 1, DAY, a)
    return B.stack1(T0), B.stack1(T1), nseg, a_last


def state_at(B: Backend, pop, ids, t_abs: float, table_for_day, travel=None):
    """Brute force closed form segment of agents ids at absolute game time t_abs.

    table_for_day(day) -> [K, P] national table, or [G, K, P] regional tables (pop.rgroup selects the group).
    Returns dict: day (i64), seg (i64), fx, fz, tx, tz (f64), t0, t1 (f64, relative to day), act, dest (i64).
    Segment convention: t0 <= t < t1. travel: None or a travel.TravelTable (as for Engine)."""
    d = int(np.floor(t_abs / DAY))
    n = ids.shape[0]
    rows = B.arange(n)
    plans, chains = {}, {}
    zero = B.zeros(n, "f64")
    for dd in (d - 1, d, d + 1):
        # A host-side query can reuse the device engine's cached tables and vice versa.
        # Convert the small table before indexing it with the query's agent IDs.
        tb = B.asarray(table_for_day(dd))
        plans[dd] = make_plan(B, pop, ids, dd, tb, B.cast(pop.rgroup[ids], "i64") if tb.ndim == 3 else None)
    chains[d - 1] = chain(B, plans[d - 1], zero, travel)
    a_prev = chains[d - 1][3]
    start_d = B.where(plans[d - 1]["m"] > 1, q(B, a_prev - DAY), zero)
    chains[d] = chain(B, plans[d], start_d, travel)
    a_d = chains[d][3]
    start_n = B.where(plans[d]["m"] > 1, q(B, a_d - DAY), zero)
    chains[d + 1] = chain(B, plans[d + 1], start_n, travel)

    # which plan day is active: d-1 if its last trip is still running, d+1 if day d's segments are all done
    in_prev = (t_abs - (d - 1) * DAY) < a_prev
    t_rel_d = t_abs - d * DAY
    done_d = t_rel_d >= B.where(plans[d]["m"] == 1, DAY, a_d)
    pday = B.where(in_prev, d - 1, B.where(done_d, d + 1, d))
    res = {}
    for dd in (d - 1, d, d + 1):
        sel = pday == dd
        T0, T1, nseg, _ = chains[dd]
        t_rel = t_abs - dd * DAY
        k = B.sum_axis1(B.cast((T1 <= t_rel), "i64"))
        k = B.minimum(k, nseg - 1)
        res[dd] = (sel, k, T0, T1)
    seg = B.zeros(n, "i64")
    t0 = B.zeros(n, "f64")
    t1 = B.zeros(n, "f64")
    for dd, (sel, k, T0, T1) in res.items():
        seg = B.where(sel, k, seg)
        t0 = B.where(sel, T0[rows, k], t0)
        t1 = B.where(sel, T1[rows, k], t1)
    j_from = seg // 2
    trip = (seg % 2) == 1
    j_to = B.where(trip, j_from + 1, j_from)
    fx, fz, tx, tz = (B.zeros(n, "f64") for _ in range(4))
    act, dest = B.zeros(n, "i64"), B.zeros(n, "i64")
    for dd in (d - 1, d, d + 1):
        sel = pday == dd
        p = plans[dd]
        fx = B.where(sel, p["x"][rows, j_from], fx)
        fz = B.where(sel, p["z"][rows, j_from], fz)
        tx = B.where(sel, p["x"][rows, j_to], tx)
        tz = B.where(sel, p["z"][rows, j_to], tz)
        dest = B.where(sel, p["act"][rows, j_to], dest)
    act = B.where(trip, TRANSIT, dest)
    return {"day": pday, "seg": seg, "fx": fx, "fz": fz, "tx": tx, "tz": tz, "t0": t0, "t1": t1,
            "act": act, "dest": dest}


def lerp_position(B: Backend, fx, fz, tx, tz, t0_abs, t1_abs, t_abs):
    span = B.maximum(t1_abs - t0_abs, 1e-6)
    f = B.clip((t_abs - t0_abs) / span, 0.0, 1.0)
    return fx + (tx - fx) * f, fz + (tz - fz) * f
