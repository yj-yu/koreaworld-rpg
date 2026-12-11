"""Behaviour archetypes (AgentTorch "LLM archetypes" idea, arXiv 2409.10568).

Behaviour parameters live in a small K x P table, not per agent. Every agent carries one uint8 archetype id.
A Brain turns a day context (weekday, weather, event) into the table used for that day's plans.

- ArchetypeBrain: deterministic rule based table (default, used by tests).
- LLMArchetypeBrain: optional. Asks a chat model (OpenAI compatible endpoint, or a local transformers model via
  llm_local.py) for ten bounded behaviour factors per archetype and day context (strict JSON, see FACTORS); the
  factors are clamped, applied to the archetype's weekday baseline, and the row is clamped to BOUNDS and to a
  trust region around the rule row, and cached on disk in one JSON file keyed by (archetype,
  context, prompt version). Disabled unless a backend, NSIM_LLM_BASE_URL or a cache file is given; any failure
  falls back to the rule row. Tests use the committed example cache or a stub, never a model.

All numbers below are ASSUMPTIONS (plausible Korean daily rhythms), not fitted. Fitting target: the Korean
Time Use Survey and household travel surveys (departure time histograms by age and role).
"""
from __future__ import annotations

import hashlib
import json
import os
import urllib.request
from dataclasses import dataclass, replace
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
# School vacation commute factor (children and students). ASSUMED: after school care, hagwon and university
# vacations keep part of the trips.
_VACATION_COMMUTE = {STUDENT: 0.4, CHILD: 0.15}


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
    event_name: str = ""      # optional, for the LLM prompt (for example "Busan International Fireworks Festival")
    region: str = ""          # optional region the event happens in (the table then applies to that region)
    # further events of the same day, sorted ((event, event_name, region), ...); empty for a day with one event
    # (for example a national holiday plus a regional festival: event="holiday", extra=(("festival", name, "부산"),))
    extra: tuple = ()

    @property
    def key(self) -> str:
        k = f"{self.weekday}|{self.weather}|{self.event}"
        k = k + f"|{self.event_name}|{self.region}" if (self.event_name or self.region) else k
        # contexts with a single event keep their old keys (LLM cache entries stay valid)
        return k + "|+" + "+".join("/".join(e) for e in self.extra) if self.extra else k

    @property
    def kinds(self) -> frozenset:
        """Every event kind of the day (primary event and extras), for deterministic merging into the table."""
        return frozenset([self.event] + [e[0] for e in self.extra]) - {""}

    def with_events(self, events, region: str = "") -> "Context":
        """Context with events (pairs (event, event_name)) added: the first becomes the primary event when there is
        none yet, the others go to extra (sorted, duplicates dropped). Deterministic and order independent for the
        extras."""
        items = [(str(e), str(n or ""), region) for e, n in events if e or n]
        if not items:
            return self
        ctx = self
        if not ctx.event:
            e, n, r = items.pop(0)
            ctx = replace(ctx, event=e, event_name=n, region=r or ctx.region)
        prim = (ctx.event, ctx.event_name, ctx.region)
        extra = tuple(sorted({x for x in list(ctx.extra) + items if x != prim}))
        return replace(ctx, extra=extra)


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
        kinds = ctx.kinds  # merged events: each kind applies once, in this fixed order
        weekend = ctx.weekday >= 5 or "holiday" in kinds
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
        if "festival" in kinds:
            r[C["evening_p"]] = min(1.0, r[C["evening_p"]] + 0.2)
            r[C["evening_dur_h"]] *= 1.3
            r[C["leisure_radius_m"]] *= 2.0
        if "vacation" in kinds and role in _VACATION_COMMUTE:  # school vacation (ASSUMED: care, hagwon remain)
            r[C["commute_p"]] *= _VACATION_COMMUTE[role]
            r[C["outing_p"]] = min(1.0, r[C["outing_p"]] + 0.15)
            r[C["outing_dur_h"]] *= 1.3
        return clamp_row(r)

    def table(self, ctx: Context) -> np.ndarray:
        t = self._cache.get(ctx.key)
        if t is None:
            t = np.stack([self.rule_row(a, ctx) for a in range(K)]).astype(np.float32)
            self._cache[ctx.key] = t
        return t


USED = len(ROLES) * N_VARIANTS   # archetype rows actually used by population.py (the rest are spare)
PROMPT_VERSION = 3
WEEKDAY_NAMES = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
ROLE_TEXT = {
    "worker": "salaried employee aged 25 to 64 who commutes to an office or workplace",
    "student": "secondary school or university student aged 13 to 24, after school academy (hagwon) common",
    "child": "child aged 6 to 12 attending elementary school, moves with a parent nearby",
    "retiree": "retired person aged 65 or more, no commute, morning outings",
    "homemaker": "person managing a household, no commute, shopping and errands in the neighbourhood",
    "self_employed": "small shop or restaurant owner, opens late morning and works until late evening",
}
VARIANT_TEXT = {
    "standard": "typical schedule", "early": "early riser, starts and ends earlier",
    "late": "late schedule, starts and ends later", "long_hours": "works or studies long hours",
    "homebody": "rarely goes out", "social": "often goes out in the evening",
    "outdoors": "likes outings and parks, travels further for leisure", "car": "drives a car, faster trips, wider range",
}
COL_TEXT = {
    "dep_mean_h": "mean hour leaving home for work or school", "dep_sd_h": "spread of that hour",
    "end_mean_h": "mean hour work or school ends", "end_sd_h": "spread of that hour",
    "commute_p": "probability of going to work or school today", "lunch_out_p": "probability of lunch outside",
    "evening_p": "probability of an evening outing", "evening_start_h": "evening outing start hour",
    "evening_dur_h": "evening outing hours", "outing_p": "probability of a daytime outing",
    "outing_start_h": "daytime outing start hour", "outing_dur_h": "daytime outing hours",
    "speed_scale": "travel speed factor", "shop_radius_m": "typical distance to shops in meters",
    "leisure_radius_m": "typical distance to leisure places in meters",
    "weather_sens": "how much bad weather keeps this person at home",
}


def archetype_name(a: int) -> str:
    return f"{ROLES[role_of_archetype(a)]}/{VARIANTS[a % N_VARIANTS]}"


def describe_context(ctx: Context) -> dict:
    day = WEEKDAY_NAMES[ctx.weekday % 7] + (" (weekend)" if ctx.weekday >= 5 else " (weekday)")
    d = {"day": day, "weather": ctx.weather}
    if ctx.event:
        ev = ctx.event_name or ctx.event
        d["event"] = ev + (f", in {ctx.region}; the parameters apply to residents of {ctx.region}" if ctx.region else "")
    if ctx.extra:
        d["also"] = [(n or e) + (f", in {r}" if r else "") for e, n, r in ctx.extra]
    return d


# What the model answers: a few bounded behaviour factors relative to the archetype's weekday clear baseline.
# A small model handles 10 semantic knobs far better than 16 raw columns (it tends to copy raw baselines).
FACTORS = {
    "commute_factor": ((0.0, 1.2), "multiplies the probability of going to work or school"),
    "lunch_out_factor": ((0.0, 1.5), "multiplies the probability of lunch outside"),
    "outing_factor": ((0.0, 2.5), "multiplies the probability of a daytime outing"),
    "evening_factor": ((0.0, 2.5), "multiplies the probability of an evening outing"),
    "departure_shift_h": ((-2.0, 2.0), "hours added to the work or school start and end"),
    "outing_shift_h": ((-3.0, 3.0), "hours added to the daytime outing start"),
    "evening_shift_h": ((-3.0, 3.0), "hours added to the evening outing start"),
    "duration_factor": ((0.5, 2.0), "multiplies outing and evening durations"),
    "leisure_radius_factor": ((0.5, 4.0), "multiplies how far the person travels for leisure"),
    "speed_factor": ((0.6, 1.2), "multiplies travel speed"),
}
MIN_FACTORS = 6
DAY_NOTE = {False: "weekday: offices and schools open", True: "weekend: schools and most offices closed"}


def build_messages(a: int, ctx: Context, ref: np.ndarray) -> list[dict]:
    """Compact prompt: person, context, the person's weekday clear baseline and the factor schema; strict JSON."""
    role, variant = ROLES[role_of_archetype(a)], VARIANTS[a % N_VARIANTS]
    base = {c: round(float(ref[C[c]]), 2) for c in ("dep_mean_h", "end_mean_h", "commute_p", "lunch_out_p",
                                                     "outing_p", "outing_start_h", "evening_p", "evening_start_h")}
    ctxd = describe_context(ctx)
    ctxd["note"] = DAY_NOTE[ctx.weekday >= 5 or "holiday" in ctx.kinds]
    user = {
        "person": f"{ROLE_TEXT[role]}; {VARIANT_TEXT[variant]}",
        "context": ctxd,
        "baseline_on_a_clear_weekday": base,
        "factors [min, max, meaning]": {k: [lo, hi, m] for k, ((lo, hi), m) in FACTORS.items()},
        "task": "Decide how this person's day in the context differs from the clear weekday baseline. A factor of "
                "1 or a shift of 0 means no change. Reply with ONE JSON object: first \"reason\" (one short "
                "sentence), then every factor as a number within [min, max]. No other text.",
    }
    return [
        {"role": "system", "content": "You model daily routines of people in South Korea for a city simulation. "
         "You answer with a single strict JSON object and no other text."},
        {"role": "user", "content": json.dumps(user, separators=(",", ":"))},
    ]


def factors_to_row(f: dict, base: np.ndarray) -> np.ndarray:
    """Apply (already clamped) factors to a baseline row."""
    r = base.astype(np.float64).copy()
    r[C["commute_p"]] *= f["commute_factor"]
    r[C["lunch_out_p"]] *= f["lunch_out_factor"]
    r[C["outing_p"]] *= f["outing_factor"]
    r[C["evening_p"]] *= f["evening_factor"]
    r[C["dep_mean_h"]] += f["departure_shift_h"]
    r[C["end_mean_h"]] += f["departure_shift_h"]
    r[C["outing_start_h"]] += f["outing_shift_h"]
    r[C["evening_start_h"]] += f["evening_shift_h"]
    r[C["outing_dur_h"]] *= f["duration_factor"]
    r[C["evening_dur_h"]] *= f["duration_factor"]
    r[C["leisure_radius_m"]] *= f["leisure_radius_factor"]
    r[C["speed_scale"]] *= f["speed_factor"]
    return r


def validate_factors(data: dict | None):
    """Clamp each factor to its bounds; missing or invalid ones are neutral. None if fewer than MIN_FACTORS."""
    rep = {"valid": 0, "invalid": [], "clamped": []}
    if not isinstance(data, dict):
        return None, rep
    out = {}
    for k, ((lo, hi), _) in FACTORS.items():
        v = data.get(k)
        neutral = 1.0 if k.endswith("factor") else 0.0
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not np.isfinite(v):
            if k in data:
                rep["invalid"].append(k)
            out[k] = neutral
            continue
        x = min(hi, max(lo, float(v)))
        if abs(x - float(v)) > 1e-9:
            rep["clamped"].append(k)
        out[k] = x
        rep["valid"] += 1
    return (out if rep["valid"] >= MIN_FACTORS else None), rep


def parse_reply(text) -> dict | None:
    """First JSON object in a model reply (tolerates code fences and leading text)."""
    if isinstance(text, dict):
        return text
    if not isinstance(text, str):
        return None
    i = text.find("{")
    while i >= 0:
        depth = 0
        for j in range(i, len(text)):
            if text[j] == "{":
                depth += 1
            elif text[j] == "}":
                depth -= 1
                if depth == 0:
                    try:
                        d = json.loads(text[i:j + 1])
                        return d if isinstance(d, dict) else None
                    except ValueError:
                        break
        i = text.find("{", i + 1)
    return None


def validate_row(data: dict | None, rule: np.ndarray, max_shift: float = 0.35, min_valid: int = 8):
    """Validate a parsed reply against the rule row of the same context.

    Each value must be a finite number; it is clamped to BOUNDS and then to rule +- max_shift * (bound range)
    (trust region). Missing or invalid keys keep the rule value. Returns (row, report) or (None, report) when
    fewer than min_valid keys are usable (the caller then falls back to the rule row)."""
    rep = {"valid": 0, "invalid": [], "clamped": []}
    if not isinstance(data, dict):
        return None, rep
    row = rule.astype(np.float64).copy()
    for i, c in enumerate(COLS):
        v = data.get(c)
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not np.isfinite(v):
            if c in data:
                rep["invalid"].append(c)
            continue
        lo, hi = BOUNDS[c]
        w = max_shift * (hi - lo)
        lo2, hi2 = max(lo, float(rule[i]) - w), min(hi, float(rule[i]) + w)
        x = min(hi2, max(lo2, float(v)))
        if abs(x - float(v)) > 1e-9:
            rep["clamped"].append(c)
        row[i] = x
        rep["valid"] += 1
    if rep["valid"] < min_valid:
        return None, rep
    return clamp_row(row), rep


class HTTPChatBackend:
    """OpenAI compatible /chat/completions. transport(url, payload, headers) -> response dict (injectable)."""

    def __init__(self, base_url: str, model: str = "default", transport=None, timeout: float = 30.0):
        self.base_url, self.model, self.timeout = base_url.rstrip("/"), model, timeout
        self.transport = transport or self._http
        self.name = model

    def _http(self, url: str, payload: dict, headers: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:  # noqa: S310 (explicit opt in URL)
            return json.loads(resp.read())

    def complete_many(self, batch: list[list[dict]]) -> list[str | None]:
        headers = {"Content-Type": "application/json"}
        api_key = os.environ.get("NSIM_LLM_API_KEY")
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        out = []
        for msgs in batch:
            payload = {"model": self.model, "messages": msgs, "temperature": 0,
                       "response_format": {"type": "json_object"}}
            try:
                resp = self.transport(self.base_url + "/chat/completions", payload, headers)
                out.append(resp["choices"][0]["message"]["content"])
            except Exception:
                out.append(None)
        return out


class LLMArchetypeBrain(ArchetypeBrain):
    """Archetype rows from a chat model, validated, clamped and cached. OPTIONAL, disabled by default.

    backend: object with complete_many(list of message lists) -> list of reply strings (None on failure) and a
    name; llm_local.LocalChatBackend runs a cached Hugging Face model on the local GPU. Without a backend, the
    environment NSIM_LLM_BASE_URL (+ NSIM_LLM_MODEL, NSIM_LLM_API_KEY) selects an OpenAI compatible endpoint.
    cache_path: one JSON file (default cache_dir/llm_cache.json). read_only: never call a model, use the cache
    and fall back to rule rows (what a server does with the committed example cache).
    """

    def __init__(self, cache_dir: str | Path = "out/nationsim-llm-cache", base_url: str | None = None,
                 model: str | None = None, transport=None, timeout: float = 30.0, backend=None,
                 cache_path: str | Path | None = None, read_only: bool = False, max_shift: float = 0.35):
        super().__init__()
        url = (base_url if base_url is not None else os.environ.get("NSIM_LLM_BASE_URL", "")).rstrip("/")
        if backend is None and url and not read_only:
            backend = HTTPChatBackend(url, model or os.environ.get("NSIM_LLM_MODEL", "default"), transport, timeout)
        self.backend = None if read_only else backend
        self.cache_path = Path(cache_path) if cache_path else Path(cache_dir) / "llm_cache.json"
        self.read_only, self.max_shift = read_only, max_shift
        self.calls = 0
        self.report: dict[str, dict] = {}
        self._disk: dict | None = None
        self._has_cache_file = bool(cache_path) and self.cache_path.exists()

    @property
    def enabled(self) -> bool:
        return self.backend is not None or self._has_cache_file

    # cache --------------------------------------------------------------------------------------------
    @staticmethod
    def cache_key(a: int, ctx: Context) -> str:
        blob = json.dumps({"a": a, "name": archetype_name(a), "ctx": ctx.key, "v": PROMPT_VERSION})
        return hashlib.sha256(blob.encode()).hexdigest()[:24]

    def _load(self) -> dict:
        if self._disk is None:
            try:
                self._disk = json.loads(self.cache_path.read_text("utf8"))
                self._disk.setdefault("entries", {})
            except Exception:
                self._disk = {"entries": {}}
        return self._disk

    def _save(self):
        d = self._load()
        d.update(generated=True, prompt_version=PROMPT_VERSION, columns=list(COLS),
                 note="GENERATED by LLMArchetypeBrain (archetypes.py); values are model output after validation "
                      "and clamping, not data. Regenerate with llm_local.py.")
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.cache_path.with_suffix(".tmp")
        head = {k: v for k, v in d.items() if k != "entries"}
        lines = [json.dumps(k) + ": " + json.dumps(d["entries"][k], sort_keys=True, separators=(",", ":"))
                 for k in sorted(d["entries"])]
        body = json.dumps(head, sort_keys=True, indent=1)[:-2] + ',\n "entries": {\n  ' + ",\n  ".join(lines)
        tmp.write_text(body + "\n }\n}\n", "utf8")
        tmp.replace(self.cache_path)

    # rows ---------------------------------------------------------------------------------------------
    def rows(self, ctx: Context) -> np.ndarray:
        """Table for ctx: cached rows, then one batched model call for the misses, rule rows for the rest."""
        t = np.stack([self.rule_row(a, ctx) for a in range(K)]).astype(np.float32)
        entries = self._load()["entries"]
        miss = []
        for a in range(USED):
            e = entries.get(self.cache_key(a, ctx))
            if e is not None:
                row, _ = validate_row(e.get("params"), t[a], self.max_shift, min_valid=1)
                if row is not None:
                    t[a] = row
                continue
            miss.append(a)
        if miss and self.backend is not None:
            ref = self._base
            batch = [build_messages(a, ctx, ref[a]) for a in miss]
            self.calls += len(batch)
            try:
                replies = self.backend.complete_many(batch)
            except Exception:
                replies = [None] * len(batch)
            wrote = False
            for a, text in zip(miss, replies):
                data = parse_reply(text)
                fac, rep = validate_factors(data)
                row = None
                if fac is not None:
                    row, rep2 = validate_row({c: v for c, v in zip(COLS, factors_to_row(fac, ref[a]))}, t[a],
                                             self.max_shift, min_valid=len(COLS))
                    rep["trust_clamped"] = rep2["clamped"]
                self.report[f"{ctx.key}/{archetype_name(a)}"] = rep
                if row is None:
                    continue  # rule row, not cached (retried next time)
                t[a] = row
                entries[self.cache_key(a, ctx)] = {
                    "archetype": archetype_name(a), "context": ctx.key, "model": getattr(self.backend, "name", "?"),
                    "params": {c: float(row[i]) for i, c in enumerate(COLS)},
                    "factors": fac, "reason": str(data.get("reason", ""))[:200], "clamped": rep["clamped"],
                    "trust_clamped": rep["trust_clamped"],
                }
                wrote = True
            if wrote:
                self._save()
        return t

    def llm_row(self, a: int, ctx: Context) -> np.ndarray:
        return self.table(ctx)[a]

    def table(self, ctx: Context) -> np.ndarray:
        if not self.enabled:
            return super().table(ctx)
        t = self._cache.get(ctx.key)
        if t is None:
            t = self.rows(ctx)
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
