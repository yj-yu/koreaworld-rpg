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
MAX_STEP_RATE = 0.20
MAX_STEP_LIFE_SAT = 2.0


def _is_finite_num(val: Any) -> bool:
    if isinstance(val, bool) or val is None:
        return False
    try:
        return math.isfinite(float(val))
    except (TypeError, ValueError):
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


class KoreanStatsCalibrator:
    """Periodic closed-loop calibrator anchoring macro and mind services to Korean statistics."""

    def __init__(
        self,
        repo_root: Path | str | None = None,
        *,
        base_gain_k: float = 0.25,
        shock_dampen: float = 0.25,
        max_history: int = 50,
    ):
        self.repo_root = Path(repo_root) if repo_root is not None else DEFAULT_REPO_ROOT
        self.base_gain_k = _clip(float(base_gain_k), 0.0, 1.0)
        self.shock_dampen = _clip(float(shock_dampen), 0.0, 1.0)
        self.max_history = max(1, int(max_history))

        self.sources: list[str] = []
        self.kosis_sido_shares: dict[str, float] = {}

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

        self._load_anchors()

        # Thread-safe calibration cycle ledger
        self.history: list[dict] = []
        self._cycle_count: int = 0
        self._lock = threading.Lock()

    def _read_json(self, rel_path: str) -> dict | None:
        path = self.repo_root / rel_path
        if not path.is_file():
            return None
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return None
        if isinstance(data, dict):
            self.sources.append(rel_path)
            return data
        return None

    def _set_sido_shares_from_map(self, raw_map: dict[str, Any]) -> bool:
        clean: dict[str, float] = {}
        for k, v in raw_map.items():
            num = _to_float(v.get("value") if isinstance(v, dict) else v)
            if num is not None and num > 0:
                clean[str(k)] = num
        tot = sum(clean.values())
        if len(clean) >= 10 and tot > 0:
            self.kosis_sido_shares = {k: v / tot for k, v in clean.items()}
            return True
        return False

    def _load_anchors(self) -> None:
        # Fallback 1: kosis_calib.json (17-sido resident shares)
        kc = self._read_json("research/nationsim/data/kosis_calib.json")
        if kc and isinstance(kc.get("sido"), list) and isinstance(kc.get("sido_pop"), list):
            sidos = kc["sido"]
            pops = kc["sido_pop"]
            if len(sidos) == len(pops) and len(sidos) > 0:
                self._set_sido_shares_from_map({str(s): p for s, p in zip(sidos, pops)})

        # Fallback 2: economy-kr.json
        eco = self._read_json("research/seoulsim/data/economy-kr.json")
        if eco:
            pol = eco.get("policy") or {}
            cpi = _to_float((pol.get("cpiYoY") or {}).get("value"))
            if cpi is not None:
                self.ref_cpi_yoy_pct = cpi
            br = _to_float((pol.get("baseRate") or {}).get("value"))
            if br is not None:
                self.ref_base_rate_pct = br
            assump = eco.get("assumptions") or {}
            ur = _to_float(assump.get("unemploymentRate"))
            if ur is not None and ur > 0:
                self.ref_unemployment_pct = _norm_rate_pct(ur)

        # Fallback 3: korea-targets.json
        kt = self._read_json("research/seoulsim/data/korea-targets.json")
        if kt:
            tfr = _to_float((kt.get("births2024") or {}).get("nationalTfr"))
            if tfr is not None and tfr > 0:
                self.ref_tfr = tfr
            age65 = _to_float((kt.get("ageStructure") or {}).get("national65"))
            if age65 is not None and age65 > 0:
                self.ref_age65_share_pct = age65

        # Primary unified anchor file (optional, overrides fallbacks when present)
        anc = self._read_json("research/seoulsim/data/kr-calibration-anchors.json")
        if anc:
            cpi_a = _first_num(
                anc,
                (
                    ("economy", "cpiYoYPct"),
                    ("macro", "cpiYoY", "value"),
                    ("macro", "cpiYoY"),
                    ("economy", "cpiYoY", "value"),
                    ("economy", "cpiYoY"),
                    ("cpiYoY", "value"),
                    ("cpiYoY",),
                ),
            )
            if cpi_a is not None:
                self.ref_cpi_yoy_pct = cpi_a

            bok_a = _first_num(
                anc,
                (
                    ("economy", "bokInflationTargetPct"),
                    ("macro", "bokTargetPct", "value"),
                    ("macro", "bokTargetPct"),
                    ("macro", "inflationTargetPct"),
                    ("bokTargetPct",),
                ),
            )
            if bok_a is not None:
                self.ref_bok_cpi_target_pct = bok_a

            br_a = _first_num(
                anc,
                (
                    ("economy", "baseRatePct"),
                    ("macro", "baseRate", "value"),
                    ("macro", "baseRate"),
                    ("economy", "baseRate", "value"),
                    ("economy", "baseRate"),
                    ("baseRate",),
                ),
            )
            if br_a is not None:
                self.ref_base_rate_pct = br_a

            ur_a = _first_num(
                anc,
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
            )
            if ur_a is not None and ur_a > 0:
                self.ref_unemployment_pct = _norm_rate_pct(ur_a)

            tfr_a = _first_num(
                anc,
                (
                    ("demography", "nationalTfr"),
                    ("demography", "tfr", "value"),
                    ("demography", "tfr"),
                    ("tfr", "value"),
                    ("tfr",),
                ),
            )
            if tfr_a is not None and tfr_a > 0:
                self.ref_tfr = tfr_a

            age65_a = _first_num(
                anc,
                (
                    ("demography", "nationalAge65SharePct"),
                    ("demography", "age65SharePct", "value"),
                    ("demography", "age65SharePct"),
                    ("age65SharePct", "value"),
                    ("age65SharePct",),
                ),
            )
            if age65_a is not None and age65_a > 0:
                self.ref_age65_share_pct = age65_a

            lonely_a = _first_num(
                anc,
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
            )
            if lonely_a is not None and lonely_a > 0:
                self.ref_lonely_rate = _norm_rate_fraction(lonely_a)

            stress_a = _first_num(
                anc,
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
            )
            if stress_a is not None and stress_a > 0:
                self.ref_stress_rate = _norm_rate_fraction(stress_a)

            ls_a = _first_num(
                anc,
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
            )
            if ls_a is not None and 0.0 < ls_a <= 10.0:
                self.ref_life_sat_10 = ls_a

            # Optional 17-sido shares in unified anchor file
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
                if isinstance(cur, dict) and self._set_sido_shares_from_map(cur):
                    break

        # Final documented constant fallback for 17-sido shares
        if not self.kosis_sido_shares:
            self._set_sido_shares_from_map(DEFAULT_KOSIS_SIDO_POP)

        self.anchors_measured: dict[str, Any] = {
            "measured": True,
            "bok_cpi_target_pct": round(self.ref_bok_cpi_target_pct, 3),
            "cpi_yoy_pct": round(self.ref_cpi_yoy_pct, 3),
            "base_rate_pct": round(self.ref_base_rate_pct, 3),
            "unemployment_pct": round(self.ref_unemployment_pct, 3),
            "tfr": round(self.ref_tfr, 3),
            "age65_share_pct": round(self.ref_age65_share_pct, 3),
            "lonely_rate": round(self.ref_lonely_rate, 4),
            "stress_rate": round(self.ref_stress_rate, 4),
            "life_sat_10": round(self.ref_life_sat_10, 3),
            "sido_count": len(self.kosis_sido_shares),
            "sido_shares": {k: round(v, 6) for k, v in self.kosis_sido_shares.items()},
        }

    def compute_kosis_sido_weights(self, observed_counts: dict[str, int | float]) -> dict:
        """Compute bounded [0.25, 4.0] normalized post-stratification weights for 17 sidos.

        Guarantees each observed sido weight lies within [0.25, 4.0] and that the
        sample-weighted average weight equals 1.0 (via monotonic bisection on the
        clipped scaling multiplier), while reporting measured vs estimated shares
        and total variation distance (TVD).
        """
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

        if est_lonely is not None:
            est_lonely = _norm_rate_fraction(est_lonely)
            lonely_delta = k * _clip(self.ref_lonely_rate - est_lonely, -MAX_STEP_RATE, MAX_STEP_RATE)
        else:
            lonely_delta = 0.0

        if est_stress is not None:
            est_stress = _norm_rate_fraction(est_stress)
            stress_delta = k * _clip(self.ref_stress_rate - est_stress, -MAX_STEP_RATE, MAX_STEP_RATE)
        else:
            stress_delta = 0.0

        if est_life_sat is not None:
            life_sat_delta = k * _clip(self.ref_life_sat_10 - est_life_sat, -MAX_STEP_LIFE_SAT, MAX_STEP_LIFE_SAT)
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
            "measuredAnchors": {
                "lonelyRate": round(self.ref_lonely_rate, 4),
                "stressRate": round(self.ref_stress_rate, 4),
                "lifeSat10": round(self.ref_life_sat_10, 3),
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
        return {
            "ok": True,
            "cycles": cycles,
            "base_gain_k": round(float(self.base_gain_k), 4),
            "shock_dampen": round(float(self.shock_dampen), 4),
            "anchors_measured": dict(self.anchors_measured),
            "sources": list(self.sources),
            "latest": latest,
            "history": hist_copy,
            "estimated": True,
            "disclaimer": CALIBRATION_DISCLAIMER,
        }
