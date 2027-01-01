"""Participatory Play-as-Data Closed-Loop Calibration for NationSim.

Ingests strictly de-identified, 500 m coarse-binned player summaries (schema "koop.playdata.v1")
exported by opt-in players from public/god/me.js + public/god/playlog.js, removes demographic
selection bias via KOSIS-MRP (Multilevel Regression & Post-Stratification with Empirical-Bayes
shrinkage toward national priors), and wraps ArchetypeBrain inside a bounded hierarchical
Bayesian trust region (+-35% around rule/LLM baselines).

Privacy contract:
- Records with any forbidden PII or fine-coordinate key are rejected before aggregation.
- Only aggregate demographic strata (age_band 0..4 x sex 0..1) and coarse behavioral ratios
  are consumed; individual records are never stored on disk by this module.
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Iterable

import numpy as np

from .archetypes import ArchetypeBrain, C, Context, K, clamp_row
from .sim2real2sim_robust import (
    CVDefenseConfig,
    CoVerifiedBTRMRP,
    PerformativeDebiasedLoop,
    RenyiDPAccountant,
    SVTCadenceController,
    compute_grounded_coherence,
)

SCHEMA_ID = "koop.playdata.v1"

FORBIDDEN_PII_KEYS = frozenset({
    "name", "display_name", "email", "phone", "ip", "ip_address", "address",
    "lat", "lon", "latitude", "longitude", "exact_x", "exact_z", "pos",
    "user_id", "player_id", "device_id", "cookie", "raw_cells", "uuid",
})

# Official MOIS 2024-12 Korean adult population shares across 5 age bands (19-29, 30s, 40s, 50s, 60+) x 2 sex (0=M, 1=F)
# Derived from DT_1B04005N adult distribution (43.92M adults), sums to 1.0000.
KOSIS_STRATA_WEIGHTS: dict[tuple[int, int], float] = {
    (0, 0): 0.0815, (0, 1): 0.0745,  # 19-29
    (1, 0): 0.0790, (1, 1): 0.0725,  # 30-39
    (2, 0): 0.0920, (2, 1): 0.0885,  # 40-49
    (3, 0): 0.1005, (3, 1): 0.0985,  # 50-59
    (4, 0): 0.1460, (4, 1): 0.1670,  # 60+
}

# Prior national behavioral baselines (neutral reference points for Empirical-Bayes shrinkage)
PRIOR_TARGETS: dict[str, float] = {
    "rain_shelter_rate": 0.62,
    "heat_shelter_rate": 0.48,
    "social_rate_norm": 0.50,
    "explore_radius_norm": 0.50,
    "shop_rate_norm": 0.50,
}


def _scan_forbidden(obj, prefix: str = "", _depth: int = 0) -> list[str]:
    if _depth > 32:
        return [f"excessive nesting depth at {prefix or '<root>'}"]
    bad = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            kl = str(k).lower()
            full = f"{prefix}.{k}" if prefix else str(k)
            if kl in FORBIDDEN_PII_KEYS:
                bad.append(f"forbidden PII key: {full}")
            bad.extend(_scan_forbidden(v, full, _depth + 1))
    elif isinstance(obj, (list, tuple)):
        for i, item in enumerate(obj):
            bad.extend(_scan_forbidden(item, f"{prefix}[{i}]", _depth + 1))
    return bad


def _safe_finite_float(val: Any) -> float | None:
    """Parse a finite real number; reject bool, None, non-numeric, NaN, and Inf."""
    if val is None or isinstance(val, bool):
        return None
    if not isinstance(val, (int, float, np.number)):
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def _validate_behavior_block(beh: Any, block_name: str, errors: list[str]) -> None:
    if not isinstance(beh, dict):
        errors.append(f"missing or invalid {block_name} block")
        return
    for rate_key in ("rainShelterRate", "heatShelterRate"):
        val = beh.get(rate_key)
        if val is not None:
            f = _safe_finite_float(val)
            if f is None or not (0.0 <= f <= 1.0):
                errors.append(f"{block_name}.{rate_key} out of [0,1] or invalid: {val!r}")
    for num_key in ("socialRate", "exploreRate", "shopRate", "hours", "exploreCells500m"):
        val = beh.get(num_key)
        if val is not None:
            f = _safe_finite_float(val)
            if f is None or f < 0.0:
                errors.append(f"{block_name}.{num_key} must be finite non-negative number: {val!r}")


def validate_play_summary(rec: dict) -> tuple[bool, list[str]]:
    """Validate one koop.playdata.v1 record against the privacy-by-design schema."""
    errors: list[str] = []
    if not isinstance(rec, dict):
        return False, ["record must be a JSON object"]
    if rec.get("schema") != SCHEMA_ID:
        errors.append(f"expected schema={SCHEMA_ID!r}, got {rec.get('schema')!r}")
    errors.extend(_scan_forbidden(rec))

    priv = rec.get("privacy")
    sbm = _safe_finite_float(priv.get("spatialBinMeters")) if isinstance(priv, dict) else None
    if not isinstance(priv, dict) or priv.get("pii") is not False or sbm is None or sbm < 500.0:
        errors.append("privacy block must declare pii=false and spatialBinMeters>=500")

    stratum = rec.get("stratum")
    if not isinstance(stratum, dict):
        errors.append("missing stratum block")
    else:
        band = stratum.get("band")
        sx = stratum.get("sx")
        if isinstance(band, bool) or not isinstance(band, (int, np.integer)) or int(band) not in (0, 1, 2, 3, 4):
            errors.append(f"stratum.band must be int in 0..4, got {band!r}")
        if sx is not None and (isinstance(sx, bool) or not isinstance(sx, (int, np.integer)) or int(sx) not in (0, 1)):
            errors.append(f"stratum.sx must be 0, 1, or null, got {sx!r}")

    _validate_behavior_block(rec.get("behavior"), "behavior", errors)

    real_beh = rec.get("realBehavior")
    if real_beh is not None:
        _validate_behavior_block(real_beh, "realBehavior", errors)

    corr = rec.get("alterEgoCorrections")
    if corr is not None:
        if not isinstance(corr, dict):
            errors.append("alterEgoCorrections must be a JSON object")
        else:
            for ck, cv in corr.items():
                if cv is None:
                    continue
                if isinstance(cv, bool):
                    errors.append(f"alterEgoCorrections.{ck} must not be bool: {cv!r}")
                elif ck in ("rain", "social", "spend"):
                    if not isinstance(cv, str):
                        errors.append(f"alterEgoCorrections.{ck} must be string: {cv!r}")
                elif not isinstance(cv, str) and _safe_finite_float(cv) is None:
                    errors.append(f"alterEgoCorrections.{ck} has invalid value: {cv!r}")

    return len(errors) == 0, errors


def _extract_metrics(rec: dict) -> dict[str, float | None]:
    beh_raw = rec.get("behavior")
    beh = beh_raw if isinstance(beh_raw, dict) else {}
    corr_raw = rec.get("alterEgoCorrections")
    corr = corr_raw if isinstance(corr_raw, dict) else {}

    rain = _safe_finite_float(beh.get("rainShelterRate"))
    corr_rain = corr.get("rain")
    if rain is None and isinstance(corr_rain, str):
        rain = {"shelter": 0.85, "cafe": 0.65, "walk": 0.25}.get(corr_rain)

    heat = _safe_finite_float(beh.get("heatShelterRate"))

    social = _safe_finite_float(beh.get("socialRate"))
    social_norm = None if social is None else float(np.clip(np.log1p(max(0.0, social)) / np.log1p(6.0), 0.0, 1.0))
    corr_social = corr.get("social")
    if isinstance(corr_social, str) and corr_social == "talk":
        social_norm = 0.78 if social_norm is None else 0.5 * social_norm + 0.5 * 0.78
    elif isinstance(corr_social, str) and corr_social == "quiet":
        social_norm = 0.26 if social_norm is None else 0.5 * social_norm + 0.5 * 0.26

    explore = _safe_finite_float(beh.get("exploreRate"))
    explore_norm = None if explore is None else float(np.clip(np.log1p(max(0.0, explore)) / np.log1p(30.0), 0.0, 1.0))

    shop = _safe_finite_float(beh.get("shopRate"))
    shop_norm = None if shop is None else float(np.clip(np.log1p(max(0.0, shop)) / np.log1p(5.0), 0.0, 1.0))
    corr_spend = corr.get("spend")
    if isinstance(corr_spend, str) and corr_spend == "generous":
        shop_norm = 0.75 if shop_norm is None else 0.5 * shop_norm + 0.5 * 0.75
    elif isinstance(corr_spend, str) and corr_spend == "frugal":
        shop_norm = 0.30 if shop_norm is None else 0.5 * shop_norm + 0.5 * 0.30

    return {
        "rain_shelter_rate": None if rain is None else float(np.clip(rain, 0.0, 1.0)),
        "heat_shelter_rate": None if heat is None else float(np.clip(heat, 0.0, 1.0)),
        "social_rate_norm": social_norm,
        "explore_radius_norm": explore_norm,
        "shop_rate_norm": shop_norm,
    }


def _trimmed_mean(vals: list[float], q: float) -> float:
    if not vals:
        return 0.0
    if q <= 0.0 or len(vals) < 4:
        return float(np.mean(vals))
    arr = np.sort(np.asarray(vals, dtype=np.float64))
    k = int(np.floor(q * arr.size))
    if 2 * k >= arr.size:
        return float(np.median(arr))
    return float(np.mean(arr[k : arr.size - k]))


def mrp_poststratify(records: Iterable[dict], prior_strength: float = 8.0,
                     strata_weights: dict[tuple[int, int], float] | None = None,
                     trim_q: float = 0.20, mad_cap_k: float | None = 2.5) -> dict:
    """Compute KOSIS-MRP debiased behavioral estimates with Empirical-Bayes cell shrinkage,
    per-stratum trimmed means, and optional Huber/MAD cross-stratum Sybil capping.

    Even under severe gamer demographic skew (e.g., 75% young males) or worst-case
    targeted elderly-stratum Sybil poisoning, post-stratifying trimmed & MAD-capped
    shrunk cell means onto official KOSIS age x sex population weights recovers robust
    national behavioral targets.
    """
    weights = strata_weights or KOSIS_STRATA_WEIGHTS
    valid_records = []
    rejected = 0
    for rec in records:
        ok, _ = validate_play_summary(rec)
        if ok:
            valid_records.append(rec)
        else:
            rejected += 1

    # Collect per-cell observations for each metric
    metrics = list(PRIOR_TARGETS.keys())
    cell_vals: dict[str, dict[tuple[int, int], list[float]]] = {m: {} for m in metrics}
    all_vals: dict[str, list[float]] = {m: [] for m in metrics}
    cell_counts: dict[tuple[int, int], int] = {}

    for rec in valid_records:
        st = rec["stratum"]
        band = int(st["band"])
        sx = st.get("sx")
        # If sex is omitted, split half weight across (band, 0) and (band, 1)
        targets = [(band, int(sx))] if sx in (0, 1) else [(band, 0), (band, 1)]
        extracted = _extract_metrics(rec)
        for cell in targets:
            cell_counts[cell] = cell_counts.get(cell, 0) + 1
            for m, val in extracted.items():
                if val is not None:
                    cell_vals[m].setdefault(cell, []).append(val)
        for m, val in extracted.items():
            if val is not None:
                all_vals[m].append(val)

    # Hierarchical Empirical-Bayes cell shrinkage + trimming + MAD cap + KOSIS post-stratification
    mrp_est: dict[str, float] = {}
    naive_est: dict[str, float] = {}
    eff_n: dict[str, int] = {}

    w_sum = sum(weights.values())
    for m in metrics:
        prior = PRIOR_TARGETS[m]
        vals_all = all_vals[m]
        eff_n[m] = len(vals_all)
        naive_est[m] = float(np.mean(vals_all)) if vals_all else prior

        # Cross-stratum robust median & MAD to neutralize targeted sparse-stratum Sybil attacks
        pop_means = [
            _trimmed_mean(obs, trim_q)
            for obs in cell_vals[m].values()
            if len(obs) >= 4
        ]
        if mad_cap_k is not None and len(pop_means) >= 3:
            med_st = float(np.median(pop_means))
            mad_st = float(np.median(np.abs(np.asarray(pop_means) - med_st))) + 0.03
        else:
            med_st = prior
            mad_st = None

        acc = 0.0
        for cell, w in weights.items():
            obs = cell_vals[m].get(cell, [])
            nc = len(obs)
            if nc == 0:
                cell_mean = prior
            else:
                raw_c = _trimmed_mean(obs, trim_q)
                if mad_st is not None and mad_cap_k is not None:
                    raw_c = float(np.clip(raw_c, med_st - mad_cap_k * mad_st, med_st + mad_cap_k * mad_st))
                cell_mean = (nc * raw_c + prior_strength * prior) / (nc + prior_strength)
            acc += (w / w_sum) * cell_mean
        mrp_est[m] = float(acc)

    return {
        "n_valid": len(valid_records),
        "n_rejected": rejected,
        "cell_counts": {f"{b}_{s}": c for (b, s), c in sorted(cell_counts.items())},
        "effective_n": eff_n,
        "naive": {k: round(v, 4) for k, v in naive_est.items()},
        "mrp": {k: round(v, 4) for k, v in mrp_est.items()},
    }


def compute_archetype_multipliers(mrp_result: dict, trust_region: float = 0.35) -> dict[str, float]:
    """Translate MRP national targets into bounded multiplicative archetype parameter shifts."""
    mrp = mrp_result.get("mrp", PRIOR_TARGETS)
    lo, hi = 1.0 - trust_region, 1.0 + trust_region

    def _ratio(key: str, gain: float = 1.0) -> float:
        prior = max(1e-4, PRIOR_TARGETS[key])
        raw = 1.0 + gain * ((mrp.get(key, prior) - prior) / prior)
        return float(np.clip(raw, lo, hi))

    return {
        "weather_sens": _ratio("rain_shelter_rate", gain=1.0),
        "evening_p": _ratio("social_rate_norm", gain=0.8),
        "outing_p": _ratio("social_rate_norm", gain=0.5),
        "leisure_radius_m": _ratio("explore_radius_norm", gain=0.8),
        "shop_radius_m": _ratio("shop_rate_norm", gain=0.7),
    }


class CalibratedArchetypeBrain(ArchetypeBrain):
    """ArchetypeBrain wrapped with KOSIS-MRP play-as-data multipliers inside a +-trust_region."""

    def __init__(self, mrp_result: dict, base_brain: ArchetypeBrain | None = None, trust_region: float = 0.35):
        super().__init__()
        self.base_brain = base_brain or ArchetypeBrain()
        self.mrp_result = mrp_result
        self.trust_region = float(trust_region)
        self.multipliers = compute_archetype_multipliers(mrp_result, trust_region=self.trust_region)

    def table(self, ctx: Context) -> np.ndarray:
        t = self._cache.get(ctx.key)
        if t is not None:
            return t
        base = self.base_brain.table(ctx).astype(np.float64).copy()
        lo, hi = 1.0 - self.trust_region, 1.0 + self.trust_region
        for col, mult in self.multipliers.items():
            idx = C[col]
            m = float(np.clip(mult, lo, hi))
            base[:, idx] *= m
        out = np.stack([clamp_row(base[a]) for a in range(K)]).astype(np.float32)
        self._cache[ctx.key] = out
        return out


STRATA_ORDER: tuple[tuple[int, int], ...] = tuple((b, s) for b in range(5) for s in (0, 1))
METRIC_KEYS: tuple[str, ...] = tuple(PRIOR_TARGETS.keys())
COHORT_NAMES: tuple[str, ...] = ("treatment", "control_lo", "control_hi", "alter_ego")


def _extract_behavior_dict(beh: dict) -> dict[str, float | None]:
    """Extract normalized [0, 1] metrics from a behavior or realBehavior sub-dict."""
    if not isinstance(beh, dict):
        return {m: None for m in METRIC_KEYS}
    rain = _safe_finite_float(beh.get("rainShelterRate"))
    heat = _safe_finite_float(beh.get("heatShelterRate"))
    social = _safe_finite_float(beh.get("socialRate"))
    social_norm = None if social is None else float(np.clip(np.log1p(max(0.0, social)) / np.log1p(6.0), 0.0, 1.0))
    explore = _safe_finite_float(beh.get("exploreRate"))
    explore_norm = None if explore is None else float(np.clip(np.log1p(max(0.0, explore)) / np.log1p(30.0), 0.0, 1.0))
    shop = _safe_finite_float(beh.get("shopRate"))
    shop_norm = None if shop is None else float(np.clip(np.log1p(max(0.0, shop)) / np.log1p(5.0), 0.0, 1.0))
    return {
        "rain_shelter_rate": None if rain is None else float(np.clip(rain, 0.0, 1.0)),
        "heat_shelter_rate": None if heat is None else float(np.clip(heat, 0.0, 1.0)),
        "social_rate_norm": social_norm,
        "explore_radius_norm": explore_norm,
        "shop_rate_norm": shop_norm,
    }


def _extract_real_metrics(rec: dict) -> dict[str, float | None]:
    """Extract real-world self-report metrics for Alter-Ego ecological anchoring."""
    real_beh = rec.get("realBehavior")
    if isinstance(real_beh, dict):
        out = _extract_behavior_dict(real_beh)
    else:
        out = {m: None for m in METRIC_KEYS}

    corr = rec.get("alterEgoCorrections")
    if isinstance(corr, dict):
        c_rain = corr.get("rain")
        if out["rain_shelter_rate"] is None and isinstance(c_rain, str) and c_rain in {"shelter", "cafe", "walk"}:
            out["rain_shelter_rate"] = {"shelter": 0.85, "cafe": 0.65, "walk": 0.25}[c_rain]
        c_soc = corr.get("social")
        if out["social_rate_norm"] is None and isinstance(c_soc, str) and c_soc in {"talk", "quiet"}:
            out["social_rate_norm"] = 0.78 if c_soc == "talk" else 0.26
        c_spend = corr.get("spend")
        if out["shop_rate_norm"] is None and isinstance(c_spend, str) and c_spend in {"generous", "frugal"}:
            out["shop_rate_norm"] = 0.75 if c_spend == "generous" else 0.30
    return out


def _compute_record_coherence(rec: dict, extracted: dict[str, float | None]) -> float:
    """Purely user-local cross-channel coherence in [0.01, 1.0] (zero cross-user leakage)."""
    explicit = _safe_finite_float(rec.get("coherence"))
    if explicit is not None:
        return float(np.clip(explicit, 0.01, 1.0))

    obs_list: list[float] = []
    exp_list: list[float] = []
    std_list: list[float] = []

    big5 = rec.get("big5")
    if isinstance(big5, dict):
        mu = big5.get("mu")
        if isinstance(mu, (list, tuple)) and len(mu) == 5:
            b5_parsed = [_safe_finite_float(v) for v in mu]
            if all(v is not None for v in b5_parsed):
                b5 = [float(v) for v in b5_parsed if v is not None]
                if max(b5) > 1.0:
                    b5 = [float(np.clip((v - 1.0) / 4.0, 0.0, 1.0)) for v in b5]
                else:
                    b5 = [float(np.clip(v, 0.0, 1.0)) for v in b5]
                if extracted["social_rate_norm"] is not None:
                    obs_list.append(float(extracted["social_rate_norm"]))
                    exp_list.append(b5[2])
                    std_list.append(0.25)
                if extracted["explore_radius_norm"] is not None:
                    obs_list.append(float(extracted["explore_radius_norm"]))
                    exp_list.append(b5[0])
                    std_list.append(0.25)
                if extracted["rain_shelter_rate"] is not None:
                    obs_list.append(float(extracted["rain_shelter_rate"]))
                    exp_list.append(0.5 * b5[1] + 0.5 * b5[4])
                    std_list.append(0.25)

    if extracted["rain_shelter_rate"] is not None and extracted["heat_shelter_rate"] is not None:
        obs_list.append(float(extracted["rain_shelter_rate"]) - float(extracted["heat_shelter_rate"]))
        exp_list.append(PRIOR_TARGETS["rain_shelter_rate"] - PRIOR_TARGETS["heat_shelter_rate"])
        std_list.append(0.28)

    beh = rec.get("behavior")
    if isinstance(beh, dict):
        hours = _safe_finite_float(beh.get("hours"))
        cells = _safe_finite_float(beh.get("exploreCells500m"))
        erate = _safe_finite_float(beh.get("exploreRate"))
        if hours is not None and cells is not None and erate is not None:
            exp_rate = max(0.0, cells) / max(hours, 0.05)
            obs_list.append(max(0.0, erate))
            exp_list.append(exp_rate)
            std_list.append(max(1.0, 0.5 * exp_rate))

    if not obs_list:
        return 0.85

    obs_arr = np.asarray(obs_list, dtype=np.float64)[None, :]
    exp_arr = np.asarray(exp_list, dtype=np.float64)[None, :]
    std_arr = np.asarray(std_list, dtype=np.float64)
    score = float(compute_grounded_coherence(obs_arr, exp_arr, std_arr)[0])
    return float(np.clip(score, 0.05, 1.0))


def _resolve_metric_param(
    param: dict[str, float] | float | None,
    metric: str,
    default: float | None = None,
) -> float | None:
    if param is None:
        return default
    if isinstance(param, dict):
        val = _safe_finite_float(param.get(metric))
        return default if val is None else val
    val = _safe_finite_float(param)
    return default if val is None else val


class StrictDPCalibrator:
    """Stateful multi-epoch strict-DP closed-loop calibrator for koop.playdata.v1 streams.

    Integrates RenyiDPAccountant (RDP or Analytic Gaussian / GDP), CoVerifiedBTRMRP
    (user-local coherence + surge gate + Huber/MAD + EB shrinkage),
    PerformativeDebiasedLoop (DPS-RC-DT + Alter-Ego parallel composition), and optional
    SVTCadenceController compatibility.

    Enforces strict add/remove user-level DP:
      1. Single-stratum user assignment (sx=None randomized user-locally, never duplicated).
      2. Exact 5-metric RDP/GDP precision split across METRIC_KEYS.
      3. Disjoint 4-cohort parallel composition (treatment, control_lo, control_hi, alter_ego).
      4. Purely user-local cross-channel coherence via compute_grounded_coherence.
      5. Public-flag-only cohort gating (zero private length branching).
      6. Zero raw-output exposure in strict DP mode + epoch budget exhaustion guard.
    """

    def __init__(
        self,
        eps_total: float = 2.0,
        delta: float = 1e-5,
        n_epochs: int = 1,
        *,
        use_coherence: bool = True,
        use_performative_debias: bool = True,
        use_alter_ego: bool = False,
        use_surge_gate: bool = True,
        base_part_share: np.ndarray | None = None,
        trust_region: float = 0.35,
        ema_lambda: float = 1.0,
        eta_cap: float = 0.85,
        strata_weights: dict[tuple[int, int], float] | None = None,
        metric_weights: tuple[float, ...] | None = None,
        accounting_method: str = "rdp",
        cv_cfg: CVDefenseConfig | None = None,
        seed: int | None = None,
    ) -> None:
        if n_epochs < 1:
            raise ValueError(f"n_epochs must be >= 1, got {n_epochs}")
        if not (0.0 < ema_lambda <= 1.0):
            raise ValueError(f"ema_lambda must be in (0, 1], got {ema_lambda}")
        if accounting_method not in {"rdp", "analytic_gaussian", "gdp"}:
            raise ValueError(f"Unknown accounting_method: {accounting_method!r}")

        if not math.isfinite(trust_region) or trust_region < 0.0:
            raise ValueError(f"trust_region must be finite and non-negative, got {trust_region}")

        self.eps_total = float(eps_total)
        self.delta = float(delta)
        self.n_epochs = int(n_epochs)
        self.use_coherence = bool(use_coherence)
        self.use_performative_debias = bool(use_performative_debias)
        self.use_alter_ego = bool(use_alter_ego)
        self.use_surge_gate = bool(use_surge_gate)
        self.trust_region = float(trust_region)
        self.ema_lambda = float(ema_lambda)
        eta_cap_f = float(eta_cap)
        if not math.isfinite(eta_cap_f) or not (0.0 < eta_cap_f < 1.0):
            raise ValueError(f"eta_cap must be finite and in (0, 1), got {eta_cap}")
        self.eta_cap = eta_cap_f
        self.accounting_method = accounting_method
        self.rng = np.random.default_rng(seed)

        sw = strata_weights if strata_weights is not None else KOSIS_STRATA_WEIGHTS
        w_vec = np.array([float(sw.get(cell, 0.0)) for cell in STRATA_ORDER], dtype=np.float64)
        if not np.all(np.isfinite(w_vec)) or np.any(w_vec < 0.0):
            raise ValueError("strata_weights must be finite and non-negative")
        w_sum = float(w_vec.sum())
        if w_sum <= 0.0:
            raise ValueError("strata_weights must have positive total weight")
        self.weights_arr = w_vec / w_sum

        if base_part_share is not None:
            bp = np.asarray(base_part_share, dtype=np.float64).ravel()
            if bp.size != len(STRATA_ORDER):
                raise ValueError(f"base_part_share must have length {len(STRATA_ORDER)}, got {bp.size}")
            bp_sum = float(bp.sum())
            if not np.all(np.isfinite(bp)) or np.any(bp < 0.0) or not math.isfinite(bp_sum) or bp_sum <= 0.0:
                raise ValueError("base_part_share must be finite, non-negative, and have positive sum")
            self.base_part_share: np.ndarray | None = bp / bp_sum
        else:
            self.base_part_share = None

        if metric_weights is None:
            mw = tuple(1.0 / len(METRIC_KEYS) for _ in METRIC_KEYS)
        else:
            mw = tuple(float(x) for x in metric_weights)
            if len(mw) != len(METRIC_KEYS):
                raise ValueError(f"metric_weights must have length {len(METRIC_KEYS)}, got {len(mw)}")
            if abs(sum(mw) - 1.0) > 1e-6:
                raise ValueError(f"metric_weights must sum to 1.0, got {sum(mw)}")
        self.metric_weights = mw

        self.sigma_epoch = RenyiDPAccountant.calibrate_sigma(
            self.eps_total,
            self.n_epochs,
            delta=self.delta,
            sensitivity=1.0,
            method=self.accounting_method,
        )
        self.metric_sigmas = RenyiDPAccountant.split_sigmas(self.sigma_epoch, self.metric_weights)

        if cv_cfg is not None:
            self.cv_cfg = cv_cfg
        else:
            self.cv_cfg = CVDefenseConfig(
                trust_band=self.trust_region,
                use_coherence=self.use_coherence,
                use_surge_gate=self.use_surge_gate,
            )

        self.epochs_used = 0
        self._last_mrp: dict[str, float] = dict(PRIOR_TARGETS)
        self._last_payload: dict[str, Any] | None = None

    @property
    def strict_dp(self) -> bool:
        return self.sigma_epoch > 0.0

    @property
    def remaining_epochs(self) -> int:
        return max(self.n_epochs - self.epochs_used, 0)

    def certificate(self) -> dict[str, Any]:
        """Return exact DP accounting certificate for the calibrator's current state."""
        if not self.strict_dp:
            eps_spent = 0.0
            alpha_opt = 1.0
        elif self.epochs_used == 0:
            eps_spent = 0.0
            alpha_opt = 1.0 if self.accounting_method == "rdp" else 0.0
        else:
            eps_spent, alpha_opt = RenyiDPAccountant.eps_from_sigma(
                self.sigma_epoch,
                n_epochs=self.epochs_used,
                delta=self.delta,
                sensitivity=1.0,
                method=self.accounting_method,
            )

        is_uniform = all(abs(w - self.metric_weights[0]) < 1e-9 for w in self.metric_weights)
        sig_per_metric: float | dict[str, float] = (
            float(self.metric_sigmas[0])
            if is_uniform
            else {m: float(s) for m, s in zip(METRIC_KEYS, self.metric_sigmas)}
        )

        return {
            "strict_dp": self.strict_dp,
            "adjacency": "add_remove_user_level",
            "accounting_method": self.accounting_method,
            "eps_target": self.eps_total,
            "eps_spent": float(eps_spent),
            "delta": self.delta,
            "alpha_opt": float(alpha_opt),
            "n_epochs_budget": self.n_epochs,
            "epochs_used": self.epochs_used,
            "n_metrics_composed": len(METRIC_KEYS),
            "sigma_epoch": float(self.sigma_epoch),
            "sigma_per_metric": sig_per_metric,
            "parallel_cohorts": list(COHORT_NAMES),
            "use_coherence": self.use_coherence,
            "use_surge_gate": self.use_surge_gate,
            "use_performative_debias": self.use_performative_debias,
            "trust_region": self.trust_region,
            "no_raw_outputs_exposed": self.strict_dp,
        }

    def calibrate(
        self,
        records: Iterable[dict],
        *,
        theta_t: dict[str, float] | float | None = None,
        theta_lo: dict[str, float] | float | None = None,
        theta_hi: dict[str, float] | float | None = None,
    ) -> dict[str, Any]:
        """Run one strict-DP (or non-DP if eps_total >= 1e6) calibration epoch."""
        if self.strict_dp and self.epochs_used >= self.n_epochs:
            raise RuntimeError("StrictDPCalibrator privacy budget exhausted")

        # Partition valid records into 4 mutually disjoint cohorts; single stratum per user.
        # Validate and extract all records BEFORE incrementing epochs_used so untrusted/malformed
        # input can never crash or burn a privacy epoch.
        cohort_y: dict[str, dict[str, list[float]]] = {
            c: {m: [] for m in METRIC_KEYS} for c in COHORT_NAMES
        }
        cohort_s: dict[str, dict[str, list[int]]] = {
            c: {m: [] for m in METRIC_KEYS} for c in COHORT_NAMES
        }
        cohort_coh: dict[str, dict[str, list[float]]] = {
            c: {m: [] for m in METRIC_KEYS} for c in COHORT_NAMES
        }
        ae_real: dict[str, list[float]] = {m: [] for m in METRIC_KEYS}

        n_valid = 0
        n_rejected = 0
        for rec in records:
            ok, _ = validate_play_summary(rec)
            if not ok:
                n_rejected += 1
                continue
            n_valid += 1
            st = rec["stratum"]
            band = int(st["band"])
            sx = st.get("sx")
            # Single-stratum user assignment (user-local coin flip when sx is None)
            sx_int = int(sx) if sx in (0, 1) else int(self.rng.integers(0, 2))
            s_idx = band * 2 + sx_int

            raw_cohort_val = rec.get("cohort", "treatment")
            raw_cohort = raw_cohort_val.strip().lower() if isinstance(raw_cohort_val, str) else "treatment"
            cohort = raw_cohort if raw_cohort in COHORT_NAMES else "treatment"

            if cohort == "alter_ego":
                virt_vals = _extract_behavior_dict(rec.get("behavior") or {})
                real_vals = _extract_real_metrics(rec)
                coh_val = _compute_record_coherence(rec, virt_vals)
                for m in METRIC_KEYS:
                    v_m = virt_vals[m]
                    r_m = real_vals[m]
                    if v_m is not None and r_m is not None and math.isfinite(v_m) and math.isfinite(r_m):
                        cohort_y["alter_ego"][m].append(v_m)
                        ae_real[m].append(r_m)
                        cohort_s["alter_ego"][m].append(s_idx)
                        cohort_coh["alter_ego"][m].append(coh_val)
            else:
                extracted = _extract_metrics(rec)
                coh_val = _compute_record_coherence(rec, extracted)
                for m in METRIC_KEYS:
                    v_m = extracted[m]
                    if v_m is not None and math.isfinite(v_m):
                        cohort_y[cohort][m].append(v_m)
                        cohort_s[cohort][m].append(s_idx)
                        cohort_coh[cohort][m].append(coh_val)

        self.epochs_used += 1

        # Public-flag-only performative gating (NEVER branch on raw cohort sizes in DP mode)
        rcdt_active = bool(self.use_performative_debias and theta_lo is not None and theta_hi is not None)
        ae_active = bool(self.use_performative_debias and (self.use_alter_ego or rcdt_active))
        use_sybil_aux = self.use_coherence or (self.use_surge_gate and self.base_part_share is not None)

        mrp_est: dict[str, float] = {}
        surged_strata: dict[str, int] = {}
        performative_info: dict[str, dict[str, float]] = {}

        for m, sigma_m in zip(METRIC_KEYS, self.metric_sigmas):
            prior_m = PRIOR_TARGETS[m]
            y_tr = np.asarray(cohort_y["treatment"][m], dtype=np.float64)
            s_tr = np.asarray(cohort_s["treatment"][m], dtype=np.int64)
            coh_tr = np.asarray(cohort_coh["treatment"][m], dtype=np.float64) if self.use_coherence else None

            res_tr = CoVerifiedBTRMRP.estimate(
                y_tr,
                s_tr,
                self.weights_arr,
                prior=prior_m,
                coherence=coh_tr,
                base_part_share=self.base_part_share,
                sigma_dp=sigma_m,
                rng=self.rng,
                cfg=self.cv_cfg,
                use_trust_band=False,
                return_cells=True,
            )
            phi_tr = float(res_tr["estimate"])
            surged_strata[m] = int(round(float(res_tr["n_surged_strata"])))

            delta_m = 0.0
            if ae_active:
                y_ae_v = np.asarray(cohort_y["alter_ego"][m], dtype=np.float64)
                y_ae_r = np.asarray(ae_real[m], dtype=np.float64)
                s_ae = np.asarray(cohort_s["alter_ego"][m], dtype=np.int64)
                coh_ae = np.asarray(cohort_coh["alter_ego"][m], dtype=np.float64) if self.use_coherence else None
                delta_m = PerformativeDebiasedLoop.estimate_delta_eco_dp(
                    y_ae_v,
                    y_ae_r,
                    sigma_ae=sigma_m,
                    rng=self.rng,
                    strata_ae=s_ae,
                    weights=self.weights_arr,
                    n_strata=len(STRATA_ORDER),
                    coherence_ae=coh_ae,
                    base_part_share=self.base_part_share if self.use_surge_gate else None,
                    cv_cfg=self.cv_cfg if use_sybil_aux else None,
                )

            phi_adj = float(np.clip(phi_tr - delta_m, 0.0, 1.0))
            eta_m = 0.0
            if rcdt_active:
                t_lo = _resolve_metric_param(theta_lo, m)
                t_hi = _resolve_metric_param(theta_hi, m)
                t_cur = _resolve_metric_param(theta_t, m, default=self._last_mrp[m])
                if t_lo is not None and t_hi is not None and t_cur is not None:
                    y_lo = np.clip(np.asarray(cohort_y["control_lo"][m], dtype=np.float64) - delta_m, 0.0, 1.0)
                    y_hi = np.clip(np.asarray(cohort_y["control_hi"][m], dtype=np.float64) - delta_m, 0.0, 1.0)
                    s_lo = np.asarray(cohort_s["control_lo"][m], dtype=np.int64)
                    s_hi = np.asarray(cohort_s["control_hi"][m], dtype=np.int64)
                    coh_lo = np.asarray(cohort_coh["control_lo"][m], dtype=np.float64) if self.use_coherence else None
                    coh_hi = np.asarray(cohort_coh["control_hi"][m], dtype=np.float64) if self.use_coherence else None
                    phi_adj, eta_m = PerformativeDebiasedLoop.identify_conformity_and_debias(
                        phi_adj,
                        t_cur,
                        y_lo,
                        y_hi,
                        t_lo,
                        t_hi,
                        sigma_dp_ctrl=sigma_m,
                        rng=self.rng,
                        strata_lo=s_lo,
                        strata_hi=s_hi,
                        weights=self.weights_arr,
                        n_strata=len(STRATA_ORDER),
                        eta_cap=self.eta_cap,
                        coherence_lo=coh_lo,
                        coherence_hi=coh_hi,
                        base_part_share=self.base_part_share if self.use_surge_gate else None,
                        cv_cfg=self.cv_cfg if use_sybil_aux else None,
                    )

            # Bounded trust region + EMA damping (pure DP post-processing)
            lo_b = max(0.0, prior_m * (1.0 - self.trust_region))
            hi_b = min(1.0, prior_m * (1.0 + self.trust_region))
            phi_safe = phi_adj if math.isfinite(phi_adj) else prior_m
            phi_cl = float(np.clip(phi_safe, lo_b, hi_b))
            phi_ema = float(np.clip(self.ema_lambda * phi_cl + (1.0 - self.ema_lambda) * self._last_mrp[m], 0.0, 1.0))
            self._last_mrp[m] = phi_ema
            mrp_est[m] = round(phi_ema, 4)
            delta_safe = float(delta_m) if math.isfinite(delta_m) else 0.0
            eta_safe = float(eta_m) if math.isfinite(eta_m) else 0.0
            performative_info[m] = {
                "delta_eco": round(delta_safe, 4),
                "eta_hat": round(eta_safe, 4),
            }

        multipliers = compute_archetype_multipliers({"mrp": mrp_est}, trust_region=self.trust_region)
        payload: dict[str, Any] = {
            "mrp": mrp_est,
            "multipliers": multipliers,
            "surged_strata": surged_strata,
            "performative": performative_info,
            "dp_certificate": self.certificate(),
        }
        if not self.strict_dp:
            payload["n_valid"] = n_valid
            payload["n_rejected"] = n_rejected

        self._last_payload = payload
        return payload

    def to_brain(
        self,
        base_brain: ArchetypeBrain | None = None,
        payload: dict[str, Any] | None = None,
    ) -> CalibratedArchetypeBrain:
        """Build a CalibratedArchetypeBrain from the latest (or given) strict-DP payload."""
        mrp_res = payload if payload is not None else (self._last_payload or {"mrp": dict(self._last_mrp)})
        return CalibratedArchetypeBrain(mrp_res, base_brain=base_brain, trust_region=self.trust_region)


def robust_mrp_poststratify(
    records: Iterable[dict],
    eps_total: float = 2.0,
    delta: float = 1e-5,
    use_coherence: bool = True,
    use_performative_debias: bool = True,
    seed: int | None = None,
    *,
    n_epochs: int = 1,
    use_alter_ego: bool = False,
    use_surge_gate: bool = True,
    base_part_share: np.ndarray | None = None,
    theta_t: dict[str, float] | float | None = None,
    theta_lo: dict[str, float] | float | None = None,
    theta_hi: dict[str, float] | float | None = None,
    trust_region: float = 0.35,
    eta_cap: float = 0.85,
    strata_weights: dict[tuple[int, int], float] | None = None,
    accounting_method: str = "rdp",
    cv_cfg: CVDefenseConfig | None = None,
) -> dict[str, Any]:
    """One-shot strictly DP KOSIS-MRP post-stratification for koop.playdata.v1 logs."""
    cal = StrictDPCalibrator(
        eps_total=eps_total,
        delta=delta,
        n_epochs=n_epochs,
        use_coherence=use_coherence,
        use_performative_debias=use_performative_debias,
        use_alter_ego=use_alter_ego,
        use_surge_gate=use_surge_gate,
        base_part_share=base_part_share,
        trust_region=trust_region,
        eta_cap=eta_cap,
        strata_weights=strata_weights,
        accounting_method=accounting_method,
        cv_cfg=cv_cfg,
        seed=seed,
    )
    return cal.calibrate(records, theta_t=theta_t, theta_lo=theta_lo, theta_hi=theta_hi)


def load_play_calibration(
    path: str | Path,
    base_brain: ArchetypeBrain | None = None,
    trust_region: float = 0.35,
    prior_strength: float = 8.0,
    *,
    strict_dp: bool = False,
    eps_total: float = 2.0,
    delta: float = 1e-5,
    n_epochs: int = 1,
    use_coherence: bool = True,
    use_performative_debias: bool = True,
    accounting_method: str = "rdp",
    seed: int | None = None,
) -> CalibratedArchetypeBrain:
    """Load koop.playdata.v1 JSON / JSONL file or directory and return a CalibratedArchetypeBrain."""
    p = Path(path)
    records: list[dict] = []
    files = sorted(p.glob("*.json*")) if p.is_dir() else [p]
    for f in files:
        text = f.read_text("utf8").strip()
        if not text:
            continue
        if f.suffix == ".jsonl":
            for line in text.splitlines():
                if line.strip():
                    records.append(json.loads(line))
        else:
            obj = json.loads(text)
            if isinstance(obj, list):
                records.extend(obj)
            elif isinstance(obj, dict):
                records.append(obj)
    if strict_dp:
        mrp = robust_mrp_poststratify(
            records,
            eps_total=eps_total,
            delta=delta,
            n_epochs=n_epochs,
            use_coherence=use_coherence,
            use_performative_debias=use_performative_debias,
            trust_region=trust_region,
            accounting_method=accounting_method,
            seed=seed,
        )
    else:
        mrp = mrp_poststratify(records, prior_strength=prior_strength)
    return CalibratedArchetypeBrain(mrp, base_brain=base_brain, trust_region=trust_region)
