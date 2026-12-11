"""Behaviour archetypes (AgentTorch "LLM archetypes" idea, arXiv 2409.10568).

Behaviour parameters live in a small K x P table, not per agent. Every agent carries one uint8 archetype id.
A Brain turns a day context (weekday, weather, event) into the table used for that day's plans.

- ArchetypeBrain: deterministic rule based table (default, used by tests).
- LLMArchetypeBrain: optional. Asks an OpenAI compatible chat endpoint to adjust each archetype's row for the
  context, with an on disk cache keyed by (archetype, base row, context, model). Disabled unless the base URL
  environment variable NSIM_LLM_BASE_URL is set; any failure falls back to the rule row. Never needed by tests.

All numbers below are ASSUMPTIONS (plausible Korean daily rhythms), not fitted. Fitting target: the Korean
Time Use Survey and household travel surveys (departure time histograms by age and role).
"""
from __future__ import annotations

import hashlib
import json
import os
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np

ROLES = ("worker", "student", "child", "retiree", "homemaker", "self_employed")
WORKER, STUDENT, CHILD, RETIREE, HOMEMAKER, SELF_EMPLOYED = range(6)
VARIANTS = ("standard", "early", "late", "long_hours", "homebody", "social", "outdoors", "car")
N_VARIANTS = len(VARIANTS)
K = 64  # table rows; archetype id = role * 8 + variant (48 used, 16 spare)

COLS = ("dep_mean_h", "dep_sd_h", "end_mean_h", "end_sd_h", "commute_p", "lunch_out_p", "evening_p",
        "evening_start_h", "evening_dur_h", "outing_p", "outing_start_h", "outing_dur_h", "speed_scale",
        "shop_radius_m", "leisure_radius_m", "weather_sens")
C = {name: i for i, name in enumerate(COLS)}
P = len(COLS)

# Bounds used to clamp any brain output (LLM included).
BOUNDS = {
    "dep_mean_h": (5.0, 11.5), "dep_sd_h": (0.05, 2.0), "end_mean_h": (12.0, 22.0), "end_sd_h": (0.05, 2.0),
    "commute_p": (0.0, 1.0), "lunch_out_p": (0.0, 1.0), "evening_p": (0.0, 1.0), "evening_start_h": (16.0, 22.0),
    "evening_dur_h": (0.2, 4.0), "outing_p": (0.0, 1.0), "outing_start_h": (6.0, 16.0), "outing_dur_h": (0.2, 5.0),
    "speed_scale": (0.5, 2.0), "shop_radius_m": (100.0, 5000.0), "leisure_radius_m": (100.0, 10000.0),
    "weather_sens": (0.0, 1.0),
}

# Base row per role (weekday, clear weather). ASSUMED.
_BASE = {
    WORKER:        dict(dep_mean_h=7.9, dep_sd_h=0.6, end_mean_h=18.7, end_sd_h=0.8, commute_p=0.95, lunch_out_p=0.7,
                        evening_p=0.35, evening_start_h=19.0, evening_dur_h=1.5, outing_p=0.3, outing_start_h=11.0,
                        outing_dur_h=1.5, speed_scale=1.0, shop_radius_m=600, leisure_radius_m=1500, weather_sens=0.5),
    STUDENT:       dict(dep_mean_h=7.6, dep_sd_h=0.4, end_mean_h=16.6, end_sd_h=1.2, commute_p=0.97, lunch_out_p=0.2,
                        evening_p=0.5, evening_start_h=17.5, evening_dur_h=2.5, outing_p=0.3, outing_start_h=12.0,
                        outing_dur_h=2.0, speed_scale=0.8, shop_radius_m=800, leisure_radius_m=1500, weather_sens=0.4),
    CHILD:         dict(dep_mean_h=8.25, dep_sd_h=0.2, end_mean_h=14.3, end_sd_h=0.5, commute_p=0.97, lunch_out_p=0.0,
                        evening_p=0.4, evening_start_h=16.0, evening_dur_h=1.0, outing_p=0.5, outing_start_h=11.0,
                        outing_dur_h=1.5, speed_scale=0.6, shop_radius_m=300, leisure_radius_m=600, weather_sens=0.7),
    RETIREE:       dict(dep_mean_h=8.0, dep_sd_h=1.0, end_mean_h=12.0, end_sd_h=1.0, commute_p=0.0, lunch_out_p=0.0,
                        evening_p=0.3, evening_start_h=17.3, evening_dur_h=1.2, outing_p=0.65, outing_start_h=9.5,
                        outing_dur_h=1.5, speed_scale=0.7, shop_radius_m=500, leisure_radius_m=1200, weather_sens=0.8),
    HOMEMAKER:     dict(dep_mean_h=8.0, dep_sd_h=1.0, end_mean_h=12.0, end_sd_h=1.0, commute_p=0.0, lunch_out_p=0.0,
                        evening_p=0.35, evening_start_h=17.3, evening_dur_h=1.0, outing_p=0.75, outing_start_h=10.6,
                        outing_dur_h=1.5, speed_scale=0.8, shop_radius_m=700, leisure_radius_m=1200, weather_sens=0.6),
    SELF_EMPLOYED: dict(dep_mean_h=9.4, dep_sd_h=0.5, end_mean_h=21.0, end_sd_h=0.6, commute_p=0.9, lunch_out_p=0.1,
                        evening_p=0.1, evening_start_h=21.5, evening_dur_h=0.8, outing_p=0.3, outing_start_h=11.0,
                        outing_dur_h=1.0, speed_scale=0.9, shop_radius_m=400, leisure_radius_m=1000, weather_sens=0.3),
}
# Share of each variant inside a role (used by population.py). ASSUMED.
VARIANT_MIX = np.array([0.40, 0.12, 0.10, 0.10, 0.10, 0.08, 0.05, 0.05])
# Weekend commute probability factor per role.
_WEEKEND_COMMUTE = {WORKER: 0.12, STUDENT: 0.05, CHILD: 0.0, RETIREE: 0.0, HOMEMAKER: 0.0, SELF_EMPLOYED: 0.7}


def _variant(row: dict, v: int) -> dict:
    r = dict(row)
    if v == 1:
        r["dep_mean_h"] -= 0.8; r["end_mean_h"] -= 0.6
    elif v == 2:
        r["dep_mean_h"] += 1.0; r["end_mean_h"] += 1.0; r["evening_start_h"] += 1.0
    elif v == 3:
        r["end_mean_h"] += 1.6; r["evening_p"] *= 0.6
    elif v == 4:
        r["evening_p"] *= 0.4; r["outing_p"] *= 0.5; r["lunch_out_p"] *= 0.5
    elif v == 5:
        r["evening_p"] = min(1.0, r["evening_p"] * 1.7); r["evening_dur_h"] *= 1.4
    elif v == 6:
        r["outing_p"] = min(1.0, r["outing_p"] * 1.3); r["leisure_radius_m"] *= 2.5; r["outing_dur_h"] *= 1.3
    elif v == 7:
        r["speed_scale"] *= 1.4; r["shop_radius_m"] *= 2.0
    return r


@dataclass(frozen=True)
class Context:
    weekday: int = 0          # 0 = Monday
    weather: str = "clear"    # clear | rain | snow | heat
    event: str = ""           # "" | holiday | festival | ...

    @property
    def key(self) -> str:
        return f"{self.weekday}|{self.weather}|{self.event}"


def clamp_row(row: np.ndarray) -> np.ndarray:
    out = row.astype(np.float32).copy()
    for name, (lo, hi) in BOUNDS.items():
        out[C[name]] = min(hi, max(lo, float(out[C[name]])))
    return out


def base_table() -> np.ndarray:
    t = np.zeros((K, P), np.float32)
    for role, row in _BASE.items():
        for v in range(N_VARIANTS):
            r = _variant(row, v)
            t[role * N_VARIANTS + v] = clamp_row(np.array([r[c] for c in COLS], np.float32))
    for a in range(len(ROLES) * N_VARIANTS, K):  # spare rows copy the standard worker
        t[a] = t[0]
    return t


def role_of_archetype(a: int) -> int:
    return min(a // N_VARIANTS, len(ROLES) - 1)


class ArchetypeBrain:
    """Rule based archetype table for a day context. Deterministic."""

    def __init__(self):
        self._base = base_table()
        self._cache: dict[str, np.ndarray] = {}

    def rule_row(self, a: int, ctx: Context) -> np.ndarray:
        r = self._base[a].astype(np.float64).copy()
        role = role_of_archetype(a)
        weekend = ctx.weekday >= 5 or ctx.event == "holiday"
        if weekend:
            r[C["commute_p"]] *= _WEEKEND_COMMUTE.get(role, 0.0)
            r[C["outing_p"]] = min(1.0, r[C["outing_p"]] + 0.25)
            r[C["outing_start_h"]] = min(14.0, r[C["outing_start_h"]] + 2.0)
            r[C["outing_dur_h"]] *= 1.8
            r[C["evening_p"]] = min(1.0, r[C["evening_p"]] + 0.1)
            r[C["evening_start_h"]] += 1.0
            r[C["evening_dur_h"]] *= 1.5
        s = r[C["weather_sens"]]
        damp = {"rain": 0.5, "snow": 0.7, "heat": 0.3}.get(ctx.weather, 0.0) * s
        r[C["evening_p"]] *= 1.0 - damp
        r[C["outing_p"]] *= 1.0 - damp
        r[C["lunch_out_p"]] *= 1.0 - 0.5 * damp
        if ctx.weather in ("rain", "snow"):
            r[C["speed_scale"]] *= 0.9
        if ctx.event == "festival":
            r[C["evening_p"]] = min(1.0, r[C["evening_p"]] + 0.2)
            r[C["evening_dur_h"]] *= 1.3
            r[C["leisure_radius_m"]] *= 2.0
        return clamp_row(r)

    def table(self, ctx: Context) -> np.ndarray:
        t = self._cache.get(ctx.key)
        if t is None:
            t = np.stack([self.rule_row(a, ctx) for a in range(K)]).astype(np.float32)
            self._cache[ctx.key] = t
        return t


class LLMArchetypeBrain(ArchetypeBrain):
    """Re-derives archetype rows with an OpenAI compatible chat endpoint. OPTIONAL, disabled by default.

    Environment: NSIM_LLM_BASE_URL (for example http://gpu-host:8000/v1), NSIM_LLM_MODEL, NSIM_LLM_API_KEY.
    transport: callable(url, payload_dict, headers) -> response_dict; injectable for tests (no network).
    """

    def __init__(self, cache_dir: str | Path = "out/nationsim-llm-cache", base_url: str | None = None,
                 model: str | None = None, transport=None, timeout: float = 30.0):
        super().__init__()
        self.base_url = (base_url if base_url is not None else os.environ.get("NSIM_LLM_BASE_URL", "")).rstrip("/")
        self.model = model or os.environ.get("NSIM_LLM_MODEL", "default")
        self.cache_dir = Path(cache_dir)
        self.transport = transport or self._http
        self.timeout = timeout
        self.calls = 0

    @property
    def enabled(self) -> bool:
        return bool(self.base_url)

    def _http(self, url: str, payload: dict, headers: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:  # noqa: S310 (explicit opt in URL)
            return json.loads(resp.read())

    def _cache_key(self, a: int, base: np.ndarray, ctx: Context) -> str:
        blob = json.dumps({"a": a, "row": [round(float(v), 4) for v in base], "ctx": ctx.key, "model": self.model})
        return hashlib.sha256(blob.encode()).hexdigest()[:32]

    def _prompt(self, a: int, base: np.ndarray, ctx: Context) -> list[dict]:
        role = ROLES[role_of_archetype(a)]
        variant = VARIANTS[a % N_VARIANTS]
        params = {c: round(float(base[i]), 3) for i, c in enumerate(COLS)}
        return [
            {"role": "system", "content": "You calibrate daily activity parameters for a synthetic population of "
             "South Korea. Reply with one JSON object using exactly the given keys and numeric values."},
            {"role": "user", "content": json.dumps({
                "archetype": f"{role}/{variant}", "weekday": ctx.weekday, "weather": ctx.weather,
                "event": ctx.event, "bounds": BOUNDS, "current_parameters": params,
                "task": "Adjust the parameters for this day context. Keep values inside bounds."})},
        ]

    def llm_row(self, a: int, ctx: Context) -> np.ndarray:
        base = self.rule_row(a, ctx)
        if not self.enabled:
            return base
        key = self._cache_key(a, base, ctx)
        path = self.cache_dir / f"{key}.json"
        if path.exists():
            data = json.loads(path.read_text("utf8"))
        else:
            headers = {"Content-Type": "application/json"}
            api_key = os.environ.get("NSIM_LLM_API_KEY")
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"
            payload = {"model": self.model, "messages": self._prompt(a, base, ctx), "temperature": 0,
                       "response_format": {"type": "json_object"}}
            try:
                self.calls += 1
                resp = self.transport(self.base_url + "/chat/completions", payload, headers)
                data = json.loads(resp["choices"][0]["message"]["content"])
            except Exception:
                return base  # any failure: keep the rule row, do not cache
            self.cache_dir.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(data), "utf8")
        row = base.astype(np.float64).copy()
        for i, c in enumerate(COLS):
            v = data.get(c) if isinstance(data, dict) else None
            if isinstance(v, (int, float)):
                row[i] = float(v)
        return clamp_row(row)

    def table(self, ctx: Context) -> np.ndarray:
        if not self.enabled:
            return super().table(ctx)
        t = self._cache.get(ctx.key)
        if t is None:
            t = np.stack([self.llm_row(a, ctx) for a in range(K)]).astype(np.float32)
            self._cache[ctx.key] = t
        return t


def weather_for_day(seed: int, day: int) -> str:
    """Deterministic placeholder weather (25 percent rain, 5 percent heat). Replace with KMA observations."""
    h = (seed * 0x9E3779B1 + day * 0x85EBCA77) & 0xFFFFFFFF
    h ^= h >> 15
    h = (h * 0x2C1B3C6D) & 0xFFFFFFFF
    h ^= h >> 12
    u = h / 4294967296.0
    return "rain" if u < 0.25 else "heat" if u < 0.30 else "clear"
