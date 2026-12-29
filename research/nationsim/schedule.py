"""Day calendar with regional overrides: per game day a national context plus overrides by region group.

A region group is a sido (regions.sido_of: "서울", "부산", "강원", ...). The engine builds, per plan day, one
archetype table per group ([G, K, P], G = number of groups, about 70 KB per day for the 17 sido) and every agent
reads its parameter row at (group of its home region, archetype) with a single gather. Without overrides every
group gets the national context, so the tables (and therefore the plans) are identical to the national table.

    sched = DaySchedule.for_regions(regions)          # groups = sido, in order of first appearance
    sched.set_day(3, event="holiday")                 # national: day 3 is a holiday everywhere
    sched.set_region(5, "부산", event="festival", event_name="Busan International Fireworks Festival")
    sched.set_region(5, "강원", weather="rain")       # rain only in Gangwon on day 5
    Engine(pop, B, schedule=sched)

Days are game day indices (WorldClock: day 0 = clock origin); a calendar date mapping is optional
(WorldClock.origin_date, DaySchedule.origin_date, calendar_kr.Calendar fills a schedule from real dates). A field left
as None keeps the default (weekday from the clock, placeholder weather_for_day, no event). A regional event sets
Context.region to the group name, so an LLM brain gets a separate cache entry and a prompt that names the region;
a weather only override keeps region "" and shares the cache entry of the national context with that weather.

Edits are meant to be made ahead of time: the engine rebuilds its tables after an edit, but segments it has
already planned (current window, about one game hour) keep the old context. The event placeholder data
(festival, holiday rows of ArchetypeBrain.rule_row) are ASSUMED, not fitted.
"""
from __future__ import annotations

from dataclasses import dataclass, replace

import numpy as np

from .archetypes import C, Context

_FIELDS = ("weather", "event", "event_name")


@dataclass(frozen=True)
class DayOverride:
    weather: str | None = None
    event: str | None = None
    event_name: str | None = None
    more: tuple = ()        # further events of the day, pairs (event, event_name)
    merge: bool = False     # add the events to the context's events instead of replacing them

    def apply(self, ctx: Context, region: str = "") -> Context:
        if self.merge or self.more:
            ctx = replace(ctx, weather=self.weather) if self.weather is not None else ctx
            events = ([(self.event or "", self.event_name or "")] if (self.event or self.event_name) else [])
            events += [tuple(m) for m in self.more]
            if not self.merge and events:  # replace: the day's events are exactly these
                ctx = replace(ctx, event="", event_name="", region="", extra=())
            return ctx.with_events(events, region)
        # single event, replace (behaviour and keys as before multi event days)
        kw = {f: getattr(self, f) for f in _FIELDS if getattr(self, f) is not None}
        if region and (kw.get("event") or kw.get("event_name")):
            kw["region"] = region
        if "event" in kw and ctx.extra:
            kw["extra"] = ()
        return replace(ctx, **kw) if kw else ctx


class DaySchedule:
    """date (game day) -> national override + overrides by region group."""

    def __init__(self, groups, region_group=None):
        self.groups = list(groups)
        if not self.groups or len(self.groups) > 255:
            raise ValueError("need 1 to 255 region groups")
        if len(set(self.groups)) != len(self.groups):
            raise ValueError("duplicate region group")
        self.index = {g: i for i, g in enumerate(self.groups)}
        # group index per region index (population.region); default: every region in group 0
        self.region_group = None if region_group is None else np.asarray(region_group, np.uint8)
        self.origin_date = ""  # ISO date of game day 0 when filled from a calendar (calendar_kr), "" otherwise
        self.national: dict[int, DayOverride] = {}
        self.regional: dict[int, dict[int, DayOverride]] = {}
        self.visit_mix = {}
        self.version = 0

    @classmethod
    def for_regions(cls, regions) -> "DaySchedule":
        from .regions import sido_of
        sido = sido_of(regions)
        groups = list(dict.fromkeys(sido))
        idx = {g: i for i, g in enumerate(groups)}
        return cls(groups, np.array([idx[s] for s in sido], np.uint8))

    @property
    def n_groups(self) -> int:
        return len(self.groups)

    def agent_groups(self, region: np.ndarray) -> np.ndarray:
        """uint8 group per agent from population.region (int16 region index)."""
        if self.region_group is None:
            return np.zeros(len(region), np.uint8)
        return self.region_group[np.asarray(region, np.int64)]

    def set_visit_mix(self, plans):
        """Replace sealed daily mixes on the simulation thread. Never mutate cached brain rows."""
        if plans is not self.visit_mix and plans != self.visit_mix:
            self.visit_mix = plans
            self.version += 1

    def adjust_visits(self, day, table):
        """Assumed substitution across discretionary choices, at most 2 percentage points.

        Preserve each row's sum of three propensities. This is not a promise of
        equal trip counts, since lunch and daytime outings have different eligibility.
        """
        mix = self.visit_mix.get(day)
        if not mix:
            return table
        out = table.copy()
        cols = [C["lunch_out_p"], C["evening_p"], C["outing_p"]]
        for area, scores in mix.items():
            group = self.index.get(area)
            if group is None:
                continue
            rows = out[group] if self.n_groups > 1 else out
            p = rows[:, cols]
            w = p * (1 - p)
            score = np.array([scores.get(k, 0) for k in ("meal", "meet", "walk")]) / 100
            # Model assumption: a stronger local job market makes eating out
            # at lunch a little more attractive. Percentage change relative
            # to initial employment, not a fresh weekly growth rate.
            if "jobsChangePct" in scores:
                score[0] += max(-0.20, min(0.20, 0.08 * scores["jobsChangePct"]))
                score /= max(1.0, score.max() - score.min())
            weight = w.sum(axis=1, keepdims=True)
            mean = (w * score).sum(axis=1, keepdims=True) / np.where(weight > 0, weight, 1)
            rows[:, cols] = p + 0.08 * w * (score - mean)
        return out

    def set_day(self, day: int, weather=None, event=None, event_name=None, more=()):
        """National override of a day. more: further national events, pairs (event, event_name)."""
        self.national[int(day)] = DayOverride(weather, event, event_name, tuple(more))
        self.version += 1
        return self

    def set_region(self, day: int, group: str, weather=None, event=None, event_name=None, more=(), merge=False):
        """Override of a day for one region group. merge=False (default): the regional event replaces the national
        one (as before). merge=True: it is added to the national events (a national holiday plus a regional
        festival); see Context.with_events."""
        if group not in self.index:
            raise KeyError(f"unknown region group {group!r}")
        self.regional.setdefault(int(day), {})[self.index[group]] = DayOverride(weather, event, event_name,
                                                                               tuple(more), bool(merge))
        self.version += 1
        return self

    def has_regional(self, day: int | None = None) -> bool:
        if day is None:
            return any(self.regional.values())
        return bool(self.regional.get(int(day)))

    def national_context(self, day: int, base: Context) -> Context:
        o = self.national.get(int(day))
        return o.apply(base) if o else base

    def contexts(self, day: int, base: Context) -> list[Context]:
        """One context per group (national context where a group has no override)."""
        nat = self.national_context(day, base)
        out = [nat] * self.n_groups
        for g, o in self.regional.get(int(day), {}).items():
            out[g] = o.apply(nat, self.groups[g])
        return out
