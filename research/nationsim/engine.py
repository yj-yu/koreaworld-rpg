"""Event driven L0 engine (structure of arrays on torch CUDA, torch CPU or numpy).

Per agent state (52 bytes with the 21 static bytes of the population):
    fx, fz, tx, tz  float32  current segment endpoints (meters)
    t0, t1          float32  segment start and end, seconds relative to plan day
    act, dest, seg  uint8    activity (TRANSIT for trips), activity at the destination, segment index
    day             int32    plan day of the segment
Position at any time inside the segment is lerp(from, to, (t - t0) / (t1 - t0)), so nothing is ticked between
events. Work is organised in calendar windows (default one game hour, the congestion update interval when
congestion is on):

- refill (once per window): the agents whose segment ends inside the window are selected with one vectorized
  compare, and all their segments up to the window end are computed in a few large batches (one batch per
  "number of events so far", usually 1 to 4 per window). Entry i of the window table is the state after i
  events. All host to device syncs happen here, a handful per window;
- tick (any number per window): the window's events sorted by time are sliced with a searchsorted on a host
  copy of their times, and only the agents with events in the tick are written from the window table (entry =
  number of their window events <= t). About 25 kernels sized by the events of the tick, no host sync (on the
  CPU backends a boolean mask keeps only each agent's last event of the tick instead).

Long steps (step(86400), advance_to(t)) simply jump window by window. Event e in (w0, w1] of a window is
processed with the congestion multiplier of the last update <= w0 (windows end at congestion updates), so the
result is independent of the tick size and equals the closed form plans.state_at() bit for bit.
"""
from __future__ import annotations

import os
import time
import warnings
from types import SimpleNamespace

import numpy as np

from .archetypes import ArchetypeBrain, Context, weather_for_day
from .backend import Backend
from .clock import WorldClock
from .schedule import DaySchedule
from .plans import (DAY, HOME, MIN_STAY, TRANSIT, WALK_MAX_M, DETOUR, compiled_make_plan, lerp_position, make_plan,
                    q, state_at, trip_duration)
from .traffic import Traffic
from .travel import resolve as resolve_travel

STATE_FIELDS = {"fx": "f32", "fz": "f32", "tx": "f32", "tz": "f32", "t0": "f32", "t1": "f32",
                "act": "u8", "dest": "u8", "seg": "u8", "day": "i32"}


class _Stats(dict):
    """stats dict whose "events" entry is computed on read (the device counter is synced lazily)."""

    def __init__(self, events):
        super().__init__(ticks=0)
        self._ev = events

    def __getitem__(self, key):
        return self._ev() if key == "events" else super().__getitem__(key)

    def get(self, key, default=None):
        return self[key] if key == "events" or key in self else default


class Engine:
    def __init__(self, pop, B: Backend | None = None, brain: ArchetypeBrain | None = None,
                 clock: WorldClock | None = None, t_start: float = 0.0, traffic: Traffic | None = None,
                 window_s: float = 3600.0, traffic_every_s: float = 300.0, init_chunk: int = 1_000_000,
                 weather_seed: int | None = None, batch: int | None = None, compile: bool | None = None,
                 schedule: DaySchedule | None = None, travel=None):
        self.B = B or Backend("auto")
        self.travel = resolve_travel(travel)   # None: straight line trips (default); TravelTable: travel.py
        self.pop_host = pop
        self.pop = pop.to(self.B)
        self.n = pop.n
        self.brain = brain or ArchetypeBrain()
        # a schedule filled from a calendar (calendar_kr) fixes the date of game day 0: the default clock follows
        # it so weekdays match the dates; an explicit clock with another origin_date is an error
        sdate = getattr(schedule, "origin_date", "") if schedule is not None else ""
        if clock is None:
            clock = WorldClock(origin_date=sdate)
        elif sdate and clock.origin_date != sdate:
            raise ValueError(f"clock.origin_date {clock.origin_date!r} differs from schedule.origin_date {sdate!r}")
        self.clock = clock
        self.weather_seed = pop.seed if weather_seed is None else weather_seed
        self.traffic = traffic
        # regional contexts: with a schedule of G > 1 groups the day table is [G, K, P] and each agent reads the
        # row (group of its home region, archetype); without one (or G == 1) the table stays national [K, P]
        self.schedule = schedule
        self.G = schedule.n_groups if schedule is not None else 1
        self._sched_version = schedule.version if schedule is not None else 0
        if self.G > 1:
            if schedule.region_group is not None and int(pop.region.max(initial=0)) >= len(schedule.region_group):
                raise ValueError("schedule.region_group does not cover the population's region ids")
            self.pop.rgroup = self.B.asarray(schedule.agent_groups(pop.region))
        self.window_s = window_s
        self.traffic_every_s = traffic_every_s
        self._tables: dict[int, object] = {}
        self._stack: dict[int, object] = {}
        self.now = float(t_start)
        # agents per plan call inside a refill: big on CUDA (launch bound), small on the CPU (numpy temporaries
        # stay in cache: 2048 is about twice as fast as 500k)
        if batch is None:
            batch = 500_000 if self.B.is_cuda else (2048 if self.B.kind == "numpy" else 16384)
        self.batch = int(batch)
        self._events_base, self._win_events = 0, 0
        self._make_plan, self._plan_pop = make_plan, self.pop
        if compile is None:
            compile = self.B.is_cuda and os.environ.get("NSIM_COMPILE", "1") != "0"
        self.compile_s = 0.0
        if compile:
            t0 = time.perf_counter()
            self._use_compiled()
            self.compile_s = time.perf_counter() - t0
        self.stats = _Stats(self._events)
        self._init_state(init_chunk)
        self._w1 = None
        if self.traffic is not None:
            self._update_traffic()

    def _use_compiled(self):
        """Switch plan evaluation to the torch.compile'd make_plan, compiled and warmed up here (not during a
        tick). Falls back to eager if compilation fails."""
        B = self.B
        try:
            f = compiled_make_plan()
            # batch and population sizes are marked dynamic up front, so there is a single compile, here, with a
            # large size hint (the generated kernel's block size is tuned for the hint: a tiny warm up batch would
            # give a kernel about 10 times slower on million row batches)
            import torch
            mark = torch._dynamo.maybe_mark_dynamic
            for name in self.pop_host.STATIC_FIELDS:
                mark(getattr(self.pop, name), 0)
            # the seed goes in as a 0-d tensor: as a Python int it is a guarded constant, a second seed in the same
            # process would turn it into a symbolic int, which Inductor mistypes in the hash xor
            pp = SimpleNamespace(**vars(self.pop))
            pp.seed = B.asarray(np.array(self.pop.seed, np.int64))
            n = 1 << 18
            ids = B.arange(n) % self.n
            days = B.cast(ids % 2, "i64")
            table, tidx = self._tables_for(days, ids)
            for t in (ids, days, tidx):
                mark(t, 0)
            f(B, pp, ids, days, table, tidx)
            B.synchronize()
            self._make_plan, self._plan_pop = f, pp
        except Exception as ex:  # pragma: no cover - depends on the torch / triton install
            warnings.warn(f"nationsim: torch.compile of make_plan failed, using eager ({type(ex).__name__}: {ex})")
            self._make_plan, self._plan_pop = make_plan, self.pop

    # tables ---------------------------------------------------------------------------------------
    def _base_context(self, day: int) -> Context:
        return Context(self.clock.weekday_of_day(day), weather_for_day(self.weather_seed, day))

    def context(self, day: int) -> Context:
        """National context of a plan day (schedule national overrides applied)."""
        base = self._base_context(day)
        return base if self.schedule is None else self.schedule.national_context(day, base)

    def contexts(self, day: int) -> list[Context]:
        """Context per region group (one entry without a schedule)."""
        if self.schedule is None:
            return [self.context(day)]
        return self.schedule.contexts(day, self._base_context(day))

    def _check_schedule(self):
        if self.schedule is not None and self.schedule.version != self._sched_version:
            self._sched_version = self.schedule.version
            self._tables, self._stack = {}, {}

    def table(self, day: int):
        """Archetype table of a plan day: [K, P] (national), or [G, K, P] with a regional schedule (G > 1)."""
        self._check_schedule()
        t = self._tables.get(day)
        if t is None:
            if self.G == 1:
                t = self.brain.table(self.context(day))
            else:
                t = np.stack([self.brain.table(c) for c in self.contexts(day)])
            if self.schedule is not None and self.schedule.visit_mix:
                t = self.schedule.adjust_visits(day, t)
            t = self.B.asarray(t)
            self._tables[day] = t
        return t

    def _tables_for(self, days, ids):
        """Day tables stacked for plan days around the current time, indexed per agent without a host sync.
        Due agents always have plan days in [dc - 1, dc + 2] with dc the current day (see module notes).
        Regional: the stack is [4 * G, K, P] (day major) and the index is day slot * G + group of the agent, so
        make_plan still reads its row with one gather table[idx, arch]."""
        B = self.B
        self._check_schedule()
        dc = int(np.floor(self.now / DAY))
        st = self._stack.get(dc)
        if st is None:
            st = np.stack([B.to_numpy(self.table(d)) for d in range(dc - 1, dc + 3)])
            st = B.asarray(st.reshape((-1,) + st.shape[-2:]))
            self._stack = {dc: st}
        slot = B.clip(days - (dc - 1), 0, 3)
        if self.G == 1:
            return st, slot
        return st, slot * self.G + B.cast(self.pop.rgroup[ids], "i64")

    # state ----------------------------------------------------------------------------------------
    def _init_state(self, chunk: int):
        B = self.B
        self.s = {k: B.zeros(self.n, dt) for k, dt in STATE_FIELDS.items()}
        for a in range(0, self.n, chunk):
            ids = B.arange(min(chunk, self.n - a)) + a
            st = state_at(B, self.pop, ids, self.now, self.table, self.travel)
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
        B, s = self.B, self.s
        g = (lambda a: a) if ids is None else (lambda a: a[ids])
        base = B.cast(g(s["day"]), "f64") * DAY
        return lerp_position(
            B,
            B.cast(g(s["fx"]), "f64"),
            B.cast(g(s["fz"]), "f64"),
            B.cast(g(s["tx"]), "f64"),
            B.cast(g(s["tz"]), "f64"),
            base + B.cast(g(s["t0"]), "f64"),
            base + B.cast(g(s["t1"]), "f64"),
            t,
        )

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
    def _next_segment(self, ids, day, seg, tend):
        """Next segment of agents ids whose current segment (plan day, index) ends at tend (f64, relative to
        the plan day). Pure and vectorized, no host sync. Returns the state fields in their storage dtypes."""
        B = self.B
        n = ids.shape[0]
        rows = B.arange(n)
        # one plan evaluation for the current and the next plan day (halves kernel launches)
        both = B.cat([day, day + 1])
        both_ids = B.cat([ids, ids])
        table, tidx = self._tables_for(both, both_ids)
        pp = self._make_plan(B, self._plan_pop, both_ids, both, table, tidx)
        p = {k: v[:n] for k, v in pp.items()}
        pr = {k: v[n:] for k, v in pp.items()}
        m = p["m"]
        j = seg // 2
        trip = (seg % 2) == 1
        jn = B.minimum(j + 1, 7)
        # stay j ended -> trip j
        fx, fz = p["x"][rows, j], p["z"][rows, j]
        nx, nz = p["x"][rows, jn], p["z"][rows, jn]
        dur, walk = trip_duration(B, fx, fz, nx, nz, p["speed"], self.travel)
        if self.traffic is not None:
            dur = dur * B.where(walk, 1.0, self.traffic.multiplier(fx, fz, nx, nz))
        trip_t1 = q(B, tend + dur)
        # trip j ended -> stay j + 1
        stay_t1 = q(B, B.maximum(p["dep"][rows, jn], tend + MIN_STAY))
        new_act = p["act"][rows, jn]
        # final home reached (or a day without trips ended) -> stay 0 of the next plan day. Computed for every
        # due agent and merged with where(): avoids boolean splits, which force a device to host sync.
        roll = B.where(trip, jn == m - 1, m == 1)
        rt0 = q(B, tend - DAY)
        rt1 = B.where(pr["m"] == 1, DAY, q(B, B.maximum(pr["dep"][:, 0], rt0 + MIN_STAY)))
        hx, hz = pr["x"][:, 0], pr["z"][:, 0]
        w = B.where
        new = {"fx": w(roll, hx, w(trip, nx, fx)), "fz": w(roll, hz, w(trip, nz, fz)),
               "tx": w(roll, hx, nx), "tz": w(roll, hz, nz), "t0": w(roll, rt0, tend),
               "t1": w(roll, rt1, w(trip, stay_t1, trip_t1)), "act": w(roll, HOME, w(trip, new_act, TRANSIT)),
               "dest": w(roll, HOME, new_act), "seg": w(roll, 0, seg + 1), "day": w(roll, day + 1, day)}
        return {k: B.cast(v, STATE_FIELDS[k]) for k, v in new.items()}

    def _refill(self):
        """Plan the whole window (w0, w1] at once.

        Agents with an event in the window (abs t1 <= w1) form the window set Wi. Their segments are advanced
        in a few big batches until every one ends after w1; entry i of the window holds the state after i
        events (entry 0 = state at w0). Inside the window nothing depends on other agents (the congestion
        multiplier only changes at window ends), so the result is the same as processing events one by one.
        Host syncs happen here only (a few per window), never per tick."""
        B, s = self.B, self.s
        w0 = self.now
        win = self.window_s if self.traffic is None else min(self.window_s, self.traffic_every_s)
        w1 = (np.floor(w0 / win) + 1.0) * win
        self._w1 = w1
        t1 = self.abs_t1()
        wi = B.nonzero(t1 <= w1)
        nw = int(wi.shape[0])
        ent = [{k: s[k][wi] for k in STATE_FIELDS}]
        tt = [t1[wi]]
        acts = []
        while True:
            act = B.nonzero(tt[-1] <= w1)
            na = int(act.shape[0])
            if na == 0:
                break
            if len(acts) >= 64:
                raise RuntimeError("event loop did not converge (zero length segments?)")
            acts.append(act)
            prev = ent[-1]
            nxt = {k: B.copy(v) for k, v in prev.items()}
            for a in range(0, na, self.batch):
                sub = act[a:a + self.batch]
                new = self._next_segment(wi[sub], B.cast(prev["day"][sub], "i64"), B.cast(prev["seg"][sub], "i64"),
                                         B.cast(prev["t1"][sub], "f64"))
                for k, v in new.items():
                    nxt[k][sub] = v
            tn = B.copy(tt[-1])
            tn[act] = B.cast(nxt["day"][act], "f64") * DAY + B.cast(nxt["t1"][act], "f64")
            ent.append(nxt)
            tt.append(tn)
        self._win_events = sum(int(a.shape[0]) for a in acts)
        self._wi, self._nw, self._L = wi, nw, len(acts)
        # flat [(L + 1) * nw] tables: entry i of window agent a at i * nw + a
        self._F = {k: B.cat([e[k] for e in ent]) for k in STATE_FIELDS}
        del ent
        # entry end times [L, nw] (entry L always ends after w1) and the event list sorted by time: event i
        # (entry i - 1 -> i) of agent a happens at tt[i - 1][a]. The sorted times are copied to the host once
        # per window, so a tick finds its slice with a host searchsorted and never waits for the device.
        self._T = B.stack0(tt[:-1]) if acts else None
        if acts:
            ev_a = B.cat(acts)
            ev_t = B.cat([tt[i][a] for i, a in enumerate(acts)])
            order = B.argsort(ev_t)
            self._ev_a = ev_a[order]
            if not B.is_cuda:
                self._ev_i = B.cat([B.full(int(a.shape[0]), i + 1, "i64") for i, a in enumerate(acts)])[order]
                self._ev_end = B.cat([tt[i + 1][a] for i, a in enumerate(acts)])[order]
            self._ev_t_host = B.to_numpy(ev_t[order])
        self._ev_ptr = 0

    def _materialize(self, b: float):
        """Write the state at time b (inside the current window) for the agents with events since the last
        call. Work is proportional to those events; no host sync on any backend."""
        B, s = self.B, self.s
        if self._L == 0:
            return
        lo = self._ev_ptr
        hi = int(np.searchsorted(self._ev_t_host, b, side="right"))
        if hi <= lo:
            return
        a = self._ev_a[lo:hi]
        if self.B.is_cuda:
            # entry at b = number of the agent's window events <= b; an agent listed twice gets the same value
            # twice, so the scatter stays deterministic without a boolean mask (which would sync)
            k = B.sum0(self._T[:, a] <= b)
        else:
            # CPU: keep only the last event of each agent in the slice (its resulting entry ends after b);
            # contiguous slices instead of a [L, n] gather
            keep = self._ev_end[lo:hi] > b
            a, k = a[keep], self._ev_i[lo:hi][keep]
        idx = k * self._nw + a
        rows = self._wi[a]
        for f in STATE_FIELDS:
            s[f][rows] = self._F[f][idx]
        self._events_base += hi - lo
        self._ev_ptr = hi

    def _events(self) -> int:
        return self._events_base

    def step(self, dt: float):
        """Advance the world by dt game seconds (any dt: a long step jumps window by window)."""
        target = self.now + dt
        eps = 1e-9
        while self.now < target - eps:
            if self._w1 is None or self.now >= self._w1 - eps:
                self._refill()
            b = min(target, self._w1)
            self._materialize(b)
            self.now = b
            if self.traffic is not None and abs(b / self.traffic_every_s - round(b / self.traffic_every_s)) < 1e-9:
                self._update_traffic()
        self.stats["ticks"] += 1

    def advance_to(self, t: float):
        """Simulate straight to absolute game time t (no intermediate ticks)."""
        if t > self.now:
            self.step(t - self.now)

    def run_until(self, t: float, tick: float = 60.0, on_tick=None, sync: bool = True):
        """Tick until t. Returns per tick wall latencies (seconds); with sync=False the device is not
        synchronised per tick, so latencies only measure host side work (the throughput mode)."""
        lat = []
        while self.now < t - 1e-9:
            t0 = time.perf_counter()
            self.step(min(tick, t - self.now))
            if sync:
                self.B.synchronize()
            lat.append(time.perf_counter() - t0)
            if on_tick:
                on_tick(self)
        return lat

    @property
    def state_bytes_per_agent(self) -> int:
        return sum(np.dtype({"f32": np.float32, "u8": np.uint8, "i32": np.int32}[d]).itemsize
                   for d in STATE_FIELDS.values()) + self.pop_host.bytes_per_agent + (1 if self.G > 1 else 0)
