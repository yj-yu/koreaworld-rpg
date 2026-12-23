"""Closed-loop periodic Korean-statistics calibration orchestrator for nationsim.

Aligns simulated macro-economy and citizen-mind estimates toward static measured
Korean public statistics (KOSIS, Bank of Korea, KDCA, Statistics Korea Quality of
Life) using bounded Kalman-style gain updates with shock dampening and 17-sido
post-stratification weighting.

Measured public statistics and simulated model estimates are strictly separated.
All calibration plans, weights, and ledger snapshots are model calibration outputs,
never real-time censuses or predictions.
"""
from __future__ import annotations

import json
import math
import threading
import time
from pathlib import Path
from typing import Any

import numpy as np

DEFAULT_REPO_ROOT = Path(__file__).resolve().parents[2]

CALIBRATION_DISCLAIMER = (
    "Model calibration ledger aligning simulated estimates toward static measured "
    "Korean public reference statistics, not a real-time census or prediction."
)

# Documented fallback measured constants when optional JSON files are absent.
# Sources: KOSIS DT_1B04005N (2024-12), Bank of Korea, Statistics Korea, KDCA 2024.
DEFAULT_BOK_CPI_TARGET_PCT = 2.0
DEFAULT_CPI_YOY_PCT = 2.7
DEFAULT_BASE_RATE_PCT = 3.25
DEFAULT_UNEMPLOYMENT_PCT = 3.5
DEFAULT_TFR = 0.75
DEFAULT_AGE65_SHARE_PCT = 20.03
DEFAULT_LONELY_RATE = 0.211
DEFAULT_STRESS_RATE = 0.259
DEFAULT_LIFE_SAT_10 = 6.4

# KOSIS DT_1B04005N (2024-12) 17-sido resident registration totals (fallback when kosis_calib.json absent)
DEFAULT_KOSIS_SIDO_POP: dict[str, int] = {
    "서울": 9331828,
    "부산": 3266598,
    "대구": 2363629,
    "인천": 3021010,
    "광주": 1408422,
    "대전": 1439157,
    "울산": 1098049,
    "세종": 390685,
    "경기": 13694685,
    "강원": 1517766,
    "충북": 1591177,
    "충남": 2136574,
    "전북": 1738690,
    "전남": 1788819,
    "경북": 2531384,
    "경남": 3228380,
    "제주": 670368,
}

# Post-stratification weight bounds and per-cycle delta clipping limits
SIDO_WEIGHT_MIN = 0.25
SIDO_WEIGHT_MAX = 4.0
DEFAULT_VARIANCE_FLOOR = 0.30
DEFAULT_OPINION_TOPIC_FLOOR = 0.18
MAX_STEP_RATE = 0.20
MAX_STEP_LIFE_SAT = 2.0


def _is_finite_num(val: Any) -> bool:
    if isinstance(val, bool) or val is None:
        return False
    try:
        return math.isfinite(float(val))
    except (TypeError, ValueError, OverflowError):
        return False


def _to_float(val: Any) -> float | None:
    if not _is_finite_num(val):
        return None
    return float(val)


def _first_num(obj: Any, paths: tuple[tuple[str, ...], ...]) -> float | None:
    if not isinstance(obj, dict):
        return None
    for path in paths:
        cur: Any = obj
        ok = True
        for key in path:
            if isinstance(cur, dict) and key in cur:
                cur = cur[key]
            else:
                ok = False
                break
        if ok:
            v = _to_float(cur)
            if v is not None:
                return v
    return None


def _norm_rate_fraction(val: float) -> float:
    return val / 100.0 if val > 1.0 else val


def _norm_rate_pct(val: float) -> float:
    return val * 100.0 if 0.0 <= val <= 1.0 else val


def _clip(val: float, lo: float, hi: float) -> float:
    return float(np.clip(float(val), float(lo), float(hi)))


def _extract_active_shocks(macro_state: dict | None) -> list[dict]:
    if not isinstance(macro_state, dict):
        return []
    candidates: list[Any] = []
    for key in ("shocks", "activeShocks", "active_shocks"):
        raw = macro_state.get(key)
        if isinstance(raw, list):
            candidates.extend(raw)
    for parent in ("nation", "city", "national", "seoul"):
        sub = macro_state.get(parent)
        if isinstance(sub, dict):
            raw = sub.get("shocks")
            if isinstance(raw, list):
                candidates.extend(raw)
    active: list[dict] = []
    for item in candidates:
        if isinstance(item, dict):
            if item.get("active") is False:
                continue
            active.append(item)
        elif item:
            active.append({"shock": str(item)})
    return active


ANCHOR_SCHEMA = "koop-kr-calibration-anchors/1"
_BANNED_PUNCTUATION = ("\u2013", "\u2014", "\u00b7")
_CANONICAL_DIRECT_PATHS = frozenset(
    {
        ("economy", "unemploymentRatePct"),
        ("psycheAndSocial", "lonelinessRate"),
        ("psycheAndSocial", "stressPerceptionRate"),
    }
)
ANCHOR_METRIC_BOUNDS: dict[str, tuple[float, float]] = {
    "cpi_yoy_pct": (-5.0, 25.0),
    "bok_cpi_target_pct": (0.0, 10.0),
    "base_rate_pct": (0.0, 20.0),
    "unemployment_pct": (0.5, 25.0),
    "tfr": (0.2, 4.0),
    "age65_share_pct": (5.0, 60.0),
    "lonely_rate": (0.01, 0.9),
    "stress_rate": (0.01, 0.9),
    "life_sat_10": (1.0, 10.0),
}


def _reject_nonfinite_constant(token: str) -> None:
    raise ValueError(f"non-finite JSON constant: {token}")


def _to_strict_json_float(val: Any) -> float | None:
    if isinstance(val, bool) or not isinstance(val, (int, float)):
        return None
    try:
        f = float(val)
    except (TypeError, ValueError, OverflowError):
        return None
    return f if math.isfinite(f) else None


def _in_bounds(val: float, key: str) -> bool:
    lo, hi = ANCHOR_METRIC_BOUNDS[key]
    return math.isfinite(val) and lo <= val <= hi


def _check_present_field(
    anc: dict,
    paths: tuple[tuple[str, ...], ...],
    bound_key: str,
    *,
    norm=None,
    strict_primary: bool = False,
) -> tuple[bool, float | None, str | None]:
    """Extract first matching path; if key exists but value is invalid or out of bounds, return error."""
    for path in paths:
        cur: Any = anc
        found = True
        for key in path:
            if isinstance(cur, dict) and key in cur:
                cur = cur[key]
            else:
                found = False
                break
        if found:
            v = _to_strict_json_float(cur) if strict_primary else _to_float(cur)
            if v is None:
                return False, None, f"invalid numeric value at {'.'.join(path)}"
            if norm is not None and not strict_primary and path not in _CANONICAL_DIRECT_PATHS:
                v = norm(v)
            if not _in_bounds(v, bound_key):
                lo, hi = ANCHOR_METRIC_BOUNDS[bound_key]
                return False, None, f"value at {'.'.join(path)} ({v}) out of bounds [{lo}, {hi}]"
            return True, v, None
    return True, None, None


class KoreanStatsCalibrator:
    """Periodic closed-loop calibrator anchoring macro and mind services to Korean statistics."""

    def __init__(
        self,
        repo_root: Path | str | None = None,
        *,
        anchors_path: Path | str | None = None,
        base_gain_k: float = 0.25,
        shock_dampen: float = 0.25,
        max_history: int = 50,
    ):
        self.repo_root = Path(repo_root) if repo_root is not None else DEFAULT_REPO_ROOT
        self.anchors_path: Path | None = (
            Path(anchors_path).resolve()
            if anchors_path is not None and str(anchors_path).strip()
            else None
        )
        self.base_gain_k = _clip(float(base_gain_k), 0.0, 1.0)
        self.shock_dampen = _clip(float(shock_dampen), 0.0, 1.0)
        self.max_history = max(1, int(max_history))

        self._lock = threading.Lock()
        self.sources: list[str] = []
        self.kosis_sido_shares: dict[str, float] = {}
        self.anchors_updated_at: str | None = None
        self.anchors_schema: str | None = None
        self._reload_count: int = 0
        self._last_reload_utc_ms: int | None = None

        # Measured reference anchors (populated from repo JSON files or documented constants)
        self.ref_bok_cpi_target_pct: float = DEFAULT_BOK_CPI_TARGET_PCT
        self.ref_cpi_yoy_pct: float = DEFAULT_CPI_YOY_PCT
        self.ref_base_rate_pct: float = DEFAULT_BASE_RATE_PCT
        self.ref_unemployment_pct: float = DEFAULT_UNEMPLOYMENT_PCT
        self.ref_tfr: float = DEFAULT_TFR
        self.ref_age65_share_pct: float = DEFAULT_AGE65_SHARE_PCT
        self.ref_lonely_rate: float = DEFAULT_LONELY_RATE
        self.ref_stress_rate: float = DEFAULT_STRESS_RATE
        self.ref_life_sat_10: float = DEFAULT_LIFE_SAT_10
        self.anchors_measured: dict[str, Any] = {}

        self._load_anchors()

        # Thread-safe calibration cycle ledger
        self.history: list[dict] = []
        self._cycle_count: int = 0

    def _read_json_into(self, rel_path: str, sources_out: list[str]) -> dict | None:
        path = self.repo_root / rel_path
        if not path.is_file():
            return None
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return None
        if isinstance(data, dict):
            sources_out.append(rel_path)
            return data
        return None

    def _resolve_primary_anchors_path(self) -> tuple[Path, str]:
        if self.anchors_path is not None:
            try:
                rel = self.anchors_path.relative_to(self.repo_root.resolve()).as_posix()
                return self.anchors_path, rel
            except ValueError:
                return self.anchors_path, f"custom:{self.anchors_path.name}"
        rel = "research/seoulsim/data/kr-calibration-anchors.json"
        return self.repo_root / rel, rel

    @staticmethod
    def _normalize_sido_shares(raw_map: dict[str, Any]) -> dict[str, float] | None:
        clean: dict[str, float] = {}
        for k, v in raw_map.items():
            num = _to_float(v.get("value") if isinstance(v, dict) else v)
            if num is not None and num > 0:
                clean[str(k)] = num
        tot = sum(clean.values())
        if len(clean) >= 10 and tot > 0:
            return {k: v / tot for k, v in clean.items()}
        return None

    def _build_anchor_state(
        self,
        *,
        strict_primary: bool = False,
        raw_text: str | None = None,
    ) -> tuple[dict[str, Any] | None, str | None]:
        sources: list[str] = []
        kosis_sido_shares: dict[str, float] = {}
        ref_bok_cpi_target_pct = DEFAULT_BOK_CPI_TARGET_PCT
        ref_cpi_yoy_pct = DEFAULT_CPI_YOY_PCT
        ref_base_rate_pct = DEFAULT_BASE_RATE_PCT
        ref_unemployment_pct = DEFAULT_UNEMPLOYMENT_PCT
        ref_tfr = DEFAULT_TFR
        ref_age65_share_pct = DEFAULT_AGE65_SHARE_PCT
        ref_lonely_rate = DEFAULT_LONELY_RATE
        ref_stress_rate = DEFAULT_STRESS_RATE
        ref_life_sat_10 = DEFAULT_LIFE_SAT_10
        anchors_updated_at: str | None = None
        anchors_schema: str | None = None
        anchors_is_measured: bool = True

        # Fallback 1: kosis_calib.json (17-sido resident shares)
        kc = self._read_json_into("research/nationsim/data/kosis_calib.json", sources)
        if kc and isinstance(kc.get("sido"), list) and isinstance(kc.get("sido_pop"), list):
            sidos = kc["sido"]
            pops = kc["sido_pop"]
            if len(sidos) == len(pops) and len(sidos) > 0:
                norm = self._normalize_sido_shares({str(s): p for s, p in zip(sidos, pops)})
                if norm is not None:
                    kosis_sido_shares = norm

        # Fallback 2: economy-kr.json
        eco = self._read_json_into("research/seoulsim/data/economy-kr.json", sources)
        if eco:
            pol = eco.get("policy")
            if isinstance(pol, dict):
                cpi_obj = pol.get("cpiYoY")
                cpi = _to_float(cpi_obj.get("value")) if isinstance(cpi_obj, dict) else None
                if cpi is not None:
                    ref_cpi_yoy_pct = cpi
                br_obj = pol.get("baseRate")
                br = _to_float(br_obj.get("value")) if isinstance(br_obj, dict) else None
                if br is not None:
                    ref_base_rate_pct = br
            assump = eco.get("assumptions")
            if isinstance(assump, dict):
                ur = _to_float(assump.get("unemploymentRate"))
                if ur is not None and ur > 0:
                    ref_unemployment_pct = _norm_rate_pct(ur)

        # Fallback 3: korea-targets.json
        kt = self._read_json_into("research/seoulsim/data/korea-targets.json", sources)
        if kt:
            births = kt.get("births2024")
            tfr = _to_float(births.get("nationalTfr")) if isinstance(births, dict) else None
            if tfr is not None and tfr > 0:
                ref_tfr = tfr
            age_st = kt.get("ageStructure")
            age65 = _to_float(age_st.get("national65")) if isinstance(age_st, dict) else None
            if age65 is not None and age65 > 0:
                ref_age65_share_pct = age65

        # Primary unified anchor file
        primary_path, primary_label = self._resolve_primary_anchors_path()
        anc: dict | None = None
        primary_raw: str | None = raw_text
        if primary_raw is None:
            if not primary_path.is_file():
                if strict_primary:
                    return None, "anchors file not found"
            else:
                try:
                    primary_raw = primary_path.read_text(encoding="utf-8")
                except Exception:
                    if strict_primary:
                        return None, "failed to read anchors file"
                    primary_raw = None

        if primary_raw is not None:
            if strict_primary and any(ch in primary_raw for ch in _BANNED_PUNCTUATION):
                return None, "anchors file contains banned punctuation (U+2013, U+2014, U+00B7)"
            try:
                parsed = json.loads(primary_raw, parse_constant=_reject_nonfinite_constant)
            except Exception:
                if strict_primary:
                    return None, "anchors file contains invalid JSON"
                parsed = None
            if not isinstance(parsed, dict):
                if strict_primary:
                    return None, "anchors root must be a JSON object"
            else:
                if strict_primary:
                    try:
                        decoded_text = json.dumps(parsed, ensure_ascii=False, allow_nan=False)
                    except (TypeError, ValueError):
                        return None, "anchors file contains non-finite values"
                    if any(ch in decoded_text for ch in _BANNED_PUNCTUATION):
                        return None, "anchors file contains banned punctuation (U+2013, U+2014, U+00B7)"
                anc = parsed

        if anc is not None:
            if strict_primary:
                if anc.get("schema") != ANCHOR_SCHEMA:
                    return None, f"anchors schema must equal {ANCHOR_SCHEMA}"
                if "measured" in anc and not isinstance(anc.get("measured"), bool):
                    return None, "anchors measured flag must be a boolean"
                recognized = ("economy", "demography", "psycheAndSocial", "psyche", "macro", "social", "kosis")
                if not any(isinstance(anc.get(sec), dict) for sec in recognized):
                    return None, "anchors file missing recognized calibration sections"

            if isinstance(anc.get("updatedAt"), str) and anc["updatedAt"].strip():
                anchors_updated_at = anc["updatedAt"].strip()
            if isinstance(anc.get("schema"), str) and anc["schema"].strip():
                anchors_schema = anc["schema"].strip()
            if isinstance(anc.get("measured"), bool):
                anchors_is_measured = anc["measured"]

            checks = [
                (
                    "cpi_yoy_pct",
                    (
                        ("economy", "cpiYoYPct"),
                        ("macro", "cpiYoY", "value"),
                        ("macro", "cpiYoY"),
                        ("economy", "cpiYoY", "value"),
                        ("economy", "cpiYoY"),
                        ("cpiYoY", "value"),
                        ("cpiYoY",),
                    ),
                    None,
                ),
                (
                    "bok_cpi_target_pct",
                    (
                        ("economy", "bokInflationTargetPct"),
                        ("macro", "bokTargetPct", "value"),
                        ("macro", "bokTargetPct"),
                        ("macro", "inflationTargetPct"),
                        ("bokTargetPct",),
                    ),
                    None,
                ),
                (
                    "base_rate_pct",
                    (
                        ("economy", "baseRatePct"),
                        ("macro", "baseRate", "value"),
                        ("macro", "baseRate"),
                        ("economy", "baseRate", "value"),
                        ("economy", "baseRate"),
                        ("baseRate",),
                    ),
                    None,
                ),
                (
                    "unemployment_pct",
                    (
                        ("economy", "unemploymentRatePct"),
                        ("macro", "unemploymentPct", "value"),
                        ("macro", "unemploymentPct"),
                        ("macro", "unemploymentRate", "value"),
                        ("macro", "unemploymentRate"),
                        ("economy", "unemploymentRate", "value"),
                        ("economy", "unemploymentRate"),
                        ("unemploymentPct",),
                        ("unemploymentRate",),
                    ),
                    _norm_rate_pct,
                ),
                (
                    "tfr",
                    (
                        ("demography", "nationalTfr"),
                        ("demography", "tfr", "value"),
                        ("demography", "tfr"),
                        ("tfr", "value"),
                        ("tfr",),
                    ),
                    None,
                ),
                (
                    "age65_share_pct",
                    (
                        ("demography", "nationalAge65SharePct"),
                        ("demography", "age65SharePct", "value"),
                        ("demography", "age65SharePct"),
                        ("age65SharePct", "value"),
                        ("age65SharePct",),
                    ),
                    None,
                ),
                (
                    "lonely_rate",
                    (
                        ("psycheAndSocial", "lonelinessRate"),
                        ("psyche", "lonelyRate", "value"),
                        ("psyche", "lonelyRate"),
                        ("psyche", "lonelinessRate", "value"),
                        ("psyche", "lonelinessRate"),
                        ("social", "lonelyRate", "value"),
                        ("social", "lonelyRate"),
                        ("kosis", "lonelyRate", "value"),
                        ("kosis", "lonelyRate"),
                        ("lonelyRate", "value"),
                        ("lonelyRate",),
                    ),
                    _norm_rate_fraction,
                ),
                (
                    "stress_rate",
                    (
                        ("psycheAndSocial", "stressPerceptionRate"),
                        ("psyche", "stressRate", "value"),
                        ("psyche", "stressRate"),
                        ("social", "stressRate", "value"),
                        ("social", "stressRate"),
                        ("kdca", "stressRate", "value"),
                        ("kdca", "stressRate"),
                        ("stressRate", "value"),
                        ("stressRate",),
                    ),
                    _norm_rate_fraction,
                ),
                (
                    "life_sat_10",
                    (
                        ("psycheAndSocial", "meanLifeSatisfaction10"),
                        ("psyche", "lifeSat10", "value"),
                        ("psyche", "lifeSat10"),
                        ("psyche", "meanLifeSat", "value"),
                        ("psyche", "meanLifeSat"),
                        ("social", "lifeSat10", "value"),
                        ("social", "lifeSat10"),
                        ("qualityOfLife", "lifeSat10", "value"),
                        ("qualityOfLife", "lifeSat10"),
                        ("lifeSat10", "value"),
                        ("lifeSat10",),
                    ),
                    None,
                ),
            ]

            parsed_vals: dict[str, float] = {}
            for bound_key, paths, norm_fn in checks:
                ok_f, val_f, err_f = _check_present_field(
                    anc,
                    paths,
                    bound_key,
                    norm=norm_fn,
                    strict_primary=strict_primary,
                )
                if not ok_f:
                    if strict_primary:
                        return None, err_f
                    continue
                if val_f is not None:
                    parsed_vals[bound_key] = val_f

            if strict_primary and not parsed_vals:
                return None, "anchors file contains no valid numeric metrics"

            ref_cpi_yoy_pct = parsed_vals.get("cpi_yoy_pct", ref_cpi_yoy_pct)
            ref_bok_cpi_target_pct = parsed_vals.get("bok_cpi_target_pct", ref_bok_cpi_target_pct)
            ref_base_rate_pct = parsed_vals.get("base_rate_pct", ref_base_rate_pct)
            ref_unemployment_pct = parsed_vals.get("unemployment_pct", ref_unemployment_pct)
            ref_tfr = parsed_vals.get("tfr", ref_tfr)
            ref_age65_share_pct = parsed_vals.get("age65_share_pct", ref_age65_share_pct)
            ref_lonely_rate = parsed_vals.get("lonely_rate", ref_lonely_rate)
            ref_stress_rate = parsed_vals.get("stress_rate", ref_stress_rate)
            ref_life_sat_10 = parsed_vals.get("life_sat_10", ref_life_sat_10)

            for path in (
                ("sidoShares",),
                ("sido_shares",),
                ("kosis", "sidoShares"),
                ("kosis", "sido_shares"),
                ("demography", "sidoShares"),
            ):
                cur: Any = anc
                for key in path:
                    cur = cur.get(key) if isinstance(cur, dict) else None
                if isinstance(cur, dict):
                    norm = self._normalize_sido_shares(cur)
                    if norm is not None:
                        kosis_sido_shares = norm
                        break

            sources.append(primary_label)

        # Final documented constant fallback for 17-sido shares
        if not kosis_sido_shares:
            norm = self._normalize_sido_shares(DEFAULT_KOSIS_SIDO_POP)
            if norm is not None:
                kosis_sido_shares = norm

        anchors_measured: dict[str, Any] = {
            "measured": anchors_is_measured,
            "bok_cpi_target_pct": round(ref_bok_cpi_target_pct, 3),
            "cpi_yoy_pct": round(ref_cpi_yoy_pct, 3),
            "base_rate_pct": round(ref_base_rate_pct, 3),
            "unemployment_pct": round(ref_unemployment_pct, 3),
            "tfr": round(ref_tfr, 3),
            "age65_share_pct": round(ref_age65_share_pct, 3),
            "lonely_rate": round(ref_lonely_rate, 4),
            "stress_rate": round(ref_stress_rate, 4),
            "life_sat_10": round(ref_life_sat_10, 3),
            "sido_count": len(kosis_sido_shares),
            "sido_shares": {k: round(v, 6) for k, v in kosis_sido_shares.items()},
        }
        if anchors_updated_at is not None:
            anchors_measured["updated_at"] = anchors_updated_at

        return (
            {
                "sources": sources,
                "kosis_sido_shares": kosis_sido_shares,
                "ref_bok_cpi_target_pct": ref_bok_cpi_target_pct,
                "ref_cpi_yoy_pct": ref_cpi_yoy_pct,
                "ref_base_rate_pct": ref_base_rate_pct,
                "ref_unemployment_pct": ref_unemployment_pct,
                "ref_tfr": ref_tfr,
                "ref_age65_share_pct": ref_age65_share_pct,
                "ref_lonely_rate": ref_lonely_rate,
                "ref_stress_rate": ref_stress_rate,
                "ref_life_sat_10": ref_life_sat_10,
                "anchors_updated_at": anchors_updated_at,
                "anchors_schema": anchors_schema,
                "anchors_measured": anchors_measured,
            },
            None,
        )

    def _apply_anchor_state_unlocked(self, state: dict[str, Any]) -> list[str]:
        tracked = (
            "ref_bok_cpi_target_pct",
            "ref_cpi_yoy_pct",
            "ref_base_rate_pct",
            "ref_unemployment_pct",
            "ref_tfr",
            "ref_age65_share_pct",
            "ref_lonely_rate",
            "ref_stress_rate",
            "ref_life_sat_10",
            "anchors_updated_at",
        )
        changed = [k for k in tracked if getattr(self, k, None) != state[k]]
        self.sources = list(state["sources"])
        self.kosis_sido_shares = dict(state["kosis_sido_shares"])
        self.ref_bok_cpi_target_pct = state["ref_bok_cpi_target_pct"]
        self.ref_cpi_yoy_pct = state["ref_cpi_yoy_pct"]
        self.ref_base_rate_pct = state["ref_base_rate_pct"]
        self.ref_unemployment_pct = state["ref_unemployment_pct"]
        self.ref_tfr = state["ref_tfr"]
        self.ref_age65_share_pct = state["ref_age65_share_pct"]
        self.ref_lonely_rate = state["ref_lonely_rate"]
        self.ref_stress_rate = state["ref_stress_rate"]
        self.ref_life_sat_10 = state["ref_life_sat_10"]
        self.anchors_updated_at = state["anchors_updated_at"]
        self.anchors_schema = state["anchors_schema"]
        self.anchors_measured = dict(state["anchors_measured"])
        return changed

    def _load_anchors(self) -> None:
        state, _ = self._build_anchor_state(strict_primary=False)
        if state is not None:
            with self._lock:
                self._apply_anchor_state_unlocked(state)

    def stage_reload_anchors(
        self,
        *,
        raw_text: str | None = None,
    ) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
        """Parse and validate candidate anchor state without mutating live calibrator state."""
        state, err = self._build_anchor_state(strict_primary=True, raw_text=raw_text)
        if state is None:
            with self._lock:
                cur_updated = self.anchors_updated_at
                cur_count = int(self._reload_count)
            return None, {
                "ok": False,
                "reloaded": False,
                "error": err or "invalid_anchors",
                "updated_at": cur_updated,
                "reload_count": cur_count,
            }
        return state, None

    def commit_staged_anchors(self, state: dict[str, Any]) -> dict[str, Any]:
        """Atomically apply a previously staged anchor state under lock."""
        utc_ms = int(time.time() * 1000)
        with self._lock:
            changed = self._apply_anchor_state_unlocked(state)
            self._reload_count += 1
            self._last_reload_utc_ms = utc_ms
            return {
                "ok": True,
                "reloaded": True,
                "updated_at": self.anchors_updated_at,
                "schema": self.anchors_schema,
                "reload_count": int(self._reload_count),
                "reloaded_utc_ms": utc_ms,
                "changed_fields": changed,
                "anchors_measured": dict(self.anchors_measured),
                "sources": list(self.sources),
            }

    def reload_anchors(self, *, raw_text: str | None = None) -> dict[str, Any]:
        """Parse and validate calibration anchors first, then atomically swap under lock."""
        state, err_res = self.stage_reload_anchors(raw_text=raw_text)
        if state is None:
            return err_res or {"ok": False, "reloaded": False, "error": "invalid_anchors"}
        return self.commit_staged_anchors(state)

    def compute_kosis_sido_weights(self, observed_counts: dict[str, int | float]) -> dict:
        """Compute bounded [0.25, 4.0] normalized post-stratification weights for 17 sidos.

        Guarantees each observed sido weight lies within [0.25, 4.0] and that the
        sample-weighted average weight equals 1.0 (via monotonic bisection on the
        clipped scaling multiplier), while reporting measured vs estimated shares
        and total variation distance (TVD).
        """
        with self._lock:
            measured_shares = dict(self.kosis_sido_shares)
        all_sidos = list(measured_shares.keys())

        clean_counts: dict[str, float] = {}
        if isinstance(observed_counts, dict):
            for raw_k, raw_v in observed_counts.items():
                v = _to_float(raw_v)
                if v is None or v < 0:
                    continue
                k_str = str(raw_k).strip()
                if k_str in measured_shares:
                    sd = k_str
                else:
                    prefix = k_str.split("/", 1)[0].strip()
                    sd = prefix if prefix in measured_shares else k_str
                clean_counts[sd] = clean_counts.get(sd, 0.0) + v

        total_obs = float(sum(clean_counts.values()))
        if total_obs <= 0.0:
            return {
                "ok": False,
                "sample_total": 0.0,
                "bounds": [SIDO_WEIGHT_MIN, SIDO_WEIGHT_MAX],
                "weights": {},
                "measured_shares": {sd: round(v, 6) for sd, v in measured_shares.items()},
                "estimated_shares": {},
                "tvd": None,
                "post_tvd": None,
                "weighted_mean_weight": None,
                "effective_sample_size": 0.0,
                "estimated": True,
            }

        universe = list(dict.fromkeys(all_sidos + list(clean_counts.keys())))
        estimated_shares = {sd: clean_counts.get(sd, 0.0) / total_obs for sd in universe}
        tvd = 0.5 * sum(
            abs(measured_shares.get(sd, 0.0) - estimated_shares.get(sd, 0.0))
            for sd in universe
        )

        present = [sd for sd in universe if clean_counts.get(sd, 0.0) > 0.0]
        p_arr = np.array([clean_counts[sd] / total_obs for sd in present], dtype=np.float64)
        raw_arr = np.array(
            [measured_shares.get(sd, 0.0) / (clean_counts[sd] / total_obs) for sd in present],
            dtype=np.float64,
        )

        if float(np.max(raw_arr)) <= 0.0:
            w_arr = np.ones_like(raw_arr)
        else:
            # Find alpha > 0 such that sum(p_i * clip(alpha * raw_i, 0.25, 4.0)) == 1.0
            pos_raw = raw_arr[raw_arr > 0.0]
            hi = max(1.0, (SIDO_WEIGHT_MAX / float(np.min(pos_raw))) * 2.0)
            lo = 0.0
            for _ in range(60):
                mid = 0.5 * (lo + hi)
                mean_w = float(np.sum(p_arr * np.clip(mid * raw_arr, SIDO_WEIGHT_MIN, SIDO_WEIGHT_MAX)))
                if mean_w < 1.0:
                    lo = mid
                else:
                    hi = mid
            alpha = 0.5 * (lo + hi)
            w_arr = np.clip(alpha * raw_arr, SIDO_WEIGHT_MIN, SIDO_WEIGHT_MAX)

        weights = {sd: round(float(w), 4) for sd, w in zip(present, w_arr)}
        weighted_counts = {sd: clean_counts[sd] * float(w) for sd, w in zip(present, w_arr)}
        w_total = float(sum(weighted_counts.values()))
        weighted_shares = {
            sd: (weighted_counts.get(sd, 0.0) / w_total if w_total > 0 else 0.0)
            for sd in universe
        }
        post_tvd = 0.5 * sum(
            abs(measured_shares.get(sd, 0.0) - weighted_shares.get(sd, 0.0))
            for sd in universe
        )
        mean_w_final = float(np.sum(p_arr * w_arr))
        denom_ess = float(np.sum(np.array([clean_counts[sd] for sd in present], dtype=np.float64) * (w_arr ** 2)))
        ess = (w_total ** 2) / denom_ess if denom_ess > 0 else 0.0

        return {
            "ok": True,
            "sample_total": round(total_obs, 2),
            "bounds": [SIDO_WEIGHT_MIN, SIDO_WEIGHT_MAX],
            "weights": weights,
            "measured_shares": {sd: round(measured_shares.get(sd, 0.0), 6) for sd in all_sidos},
            "estimated_shares": {sd: round(estimated_shares.get(sd, 0.0), 6) for sd in universe},
            "tvd": round(float(tvd), 6),
            "post_tvd": round(float(post_tvd), 6),
            "weighted_mean_weight": round(mean_w_final, 6),
            "effective_sample_size": round(float(ess), 2),
            "estimated": True,
        }

    def plan_calibration(
        self,
        audit_report: dict | None,
        *,
        macro_state: dict | None = None,
        sentiment: dict | None = None,
        panel_survey: dict | None = None,
        force: bool = False,
    ) -> dict:
        """Compute bounded Kalman-gain calibration payloads for macro and mind services."""
        active_shocks = _extract_active_shocks(macro_state)
        has_active_shocks = len(active_shocks) > 0
        shock_dampened = bool(has_active_shocks and not force)
        k = self.base_gain_k * (self.shock_dampen if shock_dampened else 1.0)
        k = _clip(k, 0.0, 1.0)

        # Extract simulated estimates from panel_survey (preferred when sampleCount > 0) or sentiment
        panel_valid = False
        if isinstance(panel_survey, dict) and panel_survey:
            p_cnt = _first_num(panel_survey, (("sampleCount",), ("sample_count",), ("n",)))
            panel_valid = p_cnt is None or p_cnt > 0

        sent_valid = False
        if isinstance(sentiment, dict) and sentiment:
            s_cnt = _first_num(sentiment, (("sampleCount",), ("sample_count",), ("activeMinds",)))
            sent_valid = s_cnt is None or s_cnt > 0

        est_lonely: float | None = None
        est_stress: float | None = None
        est_life_sat: float | None = None

        if panel_valid and isinstance(panel_survey, dict):
            est_lonely = _first_num(
                panel_survey,
                (
                    ("weighted", "lonelyRate"),
                    ("weighted", "lonelinessRate"),
                    ("weighted", "lonely_rate"),
                    ("lonelyRate",),
                ),
            )
            est_stress = _first_num(
                panel_survey,
                (
                    ("weighted", "stressRate"),
                    ("weighted", "stressedRate"),
                    ("weighted", "stress_rate"),
                    ("stressRate",),
                ),
            )
            est_life_sat = _first_num(
                panel_survey,
                (
                    ("weighted", "meanLifeSat"),
                    ("weighted", "mean_life_sat"),
                    ("meanLifeSat",),
                ),
            )

        if sent_valid and isinstance(sentiment, dict):
            if est_lonely is None:
                est_lonely = _first_num(
                    sentiment,
                    (("lonelyRate",), ("lonelinessRate",), ("lonely_rate",), ("loneliness_rate",)),
                )
            if est_stress is None:
                est_stress = _first_num(
                    sentiment,
                    (("stressRate",), ("stressedRate",), ("stress_rate",), ("stressed_rate",)),
                )
            if est_life_sat is None:
                est_life_sat = _first_num(
                    sentiment,
                    (("meanLifeSat",), ("lifeSat10",), ("mean_life_sat",)),
                )

        with self._lock:
            ref_lonely = float(self.ref_lonely_rate)
            ref_stress = float(self.ref_stress_rate)
            ref_life_sat = float(self.ref_life_sat_10)

        if est_lonely is not None:
            est_lonely = _norm_rate_fraction(est_lonely)
            lonely_delta = k * _clip(ref_lonely - est_lonely, -MAX_STEP_RATE, MAX_STEP_RATE)
        else:
            lonely_delta = 0.0

        if est_stress is not None:
            est_stress = _norm_rate_fraction(est_stress)
            stress_delta = k * _clip(ref_stress - est_stress, -MAX_STEP_RATE, MAX_STEP_RATE)
        else:
            stress_delta = 0.0

        if est_life_sat is not None:
            life_sat_delta = k * _clip(ref_life_sat - est_life_sat, -MAX_STEP_LIFE_SAT, MAX_STEP_LIFE_SAT)
        else:
            life_sat_delta = 0.0

        # Optional 17-sido post-stratification weights when panel_survey exposes sido counts
        sido_weights: dict | None = None
        if panel_valid and isinstance(panel_survey, dict):
            raw_sido_counts = (
                panel_survey.get("sidoCounts")
                or panel_survey.get("sido_counts")
                or panel_survey.get("bySido")
            )
            if isinstance(raw_sido_counts, dict) and raw_sido_counts:
                sido_weights = self.compute_kosis_sido_weights(raw_sido_counts)

        macro_payload = {
            "gainK": round(k, 3),
            "force": bool(force),
        }
        mind_payload = {
            "gainK": round(k, 3),
            "shockDampened": bool(shock_dampened),
            "lonelyDelta": round(lonely_delta, 4),
            "stressDelta": round(stress_delta, 4),
            "lifeSatDelta": round(life_sat_delta, 4),
            "varianceFloor": DEFAULT_VARIANCE_FLOOR,
            "opinionTopicFloor": DEFAULT_OPINION_TOPIC_FLOOR,
            "measuredAnchors": {
                "lonelyRate": round(ref_lonely, 4),
                "stressRate": round(ref_stress, 4),
                "lifeSat10": round(ref_life_sat, 3),
            },
        }

        audit_status = audit_report.get("status") if isinstance(audit_report, dict) else None
        audit_score = audit_report.get("score") if isinstance(audit_report, dict) else None

        with self._lock:
            next_cycle = self._cycle_count + 1

        return {
            "cycle": next_cycle,
            "gain_k": round(k, 4),
            "shock_dampened": bool(shock_dampened),
            "active_shock_count": len(active_shocks),
            "audit_status": audit_status,
            "audit_score": audit_score,
            "macro_payload": macro_payload,
            "mind_payload": mind_payload,
            "sido_weights": sido_weights,
            "estimated": True,
        }

    def record_cycle(
        self,
        plan: dict,
        *,
        macro_result: dict | None = None,
        mind_result: dict | None = None,
        audit_before: dict | None = None,
        audit_after: dict | None = None,
    ) -> dict:
        """Append a completed calibration cycle to the thread-safe ring buffer."""
        p = plan if isinstance(plan, dict) else {}
        score_before = (
            audit_before.get("score")
            if isinstance(audit_before, dict) and _is_finite_num(audit_before.get("score"))
            else (p.get("audit_score") if _is_finite_num(p.get("audit_score")) else None)
        )
        score_after = (
            audit_after.get("score")
            if isinstance(audit_after, dict) and _is_finite_num(audit_after.get("score"))
            else None
        )
        macro_applied = bool(isinstance(macro_result, dict) and macro_result.get("ok", True))
        mind_applied = bool(isinstance(mind_result, dict) and mind_result.get("ok", True))

        with self._lock:
            self._cycle_count += 1
            cycle_num = int(self._cycle_count)
            entry = {
                "utc_ms": int(time.time() * 1000),
                "cycle": cycle_num,
                "gain_k": round(float(_to_float(p.get("gain_k")) or 0.0), 4),
                "shock_dampened": bool(p.get("shock_dampened", False)),
                "audit_score_before": int(score_before) if score_before is not None else None,
                "audit_score_after": int(score_after) if score_after is not None else None,
                "macro_applied": macro_applied,
                "mind_applied": mind_applied,
                "estimated": True,
            }
            self.history.append(entry)
            if len(self.history) > self.max_history:
                del self.history[: len(self.history) - self.max_history]
            return dict(entry)

    def snapshot(self) -> dict:
        """Return a JSON-serializable summary of measured anchors and calibration history."""
        with self._lock:
            latest = dict(self.history[-1]) if self.history else None
            hist_copy = [dict(item) for item in self.history]
            cycles = int(self._cycle_count)
            anchors_copy = dict(self.anchors_measured)
            sources_copy = list(self.sources)
            reload_count = int(self._reload_count)
            last_reload_utc_ms = self._last_reload_utc_ms
            updated_at = self.anchors_updated_at
        return {
            "ok": True,
            "cycles": cycles,
            "base_gain_k": round(float(self.base_gain_k), 4),
            "shock_dampen": round(float(self.shock_dampen), 4),
            "anchors_measured": anchors_copy,
            "anchors_updated_at": updated_at,
            "anchors_reload_count": reload_count,
            "anchors_reloaded_utc_ms": last_reload_utc_ms,
            "sources": sources_copy,
            "latest": latest,
            "history": hist_copy,
            "estimated": True,
            "disclaimer": CALIBRATION_DISCLAIMER,
        }
