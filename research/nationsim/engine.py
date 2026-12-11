"""Event driven L0 engine (structure of arrays on torch CUDA, torch CPU or numpy).

Per agent state (52 bytes with the 21 static bytes of the population):
    fx, fz, tx, tz  float32  current segment endpoints (meters)
    t0, t1          float32  segment start and end, seconds relative to plan day
    act, dest, seg  uint8    activity (TRANSIT for trips), activity at the destination, segment index
    day             int32    plan day of the segment
Position at any time inside the segment is lerp(from, to, (t - t0) / (t1 - t0)), so nothing is ticked between
events. Each step processes only agents whose segment ends inside the step (event queue):

- calendar window: once per window (default one game hour) the agents whose next event falls inside the window
  are selected with one vectorized compare and sorted by event time; each tick consumes a contiguous slice of that
  sorted queue (searchsorted);
- agents rescheduled to a time still inside the window go to a small pending set that is checked every tick;
- an agent may cross several segments in one tick (short stays), handled by looping over the due subset.

Event e in (a, b] of a substep is processed with the congestion multiplier computed at the last update time
<= a. Substeps are split at window and congestion boundaries, so the result is independent of the tick size.
"""
from __future__ import annotations

import time

import numpy as np

from .archetypes import ArchetypeBrain, Context, weather_for_day
from .backend import Backend
from .clock import WorldClock
from .plans import (DAY, HOME, MIN_STAY, TRANSIT, WALK_MAX_M, DETOUR, lerp_position, make_plan, q, state_at,
                    trip_duration)
from .traffic import Traffic

STATE_FIELDS = {"fx": "f32", "fz": "f32", "tx": "f32", "tz": "f32", "t0": "f32", "t1": "f32",
                "act": "u8", "dest": "u8", "seg": "u8", "day": "i32"}


class Engine:
    def __init__(self, pop, B: Backend | None = None, brain: ArchetypeBrain | None = None,
                 clock: WorldClock | None = None, t_start: float = 0.0, traffic: Traffic | None = None,
                 window_s: float = 3600.0, traffic_every_s: float = 300.0, init_chunk: int = 1_000_000,
                 weather_seed: int | None = None):
        self.B = B or Backend("auto")
        self.pop_host = pop
        self.pop = pop.to(self.B)
        self.n = pop.n
        self.brain = brain or ArchetypeBrain()
        self.clock = clock or WorldClock()
        self.weather_seed = pop.seed if weather_seed is None else weather_seed
        self.traffic = traffic
        self.window_s = window_s
        self.traffic_every_s = traffic_every_s
        self._tables: dict[int, object] = {}
        self._stack: dict[int, object] = {}
        self.now = float(t_start)
        self.stats = {"events": 0, "ticks": 0}
        self._init_state(init_chunk)
        self._w1 = None
        if self.traffic is not None:
            self._update_traffic()

    # tables ---------------------------------------------------------------------------------------
    def context(self, day: int) -> Context:
        return Context(self.clock.weekday_of_day(day), weather_for_day(self.weather_seed, day))

    def table(self, day: int):
        t = self._tables.get(day)
        if t is None:
            t = self.B.asarray(self.brain.table(self.context(day)))
            self._tables[day] = t
        return t

    def _tables_for(self, days):
        """Day tables stacked for plan days around the current time, indexed per agent without a host sync.
        Due agents always have plan days in [dc - 1, dc + 2] with dc the current day (see module notes)."""
        B = self.B
        dc = int(np.floor(self.now / DAY))
        st = self._stack.get(dc)
        if st is None:
            st = B.asarray(np.stack([B.to_numpy(self.table(d)) for d in range(dc - 1, dc + 3)]))
            self._stack = {dc: st}
        return st, B.clip(days - (dc - 1), 0, 3)

    # state ----------------------------------------------------------------------------------------
    def _init_state(self, chunk: int):
        B = self.B
        self.s = {k: B.zeros(self.n, dt) for k, dt in STATE_FIELDS.items()}
        for a in range(0, self.n, chunk):
            ids = B.arange(min(chunk, self.n - a)) + a
            st = state_at(B, self.pop, ids, self.now, self.table)
            self._write(ids, st)

    def _write(self, ids, st):
        B = self.B
        for k, src in (("fx", "fx"), ("fz", "fz"), ("tx", "tx"), ("tz", "tz"), ("t0", "t0"), ("t1", "t1"),
                       ("act", "act"), ("dest", "dest"), ("seg", "seg"), ("day", "day")):
            self.s[k][ids] = B.cast(st[src], STATE_FIELDS[k])

    def abs_t1(self, ids=None):
        B, s = self.B, self.s
        if ids is None:
            return B.cast(s["day"], "f64") * DAY + B.cast(s["t1"], "f64")
        return B.cast(s["day"][ids], "f64") * DAY + B.cast(s["t1"][ids], "f64")

    def segments(self, ids=None) -> dict:
        """Current segments as float64/int64 arrays (absolute times), all agents or ids."""
        B, s = self.B, self.s
        g = (lambda a: a) if ids is None else (lambda a: a[ids])
        base = B.cast(g(s["day"]), "f64") * DAY
        return {"fx": B.cast(g(s["fx"]), "f64"), "fz": B.cast(g(s["fz"]), "f64"), "tx": B.cast(g(s["tx"]), "f64"),
                "tz": B.cast(g(s["tz"]), "f64"), "t0": base + B.cast(g(s["t0"]), "f64"),
                "t1": base + B.cast(g(s["t1"]), "f64"), "act": B.cast(g(s["act"]), "i64"),
                "dest": B.cast(g(s["dest"]), "i64"), "seg": B.cast(g(s["seg"]), "i64"), "day": B.cast(g(s["day"]), "i64")}

    def positions(self, t: float | None = None, ids=None):
        t = self.now if t is None else t
        sg = self.segments(ids)
        return lerp_position(self.B, sg["fx"], sg["fz"], sg["tx"], sg["tz"], sg["t0"], sg["t1"], t)

    # traffic --------------------------------------------------------------------------------------
    def _update_traffic(self):
        B, s = self.B, self.s
        ids = B.nonzero(s["act"] == TRANSIT)
        if ids.shape[0]:
            sg = self.segments(ids)
            dx, dz = sg["tx"] - sg["fx"], sg["tz"] - sg["fz"]
            motor = B.sqrt(dx * dx + dz * dz) * DETOUR >= WALK_MAX_M
            ids = ids[motor]
        x, z = self.positions(ids=ids)
        self.traffic.update(x, z)

    # event processing -----------------------------------------------------------------------------
    def _advance(self, ids):
        """Move agents ids from their current segment to the next one (vectorized, no host sync)."""
        B, s = self.B, self.s
        n = ids.shape[0]
        rows = B.arange(n)
        day = B.cast(s["day"][ids], "i64")
        seg = B.cast(s["seg"][ids], "i64")
        tend = B.cast(s["t1"][ids], "f64")
        # one plan evaluation for the current and the next plan day (halves kernel launches)
        both = B.cat([day, day + 1])
        table, tidx = self._tables_for(both)
        pp = make_plan(B, self.pop, B.cat([ids, ids]), both, table, tidx)
        p = {k: v[:n] for k, v in pp.items()}
        pr = {k: v[n:] for k, v in pp.items()}
        m = p["m"]
        j = seg // 2
        trip = (seg % 2) == 1
        jn = B.minimum(j + 1, 7)
        # stay j ended -> trip j
        fx, fz = p["x"][rows, j], p["z"][rows, j]
        nx, nz = p["x"][rows, jn], p["z"][rows, jn]
        dur, walk = trip_duration(B, fx, fz, nx, nz, p["speed"])
        if self.traffic is not None:
            dur = dur * B.where(walk, 1.0, self.traffic.multiplier(fx, fz, nx, nz))
        trip_t1 = q(B, tend + dur)
        # trip j ended -> stay j + 1
        stay_t1 = q(B, B.maximum(p["dep"][rows, jn], tend + MIN_STAY))
        new_act = p["act"][rows, jn]
        # final home reached (or a day without trips ended) -> stay 0 of the next plan day. Computed for every
        # due agent and merged with where(): avoids boolean splits, which force a device to host sync.
        roll = B.where(trip, jn == m - 1, m == 1)
        rday = day + 1
        rt0 = q(B, tend - DAY)
        rt1 = B.where(pr["m"] == 1, DAY, q(B, B.maximum(pr["dep"][:, 0], rt0 + MIN_STAY)))
        hx, hz = pr["x"][:, 0], pr["z"][:, 0]
        w = B.where
        s["fx"][ids] = B.cast(w(roll, hx, w(trip, nx, fx)), "f32")
        s["fz"][ids] = B.cast(w(roll, hz, w(trip, nz, fz)), "f32")
        s["tx"][ids] = B.cast(w(roll, hx, nx), "f32")
        s["tz"][ids] = B.cast(w(roll, hz, nz), "f32")
        s["t0"][ids] = B.cast(w(roll, rt0, tend), "f32")
        s["t1"][ids] = B.cast(w(roll, rt1, w(trip, stay_t1, trip_t1)), "f32")
        s["act"][ids] = B.cast(w(roll, HOME, w(trip, new_act, TRANSIT)), "u8")
        s["dest"][ids] = B.cast(w(roll, HOME, new_act), "u8")
        s["seg"][ids] = B.cast(w(roll, 0, seg + 1), "u8")
        s["day"][ids] = B.cast(w(roll, rday, day), "i32")

    def _refill(self):
        B = self.B
        w0 = self.now
        self._w1 = (np.floor(w0 / self.window_s) + 1.0) * self.window_s
        t1 = self.abs_t1()
        cand = B.nonzero(t1 <= self._w1)
        order = B.argsort(t1[cand])
        self._q_ids = cand[order]
        self._q_t = t1[cand][order]
        self._q_ptr = 0
        self._pending = B.empty_i64()

    def _substep(self, b: float):
        B = self.B
        hi = int(B.item(B.searchsorted(self._q_t, b, side="right")))
        due = self._q_ids[self._q_ptr:hi]
        self._q_ptr = max(self._q_ptr, hi)
        keep = self._pending
        if keep.shape[0]:
            pt = self.abs_t1(keep)
            due = B.cat([due, keep[pt <= b]])
            keep = keep[pt > b]
        later = [keep]
        loops = 0
        while due.shape[0]:
            self.stats["events"] += int(due.shape[0])
            self._advance(due)
            t1 = self.abs_t1(due)
            later.append(due[(t1 > b) & (t1 <= self._w1)])
            due = due[t1 <= b]
            loops += 1
            if loops > 64:
                raise RuntimeError("event loop did not converge (zero length segments?)")
        self._pending = B.cat(later) if len(later) > 1 else keep
        self.now = b

    def step(self, dt: float):
        """Advance the world by dt game seconds."""
        target = self.now + dt
        eps = 1e-9
        while self.now < target - eps:
            if self._w1 is None or self.now >= self._w1 - eps:
                self._refill()
            b = min(target, self._w1)
            if self.traffic is not None:
                nb = (np.floor(self.now / self.traffic_every_s + eps) + 1.0) * self.traffic_every_s
                b = min(b, nb)
            self._substep(b)
            if self.traffic is not None and abs(b / self.traffic_every_s - round(b / self.traffic_every_s)) < 1e-9:
                self._update_traffic()
        self.stats["ticks"] += 1

    def run_until(self, t: float, tick: float = 60.0, on_tick=None):
        lat = []
        while self.now < t - 1e-9:
            t0 = time.perf_counter()
            self.step(min(tick, t - self.now))
            self.B.synchronize()
            lat.append(time.perf_counter() - t0)
            if on_tick:
                on_tick(self)
        return lat

    @property
    def state_bytes_per_agent(self) -> int:
        return sum(np.dtype({"f32": np.float32, "u8": np.uint8, "i32": np.int32}[d]).itemsize
                   for d in STATE_FIELDS.values()) + self.pop_host.bytes_per_agent
