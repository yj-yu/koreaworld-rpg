"""Shared helpers, contract loaders, fixtures, and parsers for Paper 4 E2E tests.

All contract lookups are lazy and produce structured unittest FAIL diagnostics
rather than unhandled ImportError, AttributeError, or TypeError harness errors.
"""

from __future__ import annotations

import ast
import hashlib
import importlib
import inspect
import json
import math
import re
import sys
from pathlib import Path
from typing import Any, Callable

import numpy as np

# ---------------------------------------------------------------------------
# Canonical repository paths
# ---------------------------------------------------------------------------
_THIS_DIR = Path(__file__).resolve().parent
REPO_ROOT = _THIS_DIR.parents[3]
RESEARCH_DIR = REPO_ROOT / "research"
NATIONSIM_DIR = RESEARCH_DIR / "nationsim"
PAPER4_DIR = REPO_ROOT / "paper" / "spinoffs" / "sim2real2sim_theory"
FIGURES_DIR = PAPER4_DIR / "figures"
DATA_PERSONAS_10PCT = REPO_ROOT / "data" / "ko-personas-10pct"
DATA_SOCIAL_DIR = REPO_ROOT / "data" / "social"

SIM2REAL_MOD_PATH = NATIONSIM_DIR / "sim2real2sim_robust.py"
PLAY_CAL_MOD_PATH = NATIONSIM_DIR / "play_calibration.py"
UNIT_TEST_PATH = NATIONSIM_DIR / "tests" / "test_sim2real2sim_robust.py"
EXP_SCRIPT_PATH = PAPER4_DIR / "run_sim2real2sim_experiments.py"
RESULTS_JSON_PATH = PAPER4_DIR / "sim2real2sim_theory_results.json"
FIG_SCRIPT_PATH = PAPER4_DIR / "gen_paper4_figures.py"
MAIN_TEX_PATH = PAPER4_DIR / "main.tex"
REFS_BIB_PATH = PAPER4_DIR / "references.bib"
MAIN_LOG_PATH = PAPER4_DIR / "main.log"
MAIN_BLG_PATH = PAPER4_DIR / "main.blg"
PAPER_PDF_PATH = PAPER4_DIR / "KO-OP_Paper4_Sim2Real2Sim_2026.pdf"
OVERLEAF_ZIP_PATH = PAPER4_DIR / "KO-OP_Paper4_Sim2Real2Sim_Overleaf.zip"
TEST_INFRA_PATH = REPO_ROOT / "TEST_INFRA.md"
TEST_READY_PATH = REPO_ROOT / "TEST_READY.md"

# ---------------------------------------------------------------------------
# Hygiene & SNUPI Lab Tech Indigo constants
# ---------------------------------------------------------------------------
MIDDLE_DOT_CHAR = chr(0x00B7)
MIDDLE_DOT_UTF8 = b"\xc2\xb7"

SNUPI_PRIMARY_INDIGO = "#5B6CFF"
SNUPI_LIGHT_INDIGO = "#8E97FF"
SNUPI_VIOLET = "#A855F7"
SNUPI_DEEP_INDIGO = "#2F46D9"
SNUPI_SLATE_GRAY = "#667085"
SNUPI_WHITE = "#FFFFFF"
SNUPI_GRID_GRAY = "#E7EAF4"
SNUPI_INK_DARK = "#232833"
SNUPI_TABLE_HEADER_BG = "#F2F4FF"
SNUPI_COMPLEMENT_YELLOW = "#FFEE5B"

SNUPI_CORE_PALETTE = (
    SNUPI_PRIMARY_INDIGO,
    SNUPI_LIGHT_INDIGO,
    SNUPI_VIOLET,
    SNUPI_DEEP_INDIGO,
    SNUPI_SLATE_GRAY,
    SNUPI_WHITE,
    SNUPI_GRID_GRAY,
    SNUPI_INK_DARK,
)

BANNED_RAINBOW_CMAPS = (
    "RdYlGn_r",
    "RdYlGn",
    "jet",
    "rainbow",
    "hsv",
    "gist_rainbow",
    "Spectral",
    "turbo",
)

BANNED_TRAFFIC_LIGHT_HEX = (
    "#1e8449",
    "#c0392b",
    "#e67e22",
    "#2980b9",
)

CANONICAL_EXP_KEYS = (
    "exp_s1_performative",
    "exp_s2_cadence",
    "exp_s3_sybil",
    "exp_s4_hierarchy",
    "exp_s5_multivariate",
    "exp_s6_atlas_funnel",
    "exp_s7_multidomain_engine",
)

LEGACY_EXP_KEY_FALLBACKS = {
    "exp_s1_performative": ("exp_s1_performative",),
    "exp_s2_cadence": ("exp_s2_cadence", "exp_s2_rdp_cadence"),
    "exp_s3_sybil": ("exp_s3_sybil", "exp_s3_whitebox_sybil"),
    "exp_s4_hierarchy": ("exp_s4_hierarchy", "exp_s4_ap_mrp"),
    "exp_s5_multivariate": ("exp_s5_multivariate", "exp_s5_multivariate_w2"),
    "exp_s6_atlas_funnel": ("exp_s6_atlas_funnel", "exp_s6_phase_atlas"),
    "exp_s7_multidomain_engine": ("exp_s7_multidomain_engine",),
}

DOMAIN_KEYWORD_GROUPS = {
    "mobility_weather": ("mobility", "weather", "shelter", "commute"),
    "macro": ("macro", "mpc", "price", "economy", "elasticity"),
    "epidemiology": ("epidemi", "isolat", "vaccin", "health"),
    "energy_ev": ("energy", "ev", "burden", "electric"),
}


# ---------------------------------------------------------------------------
# Test metadata decorator
# ---------------------------------------------------------------------------
def e2e_meta(tier: int, features: tuple[str, ...] | list[str]) -> Callable:
    """Attach tier and feature IDs to a unittest method for runner reporting."""
    feat_tuple = tuple(features)

    def _wrap(fn: Callable) -> Callable:
        setattr(fn, "_e2e_tier", int(tier))
        setattr(fn, "_e2e_features", feat_tuple)
        return fn

    return _wrap


# ---------------------------------------------------------------------------
# Lazy contract resolution helpers
# ---------------------------------------------------------------------------
def ensure_research_on_path() -> None:
    """Ensure REPO_ROOT / 'research' is at the front of sys.path."""
    rstr = str(RESEARCH_DIR)
    if rstr not in sys.path:
        sys.path.insert(0, rstr)


def fail_contract(test_case: Any, kind: str, feature_id: str, msg: str) -> None:
    """Emit a crisp, structured unittest failure diagnostic."""
    test_case.fail(f"[{kind}][{feature_id}] {msg}")


def load_module_or_fail(test_case: Any, module_name: str, feature_id: str) -> Any:
    """Import a target module lazily; fail cleanly instead of raising ImportError."""
    ensure_research_on_path()
    try:
        return importlib.import_module(module_name)
    except Exception as exc:  # pragma: no cover - defensive contract failure
        fail_contract(
            test_case,
            "IMPORT",
            feature_id,
            f"Failed to import module '{module_name}': {type(exc).__name__}: {exc}",
        )


def require_attr(
    test_case: Any,
    obj: Any,
    attr_name: str,
    feature_id: str,
    hint: str = "",
) -> Any:
    """Resolve an attribute lazily; fail cleanly if missing."""
    if not hasattr(obj, attr_name):
        owner = getattr(obj, "__name__", type(obj).__name__)
        suffix = f" ({hint})" if hint else ""
        fail_contract(
            test_case,
            "CONTRACT",
            feature_id,
            f"Missing required symbol '{owner}.{attr_name}'{suffix}.",
        )
    return getattr(obj, attr_name)


def require_param(
    test_case: Any,
    callable_obj: Callable,
    param_name: str,
    feature_id: str,
    hint: str = "",
) -> inspect.Parameter:
    """Assert a public callable exposes a required parameter name."""
    try:
        sig = inspect.signature(callable_obj)
    except (TypeError, ValueError) as exc:
        fail_contract(
            test_case,
            "CONTRACT",
            feature_id,
            f"Could not inspect signature of '{callable_obj}': {exc}",
        )
    if param_name not in sig.parameters:
        cname = getattr(callable_obj, "__qualname__", repr(callable_obj))
        suffix = f" ({hint})" if hint else ""
        fail_contract(
            test_case,
            "CONTRACT",
            feature_id,
            f"Callable '{cname}' missing required parameter '{param_name}'{suffix}. "
            f"Found parameters: {list(sig.parameters.keys())}",
        )
    return sig.parameters[param_name]


# ---------------------------------------------------------------------------
# Backward-compatible invocation & return extractors
# ---------------------------------------------------------------------------
_DEFAULT_PARAM_ALIASES: dict[str, tuple[str, ...]] = {
    "prior_mean": ("prior_mean", "prior"),
    "prior": ("prior", "prior_mean"),
    "p0_gamer": ("p0_gamer", "base_part_share"),
    "base_part_share": ("base_part_share", "p0_gamer"),
    "s1": ("s1", "s_l1"),
    "s2": ("s2", "s_l2"),
    "s3": ("s3", "s_l3"),
    "w1": ("w1", "w_l1"),
    "w2": ("w2", "w_l2"),
    "w3": ("w3", "w_l3"),
    "p21": ("p21", "parent_l2_to_l1"),
    "p32": ("p32", "parent_l3_to_l2"),
}


def call_with_mapped_kwargs(
    callable_obj: Callable,
    kwargs: dict[str, Any],
    aliases: dict[str, tuple[str, ...]] | None = None,
) -> Any:
    """Invoke callable_obj mapping canonical/legacy parameter names cleanly."""
    sig = inspect.signature(callable_obj)
    params = sig.parameters
    has_var_kw = any(p.kind == inspect.Parameter.VAR_KEYWORD for p in params.values())
    merged_aliases = dict(_DEFAULT_PARAM_ALIASES)
    if aliases:
        merged_aliases.update(aliases)

    bound: dict[str, Any] = {}
    for key, val in kwargs.items():
        if key in params:
            bound[key] = val
            continue
        mapped = False
        for cand in merged_aliases.get(key, ()):
            if cand in params and cand not in bound:
                bound[cand] = val
                mapped = True
                break
        if not mapped and has_var_kw:
            bound[key] = val
    return callable_obj(**bound)


def extract_eps(res: Any) -> float:
    """Extract scalar epsilon from float, (eps, alpha) tuple, or dict."""
    if isinstance(res, dict):
        for k in ("eps", "epsilon", "eps_total", "value"):
            if k in res:
                return float(res[k])
    if isinstance(res, (tuple, list)) and len(res) >= 1:
        return float(res[0])
    return float(res)


def extract_estimate(res: Any) -> float:
    """Extract scalar point estimate from float, tuple, or dict."""
    if isinstance(res, dict):
        for k in ("estimate", "phi_hat", "est", "mean", "value", "mu", "delta_eco"):
            if k in res:
                return float(res[k])
    if isinstance(res, (tuple, list)) and len(res) >= 1:
        return float(res[0])
    return float(res)


def extract_auto_depth(res: Any) -> tuple[float, str]:
    """Extract (estimate, level_str) from tuple or dict."""
    if isinstance(res, dict):
        est = extract_estimate(res)
        lvl = None
        for k in ("level", "selected_level", "depth", "chosen_level"):
            if k in res:
                lvl = str(res[k])
                break
        return est, (lvl if lvl is not None else "")
    if isinstance(res, (tuple, list)) and len(res) >= 2:
        return float(res[0]), str(res[1])
    return float(res), ""


def extract_debias(res: Any) -> tuple[float, float]:
    """Extract (phi_debiased, eta_hat) from tuple or dict."""
    if isinstance(res, dict):
        phi = None
        eta = None
        for k in ("phi_debiased", "phi_deb", "phi_hat", "debiased", "estimate"):
            if k in res:
                phi = float(res[k])
                break
        for k in ("eta_hat", "eta", "conformity"):
            if k in res:
                eta = float(res[k])
                break
        if phi is None or eta is None:
            raise ValueError(f"Cannot extract (phi_debiased, eta_hat) from keys {list(res.keys())}")
        return phi, eta
    if isinstance(res, (tuple, list)) and len(res) >= 2:
        return float(res[0]), float(res[1])
    raise ValueError(f"Unsupported debias return type: {type(res).__name__}")


def extract_mv(res: Any) -> tuple[np.ndarray, np.ndarray]:
    """Extract (mu, cov) numpy arrays from tuple or dict."""
    if isinstance(res, dict):
        mu = None
        cov = None
        for k in ("mu", "mean", "mu_hat"):
            if k in res:
                mu = np.asarray(res[k], dtype=float)
                break
        for k in ("cov", "covariance", "cov_hat", "sigma"):
            if k in res:
                cov = np.asarray(res[k], dtype=float)
                break
        if mu is None or cov is None:
            raise ValueError(f"Cannot extract (mu, cov) from keys {list(res.keys())}")
        return mu, cov
    if isinstance(res, (tuple, list)) and len(res) >= 2:
        return np.asarray(res[0], dtype=float), np.asarray(res[1], dtype=float)
    raise ValueError(f"Unsupported multivariate return type: {type(res).__name__}")


def extract_allocation_probs(res: Any) -> tuple[float, float, float, float]:
    """Extract (pi_tr, pi_lo, pi_hi, pi_ae) from dict or 4-tuple."""
    if isinstance(res, dict):
        key_sets = (
            ("pi_tr", "pi_lo", "pi_hi", "pi_ae"),
            ("treatment", "ctrl_lo", "ctrl_hi", "alter_ego"),
            ("tr", "lo", "hi", "ae"),
        )
        for ks in key_sets:
            if all(k in res for k in ks):
                return tuple(float(res[k]) for k in ks)  # type: ignore[return-value]
        raise ValueError(f"Cannot extract 4-cohort allocation from keys {list(res.keys())}")
    if isinstance(res, (tuple, list)) and len(res) == 4:
        return tuple(float(x) for x in res)  # type: ignore[return-value]
    raise ValueError(f"Unsupported allocation return type: {type(res).__name__}")


def invoke_svt_step(
    ctrl: Any,
    drift_val: float,
    y: np.ndarray | None = None,
    ref_value: float = 0.45,
    rng: np.random.Generator | None = None,
) -> tuple[bool, Any]:
    """Invoke SVTCadenceController cleanly across check_query(q) or step(y, ref_value) APIs."""
    if hasattr(ctrl, "step") and callable(ctrl.step):
        sig = inspect.signature(ctrl.step)
        pnames = [p for p in sig.parameters if p != "self"]
        if "y" in pnames and "ref_value" in pnames:
            arr = y if y is not None else np.full(400, float(ref_value + drift_val), dtype=float)
            kw: dict[str, Any] = {"y": arr, "ref_value": float(ref_value)}
            if "rng" in pnames and rng is not None:
                kw["rng"] = rng
            out = ctrl.step(**kw)
            trig = bool(out[0] if isinstance(out, tuple) else (out.get("triggered") if isinstance(out, dict) else out))
            return trig, out

    for cname in ("check_query", "check", "query", "observe", "should_update", "check_drift", "step"):
        if hasattr(ctrl, cname) and callable(getattr(ctrl, cname)):
            fn = getattr(ctrl, cname)
            sig = inspect.signature(fn)
            pnames = [p for p in sig.parameters if p != "self"]
            kw2: dict[str, Any] = {}
            if pnames:
                kw2[pnames[0]] = float(drift_val)
            if "rng" in pnames and rng is not None:
                kw2["rng"] = rng
            out = fn(**kw2)
            trig = bool(out[0] if isinstance(out, tuple) else (out.get("triggered") if isinstance(out, dict) else out))
            return trig, out

    raise AttributeError("SVTCadenceController has no recognized public trigger method")


# ---------------------------------------------------------------------------
# Synthetic 3-level hierarchy & koop.playdata.v1 fixtures
# ---------------------------------------------------------------------------
def make_3level_hierarchy(
    n: int = 600,
    seed: int = 42,
    n_l1: int = 4,
    n_l2: int = 8,
    n_l3: int = 16,
    scale: float = 1.0,
    offset: float = 0.0,
    skew: float = 0.65,
) -> dict[str, Any]:
    """Build a deterministic 3-level hierarchical MRP dataset."""
    rng = np.random.default_rng(seed)
    p32 = np.arange(n_l3, dtype=int) // (n_l3 // n_l2)
    p21 = np.arange(n_l2, dtype=int) // (n_l2 // n_l1)

    # Target population weights across L3 (then aggregated to L2, L1)
    raw_w3 = np.linspace(1.0, 2.5, n_l3)
    w3 = raw_w3 / raw_w3.sum()
    w2 = np.bincount(p32, weights=w3, minlength=n_l2)
    w1 = np.bincount(p21, weights=w2, minlength=n_l1)

    # True stratum means with structured variation across hierarchy levels
    base_l1 = np.linspace(0.25, 0.75, n_l1)
    base_l2 = base_l1[p21] + np.linspace(-0.08, 0.08, n_l2)
    base_l3 = np.clip(base_l2[p32] + np.linspace(-0.05, 0.05, n_l3), 0.05, 0.95)
    true_cell_means = offset + scale * base_l3
    true_phi = float(np.dot(w3, true_cell_means))

    # Skewed sampling distribution (e.g. gamer skew favoring lower-index strata)
    sample_logits = np.linspace(skew, -skew, n_l3)
    p_sample = np.exp(sample_logits)
    p_sample /= p_sample.sum()

    s3 = rng.choice(n_l3, size=n, p=p_sample)
    s2 = p32[s3]
    s1 = p21[s2]

    noise_sd = 0.06 * abs(scale)
    y = true_cell_means[s3] + rng.normal(0.0, noise_sd, size=n)
    if scale == 1.0 and offset == 0.0:
        y = np.clip(y, 0.0, 1.0)

    return {
        "y": y.astype(float),
        "s1": s1.astype(int),
        "s2": s2.astype(int),
        "s3": s3.astype(int),
        "w1": w1.astype(float),
        "w2": w2.astype(float),
        "w3": w3.astype(float),
        "p21": p21.astype(int),
        "p32": p32.astype(int),
        "n_l1": n_l1,
        "n_l2": n_l2,
        "n_l3": n_l3,
        "prior_mean": float(offset + 0.5 * scale),
        "true_phi": true_phi,
        "true_cell_means": true_cell_means,
    }


def make_playdata_record(
    band: int = 1,
    sx: int | None = 0,
    rain: float = 0.55,
    heat: float = 0.40,
    social: float = 0.35,
    explore: float = 0.25,
    shop: float = 0.30,
    pii: bool = False,
    spatial_bin_m: int = 500,
    alter_ego: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Construct a koop.playdata.v1 session summary record."""
    rec: dict[str, Any] = {
        "schema": "koop.playdata.v1",
        "privacy": {
            "pii": bool(pii),
            "spatialBinMeters": int(spatial_bin_m),
        },
        "stratum": {
            "band": int(band),
            "sx": sx,
        },
        "behavior": {
            "rainShelterRate": float(rain),
            "heatShelterRate": float(heat),
            "socialRate": float(social),
            "exploreRate": float(explore),
            "shopRate": float(shop),
        },
    }
    if alter_ego is not None:
        rec["alterEgoCorrections"] = alter_ego
    return rec


def make_skewed_playdata_batch(
    n: int = 400,
    seed: int = 2026,
    include_alter_ego: bool = True,
) -> list[dict[str, Any]]:
    """Build a skewed batch of valid koop.playdata.v1 records."""
    rng = np.random.default_rng(seed)
    # Younger bands (0, 1) heavily over-represented like real gamers
    band_probs = np.array([0.38, 0.32, 0.16, 0.09, 0.05])
    rain_by_band = np.array([0.38, 0.46, 0.56, 0.68, 0.78])
    heat_by_band = np.array([0.30, 0.36, 0.44, 0.58, 0.72])
    social_by_band = np.array([0.55, 0.48, 0.40, 0.34, 0.28])
    explore_by_band = np.array([0.45, 0.38, 0.30, 0.22, 0.15])
    shop_by_band = np.array([0.35, 0.42, 0.40, 0.32, 0.25])

    bands = rng.choice(5, size=n, p=band_probs)
    sexes = rng.integers(0, 2, size=n)
    records: list[dict[str, Any]] = []
    for i in range(n):
        b = int(bands[i])
        sx = int(sexes[i])
        rain = float(np.clip(rain_by_band[b] + rng.normal(0.0, 0.07), 0.0, 1.0))
        heat = float(np.clip(heat_by_band[b] + rng.normal(0.0, 0.07), 0.0, 1.0))
        soc = float(np.clip(social_by_band[b] + rng.normal(0.0, 0.07), 0.0, 1.0))
        exp = float(np.clip(explore_by_band[b] + rng.normal(0.0, 0.07), 0.0, 1.0))
        shp = float(np.clip(shop_by_band[b] + rng.normal(0.0, 0.07), 0.0, 1.0))
        ae = None
        if include_alter_ego and (i % 5 == 0):
            ae = {"rainShelterRate": float(np.clip(rain + 0.04, 0.0, 1.0))}
        records.append(
            make_playdata_record(
                band=b,
                sx=sx,
                rain=rain,
                heat=heat,
                social=soc,
                explore=exp,
                shop=shp,
                pii=False,
                spatial_bin_m=500,
                alter_ego=ae,
            )
        )
    return records


# ---------------------------------------------------------------------------
# Resilient JSON inspection helpers
# ---------------------------------------------------------------------------
def load_json_strict_finite(path: Path) -> tuple[Any, list[str]]:
    """Parse JSON while trapping NaN / Infinity / -Infinity numeric literals.

    Legitimate string values like "inf" (e.g. for eps="inf") remain allowed.
    """
    errors: list[str] = []

    def _reject_constant(token: str) -> float:
        errors.append(f"Non-finite JSON numeric constant: {token}")
        return float("nan")

    text = path.read_text(encoding="utf-8")
    data = json.loads(text, parse_constant=_reject_constant)

    def _walk(obj: Any, loc: str) -> None:
        if isinstance(obj, float):
            if not math.isfinite(obj):
                errors.append(f"Non-finite float at {loc}: {obj}")
        elif isinstance(obj, dict):
            for k, v in obj.items():
                _walk(v, f"{loc}.{k}")
        elif isinstance(obj, list):
            for idx, v in enumerate(obj):
                _walk(v, f"{loc}[{idx}]")

    _walk(data, "$")
    return data, errors


def get_exp_section(data: dict[str, Any], canonical_key: str) -> tuple[str | None, Any]:
    """Fetch canonical experiment section or fallback legacy key if present."""
    for k in LEGACY_EXP_KEY_FALLBACKS.get(canonical_key, (canonical_key,)):
        if k in data:
            return k, data[k]
    return None, None


def unwrap_metric(val: Any) -> float | None:
    """Extract a representative float from a scalar, summary dict, or numeric list."""
    if isinstance(val, bool) or val is None:
        return None
    if isinstance(val, (int, float)):
        f = float(val)
        return f if math.isfinite(f) else None
    if isinstance(val, dict):
        for k in ("mean", "median", "value", "val", "mape", "w2", "err", "error", "bias"):
            if k in val:
                got = unwrap_metric(val[k])
                if got is not None:
                    return got
        return None
    if isinstance(val, list) and val:
        nums = [float(x) for x in val if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(float(x))]
        if len(nums) == len(val):
            return float(np.mean(nums))
    return None


DEFAULT_METRIC_EXCLUDE_PATTERN = (
    r"(?:^|_)(?:sd|se|std_dev|std_err|ci|ci95|ci_95|lo|hi|low|high|"
    r"p|pval|p_val|p_value|p_values|wilcoxon_p|perm_p|"
    r"triggers|n_triggers|count|counts|ratio|gain|reduction|speedup|"
    r"budget|seed|seeds)(?:$|_)"
    r"|^std$|_std(?!(?:_mrp|_btr)(?:$|_))(?:$|_)"
)

_SUMMARY_STAT_KEYS = frozenset(
    {
        "mean",
        "median",
        "value",
        "val",
        "mape",
        "w2",
        "err",
        "error",
        "bias",
        "mae",
        "mse",
        "rmse",
        "frob",
        "loss",
        "sd",
        "std",
        "se",
        "ci",
        "ci95",
        "ci_95",
        "lo",
        "hi",
        "low",
        "high",
        "p",
        "pval",
        "p_val",
        "p_value",
        "n",
        "count",
        "triggers",
    }
)


def collect_matching_metrics(
    obj: Any,
    key_pattern: str,
    exclude_pattern: str | None = DEFAULT_METRIC_EXCLUDE_PATTERN,
    path_aware: bool = True,
) -> list[tuple[str, float]]:
    """Recursively collect (json_path, float_value) for keys/paths matching regex.

    By default, dispersion/significance/meta keys (sd, std, se, ci95, p_val,
    triggers, counts, ratios, seeds, etc.) are filtered out via exclude_pattern.
    When path_aware=True, key_pattern is checked against both leaf key and full
    child_path so nested schemas like {"svt_cadence": {"step_shock": {"mape": 0.019}}}
    match cleanly without double-counting summary dicts.
    """
    rx = re.compile(key_pattern, re.IGNORECASE)
    ex_rx = re.compile(exclude_pattern, re.IGNORECASE) if exclude_pattern else None
    found: list[tuple[str, float]] = []

    def _walk(cur: Any, path: str) -> None:
        if isinstance(cur, dict):
            for k, v in cur.items():
                k_str = str(k)
                child_path = f"{path}.{k_str}"
                if ex_rx is not None and ex_rx.search(k_str):
                    continue
                matched = bool(rx.search(k_str)) or (path_aware and bool(rx.search(child_path)))
                if matched:
                    u = unwrap_metric(v)
                    if u is not None:
                        found.append((child_path, u))
                        # Avoid double-counting leaf keys of a pure summary dict
                        if isinstance(v, dict) and all(str(sk).lower() in _SUMMARY_STAT_KEYS for sk in v.keys()):
                            continue
                _walk(v, child_path)
        elif isinstance(cur, list):
            for i, item in enumerate(cur):
                _walk(item, f"{path}[{i}]")

    _walk(obj, "$")
    return found


_METRIC_FAMILY_RX = re.compile(
    r"(?:^|_)(bias|mape|rmse|mse|mae|w2|frob|error|err|loss|regret|gap)(?:$|_)",
    re.IGNORECASE,
)
_METRIC_PCT_RX = re.compile(r"(?:^|_)(?:pct|percent|percentage)(?:$|_)", re.IGNORECASE)


def _metric_family_and_unit(key: str) -> tuple[str | None, bool]:
    """Infer (metric_family, is_pct) from a metric key name for unit-safe pairing."""
    k_low = key.lower()
    is_pct = bool(_METRIC_PCT_RX.search(k_low))
    m = _METRIC_FAMILY_RX.search(k_low)
    family: str | None = None
    if m is not None:
        tok = m.group(1)
        family = "err" if tok == "error" else tok
    return family, is_pct


def extract_paired_regime_comparisons(
    obj: Any,
    proposed_pattern: str,
    baseline_pattern: str,
    exclude_pattern: str | None = DEFAULT_METRIC_EXCLUDE_PATTERN,
) -> list[dict[str, Any]]:
    """Extract paired (proposed vs baseline) comparisons within the same regime/dict.

    Handles both:
      1. Flat per-regime dicts containing both proposed and baseline metric keys
         (e.g. {"regime": "step_shock", "svt_mape": 0.019, "periodic_mape": 0.048}).
      2. Sibling method subtrees sharing regime subkeys
         (e.g. {"svt_cadence": {"step_shock": {"mape": 0.019}},
                "periodic_rdp": {"step_shock": {"mape": 0.048}}}).
    """
    prop_rx = re.compile(proposed_pattern, re.IGNORECASE)
    base_rx = re.compile(baseline_pattern, re.IGNORECASE)
    ex_rx = re.compile(exclude_pattern, re.IGNORECASE) if exclude_pattern else None
    pairs: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str]] = set()

    meta_ctx_keys = {
        "regime",
        "name",
        "scenario",
        "type",
        "drift",
        "shock",
        "d",
        "dim",
        "n",
        "n_obs",
        "eps",
        "epsilon",
        "attack",
        "label",
        "mode",
        "domain",
    }

    def _dict_context(d: dict[str, Any], path: str) -> str:
        parts = [path]
        for mk, mv in d.items():
            mkl = str(mk).lower()
            if mkl in meta_ctx_keys and isinstance(mv, (str, int, float)) and not isinstance(mv, bool):
                parts.append(f"{mkl}={mv}")
        return " ".join(parts)

    def _emit(ctx: str, pk: str, pv: float, bk: str, bv: float) -> None:
        sig = (ctx, pk, bk)
        if sig in seen:
            return
        seen.add(sig)
        pairs.append(
            {
                "context": ctx,
                "proposed_key": pk,
                "proposed_val": float(pv),
                "baseline_key": bk,
                "baseline_val": float(bv),
            }
        )

    def _pair_subtrees(pnode: Any, bnode: Any, ctx_path: str, p_prefix: str, b_prefix: str) -> None:
        pv = unwrap_metric(pnode)
        bv = unwrap_metric(bnode)
        if pv is not None and bv is not None:
            _emit(ctx_path, p_prefix, pv, b_prefix, bv)
            return
        if isinstance(pnode, dict) and isinstance(bnode, dict):
            common = sorted(set(pnode.keys()) & set(bnode.keys()), key=str)
            for rk in common:
                rk_str = str(rk)
                if ex_rx is not None and ex_rx.search(rk_str):
                    continue
                _pair_subtrees(
                    pnode[rk],
                    bnode[rk],
                    f"{ctx_path}.{rk_str}",
                    f"{p_prefix}.{rk_str}",
                    f"{b_prefix}.{rk_str}",
                )
        elif isinstance(pnode, list) and isinstance(bnode, list) and len(pnode) == len(bnode):
            for idx, (pi, bi) in enumerate(zip(pnode, bnode)):
                ctx_i = f"{ctx_path}[{idx}]"
                if isinstance(pi, dict):
                    ctx_i = _dict_context(pi, ctx_i)
                _pair_subtrees(pi, bi, ctx_i, f"{p_prefix}[{idx}]", f"{b_prefix}[{idx}]")

    def _walk(cur: Any, path: str) -> None:
        if isinstance(cur, dict):
            prop_scalars: list[tuple[str, float]] = []
            base_scalars: list[tuple[str, float]] = []
            prop_subtrees: list[tuple[str, Any]] = []
            base_subtrees: list[tuple[str, Any]] = []

            for k, v in cur.items():
                k_str = str(k)
                if ex_rx is not None and ex_rx.search(k_str):
                    continue
                is_prop = bool(prop_rx.search(k_str))
                is_base = (not is_prop) and bool(base_rx.search(k_str))
                u = unwrap_metric(v)
                if u is not None:
                    if is_prop:
                        prop_scalars.append((k_str, u))
                    elif is_base:
                        base_scalars.append((k_str, u))
                elif isinstance(v, (dict, list)):
                    if is_prop:
                        prop_subtrees.append((k_str, v))
                    elif is_base:
                        base_subtrees.append((k_str, v))

            if prop_scalars and base_scalars:
                ctx = _dict_context(cur, path)
                compatible: list[tuple[str, float, str, float]] = []
                for pk, pv in prop_scalars:
                    fam_p, pct_p = _metric_family_and_unit(pk)
                    for bk, bv in base_scalars:
                        fam_b, pct_b = _metric_family_and_unit(bk)
                        if pct_p != pct_b:
                            continue
                        if fam_p is None or fam_b is None or fam_p == fam_b:
                            compatible.append((pk, pv, bk, bv))
                for pk, pv, bk, bv in compatible:
                    _emit(ctx, pk, pv, bk, bv)

            if prop_subtrees and base_subtrees:
                for pk, psub in prop_subtrees:
                    for bk, bsub in base_subtrees:
                        _pair_subtrees(psub, bsub, path, pk, bk)

            for k, v in cur.items():
                k_str = str(k)
                if ex_rx is not None and ex_rx.search(k_str):
                    continue
                if isinstance(v, (dict, list)):
                    _walk(v, f"{path}.{k_str}")
        elif isinstance(cur, list):
            for idx, item in enumerate(cur):
                _walk(item, f"{path}[{idx}]")

    _walk(obj, "$")
    return pairs


def find_subtrees(obj: Any, key_pattern: str) -> list[tuple[str, Any]]:
    """Recursively yield (json_path, subtree) for dict keys matching regex."""
    rx = re.compile(key_pattern, re.IGNORECASE)
    found: list[tuple[str, Any]] = []

    def _walk(cur: Any, path: str) -> None:
        if isinstance(cur, dict):
            for k, v in cur.items():
                child_path = f"{path}.{k}"
                if rx.search(str(k)):
                    found.append((child_path, v))
                _walk(v, child_path)
        elif isinstance(cur, list):
            for i, item in enumerate(cur):
                _walk(item, f"{path}[{i}]")

    _walk(obj, "$")
    return found


# ---------------------------------------------------------------------------
# AST helpers for figure script static checks
# ---------------------------------------------------------------------------
def extract_non_docstring_string_literals(py_source: str) -> list[tuple[int, str]]:
    """Return (lineno, string_value) for all non-docstring string constants."""
    tree = ast.parse(py_source)
    docstring_nodes: set[int] = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            if node.body and isinstance(node.body[0], ast.Expr):
                val = node.body[0].value
                if isinstance(val, ast.Constant) and isinstance(val.value, str):
                    docstring_nodes.add(id(val))

    literals: list[tuple[int, str]] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            if id(node) not in docstring_nodes:
                literals.append((getattr(node, "lineno", 0), node.value))
    return literals


# ---------------------------------------------------------------------------
# LaTeX, BibTeX, and U+00B7 hygiene parsers
# ---------------------------------------------------------------------------
def strip_tex_comments(text: str) -> str:
    """Strip unescaped LaTeX % comments line-by-line while preserving \\%."""
    out_lines: list[str] = []
    for line in text.splitlines():
        i = 0
        n = len(line)
        cut = n
        while i < n:
            if line[i] == "\\":
                i += 2
                continue
            if line[i] == "%":
                cut = i
                break
            i += 1
        out_lines.append(line[:cut])
    return "\n".join(out_lines)


def load_full_tex_source(main_tex: Path) -> str:
    """Read main_tex and recursively expand \\input / \\include with cycle guard."""
    visited: set[Path] = set()
    root_dir = main_tex.resolve().parent

    def _resolve_include(base_dir: Path, target: str) -> Path | None:
        for d in (base_dir, root_dir):
            cand = d / target
            if cand.exists() and cand.is_file():
                return cand
            if not target.endswith(".tex"):
                cand_tex = d / f"{target}.tex"
                if cand_tex.exists() and cand_tex.is_file():
                    return cand_tex
        return None

    def _expand(path: Path) -> str:
        resolved = path.resolve()
        if resolved in visited or not resolved.exists():
            return ""
        visited.add(resolved)
        raw = resolved.read_text(encoding="utf-8", errors="replace")

        def _repl(match: re.Match[str]) -> str:
            target = match.group(2).strip()
            cand = _resolve_include(resolved.parent, target)
            if cand is not None:
                return _expand(cand)
            return match.group(0)

        # Only expand outside comments
        lines: list[str] = []
        inc_rx = re.compile(r"\\(input|include)\{([^}]+)\}")
        for line in raw.splitlines():
            code_part = strip_tex_comments(line)
            if inc_rx.search(code_part):
                lines.append(inc_rx.sub(_repl, code_part))
            else:
                lines.append(line)
        return "\n".join(lines)

    return _expand(main_tex)


def parse_bibtex_entries(bib_text: str) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """Parse BibTeX entries with brace tracking; return (entries, duplicate_keys)."""
    entries: dict[str, dict[str, Any]] = {}
    duplicates: list[str] = []
    n = len(bib_text)
    i = 0

    while i < n:
        at = bib_text.find("@", i)
        if at == -1:
            break
        m = re.match(r"@([A-Za-z]+)\s*([{(])", bib_text[at:])
        if not m:
            i = at + 1
            continue
        etype = m.group(1).lower()
        open_ch = m.group(2)
        close_ch = "}" if open_ch == "{" else ")"
        start_body = at + m.end()

        depth = 1
        j = start_body
        while j < n and depth > 0:
            ch = bib_text[j]
            if ch == open_ch:
                depth += 1
            elif ch == close_ch:
                depth -= 1
            j += 1

        balanced = depth == 0
        body = bib_text[start_body : (j - 1 if balanced else n)]
        raw_entry = bib_text[at:j]
        i = j

        if etype in ("comment", "preamble", "string"):
            continue

        comma = body.find(",")
        if comma == -1:
            continue
        key = body[:comma].strip()
        fields_str = body[comma + 1 :]
        if not key:
            continue

        parsed_fields: dict[str, Any] = {
            "_type": etype,
            "_raw": raw_entry,
            "_balanced": balanced,
        }

        # Parse field = { ... } or "..." or bare token
        pos = 0
        flen = len(fields_str)
        while pos < flen:
            fm = re.search(r"([A-Za-z_][A-Za-z0-9_-]*)\s*=\s*", fields_str[pos:])
            if not fm:
                break
            fname = fm.group(1).lower()
            vstart = pos + fm.end()
            if vstart >= flen:
                break
            c0 = fields_str[vstart]
            if c0 == "{":
                d = 1
                k = vstart + 1
                while k < flen and d > 0:
                    if fields_str[k] == "{":
                        d += 1
                    elif fields_str[k] == "}":
                        d -= 1
                    k += 1
                val = fields_str[vstart + 1 : k - 1].strip()
                pos = k
            elif c0 == '"':
                k = vstart + 1
                while k < flen:
                    if fields_str[k] == '"' and fields_str[k - 1] != "\\":
                        break
                    k += 1
                val = fields_str[vstart + 1 : k].strip()
                pos = k + 1
            else:
                km = re.match(r"([^,\n\r]+)", fields_str[vstart:])
                val = km.group(1).strip() if km else ""
                pos = vstart + (km.end() if km else 1)
            parsed_fields[fname] = val

        if key in entries:
            duplicates.append(key)
        else:
            entries[key] = parsed_fields

    return entries, duplicates


def extract_cited_keys(tex_text: str) -> set[str]:
    """Extract all citation keys referenced in comment-stripped LaTeX source."""
    clean = strip_tex_comments(tex_text)
    cite_rx = re.compile(
        r"\\(?:cite[a-zA-Z*]*|autocite\*?|footcite\*?|textcite\*?|parencite\*?)"
        r"(?:\s*\[[^\]]*\])*\s*\{([^}]+)\}"
    )
    keys: set[str] = set()
    for match in cite_rx.finditer(clean):
        for part in match.group(1).split(","):
            k = part.strip()
            if k:
                keys.add(k)
    return keys


def extract_defined_and_referenced_labels(tex_text: str) -> tuple[list[str], set[str]]:
    """Return (defined_labels_list, referenced_labels_set) from LaTeX source."""
    clean = strip_tex_comments(tex_text)
    defined = [m.group(1).strip() for m in re.finditer(r"\\label\{([^}]+)\}", clean)]
    ref_rx = re.compile(r"\\(?:eq|auto|page|name|v|C|c)?ref\*?\{([^}]+)\}")
    referenced: set[str] = set()
    for m in ref_rx.finditer(clean):
        for part in m.group(1).split(","):
            lbl = part.strip()
            if lbl:
                referenced.add(lbl)
    return defined, referenced


def iter_paper4_hygiene_files() -> list[Path]:
    """Return deterministic sorted list of all Paper 4 source/doc/artifact text files."""
    candidates: set[Path] = set()
    explicit = [
        SIM2REAL_MOD_PATH,
        PLAY_CAL_MOD_PATH,
        UNIT_TEST_PATH,
        TEST_INFRA_PATH,
        TEST_READY_PATH,
    ]
    for p in explicit:
        if p.exists() and p.is_file():
            candidates.add(p)

    # All files in this E2E suite directory
    if _THIS_DIR.exists():
        for p in _THIS_DIR.rglob("*.py"):
            if "__pycache__" not in p.parts:
                candidates.add(p)

    # All text/source files in paper/spinoffs/sim2real2sim_theory/
    allowed_suffixes = {".py", ".tex", ".bib", ".json", ".md", ".txt", ".sty", ".cls"}
    if PAPER4_DIR.exists():
        for p in PAPER4_DIR.rglob("*"):
            if p.is_file() and p.suffix.lower() in allowed_suffixes and "__pycache__" not in p.parts:
                candidates.add(p)

    return sorted(candidates)


def scan_u00b7_in_bytes(
    raw: bytes,
    label: str,
    is_json: bool = False,
    is_tex: bool = False,
) -> list[str]:
    """Scan bytes (and decoded JSON strings / TeX periodcentered) for U+00B7."""
    hits: list[str] = []
    if MIDDLE_DOT_UTF8 in raw:
        for lineno, line_bytes in enumerate(raw.splitlines(), start=1):
            if MIDDLE_DOT_UTF8 in line_bytes:
                hits.append(f"{label}:{lineno}: raw UTF-8 U+00B7 byte sequence found")

    text = raw.decode("utf-8", errors="replace")
    if is_json:
        try:
            parsed = json.loads(text)
        except Exception:
            parsed = None
        if parsed is not None:
            def _walk_json(obj: Any, loc: str) -> None:
                if isinstance(obj, str):
                    if MIDDLE_DOT_CHAR in obj:
                        hits.append(f"{label} ({loc}): decoded JSON string contains U+00B7")
                elif isinstance(obj, dict):
                    for k, v in obj.items():
                        if isinstance(k, str) and MIDDLE_DOT_CHAR in k:
                            hits.append(f"{label} ({loc}): decoded JSON key contains U+00B7")
                        _walk_json(v, f"{loc}.{k}")
                elif isinstance(obj, list):
                    for idx, v in enumerate(obj):
                        _walk_json(v, f"{loc}[{idx}]")

            _walk_json(parsed, "$")

    if is_tex:
        for lineno, line in enumerate(text.splitlines(), start=1):
            if r"\textperiodcentered" in line:
                hits.append(f"{label}:{lineno}: LaTeX \\textperiodcentered macro found")

    return hits


def scan_u00b7_in_file(path: Path) -> list[str]:
    """Scan a single file on disk for U+00B7 violations."""
    raw = path.read_bytes()
    suffix = path.suffix.lower()
    rel = str(path.relative_to(REPO_ROOT)) if REPO_ROOT in path.parents else str(path)
    return scan_u00b7_in_bytes(
        raw,
        label=rel,
        is_json=(suffix == ".json"),
        is_tex=(suffix in {".tex", ".bib", ".sty", ".cls"}),
    )


def sha256_file(path: Path) -> str:
    """Compute lowercase SHA-256 hex digest of a file."""
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def snapshot_dir(root: Path) -> dict[str, tuple[int, int, str]]:
    """Snapshot relative paths -> (size, mtime_ns, sha256) ignoring __pycache__."""
    snap: dict[str, tuple[int, int, str]] = {}
    if not root.exists():
        return snap
    for p in sorted(root.rglob("*")):
        if not p.is_file() or "__pycache__" in p.parts:
            continue
        st = p.stat()
        rel = str(p.relative_to(root))
        snap[rel] = (st.st_size, st.st_mtime_ns, sha256_file(p))
    return snap


# ---------------------------------------------------------------------------
# Feature F18: Authentic SNU PI Lab Human Writing Style & Zero-AI-Voice Helpers
# ---------------------------------------------------------------------------
BANNED_AI_CLICHE_PATTERNS: tuple[tuple[str, str], ...] = (
    ("delve", r"\bdelv(?:e|es|ed|ing)\b"),
    ("tapestry", r"\btapestr(?:y|ies)\b"),
    ("beacon", r"\bbeacon\b"),
    ("testament", r"\btestament\b"),
    ("pivotal", r"\bpivotal\b"),
    ("paramount", r"\bparamount\b"),
    ("groundbreaking", r"\bground[- ]?breaking\b"),
    ("game-changer", r"\bgame[- ]?changer\b"),
    ("game-changing", r"\bgame[- ]?changing\b"),
    ("revolutionize", r"\brevolutioniz(?:e|es|ed|ing)\b"),
    ("unprecedented", r"\bunprecedented\b"),
    ("seamlessly", r"\bseamlessly\b"),
    ("meticulously", r"\bmeticulously\b"),
    ("holistic", r"\bholistic\b"),
    ("ever-evolving", r"\bever[- ]?evolving\b"),
    ("double-edged sword", r"\bdouble[- ]?edged\s+sword\b"),
    ("shed light on", r"\bshed(?:s|ding)?\s+light\s+on\b"),
    ("pave the way", r"\bpav(?:e|es|ed|ing)\s+the\s+way\b"),
    ("it is worth noting", r"\bit\s+is\s+worth\s+noting\b"),
    ("importantly,", r"\bimportantly\s*,"),
    ("notably,", r"\bnotably\s*,"),
    ("remarkably,", r"\bremarkably\s*,"),
    ("crucially,", r"\bcrucially\s*,"),
)

ROBOTIC_SIGNPOST_PATTERNS: tuple[tuple[str, str], ...] = (
    ("In this section, we", r"\bin\s+this\s+section,\s+we\b"),
    (
        "The remainder of this paper is organized as follows",
        r"\bthe\s+remainder\s+of\s+this\s+paper\s+is\s+organized\s+as\s+follows\b",
    ),
)

BREATHLESS_SUPERLATIVE_PATTERNS: tuple[tuple[str, str], ...] = (
    ("vastly", r"\bvastly\b"),
    ("dramatically", r"\bdramatically\b"),
    ("strikingly", r"\bstrikingly\b"),
    ("profoundly", r"\bprofoundly\b"),
    ("fundamentally transforms", r"\bfundamentally\s+transform(?:s|ed|ing)?\b"),
)


def extract_main_body_tex(tex_text: str) -> str:
    """Return comment-stripped document body prior to \\appendix (or full body)."""
    clean = strip_tex_comments(tex_text)
    m_beg = re.search(r"\\begin\{document\}", clean)
    if m_beg:
        clean = clean[m_beg.end() :]
    m_end = re.search(r"\\end\{document\}", clean)
    if m_end:
        clean = clean[: m_end.start()]
    m_app = re.search(r"\\appendix\b", clean)
    if m_app:
        clean = clean[: m_app.start()]
    return clean


XCOLOR_EXPR_PATTERN = re.compile(r"\b[A-Za-z][A-Za-z0-9_-]*!\d+(?:![A-Za-z0-9_-]+)*\b")


def count_prose_exclamation_marks(prose: str) -> int:
    """Count genuine prose exclamation marks after removing residual xcolor mixes."""
    prose_no_xcolor = XCOLOR_EXPR_PATTERN.sub(" ", prose)
    return prose_no_xcolor.count("!")


def _read_balanced_group(text: str, pos: int, open_ch: str, close_ch: str) -> tuple[str, int] | None:
    """Read a balanced delimited group starting at text[pos] == open_ch."""
    n = len(text)
    if pos >= n or text[pos] != open_ch:
        return None
    depth = 1
    i = pos + 1
    while i < n and depth > 0:
        ch = text[i]
        if ch == "\\" and i + 1 < n:
            i += 2
            continue
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
        i += 1
    if depth != 0:
        return None
    return text[pos + 1 : i - 1], i


def _count_tabular_columns(col_spec: str) -> int:
    """Count column specifiers in a LaTeX tabular/tabular*/tabularx column spec."""
    # 1. Expand *{N}{subspec} repeaters iteratively (supporting nested braces)
    spec = col_spec
    for _ in range(10):
        idx = spec.find("*{")
        if idx == -1:
            break
        num_grp = _read_balanced_group(spec, idx + 1, "{", "}")
        if num_grp is None:
            break
        num_str, after_num = num_grp
        while after_num < len(spec) and spec[after_num].isspace():
            after_num += 1
        body_grp = _read_balanced_group(spec, after_num, "{", "}")
        if body_grp is None:
            break
        body_str, after_body = body_grp
        try:
            repeat_n = max(0, int(num_str.strip()))
        except ValueError:
            break
        spec = spec[:idx] + (body_str * repeat_n) + spec[after_body:]

    # 2. Walk spec, stripping @{...}, >{...}, <{...}, !{...} and width/opt args after p/m/b/S
    count = 0
    i = 0
    n = len(spec)
    while i < n:
        ch = spec[i]
        if ch in "@><!":
            j = i + 1
            while j < n and spec[j].isspace():
                j += 1
            grp = _read_balanced_group(spec, j, "{", "}")
            if grp is not None:
                i = grp[1]
                continue
            i += 1
            continue
        if ch in "pmb":
            count += 1
            j = i + 1
            while j < n and spec[j].isspace():
                j += 1
            grp = _read_balanced_group(spec, j, "{", "}")
            if grp is not None:
                i = grp[1]
                continue
            i += 1
            continue
        if ch == "S":
            count += 1
            j = i + 1
            while j < n and spec[j].isspace():
                j += 1
            opt = _read_balanced_group(spec, j, "[", "]")
            if opt is not None:
                i = opt[1]
                continue
            i += 1
            continue
        if ch in "lcrX":
            count += 1
            i += 1
            continue
        if ch == "{":
            grp = _read_balanced_group(spec, i, "{", "}")
            if grp is not None:
                i = grp[1]
                continue
        i += 1
    return count


def parse_latex_tabular_spec_and_body(table_tex: str) -> tuple[int, str] | None:
    """Parse first tabular / tabular* / tabularx inside table_tex -> (col_count, body)."""
    m = re.search(r"\\begin\{(tabular\*?|tabularx)\}", table_tex)
    if not m:
        return None
    env_name = m.group(1)
    pos = m.end()
    n = len(table_tex)

    def _skip_ws(p: int) -> int:
        while p < n and table_tex[p].isspace():
            p += 1
        return p

    pos = _skip_ws(pos)
    # Optional placement argument [t], [b], [c] (before or after width depending on package)
    if pos < n and table_tex[pos] == "[":
        opt = _read_balanced_group(table_tex, pos, "[", "]")
        if opt is not None:
            pos = _skip_ws(opt[1])

    # tabular* and tabularx take a width argument {width} before the column specification
    if env_name in ("tabular*", "tabularx"):
        width_grp = _read_balanced_group(table_tex, pos, "{", "}")
        if width_grp is None:
            return None
        pos = _skip_ws(width_grp[1])
        if pos < n and table_tex[pos] == "[":
            opt = _read_balanced_group(table_tex, pos, "[", "]")
            if opt is not None:
                pos = _skip_ws(opt[1])

    spec_grp = _read_balanced_group(table_tex, pos, "{", "}")
    if spec_grp is None:
        return None
    col_spec, body_start = spec_grp

    end_pat = re.compile(rf"\\end\{{{re.escape(env_name)}\}}")
    end_m = end_pat.search(table_tex, body_start)
    if not end_m:
        return None
    body = table_tex[body_start : end_m.start()]
    return _count_tabular_columns(col_spec), body


def extract_balanced_command_args(tex_text: str, cmd_name: str) -> list[str]:
    """Extract balanced {...} arguments for LaTeX commands like \\caption[...]{...}.

    Tracks bracket depth inside optional [...] arguments so nested brackets such
    as \\caption[Performance on $[0, 1]$]{Full caption} are parsed accurately.
    """
    clean = strip_tex_comments(tex_text)
    pat = re.compile(rf"\\{re.escape(cmd_name)}(?![A-Za-z@])")
    results: list[str] = []
    n = len(clean)
    pos = 0
    while pos < n:
        m = pat.search(clean, pos)
        if not m:
            break
        cur = m.end()
        while cur < n and clean[cur].isspace():
            cur += 1
        # Skip one or more optional [...] arguments with balanced bracket tracking
        while cur < n and clean[cur] == "[":
            opt = _read_balanced_group(clean, cur, "[", "]")
            if opt is None:
                break
            cur = opt[1]
            while cur < n and clean[cur].isspace():
                cur += 1
        if cur < n and clean[cur] == "{":
            grp = _read_balanced_group(clean, cur, "{", "}")
            if grp is not None:
                results.append(grp[0])
                pos = grp[1]
                continue
        pos = m.end()
    return results


def extract_latex_prose(tex_text: str) -> str:
    """Strip comments, math, tables, algorithms, TikZ, and LaTeX command names, keeping prose."""
    text = strip_tex_comments(tex_text)
    m_beg = re.search(r"\\begin\{document\}", text)
    if m_beg:
        text = text[m_beg.end() :]
    m_end = re.search(r"\\end\{document\}", text)
    if m_end:
        text = text[: m_end.start()]

    # Remove non-prose environments completely
    strip_envs = (
        "equation",
        "equation*",
        "align",
        "align*",
        "gather",
        "gather*",
        "multline",
        "multline*",
        "eqnarray",
        "eqnarray*",
        "tabular",
        "tabular*",
        "tabularx",
        "algorithm",
        "algorithm2e",
        "algorithmic",
        "tikzpicture",
        "lstlisting",
        "verbatim",
        "minted",
        "thebibliography",
    )
    for env in strip_envs:
        text = re.sub(
            rf"\\begin\{{{re.escape(env)}\}}.*?\\end\{{{re.escape(env)}\}}",
            " ",
            text,
            flags=re.DOTALL,
        )

    # Remove display math \[...\], $$...$$, and LaTeX inline math \(...\)
    text = re.sub(r"\\\[.*?\\\]", " ", text, flags=re.DOTALL)
    text = re.sub(r"\$\$.*?\$\$", " ", text, flags=re.DOTALL)
    text = re.sub(r"\\\(.*?\\\)", " ", text, flags=re.DOTALL)

    # Remove inline math $...$ (handling \\ before \$ so \\$ starts inline math!)
    out: list[str] = []
    i = 0
    n = len(text)
    in_math = False
    while i < n:
        if text[i] == "\\" and i + 1 < n:
            nxt = text[i + 1]
            if nxt == "\\":
                if not in_math:
                    out.append("\\\\")
                i += 2
                continue
            if nxt == "$":
                if not in_math:
                    out.append("$")
                i += 2
                continue
        if text[i] == "$":
            in_math = not in_math
            out.append(" ")
            i += 1
            continue
        if not in_math:
            out.append(text[i])
        i += 1
    text = "".join(out)

    # Strip \begin{env}[options] (e.g. tcolorbox colback=blue!5) and \end{env} first
    text = re.sub(r"\\begin\{[^}]*\}(?:\s*\[[^\]]*\])?", " ", text)
    text = re.sub(r"\\end\{[^}]*\}", " ", text)
    # Strip \resizebox{width}{!} / \scalebox{factor} sizing tokens so {!} never false-positives
    text = re.sub(r"\\resizebox\*?\s*\{[^}]*\}\s*\{[^}]*\}", " ", text)
    text = re.sub(r"\\scalebox\s*\{[^}]*\}(?:\s*\[[^\]]*\])?", " ", text)
    # Strip \colorlet{name}{color_expr} (two non-prose arguments)
    text = re.sub(r"\\colorlet\s*\{[^}]*\}\s*\{[^}]*\}", " ", text)
    # Strip \fcolorbox[model]{border}{bg} while keeping visible text arg
    text = re.sub(r"\\fcolorbox(?:\s*\[[^\]]*\])?\s*\{[^}]*\}\s*\{[^}]*\}", " ", text)

    # Remove commands whose arguments are metadata/identifiers rather than prose
    drop_arg_cmds = (
        r"cite[a-zA-Z*]*",
        r"autocite\*?",
        r"label",
        r"(?:eq|auto|page|name|v|C|c)?ref\*?",
        r"includegraphics",
        r"bibliography(?:style)?",
        r"definecolor",
        r"color",
        r"rowcolor",
        r"cellcolor",
        r"hspace\*?",
        r"vspace\*?",
        r"url",
    )
    for cmd in drop_arg_cmds:
        text = re.sub(rf"\\(?:{cmd})(?:\s*\[[^\]]*\])*\s*\{{[^}}]*\}}", " ", text)
    # Drop non-prose color/URL first arg of \textcolor, \colorbox, \href while keeping visible text
    text = re.sub(r"\\(?:textcolor|colorbox|href)(?:\s*\[[^\]]*\])?\s*\{[^}]*\}", " ", text)
    # Remove optional bracket arguments directly following LaTeX commands (e.g., [t], [htbp], [width=...])
    text = re.sub(r"(\\[A-Za-z@]+\*?)\s*\[[^\]]*\]", r"\1 ", text)
    # Remove LaTeX control symbols like \!, \,, \;, \%, \\ (must run BEFORE exclamation check!)
    text = re.sub(r"\\[^A-Za-z\s]", " ", text)
    # Remove remaining LaTeX command names (\textbf, \emph, \section, etc.) while keeping their braced text
    text = re.sub(r"\\[A-Za-z@]+\*?", " ", text)
    # Remove braces and collapse whitespace (preserving --- and \u2014!)
    text = text.replace("{", " ").replace("}", " ")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()

