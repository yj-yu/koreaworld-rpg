"""Live simulation vs real-world calibration auditor for nationsim.

Compares live simulated outputs (activity mix, spatial density, Seoul 25-gu
presence, city/nation macro indicators, and citizen sentiment) against static
public reference statistics shipped in the repository.

Measured public reference values and simulated model estimates are kept
strictly separate in every check entry. Audit outputs are calibration
diagnostics for a model, never real-time census measurements or predictions.
"""
from __future__ import annotations

import json
import math
import threading
import time
from pathlib import Path
from typing import Any

import numpy as np

from .plans import ACT_NAMES

DEFAULT_REPO_ROOT = Path(__file__).resolve().parents[2]
AUDIT_ANCHOR_SCHEMA = "koop-kr-calibration-anchors/1"
_BANNED_PUNCTUATION = ("\u2013", "\u2014", "\u00b7")
_CANONICAL_DIRECT_PATHS = frozenset(
    {
        ("economy", "unemploymentRatePct"),
        ("psycheAndSocial", "lonelinessRate"),
        ("psycheAndSocial", "stressPerceptionRate"),
    }
)
AUDIT_ANCHOR_BOUNDS: dict[str, tuple[float, float]] = {
    "cpi_yoy_pct": (-5.0, 25.0),
    "bok_cpi_target_pct": (0.0, 10.0),
    "base_rate_pct": (0.0, 20.0),
    "unemployment_pct": (0.5, 25.0),
    "tfr": (0.2, 4.0),
    "seoul_tfr": (0.15, 4.0),
    "age65_share_pct": (5.0, 60.0),
    "lonely_rate": (0.01, 0.9),
    "stress_rate": (0.01, 0.9),
    "life_sat_10": (1.0, 10.0),
    "daily_contacts_mean": (0.5, 30.0),
}

AUDIT_DISCLAIMER = (
    "Model calibration audit comparing simulated estimates against static public reference statistics."
)

# Public reference constants used when optional JSON files are absent.
# Sources documented in research/seoulsim/data/economy-kr.json, korea-targets.json,
# demography-targets.json, public/data/social/korea-social.json, and research/seoulsim/psyche-fit.mjs.
BOK_INFLATION_TARGET_PCT = 2.0          # Bank of Korea medium-term CPI target (%)
DEFAULT_UNEMPLOYMENT_PCT = 3.5          # economy-kr.json assumptions.unemploymentRate (0.035)
DEFAULT_CPI_YOY_REF_PCT = 2.7           # Statistics Korea CPI YoY reference (Nov 2026)
DEFAULT_AGE65_SHARE_PCT = 20.03         # Statistics Korea / MOIS age 65+ share (%)
DEFAULT_TFR = 0.75                      # Statistics Korea 2024 national TFR
DEFAULT_SEOUL_TFR = 0.58                # Statistics Korea 2024 Seoul TFR
DEFAULT_EXTINCTION_RISK_UNITS = 152     # MOIS / KEIS Nov 2026 at-risk sigungu (< 0.5)
DEFAULT_EXTINCTION_HIGH_RISK_UNITS = 70 # MOIS / KEIS Nov 2026 high-risk sigungu (< 0.2)
DEFAULT_EXTINCTION_TOTAL_UNITS = 228    # Total Korean sigungu
REF_LONELINESS_RATE = 0.211             # KOSIS 2023 age 19+ loneliness rate (21.1%)
REF_STRESS_RATE = 0.259                 # KDCA 2024 stress perception rate (25.9%)
REF_LIFE_SAT_10 = 6.4                   # Statistics Korea Quality of Life (0-10 scale)
REF_DAILY_CONTACTS_MEAN = 4.81          # Son et al. (2025) BMC Infectious Diseases 25
CONTACT_LAYERS = ("household", "work", "school", "community", "transit")
DEFAULT_CONTACT_LAYER_TARGETS: dict[str, float] = {
    "household": 1.72,
    "work": 1.50,
    "school": 0.71,
    "community": 1.08,
    "transit": 0.15,
}
REF_PANEL_SD_RATIO = 1.0                # Human survey dispersion ratio benchmark (Bisbee et al. 2024)
REF_EMS_SURVIVAL_PCT = 9.5              # KDCA/NFA 2025 Acute Cardiac Arrest Survey survival to discharge (%)
REF_ISO_SURVEY_60P = 0.407              # Statistics Korea 2023 Social Survey age 60+ social isolation rate
REF_COMMUTE_SURVEY_MIN = 32.66          # Seoul Survey 2025 DT_201011_I050008 one-way commute/school mean (min)
REF_KDCA_ILI_THRESHOLD = 8.6            # KDCA 2024-2025 seasonal influenza epidemic threshold (ILI per 1,000 outpatients)
MOE_PM25_BAND_THRESHOLDS = (15.0, 35.0, 75.0)  # MOE/AirKorea PM2.5 forecast grades (<=15, <=35, <=75, >75 ug/m3)
REF_KPX_RESERVE_WARNING_PCT = 10.0      # KPX operational reserve margin warning threshold (< 10%)
REF_KPX_RESERVE_ALERT_PCT = 5.5         # KPX operational reserve margin alert threshold (< 5.5%)


def _expected_moe_pm25_band(pm25: float) -> tuple[str, str]:
    if pm25 <= MOE_PM25_BAND_THRESHOLDS[0]:
        return ("좋음", "good")
    if pm25 <= MOE_PM25_BAND_THRESHOLDS[1]:
        return ("보통", "moderate")
    if pm25 <= MOE_PM25_BAND_THRESHOLDS[2]:
        return ("나쁨", "bad")
    return ("매우나쁨", "very_bad")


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


def _to_clean_float(val: Any) -> float | None:
    f = _to_strict_json_float(val)
    if f is None:
        return None
    return 0.0 if f == 0.0 else f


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
    """Return the first finite numeric value found along nested dict key paths."""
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
    """Normalize a rate that may be passed as a 0..1 fraction or 0..100 percentage."""
    return val / 100.0 if val > 1.0 else val


def _norm_rate_pct(val: float) -> float:
    """Normalize a rate to percentage points (0..100)."""
    return val * 100.0 if 0.0 <= val <= 1.0 else val


def _norm_score_100(val: float) -> float:
    """Normalize a satisfaction score that may be 0..1 or 0..100 to 0..100."""
    return val * 100.0 if 0.0 <= val <= 1.5 else val


def _check_anchor_field(
    anc: dict,
    paths: tuple[tuple[str, ...], ...],
    bound_key: str,
    *,
    norm=None,
    strict_primary: bool = False,
) -> tuple[bool, float | None, str | None]:
    lo, hi = AUDIT_ANCHOR_BOUNDS[bound_key]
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
            if not (math.isfinite(v) and lo <= v <= hi):
                return False, None, f"value at {'.'.join(path)} ({v}) out of bounds [{lo}, {hi}]"
            return True, v, None
    return True, None, None


def _to_numpy(engine: Any, arr: Any) -> np.ndarray:
    B = getattr(engine, "B", None)
    if B is not None and hasattr(B, "to_numpy"):
        return np.asarray(B.to_numpy(arr))
    return np.asarray(arr)


def _pearson(a: np.ndarray, b: np.ndarray) -> float | None:
    if a.size < 2 or b.size < 2 or a.size != b.size:
        return None
    sa = float(np.std(a))
    sb = float(np.std(b))
    if sa <= 1e-12 or sb <= 1e-12:
        return None
    r = float(np.corrcoef(a, b)[0, 1])
    return r if math.isfinite(r) else None


class RealityAuditor:
    """Evaluates live simulation snapshots against measured public reference data."""

    def __init__(
        self,
        repo_root: Path | str | None = None,
        *,
        anchors_path: Path | str | None = None,
    ):
        self.repo_root = Path(repo_root) if repo_root is not None else DEFAULT_REPO_ROOT
        self.anchors_path: Path | None = (
            Path(anchors_path).resolve()
            if anchors_path is not None and str(anchors_path).strip()
            else None
        )
        self._lock = threading.Lock()
        self.sources: list[str] = []
        self.anchors_updated_at: str | None = None
        self._reload_count: int = 0
        self._last_reload_utc_ms: int | None = None

        # Loaded measured reference baselines
        self.seoul_gu_code_by_key: dict[str, str] = {}
        self.seoul_living_pop: dict[str, dict[str, list[float]]] = {}  # code -> {"wd": [24], "we": [24]}
        self.kosis_sido_shares: dict[str, float] = {}
        self.kosis_total_pop: int | None = None

        self.ref_bok_cpi_target_pct: float = BOK_INFLATION_TARGET_PCT
        self.ref_cpi_yoy_pct: float = DEFAULT_CPI_YOY_REF_PCT
        self.ref_unemployment_pct: float = DEFAULT_UNEMPLOYMENT_PCT
        self.ref_base_rate_pct: float = 3.25
        self.ref_age65_share_pct: float = DEFAULT_AGE65_SHARE_PCT
        self.ref_tfr: float = DEFAULT_TFR
        self.ref_seoul_tfr: float = DEFAULT_SEOUL_TFR
        self.ref_extinction_risk_units: int = DEFAULT_EXTINCTION_RISK_UNITS
        self.ref_extinction_high_risk_units: int = DEFAULT_EXTINCTION_HIGH_RISK_UNITS
        self.ref_extinction_total_units: int = DEFAULT_EXTINCTION_TOTAL_UNITS
        self.ref_loneliness_rate: float = REF_LONELINESS_RATE
        self.ref_stress_rate: float = REF_STRESS_RATE
        self.ref_life_sat_10: float = REF_LIFE_SAT_10
        self.ref_daily_contacts_mean: float = REF_DAILY_CONTACTS_MEAN
        self.ref_contact_layer_targets: dict[str, float] = dict(DEFAULT_CONTACT_LAYER_TARGETS)
        self.ref_kdca_ili_threshold: float = REF_KDCA_ILI_THRESHOLD

        self._load_references()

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

    def _build_reference_state(
        self,
        *,
        strict_primary: bool = False,
        raw_text: str | None = None,
    ) -> tuple[dict[str, Any] | None, str | None]:
        sources: list[str] = []
        seoul_gu_code_by_key: dict[str, str] = {}
        seoul_living_pop: dict[str, dict[str, list[float]]] = {}
        kosis_sido_shares: dict[str, float] = {}
        kosis_total_pop: int | None = None

        ref_bok_cpi_target_pct = BOK_INFLATION_TARGET_PCT
        ref_cpi_yoy_pct = DEFAULT_CPI_YOY_REF_PCT
        ref_unemployment_pct = DEFAULT_UNEMPLOYMENT_PCT
        ref_base_rate_pct = 3.25
        ref_age65_share_pct = DEFAULT_AGE65_SHARE_PCT
        ref_tfr = DEFAULT_TFR
        ref_seoul_tfr = DEFAULT_SEOUL_TFR
        ref_extinction_risk_units = DEFAULT_EXTINCTION_RISK_UNITS
        ref_extinction_high_risk_units = DEFAULT_EXTINCTION_HIGH_RISK_UNITS
        ref_extinction_total_units = DEFAULT_EXTINCTION_TOTAL_UNITS
        ref_loneliness_rate = REF_LONELINESS_RATE
        ref_stress_rate = REF_STRESS_RATE
        ref_life_sat_10 = REF_LIFE_SAT_10
        ref_daily_contacts_mean = REF_DAILY_CONTACTS_MEAN
        ref_contact_layer_targets = dict(DEFAULT_CONTACT_LAYER_TARGETS)
        ref_ems_survival_pct = REF_EMS_SURVIVAL_PCT
        ref_iso_survey_60p = REF_ISO_SURVEY_60P
        ref_commute_survey_min = REF_COMMUTE_SURVEY_MIN
        anchors_updated_at: str | None = None

        # 1. Seoul 25-gu code <-> name map from world-static.json
        ws = self._read_json_into("public/data/world-static.json", sources)
        if ws and isinstance(ws.get("districts"), list):
            for d in ws["districts"]:
                code = str(d.get("code") or "").strip()
                name = str(d.get("name") or "").strip()
                if code and name:
                    seoul_gu_code_by_key[f"서울/{name}"] = code

        # 2. Seoul 25-gu hourly living population (OA-15439, 2025)
        lp = self._read_json_into("research/seoulsim/data/living-pop-gu-2025.json", sources)
        if lp and isinstance(lp.get("tot"), dict):
            for code, rec in lp["tot"].items():
                if not isinstance(rec, dict):
                    continue
                wd = rec.get("wd")
                we = rec.get("we")
                if isinstance(wd, list) and len(wd) == 24 and isinstance(we, list) and len(we) == 24:
                    seoul_living_pop[str(code)] = {
                        "wd": [float(v) for v in wd],
                        "we": [float(v) for v in we],
                    }

        # 3. KOSIS 17-sido resident registration totals
        kc = self._read_json_into("research/nationsim/data/kosis_calib.json", sources)
        if kc and isinstance(kc.get("sido"), list) and isinstance(kc.get("sido_pop"), list):
            sidos = kc["sido"]
            pops = kc["sido_pop"]
            if len(sidos) == len(pops) and len(sidos) > 0:
                total = sum(int(p) for p in pops if _is_finite_num(p))
                if total > 0:
                    kosis_total_pop = total
                    kosis_sido_shares = {
                        str(s): float(p) / float(total) for s, p in zip(sidos, pops)
                    }

        # 4. Macro economy measured references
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

        # 5. National and Seoul demography + 228-sigungu extinction-risk measured targets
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

        dt = self._read_json_into("research/seoulsim/data/demography-targets.json", sources)
        if dt:
            fert = dt.get("fertility")
            stfr = _to_float(fert.get("seoulTfr")) if isinstance(fert, dict) else None
            if stfr is not None and stfr > 0:
                ref_seoul_tfr = stfr

        ks = self._read_json_into("public/data/social/korea-social.json", sources)
        if ks and isinstance(ks.get("base"), dict):
            base = ks["base"]
            u_cnt = _to_float(base.get("units"))
            r_cnt = _to_float(base.get("risk"))
            h_cnt = _to_float(base.get("high"))
            if u_cnt is not None and u_cnt > 0:
                ref_extinction_total_units = int(round(u_cnt))
            if r_cnt is not None and r_cnt >= 0:
                ref_extinction_risk_units = int(round(r_cnt))
            if h_cnt is not None and h_cnt >= 0:
                ref_extinction_high_risk_units = int(round(h_cnt))

        # 6. Unified Korean calibration anchors (overrides economy, demography, and psyche/social)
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
                if anc.get("schema") != AUDIT_ANCHOR_SCHEMA:
                    return None, f"anchors schema must equal {AUDIT_ANCHOR_SCHEMA}"
                if "measured" in anc and not isinstance(anc.get("measured"), bool):
                    return None, "anchors measured flag must be a boolean"
                recognized = ("economy", "demography", "psycheAndSocial", "psyche", "macro", "social", "kosis")
                if not any(isinstance(anc.get(sec), dict) for sec in recognized):
                    return None, "anchors file missing recognized calibration sections"

            if isinstance(anc.get("updatedAt"), str) and anc["updatedAt"].strip():
                anchors_updated_at = anc["updatedAt"].strip()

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
                (
                    "seoul_tfr",
                    (
                        ("demography", "seoulTfr"),
                        ("seoulTfr",),
                    ),
                    None,
                ),
                (
                    "daily_contacts_mean",
                    (
                        ("psycheAndSocial", "dailyContactsMean"),
                        ("social", "dailyContactsMean"),
                        ("dailyContactsMean",),
                    ),
                    None,
                ),
            ]

            parsed_vals: dict[str, float] = {}
            for bound_key, paths, norm_fn in checks:
                ok_f, val_f, err_f = _check_anchor_field(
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
            ref_seoul_tfr = parsed_vals.get("seoul_tfr", ref_seoul_tfr)
            ref_age65_share_pct = parsed_vals.get("age65_share_pct", ref_age65_share_pct)
            ref_loneliness_rate = parsed_vals.get("lonely_rate", ref_loneliness_rate)
            ref_stress_rate = parsed_vals.get("stress_rate", ref_stress_rate)
            ref_life_sat_10 = parsed_vals.get("life_sat_10", ref_life_sat_10)
            ref_daily_contacts_mean = parsed_vals.get("daily_contacts_mean", ref_daily_contacts_mean)

            psyche_sec = anc.get("psycheAndSocial")
            if psyche_sec is not None and not isinstance(psyche_sec, dict):
                if strict_primary:
                    return None, "anchors psycheAndSocial section must be an object"
            elif isinstance(psyche_sec, dict) and "contactLayerBaseline" in psyche_sec:
                clb = psyche_sec.get("contactLayerBaseline")
                if not isinstance(clb, dict):
                    if strict_primary:
                        return None, "anchors psycheAndSocial.contactLayerBaseline must be an object"
                else:
                    if strict_primary and "measured" in clb and not isinstance(clb.get("measured"), bool):
                        return None, "anchors psycheAndSocial.contactLayerBaseline.measured must be a boolean"
                    cand_layers: dict[str, float] = {}
                    for lyr in CONTACT_LAYERS:
                        lv = _to_strict_json_float(clb.get(lyr)) if strict_primary else _to_float(clb.get(lyr))
                        if lv is not None and 0.01 <= lv <= 20.0:
                            cand_layers[lyr] = lv
                    if len(cand_layers) == len(CONTACT_LAYERS):
                        ref_contact_layer_targets = cand_layers
                    elif strict_primary:
                        return None, "anchors psycheAndSocial.contactLayerBaseline has missing or invalid layer values"

            sources.append(primary_label)

        return (
            {
                "sources": sources,
                "seoul_gu_code_by_key": seoul_gu_code_by_key,
                "seoul_living_pop": seoul_living_pop,
                "kosis_sido_shares": kosis_sido_shares,
                "kosis_total_pop": kosis_total_pop,
                "ref_bok_cpi_target_pct": ref_bok_cpi_target_pct,
                "ref_cpi_yoy_pct": ref_cpi_yoy_pct,
                "ref_unemployment_pct": ref_unemployment_pct,
                "ref_base_rate_pct": ref_base_rate_pct,
                "ref_age65_share_pct": ref_age65_share_pct,
                "ref_tfr": ref_tfr,
                "ref_seoul_tfr": ref_seoul_tfr,
                "ref_extinction_risk_units": ref_extinction_risk_units,
                "ref_extinction_high_risk_units": ref_extinction_high_risk_units,
                "ref_extinction_total_units": ref_extinction_total_units,
                "ref_loneliness_rate": ref_loneliness_rate,
                "ref_stress_rate": ref_stress_rate,
                "ref_life_sat_10": ref_life_sat_10,
                "ref_daily_contacts_mean": ref_daily_contacts_mean,
                "ref_contact_layer_targets": ref_contact_layer_targets,
                "ref_ems_survival_pct": ref_ems_survival_pct,
                "ref_iso_survey_60p": ref_iso_survey_60p,
                "ref_commute_survey_min": ref_commute_survey_min,
                "anchors_updated_at": anchors_updated_at,
            },
            None,
        )

    def _apply_reference_state_unlocked(self, state: dict[str, Any]) -> list[str]:
        tracked = (
            "ref_bok_cpi_target_pct",
            "ref_cpi_yoy_pct",
            "ref_unemployment_pct",
            "ref_base_rate_pct",
            "ref_age65_share_pct",
            "ref_tfr",
            "ref_seoul_tfr",
            "ref_extinction_risk_units",
            "ref_extinction_high_risk_units",
            "ref_loneliness_rate",
            "ref_stress_rate",
            "ref_life_sat_10",
            "ref_daily_contacts_mean",
            "ref_contact_layer_targets",
            "ref_ems_survival_pct",
            "ref_iso_survey_60p",
            "ref_commute_survey_min",
            "anchors_updated_at",
        )
        changed = [k for k in tracked if getattr(self, k, None) != state[k]]
        self.sources = list(state["sources"])
        self.seoul_gu_code_by_key = dict(state["seoul_gu_code_by_key"])
        self.seoul_living_pop = dict(state["seoul_living_pop"])
        self.kosis_sido_shares = dict(state["kosis_sido_shares"])
        self.kosis_total_pop = state["kosis_total_pop"]
        self.ref_bok_cpi_target_pct = state["ref_bok_cpi_target_pct"]
        self.ref_cpi_yoy_pct = state["ref_cpi_yoy_pct"]
        self.ref_unemployment_pct = state["ref_unemployment_pct"]
        self.ref_base_rate_pct = state["ref_base_rate_pct"]
        self.ref_age65_share_pct = state["ref_age65_share_pct"]
        self.ref_tfr = state["ref_tfr"]
        self.ref_seoul_tfr = state["ref_seoul_tfr"]
        self.ref_extinction_risk_units = state["ref_extinction_risk_units"]
        self.ref_extinction_high_risk_units = state["ref_extinction_high_risk_units"]
        self.ref_extinction_total_units = state["ref_extinction_total_units"]
        self.ref_loneliness_rate = state["ref_loneliness_rate"]
        self.ref_stress_rate = state["ref_stress_rate"]
        self.ref_life_sat_10 = state["ref_life_sat_10"]
        self.ref_daily_contacts_mean = state["ref_daily_contacts_mean"]
        self.ref_contact_layer_targets = dict(state["ref_contact_layer_targets"])
        self.ref_ems_survival_pct = state["ref_ems_survival_pct"]
        self.ref_iso_survey_60p = state["ref_iso_survey_60p"]
        self.ref_commute_survey_min = state["ref_commute_survey_min"]
        self.anchors_updated_at = state["anchors_updated_at"]
        return changed

    def _load_references(self) -> None:
        state, _ = self._build_reference_state(strict_primary=False)
        if state is not None:
            with self._lock:
                self._apply_reference_state_unlocked(state)

    def stage_reload_references(
        self,
        *,
        raw_text: str | None = None,
    ) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
        """Parse and validate candidate reference state without mutating live auditor state."""
        state, err = self._build_reference_state(strict_primary=True, raw_text=raw_text)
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

    def commit_staged_references(self, state: dict[str, Any]) -> dict[str, Any]:
        """Atomically apply a previously staged reference state under lock."""
        utc_ms = int(time.time() * 1000)
        with self._lock:
            changed = self._apply_reference_state_unlocked(state)
            self._reload_count += 1
            self._last_reload_utc_ms = utc_ms
            return {
                "ok": True,
                "reloaded": True,
                "updated_at": self.anchors_updated_at,
                "reload_count": int(self._reload_count),
                "reloaded_utc_ms": utc_ms,
                "changed_fields": changed,
                "sources": list(self.sources),
                "references": {
                    "bok_cpi_target_pct": round(self.ref_bok_cpi_target_pct, 3),
                    "cpi_yoy_pct": round(self.ref_cpi_yoy_pct, 3),
                    "base_rate_pct": round(self.ref_base_rate_pct, 3),
                    "unemployment_pct": round(self.ref_unemployment_pct, 3),
                    "tfr": round(self.ref_tfr, 3),
                    "age65_share_pct": round(self.ref_age65_share_pct, 3),
                    "loneliness_rate": round(self.ref_loneliness_rate, 4),
                    "stress_rate": round(self.ref_stress_rate, 4),
                    "life_sat_10": round(self.ref_life_sat_10, 3),
                },
            }

    def reload_references(self, *, raw_text: str | None = None) -> dict[str, Any]:
        """Parse and validate reference files first, then atomically swap under lock."""
        state, err_res = self.stage_reload_references(raw_text=raw_text)
        if state is None:
            return err_res or {"ok": False, "reloaded": False, "error": "invalid_anchors"}
        return self.commit_staged_references(state)

    def _add_check(
        self,
        checks: list[dict],
        gaps: list[dict],
        *,
        check_id: str,
        domain: str,
        status: str,
        measured: Any,
        estimated: Any,
        delta: float | None,
        unit: str,
        note: str,
        action: str = "",
    ) -> None:
        item = {
            "id": check_id,
            "domain": domain,
            "status": status,
            "measured": measured,
            "estimated": estimated,
            "delta": None if delta is None or not math.isfinite(delta) else round(float(delta), 4),
            "unit": unit,
            "note": note,
        }
        checks.append(item)
        if status != "ok":
            gaps.append(
                {
                    "id": check_id,
                    "domain": domain,
                    "status": status,
                    "severity": "high" if status == "alert" else "medium",
                    "measured": measured,
                    "estimated": estimated,
                    "delta": item["delta"],
                    "unit": unit,
                    "note": note,
                    "action": action or f"Inspect {domain} parameters for {check_id}.",
                }
            )

    def _eval_activity_circadian(
        self,
        checks: list[dict],
        gaps: list[dict],
        activities: dict,
        agents: int,
        hour: float,
        weekend: bool,
    ) -> None:
        counts: dict[str, float] = {}
        invalid = False
        for name in ACT_NAMES:
            raw = activities.get(name, 0)
            v = _to_float(raw)
            if v is None or v < 0:
                invalid = True
                counts[name] = 0.0
            else:
                counts[name] = v
        # Include any extra activity bins (e.g. "out") if present
        out_extra = _to_float(activities.get("out"))
        if out_extra is not None and out_extra > 0 and counts["shop"] == 0 and counts["leisure"] == 0:
            counts["leisure"] = out_extra

        total = sum(counts.values())
        if invalid or (agents > 0 and total <= 0):
            self._add_check(
                checks,
                gaps,
                check_id="activity_counts_valid",
                domain="activity_circadian",
                status="alert",
                measured={"min_total": max(1, agents)},
                estimated=round(total, 2),
                delta=round(total - agents, 2),
                unit="agents",
                note="Activity histogram is empty or contains non-finite or negative counts.",
                action="Verify engine step progression and device-to-host activity bincount sync.",
            )
            return

        if total <= 0:
            return

        shares = {k: counts[k] / total for k in ACT_NAMES}
        home_s = shares["home"]
        work_s = shares["work"]
        school_s = shares["school"]
        out_s = shares["shop"] + shares["leisure"]
        transit_s = shares["transit"]
        active_out_s = work_s + school_s + out_s
        max_share = max(shares.values())

        # Night sleeping window (23:00 to 05:00): home should clearly dominate (> 0.65)
        if hour < 5.0 or hour >= 23.0:
            ref_min = 0.65
            if home_s >= ref_min:
                st = "ok"
            elif home_s >= 0.40:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="circadian_night_home_share",
                domain="activity_circadian",
                status=st,
                measured={"min_share": ref_min, "reference_anchor": 0.85},
                estimated=round(home_s, 4),
                delta=round(home_s - ref_min, 4),
                unit="share",
                note="Late-night home share against circadian baseline (home should dominate > 0.65).",
                action="Check archetype departure/return hours and WorldClock timezone or day rollover.",
            )
        # Weekday core daytime (10:00 to 17:00): work + school + out > 0.25 and not collapsed
        elif not weekend and 10.0 <= hour < 17.0:
            ref_min = 0.25
            if active_out_s >= ref_min and max_share < 0.98:
                st = "ok"
            elif active_out_s >= 0.12 and max_share < 0.995:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="circadian_weekday_daytime_active",
                domain="activity_circadian",
                status=st,
                measured={"min_share": ref_min, "reference_anchor": 0.50},
                estimated=round(active_out_s, 4),
                delta=round(active_out_s - ref_min, 4),
                unit="share",
                note="Weekday daytime work+school+out share against expected daytime activity (> 0.25).",
                action="Inspect ArchetypeBrain commute_p, outing_p, and schedule holiday overrides.",
            )
        # Weekend daytime (10:00 to 19:00): non-home activity should exist without collapsing
        elif weekend and 10.0 <= hour < 19.0:
            non_home = 1.0 - home_s
            ref_min = 0.10
            if non_home >= ref_min and max_share < 0.98:
                st = "ok"
            elif non_home >= 0.04:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="circadian_weekend_daytime_active",
                domain="activity_circadian",
                status=st,
                measured={"min_share": ref_min, "reference_anchor": 0.30},
                estimated=round(non_home, 4),
                delta=round(non_home - ref_min, 4),
                unit="share",
                note="Weekend daytime non-home share against weekend mobility range.",
                action="Verify weekend archetype outing_p and evening_p parameters.",
            )
        else:
            # Morning / evening transition windows: detect frozen or collapsed state
            non_home = 1.0 - home_s
            if max_share < 0.995 and (non_home >= 0.02 or hour < 6.0):
                st = "ok"
            elif max_share < 0.999:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="circadian_transition_non_collapsed",
                domain="activity_circadian",
                status=st,
                measured={"max_single_bin_share": 0.99},
                estimated=round(max_share, 4),
                delta=round(max_share - 0.99, 4),
                unit="share",
                note="Checks transition-hour activity distribution is not frozen in a single bin.",
                action="Verify engine tick events are advancing across window boundaries.",
            )

        # Detect completely collapsed activity diversity during active hours (07:00 to 21:00)
        if 7.0 <= hour < 21.0:
            nonzero_bins = sum(1 for v in shares.values() if v > 1e-4)
            if nonzero_bins >= 3:
                st = "ok"
            elif nonzero_bins == 2:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="activity_distribution_diversity",
                domain="activity_circadian",
                status=st,
                measured={"min_active_bins": 3},
                estimated=nonzero_bins,
                delta=float(nonzero_bins - 3),
                unit="bins",
                note="Number of populated activity bins during daytime/evening hours.",
                action="Check whether plan compaction or archetype tables collapsed all roles into one state.",
            )

        # Transit share sanity check (also part of spatial_traffic domain)
        max_ok_transit = 0.12 if (hour < 5.0 or hour >= 23.0) else 0.35
        max_drift_transit = 0.22 if (hour < 5.0 or hour >= 23.0) else 0.50
        if transit_s <= max_ok_transit:
            st = "ok"
        elif transit_s <= max_drift_transit:
            st = "drift"
        else:
            st = "alert"
        self._add_check(
            checks,
            gaps,
            check_id="transit_share_bounds",
            domain="spatial_traffic",
            status=st,
            measured={"max_share": max_ok_transit},
            estimated=round(transit_s, 4),
            delta=round(transit_s - max_ok_transit, 4),
            unit="share",
            note="Simultaneous in-transit agent share should stay within plausible mobility bounds.",
            action="Inspect traffic congestion multiplier and trip_duration speed_scale for deadlock.",
        )

    def _eval_spatial_traffic(
        self,
        checks: list[dict],
        gaps: list[dict],
        world_snapshot: dict,
        agents: int,
        hour: float,
        weekend: bool,
        engine: Any,
        regions_obj: Any,
    ) -> None:
        # 1. Hot tiles concentration check
        hot_tiles = world_snapshot.get("hot_tiles")
        if isinstance(hot_tiles, list) and hot_tiles and agents > 0:
            top_counts = []
            bad_tile = False
            for entry in hot_tiles:
                if isinstance(entry, (list, tuple)) and len(entry) >= 2:
                    c = _to_float(entry[1])
                    if c is None or c < 0:
                        bad_tile = True
                    else:
                        top_counts.append(c)
                elif isinstance(entry, dict) and "count" in entry:
                    c = _to_float(entry["count"])
                    if c is None or c < 0:
                        bad_tile = True
                    else:
                        top_counts.append(c)
            if bad_tile:
                self._add_check(
                    checks,
                    gaps,
                    check_id="hot_tiles_concentration",
                    domain="spatial_traffic",
                    status="alert",
                    measured={"max_top1_share": 0.60},
                    estimated=None,
                    delta=None,
                    unit="share",
                    note="Hot tile counts contain non-finite or negative values.",
                    action="Check tiles.occupied_top aggregation.",
                )
            elif top_counts and agents >= 100:
                top1_share = max(top_counts) / float(agents)
                if top1_share <= 0.60:
                    st = "ok"
                elif top1_share <= 0.85:
                    st = "drift"
                else:
                    st = "alert"
                self._add_check(
                    checks,
                    gaps,
                    check_id="hot_tiles_concentration",
                    domain="spatial_traffic",
                    status=st,
                    measured={"max_top1_share": 0.60},
                    estimated=round(top1_share, 4),
                    delta=round(top1_share - 0.60, 4),
                    unit="share",
                    note="Top 1 km tile share of total population (detects spatial collapse to one coordinate).",
                    action="Verify population home/work placement and cell capacity weights.",
                )

        # 2. Live engine agent coordinate finiteness and optional Seoul 25-gu comparison
        if engine is None:
            return
        try:
            px, pz = engine.positions()
            x = _to_numpy(engine, px).astype(np.float64, copy=False)
            z = _to_numpy(engine, pz).astype(np.float64, copy=False)
        except Exception as exc:
            self._add_check(
                checks,
                gaps,
                check_id="agent_positions_finite",
                domain="spatial_traffic",
                status="alert",
                measured={"finite_share": 1.0},
                estimated=0.0,
                delta=-1.0,
                unit="share",
                note=f"Failed to read live engine positions: {type(exc).__name__}.",
                action="Inspect engine state tensors (fx, fz, tx, tz, t0, t1).",
            )
            return

        if x.size == 0:
            return

        finite_mask = np.isfinite(x) & np.isfinite(z) & (np.abs(x) < 2.0e6) & (np.abs(z) < 2.0e6)
        finite_share = float(np.mean(finite_mask))
        self._add_check(
            checks,
            gaps,
            check_id="agent_positions_finite",
            domain="spatial_traffic",
            status="ok" if finite_share >= 0.9999 else ("drift" if finite_share >= 0.99 else "alert"),
            measured={"finite_share": 1.0},
            estimated=round(finite_share, 6),
            delta=round(finite_share - 1.0, 6),
            unit="share",
            note="Share of live agents with finite coordinates inside Korea bounds.",
            action="Check lerp_position for zero-length segments or NaN coordinates.",
        )

        # 3. Seoul 25-gu live presence vs living-pop-gu-2025.json
        if regions_obj is not None and self.seoul_living_pop and self.seoul_gu_code_by_key:
            self._eval_seoul_gu_presence(checks, gaps, x, z, finite_mask, hour, weekend, regions_obj)

        # 4. National 17-sido resident share vs kosis_calib.json (when population spans multiple sidos)
        if regions_obj is not None and self.kosis_sido_shares:
            self._eval_kosis_sido_shares(checks, gaps, engine, regions_obj)

    def _eval_seoul_gu_presence(
        self,
        checks: list[dict],
        gaps: list[dict],
        x: np.ndarray,
        z: np.ndarray,
        finite_mask: np.ndarray,
        hour: float,
        weekend: bool,
        regions_obj: Any,
    ) -> None:
        keys = getattr(regions_obj, "keys", None)
        rx = getattr(regions_obj, "x", None)
        rz = getattr(regions_obj, "z", None)
        if keys is None or rx is None or rz is None:
            return

        seoul_idx = []
        seoul_codes = []
        for idx, k in enumerate(keys):
            code = self.seoul_gu_code_by_key.get(str(k))
            if code and code in self.seoul_living_pop:
                seoul_idx.append(idx)
                seoul_codes.append(code)
        if len(seoul_idx) < 10:
            return

        sx = np.asarray(rx, dtype=np.float64)[seoul_idx]
        sz = np.asarray(rz, dtype=np.float64)[seoul_idx]
        pad = 8000.0
        in_seoul = (
            finite_mask
            & (x >= float(sx.min()) - pad)
            & (x <= float(sx.max()) + pad)
            & (z >= float(sz.min()) - pad)
            & (z <= float(sz.max()) + pad)
        )
        xs = x[in_seoul]
        zs = z[in_seoul]
        if xs.size < len(seoul_idx):
            return

        # Deterministic stride cap so auditing millions of agents stays under ~10 ms
        if xs.size > 150_000:
            stride = max(1, xs.size // 100_000)
            xs = xs[::stride]
            zs = zs[::stride]

        counts = np.zeros(len(seoul_idx), dtype=np.int64)
        chunk = 20_000
        for start in range(0, xs.size, chunk):
            xc = xs[start : start + chunk, None]
            zc = zs[start : start + chunk, None]
            d2 = (xc - sx[None, :]) ** 2 + (zc - sz[None, :]) ** 2
            nearest = np.argmin(d2, axis=1)
            counts += np.bincount(nearest, minlength=len(seoul_idx))

        total_s = float(counts.sum())
        if total_s <= 0:
            return

        est_shares = counts.astype(np.float64) / total_s
        day_key = "we" if weekend else "wd"
        h_idx = int(math.floor(hour)) % 24
        meas_raw = np.array([self.seoul_living_pop[c][day_key][h_idx] for c in seoul_codes], dtype=np.float64)
        meas_sum = float(meas_raw.sum())
        if meas_sum <= 0:
            return
        meas_shares = meas_raw / meas_sum

        corr = _pearson(est_shares, meas_shares)
        mape = float(np.mean(np.abs(est_shares - meas_shares) / np.maximum(meas_shares, 1e-6)) * 100.0)

        if corr is not None:
            st_r = "ok" if corr >= 0.70 else ("drift" if corr >= 0.45 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="seoul_gu_living_pop_corr",
                domain="spatial_traffic",
                status=st_r,
                measured={
                    "min_r": 0.70,
                    "source": "living-pop-gu-2025.json",
                    "day_type": day_key,
                    "hour": h_idx,
                    "n_gu": len(seoul_codes),
                },
                estimated=round(corr, 4),
                delta=round(corr - 0.70, 4),
                unit="pearson_r",
                note="Correlation of live simulated Seoul 25-gu presence shares vs measured 2025 living population.",
                action="Review Seoul gu job/resident weights, commuting OD matrix, and daytime outflow.",
            )

        st_m = "ok" if mape <= 35.0 else ("drift" if mape <= 55.0 else "alert")
        self._add_check(
            checks,
            gaps,
            check_id="seoul_gu_living_pop_mape",
            domain="spatial_traffic",
            status=st_m,
            measured={
                "max_mape_pct": 35.0,
                "source": "living-pop-gu-2025.json",
                "day_type": day_key,
                "hour": h_idx,
            },
            estimated=round(mape, 2),
            delta=round(mape - 35.0, 2),
            unit="pct",
            note="Mean absolute percentage error across Seoul 25-gu shares vs measured 2025 living population.",
            action="Check gu-level work destination gravity and evening leisure radius.",
        )

    def _eval_kosis_sido_shares(
        self,
        checks: list[dict],
        gaps: list[dict],
        engine: Any,
        regions_obj: Any,
    ) -> None:
        pop_host = getattr(engine, "pop_host", None)
        reg_arr = getattr(pop_host, "region", None) if pop_host is not None else None
        keys = getattr(regions_obj, "keys", None)
        if reg_arr is None or keys is None:
            return
        sidos = [str(k).split("/", 1)[0] for k in keys]
        unique_sidos = set(sidos)
        if len(unique_sidos) < 10:
            return
        reg_np = np.asarray(reg_arr, dtype=np.int64)
        if reg_np.size == 0 or int(reg_np.max()) >= len(keys):
            return
        reg_counts = np.bincount(reg_np, minlength=len(keys))
        sim_by_sido: dict[str, float] = {}
        for idx, cnt in enumerate(reg_counts):
            sd = sidos[idx]
            sim_by_sido[sd] = sim_by_sido.get(sd, 0.0) + float(cnt)
        tot = sum(sim_by_sido.values())
        if tot <= 0:
            return
        common = [sd for sd in self.kosis_sido_shares if sd in sim_by_sido]
        if len(common) < 10:
            return
        est_v = np.array([sim_by_sido[sd] / tot for sd in common], dtype=np.float64)
        meas_v = np.array([self.kosis_sido_shares[sd] for sd in common], dtype=np.float64)
        meas_v = meas_v / float(meas_v.sum())
        corr = _pearson(est_v, meas_v)
        if corr is not None:
            st = "ok" if corr >= 0.90 else ("drift" if corr >= 0.75 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="kosis_sido_resident_corr",
                domain="spatial_traffic",
                status=st,
                measured={"min_r": 0.90, "source": "kosis_calib.json", "n_sido": len(common)},
                estimated=round(corr, 4),
                delta=round(corr - 0.90, 4),
                unit="pearson_r",
                note="Correlation of simulated home-region 17-sido shares vs measured KOSIS resident registration.",
                action="Use load_korea(calib='kosis') to calibrate regional resident totals.",
            )

    def _eval_macro(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        # 1. CPI YoY (%) vs Bank of Korea 2.0% target (and Nov 2026 2.7% measured reference)
        cpi = _first_num(
            macro_state,
            (
                ("nation", "economy", "cpiYoY"),
                ("city", "economy", "cpiYoY"),
                ("economy", "cpiYoY"),
                ("economy", "cpi_yoy"),
                ("seoul", "economy", "cpiYoY"),
                ("national", "economy", "cpiYoY"),
                ("national", "cpiYoY"),
                ("macro", "cpiYoY"),
                ("directives", "worldBrief", "cpiYoY"),
                ("cpiYoY",),
                ("cpi_yoy",),
            ),
        )
        if cpi is not None:
            delta = cpi - self.ref_bok_cpi_target_pct
            abs_d = abs(delta)
            st = "ok" if abs_d <= 3.0 else ("drift" if abs_d <= 6.0 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_cpi_yoy",
                domain="macro_economy",
                status=st,
                measured={
                    "bok_target_pct": self.ref_bok_cpi_target_pct,
                    "reference_pct": self.ref_cpi_yoy_pct,
                },
                estimated=round(cpi, 3),
                delta=round(delta, 3),
                unit="pct",
                note=f"Simulated CPI YoY compared against Bank of Korea {self.ref_bok_cpi_target_pct:.1f}% inflation target.",
                action="Inspect base rate, wage-price pass-through, and demand shock scaling in macro-service.",
            )

        # 2. Unemployment rate vs measured baseline (3.5% in economy-kr.json)
        unemp_raw = _first_num(
            macro_state,
            (
                ("nation", "economy", "unemployment"),
                ("nation", "economy", "unemploymentRate"),
                ("city", "economy", "unemployment"),
                ("city", "economy", "unemploymentRate"),
                ("economy", "unemploymentRate"),
                ("economy", "unemployment_rate"),
                ("economy", "unemployment"),
                ("seoul", "economy", "unemploymentRate"),
                ("national", "economy", "unemploymentRate"),
                ("national", "unemploymentRate"),
                ("macro", "unemploymentRate"),
                ("directives", "worldBrief", "unemployment"),
                ("unemploymentRate",),
                ("unemployment_rate",),
                ("unemployment",),
            ),
        )
        if unemp_raw is not None:
            unemp_pct = _norm_rate_pct(unemp_raw)
            delta = unemp_pct - self.ref_unemployment_pct
            if 0.5 <= unemp_pct <= self.ref_unemployment_pct + 4.0:
                st = "ok"
            elif 0.2 <= unemp_pct <= self.ref_unemployment_pct + 8.5:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="macro_unemployment_rate",
                domain="macro_economy",
                status=st,
                measured={"baseline_pct": self.ref_unemployment_pct},
                estimated=round(unemp_pct, 3),
                delta=round(delta, 3),
                unit="pct",
                note="Simulated unemployment rate compared against reference baseline.",
                action="Check labor matching efficiency, separation rate, and minimum wage / shock elasticity.",
            )

        # 3. Seoul governance satisfaction
        seoul_sat_raw = _first_num(
            macro_state,
            (
                ("city", "governance", "sat"),
                ("city", "governance", "satisfaction"),
                ("governance", "seoul", "satisfaction"),
                ("governance", "seoul", "sat"),
                ("governance", "city", "sat"),
                ("seoul", "satisfaction"),
                ("seoul", "sat"),
                ("city", "sat"),
                ("directives", "worldBrief", "seoulSat"),
                ("seoulSatisfaction",),
                ("seoul_satisfaction",),
            ),
        )
        if seoul_sat_raw is not None:
            sat = _norm_score_100(seoul_sat_raw)
            if 35.0 <= sat <= 85.0:
                st = "ok"
            elif 20.0 <= sat <= 95.0:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="macro_seoul_satisfaction",
                domain="macro_economy",
                status=st,
                measured={"plausible_range": [35.0, 85.0]},
                estimated=round(sat, 2),
                delta=round(sat - 60.0, 2),
                unit="index_0_100",
                note="Simulated Seoul governance satisfaction index (model estimate, not a survey).",
                action="Check Seoul public service load weights, transit congestion, and tax burden.",
            )

        # 4. National governance satisfaction
        nat_sat_raw = _first_num(
            macro_state,
            (
                ("nation", "governance", "sat"),
                ("nation", "governance", "satisfaction"),
                ("governance", "national", "satisfaction"),
                ("governance", "national", "sat"),
                ("governance", "nation", "sat"),
                ("national", "satisfaction"),
                ("national", "sat"),
                ("nation", "sat"),
                ("directives", "worldBrief", "nationSat"),
                ("nationalSatisfaction",),
                ("national_satisfaction",),
            ),
        )
        if nat_sat_raw is not None:
            sat = _norm_score_100(nat_sat_raw)
            if 35.0 <= sat <= 85.0:
                st = "ok"
            elif 20.0 <= sat <= 95.0:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="macro_national_satisfaction",
                domain="macro_economy",
                status=st,
                measured={"plausible_range": [35.0, 85.0]},
                estimated=round(sat, 2),
                delta=round(sat - 60.0, 2),
                unit="index_0_100",
                note="Simulated national governance satisfaction index (model estimate, not a survey).",
                action="Check regional equity weights and macro economic feedback in governance-korea.",
            )

        # 5. Extreme fiscal or complaint stress
        fiscal_stress = _first_num(
            macro_state,
            (
                ("governance", "fiscalStress"),
                ("governance", "fiscal_stress"),
                ("economy", "fiscalStress"),
                ("fiscalStress",),
                ("fiscal_stress",),
            ),
        )
        if fiscal_stress is not None:
            fs = _norm_rate_fraction(fiscal_stress)
            st = "ok" if fs <= 0.65 else ("drift" if fs <= 0.85 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_fiscal_stress",
                domain="macro_economy",
                status=st,
                measured={"max_healthy_index": 0.65},
                estimated=round(fs, 4),
                delta=round(fs - 0.65, 4),
                unit="index_0_1",
                note="Simulated municipal/national fiscal stress index.",
                action="Review tax revenue vs spending balance and deficit stabilizers.",
            )

        complaint_stress = _first_num(
            macro_state,
            (
                ("governance", "complaintStress"),
                ("governance", "complaint_stress"),
                ("governance", "seoul", "complaintStress"),
                ("complaintStress",),
                ("complaint_stress",),
            ),
        )
        if complaint_stress is not None:
            cs = _norm_rate_fraction(complaint_stress)
            st = "ok" if cs <= 0.65 else ("drift" if cs <= 0.85 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_complaint_stress",
                domain="macro_economy",
                status=st,
                measured={"max_healthy_index": 0.65},
                estimated=round(cs, 4),
                delta=round(cs - 0.65, 4),
                unit="index_0_1",
                note="Simulated civic complaint pressure index.",
                action="Check district service bottleneck and citizen sentiment feedback gain.",
            )

        # 6. Optional demographic sanity checks against korea-targets.json, demography-targets.json, and korea-social.json
        tfr_est = _first_num(
            macro_state,
            (
                ("demography", "nationalTfr"),
                ("demography", "tfr"),
                ("nation", "demography", "nationalTfr"),
                ("national", "tfr"),
                ("nation", "tfr"),
                ("tfr",),
            ),
        )
        if tfr_est is not None:
            delta = tfr_est - self.ref_tfr
            st = "ok" if 0.40 <= tfr_est <= 2.10 else ("drift" if 0.25 <= tfr_est <= 2.80 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_demography_tfr",
                domain="macro_economy",
                status=st,
                measured={"reference_tfr_2024": self.ref_tfr, "measured": True},
                estimated=round(tfr_est, 3),
                delta=round(delta, 3),
                unit="births_per_woman",
                note=f"Simulated total fertility rate compared against Statistics Korea 2024 reference ({self.ref_tfr:.2f}).",
                action="Inspect housing/childcare fertility multipliers in demography model.",
            )

        seoul_tfr_est = _first_num(
            macro_state,
            (
                ("demography", "seoulTfr"),
                ("city", "demography", "seoulTfr"),
            ),
        )
        if seoul_tfr_est is not None:
            delta = seoul_tfr_est - self.ref_seoul_tfr
            st = "ok" if 0.30 <= seoul_tfr_est <= 1.80 else ("drift" if 0.20 <= seoul_tfr_est <= 2.40 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_demography_seoul_tfr",
                domain="macro_economy",
                status=st,
                measured={
                    "reference_seoul_tfr_2024": self.ref_seoul_tfr,
                    "period": "2024-final",
                    "agency": "Statistics Korea",
                    "measured": True,
                },
                estimated=round(seoul_tfr_est, 3),
                delta=round(delta, 3),
                unit="births_per_woman",
                note=f"Simulated Seoul TFR compared against Statistics Korea 2024 Seoul reference ({self.ref_seoul_tfr:.2f}).",
                action="Review Seoul rent pressure, housing supply, and WFH fertility weights.",
            )

        age65_est = _first_num(
            macro_state,
            (
                ("demography", "age65SharePct"),
                ("demography", "age65_pct"),
                ("demography", "age65Share"),
                ("national", "age65SharePct"),
                ("age65SharePct",),
            ),
        )
        if age65_est is not None:
            age65_pct = _norm_rate_pct(age65_est)
            delta = age65_pct - self.ref_age65_share_pct
            st = "ok" if 12.0 <= age65_pct <= 45.0 else ("drift" if 8.0 <= age65_pct <= 55.0 else "alert")
            self._add_check(
                checks,
                gaps,
                check_id="macro_demography_age65_share",
                domain="macro_economy",
                status=st,
                measured={"reference_age65_pct": self.ref_age65_share_pct, "period": "2024-12", "measured": True},
                estimated=round(age65_pct, 2),
                delta=round(delta, 2),
                unit="pct",
                note=f"Simulated age 65+ share compared against KOSIS/MOIS 2024-12 reference ({self.ref_age65_share_pct:.2f}%).",
                action="Check cohort aging step and mortality table scaling.",
            )

        ext_risk_units = _first_num(
            macro_state,
            (
                ("demography", "extinctionRisk", "riskUnits"),
                ("nation", "demography", "extinctionRiskUnits"),
            ),
        )
        if ext_risk_units is not None:
            ext_high_units = _first_num(
                macro_state,
                (
                    ("demography", "extinctionRisk", "highRiskUnits"),
                    ("nation", "demography", "highRiskUnits"),
                ),
            )
            ext_total_units = _first_num(
                macro_state,
                (
                    ("demography", "extinctionRisk", "units"),
                ),
            )
            tot_u = int(round(ext_total_units)) if ext_total_units is not None and ext_total_units > 0 else self.ref_extinction_total_units
            risk_u = int(round(ext_risk_units))
            high_u = int(round(ext_high_units)) if ext_high_units is not None else None
            delta = float(risk_u - self.ref_extinction_risk_units)
            abs_d = abs(delta)
            inconsistent = (risk_u < 0 or risk_u > tot_u) or (high_u is not None and (high_u < 0 or high_u > risk_u))
            if inconsistent:
                st = "alert"
            elif abs_d <= 25.0:
                st = "ok"
            elif abs_d <= 50.0:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="macro_demography_extinction_risk",
                domain="macro_economy",
                status=st,
                measured={
                    "reference_risk_units": self.ref_extinction_risk_units,
                    "reference_high_risk_units": self.ref_extinction_high_risk_units,
                    "total_units": self.ref_extinction_total_units,
                    "period": "2026-11",
                    "agency": "MOIS and KEIS",
                    "measured": True,
                },
                estimated={
                    "risk_units": risk_u,
                    "high_risk_units": high_u,
                    "units": tot_u,
                },
                delta=round(delta, 1),
                unit="sigungu_count",
                note=(
                    f"Simulated 228-sigungu KEIS extinction-risk count compared against "
                    f"MOIS/KEIS 2026-11 baseline ({self.ref_extinction_risk_units} at-risk, "
                    f"{self.ref_extinction_high_risk_units} high-risk)."
                ),
                action="Review regional balance youth-retention rates and cohort aging parameters.",
            )

    def _eval_sentiment(self, checks: list[dict], gaps: list[dict], sentiment: dict) -> None:
        sample_count = _first_num(sentiment, (("sampleCount",), ("sample_count",), ("activeMinds",)))
        if sample_count is not None and sample_count <= 0:
            # Cold-start mind-service with 0 promoted minds: skip rate drift alarms
            return

        # 1. Mean mood finiteness & plausibility (-1..1)
        mood_present = any(k in sentiment for k in ("meanMood", "mean_mood", "mood"))
        mood = _first_num(sentiment, (("meanMood",), ("mean_mood",), ("mood",)))
        if mood_present and mood is None:
            self._add_check(
                checks,
                gaps,
                check_id="sentiment_mean_mood",
                domain="citizen_sentiment",
                status="alert",
                measured={"plausible_range": [-0.55, 0.75]},
                estimated=None,
                delta=None,
                unit="mood_-1_1",
                note="Mean citizen mood is non-finite (NaN or Inf).",
                action="Check mood decay and observation updates in mind-service.",
            )
        elif mood is not None:
            if -0.55 <= mood <= 0.75:
                st = "ok"
            elif -0.80 <= mood <= 0.90:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="sentiment_mean_mood",
                domain="citizen_sentiment",
                status=st,
                measured={"plausible_range": [-0.55, 0.75]},
                estimated=round(mood, 4),
                delta=round(mood, 4),
                unit="mood_-1_1",
                note="Mean promoted-citizen mood stays finite and within plausible bounds.",
                action="Verify mood clamping and world-brief sentiment weights in mind-service.",
            )

        # 2. Loneliness rate vs KOSIS 2023 reference (21.1%)
        lonely_raw = _first_num(
            sentiment,
            (("lonelinessRate",), ("loneliness_rate",), ("lonelyRate",), ("lonely_rate",)),
        )
        if lonely_raw is not None:
            lonely = _norm_rate_fraction(lonely_raw)
            delta = lonely - self.ref_loneliness_rate
            if 0.05 <= lonely <= 0.45:
                st = "ok"
            elif 0.0 <= lonely <= 0.65:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="sentiment_loneliness_rate",
                domain="citizen_sentiment",
                status=st,
                measured={"reference_rate": self.ref_loneliness_rate, "plausible_range": [0.05, 0.45]},
                estimated=round(lonely, 4),
                delta=round(delta, 4),
                unit="share",
                note=f"Simulated loneliness rate compared against KOSIS 2023 age 19+ baseline ({self.ref_loneliness_rate * 100.0:.1f}%).",
                action="Inspect social-tick contact rate and social isolation decay in mind-service.",
            )

        # 3. Stress rate vs KDCA 2024 reference (25.9%)
        stress_raw = _first_num(
            sentiment,
            (("stressRate",), ("stress_rate",), ("stressedRate",), ("stressed_rate",)),
        )
        if stress_raw is not None:
            stress = _norm_rate_fraction(stress_raw)
            delta = stress - self.ref_stress_rate
            if 0.08 <= stress <= 0.55:
                st = "ok"
            elif 0.0 <= stress <= 0.75:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="sentiment_stress_rate",
                domain="citizen_sentiment",
                status=st,
                measured={"reference_rate": self.ref_stress_rate, "plausible_range": [0.08, 0.55]},
                estimated=round(stress, 4),
                delta=round(delta, 4),
                unit="share",
                note=f"Simulated stress rate compared against KDCA 2024 stress perception baseline ({self.ref_stress_rate * 100.0:.1f}%).",
                action="Inspect commute/macro shock stress weights in mind-service.",
            )

        # 4. Optional presence-gated Son et al. (2025) 5-layer daily contact checks
        contacts = sentiment.get("contacts")
        if isinstance(contacts, dict):
            c_samples = _to_float(contacts.get("sampleCount"))
            if c_samples is not None and c_samples <= 0:
                return
            total_contacts = _to_float(contacts.get("totalPerDay"))
            if total_contacts is not None:
                delta = total_contacts - self.ref_daily_contacts_mean
                abs_d = abs(delta)
                st = "ok" if abs_d <= 1.2 else ("drift" if abs_d <= 2.4 else "alert")
                self._add_check(
                    checks,
                    gaps,
                    check_id="social_daily_contacts_total",
                    domain="citizen_sentiment",
                    status=st,
                    measured={
                        "reference_daily_contacts": self.ref_daily_contacts_mean,
                        "period": "2023-12 to 2024-02",
                        "source": "Son et al. (2025) BMC Infectious Diseases 25",
                        "measured": True,
                    },
                    estimated=round(total_contacts, 3),
                    delta=round(delta, 3),
                    unit="contacts_per_day",
                    note=f"Simulated daily contacts per person compared against Son et al. (2025) measured mean ({self.ref_daily_contacts_mean:.2f}/day).",
                    action="Tune contactScale calibration nudge in mind-service.",
                )

            by_layer = contacts.get("byLayer")
            if isinstance(by_layer, dict):
                est_vals = {}
                for lyr in CONTACT_LAYERS:
                    lv = _to_float(by_layer.get(lyr))
                    if lv is not None and lv >= 0.0:
                        est_vals[lyr] = lv
                if len(est_vals) == len(CONTACT_LAYERS):
                    est_sum = sum(est_vals.values())
                    ref_sum = sum(self.ref_contact_layer_targets.values())
                    if math.isfinite(est_sum) and est_sum > 0.0 and math.isfinite(ref_sum) and ref_sum > 0.0:
                        tvd_val = 0.5 * sum(
                            abs((est_vals[lyr] / est_sum) - (self.ref_contact_layer_targets[lyr] / ref_sum))
                            for lyr in CONTACT_LAYERS
                        )
                        st = "ok" if tvd_val <= 0.25 else ("drift" if tvd_val <= 0.45 else "alert")
                        self._add_check(
                            checks,
                            gaps,
                            check_id="social_contacts_5layer_balance",
                            domain="citizen_sentiment",
                            status=st,
                            measured={
                                "max_tvd": 0.25,
                                "target_by_layer": dict(self.ref_contact_layer_targets),
                                "layer_targets_measured": False,
                                "source": "SeoulSim calibrated 5-layer baseline (docs/research/AUDIT-2026-12.md)",
                            },
                            estimated=round(tvd_val, 4),
                            delta=round(tvd_val - 0.25, 4),
                            unit="tvd_0_1",
                            note="Total variation distance of simulated 5-layer contact shares vs SeoulSim calibrated baseline shares.",
                            action="Review contactLayerScales and WFH/transit shock weights in social-loop.",
                        )

    def _eval_panel_survey(self, checks: list[dict], gaps: list[dict], panel_survey: dict) -> None:
        sample_count = _first_num(panel_survey, (("sampleCount",), ("sample_count",), ("n",)))
        if sample_count is not None and sample_count <= 0:
            return

        # 1. Opinion dispersion ratio vs human survey benchmark (Bisbee et al. 2024 / Santurkar et al. 2023)
        sd_ratio = _first_num(
            panel_survey,
            (
                ("diversity", "sdRatioVsRef"),
                ("diversity", "sd_ratio_vs_ref"),
                ("sdRatioVsRef",),
                ("sd_ratio_vs_ref",),
            ),
        )
        if sd_ratio is not None:
            delta = sd_ratio - REF_PANEL_SD_RATIO
            if sd_ratio >= 0.65:
                st = "ok"
            elif sd_ratio >= 0.45:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="panel_variance_ratio",
                domain="panel_diversity",
                status=st,
                measured={
                    "human_survey_benchmark": REF_PANEL_SD_RATIO,
                    "min_ok_ratio": 0.65,
                    "reference": "Bisbee et al. 2024, Santurkar et al. 2023",
                },
                estimated=round(sd_ratio, 4),
                delta=round(delta, 4),
                unit="sd_ratio",
                note=(
                    "Simulated panel opinion SD ratio vs human survey benchmark "
                    "(detects LLM/rule variance compression per Bisbee et al. 2024 and Santurkar et al. 2023)."
                ),
                action=(
                    "Raise persona variance floor, preserve demographic heterogeneity, "
                    "and avoid over-smoothing survey responses in mind-service."
                ),
            )

        # 2. Test-retest self-consistency (Park et al. 2024 framing)
        retest = _first_num(
            panel_survey,
            (
                ("diversity", "testRetestConsistency"),
                ("diversity", "test_retest_consistency"),
                ("testRetestConsistency",),
                ("test_retest_consistency",),
            ),
        )
        if retest is not None:
            delta = retest - 0.70
            if retest >= 0.70:
                st = "ok"
            elif retest >= 0.50:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="panel_test_retest",
                domain="panel_diversity",
                status=st,
                measured={
                    "min_ok_consistency": 0.70,
                    "reference_anchor": 0.85,
                    "reference": "Park et al. 2024",
                },
                estimated=round(retest, 4),
                delta=round(delta, 4),
                unit="consistency_0_1",
                note=(
                    "Simulated panel test-retest self-consistency "
                    "(Park et al. 2024 interview-grounded persona stability framing)."
                ),
                action="Strengthen memory/grounding anchors and lower ungrounded sampling noise in mind-service.",
            )

        # 3. Weighted life satisfaction (0-10) vs Statistics Korea Quality of Life (6.4)
        life_sat = _first_num(
            panel_survey,
            (
                ("weighted", "meanLifeSat"),
                ("weighted", "mean_life_sat"),
                ("meanLifeSat",),
                ("mean_life_sat",),
            ),
        )
        if life_sat is not None:
            delta = life_sat - self.ref_life_sat_10
            abs_d = abs(delta)
            if abs_d <= 0.8:
                st = "ok"
            elif abs_d <= 1.5:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="panel_kosis_life_sat",
                domain="panel_diversity",
                status=st,
                measured={
                    "reference_life_sat_10": self.ref_life_sat_10,
                    "max_ok_abs_delta": 0.8,
                    "source": "Statistics Korea Quality of Life",
                },
                estimated=round(life_sat, 3),
                delta=round(delta, 3),
                unit="score_0_10",
                note=(
                    "Post-stratified panel mean life satisfaction compared against "
                    f"Statistics Korea Quality of Life benchmark ({self.ref_life_sat_10:.1f} on 0-10 scale)."
                ),
                action="Apply bounded lifeSatDelta calibration in mind-service via KoreanStatsCalibrator.",
            )

        # 4. Weighted loneliness rate vs KOSIS 2023 (0.211)
        lonely_raw = _first_num(
            panel_survey,
            (
                ("weighted", "lonelyRate"),
                ("weighted", "lonelinessRate"),
                ("weighted", "lonely_rate"),
                ("weighted", "loneliness_rate"),
                ("lonelyRate",),
                ("lonelinessRate",),
            ),
        )
        if lonely_raw is not None:
            lonely = _norm_rate_fraction(lonely_raw)
            delta = lonely - self.ref_loneliness_rate
            abs_d = abs(delta)
            if abs_d <= 0.08:
                st = "ok"
            elif abs_d <= 0.16:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="panel_kosis_lonely",
                domain="panel_diversity",
                status=st,
                measured={
                    "reference_rate": self.ref_loneliness_rate,
                    "max_ok_abs_delta": 0.08,
                    "source": "KOSIS 2023",
                },
                estimated=round(lonely, 4),
                delta=round(delta, 4),
                unit="share",
                note=f"Post-stratified panel loneliness rate compared against KOSIS 2023 benchmark ({self.ref_loneliness_rate * 100.0:.1f}%).",
                action="Apply bounded lonelyDelta calibration and check social-tick contact rate in mind-service.",
            )

    def _eval_social_problems(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        sp = macro_state.get("socialProblems")
        if not isinstance(sp, dict):
            return
        domains = sp.get("domains") if isinstance(sp.get("domains"), dict) else {}

        # 1. 119 OHCA cardiac arrest survival (%) vs KDCA/NFA 2025 measured 9.5%
        ems = domains.get("ems") if isinstance(domains.get("ems"), dict) else {}
        has_surv_rate = "survivalRate" in ems and ems.get("survivalRate") is not None
        has_surv_pct = "survivalPct" in ems and ems.get("survivalPct") is not None
        surv_rate = _to_float(ems.get("survivalRate"))
        surv_pct = _to_float(ems.get("survivalPct"))
        ems_measured = {
            "reference_survival_pct": self.ref_ems_survival_pct,
            "plausible_range_pct": [6.0, 18.0],
            "period": "2025",
            "source": "KDCA/NFA 2025 Acute Cardiac Arrest Survey (9.5% survival, 33.8% bystander CPR)",
            "measured": True,
        }
        if (has_surv_pct and surv_pct is None) or (has_surv_rate and surv_rate is None):
            self._add_check(
                checks,
                gaps,
                check_id="social_ems_survival",
                domain="social_problems",
                status="alert",
                measured=ems_measured,
                estimated=None,
                delta=None,
                unit="pct",
                note="Invalid non-finite or non-numeric EMS survival value (survivalPct or survivalRate) in socialProblems.domains.ems.",
                action="Inspect EMS survival calculation and reject NaN, Infinity, or non-numeric values in social-problems-live.",
            )
        else:
            if surv_pct is None and surv_rate is not None:
                surv_pct = surv_rate * 100.0 if surv_rate <= 1.0 else surv_rate
            if surv_pct is not None:
                delta = surv_pct - self.ref_ems_survival_pct
                if 6.0 <= surv_pct <= 18.0:
                    st = "ok"
                elif 4.0 <= surv_pct <= 24.0:
                    st = "drift"
                else:
                    st = "alert"
                self._add_check(
                    checks,
                    gaps,
                    check_id="social_ems_survival",
                    domain="social_problems",
                    status=st,
                    measured=ems_measured,
                    estimated=round(surv_pct, 2),
                    delta=round(delta, 2),
                    unit="pct",
                    note=(
                        "Live Valenzuela et al. (1997) Seoul 119 OHCA survival estimate compared against "
                        f"KDCA/NFA 2025 measured national survival ({self.ref_ems_survival_pct:.1f}%)."
                    ),
                    action="Inspect EMS arrival speed, bystander CPR rate, and active shock congestion weights.",
                )

        # 2. Senior isolation reconciled rate vs Statistics Korea 2023 Social Survey 60+ (0.407)
        lonely = domains.get("lonely") if isinstance(domains.get("lonely"), dict) else {}
        has_survey_eq = (
            "surveyEquivalentIsolationRate" in lonely
            and lonely.get("surveyEquivalentIsolationRate") is not None
        )
        survey_eq = _to_float(lonely.get("surveyEquivalentIsolationRate"))
        lonely_measured = {
            "reference_rate_60plus": self.ref_iso_survey_60p,
            "max_ok_abs_delta": 0.15,
            "period": "2023",
            "source": "Statistics Korea Quality of Life 2024 Report (2023 Social Survey, age 60+)",
            "measured": True,
        }
        if has_survey_eq and survey_eq is None:
            self._add_check(
                checks,
                gaps,
                check_id="social_senior_isolation_reconciled",
                domain="social_problems",
                status="alert",
                measured=lonely_measured,
                estimated=None,
                delta=None,
                unit="share",
                note="Invalid non-finite or non-numeric surveyEquivalentIsolationRate in socialProblems.domains.lonely.",
                action="Inspect senior isolation reconciliation and reject NaN, Infinity, or non-numeric values in social-problems-live.",
            )
        elif survey_eq is not None:
            survey_eq_f = _norm_rate_fraction(survey_eq)
            delta = survey_eq_f - self.ref_iso_survey_60p
            abs_d = abs(delta)
            if abs_d <= 0.15:
                st = "ok"
            elif abs_d <= 0.25:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="social_senior_isolation_reconciled",
                domain="social_problems",
                status=st,
                measured=lonely_measured,
                estimated=round(survey_eq_f, 4),
                delta=round(delta, 4),
                unit="share",
                note=(
                    "Reconciled senior isolation rate (bridged from 1-week simulated no-tie baseline 0.7043 "
                    f"per AUDIT-2026-12 TODO #5) compared against Statistics Korea 2023 Social Survey 60+ ({self.ref_iso_survey_60p:.3f})."
                ),
                action="Inspect senior welfare share, mind-service loneliness delta, and civic senior_care_ally norms.",
            )

        # 3. Seoul commute mean (min) vs Seoul Survey 2025 (32.66 min)
        comm = domains.get("commute") if isinstance(domains.get("commute"), dict) else {}
        has_comm_min = "meanMin" in comm and comm.get("meanMin") is not None
        comm_min = _to_float(comm.get("meanMin"))
        comm_measured = {
            "reference_mean_min": self.ref_commute_survey_min,
            "plausible_range_min": [20.0, 52.0],
            "period": "2025",
            "source": "Seoul Survey 2025 DT_201011_I050008 (one-way commute and school time)",
            "measured": True,
        }
        if has_comm_min and comm_min is None:
            self._add_check(
                checks,
                gaps,
                check_id="social_commute_mean_min",
                domain="social_problems",
                status="alert",
                measured=comm_measured,
                estimated=None,
                delta=None,
                unit="minutes",
                note="Invalid non-finite or non-numeric meanMin in socialProblems.domains.commute.",
                action="Inspect commute duration calculation and reject NaN, Infinity, or non-numeric values in social-problems-live.",
            )
        elif comm_min is not None:
            delta = comm_min - self.ref_commute_survey_min
            if 20.0 <= comm_min <= 52.0:
                st = "ok"
            elif 14.0 <= comm_min <= 65.0:
                st = "drift"
            else:
                st = "alert"
            self._add_check(
                checks,
                gaps,
                check_id="social_commute_mean_min",
                domain="social_problems",
                status=st,
                measured=comm_measured,
                estimated=round(comm_min, 2),
                delta=round(delta, 2),
                unit="minutes",
                note=(
                    "Live 25-gu Seoul commute mean compared against Seoul Survey 2025 measured "
                    f"one-way commute/school mean ({self.ref_commute_survey_min:.2f} min)."
                ),
                action="Check WFH policy, transit budget share, congestion input, and active transit_strike shocks.",
            )

        # 4. Composite vulnerability index bounds and non-negative finite domain gap counts
        vuln_raw = sp.get("vulnerabilityIndex")
        vuln = _to_float(vuln_raw)
        heat = domains.get("heat") if isinstance(domains.get("heat"), dict) else {}
        kids = domains.get("kids") if isinstance(domains.get("kids"), dict) else {}
        care = domains.get("care") if isinstance(domains.get("care"), dict) else {}
        flood = domains.get("flood") if isinstance(domains.get("flood"), dict) else {}
        gap_counts = {
            "heat_uncovered": _to_float(heat.get("uncovered")),
            "kids_uncovered": _to_float(kids.get("uncovered")),
            "care_short_children": _to_float(care.get("shortChildren")),
            "flood_weak_far": _to_float(flood.get("weakFar")),
            "lonely_survey_eq_seniors": _to_float(lonely.get("surveyEquivalentIsolatedSeniors")),
        }
        invalid_gaps = [k for k, v in gap_counts.items() if v is None or v < 0.0]
        if vuln is None or vuln < 0.0 or vuln > 100.0 or invalid_gaps:
            st = "alert"
            est_val = round(vuln, 2) if vuln is not None else None
            delta_val = round(vuln - 50.0, 2) if vuln is not None else None
            note = f"Social vulnerability index or domain gap counts failed sanity bounds (invalid={','.join(invalid_gaps) or 'vulnerabilityIndex'})."
        else:
            est_val = round(vuln, 2)
            delta_val = round(vuln - 50.0, 2)
            if vuln <= 75.0:
                st = "ok"
            elif vuln <= 90.0:
                st = "drift"
            else:
                st = "alert"
            note = "Composite 7-domain Seoul social vulnerability index (0-100, lower is better) and non-negative gap count sanity check."
        self._add_check(
            checks,
            gaps,
            check_id="social_vulnerability_bounds",
            domain="social_problems",
            status=st,
            measured={
                "valid_range": [0.0, 100.0],
                "ok_upper_bound": 75.0,
                "drift_upper_bound": 90.0,
                "source": "Seoul 7-domain composite social vulnerability bounds",
            },
            estimated=est_val,
            delta=delta_val,
            unit="index_0_100",
            note=note,
            action="Inspect 7-domain social-problems engine state and shock/policy clamps in macro-service.",
        )

    def _eval_epidemiology(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        """Presence-gated epidemiology & public-health checks (KDCA 2024-2025 ILI sentinel baseline)."""
        epi = macro_state.get("epidemiology")
        if epi is None:
            return
        if not isinstance(epi, dict):
            self._add_check(
                checks,
                gaps,
                check_id="epi_compartment_and_provenance",
                domain="epidemiology",
                status="alert",
                measured={
                    "simplex_target": 1.0,
                    "ok_tolerance": 0.02,
                    "drift_tolerance": 0.05,
                    "requires_estimated_true": True,
                    "source": "SEIR-V simplex conservation and honest provenance invariant",
                },
                estimated=None,
                delta=None,
                unit="simplex_sum",
                note="Epidemiology payload is present but not a JSON object.",
                action="Verify epidemiology snapshot serialization in macro-service.mjs.",
            )
            return

        structural_issues: list[str] = []
        if "seoul" in epi and epi.get("seoul") is not None and not isinstance(epi.get("seoul"), dict):
            structural_issues.append("invalid_seoul_container")
        seoul_epi = epi.get("seoul") if isinstance(epi.get("seoul"), dict) else {}

        if "nation" in epi and epi.get("nation") is not None and not isinstance(epi.get("nation"), dict):
            structural_issues.append("invalid_nation_container")
        if "national" in epi and epi.get("national") is not None and not isinstance(epi.get("national"), dict):
            structural_issues.append("invalid_nation_container")
        nation_epi = (
            epi.get("nation")
            if isinstance(epi.get("nation"), dict)
            else (epi.get("national") if isinstance(epi.get("national"), dict) else {})
        )

        def _extract_all_metrics(paths: tuple[tuple[dict, str], ...]) -> tuple[bool, float | None, list[float], bool]:
            any_present = False
            primary_val: float | None = None
            all_valid: list[float] = []
            any_invalid = False
            for container, key in paths:
                if isinstance(container, dict) and key in container:
                    any_present = True
                    val = _to_strict_json_float(container.get(key))
                    if val is None:
                        any_invalid = True
                    else:
                        if primary_val is None:
                            primary_val = val
                        all_valid.append(val)
            return any_present, primary_val, all_valid, any_invalid

        # 1. Effective reproduction number (R_eff) bounds across Seoul, nation, and root
        has_reff, reff, reff_vals, reff_invalid = _extract_all_metrics((
            (seoul_epi, "rEff"),
            (nation_epi, "rEff"),
            (epi, "rEff"),
        ))
        if has_reff:
            if reff_invalid or reff is None:
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_r_eff_bounds",
                    domain="epidemiology",
                    status="alert",
                    measured={
                        "seasonal_influenza_range": [0.8, 1.8],
                        "plausible_range": [0.25, 2.8],
                        "measured": False,
                        "source": "Seasonal influenza transmission model envelope",
                    },
                    estimated=None,
                    delta=None,
                    unit="ratio",
                    note="Epidemiology rEff field is present but non-finite or non-numeric.",
                    action="Inspect SEIR-V transmission calculation and clamping in epidemiology-live.mjs.",
                )
            else:
                if all(0.25 <= v <= 2.8 for v in reff_vals):
                    st = "ok"
                elif all(0.10 <= v <= 4.0 for v in reff_vals):
                    st = "drift"
                else:
                    st = "alert"
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_r_eff_bounds",
                    domain="epidemiology",
                    status=st,
                    measured={
                        "seasonal_influenza_range": [0.8, 1.8],
                        "plausible_range": [0.25, 2.8],
                        "measured": False,
                        "source": "Seasonal influenza transmission model envelope",
                    },
                    estimated=round(reff, 3),
                    delta=round(reff - 1.0, 3),
                    unit="ratio",
                    note="Effective reproduction number R_eff from 5-layer Korean contact SEIR-V model (estimated).",
                    action="Review contact matrix scaling, seasonal forcing, and active influenza_surge shocks.",
                )

        # 2. ILI rate per 1,000 outpatients vs KDCA 2024-2025 sentinel epidemic threshold (8.6/1,000)
        has_ili, ili, ili_vals, ili_invalid = _extract_all_metrics((
            (seoul_epi, "iliPer1000"),
            (nation_epi, "iliPer1000"),
            (epi, "iliPer1000"),
        ))
        if has_ili:
            if ili_invalid or ili is None:
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_ili_rate",
                    domain="epidemiology",
                    status="alert",
                    measured={
                        "epidemic_threshold_per_1000": self.ref_kdca_ili_threshold,
                        "plausible_range": [0.5, 90.0],
                        "period": "2024-2025",
                        "agency": "KDCA",
                        "source": "KDCA 2024-2025 seasonal influenza ILI epidemic threshold (8.6 per 1,000 outpatients)",
                        "measured": True,
                    },
                    estimated=None,
                    delta=None,
                    unit="per_1000_outpatients",
                    note="Epidemiology iliPer1000 field is present but non-finite or non-numeric.",
                    action="Inspect ILI mapping and infectious compartment bounds in epidemiology-live.mjs.",
                )
            else:
                if all(0.5 <= v <= 90.0 for v in ili_vals):
                    st = "ok"
                elif all(0.0 <= v <= 160.0 for v in ili_vals):
                    st = "drift"
                else:
                    st = "alert"
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_ili_rate",
                    domain="epidemiology",
                    status=st,
                    measured={
                        "epidemic_threshold_per_1000": self.ref_kdca_ili_threshold,
                        "plausible_range": [0.5, 90.0],
                        "period": "2024-2025",
                        "agency": "KDCA",
                        "source": "KDCA 2024-2025 seasonal influenza ILI epidemic threshold (8.6 per 1,000 outpatients)",
                        "measured": True,
                    },
                    estimated=round(ili, 2),
                    delta=round(ili - self.ref_kdca_ili_threshold, 2),
                    unit="per_1000_outpatients",
                    note=(
                        "Estimated ILI per 1,000 outpatients compared against KDCA 2024-2025 measured "
                        f"sentinel epidemic threshold ({self.ref_kdca_ili_threshold:.1f}/1,000)."
                    ),
                    action="Check WFH, vaccination uptake, and active influenza_surge shocks.",
                )

        # 3. Hospital/ER surge utilization (%) and work/school absenteeism (%)
        has_er, er_raw, er_vals, er_invalid = _extract_all_metrics((
            (seoul_epi, "erSurgeUtilizationPct"),
            (seoul_epi, "erOccupancyPct"),
            (seoul_epi, "hospitalSurgePct"),
            (nation_epi, "erSurgeUtilizationPct"),
            (nation_epi, "erOccupancyPct"),
            (epi, "erSurgeUtilizationPct"),
            (epi, "erOccupancyPct"),
            (epi, "hospitalSurgePct"),
        ))
        has_abs, abs_raw, abs_vals, abs_invalid = _extract_all_metrics((
            (seoul_epi, "absenteeismSharePct"),
            (seoul_epi, "absenteeismPct"),
            (nation_epi, "absenteeismSharePct"),
            (epi, "absenteeismSharePct"),
            (epi, "absenteeismPct"),
        ))
        if has_er or has_abs:
            if (has_er and (er_invalid or er_raw is None)) or (has_abs and (abs_invalid or abs_raw is None)):
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_hospital_er_surge",
                    domain="epidemiology",
                    status="alert",
                    measured={
                        "er_ok_range_pct": [15.0, 95.0],
                        "absenteeism_ok_range_pct": [0.0, 18.0],
                        "measured": False,
                        "source": "Acute ER surge utilization and absenteeism model bounds",
                    },
                    estimated=None,
                    delta=None,
                    unit="pct",
                    note="Epidemiology ER surge utilization or absenteeism field is present but non-finite or non-numeric.",
                    action="Inspect ER surge and absenteeism formulas in epidemiology-live.mjs.",
                )
            else:
                er_ok = all(15.0 <= v <= 95.0 for v in er_vals)
                abs_ok = all(0.0 <= v <= 18.0 for v in abs_vals)
                er_drift = all(5.0 <= v <= 120.0 for v in er_vals)
                abs_drift = all(0.0 <= v <= 30.0 for v in abs_vals)
                if er_ok and abs_ok:
                    st = "ok"
                elif er_drift and abs_drift:
                    st = "drift"
                else:
                    st = "alert"
                est_val = round(er_raw, 2) if er_raw is not None else round(abs_raw, 2)
                delta_val = round(er_raw - 62.5, 2) if er_raw is not None else round(abs_raw, 2)
                self._add_check(
                    checks,
                    gaps,
                    check_id="epi_hospital_er_surge",
                    domain="epidemiology",
                    status=st,
                    measured={
                        "er_ok_range_pct": [15.0, 95.0],
                        "absenteeism_ok_range_pct": [0.0, 18.0],
                        "measured": False,
                        "source": "Acute ER surge utilization and absenteeism model bounds",
                    },
                    estimated=est_val,
                    delta=delta_val,
                    unit="pct",
                    note="Estimated acute ER surge utilization and work/school absenteeism bounds check.",
                    action="Inspect health budget share, vaccination coverage, and severe influenza or heatwave shocks.",
                )

        # 4. SEIR-V simplex conservation, container integrity, temperature illness bounds, and provenance
        comp_sum: float | None = None
        comp_status = "ok"
        issues: list[str] = list(structural_issues)
        if structural_issues:
            comp_status = "alert"

        for comp_label, container in (("seoul", seoul_epi), ("nation", nation_epi), ("root", epi)):
            if not isinstance(container, dict) or "compartments" not in container:
                continue
            raw_comp = container.get("compartments")
            if not isinstance(raw_comp, dict):
                comp_status = "alert"
                issues.append(f"invalid_compartments_container:{comp_label}")
                continue
            cvals: list[float] = []
            local_bad = False
            for ck in ("S", "E", "I", "R", "V"):
                cv = _to_strict_json_float(raw_comp.get(ck))
                if cv is None or cv < 0.0 or cv > 1.0:
                    local_bad = True
                    issues.append(f"invalid_compartment:{comp_label}.{ck}")
                else:
                    cvals.append(cv)
            if len(cvals) == 5 and not local_bad:
                cur_sum = sum(cvals)
                if comp_sum is None:
                    comp_sum = cur_sum
                diff = abs(cur_sum - 1.0)
                if diff > 0.05:
                    comp_status = "alert"
                    issues.append(f"simplex_sum:{comp_label}={cur_sum:.4f}")
                elif diff > 0.02 and comp_status != "alert":
                    comp_status = "drift"
            else:
                comp_status = "alert"

        if epi.get("estimated") is not True:
            comp_status = "alert"
            issues.append("estimated_flag_not_true")

        for label, container, key in (
            ("seoul_heat", seoul_epi, "heatIllnessIndex"),
            ("seoul_cold", seoul_epi, "coldIllnessIndex"),
            ("nation_heat", nation_epi, "heatIllnessIndex"),
            ("nation_cold", nation_epi, "coldIllnessIndex"),
            ("heat_illness", epi, "heatIllnessIndex"),
            ("cold_illness", epi, "coldIllnessIndex"),
        ):
            if isinstance(container, dict) and key in container:
                tv = _to_strict_json_float(container.get(key))
                if tv is None or tv < 0.0 or tv > 100.0:
                    comp_status = "alert"
                    issues.append(f"invalid_{label}")

        if "guCount" in epi:
            gu_c = _to_strict_json_float(epi.get("guCount"))
            if gu_c is None or not gu_c.is_integer() or int(gu_c) != 25:
                comp_status = "alert"
                issues.append("guCount_ne_25")
        if "sidoCount" in epi:
            sido_c = _to_strict_json_float(epi.get("sidoCount"))
            if sido_c is None or not sido_c.is_integer() or int(sido_c) != 17:
                comp_status = "alert"
                issues.append("sidoCount_ne_17")

        est_comp = round(comp_sum, 4) if comp_sum is not None and math.isfinite(comp_sum) else None
        delta_comp = round(comp_sum - 1.0, 4) if comp_sum is not None and math.isfinite(comp_sum) else None
        note_comp = (
            "SEIR-V compartment simplex conservation (S+E+I+R+V=1), heat/cold illness bounds, and estimated provenance verified."
            if not issues
            else f"Epidemiology compartment or provenance check flagged issues ({', '.join(issues)})."
        )
        self._add_check(
            checks,
            gaps,
            check_id="epi_compartment_and_provenance",
            domain="epidemiology",
            status=comp_status,
            measured={
                "simplex_target": 1.0,
                "ok_tolerance": 0.02,
                "drift_tolerance": 0.05,
                "requires_estimated_true": True,
                "source": "SEIR-V simplex conservation and honest provenance invariant",
            },
            estimated=est_comp,
            delta=delta_comp,
            unit="simplex_sum",
            note=note_comp,
            action="Verify normalizeSimplex/quantizeSimplex6 and estimated: true flags in epidemiology-live.mjs.",
        )

    def _eval_climate_energy(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        ce = macro_state.get("climateEnergy")
        if not isinstance(ce, dict):
            self._add_check(
                checks,
                gaps,
                check_id="climate_energy_transition_and_provenance",
                domain="climate_energy",
                status="alert",
                measured={
                    "gu_count": 25,
                    "sido_count": 17,
                    "requires_estimated_true": True,
                    "measured": False,
                    "source": "Climate/energy snapshot structural integrity and provenance invariant",
                },
                estimated=None,
                delta=None,
                unit="pct",
                note="climateEnergy snapshot payload is not a JSON object.",
                action="Inspect macro-service GET /climate-energy serialization and bridge payload integrity.",
            )
            return

        structural_issues: list[str] = []
        seoul_raw = ce.get("seoul")
        if seoul_raw is not None and not isinstance(seoul_raw, dict):
            structural_issues.append("invalid_seoul_container")
        seoul_ce = seoul_raw if isinstance(seoul_raw, dict) else {}

        nation_raw = ce.get("nation")
        national_raw = ce.get("national")
        if nation_raw is not None and not isinstance(nation_raw, dict):
            structural_issues.append("invalid_nation_container")
        if national_raw is not None and not isinstance(national_raw, dict):
            structural_issues.append("invalid_national_container")
        nation_ce = nation_raw if isinstance(nation_raw, dict) else {}
        national_ce = national_raw if isinstance(national_raw, dict) else {}

        grid_raw = ce.get("grid")
        if grid_raw is not None and not isinstance(grid_raw, dict):
            structural_issues.append("invalid_grid_container")
        grid_ce = grid_raw if isinstance(grid_raw, dict) else {}

        nation_grid_raw = nation_ce.get("grid")
        if nation_grid_raw is not None and not isinstance(nation_grid_raw, dict):
            structural_issues.append("invalid_nation_grid_container")
        nation_grid_ce = nation_grid_raw if isinstance(nation_grid_raw, dict) else {}

        national_grid_raw = national_ce.get("grid")
        if national_grid_raw is not None and not isinstance(national_grid_raw, dict):
            structural_issues.append("invalid_national_grid_container")
        national_grid_ce = national_grid_raw if isinstance(national_grid_raw, dict) else {}

        aq_raw = ce.get("airQuality")
        if aq_raw is not None and not isinstance(aq_raw, dict):
            structural_issues.append("invalid_airQuality_container")
        aq_ce = aq_raw if isinstance(aq_raw, dict) else {}

        def _extract_all_metrics(paths: tuple[tuple[str, dict, tuple[str, ...]], ...]) -> tuple[list[tuple[str, float]], list[str]]:
            valid_vals: list[tuple[str, float]] = []
            invalid_labels: list[str] = []
            for label, container, keys in paths:
                if not isinstance(container, dict):
                    continue
                for k in keys:
                    if k in container:
                        v = _to_strict_json_float(container.get(k))
                        if v is None:
                            invalid_labels.append(f"{label}.{k}")
                        else:
                            valid_vals.append((f"{label}.{k}", v))
            return valid_vals, invalid_labels

        # 1. Seoul 25-gu Urban Heat Island spatial bounds
        uhi_vals, uhi_bad = _extract_all_metrics((
            ("seoul", seoul_ce, ("uhiMeanAnomalyC", "uhiAnomalyC", "uhiMaxAnomalyC", "uhiMinAnomalyC")),
            ("root", ce, ("uhiMeanAnomalyC", "uhiAnomalyC", "uhiMaxAnomalyC", "uhiMinAnomalyC")),
        ))
        if uhi_vals or uhi_bad:
            uhi_status = "ok"
            uhi_issues: list[str] = []
            if uhi_bad:
                uhi_status = "alert"
                uhi_issues.extend(f"invalid:{lbl}" for lbl in uhi_bad)
            for lbl, v in uhi_vals:
                if v < -2.0 or v > 9.0:
                    uhi_status = "alert"
                    uhi_issues.append(f"out_of_bounds:{lbl}={v:.2f}")
                elif (v < -0.5 or v > 6.0) and uhi_status != "alert":
                    uhi_status = "drift"
                    uhi_issues.append(f"drift:{lbl}={v:.2f}")
            for c_label, container in (("seoul", seoul_ce), ("root", ce)):
                if isinstance(container, dict) and "uhiMinAnomalyC" in container and "uhiMaxAnomalyC" in container:
                    vmin = _to_strict_json_float(container.get("uhiMinAnomalyC"))
                    vmax = _to_strict_json_float(container.get("uhiMaxAnomalyC"))
                    if vmin is not None and vmax is not None and vmin > vmax + 1e-9:
                        uhi_status = "alert"
                        uhi_issues.append(f"min_gt_max:{c_label}")
            primary_uhi = None
            for lbl, v in uhi_vals:
                if lbl.endswith(".uhiMeanAnomalyC") or lbl.endswith(".uhiAnomalyC"):
                    primary_uhi = v
                    break
            if primary_uhi is None and uhi_vals:
                primary_uhi = uhi_vals[0][1]
            est_uhi = round(primary_uhi, 3) if primary_uhi is not None else None
            delta_uhi = round(primary_uhi - 1.5, 3) if primary_uhi is not None else None
            note_uhi = (
                f"Seoul UHI spatial anomaly proxy ({est_uhi} C) is within calibrated model bounds [-0.5, 6.0] C."
                if not uhi_issues
                else f"Seoul UHI anomaly bounds check flagged issues ({', '.join(uhi_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="climate_seoul_uhi_bounds",
                domain="climate_energy",
                status=uhi_status,
                measured={
                    "ok_range_c": [-0.5, 6.0],
                    "drift_range_c": [-2.0, 9.0],
                    "measured": False,
                    "source": "Seoul 25-gu building-intensity and living-population UHI spatial proxy envelope",
                },
                estimated=est_uhi,
                delta=delta_uhi,
                unit="degC",
                note=note_uhi,
                action="Inspect Seoul 25-gu UHI coefficients, green moderation, and heatwave clamping in climate-energy-live.mjs.",
            )

        # 2. PM2.5 Air Quality & Korean MOE band consistency
        pm_containers = (
            ("seoul", seoul_ce),
            ("nation", nation_ce),
            ("national", national_ce),
            ("airQuality", aq_ce),
            ("root", ce),
        )
        pm_vals, pm_bad = _extract_all_metrics(
            tuple((lbl, cont, ("pm25UgM3", "pm25")) for lbl, cont in pm_containers)
        )
        band_ko_keys = ("pm25BandKo", "pm25GradeKo", "pm25Band", "pm25Grade")
        band_en_keys = ("pm25BandEn", "pm25GradeEn")
        pm_band_present = any(
            isinstance(c, dict) and any(k in c for k in (*band_ko_keys, *band_en_keys))
            for _, c in pm_containers
        )
        if pm_vals or pm_bad or pm_band_present:
            pm_status = "ok"
            pm_issues: list[str] = []
            if pm_bad:
                pm_status = "alert"
                pm_issues.extend(f"invalid:{lbl}" for lbl in pm_bad)
            for lbl, v in pm_vals:
                if v < 0.0 or v > 150.0:
                    pm_status = "alert"
                    pm_issues.append(f"out_of_bounds:{lbl}={v:.2f}")
                elif (v < 1.0 or v > 75.0) and pm_status != "alert":
                    pm_status = "drift"
                    pm_issues.append(f"elevated_or_low:{lbl}={v:.2f}")
            valid_ko_bands = {"좋음", "보통", "나쁨", "매우나쁨"}
            valid_en_bands = {"good", "moderate", "bad", "very_bad"}
            for c_label, container in pm_containers:
                if not isinstance(container, dict):
                    continue
                c_pm = None
                for pk in ("pm25UgM3", "pm25"):
                    if pk in container:
                        c_pm = _to_strict_json_float(container.get(pk))
                        break
                exp_ko, exp_en = _expected_moe_pm25_band(c_pm) if c_pm is not None and 0.0 <= c_pm <= 500.0 else (None, None)
                for bk in band_ko_keys:
                    if bk in container:
                        raw_b = container.get(bk)
                        if not isinstance(raw_b, str) or raw_b.strip() not in valid_ko_bands:
                            pm_status = "alert"
                            pm_issues.append(f"invalid_band_ko:{c_label}.{bk}")
                        elif exp_ko is not None and raw_b.strip() != exp_ko:
                            pm_status = "alert"
                            pm_issues.append(f"band_ko_mismatch:{c_label}.{bk}={raw_b.strip()}!=expected_{exp_ko}")
                for bk in band_en_keys:
                    if bk in container:
                        raw_b = container.get(bk)
                        if not isinstance(raw_b, str) or raw_b.strip().lower() not in valid_en_bands:
                            pm_status = "alert"
                            pm_issues.append(f"invalid_band_en:{c_label}.{bk}")
                        elif exp_en is not None and raw_b.strip().lower() != exp_en:
                            pm_status = "alert"
                            pm_issues.append(f"band_en_mismatch:{c_label}.{bk}={raw_b.strip().lower()}!=expected_{exp_en}")
            primary_pm = pm_vals[0][1] if pm_vals else None
            est_pm = round(primary_pm, 2) if primary_pm is not None else None
            delta_pm = round(primary_pm - 15.6, 2) if primary_pm is not None else None
            note_pm = (
                f"PM2.5 ({est_pm} ug/m3) and Korean MOE forecast band labels are consistent and within expected bounds."
                if not pm_issues
                else f"PM2.5 air-quality check flagged issues ({', '.join(pm_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="climate_pm25_air_quality",
                domain="climate_energy",
                status=pm_status,
                measured={
                    "moe_bands_ug_m3": list(MOE_PM25_BAND_THRESHOLDS),
                    "national_2024_mean_ug_m3": 15.6,
                    "ok_range_ug_m3": [1.0, 75.0],
                    "drift_range_ug_m3": [0.0, 150.0],
                    "measured": True,
                    "source": "MOE / AirKorea PM2.5 forecast grades (<=15/35/75/>75 ug/m3) and 2024 national annual mean 15.6 ug/m3",
                },
                estimated=est_pm,
                delta=delta_pm,
                unit="ug/m3",
                note=note_pm,
                action="Verify MOE PM2.5 band classification and traffic/dust shock bounds in climate-energy-live.mjs.",
            )

        # 3. National Power-Grid Peak Load & KPX Reserve Margin
        grid_containers = (
            ("grid", grid_ce),
            ("nation.grid", nation_grid_ce),
            ("national.grid", national_grid_ce),
            ("nation", nation_ce),
            ("national", national_ce),
            ("root", ce),
        )
        peak_vals, peak_bad = _extract_all_metrics(
            tuple((lbl, cont, ("peakLoadGw", "peakDemandGw")) for lbl, cont in grid_containers)
        )
        res_vals, res_bad = _extract_all_metrics(
            tuple((lbl, cont, ("reserveMarginPct",)) for lbl, cont in grid_containers)
        )
        sup_vals, sup_bad = _extract_all_metrics(
            tuple((lbl, cont, ("supplyCapacityGw",)) for lbl, cont in grid_containers)
        )
        status_keys = ("reserveStatus", "gridAlertLevel", "alertLevel")
        grid_status_present = any(
            isinstance(c, dict) and any(k in c for k in status_keys)
            for _, c in grid_containers
        )
        if peak_vals or peak_bad or res_vals or res_bad or sup_vals or sup_bad or grid_status_present:
            grid_status = "ok"
            grid_issues: list[str] = []
            for lbl in (*peak_bad, *res_bad, *sup_bad):
                grid_status = "alert"
                grid_issues.append(f"invalid:{lbl}")
            for lbl, v in peak_vals:
                if v < 15.0 or v > 160.0:
                    grid_status = "alert"
                    grid_issues.append(f"peak_oob:{lbl}={v:.2f}")
                elif (v < 30.0 or v > 130.0) and grid_status != "alert":
                    grid_status = "drift"
                    grid_issues.append(f"peak_drift:{lbl}={v:.2f}")
            for lbl, v in res_vals:
                if v < REF_KPX_RESERVE_ALERT_PCT or v > 80.0:
                    grid_status = "alert"
                    grid_issues.append(f"reserve_alert:{lbl}={v:.2f}")
                elif (v < REF_KPX_RESERVE_WARNING_PCT or v > 60.0) and grid_status != "alert":
                    grid_status = "drift"
                    grid_issues.append(f"reserve_warning:{lbl}={v:.2f}")
            for lbl, v in sup_vals:
                if v <= 0.0 or v > 250.0:
                    grid_status = "alert"
                    grid_issues.append(f"supply_oob:{lbl}={v:.2f}")
            valid_res_labels = {"normal", "warning", "alert", "정상", "주의", "경보", "준비", "관심", "경계", "심각"}
            for c_label, container in grid_containers:
                if not isinstance(container, dict):
                    continue
                c_res = _to_strict_json_float(container.get("reserveMarginPct")) if "reserveMarginPct" in container else None
                for sk in status_keys:
                    if sk in container:
                        raw_st = container.get(sk)
                        if not isinstance(raw_st, str) or raw_st.strip().lower() not in valid_res_labels:
                            grid_status = "alert"
                            grid_issues.append(f"invalid_grid_status:{c_label}.{sk}")
                        elif c_res is not None:
                            norm_st = raw_st.strip().lower()
                            if sk == "reserveStatus":
                                if norm_st in ("normal", "정상") and c_res < REF_KPX_RESERVE_WARNING_PCT:
                                    grid_status = "alert"
                                    grid_issues.append(f"status_contradicts_reserve:{c_label}.{sk}")
                                elif norm_st in ("warning", "주의") and (
                                    c_res >= REF_KPX_RESERVE_WARNING_PCT or c_res < REF_KPX_RESERVE_ALERT_PCT
                                ):
                                    grid_status = "alert"
                                    grid_issues.append(f"status_contradicts_reserve:{c_label}.{sk}")
                                elif norm_st in ("alert", "경보") and c_res >= REF_KPX_RESERVE_ALERT_PCT:
                                    grid_status = "alert"
                                    grid_issues.append(f"status_contradicts_reserve:{c_label}.{sk}")
                            else:
                                if norm_st in ("normal", "정상") and c_res < REF_KPX_RESERVE_WARNING_PCT:
                                    grid_status = "alert"
                                    grid_issues.append(f"status_contradicts_reserve:{c_label}.{sk}")
                                elif norm_st in ("alert", "경보") and c_res >= REF_KPX_RESERVE_WARNING_PCT:
                                    grid_status = "alert"
                                    grid_issues.append(f"status_contradicts_reserve:{c_label}.{sk}")
            primary_res = res_vals[0][1] if res_vals else None
            est_res = round(primary_res, 2) if primary_res is not None else None
            delta_res = round(primary_res - REF_KPX_RESERVE_WARNING_PCT, 2) if primary_res is not None else None
            note_grid = (
                f"National power-grid reserve margin ({est_res}%) and peak load are within KPX normal operating bounds (>= 10%)."
                if not grid_issues
                else f"Power-grid reserve or peak-load check flagged issues ({', '.join(grid_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="climate_power_grid_reserve",
                domain="climate_energy",
                status=grid_status,
                measured={
                    "kpx_warning_margin_pct": REF_KPX_RESERVE_WARNING_PCT,
                    "kpx_alert_margin_pct": REF_KPX_RESERVE_ALERT_PCT,
                    "kpx_2024_summer_peak_gw": 97.1,
                    "ok_peak_gw_range": [30.0, 130.0],
                    "measured": True,
                    "source": "KPX operational reserve margin thresholds (< 10% warning, < 5.5% alert) and 2024 summer peak 97.1 GW",
                },
                estimated=est_res,
                delta=delta_res,
                unit="pct",
                note=note_grid,
                action="Inspect cooling/heating GW elasticity, supply capacity, and KPX reserve status classification in climate-energy-live.mjs.",
            )

        # 4. Energy Transition (Renewables, Storage, Carbon Intensity) & Provenance (always emitted)
        trans_status = "ok"
        trans_issues: list[str] = list(structural_issues)
        if structural_issues:
            trans_status = "alert"

        if ce.get("estimated") is not True:
            trans_status = "alert"
            trans_issues.append("estimated_flag_not_true")

        if "guCount" in ce:
            gu_c = _to_strict_json_float(ce.get("guCount"))
            if gu_c is None or not gu_c.is_integer() or int(gu_c) != 25:
                trans_status = "alert"
                trans_issues.append("guCount_ne_25")
        if "sidoCount" in ce:
            sido_c = _to_strict_json_float(ce.get("sidoCount"))
            if sido_c is None or not sido_c.is_integer() or int(sido_c) != 17:
                trans_status = "alert"
                trans_issues.append("sidoCount_ne_17")

        ren_vals, ren_bad = _extract_all_metrics(
            tuple((lbl, cont, ("renewableSharePct",)) for lbl, cont in grid_containers)
        )
        sto_vals, sto_bad = _extract_all_metrics(
            tuple((lbl, cont, ("storageSharePct",)) for lbl, cont in grid_containers)
        )
        carb_g_vals, carb_g_bad = _extract_all_metrics(
            tuple((lbl, cont, ("carbonIntensityGPerKwh",)) for lbl, cont in grid_containers)
        )
        carb_i_vals, carb_i_bad = _extract_all_metrics(
            tuple((lbl, cont, ("carbonIntensityIndex",)) for lbl, cont in grid_containers)
        )

        for lbl in (*ren_bad, *sto_bad, *carb_g_bad, *carb_i_bad):
            trans_status = "alert"
            trans_issues.append(f"invalid:{lbl}")
        for lbl, v in ren_vals:
            if v < 0.0 or v > 100.0:
                trans_status = "alert"
                trans_issues.append(f"ren_oob:{lbl}={v:.2f}")
            elif (v < 5.0 or v > 85.0) and trans_status != "alert":
                trans_status = "drift"
                trans_issues.append(f"ren_drift:{lbl}={v:.2f}")
        for lbl, v in sto_vals:
            if v < 0.0 or v > 100.0:
                trans_status = "alert"
                trans_issues.append(f"storage_oob:{lbl}={v:.2f}")
            elif v > 60.0 and trans_status != "alert":
                trans_status = "drift"
                trans_issues.append(f"storage_drift:{lbl}={v:.2f}")
        for lbl, v in carb_g_vals:
            if v < 0.0 or v > 950.0:
                trans_status = "alert"
                trans_issues.append(f"carbon_g_oob:{lbl}={v:.1f}")
            elif (v < 50.0 or v > 650.0) and trans_status != "alert":
                trans_status = "drift"
                trans_issues.append(f"carbon_g_drift:{lbl}={v:.1f}")
        for lbl, v in carb_i_vals:
            if v < 0.0 or v > 100.0:
                trans_status = "alert"
                trans_issues.append(f"carbon_idx_oob:{lbl}={v:.2f}")
            elif v > 85.0 and trans_status != "alert":
                trans_status = "drift"
                trans_issues.append(f"carbon_idx_drift:{lbl}={v:.2f}")

        primary_ren = ren_vals[0][1] if ren_vals else None
        est_ren = round(primary_ren, 2) if primary_ren is not None else None
        delta_ren = round(primary_ren - 10.5, 2) if primary_ren is not None else None
        note_trans = (
            "Renewable/storage transition shares, grid carbon intensity, 25-gu/17-sido counts, and estimated provenance verified."
            if not trans_issues
            else f"Climate/energy transition or provenance check flagged issues ({', '.join(trans_issues)})."
        )
        self._add_check(
            checks,
            gaps,
            check_id="climate_energy_transition_and_provenance",
            domain="climate_energy",
            status=trans_status,
            measured={
                "motie_2024_renewable_pct": 10.5,
                "mcee_2023_carbon_g_per_kwh": 417.3,
                "gu_count": 25,
                "sido_count": 17,
                "requires_estimated_true": True,
                "measured": True,
                "source": "MOTIE/KEPCO 2024 renewable share (10.5%) and MCEE/GIR 2023 grid emission factor (417.3 gCO2eq/kWh)",
            },
            estimated=est_ren,
            delta=delta_ren,
            unit="pct",
            note=note_trans,
            action="Verify renewable/storage shares, carbon intensity clamping, guCount=25, sidoCount=17, and estimated: true flags in climate-energy-live.mjs.",
        )

    def _eval_housing_credit(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        hc = macro_state.get("housingCredit")
        if not isinstance(hc, dict):
            self._add_check(
                checks,
                gaps,
                check_id="housing_credit_provenance",
                domain="housing_credit",
                status="alert",
                measured={
                    "gu_count": 25,
                    "sido_count": 17,
                    "requires_estimated_true": True,
                    "measured": False,
                    "source": "Housing credit snapshot structural integrity and provenance invariant",
                },
                estimated=None,
                delta=None,
                unit="pct",
                note="housingCredit snapshot payload is not a JSON object.",
                action="Inspect macro-service GET /housing-credit serialization and bridge payload integrity.",
            )
            return

        structural_issues: list[str] = []
        seoul_raw = hc.get("seoul")
        if seoul_raw is not None and not isinstance(seoul_raw, dict):
            structural_issues.append("invalid_seoul_container")
        seoul_hc = seoul_raw if isinstance(seoul_raw, dict) else {}

        nation_raw = hc.get("nation")
        national_raw = hc.get("national")
        if nation_raw is not None and not isinstance(nation_raw, dict):
            structural_issues.append("invalid_nation_container")
        if national_raw is not None and not isinstance(national_raw, dict):
            structural_issues.append("invalid_national_container")
        nation_hc = nation_raw if isinstance(nation_raw, dict) else {}
        national_hc = national_raw if isinstance(national_raw, dict) else {}

        macro_raw = hc.get("macro")
        if macro_raw is not None and not isinstance(macro_raw, dict):
            structural_issues.append("invalid_macro_container")
        macro_hc = macro_raw if isinstance(macro_raw, dict) else {}

        def _nz(v: float | None, digits: int = 2) -> float | None:
            if v is None:
                return None
            r = round(v, digits)
            return 0.0 if r == 0.0 else r

        def _extract_all_metrics(paths: tuple[tuple[str, dict, tuple[str, ...]], ...]) -> tuple[list[tuple[str, float]], list[str]]:
            valid_vals: list[tuple[str, float]] = []
            invalid_labels: list[str] = []
            for label, container, keys in paths:
                if not isinstance(container, dict):
                    continue
                for k in keys:
                    if k in container:
                        v = _to_strict_json_float(container.get(k))
                        if v is None:
                            invalid_labels.append(f"{label}.{k}")
                        else:
                            valid_vals.append((f"{label}.{k}", 0.0 if v == 0.0 else v))
            return valid_vals, invalid_labels

        containers = (("seoul", seoul_hc), ("nation", nation_hc), ("national", national_hc), ("root", hc))

        # 1. Jeonse & Wolse 1.0-centered index bounds and divergence
        idx_vals, idx_bad = _extract_all_metrics(
            tuple((lbl, cont, ("jeonseIdx", "wolseIdx")) for lbl, cont in containers)
        )
        div_vals, div_bad = _extract_all_metrics(
            tuple((lbl, cont, ("divergencePp",)) for lbl, cont in containers)
        )
        if idx_vals or idx_bad or div_vals or div_bad:
            jw_status = "ok"
            jw_issues: list[str] = []
            for lbl in (*idx_bad, *div_bad):
                jw_status = "alert"
                jw_issues.append(f"invalid:{lbl}")
            for lbl, v in idx_vals:
                if v < 0.40 or v > 2.50:
                    jw_status = "alert"
                    jw_issues.append(f"idx_oob:{lbl}={v:.4f}")
                elif (v < 0.70 or v > 1.80) and jw_status != "alert":
                    jw_status = "drift"
                    jw_issues.append(f"idx_drift:{lbl}={v:.4f}")
            for lbl, v in div_vals:
                if v < -80.0 or v > 80.0:
                    jw_status = "alert"
                    jw_issues.append(f"div_oob:{lbl}={v:.2f}")
                elif (v < -40.0 or v > 40.0) and jw_status != "alert":
                    jw_status = "drift"
                    jw_issues.append(f"div_drift:{lbl}={v:.2f}")
            primary_idx = idx_vals[0][1] if idx_vals else None
            est_idx = _nz(primary_idx, 4)
            delta_idx = _nz(primary_idx - 1.0, 4) if primary_idx is not None else None
            note_jw = (
                f"Seoul and national 1.0-based Jeonse/Wolse rent indices ({est_idx}) and divergence are within plausible bounds."
                if not jw_issues
                else f"Housing Jeonse/Wolse index check flagged issues ({', '.join(jw_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="housing_jeonse_wolse_bounds",
                domain="housing_credit",
                status=jw_status,
                measured={
                    "baseline_index": 1.0,
                    "ok_index_range": [0.70, 1.80],
                    "measured": False,
                    "source": "KO-OP 1.0-centered residential rent index anchored to Dabang 2026-06 Seoul one-room 640,000 KRW and KREB 2022 divergence pattern",
                },
                estimated=est_idx,
                delta=delta_idx,
                unit="index",
                note=note_jw,
                action="Inspect Jeonse/Wolse rate elasticity and clamping in housing-credit-live.mjs.",
            )

        # 2. Jeonse-to-Wolse conversion rate & Wolse shift share
        conv_vals, conv_bad = _extract_all_metrics(
            tuple((lbl, cont, ("conversionRatePct",)) for lbl, cont in containers)
        )
        wsh_vals, wsh_bad = _extract_all_metrics(
            tuple((lbl, cont, ("wolseSharePct",)) for lbl, cont in containers)
        )
        if conv_vals or conv_bad or wsh_vals or wsh_bad:
            cw_status = "ok"
            cw_issues: list[str] = []
            for lbl in (*conv_bad, *wsh_bad):
                cw_status = "alert"
                cw_issues.append(f"invalid:{lbl}")
            for lbl, v in conv_vals:
                if v < 0.5 or v > 15.0:
                    cw_status = "alert"
                    cw_issues.append(f"conv_oob:{lbl}={v:.2f}")
                elif (v < 2.0 or v > 9.5) and cw_status != "alert":
                    cw_status = "drift"
                    cw_issues.append(f"conv_drift:{lbl}={v:.2f}")
            for lbl, v in wsh_vals:
                if v < 0.0 or v > 100.0:
                    cw_status = "alert"
                    cw_issues.append(f"wolse_share_oob:{lbl}={v:.2f}")
                elif (v < 25.0 or v > 92.0) and cw_status != "alert":
                    cw_status = "drift"
                    cw_issues.append(f"wolse_share_drift:{lbl}={v:.2f}")
            primary_conv = conv_vals[0][1] if conv_vals else None
            est_conv = _nz(primary_conv, 2)
            delta_conv = _nz(primary_conv - 4.08, 2) if primary_conv is not None else None
            note_cw = (
                f"Jeonse-to-Wolse conversion rate ({est_conv}%) and renter Wolse share are within Korean historical and Census reference bounds."
                if not cw_issues
                else f"Conversion rate or Wolse share check flagged issues ({', '.join(cw_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="housing_conversion_wolse_shift",
                domain="housing_credit",
                status=cw_status,
                measured={
                    "kb_seoul_conversion_mar2023_pct": 4.08,
                    "census_2025_seoul_renter_wolse_share_pct": 60.83,
                    "census_2025_national_renter_wolse_share_pct": 66.16,
                    "measured": True,
                    "source": "KB Seoul apartment conversion rate 4.08% (2023-03) and Statistics Korea 2025 Census Table 44 tenure mix",
                },
                estimated=est_conv,
                delta=delta_conv,
                unit="pct",
                note=note_cw,
                action="Verify conversion-rate statutory cap and Wolse share bounds in housing-credit-live.mjs.",
            )

        # 3. Household DSR stress & youth RIR burden
        dsr_vals, dsr_bad = _extract_all_metrics(
            tuple((lbl, cont, ("dsrStressPct",)) for lbl, cont in containers)
        )
        hdsr_vals, hdsr_bad = _extract_all_metrics(
            tuple((lbl, cont, ("highDsrSharePct",)) for lbl, cont in containers)
        )
        rir_vals, rir_bad = _extract_all_metrics(
            tuple((lbl, cont, ("youthRirPct",)) for lbl, cont in containers)
        )
        if dsr_vals or dsr_bad or hdsr_vals or hdsr_bad or rir_vals or rir_bad:
            dr_status = "ok"
            dr_issues: list[str] = []
            for lbl in (*dsr_bad, *hdsr_bad, *rir_bad):
                dr_status = "alert"
                dr_issues.append(f"invalid:{lbl}")
            for lbl, v in dsr_vals:
                if v < 0.0 or v > 90.0:
                    dr_status = "alert"
                    dr_issues.append(f"dsr_oob:{lbl}={v:.2f}")
                elif (v < 12.0 or v > 55.0) and dr_status != "alert":
                    dr_status = "drift"
                    dr_issues.append(f"dsr_drift:{lbl}={v:.2f}")
            for lbl, v in hdsr_vals:
                if v < 0.0 or v > 100.0:
                    dr_status = "alert"
                    dr_issues.append(f"high_dsr_oob:{lbl}={v:.2f}")
                elif v > 65.0 and dr_status != "alert":
                    dr_status = "drift"
                    dr_issues.append(f"high_dsr_drift:{lbl}={v:.2f}")
            for lbl, v in rir_vals:
                if v < 0.0 or v > 85.0:
                    dr_status = "alert"
                    dr_issues.append(f"rir_oob:{lbl}={v:.2f}")
                elif (v < 8.0 or v > 50.0) and dr_status != "alert":
                    dr_status = "drift"
                    dr_issues.append(f"rir_drift:{lbl}={v:.2f}")
            primary_dsr = dsr_vals[0][1] if dsr_vals else None
            est_dsr = _nz(primary_dsr, 2)
            delta_dsr = _nz(primary_dsr - 40.0, 2) if primary_dsr is not None else None
            note_dr = (
                f"Household DSR stress ({est_dsr}% vs FSC 40% cap) and youth RIR burden are within plausible bounds."
                if not dr_issues
                else f"Household DSR or youth RIR check flagged issues ({', '.join(dr_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="housing_dsr_rir_stress",
                domain="housing_credit",
                status=dr_status,
                measured={
                    "fsc_regulatory_dsr_cap_pct": 40.0,
                    "ok_dsr_range_pct": [12.0, 55.0],
                    "ok_youth_rir_range_pct": [8.0, 50.0],
                    "measured": True,
                    "source": "FSC regulatory DSR 40% threshold and KOSIS DT_1L9U105 / Dabang rent-to-income anchors",
                },
                estimated=est_dsr,
                delta=delta_dsr,
                unit="pct",
                note=note_dr,
                action="Inspect variable-rate DSR sensitivity and youth RIR formula in housing-credit-live.mjs.",
            )

        # 4. Structural & provenance invariant (always emitted)
        prov_status = "ok"
        prov_issues: list[str] = list(structural_issues)
        if structural_issues:
            prov_status = "alert"
        if hc.get("estimated") is not True:
            prov_status = "alert"
            prov_issues.append("estimated_flag_not_true")
        if "guCount" in hc:
            gu_c = _to_strict_json_float(hc.get("guCount"))
            if gu_c is None or not gu_c.is_integer() or int(gu_c) != 25:
                prov_status = "alert"
                prov_issues.append("guCount_ne_25")
        if "sidoCount" in hc:
            sido_c = _to_strict_json_float(hc.get("sidoCount"))
            if sido_c is None or not sido_c.is_integer() or int(sido_c) != 17:
                prov_status = "alert"
                prov_issues.append("sidoCount_ne_17")
        if "baseRatePct" in macro_hc:
            br = _to_strict_json_float(macro_hc.get("baseRatePct"))
            if br is None or br < 0.0 or br > 20.0:
                prov_status = "alert"
                prov_issues.append("invalid_macro_baseRatePct")
        rate_val = _to_strict_json_float(macro_hc.get("baseRatePct")) if "baseRatePct" in macro_hc else None
        est_rate = _nz(rate_val, 2)
        delta_rate = _nz(rate_val - 3.25, 2) if rate_val is not None else None
        note_prov = (
            "Housing-credit 25-gu/17-sido counts, macro rate anchor, and estimated provenance verified."
            if not prov_issues
            else f"Housing-credit provenance or structure check flagged issues ({', '.join(prov_issues)})."
        )
        self._add_check(
            checks,
            gaps,
            check_id="housing_credit_provenance",
            domain="housing_credit",
            status=prov_status,
            measured={
                "bok_base_rate_pct": 3.25,
                "gu_count": 25,
                "sido_count": 17,
                "requires_estimated_true": True,
                "measured": True,
                "source": "BOK base rate 3.25% (2026-11-26), 2025 Census Table 44/45 tenure, and KO-OP housing-credit schema invariant",
            },
            estimated=est_rate,
            delta=delta_rate,
            unit="pct",
            note=note_prov,
            action="Verify guCount=25, sidoCount=17, macro baseRatePct, and estimated: true flags in housing-credit-live.mjs.",
        )

    def _eval_transit_logistics(self, checks: list[dict], gaps: list[dict], macro_state: dict) -> None:
        tl = macro_state.get("transitLogistics")
        if not isinstance(tl, dict):
            self._add_check(
                checks,
                gaps,
                check_id="transit_logistics_provenance",
                domain="transit_logistics",
                status="alert",
                measured={
                    "hub_count": 12,
                    "metro_station_count": 305,
                    "port_terminal_count": 7,
                    "port_ic_count": 31,
                    "ktx_corridor_count": 8,
                    "regional_rail_line_count": 21,
                    "requires_estimated_true": True,
                    "measured": False,
                    "seoul_metro_taps_measured": True,
                    "port_and_rail_topology_measured": False,
                    "source": "Transit and logistics snapshot structural integrity and provenance invariant",
                },
                estimated=None,
                delta=None,
                unit="index",
                note="transitLogistics snapshot payload is not a JSON object.",
                action="Inspect macro-service GET /transit-logistics serialization and bridge payload integrity.",
            )
            return

        structural_issues: list[str] = []
        seoul_raw = tl.get("seoul")
        if seoul_raw is not None and not isinstance(seoul_raw, dict):
            structural_issues.append("invalid_seoul_container")
        seoul_tl = seoul_raw if isinstance(seoul_raw, dict) else {}

        ports_raw = tl.get("ports")
        if ports_raw is not None and not isinstance(ports_raw, dict):
            structural_issues.append("invalid_ports_container")
        ports_tl = ports_raw if isinstance(ports_raw, dict) else {}

        rail_raw = tl.get("rail")
        if rail_raw is not None and not isinstance(rail_raw, dict):
            structural_issues.append("invalid_rail_container")
        rail_tl = rail_raw if isinstance(rail_raw, dict) else {}

        sc_raw = tl.get("supplyChain")
        if sc_raw is not None and not isinstance(sc_raw, dict):
            structural_issues.append("invalid_supplyChain_container")
        sc_tl = sc_raw if isinstance(sc_raw, dict) else {}

        nation_raw = tl.get("nation")
        national_raw = tl.get("national")
        if nation_raw is not None and not isinstance(nation_raw, dict):
            structural_issues.append("invalid_nation_container")
        if national_raw is not None and not isinstance(national_raw, dict):
            structural_issues.append("invalid_national_container")
        nation_tl = nation_raw if isinstance(nation_raw, dict) else {}
        national_tl = national_raw if isinstance(national_raw, dict) else {}

        def _nz(v: float | None, digits: int = 2) -> float | None:
            if v is None:
                return None
            r = round(v, digits)
            return 0.0 if r == 0.0 else r

        def _extract_all_metrics(paths: tuple[tuple[str, dict, tuple[str, ...]], ...]) -> tuple[list[tuple[str, float]], list[str]]:
            valid_vals: list[tuple[str, float]] = []
            invalid_labels: list[str] = []
            for label, container, keys in paths:
                if not isinstance(container, dict):
                    continue
                for k in keys:
                    if k in container:
                        v = _to_strict_json_float(container.get(k))
                        if v is None:
                            invalid_labels.append(f"{label}.{k}")
                        else:
                            valid_vals.append((f"{label}.{k}", 0.0 if v == 0.0 else v))
            return valid_vals, invalid_labels

        # 1. Seoul peak subway/bus crowding bounds & crowdingLevel consistency
        sub_vals, sub_bad = _extract_all_metrics((
            ("seoul", seoul_tl, ("peakSubwayCrowdingPct",)),
            ("root", tl, ("peakSubwayCrowdingPct",)),
        ))
        bus_vals, bus_bad = _extract_all_metrics((
            ("seoul", seoul_tl, ("busCrowdingPct",)),
            ("root", tl, ("busCrowdingPct",)),
        ))
        del_vals, del_bad = _extract_all_metrics((
            ("seoul", seoul_tl, ("transitDelayMin",)),
            ("root", tl, ("transitDelayMin",)),
        ))
        crowd_level_present = any(
            isinstance(c, dict) and "crowdingLevel" in c
            for _, c in (("seoul", seoul_tl), ("root", tl))
        )
        if sub_vals or sub_bad or bus_vals or bus_bad or del_vals or del_bad or crowd_level_present:
            cr_status = "ok"
            cr_issues: list[str] = []
            for lbl in (*sub_bad, *bus_bad, *del_bad):
                cr_status = "alert"
                cr_issues.append(f"invalid:{lbl}")
            for lbl, v in sub_vals:
                if v < 15.0 or v > 260.0:
                    cr_status = "alert"
                    cr_issues.append(f"subway_oob:{lbl}={v:.2f}")
                elif (v < 40.0 or v > 195.0) and cr_status != "alert":
                    cr_status = "drift"
                    cr_issues.append(f"subway_drift:{lbl}={v:.2f}")
            for lbl, v in bus_vals:
                if v < 10.0 or v > 220.0:
                    cr_status = "alert"
                    cr_issues.append(f"bus_oob:{lbl}={v:.2f}")
                elif (v < 30.0 or v > 165.0) and cr_status != "alert":
                    cr_status = "drift"
                    cr_issues.append(f"bus_drift:{lbl}={v:.2f}")
            for lbl, v in del_vals:
                if v < 0.0 or v > 90.0:
                    cr_status = "alert"
                    cr_issues.append(f"delay_oob:{lbl}={v:.2f}")
                elif v > 30.0 and cr_status != "alert":
                    cr_status = "drift"
                    cr_issues.append(f"delay_drift:{lbl}={v:.2f}")

            valid_crowd_levels = {"normal", "elevated", "high", "severe"}

            def _expected_crowd_level(pct: float) -> str:
                if pct >= 170.0:
                    return "severe"
                if pct >= 145.0:
                    return "high"
                if pct >= 120.0:
                    return "elevated"
                return "normal"

            seen_crowd_levels: set[str] = set()
            for c_label, cont in (("seoul", seoul_tl), ("root", tl)):
                if isinstance(cont, dict) and "crowdingLevel" in cont:
                    raw_lvl = cont.get("crowdingLevel")
                    if not isinstance(raw_lvl, str) or raw_lvl.strip().lower() not in valid_crowd_levels:
                        cr_status = "alert"
                        cr_issues.append(f"invalid_crowdingLevel:{c_label}")
                    else:
                        lvl_norm = raw_lvl.strip().lower()
                        seen_crowd_levels.add(lvl_norm)
                        checked_pcts: list[tuple[str, float]] = []
                        if "peakSubwayCrowdingPct" in cont:
                            local_pct = _to_strict_json_float(cont.get("peakSubwayCrowdingPct"))
                            if local_pct is not None:
                                checked_pcts.append((f"{c_label}.peakSubwayCrowdingPct", local_pct))
                        for s_lbl, s_pct in sub_vals:
                            checked_pcts.append((s_lbl, s_pct))
                        for p_lbl, pct in checked_pcts:
                            if lvl_norm != _expected_crowd_level(pct):
                                cr_status = "alert"
                                cr_issues.append(f"crowdingLevel_contradicts_pct:{c_label}:{p_lbl}")
                                break
            if len(seen_crowd_levels) > 1:
                cr_status = "alert"
                cr_issues.append(f"crowdingLevel_sibling_disagreement:{','.join(sorted(seen_crowd_levels))}")

            primary_sub = sub_vals[0][1] if sub_vals else None
            est_sub = _nz(primary_sub, 2)
            delta_sub = _nz(primary_sub - 140.0, 2) if primary_sub is not None else None
            note_cr = (
                f"Seoul peak subway crowding ({est_sub}%), bus crowding, and transit delay are within expected bounds."
                if not cr_issues
                else f"Seoul transit crowding check flagged issues ({', '.join(cr_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="transit_seoul_crowding_bounds",
                domain="transit_logistics",
                status=cr_status,
                measured={
                    "seoul_metro_stations": 305,
                    "system_daily_taps": 11356836,
                    "ok_subway_crowding_pct": [40.0, 195.0],
                    "measured": False,
                    "seoul_metro_taps_measured": True,
                    "crowding_conversion_measured": False,
                    "source": "Seoul Open Data OA-12252 card taps across 305 stations (measured: true; crowding % conversion and bounds are synthetic proxy, measured: false)",
                },
                estimated=est_sub,
                delta=delta_sub,
                unit="pct",
                note=note_cr,
                action="Inspect peak hub crowding conversion and WFH/transit/strike elasticities in transit-logistics-live.mjs.",
            )

        # 2. Busan port freight throughput & container dwell days
        pt_containers = (("ports", ports_tl), ("nation", nation_tl), ("national", national_tl), ("root", tl))
        tp_vals, tp_bad = _extract_all_metrics(
            tuple((lbl, cont, ("throughputIndex", "portThroughputIndex")) for lbl, cont in pt_containers)
        )
        dw_vals, dw_bad = _extract_all_metrics(
            tuple((lbl, cont, ("dwellDays", "portDwellDays")) for lbl, cont in pt_containers)
        )
        if tp_vals or tp_bad or dw_vals or dw_bad:
            pt_status = "ok"
            pt_issues: list[str] = []
            for lbl in (*tp_bad, *dw_bad):
                pt_status = "alert"
                pt_issues.append(f"invalid:{lbl}")
            for lbl, v in tp_vals:
                if v < 10.0 or v > 180.0:
                    pt_status = "alert"
                    pt_issues.append(f"throughput_oob:{lbl}={v:.2f}")
                elif (v < 55.0 or v > 140.0) and pt_status != "alert":
                    pt_status = "drift"
                    pt_issues.append(f"throughput_drift:{lbl}={v:.2f}")
            for lbl, v in dw_vals:
                if v < 0.2 or v > 30.0:
                    pt_status = "alert"
                    pt_issues.append(f"dwell_oob:{lbl}={v:.2f}")
                elif (v < 0.8 or v > 12.0) and pt_status != "alert":
                    pt_status = "drift"
                    pt_issues.append(f"dwell_drift:{lbl}={v:.2f}")
            primary_tp = tp_vals[0][1] if tp_vals else None
            est_tp = _nz(primary_tp, 2)
            delta_tp = _nz(primary_tp - 100.0, 2) if primary_tp is not None else None
            note_pt = (
                f"Busan port throughput index ({est_tp}) and container dwell days are within normal operating bounds."
                if not pt_issues
                else f"Port freight throughput or dwell check flagged issues ({', '.join(pt_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="logistics_port_throughput_bounds",
                domain="transit_logistics",
                status=pt_status,
                measured={
                    "baseline_throughput_index": 100.0,
                    "busan_terminal_count": 7,
                    "busan_total_area_ha": 911,
                    "busan_ic_count": 31,
                    "measured": False,
                    "source": "OSM/ODbL port-freight.json 7 Busan terminal footprints (911 ha) + 31 motorway ICs; throughput/dwell are synthetic proxies",
                },
                estimated=est_tp,
                delta=delta_tp,
                unit="index",
                note=note_pt,
                action="Inspect Busan port cluster throughput/dwell equations and port_disruption sensitivity in transit-logistics-live.mjs.",
            )

        # 3. KTX/SRT rail reliability & national supply-chain resilience bounds + logisticsAlertLevel tier check
        rail_containers = (("rail", rail_tl), ("nation", nation_tl), ("national", national_tl), ("root", tl))
        sc_containers = (("supplyChain", sc_tl), ("nation", nation_tl), ("national", national_tl), ("root", tl))
        rel_vals, rel_bad = _extract_all_metrics(
            tuple((lbl, cont, ("ktxReliabilityPct",)) for lbl, cont in rail_containers)
        )
        rdel_vals, rdel_bad = _extract_all_metrics(
            tuple((lbl, cont, ("ktxDelayMin",)) for lbl, cont in rail_containers)
        )
        res_vals, res_bad = _extract_all_metrics(
            tuple((lbl, cont, ("resilienceIndex", "supplyChainResilienceIndex")) for lbl, cont in sc_containers)
        )
        fc_vals, fc_bad = _extract_all_metrics(
            tuple((lbl, cont, ("freightCostIndex",)) for lbl, cont in sc_containers)
        )
        bl_vals, bl_bad = _extract_all_metrics(
            tuple((lbl, cont, ("backlogIndex",)) for lbl, cont in sc_containers)
        )
        alert_level_present = any(
            isinstance(c, dict) and "logisticsAlertLevel" in c
            for _, c in sc_containers
        )
        if rel_vals or rel_bad or rdel_vals or rdel_bad or res_vals or res_bad or fc_vals or fc_bad or bl_vals or bl_bad or alert_level_present:
            rr_status = "ok"
            rr_issues: list[str] = []
            for lbl in (*rel_bad, *rdel_bad, *res_bad, *fc_bad, *bl_bad):
                rr_status = "alert"
                rr_issues.append(f"invalid:{lbl}")
            for lbl, v in rel_vals:
                if v < 20.0 or v > 100.0:
                    rr_status = "alert"
                    rr_issues.append(f"ktx_rel_oob:{lbl}={v:.2f}")
                elif v < 65.0 and rr_status != "alert":
                    rr_status = "drift"
                    rr_issues.append(f"ktx_rel_drift:{lbl}={v:.2f}")
            for lbl, v in rdel_vals:
                if v < 0.0 or v > 90.0:
                    rr_status = "alert"
                    rr_issues.append(f"ktx_delay_oob:{lbl}={v:.2f}")
                elif v > 30.0 and rr_status != "alert":
                    rr_status = "drift"
                    rr_issues.append(f"ktx_delay_drift:{lbl}={v:.2f}")
            for lbl, v in res_vals:
                if v < 0.0 or v > 100.0:
                    rr_status = "alert"
                    rr_issues.append(f"resilience_oob:{lbl}={v:.2f}")
                elif v < 55.0 and rr_status != "alert":
                    rr_status = "drift"
                    rr_issues.append(f"resilience_low:{lbl}={v:.2f}")
            for lbl, v in fc_vals:
                if v < 40.0 or v > 260.0:
                    rr_status = "alert"
                    rr_issues.append(f"freight_cost_oob:{lbl}={v:.2f}")
                elif (v < 70.0 or v > 165.0) and rr_status != "alert":
                    rr_status = "drift"
                    rr_issues.append(f"freight_cost_drift:{lbl}={v:.2f}")
            for lbl, v in bl_vals:
                if v < 0.0 or v > 100.0:
                    rr_status = "alert"
                    rr_issues.append(f"backlog_oob:{lbl}={v:.2f}")
                elif v > 75.0 and rr_status != "alert":
                    rr_status = "drift"
                    rr_issues.append(f"backlog_high:{lbl}={v:.2f}")

            valid_alert_levels = {"normal", "warning", "alert"}

            def _expected_alert_level(r_val: float) -> str:
                if r_val < 55.0:
                    return "alert"
                if r_val < 75.0:
                    return "warning"
                return "normal"

            seen_alert_levels: set[str] = set()
            for c_label, cont in sc_containers:
                if isinstance(cont, dict) and "logisticsAlertLevel" in cont:
                    raw_al = cont.get("logisticsAlertLevel")
                    if not isinstance(raw_al, str) or raw_al.strip().lower() not in valid_alert_levels:
                        rr_status = "alert"
                        rr_issues.append(f"invalid_logisticsAlertLevel:{c_label}")
                    else:
                        al_norm = raw_al.strip().lower()
                        seen_alert_levels.add(al_norm)
                        checked_res: list[tuple[str, float]] = []
                        for rk in ("resilienceIndex", "supplyChainResilienceIndex"):
                            if rk in cont:
                                rv = _to_strict_json_float(cont.get(rk))
                                if rv is not None:
                                    checked_res.append((f"{c_label}.{rk}", rv))
                        for r_lbl, r_val in res_vals:
                            checked_res.append((r_lbl, r_val))
                        for r_lbl, r_val in checked_res:
                            if al_norm != _expected_alert_level(r_val):
                                rr_status = "alert"
                                rr_issues.append(f"logisticsAlertLevel_contradicts_resilience:{c_label}:{r_lbl}")
                                break
            if len(seen_alert_levels) > 1:
                rr_status = "alert"
                rr_issues.append(f"logisticsAlertLevel_sibling_disagreement:{','.join(sorted(seen_alert_levels))}")

            primary_res = res_vals[0][1] if res_vals else None
            est_res = _nz(primary_res, 2)
            delta_res = _nz(primary_res - 75.0, 2) if primary_res is not None else None
            note_rr = (
                f"KTX/SRT corridor reliability and national supply-chain resilience ({est_res}/100) are within normal bounds."
                if not rr_issues
                else f"Intercity rail or supply-chain resilience check flagged issues ({', '.join(rr_issues)})."
            )
            self._add_check(
                checks,
                gaps,
                check_id="logistics_rail_resilience_bounds",
                domain="transit_logistics",
                status=rr_status,
                measured={
                    "ktx_corridor_count": 8,
                    "regional_rail_line_count": 21,
                    "warning_resilience_threshold": 75.0,
                    "alert_resilience_threshold": 55.0,
                    "measured": False,
                    "source": "regional_rail.json 8 KTX/SRT corridors (assumed 170 km/h) and synthetic supply-chain resilience thresholds",
                },
                estimated=est_res,
                delta=delta_res,
                unit="index",
                note=note_rr,
                action="Inspect KTX reliability, supply-chain resilience derivation, and logisticsAlertLevel thresholds in transit-logistics-live.mjs.",
            )

        # 4. Structural & provenance invariant (always emitted)
        prov_status = "ok"
        prov_issues: list[str] = list(structural_issues)
        if structural_issues:
            prov_status = "alert"
        if tl.get("estimated") is not True:
            prov_status = "alert"
            prov_issues.append("estimated_flag_not_true")

        expected_int_counts = (
            ("hubCount", 12),
            ("metroStationCount", 305),
            ("portClusterCount", 3),
            ("portTerminalCount", 7),
            ("portIcCount", 31),
            ("ktxCorridorCount", 8),
            ("regionalRailLineCount", 21),
        )
        for field, target in expected_int_counts:
            if field in tl:
                fv = _to_strict_json_float(tl.get(field))
                if fv is None or not fv.is_integer() or int(fv) != target:
                    prov_status = "alert"
                    prov_issues.append(f"{field}_ne_{target}")

        hub_c = _to_strict_json_float(tl.get("hubCount")) if "hubCount" in tl else None
        est_hub = _nz(hub_c, 0)
        delta_hub = _nz(hub_c - 12.0, 0) if hub_c is not None else None
        note_prov = (
            "Transit/logistics dataset counts (12 hubs, 305 stations, 7 terminals, 31 ICs, 8 KTX/SRT corridors, 21 lines) and estimated provenance verified."
            if not prov_issues
            else f"Transit/logistics provenance or structure check flagged issues ({', '.join(prov_issues)})."
        )
        self._add_check(
            checks,
            gaps,
            check_id="transit_logistics_provenance",
            domain="transit_logistics",
            status=prov_status,
            measured={
                "hub_count": 12,
                "metro_station_count": 305,
                "port_terminal_count": 7,
                "port_ic_count": 31,
                "ktx_corridor_count": 8,
                "regional_rail_line_count": 21,
                "requires_estimated_true": True,
                "measured": False,
                "seoul_metro_taps_measured": True,
                "port_and_rail_topology_measured": False,
                "source": "OA-12252 305 stations (measured: true), OSM port-freight 7 terminals / 31 ICs & regional_rail 21 lines / 8 KTX-SRT corridors & curated 12 hubs (measured: false)",
            },
            estimated=est_hub,
            delta=delta_hub,
            unit="count",
            note=note_prov,
            action="Verify dataset counts and estimated: true flags in transit-logistics-live.mjs.",
        )

    def _eval_twin_distortion(
        self,
        checks: list[dict],
        gaps: list[dict],
        twin_audit: Any,
    ) -> None:
        """Presence-gated audit of Peng, Toubia et al. (Science Advances 2026) 5 distortions and Lukauskas (2026) psychometrics."""
        def _nz(val: float | None, digits: int = 4) -> float | None:
            if val is None or not math.isfinite(val):
                return None
            r = round(float(val), digits)
            return 0.0 if r == 0.0 else r

        lit_ref = (
            "Peng, Toubia et al. (Sep 2026) Science Advances doi:10.1126/sciadv.aeh8260, PMC13537255; "
            "Lukauskas and Sarkauskaite (2026) arXiv:2608.14606"
        )
        if not isinstance(twin_audit, dict):
            self._add_check(
                checks,
                gaps,
                check_id="twin_distortion_provenance",
                domain="twin_distortion",
                status="alert",
                measured={
                    "requires_dict": True,
                    "requires_estimated_true": True,
                    "measured": False,
                    "source": lit_ref,
                },
                estimated=None,
                delta=None,
                unit="flag",
                note="twin_audit payload is not a JSON object; skipping is disallowed.",
                action="Return a valid koop-twin-distortion-audit/1 JSON object from mind-service GET /twin-audit.",
            )
            return

        structural_issues: list[str] = []

        # 1. Distortion #1: Individuation
        ind = twin_audit.get("individuation")
        if ind is not None:
            if not isinstance(ind, dict):
                structural_issues.append("individuation_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_individuation_sd_ratio",
                    domain="twin_distortion",
                    status="alert",
                    measured={"sd_ratio_ok_band": [0.75, 1.20], "min_individuation_ratio": 1.0, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="ratio",
                    note="individuation section is not a dict.",
                    action="Inspect twin-distortion-audit.mjs individuation output.",
                )
            else:
                sd_ratio = _to_clean_float(ind.get("sdRatio"))
                ind_ratio_present = "individuationRatio" in ind
                ind_ratio = _to_clean_float(ind.get("individuationRatio")) if ind_ratio_present else None
                ind_ratio_invalid = ind_ratio_present and (ind_ratio is None or ind_ratio < 0.0)
                if sd_ratio is None or sd_ratio < 0.0 or ind_ratio_invalid:
                    st = "alert"
                    note = "individuation.sdRatio or individuationRatio is missing or invalid."
                elif 0.75 <= sd_ratio <= 1.20 and (ind_ratio is None or ind_ratio >= 1.0):
                    st = "ok"
                    note = f"Twin individuation SD ratio {_nz(sd_ratio, 3):.3f} is within [0.75, 1.20] target band."
                elif 0.55 <= sd_ratio <= 1.35 and (ind_ratio is None or ind_ratio >= 0.5):
                    st = "drift"
                    note = f"Twin individuation SD ratio {_nz(sd_ratio, 3):.3f} (ratio={_nz(ind_ratio, 4)}) shows moderate variance drift."
                else:
                    st = "alert"
                    note = f"Twin individuation SD ratio {_nz(sd_ratio, 3):.3f} (ratio={_nz(ind_ratio, 4)}) indicates variance collapse or severe over-dispersion."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_individuation_sd_ratio",
                    domain="twin_distortion",
                    status=st,
                    measured={"sd_ratio_ok_band": [0.75, 1.20], "sd_ratio_drift_band": [0.55, 1.35], "min_individuation_ratio": 1.0, "measured": False, "source": lit_ref},
                    estimated=_nz(sd_ratio, 4),
                    delta=_nz(sd_ratio - 1.0, 4) if sd_ratio is not None else None,
                    unit="ratio",
                    note=note,
                    action="Inspect persona dispersion and variance calibration in twin-distortion-audit.mjs.",
                )

        # 2. Distortion #2: Anti-Stereotyping
        stereo = twin_audit.get("antiStereotyping")
        if stereo is not None:
            if not isinstance(stereo, dict):
                structural_issues.append("antiStereotyping_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_anti_stereotyping",
                    domain="twin_distortion",
                    status="alert",
                    measured={"beats_demographic_baseline": True, "min_within_cell_sd_ratio": 0.65, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="ratio",
                    note="antiStereotyping section is not a dict.",
                    action="Inspect antiStereotyping output in twin-distortion-audit.mjs.",
                )
            else:
                beats_raw = stereo.get("beatsDemographicBaseline")
                beats_ok = beats_raw is True
                w_ratio = _to_clean_float(stereo.get("withinCellSdRatio"))
                if not isinstance(beats_raw, bool) or w_ratio is None or w_ratio < 0.0:
                    st = "alert"
                    note = "antiStereotyping fields are missing or invalid."
                elif beats_ok and w_ratio >= 0.65:
                    st = "ok"
                    note = f"Twins beat demographic-only baseline with within-cell SD ratio {_nz(w_ratio, 3):.3f}."
                elif w_ratio >= 0.45:
                    st = "drift"
                    note = f"Within-cell SD ratio {_nz(w_ratio, 3):.3f} or demographic comparison shows mild stereotyping drift."
                else:
                    st = "alert"
                    note = f"Within-cell SD ratio {_nz(w_ratio, 3):.3f} (beats_demo={beats_ok}) indicates demographic stereotyping."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_anti_stereotyping",
                    domain="twin_distortion",
                    status=st,
                    measured={"beats_demographic_baseline": True, "min_within_cell_sd_ratio_ok": 0.65, "min_within_cell_sd_ratio_drift": 0.45, "measured": False, "source": lit_ref},
                    estimated=_nz(w_ratio, 4),
                    delta=_nz(w_ratio - 1.0, 4) if w_ratio is not None else None,
                    unit="ratio",
                    note=note,
                    action="Ensure behavioral history and psyche traits differentiate citizens within demographic cells.",
                )

        # 3. Distortion #3: Representation Equity
        eq = twin_audit.get("representationEquity")
        if eq is not None:
            if not isinstance(eq, dict):
                structural_issues.append("representationEquity_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_representation_equity",
                    domain="twin_distortion",
                    status="alert",
                    measured={"max_pdp_flatness_ok": 0.35, "max_subgroup_mae_spread_ok": 0.35, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="score",
                    note="representationEquity section is not a dict.",
                    action="Inspect representationEquity output in twin-distortion-audit.mjs.",
                )
            else:
                pdp = _to_clean_float(eq.get("pdpFlatnessScore"))
                spread_present = "maxSubgroupMaeSpread" in eq
                spread = _to_clean_float(eq.get("maxSubgroupMaeSpread")) if spread_present else None
                spread_invalid = spread_present and (spread is None or spread < 0.0)
                if pdp is None or pdp < 0.0 or pdp > 1.0 or spread_invalid:
                    st = "alert"
                    note = "representationEquity pdpFlatnessScore or maxSubgroupMaeSpread is missing or invalid."
                elif pdp <= 0.35 and (spread is None or spread <= 0.35):
                    st = "ok"
                    note = f"Representation equity verified (PDP flatness={_nz(pdp, 3):.3f}, subgroup MAE spread={_nz(spread, 4)})."
                elif pdp <= 0.55 and (spread is None or spread <= 0.60):
                    st = "drift"
                    note = f"Representation equity shows moderate subgroup drift (PDP flatness={_nz(pdp, 3):.3f}, MAE spread={_nz(spread, 4)})."
                else:
                    st = "alert"
                    note = f"Representation equity degraded (PDP flatness={_nz(pdp, 3):.3f}, MAE spread={_nz(spread, 4)})."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_representation_equity",
                    domain="twin_distortion",
                    status=st,
                    measured={"max_pdp_flatness_ok": 0.35, "max_pdp_flatness_drift": 0.55, "max_subgroup_mae_spread_ok": 0.35, "measured": False, "source": lit_ref},
                    estimated=_nz(pdp, 4),
                    delta=_nz(pdp, 4) if pdp is not None else None,
                    unit="score",
                    note=note,
                    action="Inspect age-band and income-tier stratification in kr-deep-personas.json.",
                )

        # 4. Distortion #4: Social-Desirability Skew
        skew = twin_audit.get("socialDesirabilitySkew")
        if skew is not None:
            if not isinstance(skew, dict):
                structural_issues.append("socialDesirabilitySkew_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_social_desirability_skew",
                    domain="twin_distortion",
                    status="alert",
                    measured={"max_abs_desirability_gap_ok": 0.25, "max_abs_desirability_gap_drift": 0.45, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="likert_pts",
                    note="socialDesirabilitySkew section is not a dict.",
                    action="Inspect socialDesirabilitySkew output in twin-distortion-audit.mjs.",
                )
            else:
                gap_present = "desirabilityGap" in skew
                gap = _to_clean_float(skew.get("desirabilityGap")) if gap_present else None
                gap_invalid = gap_present and gap is None
                abs_present = "absDesirabilityGap" in skew
                abs_field = _to_clean_float(skew.get("absDesirabilityGap")) if abs_present else None
                abs_invalid = abs_present and (abs_field is None or abs_field < 0.0)
                if gap_invalid or abs_invalid:
                    abs_gap = None
                    st = "alert"
                    note = "socialDesirabilitySkew gap is missing or invalid."
                else:
                    abs_gap = (0.0 if abs(gap) == 0.0 else abs(gap)) if gap is not None else abs_field
                    if abs_gap is None or abs_gap < 0.0:
                        st = "alert"
                        note = "socialDesirabilitySkew gap is missing or invalid."
                    elif abs_gap <= 0.25:
                        st = "ok"
                        note = f"Social-desirability gap {_nz(abs_gap, 3):.3f} is within <= 0.25 Likert point tolerance."
                    elif abs_gap <= 0.45:
                        st = "drift"
                        note = f"Social-desirability gap {_nz(abs_gap, 3):.3f} shows moderate directional skew."
                    else:
                        st = "alert"
                        note = f"Social-desirability gap {_nz(abs_gap, 3):.3f} exceeds 0.45 Likert points."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_social_desirability_skew",
                    domain="twin_distortion",
                    status=st,
                    measured={"max_abs_desirability_gap_ok": 0.25, "max_abs_desirability_gap_drift": 0.45, "measured": False, "source": lit_ref},
                    estimated=_nz(abs_gap, 4),
                    delta=_nz(gap, 4) if gap is not None else _nz(abs_gap, 4),
                    unit="likert_pts",
                    note=note,
                    action="Calibrate social-desirability grounding on neutral vs socially-desirable survey items.",
                )

        # 5. Distortion #5: Bounded-Rationality Fidelity
        br = twin_audit.get("boundedRationality")
        if br is not None:
            if not isinstance(br, dict):
                structural_issues.append("boundedRationality_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_bounded_rationality_fidelity",
                    domain="twin_distortion",
                    status="alert",
                    measured={"required_verified_effects": 3, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="count",
                    note="boundedRationality section is not a dict.",
                    action="Inspect boundedRationality output in twin-distortion-audit.mjs.",
                )
            else:
                b_loss = br.get("lossAversionVerified")
                b_def = br.get("defaultBiasVerified")
                b_dec = br.get("decoyEffectVerified")
                lam_present = "meanLambda" in br
                mean_lam = _to_clean_float(br.get("meanLambda")) if lam_present else None
                lam_invalid = lam_present and mean_lam is None
                if not (isinstance(b_loss, bool) and isinstance(b_def, bool) and isinstance(b_dec, bool)):
                    st = "alert"
                    verified_n = None
                    note = "boundedRationality verification flags must be strict booleans."
                elif lam_invalid:
                    st = "alert"
                    verified_n = int(b_loss) + int(b_def) + int(b_dec)
                    note = "boundedRationality.meanLambda is invalid."
                else:
                    verified_n = int(b_loss) + int(b_def) + int(b_dec)
                    if verified_n == 3 and (mean_lam is None or mean_lam > 1.0):
                        st = "ok"
                        note = "All 3 bounded-rationality phenomena (loss aversion, default bias, attraction decoy) verified."
                    elif verified_n == 2 and (mean_lam is None or mean_lam > 1.0):
                        st = "drift"
                        note = "Only 2 of 3 bounded-rationality phenomena verified."
                    else:
                        st = "alert"
                        note = f"Bounded-rationality fidelity degraded (verified={verified_n}/3, meanLambda={_nz(mean_lam, 4)})."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_bounded_rationality_fidelity",
                    domain="twin_distortion",
                    status=st,
                    measured={"required_verified_effects": 3, "min_mean_lambda": 1.35, "measured": False, "source": lit_ref},
                    estimated=_nz(float(verified_n), 0) if verified_n is not None else None,
                    delta=_nz(float(verified_n - 3), 0) if verified_n is not None else None,
                    unit="count",
                    note=note,
                    action="Inspect prospect-theory loss aversion, status-quo bias, and decoy kernels in behavioral-history.mjs.",
                )

        # 6. Psychometric Reliability (Lukauskas & Sarkauskaite 2026)
        psy = twin_audit.get("psychometric")
        if psy is not None:
            if not isinstance(psy, dict):
                structural_issues.append("psychometric_not_dict")
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_psychometric_reliability",
                    domain="twin_distortion",
                    status="alert",
                    measured={"min_cronbach_alpha_ok": 0.70, "min_construct_match_ok": 0.75, "measured": False, "source": lit_ref},
                    estimated=None,
                    delta=None,
                    unit="alpha",
                    note="psychometric section is not a dict.",
                    action="Inspect psychometric output in twin-distortion-audit.mjs.",
                )
            else:
                mean_alpha_present = "meanCronbachAlpha" in psy
                mean_alpha_val = _to_clean_float(psy.get("meanCronbachAlpha")) if mean_alpha_present else None
                mean_alpha_invalid = mean_alpha_present and (mean_alpha_val is None or mean_alpha_val < -1.0 or mean_alpha_val > 1.0)
                alias_alpha_present = "cronbachAlpha" in psy
                alias_alpha_val = _to_clean_float(psy.get("cronbachAlpha")) if alias_alpha_present else None
                alias_alpha_invalid = alias_alpha_present and (alias_alpha_val is None or alias_alpha_val < -1.0 or alias_alpha_val > 1.0)
                match_present = "constructStructureMatchRate" in psy
                match_rate = _to_clean_float(psy.get("constructStructureMatchRate")) if match_present else None
                match_invalid = match_present and (match_rate is None or match_rate < 0.0 or match_rate > 1.0)
                alpha_val = mean_alpha_val if mean_alpha_present else alias_alpha_val
                if mean_alpha_invalid or alias_alpha_invalid or alpha_val is None:
                    if mean_alpha_invalid or alias_alpha_invalid:
                        alpha_val = None
                    st = "alert"
                    note = "psychometric.meanCronbachAlpha is missing or outside [-1, 1]."
                elif match_invalid:
                    st = "alert"
                    note = "psychometric.constructStructureMatchRate is invalid or outside [0, 1]."
                elif alpha_val >= 0.70 and (match_rate is None or match_rate >= 0.75):
                    st = "ok"
                    note = f"Psychometric reliability verified (mean Cronbach alpha={_nz(alpha_val, 3):.3f}, construct match={_nz(match_rate, 4)})."
                elif alpha_val >= 0.55 and (match_rate is None or match_rate >= 0.50):
                    st = "drift"
                    note = f"Psychometric reliability shows moderate drift (alpha={_nz(alpha_val, 3):.3f}, construct match={_nz(match_rate, 4)})."
                else:
                    st = "alert"
                    note = f"Psychometric reliability failed threshold (alpha={_nz(alpha_val, 3):.3f}, construct match={_nz(match_rate, 4)})."
                self._add_check(
                    checks,
                    gaps,
                    check_id="twin_psychometric_reliability",
                    domain="twin_distortion",
                    status=st,
                    measured={"min_cronbach_alpha_ok": 0.70, "min_cronbach_alpha_drift": 0.55, "min_construct_match_ok": 0.75, "measured": False, "source": lit_ref},
                    estimated=_nz(alpha_val, 4),
                    delta=_nz(alpha_val - 0.70, 4) if alpha_val is not None else None,
                    unit="alpha",
                    note=note,
                    action="Inspect multi-subscale reverse-coded consistency in twin-distortion-audit.mjs.",
                )

        # 7. Structural & Provenance Invariant (always emitted)
        prov_status = "ok"
        prov_issues: list[str] = list(structural_issues)
        if structural_issues:
            prov_status = "alert"
        if twin_audit.get("estimated") is not True:
            prov_status = "alert"
            prov_issues.append("estimated_flag_not_true")
        if twin_audit.get("liveMutated") is not False:
            prov_status = "alert"
            prov_issues.append("live_mutated_not_false")
        schema_val = twin_audit.get("schema")
        if schema_val is not None and schema_val != "koop-twin-distortion-audit/1":
            prov_status = "alert"
            prov_issues.append("unexpected_schema")
        sample_c = _to_clean_float(twin_audit.get("sampleCount"))
        if sample_c is None or not sample_c.is_integer() or int(sample_c) < 1:
            prov_status = "alert"
            prov_issues.append("invalid_sample_count")

        note_prov = (
            f"Twin distortion audit provenance verified (sampleCount={int(sample_c)}, liveMutated=false, estimated=true)."
            if not prov_issues
            else f"Twin distortion audit provenance check flagged issues ({', '.join(prov_issues)})."
        )
        self._add_check(
            checks,
            gaps,
            check_id="twin_distortion_provenance",
            domain="twin_distortion",
            status=prov_status,
            measured={
                "schema": "koop-twin-distortion-audit/1",
                "requires_estimated_true": True,
                "requires_live_mutated_false": True,
                "min_sample_count": 1,
                "measured": False,
                "source": lit_ref,
            },
            estimated=_nz(sample_c, 0),
            delta=0.0 if not prov_issues else -1.0,
            unit="count",
            note=note_prov,
            action="Verify schema, sampleCount, liveMutated: false, and estimated: true flags in twin-distortion-audit.mjs.",
        )

    def evaluate(
        self,
        world_snapshot: dict,
        *,
        macro_state: dict | None = None,
        sentiment: dict | None = None,
        panel_survey: dict | None = None,
        twin_audit: Any = None,
        engine: Any = None,
        regions_obj: Any = None,
    ) -> dict:
        """Evaluate live simulation state against measured public reference statistics."""
        snap = world_snapshot if isinstance(world_snapshot, dict) else {}
        clock = snap.get("clock") if isinstance(snap.get("clock"), dict) else {}
        hour = _to_float(clock.get("hour"))
        if hour is None:
            game_s = _to_float(clock.get("game_s")) or 0.0
            hour = (game_s % 86400.0) / 3600.0
        hour = hour % 24.0
        weekday_raw = clock.get("weekday")
        weekday = int(weekday_raw) if _is_finite_num(weekday_raw) else 0
        weekend = bool(clock.get("weekend")) if "weekend" in clock else (weekday >= 5)

        agents_raw = snap.get("agents")
        agents = int(agents_raw) if _is_finite_num(agents_raw) else 0
        activities = snap.get("activities") if isinstance(snap.get("activities"), dict) else {}

        checks: list[dict] = []
        gaps: list[dict] = []

        with self._lock:
            # Domain 1 (+ transit bound for Domain 2)
            self._eval_activity_circadian(checks, gaps, activities, agents, hour, weekend)

            # Domain 2
            self._eval_spatial_traffic(checks, gaps, snap, agents, hour, weekend, engine, regions_obj)

            # Domain 3
            if isinstance(macro_state, dict) and macro_state:
                self._eval_macro(checks, gaps, macro_state)
                if isinstance(macro_state.get("socialProblems"), dict):
                    self._eval_social_problems(checks, gaps, macro_state)
                if "epidemiology" in macro_state and macro_state.get("epidemiology") is not None:
                    self._eval_epidemiology(checks, gaps, macro_state)
                if "climateEnergy" in macro_state and macro_state.get("climateEnergy") is not None:
                    self._eval_climate_energy(checks, gaps, macro_state)
                if "housingCredit" in macro_state and macro_state.get("housingCredit") is not None:
                    self._eval_housing_credit(checks, gaps, macro_state)
                if "transitLogistics" in macro_state and macro_state.get("transitLogistics") is not None:
                    self._eval_transit_logistics(checks, gaps, macro_state)

            # Domain 4
            if isinstance(sentiment, dict) and sentiment:
                self._eval_sentiment(checks, gaps, sentiment)

            # Domain 5: Panel survey diversity & variance-compression audit
            if isinstance(panel_survey, dict) and panel_survey:
                self._eval_panel_survey(checks, gaps, panel_survey)

            # Domain 6: Twin distortion & psychometric audit (presence-gated with non-dict anti-skip)
            if twin_audit is not None:
                self._eval_twin_distortion(checks, gaps, twin_audit)

            sources_copy = list(self.sources)

        # Rank gaps: alerts first, then larger absolute delta
        gaps.sort(
            key=lambda g: (
                0 if g["status"] == "alert" else 1,
                -(abs(g["delta"]) if isinstance(g.get("delta"), (int, float)) else 1e9),
                g["id"],
            )
        )

        n_alert = sum(1 for c in checks if c["status"] == "alert")
        n_drift = sum(1 for c in checks if c["status"] == "drift")
        if n_alert > 0:
            overall = "alert"
        elif n_drift > 0:
            overall = "drift"
        else:
            overall = "ok"

        penalty = n_alert * 25 + n_drift * 10
        score = max(0, min(100, 100 - penalty))

        return {
            "ok": True,
            "status": overall,
            "score": int(score),
            "evaluated_utc_ms": int(time.time() * 1000),
            "game_hour": round(float(hour), 4),
            "weekday": int(weekday),
            "checks": checks,
            "gaps": gaps,
            "sources": sources_copy,
            "estimated": True,
            "disclaimer": AUDIT_DISCLAIMER,
        }
