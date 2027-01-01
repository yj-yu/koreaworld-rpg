"""Principled Sim2Real2Sim Closed-Loop Calibration Under Performative Conformity,
Exact Renyi-DP / Analytic Gaussian Budgeting, Event-Triggered SVT Cadence,
Adaptive Hierarchical Stratification, White-Box Sybil Defense & Factor-DP Covariance.

Production reference implementation accompanying Paper 4:
"Closing the Sim2Real2Sim Loop Without Echo Chambers: Performative Ecological
Amplification, Exact Renyi-DP Cadence Budgeting, Adaptive Stratification, and
White-Box Sybil Limits".

All DP-enabled estimators enforce 100% strict end-to-end (eps_total, delta)-DP
under add/remove user-level adjacency via noise-first privatization, exact parallel
and sequential RDP / Analytic Gaussian composition, and pure DP post-processing
(zero unprivatized anchors, zero raw-count early exits, zero sensitivity shortcuts).

Components:
1. RenyiDPAccountant:
   Exact analytic Renyi Differential Privacy (RDP, Mironov 2017) AND exact Analytic
   Gaussian / GDP (Balle & Wang 2018; Dong, Roth, Su 2022) calibration, exact precision
   splitting, unified Theorem 2 cadence T* across contribution models, and EB effective
   mismatch M_eff.
2. SVTCadenceController:
   Event-triggered DP Sparse Vector Technique (AboveThreshold, Lyu-Su-Li 2017) drift
   monitor with exact (eps_total, delta)-DP composition across SVT checks and up to
   c_max full MRP updates.
3. AdaptiveHierarchicalMRP (AP-MRP & Auto-AP-MRP):
   3-level Empirical-Bayes hierarchical tree pooling (Global -> L1 -> L2 -> L3) with
   exact multi-level RDP precision splitting, fixed -0.5 centering variance, optional
   data-adaptive EB variance scaling, and strict add/remove DP auto-depth selection.
4. CoVerifiedBTRMRP (CV-BTR-MRP) & Grounded Coherence + SOTA Baselines:
   Strictly DP-certified multi-signal defense usable across all 4 cohorts (Treatment,
   Control-Lo, Control-Hi, Alter-Ego) with unclipped totals, 1.5*sig_n occupancy gating,
   pure user-local cross-channel coherence (compute_grounded_coherence), and 4 pure-NumPy
   robust/DP baselines (coordinate_median_mrp, geometric_median_mrp,
   iterative_filtering_mrp, dp_huber_mrp).
5. PerformativeDebiasedLoop (DPS-RC-DT + Alter-Ego + Optimal 4-Cohort Split):
   Doubly-post-stratified 4-cohort RC-DT + Alter-Ego removing homogeneous/heterogeneous
   Simpson bias and gamer skew with noise-first strict DP gating, parameterized eta_cap,
   and exact convex KKT minimax-optimal 4-cohort allocation.
6. MultivariateCovarianceMRP & FactorDPMRP:
   Joint behavioral mean and SPD covariance calibration with exact upper-triangular
   sensitivity 0.25*sqrt(d(d+1)/2), true DP-aware Frobenius-optimal Ledoit-Wolf shrinkage,
   and low-rank DP-PCA Factor-DP-MRP breaking the O(d^2) DP covariance curse.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np


# ==============================================================================
# 0. Pure-Math Numerical Primitives (Zero SciPy Dependency)
# ==============================================================================

def _sanitize_bounded(
    arr: np.ndarray | float,
    lo: float = 0.0,
    hi: float = 1.0,
    nan_fill: float | None = None,
) -> np.ndarray:
    """User-local finite sanitization and clipping to [lo, hi].

    Replaces NaN with neutral midpoint (or nan_fill) and +/-inf with hi/lo
    before clipping. Strictly per-record user-local, preserving exact add/remove
    L2 sensitivity while eliminating NaN poisoning, LinAlgError crashes, and DP
    support leaks.
    """
    a = np.asarray(arr, dtype=np.float64)
    fill = 0.5 * (lo + hi) if nan_fill is None else float(nan_fill)
    return np.clip(np.nan_to_num(a, nan=fill, posinf=hi, neginf=lo), lo, hi)


def _normalize_strata_weights(
    weights: np.ndarray,
    *,
    divide_only_if_unnormalized: bool = False,
) -> np.ndarray:
    """Validate non-empty finite non-negative weights with positive sum and normalize."""
    w_arr = np.asarray(weights, dtype=np.float64).ravel()
    if w_arr.size == 0 or not np.all(np.isfinite(w_arr)) or np.any(w_arr < 0.0):
        raise ValueError("weights must be non-empty, finite, and non-negative")
    w_sum = float(w_arr.sum())
    if not math.isfinite(w_sum) or w_sum <= 0.0:
        raise ValueError("weights must have positive sum")
    if divide_only_if_unnormalized:
        if abs(w_sum - 1.0) > 1e-12:
            w_arr = w_arr / w_sum
        return w_arr
    return w_arr / w_sum


def _validate_sigma_dp(sigma_dp: float, name: str = "sigma_dp") -> bool:
    """Fail-closed DP noise scale validation; return True iff strict DP mode is active."""
    s = float(sigma_dp)
    if not math.isfinite(s) or s < 0.0:
        raise ValueError(f"{name} must be finite and non-negative, got {sigma_dp}")
    return s > 0.0


def _validate_spd_prior_cov(prior_cov: np.ndarray, d: int) -> np.ndarray:
    """Symmetrize prior_cov, reject non-finite/wrong-shape, and project to SPD if min_eig < 1e-6."""
    pc_in = np.asarray(prior_cov, dtype=np.float64)
    if pc_in.shape != (d, d) or not np.all(np.isfinite(pc_in)):
        raise ValueError(f"prior_cov must be a finite ({d}, {d}) matrix, got shape {pc_in.shape}")
    pc = 0.5 * (pc_in + pc_in.T)
    ev_p, evec_p = np.linalg.eigh(pc)
    if not np.all(np.isfinite(ev_p)):
        raise ValueError("prior_cov eigendecomposition produced non-finite eigenvalues")
    if float(ev_p[0]) < 1e-6:
        pc = evec_p @ np.diag(np.maximum(ev_p, 1e-6)) @ evec_p.T
        pc = 0.5 * (pc + pc.T)
    return pc


def _log_std_normal_cdf(x: float) -> float:
    """Numerically stable log(Phi(x)) for all real x without underflow or overflow.

    For x >= -5.0, Phi(x) = 0.5 * erfc(-x / sqrt(2)) >= 2.86e-7 is exact in float64.
    For x < -5.0, let z = -x > 5.0 and use the exact Laplace continued fraction
    for the Mills ratio R(z) = exp(z^2 / 2) * int_z^inf exp(-u^2 / 2) du:
        R(z) = 1 / (z + 1 / (z + 2 / (z + 3 / ...)))
    giving log(Phi(-z)) = -0.5 * z^2 - 0.5 * log(2*pi) + log(R(z)) to ~1e-15 accuracy.
    """
    if x >= -5.0:
        p = 0.5 * math.erfc(-x / math.sqrt(2.0))
        return math.log(max(p, 1e-300))
    z = -x
    cf = 0.0
    for k in range(40, 0, -1):
        cf = k / (z + cf)
    mills = 1.0 / (z + cf)
    return -0.5 * z * z - 0.5 * math.log(2.0 * math.pi) + math.log(mills)


# ==============================================================================
# 1. Exact Analytic Renyi-DP (Mironov 2017) & Analytic Gaussian / GDP Accountant
# ==============================================================================

class RenyiDPAccountant:
    """Exact RDP and Analytic Gaussian / GDP accountant for T-epoch Gaussian composition."""

    @staticmethod
    def rdp_gaussian(alpha: float, sigma: float, sensitivity: float = 1.0) -> float:
        """RDP of order alpha > 1 for Gaussian mechanism N(0, sigma^2) with L2 sensitivity."""
        return float(alpha * (sensitivity ** 2) / (2.0 * (sigma ** 2)))

    @staticmethod
    def mu_from_sigma(sigma: float, n_epochs: int, sensitivity: float = 1.0) -> float:
        """Exact GDP parameter mu = sqrt(T) * sensitivity / sigma (Dong, Roth, Su 2022)."""
        if n_epochs < 1:
            raise ValueError(f"n_epochs must be >= 1, got {n_epochs}")
        if not math.isfinite(sensitivity) or sensitivity < 0.0:
            raise ValueError(f"sensitivity must be finite and non-negative, got {sensitivity}")
        if not math.isfinite(sigma):
            raise ValueError(f"sigma must be finite, got {sigma}")
        if sigma <= 0.0:
            return float("inf") if sensitivity > 0.0 else 0.0
        return float(math.sqrt(n_epochs) * sensitivity / sigma)

    @staticmethod
    def delta_from_eps_mu(eps: float, mu: float) -> float:
        """Exact Analytic Gaussian / GDP privacy profile delta(eps; mu).

        Computes Phi(-eps/mu + mu/2) - exp(eps) * Phi(-eps/mu - mu/2) in log space
        without overflow or catastrophic cancellation (Balle & Wang 2018 Thm 8;
        Dong, Roth, Su 2022 Cor 2.13).
        """
        if not math.isfinite(eps):
            raise ValueError(f"eps must be finite, got {eps}")
        if math.isnan(mu):
            raise ValueError(f"mu must not be NaN, got {mu}")
        if mu <= 0.0:
            return 0.0
        if not math.isfinite(mu):
            return 1.0
        eps_f = float(eps)
        mu_f = float(mu)
        a = -eps_f / mu_f + 0.5 * mu_f
        b = -eps_f / mu_f - 0.5 * mu_f
        log_t1 = _log_std_normal_cdf(a)
        log_t2 = eps_f + _log_std_normal_cdf(b)
        if log_t2 >= log_t1:
            return 0.0
        if log_t1 < -745.0:
            return 0.0
        return float(math.exp(log_t1) * (-math.expm1(log_t2 - log_t1)))

    @staticmethod
    def eps_from_sigma(
        sigma: float,
        n_epochs: int,
        delta: float = 1e-5,
        sensitivity: float = 1.0,
        method: str = "rdp",
    ) -> tuple[float, float]:
        """Convert T-epoch composed Gaussian noise std to (eps, aux_param).

        Returns:
          - method == "rdp": (eps, alpha_opt) via Mironov (2017) Proposition 3.
          - method in {"analytic_gaussian", "gdp"}: (eps, mu_total) via exact
            Balle & Wang (2018) / GDP inversion (strictly conservative upper bound).
        """
        if not (0.0 < delta < 1.0):
            raise ValueError(f"delta must be in (0, 1), got {delta}")
        if n_epochs < 1:
            raise ValueError(f"n_epochs must be >= 1, got {n_epochs}")
        if method not in {"rdp", "analytic_gaussian", "gdp"}:
            raise ValueError(f"Unknown accounting method: {method!r}")
        if not math.isfinite(sigma):
            raise ValueError(f"sigma must be finite, got {sigma}")
        if not math.isfinite(sensitivity) or sensitivity < 0.0:
            raise ValueError(f"sensitivity must be finite and non-negative, got {sensitivity}")

        if sigma <= 0.0:
            return float("inf"), (1.0 if method == "rdp" else float("inf"))

        if method == "rdp":
            log_inv_d = math.log(1.0 / delta)
            if sigma < 1e150:
                c = n_epochs * (sensitivity ** 2) / (2.0 * (sigma ** 2))
            else:
                ratio = sensitivity / sigma
                c = 0.5 * n_epochs * (ratio * ratio)
            alpha_opt = 1.0 + math.sqrt(log_inv_d / max(c, 1e-300))
            alpha_opt = max(1.0001, alpha_opt)
            eps = c * alpha_opt + log_inv_d / (alpha_opt - 1.0)
            return float(eps), float(alpha_opt)

        mu = RenyiDPAccountant.mu_from_sigma(sigma, n_epochs, sensitivity)
        if RenyiDPAccountant.delta_from_eps_mu(0.0, mu) <= delta:
            return 0.0, float(mu)
        lo = 0.0
        hi = max(1.0, mu * (0.5 * mu + math.sqrt(2.0 * math.log(1.0 / delta))))
        while RenyiDPAccountant.delta_from_eps_mu(hi, mu) > delta:
            hi *= 2.0
        for _ in range(70):
            mid = 0.5 * (lo + hi)
            if RenyiDPAccountant.delta_from_eps_mu(mid, mu) > delta:
                lo = mid
            else:
                hi = mid
        return float(hi), float(mu)

    @staticmethod
    def calibrate_sigma(
        eps_total: float,
        n_epochs: int,
        delta: float = 1e-5,
        sensitivity: float = 1.0,
        method: str = "rdp",
    ) -> float:
        """Solve for the exact minimum per-epoch Gaussian noise std sigma satisfying
        (eps_total, delta)-DP over n_epochs under RDP or exact Analytic Gaussian / GDP.
        """
        if not (0.0 < delta < 1.0):
            raise ValueError(f"delta must be in (0, 1), got {delta}")
        if n_epochs < 1:
            raise ValueError(f"n_epochs must be >= 1, got {n_epochs}")
        if method not in {"rdp", "analytic_gaussian", "gdp"}:
            raise ValueError(f"Unknown accounting method: {method!r}")
        if math.isnan(eps_total):
            raise ValueError(f"eps_total must not be NaN, got {eps_total}")
        if not math.isfinite(sensitivity) or sensitivity < 0.0:
            raise ValueError(f"sensitivity must be finite and non-negative, got {sensitivity}")
        if eps_total >= 1e6:
            return 0.0
        if eps_total <= 0.0:
            raise ValueError(f"eps_total must be positive, got {eps_total}")
        if sensitivity == 0.0:
            return 0.0

        if method == "rdp":
            sens = float(sensitivity)
            lo = max(1e-12, 1e-6 * sens)
            hi = max(lo * 4.0, 10.0 * sens)
            while RenyiDPAccountant.eps_from_sigma(lo, n_epochs, delta, sens, method="rdp")[0] < eps_total:
                lo *= 0.5
                if lo < 1e-300:
                    break
            while RenyiDPAccountant.eps_from_sigma(hi, n_epochs, delta, sens, method="rdp")[0] > eps_total:
                hi *= 2.0
                if not math.isfinite(hi) or hi > 1e290:
                    hi = 1e290
                    break
            for _ in range(70):
                mid = 0.5 * (lo + hi)
                eps_mid, _ = RenyiDPAccountant.eps_from_sigma(mid, n_epochs, delta, sens, method="rdp")
                if eps_mid > eps_total:
                    lo = mid
                else:
                    hi = mid
            return float(hi)

        # Direct single-loop bisection on monotone increasing delta(eps_total; mu)
        lo, hi = 1e-9, 1.0
        while RenyiDPAccountant.delta_from_eps_mu(eps_total, lo) > delta:
            lo *= 0.5
        while RenyiDPAccountant.delta_from_eps_mu(eps_total, hi) < delta:
            hi *= 2.0
        for _ in range(70):
            mid = 0.5 * (lo + hi)
            if RenyiDPAccountant.delta_from_eps_mu(eps_total, mid) < delta:
                lo = mid
            else:
                hi = mid
        # lo <= mu_exact guarantees sigma >= sigma_exact (strictly conservative)
        return float(math.sqrt(n_epochs) * sensitivity / lo)

    @staticmethod
    def split_sigmas(
        sigma_total: float,
        precision_weights: tuple[float, ...],
        sensitivities: tuple[float, ...] | None = None,
    ) -> tuple[float, ...]:
        """Split a unit-sensitivity RDP/GDP budget sigma_total across sub-queries.

        Given precision weights p_k > 0 with sum(p_k) = 1 and L2 sensitivities Delta_k,
        setting sigma_k = Delta_k * sigma_total / sqrt(p_k) guarantees exact conservation
        of both RDP (sum_k alpha * Delta_k^2 / (2 * sigma_k^2) = alpha / (2 * sigma_total^2))
        and GDP (sqrt(sum_k (Delta_k / sigma_k)^2) = 1 / sigma_total).
        """
        if not math.isfinite(sigma_total):
            raise ValueError(f"sigma_total must be finite, got {sigma_total}")
        if any(not math.isfinite(p) or p <= 0.0 for p in precision_weights):
            raise ValueError("All precision_weights must be finite and strictly positive")
        if abs(sum(precision_weights) - 1.0) > 1e-6:
            raise ValueError(f"precision_weights must sum to 1.0, got {sum(precision_weights)}")
        if sigma_total <= 0.0:
            return tuple(0.0 for _ in precision_weights)
        sens = sensitivities if sensitivities is not None else tuple(1.0 for _ in precision_weights)
        if len(sens) != len(precision_weights):
            raise ValueError("sensitivities and precision_weights must have identical length")
        if any(not math.isfinite(d) or d < 0.0 for d in sens):
            raise ValueError("All sensitivities must be finite and non-negative")
        return tuple(float(d * sigma_total / math.sqrt(p)) for d, p in zip(sens, precision_weights))

    @staticmethod
    def optimal_cadence_theory(
        delta_shift: float,
        n_tot: float,
        eps_total: float,
        m_mismatch: float,
        delta: float = 1e-5,
        p_z: float = 0.80,
        delta_z: float = 0.5,
        ema_lambda: float = 1.0,
        contribution_model: str = "repeated_play",
        k_max: float = 4.0,
    ) -> float:
        """Unified Theorem 2 closed-form optimal update cadence T*.

        Incorporates EMA damping (ema_lambda), centered sum sensitivity (delta_z),
        sum precision split (p_z), effective mismatch (m_mismatch), and all three
        user-contribution regimes:
          - "repeated_play": T* propto (N_tot * eps_total)^(1/2)
          - "parallel":      T* propto (N_tot * eps_total)^(2/3)
          - "k_bounded":     exact global minimizer of A/T + B * min(T, k_max) * T^2
        """
        for _name, _val in (
            ("delta_shift", delta_shift),
            ("n_tot", n_tot),
            ("eps_total", eps_total),
            ("m_mismatch", m_mismatch),
            ("p_z", p_z),
            ("delta_z", delta_z),
            ("ema_lambda", ema_lambda),
            ("k_max", k_max),
        ):
            if not math.isfinite(_val):
                raise ValueError(f"{_name} must be finite, got {_val}")
        if not (0.0 < ema_lambda <= 1.0):
            raise ValueError(f"ema_lambda must be in (0, 1], got {ema_lambda}")
        if p_z <= 0.0 or delta_z <= 0.0:
            raise ValueError("p_z and delta_z must be positive")
        if not (0.0 < delta < 1.0):
            raise ValueError(f"delta must be in (0, 1), got {delta}")
        if k_max < 1.0:
            raise ValueError(f"k_max must be >= 1.0, got {k_max}")
        if contribution_model not in {"repeated_play", "parallel", "k_bounded"}:
            raise ValueError(f"Unknown contribution_model: {contribution_model!r}")
        if delta_shift <= 0.0 or n_tot <= 0.0 or eps_total <= 0.0:
            return 0.0

        lam = float(ema_lambda)
        c_lag = 1.0 + (2.0 * ((1.0 - lam) ** 2)) / (lam * (2.0 - lam))
        c_var = lam / (2.0 - lam)
        a_coef = 0.5 * c_lag * (float(delta_shift) ** 2)
        b_coef = (
            2.0
            * c_var
            * (float(delta_z) ** 2)
            * max(float(m_mismatch), 1e-12)
            * math.log(1.0 / float(delta))
        ) / (float(p_z) * (float(n_tot) ** 2) * (float(eps_total) ** 2))
        b_coef = max(b_coef, 1e-30)

        if contribution_model == "repeated_play":
            return float((a_coef / (3.0 * b_coef)) ** 0.25)
        if contribution_model == "parallel":
            return float((a_coef / (2.0 * b_coef)) ** (1.0 / 3.0))

        # k_bounded: exact global minimizer over continuous piecewise-convex objective
        km = float(k_max)
        c1 = min((a_coef / (3.0 * b_coef)) ** 0.25, km)
        c2 = max((a_coef / (2.0 * b_coef * km)) ** (1.0 / 3.0), km)
        obj1 = a_coef / c1 + b_coef * (c1 ** 3)
        obj2 = a_coef / c2 + b_coef * km * (c2 ** 2)
        return float(c1 if obj1 <= obj2 else c2)

    @staticmethod
    def effective_mismatch(
        weights: np.ndarray,
        part_shares: np.ndarray,
        n_ep: float,
        sigma_s: float,
        obs_var: float = 0.025,
        tau_sq: float = 0.015,
        occ_gate: float = 0.0,
    ) -> float:
        """Compute EB-shrunk effective DP mismatch M_eff = sum_c (w_c^2 * gamma_c^2 / p_c^2)."""
        w = np.asarray(weights, dtype=np.float64)
        p = np.maximum(np.asarray(part_shares, dtype=np.float64), 1e-12)
        nc = p * max(float(n_ep), 1.0)
        var_c = float(obs_var) / nc + (float(sigma_s) ** 2) / (nc ** 2)
        tau_f = float(tau_sq)
        denom = tau_f + var_c
        safe_denom = np.where(denom > 0.0, denom, 1.0)
        gamma = np.where((nc >= float(occ_gate)) & (denom > 0.0), tau_f / safe_denom, 0.0)
        return float(np.sum((w ** 2) * (gamma ** 2) / (p ** 2)))


# ==============================================================================
# 1b. Event-Triggered DP Sparse Vector Technique (SVT-Cadence, Lyu-Su-Li 2017)
# ==============================================================================

class SVTCadenceController:
    """Event-triggered DP Sparse Vector Technique (AboveThreshold, Lyu-Su-Li 2017)
    drift monitor with exact (eps_total, delta)-DP composition across SVT checks
    and up to c_max triggered full MRP calibration updates.

    Privacy guarantee:
      - SVT monitoring uses pure (eps_svt, 0)-DP with eps_svt = svt_frac * eps_total,
        optimal Lyu-Su-Li split (eps_1 : eps_2 = 1 : 2^(2/3)), mandatory 2*Delta_q
        query noise scale, mandatory threshold re-noising after each True trigger,
        and strictly boolean-only release (NEVER exposes raw or noisy drift values).
      - Up to c_max triggered full MRP updates share (eps_upd, delta)-DP where
        eps_upd = (1 - svt_frac) * eps_total, calibrated via RenyiDPAccountant.
      - Sequential composition gives exact (eps_total, delta)-DP across any horizon.
    """

    def __init__(
        self,
        eps_total: float,
        delta: float = 1e-5,
        threshold: float = 0.04,
        c_max: int = 3,
        svt_frac: float = 0.15,
        delta_q: float | None = None,
        n_ref: float = 400.0,
        clip_residual: float = 0.5,
        accounting_method: str = "analytic_gaussian",
        contribution_model: str = "repeated_play",
        k_max: int = 4,
        rng: np.random.Generator | None = None,
    ) -> None:
        if math.isnan(eps_total) or eps_total <= 0.0:
            raise ValueError(f"eps_total must be positive (non-NaN), got {eps_total}")
        if not (0.0 < delta < 1.0):
            raise ValueError(f"delta must be in (0, 1), got {delta}")
        if not math.isfinite(threshold) or threshold < 0.0:
            raise ValueError(f"threshold must be finite and non-negative, got {threshold}")
        if c_max < 1:
            raise ValueError(f"c_max must be >= 1, got {c_max}")
        if not (0.0 < svt_frac < 1.0):
            raise ValueError(f"svt_frac must be in (0, 1), got {svt_frac}")
        if not math.isfinite(n_ref) or n_ref <= 0.0 or not math.isfinite(clip_residual) or clip_residual <= 0.0:
            raise ValueError("n_ref and clip_residual must be finite and positive")
        if delta_q is not None:
            if not math.isfinite(delta_q) or delta_q <= 0.0:
                raise ValueError(f"delta_q must be finite and positive, got {delta_q}")
            dq = float(delta_q)
        else:
            dq = float(clip_residual) / float(n_ref)
        if accounting_method not in {"rdp", "analytic_gaussian", "gdp"}:
            raise ValueError(f"Unknown accounting_method: {accounting_method!r}")
        if contribution_model not in {"repeated_play", "parallel", "k_bounded"}:
            raise ValueError(f"Unknown contribution_model: {contribution_model!r}")
        if not math.isfinite(k_max) or k_max < 1:
            raise ValueError(f"k_max must be finite and >= 1, got {k_max}")

        self.eps_total = float(eps_total)
        self.delta = float(delta)
        self.threshold = float(threshold)
        self.c_max = int(c_max)
        self.svt_frac = float(svt_frac)
        self.upd_frac = 1.0 - self.svt_frac
        self.eps_svt = self.svt_frac * self.eps_total
        self.eps_upd = self.upd_frac * self.eps_total
        self.n_ref = float(n_ref)
        self.clip_residual = float(clip_residual)
        self.delta_q = dq
        self.accounting_method = accounting_method
        self.contribution_model = contribution_model
        self.k_max = int(k_max)
        self.rng = rng if rng is not None else np.random.default_rng()

        if contribution_model == "parallel":
            n_eff_upd = 1
        elif contribution_model == "k_bounded":
            n_eff_upd = max(1, min(self.c_max, self.k_max))
        else:
            n_eff_upd = self.c_max
        self._n_eff_upd = n_eff_upd

        if self.eps_total >= 1e6:
            self.eps_per_trigger = float("inf")
            self.b_threshold = 0.0
            self.b_query = 0.0
            self.sigma_update = 0.0
        else:
            self.eps_per_trigger = self.eps_svt / float(self.c_max)
            c_opt = 1.0 + (2.0 ** (2.0 / 3.0))
            eps_1 = self.eps_per_trigger / c_opt
            eps_2 = self.eps_per_trigger - eps_1
            self.b_threshold = self.delta_q / eps_1
            self.b_query = 2.0 * self.delta_q / eps_2
            self.sigma_update = RenyiDPAccountant.calibrate_sigma(
                self.eps_upd,
                n_epochs=n_eff_upd,
                delta=self.delta,
                sensitivity=1.0,
                method=self.accounting_method,
            )

        self._step = 0
        self._n_triggers = 0
        self._rho = 0.0
        self._t_noisy = self.threshold
        self._refresh_threshold()

    def _refresh_threshold(self) -> None:
        self._rho = float(self.rng.laplace(0.0, self.b_threshold)) if self.b_threshold > 0.0 else 0.0
        self._t_noisy = self.threshold + self._rho

    def reset(self) -> None:
        """Reset step/trigger counters and draw a fresh SVT threshold perturbation."""
        self._step = 0
        self._n_triggers = 0
        self._refresh_threshold()

    def compute_bounded_drift(self, y: np.ndarray, ref_value: float | np.ndarray) -> float:
        """Compute add/remove Delta_q-sensitive drift query without dividing by raw len(y)."""
        actual_sens = self.clip_residual / self.n_ref
        if actual_sens > self.delta_q * (1.0 + 1e-9):
            raise ValueError(
                f"compute_bounded_drift sensitivity clip_residual/n_ref={actual_sens:.6g} "
                f"exceeds configured delta_q={self.delta_q:.6g}"
            )
        y_clip = _sanitize_bounded(y, 0.0, 1.0, nan_fill=0.5)
        ref_clip = _sanitize_bounded(ref_value, 0.0, 1.0, nan_fill=0.5)
        resid = np.clip(
            y_clip - ref_clip,
            -self.clip_residual,
            self.clip_residual,
        )
        return float(abs(float(np.sum(resid))) / self.n_ref)

    def get_state(self, triggered: bool = False) -> dict[str, float | int | bool | str]:
        """Return strictly DP-safe controller state (ZERO raw or noisy drift values)."""
        exhausted = self._n_triggers >= self.c_max
        committed_runs = min(self._n_triggers + (0 if exhausted else 1), self.c_max) if self._step > 0 else 0
        if self.eps_total >= 1e6:
            eps_svt_committed = 0.0
            eps_upd_committed = 0.0
        else:
            eps_svt_committed = committed_runs * self.eps_per_trigger
            if self._n_triggers == 0:
                eps_upd_committed = 0.0
            else:
                if self.contribution_model == "parallel":
                    eff_used = 1
                elif self.contribution_model == "k_bounded":
                    eff_used = max(1, min(self._n_triggers, self.k_max))
                else:
                    eff_used = self._n_triggers
                eps_upd_committed, _ = RenyiDPAccountant.eps_from_sigma(
                    self.sigma_update,
                    n_epochs=eff_used,
                    delta=self.delta,
                    sensitivity=1.0,
                    method=self.accounting_method,
                )
        return {
            "step": self._step,
            "triggered": bool(triggered),
            "n_triggers": self._n_triggers,
            "remaining_triggers": self.c_max - self._n_triggers,
            "exhausted": exhausted,
            "eps_total": self.eps_total,
            "eps_svt": self.eps_svt,
            "eps_upd": self.eps_upd,
            "eps_svt_committed": float(eps_svt_committed),
            "eps_spent": float(eps_svt_committed + eps_upd_committed),
            "delta": self.delta,
            "sigma_update": self.sigma_update,
            "delta_q": self.delta_q,
            "threshold": self.threshold,
            "accounting_method": self.accounting_method,
        }

    def check_query(self, query_val: float) -> tuple[bool, dict[str, float | int | bool | str]]:
        """Execute one Lyu-Su-Li AboveThreshold step on a Delta_q-sensitive scalar query."""
        self._step += 1
        if self._n_triggers >= self.c_max:
            return False, self.get_state(triggered=False)
        nu = float(self.rng.laplace(0.0, self.b_query)) if self.b_query > 0.0 else 0.0
        q_val = float(query_val)
        q_safe = q_val if math.isfinite(q_val) else 0.0
        triggered = bool((q_safe + nu) >= self._t_noisy)
        if triggered:
            self._n_triggers += 1
            if self._n_triggers < self.c_max:
                self._refresh_threshold()
        return triggered, self.get_state(triggered=triggered)

    def step(self, y: np.ndarray, ref_value: float | np.ndarray) -> tuple[bool, dict[str, float | int | bool | str]]:
        """Compute bounded drift query from batch y against public ref_value and run AboveThreshold."""
        q_val = self.compute_bounded_drift(y, ref_value)
        return self.check_query(q_val)

    def privacy_summary(self) -> dict[str, float | int | str]:
        """Return exact DP accounting certificate for this controller."""
        return {
            "eps_total": self.eps_total,
            "delta": self.delta,
            "svt_frac": self.svt_frac,
            "upd_frac": self.upd_frac,
            "eps_svt": self.eps_svt,
            "eps_upd": self.eps_upd,
            "c_max": self.c_max,
            "delta_q": self.delta_q,
            "b_threshold": self.b_threshold,
            "b_query": self.b_query,
            "sigma_update": self.sigma_update,
            "accounting_method": self.accounting_method,
            "contribution_model": self.contribution_model,
        }


# ==============================================================================
# 2. Helper Robust Statistics
# ==============================================================================

def trimmed_mean_and_count(vals: np.ndarray, q: float) -> tuple[float, int]:
    """Compute q-trimmed mean and effective retained sample count."""
    n = vals.size
    if n == 0:
        return 0.0, 0
    if q <= 0.0 or n < 4:
        return float(np.mean(vals)), int(n)
    s = np.sort(vals)
    k = int(math.floor(q * n))
    if 2 * k >= n:
        return float(np.median(s)), 1
    kept = s[k : n - k]
    return float(np.mean(kept)), int(kept.size)


def weighted_trimmed_mean(vals: np.ndarray, weights: np.ndarray, q: float) -> tuple[float, float]:
    """Coherence-weighted trimmed mean returning (estimate, effective_n)."""
    if vals.size == 0:
        return 0.0, 0.0
    w = np.maximum(np.asarray(weights, dtype=np.float64), 0.0)
    if w.sum() <= 1e-12:
        return float(np.mean(vals)), float(vals.size)
    order = np.argsort(vals)
    vs = vals[order]
    ws = w[order]
    if q > 0.0 and vals.size >= 4:
        cw = np.cumsum(ws) / ws.sum()
        mask = (cw >= q) & (cw <= 1.0 - q)
        if np.any(mask):
            vs = vs[mask]
            ws = ws[mask]
    wsum = float(ws.sum())
    neff = float((wsum ** 2) / max(float(np.sum(ws ** 2)), 1e-12))
    return float(np.sum(vs * ws) / max(wsum, 1e-12)), neff


# ==============================================================================
# 3. Adaptive Privacy-Aware Hierarchical MRP (AP-MRP & Auto-AP-MRP)
# ==============================================================================

class AdaptiveHierarchicalMRP:
    """3-level Empirical-Bayes hierarchical tree MRP with exact multi-level RDP budget split.

    Hierarchy:
      Level 0: Global post-processed anchor mu_0 (derived strictly from noisy sums + public prior)
      Level 1: Coarse demographic-income strata (e.g., 20 cells)
      Level 2: Mid latent-augmented strata (e.g., 80 cells)
      Level 3: Fine strata (e.g., 320 cells)

    All DP queries privatize BOTH per-stratum centered sums (Delta_z = 0.5) and counts
    (Delta_n = 1.0) noise-first (ZERO raw empty-dataset exits or raw len(y) branching).
    All shrinkage and global anchoring are 100% pure DP post-processing.
    """

    @staticmethod
    def estimate_fixed_level(
        y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior: float,
        sigma_dp: float = 0.0,
        kappa: float = 10.0,
        q_trim: float = 0.0,
        rng: np.random.Generator | None = None,
        obs_var: float | None = None,
        tau_sq: float | None = None,
        adaptive_eb: bool = False,
    ) -> float:
        """Strictly DP fixed-granularity MRP (zero unprivatized mean or count leakage).

        When sigma_dp > 0, splits exact RDP precision (0.80 sum, 0.20 count; or
        0.78 sum, 0.20 count, 0.02 second-moment when adaptive_eb=True) across
        disjoint strata with total RDP = alpha / (2 * sigma_dp^2). All anchoring and
        EB shrinkage are 100% pure DP post-processing.
        """
        w_arr = _normalize_strata_weights(weights, divide_only_if_unnormalized=True)
        n_cells = len(w_arr)
        y_arr = np.asarray(y, dtype=np.float64).ravel()
        s_arr = np.asarray(strata, dtype=np.int64).ravel()
        dp_mode = _validate_sigma_dp(sigma_dp)

        if not dp_mode and y_arr.size == 0:
            return float(prior)
        if dp_mode and rng is None:
            rng = np.random.default_rng()

        y_clip = _sanitize_bounded(y_arr, 0.0, 1.0, nan_fill=0.5)
        z_clip = y_clip - 0.5
        sig_z2 = 0.0
        q2_priv = 0.0

        if dp_mode:
            if adaptive_eb:
                sig_s, sig_n, sig_z2 = RenyiDPAccountant.split_sigmas(
                    sigma_dp, (0.78, 0.20, 0.02), (0.5, 1.0, 0.25)
                )
                z2sum_raw = float(np.sum(z_clip ** 2))
                q2_priv = z2sum_raw + float(rng.normal(0.0, sig_z2))
            else:
                sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp, (0.80, 0.20), (0.5, 1.0))

            cnt_raw = np.bincount(s_arr, minlength=n_cells).astype(np.float64)
            zsum_raw = np.bincount(s_arr, weights=z_clip, minlength=n_cells).astype(np.float64)
            cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_cells)
            z_priv = zsum_raw + rng.normal(0.0, sig_s, size=n_cells)
            occ_gate = max(2.0, 1.5 * sig_n)
            cnt_priv = np.where(cnt_noisy >= occ_gate, cnt_noisy, 0.0)
            s_priv = np.where(cnt_noisy >= occ_gate, z_priv + 0.5 * cnt_noisy, 0.0)
        else:
            sig_s = sig_n = 0.0
            cnt_noisy = np.zeros(n_cells, dtype=np.float64)
            z_priv = np.zeros(n_cells, dtype=np.float64)
            if q_trim <= 0.0:
                cnt_priv = np.bincount(s_arr, minlength=n_cells).astype(np.float64)
                s_priv = np.bincount(s_arr, weights=y_clip, minlength=n_cells).astype(np.float64)
            else:
                cnt_priv = np.zeros(n_cells, dtype=np.float64)
                s_priv = np.zeros(n_cells, dtype=np.float64)
                for c in range(n_cells):
                    yc = y_clip[s_arr == c]
                    mc, neff = trimmed_mean_and_count(yc, q_trim)
                    cnt_priv[c] = neff
                    s_priv[c] = neff * mc

        # Estimate global variance v_tot first when adaptive_eb=True (pure DP post-processing)
        if adaptive_eb:
            if dp_mode:
                tot_n_raw = float(cnt_noisy.sum())
                if tot_n_raw >= max(5.0, 1.5 * math.sqrt(n_cells) * sig_n):
                    tot_z_v = float(z_priv.sum())
                    var_v_dp = (sig_z2 / tot_n_raw) ** 2
                    w_v = 0.005 / (0.005 + var_v_dp)
                    v_raw = float(np.clip(q2_priv / tot_n_raw - (tot_z_v / tot_n_raw) ** 2, 0.002, 0.25))
                    v_tot = float(np.clip(w_v * v_raw + (1.0 - w_v) * 0.025, 0.002, 0.25))
                else:
                    v_tot = 0.025
            else:
                v_tot = float(np.clip(np.var(y_clip), 0.002, 0.25))
            obs_init = float(np.clip(0.65 * v_tot, 0.002, 0.25)) if obs_var is None else float(obs_var)
            tau_init = float(np.clip(0.35 * v_tot, 0.001, 0.20)) if tau_sq is None else float(tau_sq)
        else:
            v_tot = 0.025
            obs_init = 0.025 if obs_var is None else float(obs_var)
            tau_init = 0.015 if tau_sq is None else float(tau_sq)

        # Strictly post-processed global anchor (KOSIS-weighted over reliably populated noisy cells)
        pop_w_sum = 0.0
        pop_val_sum = 0.0
        thresh_n = max(8.0, 2.0 * max(sig_s, sig_n))
        for c in range(n_cells):
            if cnt_priv[c] >= thresh_n:
                pop_w_sum += w_arr[c]
                pop_val_sum += w_arr[c] * float(np.clip(s_priv[c] / cnt_priv[c], 0.0, 1.0))
        if pop_w_sum > 0.25:
            emp_kosis = pop_val_sum / pop_w_sum
            anc = float(np.clip(0.75 * emp_kosis + 0.25 * prior, 0.0, 1.0))
        else:
            if dp_mode:
                tot_n = max(float(cnt_noisy.sum()), 1.0)
                tot_z = float(z_priv.sum())
                dp_tot_var = n_cells * (sig_s ** 2 + 0.25 * (sig_n ** 2))
                var_glob = (obs_init * tot_n + dp_tot_var) / (tot_n ** 2)
                denom_glob = tau_init + var_glob
                w_glob = (tau_init / denom_glob) if denom_glob > 0.0 else 0.0
                raw_glob = float(np.clip(0.5 + tot_z / tot_n, 0.0, 1.0))
                anc = float(np.clip(w_glob * raw_glob + (1.0 - w_glob) * prior, 0.0, 1.0))
            else:
                tot_n = float(cnt_priv.sum())
                anc = float(np.clip((float(s_priv.sum()) + 5.0 * prior) / max(tot_n + 5.0, 1.0), 0.0, 1.0))

        # Refine (obs_var_use, tau_sq_use) via pure post-processing method-of-moments if adaptive_eb
        if adaptive_eb:
            pop_idx = np.flatnonzero(cnt_priv >= thresh_n)
            if pop_idx.size >= 3:
                wp = w_arr[pop_idx]
                wp_sum = max(float(wp.sum()), 1e-12)
                raw_p = np.clip(s_priv[pop_idx] / cnt_priv[pop_idx], 0.0, 1.0)
                nc_p = cnt_priv[pop_idx]
                dp_v_p = (sig_s ** 2 + ((anc - 0.5) ** 2) * (sig_n ** 2)) / (nc_p ** 2) if dp_mode else 0.0
                obs_sq_dev = float(np.sum(wp * ((raw_p - anc) ** 2)) / wp_sum)
                exp_noise = float(np.sum(wp * (v_tot / nc_p + dp_v_p)) / wp_sum)
                tau_est = float(np.clip(obs_sq_dev - exp_noise, 0.05 * v_tot, 0.85 * v_tot))
            else:
                tau_est = float(np.clip(0.35 * v_tot, 0.001, 0.20))
            tau_sq_use = tau_est if tau_sq is None else float(tau_sq)
            obs_var_use = float(np.clip(v_tot - tau_sq_use, 0.002, 0.25)) if obs_var is None else float(obs_var)
        else:
            obs_var_use = obs_init
            tau_sq_use = tau_init

        est = 0.0
        for c in range(n_cells):
            nc = cnt_priv[c]
            if nc <= 1.0:
                ec = anc
            else:
                if dp_mode or adaptive_eb:
                    dp_term = (sig_s ** 2 + ((anc - 0.5) ** 2) * (sig_n ** 2)) / (nc ** 2) if dp_mode else 0.0
                    var_cell = obs_var_use / nc + dp_term
                    denom_cell = tau_sq_use + var_cell
                    w_data = (tau_sq_use / denom_cell) if denom_cell > 0.0 else 0.0
                    raw_mean = s_priv[c] / nc
                    ec = float(np.clip(w_data * raw_mean + (1.0 - w_data) * anc, 0.0, 1.0))
                else:
                    ec = float(np.clip((s_priv[c] + kappa * anc) / (nc + kappa), 0.0, 1.0))
            est += w_arr[c] * ec
        return float(est)

    @staticmethod
    def estimate_hierarchical(
        y: np.ndarray,
        s_l1: np.ndarray,
        s_l2: np.ndarray,
        s_l3: np.ndarray,
        w_l3: np.ndarray,
        parent_l3_to_l2: np.ndarray,
        parent_l2_to_l1: np.ndarray,
        n_l1: int,
        n_l2: int,
        prior: float,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        budget_split: tuple[float, float, float] = (0.55, 0.30, 0.15),
        obs_var: float | None = None,
        tau_sq_levels: tuple[float, float, float] | None = None,
        adaptive_eb: bool = False,
    ) -> float:
        """Compute strictly DP 3-level hierarchical Empirical-Bayes MRP with exact RDP split.

        Splits total RDP precision across (L1, L2, L3) by budget_split and within each
        level (0.80 centered sum [Delta_z=0.5], 0.20 count [Delta_n=1.0]) so total composed
        RDP is EXACTLY alpha / (2 * sigma_dp^2). Uses unclipped L1 sums for unbiased L0
        global anchoring, 1.5*sig_n occupancy gating, and exact centered ((parent - 0.5)^2)
        count-noise variance.
        """
        w_l3_arr = _normalize_strata_weights(w_l3, divide_only_if_unnormalized=True)
        n_l3 = len(w_l3_arr)
        y_arr = np.asarray(y, dtype=np.float64).ravel()
        s1_arr = np.asarray(s_l1, dtype=np.int64).ravel()
        s2_arr = np.asarray(s_l2, dtype=np.int64).ravel()
        s3_arr = np.asarray(s_l3, dtype=np.int64).ravel()
        dp_mode = _validate_sigma_dp(sigma_dp)

        if not dp_mode and y_arr.size == 0:
            return float(prior)
        if dp_mode and rng is None:
            rng = np.random.default_rng()

        p1, p2, p3 = budget_split
        if abs((p1 + p2 + p3) - 1.0) > 1e-6:
            raise ValueError(f"budget_split must sum to 1.0, got {budget_split}")
        y_clip = _sanitize_bounded(y_arr, 0.0, 1.0, nan_fill=0.5)
        z_clip = y_clip - 0.5

        cnt1 = np.bincount(s1_arr, minlength=n_l1).astype(np.float64)
        zsum1 = np.bincount(s1_arr, weights=z_clip, minlength=n_l1).astype(np.float64)
        cnt2 = np.bincount(s2_arr, minlength=n_l2).astype(np.float64)
        zsum2 = np.bincount(s2_arr, weights=z_clip, minlength=n_l2).astype(np.float64)
        cnt3 = np.bincount(s3_arr, minlength=n_l3).astype(np.float64)
        zsum3 = np.bincount(s3_arr, weights=z_clip, minlength=n_l3).astype(np.float64)

        sig_z2 = 0.0
        q2_priv = 0.0

        if dp_mode:
            if adaptive_eb:
                scale_lvl = 0.98
                sig1_s, sig1_n, sig2_s, sig2_n, sig3_s, sig3_n, sig_z2 = RenyiDPAccountant.split_sigmas(
                    sigma_dp,
                    (
                        0.80 * scale_lvl * p1, 0.20 * scale_lvl * p1,
                        0.80 * scale_lvl * p2, 0.20 * scale_lvl * p2,
                        0.80 * scale_lvl * p3, 0.20 * scale_lvl * p3,
                        0.02,
                    ),
                    (0.5, 1.0, 0.5, 1.0, 0.5, 1.0, 0.25),
                )
                q2_priv = float(np.sum(z_clip ** 2)) + float(rng.normal(0.0, sig_z2))
            else:
                sig1_s, sig1_n, sig2_s, sig2_n, sig3_s, sig3_n = RenyiDPAccountant.split_sigmas(
                    sigma_dp,
                    (0.80 * p1, 0.20 * p1, 0.80 * p2, 0.20 * p2, 0.80 * p3, 0.20 * p3),
                    (0.5, 1.0, 0.5, 1.0, 0.5, 1.0),
                )
            c1_raw = cnt1 + rng.normal(0.0, sig1_n, size=n_l1)
            z1_raw = zsum1 + rng.normal(0.0, sig1_s, size=n_l1)
            c2_raw = cnt2 + rng.normal(0.0, sig2_n, size=n_l2)
            z2_raw = zsum2 + rng.normal(0.0, sig2_s, size=n_l2)
            c3_raw = cnt3 + rng.normal(0.0, sig3_n, size=n_l3)
            z3_raw = zsum3 + rng.normal(0.0, sig3_s, size=n_l3)

            g1, g2, g3 = max(2.0, 1.5 * sig1_n), max(2.0, 1.5 * sig2_n), max(2.0, 1.5 * sig3_n)
            cnt1_p = np.where(c1_raw >= g1, c1_raw, 0.0)
            sum1_p = np.where(c1_raw >= g1, z1_raw + 0.5 * c1_raw, 0.0)
            cnt2_p = np.where(c2_raw >= g2, c2_raw, 0.0)
            sum2_p = np.where(c2_raw >= g2, z2_raw + 0.5 * c2_raw, 0.0)
            cnt3_p = np.where(c3_raw >= g3, c3_raw, 0.0)
            sum3_p = np.where(c3_raw >= g3, z3_raw + 0.5 * c3_raw, 0.0)

            tot_n_raw = float(c1_raw.sum())
            tot_n = max(tot_n_raw, 1.0)
            if adaptive_eb:
                if tot_n_raw >= max(5.0, 1.5 * math.sqrt(n_l1) * sig1_n):
                    tot_z = float(z1_raw.sum())
                    var_v_dp = (sig_z2 / tot_n_raw) ** 2
                    w_v = 0.005 / (0.005 + var_v_dp)
                    v_raw = float(np.clip(q2_priv / tot_n_raw - (tot_z / tot_n_raw) ** 2, 0.002, 0.25))
                    v_tot = float(np.clip(w_v * v_raw + (1.0 - w_v) * 0.025, 0.002, 0.25))
                else:
                    v_tot = 0.025
                obs_glob = 0.55 * v_tot if obs_var is None else float(obs_var)
                tau_glob = max(0.35 * v_tot, 0.002)
            else:
                v_tot = 0.025
                obs_glob = 0.025 if obs_var is None else float(obs_var)
                tau_glob = 0.015

            var_glob = (obs_glob * tot_n + n_l1 * (sig1_s ** 2 + 0.25 * (sig1_n ** 2))) / (tot_n ** 2)
            denom_glob = tau_glob + var_glob
            w_glob = (tau_glob / denom_glob) if denom_glob > 0.0 else 0.0
            mu0 = float(np.clip(w_glob * float(np.clip(0.5 + float(z1_raw.sum()) / tot_n, 0.0, 1.0)) + (1.0 - w_glob) * prior, 0.0, 1.0))
        else:
            sig1_s = sig1_n = sig2_s = sig2_n = sig3_s = sig3_n = 0.0
            cnt1_p, sum1_p = cnt1, zsum1 + 0.5 * cnt1
            cnt2_p, sum2_p = cnt2, zsum2 + 0.5 * cnt2
            cnt3_p, sum3_p = cnt3, zsum3 + 0.5 * cnt3
            tot_n = max(float(cnt1_p.sum()), 1.0)
            v_tot = float(np.clip(np.var(y_clip), 0.002, 0.25)) if adaptive_eb else 0.025
            obs_glob = (0.55 * v_tot if adaptive_eb else 0.025) if obs_var is None else float(obs_var)
            tau_glob = max(0.35 * v_tot, 0.002) if adaptive_eb else 0.02
            denom_glob = tau_glob + obs_glob / tot_n
            w_glob = (tau_glob / denom_glob) if denom_glob > 0.0 else 0.0
            mu0 = float(np.clip(w_glob * (float(sum1_p.sum()) / tot_n) + (1.0 - w_glob) * prior, 0.0, 1.0))

        def _adaptive_tau(
            cnt_k: np.ndarray,
            sum_k: np.ndarray,
            parent_k: np.ndarray | float,
            sig_ks: float,
            sig_kn: float,
            default_frac: float,
            lo_frac: float,
            hi_frac: float,
        ) -> float:
            thresh_k = max(8.0, 2.0 * max(sig_ks, sig_kn))
            mask_k = cnt_k >= thresh_k
            if int(np.sum(mask_k)) >= 3:
                raw_k = np.clip(sum_k[mask_k] / cnt_k[mask_k], 0.0, 1.0)
                par_k = parent_k[mask_k] if isinstance(parent_k, np.ndarray) else parent_k
                dp_v_k = (sig_ks ** 2 + ((par_k - 0.5) ** 2) * (sig_kn ** 2)) / (cnt_k[mask_k] ** 2) if dp_mode else 0.0
                est_k = float(np.mean((raw_k - par_k) ** 2 - v_tot / cnt_k[mask_k] - dp_v_k))
                return float(np.clip(est_k, lo_frac * v_tot, hi_frac * v_tot))
            return float(np.clip(default_frac * v_tot, lo_frac * v_tot, hi_frac * v_tot))

        # Level 1
        if tau_sq_levels is not None:
            tau1_sq = float(tau_sq_levels[0])
        elif adaptive_eb:
            tau1_sq = _adaptive_tau(cnt1_p, sum1_p, mu0, sig1_s, sig1_n, 0.30, 0.02, 0.70)
        else:
            tau1_sq = 0.012
        obs_var_1 = float(np.clip(v_tot - tau1_sq, 0.002, 0.25)) if (adaptive_eb and obs_var is None) else (0.025 if obs_var is None else float(obs_var))
        var1 = np.where(
            cnt1_p > 1.0,
            obs_var_1 / np.maximum(cnt1_p, 1.0) + (sig1_s ** 2 + ((mu0 - 0.5) ** 2) * (sig1_n ** 2)) / np.maximum(cnt1_p ** 2, 1.0),
            np.inf,
        )
        denom1 = tau1_sq + var1
        w1_data = np.where((cnt1_p > 1.0) & (denom1 > 0.0), tau1_sq / np.where(denom1 > 0.0, denom1, 1.0), 0.0)
        raw1 = np.where(cnt1_p > 1.0, sum1_p / np.maximum(cnt1_p, 1.0), mu0)
        mu1 = np.clip(w1_data * raw1 + (1.0 - w1_data) * mu0, 0.0, 1.0)

        # Level 2
        parent_mu1 = mu1[parent_l2_to_l1]
        if tau_sq_levels is not None:
            tau2_sq = float(tau_sq_levels[1])
        elif adaptive_eb:
            tau2_sq = _adaptive_tau(cnt2_p, sum2_p, parent_mu1, sig2_s, sig2_n, 0.12, 0.01, 0.35)
        else:
            tau2_sq = 0.005
        obs_var_2 = float(np.clip(v_tot - tau1_sq - tau2_sq, 0.002, 0.25)) if (adaptive_eb and obs_var is None) else (0.025 if obs_var is None else float(obs_var))
        var2 = np.where(
            cnt2_p > 1.0,
            obs_var_2 / np.maximum(cnt2_p, 1.0) + (sig2_s ** 2 + ((parent_mu1 - 0.5) ** 2) * (sig2_n ** 2)) / np.maximum(cnt2_p ** 2, 1.0),
            np.inf,
        )
        denom2 = tau2_sq + var2
        w2_data = np.where((cnt2_p > 1.0) & (denom2 > 0.0), tau2_sq / np.where(denom2 > 0.0, denom2, 1.0), 0.0)
        raw2 = np.where(cnt2_p > 1.0, sum2_p / np.maximum(cnt2_p, 1.0), parent_mu1)
        mu2 = np.clip(w2_data * raw2 + (1.0 - w2_data) * parent_mu1, 0.0, 1.0)

        # Level 3
        parent_mu2 = mu2[parent_l3_to_l2]
        if tau_sq_levels is not None:
            tau3_sq = float(tau_sq_levels[2])
        elif adaptive_eb:
            tau3_sq = _adaptive_tau(cnt3_p, sum3_p, parent_mu2, sig3_s, sig3_n, 0.06, 0.005, 0.20)
        else:
            tau3_sq = 0.0025
        obs_var_3 = float(np.clip(v_tot - tau1_sq - tau2_sq - tau3_sq, 0.002, 0.25)) if (adaptive_eb and obs_var is None) else (0.025 if obs_var is None else float(obs_var))
        var3 = np.where(
            cnt3_p > 1.0,
            obs_var_3 / np.maximum(cnt3_p, 1.0) + (sig3_s ** 2 + ((parent_mu2 - 0.5) ** 2) * (sig3_n ** 2)) / np.maximum(cnt3_p ** 2, 1.0),
            np.inf,
        )
        denom3 = tau3_sq + var3
        w3_data = np.where((cnt3_p > 1.0) & (denom3 > 0.0), tau3_sq / np.where(denom3 > 0.0, denom3, 1.0), 0.0)
        raw3 = np.where(cnt3_p > 1.0, sum3_p / np.maximum(cnt3_p, 1.0), parent_mu2)
        mu3 = np.clip(w3_data * raw3 + (1.0 - w3_data) * parent_mu2, 0.0, 1.0)

        return float(np.sum(w_l3_arr * mu3))

    @staticmethod
    def estimate_auto_depth(
        y: np.ndarray,
        s_l1: np.ndarray,
        w_l1: np.ndarray,
        s_l2: np.ndarray,
        w_l2: np.ndarray,
        s_l3: np.ndarray,
        w_l3: np.ndarray,
        parent_l3_to_l2: np.ndarray,
        parent_l2_to_l1: np.ndarray,
        prior: float,
        eps_public: float,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        thresh_l1_l2: float = 12000.0,
        thresh_l2_l3: float = 120000.0,
        n_plan: float | None = None,
        p_n_plan: float = 0.02,
        adaptive_eb: bool = False,
    ) -> tuple[float, str]:
        """Strict add/remove DP Auto-Depth Selector driven by public n_plan*eps_public
        or a privatized count query when n_plan is None.

        NEVER branches on raw len(y) in DP mode:
          - If n_plan is provided: zero extra privacy cost, full sigma_dp goes to the estimator.
          - If n_plan is None and sigma_dp > 0: spends p_n_plan (default 2%) on a unit-sensitivity
            Gaussian count query and passes remaining (1 - p_n_plan) budget to the chosen branch
            so total composed RDP/GDP is EXACTLY identical to sigma_dp.
        """
        if math.isnan(eps_public) or eps_public < 0.0:
            raise ValueError(f"eps_public must be non-negative (non-NaN), got {eps_public}")
        if n_plan is not None:
            if not math.isfinite(n_plan) or float(n_plan) < 0.0:
                raise ValueError(f"n_plan must be finite and non-negative, got {n_plan}")
        dp_mode = _validate_sigma_dp(sigma_dp)
        if dp_mode and rng is None:
            rng = np.random.default_rng()

        if not dp_mode:
            n_eff = float(n_plan) if n_plan is not None else float(len(y))
            n_eps = 0.0 if n_eff <= 0.0 else n_eff * float(eps_public)
            sigma_est = 0.0
        elif n_plan is not None:
            n_eff = max(float(n_plan), 0.0)
            n_eps = 0.0 if n_eff <= 0.0 else n_eff * float(eps_public)
            sigma_est = float(sigma_dp)
        else:
            if not (0.0 < p_n_plan < 1.0):
                raise ValueError(f"p_n_plan must be in (0, 1), got {p_n_plan}")
            sig_plan, sigma_est = RenyiDPAccountant.split_sigmas(
                sigma_dp, (p_n_plan, 1.0 - p_n_plan), (1.0, 1.0)
            )
            n_tilde = max(float(len(y)) + float(rng.normal(0.0, sig_plan)), 1.0)
            n_eps = n_tilde * float(eps_public)

        if n_eps < thresh_l1_l2:
            est = AdaptiveHierarchicalMRP.estimate_fixed_level(
                y, s_l1, w_l1, prior, sigma_dp=sigma_est, rng=rng, adaptive_eb=adaptive_eb,
            )
            return est, "L1"
        if n_eps <= thresh_l2_l3:
            est = AdaptiveHierarchicalMRP.estimate_fixed_level(
                y, s_l2, w_l2, prior, sigma_dp=sigma_est, rng=rng, adaptive_eb=adaptive_eb,
            )
            return est, "L2"
        est = AdaptiveHierarchicalMRP.estimate_hierarchical(
            y, s_l1, s_l2, s_l3, w_l3, parent_l3_to_l2, parent_l2_to_l1,
            len(w_l1), len(w_l2), prior, sigma_dp=sigma_est, rng=rng, adaptive_eb=adaptive_eb,
        )
        return est, "AP-MRP-3L"


# ==============================================================================
# 4. Co-Verified BTR-MRP (CV-BTR-MRP), Grounded Coherence & SOTA Baselines
# ==============================================================================

@dataclass
class CVDefenseConfig:
    kappa: float = 15.0
    q_trim: float = 0.25
    mad_cap_k: float = 2.2
    surge_z_thresh: float = 3.0       # Participation surge gate z-score
    coherence_gamma: float = 2.5      # Cross-channel coherence downweighting exponent
    trust_band: float = 0.35
    use_coherence: bool = True
    use_surge_gate: bool = True
    surge_min_n: float = 50.0         # Minimum privatized cohort total for surge gating


class CoVerifiedBTRMRP:
    """Strictly DP-certified multi-signal defense against boundary trolls, white-box
    stealth inliers, and rate-throttled Sybils across ALL 4 cohorts (Treatment,
    Control-Lo, Control-Hi, and signed Alter-Ego differences).

    Strict DP Mode (sigma_dp > 0):
      Centers observations z_i = y_i - mid in [-half_range, +half_range]. Each user
      contributes (w_i * z_i, w_i, 1) with exact L2 sensitivities (half_range, 1.0, 1.0).
      Exact RDP split (0.60, 0.20, 0.20) privatizes all three histograms noise-first
      with ZERO raw-count early exits. Uses UNCLIPPED cnt_noisy for unbiased n_tot_p
      and 1.5*sig_n / 1.5*sig_w occupancy gating; every downstream step is pure DP
      post-processing.
    """

    @staticmethod
    def estimate(
        y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior: float,
        coherence: np.ndarray | None = None,
        base_part_share: np.ndarray | None = None,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        cfg: CVDefenseConfig | None = None,
        val_min: float = 0.0,
        val_max: float = 1.0,
        use_trust_band: bool = True,
        return_cells: bool = False,
    ) -> dict[str, float | np.ndarray]:
        cfg = cfg or CVDefenseConfig()
        y_arr = np.asarray(y, dtype=np.float64).ravel()
        s_arr = np.asarray(strata, dtype=np.int64).ravel()
        w_arr = _normalize_strata_weights(weights)
        n_strata = len(w_arr)
        n_tot = y_arr.size

        val_min_f = float(val_min)
        val_max_f = float(val_max)
        if val_max_f <= val_min_f:
            raise ValueError(f"val_max ({val_max_f}) must exceed val_min ({val_min_f})")
        mid = 0.5 * (val_min_f + val_max_f)
        half_range = max(0.5 * (val_max_f - val_min_f), 1e-12)
        range_scale = half_range / 0.5
        scale_sq = range_scale ** 2
        prior_c = float(np.clip(prior, val_min_f, val_max_f))

        dp_mode = _validate_sigma_dp(sigma_dp)
        if not dp_mode and n_tot == 0:
            out: dict[str, float | np.ndarray] = {"estimate": prior_c, "n_surged_strata": 0.0}
            if return_cells:
                out["cell_means"] = np.full(n_strata, prior_c, dtype=np.float64)
                out["cell_eff_ns"] = np.zeros(n_strata, dtype=np.float64)
                out["n_tot_p"] = 0.0
                out["n_tot_dp"] = 0.0
            return out

        y_clip = _sanitize_bounded(y_arr, val_min_f, val_max_f, nan_fill=mid)
        if cfg.use_coherence and coherence is not None:
            coh_raw = np.asarray(coherence, dtype=np.float64).ravel()
            coh = np.clip(np.where(np.isfinite(coh_raw), coh_raw, 0.5), 0.01, 1.0)
            gamma = max(float(cfg.coherence_gamma), 0.0)
            obs_w = coh ** gamma
        else:
            obs_w = np.ones(n_tot, dtype=np.float64)

        raw_means = np.zeros(n_strata, dtype=np.float64)
        eff_ns = np.zeros(n_strata, dtype=np.float64)
        surged_strata = 0
        populated: list[float] = []
        cell_means = np.full(n_strata, prior_c, dtype=np.float64)
        n_tot_p = float(n_tot)

        if dp_mode:
            if rng is None:
                rng = np.random.default_rng()
            sig_wy, sig_w, sig_n = RenyiDPAccountant.split_sigmas(
                sigma_dp, (0.60, 0.20, 0.20), (half_range, 1.0, 1.0)
            )
            cnt_raw = np.bincount(s_arr, minlength=n_strata).astype(np.float64)
            wsum_raw = np.bincount(s_arr, weights=obs_w, minlength=n_strata).astype(np.float64)
            wzsum_raw = np.bincount(s_arr, weights=obs_w * (y_clip - mid), minlength=n_strata).astype(np.float64)

            # Unclipped noisy counts eliminate half-normal upward bias in n_tot_p
            cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_strata)
            wsum_noisy = wsum_raw + rng.normal(0.0, sig_w, size=n_strata)
            wzsum_p = wzsum_raw + rng.normal(0.0, sig_wy, size=n_strata)
            n_tot_p = max(float(cnt_noisy.sum()), 1.0)
            occ_gate_n = max(2.0, 1.5 * sig_n)
            occ_gate_w = max(2.0, 1.5 * sig_w)

            # Pure DP post-processing from here onward
            for c in range(n_strata):
                nc = float(cnt_noisy[c])
                wc = float(wsum_noisy[c])
                if nc < occ_gate_n:
                    continue
                is_surged = False
                surge_cap = float("inf")
                if cfg.use_surge_gate and base_part_share is not None and n_tot_p >= cfg.surge_min_n:
                    p0 = max(float(base_part_share[c]), 1e-4)
                    expected_nc = n_tot_p * p0
                    se_nc = math.sqrt(max(n_tot_p * p0 * (1.0 - p0) + (sig_n ** 2), 1.0))
                    z_surge = (nc - expected_nc) / se_nc
                    if z_surge > cfg.surge_z_thresh:
                        is_surged = True
                        surged_strata += 1
                        organic_ratio = expected_nc / max(nc, 1.0)
                        surge_cap = expected_nc * (organic_ratio ** 1.5)
                if wc < occ_gate_w:
                    continue
                mc = float(np.clip(mid + wzsum_p[c] / wc, val_min_f, val_max_f))
                neff = min(wc, surge_cap) if is_surged else wc
                raw_means[c] = mc
                eff_ns[c] = neff
                if neff >= max(5.0, 1.8 * (sig_wy / max(range_scale, 1e-6))):
                    populated.append(mc)

            if len(populated) >= 3:
                med_st = float(np.median(populated))
                mad_st = float(np.median(np.abs(np.asarray(populated) - med_st))) + 0.025 * range_scale
            else:
                med_st = prior_c
                mad_st = 0.15 * range_scale

            mu_anc = 0.7 * med_st + 0.3 * prior_c
            obs_var = 0.025 * scale_sq
            tau_sq = 0.015 * scale_sq
            for c in range(n_strata):
                neff = eff_ns[c]
                if neff <= 0.0:
                    ec = mu_anc
                else:
                    safe_mc = float(np.clip(raw_means[c], med_st - cfg.mad_cap_k * mad_st, med_st + cfg.mad_cap_k * mad_st))
                    var_cell = obs_var / max(neff, 1.0) + (sig_wy ** 2 + ((mu_anc - mid) ** 2) * (sig_w ** 2)) / max(neff ** 2, 1.0)
                    w_eb = tau_sq / (tau_sq + var_cell)
                    w_kap = neff / (neff + cfg.kappa)
                    w_data = min(w_eb, w_kap)
                    ec = float(np.clip(w_data * safe_mc + (1.0 - w_data) * mu_anc, val_min_f, val_max_f))
                cell_means[c] = ec
            est = float(np.sum(w_arr * cell_means))
        else:
            for c in range(n_strata):
                mask = s_arr == c
                nc = int(np.sum(mask))
                if nc == 0:
                    continue
                mc, neff = weighted_trimmed_mean(y_clip[mask], obs_w[mask], cfg.q_trim)
                if cfg.use_surge_gate and base_part_share is not None and n_tot >= cfg.surge_min_n:
                    p0 = max(float(base_part_share[c]), 1e-4)
                    expected_nc = n_tot * p0
                    se_nc = math.sqrt(max(n_tot * p0 * (1.0 - p0), 1.0))
                    z_surge = (nc - expected_nc) / se_nc
                    if z_surge > cfg.surge_z_thresh:
                        surged_strata += 1
                        organic_ratio = expected_nc / max(float(nc), 1.0)
                        neff = min(neff, expected_nc * (organic_ratio ** 1.5))
                raw_means[c] = mc
                eff_ns[c] = neff
                if neff >= 3.0:
                    populated.append(mc)

            if len(populated) >= 3:
                med_st = float(np.median(populated))
                mad_st = float(np.median(np.abs(np.asarray(populated) - med_st))) + 0.025 * range_scale
            else:
                med_st = prior_c
                mad_st = 0.15 * range_scale

            mu_anc = 0.7 * med_st + 0.3 * prior_c
            for c in range(n_strata):
                neff = eff_ns[c]
                if neff <= 0.0:
                    ec = mu_anc
                else:
                    safe_mc = float(np.clip(raw_means[c], med_st - cfg.mad_cap_k * mad_st, med_st + cfg.mad_cap_k * mad_st))
                    ec = float(np.clip((neff * safe_mc + cfg.kappa * mu_anc) / (neff + cfg.kappa), val_min_f, val_max_f))
                cell_means[c] = ec
            est = float(np.sum(w_arr * cell_means))

        if use_trust_band and cfg.trust_band > 0.0:
            if val_min_f >= 0.0 and prior_c > 0.0:
                lo_b = prior_c * (1.0 - cfg.trust_band)
                hi_b = prior_c * (1.0 + cfg.trust_band)
            else:
                band = cfg.trust_band * (val_max_f - val_min_f)
                lo_b = prior_c - band
                hi_b = prior_c + band
            est_clipped = float(np.clip(est, max(val_min_f, lo_b), min(val_max_f, hi_b)))
        else:
            est_clipped = float(np.clip(est, val_min_f, val_max_f))

        out = {"estimate": est_clipped, "n_surged_strata": float(surged_strata)}
        if return_cells:
            out["cell_means"] = cell_means
            out["cell_eff_ns"] = eff_ns
            out["n_tot_p"] = float(n_tot_p)
            out["n_tot_dp"] = float(n_tot_p)
        return out


def compute_grounded_coherence(
    obs_features: np.ndarray,
    expected_features: np.ndarray | float,
    feature_stds: np.ndarray | float,
    scale: float = 1.0,
) -> np.ndarray:
    """Compute strictly user-local multi-channel behavioral coherence scores in [0, 1].

    Each row i depends ONLY on user i's observed auxiliary channels and public
    (expected_features, feature_stds, scale) -- zero cross-user leakage under
    add/remove user-level DP. Handles 1D/2D, empty, zero-std, and NaN/Inf inputs safely.
    """
    obs = np.asarray(obs_features, dtype=np.float64)
    if obs.ndim == 1:
        n = obs.shape[0]
        if n == 0:
            return np.empty(0, dtype=np.float64)
        obs_2d = obs[:, None]
        exp_arr = np.asarray(expected_features, dtype=np.float64)
        if exp_arr.ndim == 1 and exp_arr.shape[0] == n:
            exp_2d = exp_arr[:, None]
        else:
            exp_2d = np.broadcast_to(exp_arr, (n, 1))
        std_arr = np.asarray(feature_stds, dtype=np.float64)
        if std_arr.ndim == 1 and std_arr.shape[0] == n:
            std_2d = std_arr[:, None]
        else:
            std_2d = np.broadcast_to(std_arr, (n, 1))
    elif obs.ndim == 2:
        n, k = obs.shape
        if n == 0:
            return np.empty(0, dtype=np.float64)
        if k == 0:
            return np.full(n, 0.5, dtype=np.float64)
        obs_2d = obs
        exp_2d = np.broadcast_to(np.asarray(expected_features, dtype=np.float64), (n, k))
        std_2d = np.broadcast_to(np.asarray(feature_stds, dtype=np.float64), (n, k))
    else:
        raise ValueError(f"obs_features must be 1D or 2D, got ndim={obs.ndim}")

    scale_f = float(scale)
    scale_eff = max(scale_f, 1e-6) if math.isfinite(scale_f) else 1.0
    safe_stds = np.where(np.isfinite(std_2d), np.maximum(np.abs(std_2d), 1e-6), 1.0)
    valid = np.isfinite(obs_2d) & np.isfinite(exp_2d)
    obs_safe = np.where(valid, obs_2d, 0.0)
    exp_safe = np.where(valid, exp_2d, 0.0)
    with np.errstate(over="ignore", divide="ignore", invalid="ignore"):
        diff = obs_safe - exp_safe
        z_raw = diff / safe_stds
    z = np.where(valid, np.clip(np.nan_to_num(z_raw, nan=0.0, posinf=20.0, neginf=-20.0), -20.0, 20.0), 0.0)
    n_valid = np.sum(valid, axis=1)
    mean_z_sq = np.where(n_valid > 0, np.sum(np.where(valid, z * z, 0.0), axis=1) / np.maximum(n_valid, 1), 0.0)
    # Conservative 0.5 fallback for all-NaN rows so bots cannot inject NaNs for weight 1.0
    scores = np.where(n_valid > 0, np.exp(-0.5 * mean_z_sq / (scale_eff ** 2)), 0.5)
    return np.clip(scores, 0.0, 1.0).astype(np.float64)


def _normalize_baseline_inputs(
    y: np.ndarray,
    strata: np.ndarray,
    weights: np.ndarray,
    prior: float | np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, bool]:
    """Normalize 1D/2D inputs for SOTA robust/DP MRP baselines."""
    y_raw = np.asarray(y, dtype=np.float64)
    prior_arr = np.asarray(prior, dtype=np.float64)
    is_1d = (y_raw.ndim == 1) and (prior_arr.ndim == 0)
    if is_1d:
        d = 1
        Y_2d = y_raw.reshape(-1, 1)
        prior_vec = np.array([float(prior_arr)], dtype=np.float64)
    else:
        if prior_arr.ndim == 0:
            d = y_raw.shape[1] if y_raw.ndim == 2 else 1
            prior_vec = np.full(d, float(prior_arr), dtype=np.float64)
        else:
            prior_vec = prior_arr.ravel().astype(np.float64)
            d = prior_vec.size
        Y_2d = y_raw.reshape(-1, d)
    s_arr = np.asarray(strata, dtype=np.int64).ravel()
    w_arr = _normalize_strata_weights(weights)
    return (
        _sanitize_bounded(Y_2d, 0.0, 1.0, nan_fill=0.5),
        s_arr,
        w_arr,
        _sanitize_bounded(prior_vec, 0.0, 1.0, nan_fill=0.5),
        is_1d,
    )


def _noisy_hist_median(counts_1d: np.ndarray, centers: np.ndarray, fallback: float) -> float:
    """Compute bin-edge interpolated median from a noisy 1D histogram (pure DP post-processing)."""
    pos = np.maximum(counts_1d, 0.0)
    tot = float(pos.sum())
    k_bins = int(centers.size)
    if tot <= 1e-12 or k_bins <= 0:
        return float(fallback)
    cdf = np.cumsum(pos) / tot
    idx = int(np.searchsorted(cdf, 0.5))
    if idx >= k_bins:
        return 1.0
    c_prev = 0.0 if idx == 0 else float(cdf[idx - 1])
    c_curr = float(cdf[idx])
    frac = (0.5 - c_prev) / max(c_curr - c_prev, 1e-12)
    return float(np.clip((idx + frac) / float(k_bins), 0.0, 1.0))


def coordinate_median_mrp(
    y: np.ndarray,
    strata: np.ndarray,
    weights: np.ndarray,
    prior: float | np.ndarray,
    sigma_dp: float = 0.0,
    rng: np.random.Generator | None = None,
    kappa: float = 10.0,
    n_bins: int = 20,
) -> float | np.ndarray:
    """Coordinate-wise median MRP (Yin et al. 2018) with exact disjoint-histogram DP median."""
    Y_clip, s_arr, w_arr, prior_vec, is_1d = _normalize_baseline_inputs(y, strata, weights, prior)
    n, d = Y_clip.shape
    n_strata = len(w_arr)
    dp_mode = _validate_sigma_dp(sigma_dp)

    if not dp_mode and n == 0:
        return float(prior_vec[0]) if is_1d else prior_vec.copy()

    out = np.zeros(d, dtype=np.float64)
    if dp_mode:
        if rng is None:
            rng = np.random.default_rng()
        k_bins = max(int(n_bins), 4)
        centers = (np.arange(k_bins, dtype=np.float64) + 0.5) / float(k_bins)
        # Disjoint (stratum, bin) histogram per coordinate has exact L2 sensitivity 1.0;
        # splitting equally across d coordinates preserves exact RDP = alpha / (2*sigma_dp^2).
        sig_h = float(sigma_dp) * math.sqrt(float(d))
        occ_gate = max(2.0, 1.5 * math.sqrt(float(k_bins)) * sig_h)
        glob_gate = max(4.0, 1.5 * math.sqrt(float(n_strata * k_bins)) * sig_h)

        for j in range(d):
            hist_raw = np.zeros((n_strata, k_bins), dtype=np.float64)
            if n > 0:
                bin_idx = np.clip((Y_clip[:, j] * k_bins).astype(np.int64), 0, k_bins - 1)
                np.add.at(hist_raw, (s_arr, bin_idx), 1.0)
            hist_noisy = hist_raw + rng.normal(0.0, sig_h, size=(n_strata, k_bins))
            g_hist = hist_noisy.sum(axis=0)
            tot_n = float(g_hist.sum())
            if tot_n >= glob_gate:
                anc_j = float(np.clip(0.75 * _noisy_hist_median(g_hist, centers, prior_vec[j]) + 0.25 * prior_vec[j], 0.0, 1.0))
            else:
                anc_j = float(prior_vec[j])
            cell_est = np.full(n_strata, anc_j, dtype=np.float64)
            for c in range(n_strata):
                nc = float(hist_noisy[c].sum())
                if nc >= occ_gate:
                    med_c = _noisy_hist_median(hist_noisy[c], centers, anc_j)
                    var_c = 0.04 / nc + (k_bins * (sig_h ** 2)) / (4.0 * (nc ** 2))
                    w_d = 0.015 / (0.015 + var_c)
                    cell_est[c] = float(np.clip(w_d * med_c + (1.0 - w_d) * anc_j, 0.0, 1.0))
            out[j] = float(np.clip(np.sum(w_arr * cell_est), 0.0, 1.0))
    else:
        glob_med = np.median(Y_clip, axis=0)
        anc = 0.7 * glob_med + 0.3 * prior_vec
        for j in range(d):
            cell_est = np.full(n_strata, anc[j], dtype=np.float64)
            for c in range(n_strata):
                yc = Y_clip[s_arr == c, j]
                nc = yc.size
                if nc > 0:
                    med_c = float(np.median(yc))
                    cell_est[c] = float(np.clip((nc * med_c + kappa * anc[j]) / (nc + kappa), 0.0, 1.0))
            out[j] = float(np.clip(np.sum(w_arr * cell_est), 0.0, 1.0))

    return float(out[0]) if is_1d else out


def geometric_median_mrp(
    y: np.ndarray,
    strata: np.ndarray,
    weights: np.ndarray,
    prior: float | np.ndarray,
    sigma_dp: float = 0.0,
    rng: np.random.Generator | None = None,
    kappa: float = 10.0,
    max_iter: int = 50,
    tol: float = 1e-6,
    dp_iters: int = 6,
) -> float | np.ndarray:
    """Geometric median MRP (Weiszfeld 1937 / Pillutla et al. 2022) + unit-norm DP-Weiszfeld."""
    Y_clip, s_arr, w_arr, prior_vec, is_1d = _normalize_baseline_inputs(y, strata, weights, prior)
    n, d = Y_clip.shape
    n_strata = len(w_arr)
    dp_mode = _validate_sigma_dp(sigma_dp)

    if not dp_mode and n == 0:
        return float(prior_vec[0]) if is_1d else prior_vec.copy()

    if dp_mode:
        if rng is None:
            rng = np.random.default_rng()
        t_it = max(int(dp_iters), 1)
        # Exact RDP split: 0.15 counts (Delta=1) + t_it * (0.85/t_it) unit-norm gradients (Delta=1)
        sig_n = float(sigma_dp) / math.sqrt(0.15)
        sig_g = float(sigma_dp) / math.sqrt(0.85 / float(t_it))
        cnt_raw = np.bincount(s_arr, minlength=n_strata).astype(np.float64)
        cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_strata)
        occ_gate = max(2.0, 1.5 * sig_n)

        mu_c = np.tile(prior_vec, (n_strata, 1))
        eps_w = 0.05
        for t in range(t_it):
            g_sum = np.zeros((n_strata, d), dtype=np.float64)
            if n > 0:
                diff = Y_clip - mu_c[s_arr]
                g = diff / np.sqrt(np.sum(diff * diff, axis=1, keepdims=True) + eps_w ** 2)
                np.add.at(g_sum, s_arr, g)
            g_sum_p = g_sum + rng.normal(0.0, sig_g, size=(n_strata, d))
            step = 0.35 / math.sqrt(float(t + 1))
            for c in range(n_strata):
                if cnt_noisy[c] >= occ_gate:
                    mu_c[c] = np.clip(mu_c[c] + step * g_sum_p[c] / cnt_noisy[c], 0.0, 1.0)

        pop_mask = cnt_noisy >= occ_gate
        if int(np.sum(pop_mask)) >= 3:
            anc = 0.7 * np.median(mu_c[pop_mask], axis=0) + 0.3 * prior_vec
        else:
            anc = prior_vec.copy()
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            if cnt_noisy[c] >= occ_gate:
                nc = float(cnt_noisy[c])
                var_c = 0.03 / nc + (sig_g ** 2) / (nc ** 2)
                w_d = 0.015 / (0.015 + var_c)
                cell_est[c] = np.clip(w_d * mu_c[c] + (1.0 - w_d) * anc, 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)
    else:
        def _weiszfeld(X: np.ndarray) -> np.ndarray:
            x = np.median(X, axis=0)
            for _ in range(max_iter):
                dists = np.maximum(np.linalg.norm(X - x[None, :], axis=1), 1e-6)
                inv_d = 1.0 / dists
                x_new = np.sum(inv_d[:, None] * X, axis=0) / float(np.sum(inv_d))
                if float(np.linalg.norm(x_new - x)) < tol:
                    x = x_new
                    break
                x = x_new
            return np.clip(x, 0.0, 1.0)

        anc = 0.7 * _weiszfeld(Y_clip) + 0.3 * prior_vec
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            Yc = Y_clip[s_arr == c]
            nc = Yc.shape[0]
            if nc > 0:
                gm_c = _weiszfeld(Yc)
                cell_est[c] = np.clip((nc * gm_c + kappa * anc) / (nc + kappa), 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)

    return float(out[0]) if is_1d else out


def iterative_filtering_mrp(
    y: np.ndarray,
    strata: np.ndarray,
    weights: np.ndarray,
    prior: float | np.ndarray,
    sigma_dp: float = 0.0,
    rng: np.random.Generator | None = None,
    alpha_corrupt: float = 0.10,
    kappa: float = 10.0,
    max_iter: int = 8,
) -> float | np.ndarray:
    """Spectral Iterative Filtering MRP (Diakonikolas et al. 2017/2019) + DP Radius Filtering."""
    Y_clip, s_arr, w_arr, prior_vec, is_1d = _normalize_baseline_inputs(y, strata, weights, prior)
    n, d = Y_clip.shape
    n_strata = len(w_arr)
    dp_mode = _validate_sigma_dp(sigma_dp)

    if not dp_mode and n == 0:
        return float(prior_vec[0]) if is_1d else prior_vec.copy()

    if dp_mode:
        if rng is None:
            rng = np.random.default_rng()
        t_it = 3
        p_n = 0.15
        p_r_each = (0.85 * 0.70) / float(t_it)
        p_w_each = (0.85 * 0.30) / float(t_it)
        sig_n = float(sigma_dp) / math.sqrt(p_n)
        cnt_raw = np.bincount(s_arr, minlength=n_strata).astype(np.float64)
        cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_strata)
        occ_gate_n = max(2.0, 1.5 * sig_n)

        mu_c = np.tile(prior_vec, (n_strata, 1))
        last_sig_r = 0.0
        for t in range(t_it):
            r_t = max(0.15 * math.sqrt(float(d)), (0.5 * math.sqrt(float(d))) * (0.65 ** t))
            sig_r_t = r_t * float(sigma_dp) / math.sqrt(p_r_each)
            sig_w_t = float(sigma_dp) / math.sqrt(p_w_each)
            last_sig_r = sig_r_t

            wr_raw = np.zeros((n_strata, d), dtype=np.float64)
            sw_raw = np.zeros(n_strata, dtype=np.float64)
            if n > 0:
                diff = Y_clip - mu_c[s_arr]
                norms = np.linalg.norm(diff, axis=1, keepdims=True)
                sw = np.exp(-0.5 * (norms[:, 0] ** 2) / (r_t ** 2))
                r_clip = diff * np.minimum(1.0, r_t / np.maximum(norms, 1e-12))
                np.add.at(wr_raw, s_arr, sw[:, None] * r_clip)
                np.add.at(sw_raw, s_arr, sw)
            wr_p = wr_raw + rng.normal(0.0, sig_r_t, size=(n_strata, d))
            sw_p = sw_raw + rng.normal(0.0, sig_w_t, size=n_strata)
            occ_gate_w = max(2.0, 1.5 * sig_w_t)
            for c in range(n_strata):
                if cnt_noisy[c] >= occ_gate_n and sw_p[c] >= occ_gate_w:
                    mu_c[c] = np.clip(mu_c[c] + wr_p[c] / sw_p[c], 0.0, 1.0)

        pop_mask = cnt_noisy >= occ_gate_n
        if int(np.sum(pop_mask)) >= 3:
            anc = 0.7 * np.median(mu_c[pop_mask], axis=0) + 0.3 * prior_vec
        else:
            anc = prior_vec.copy()
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            if cnt_noisy[c] >= occ_gate_n:
                nc = float(cnt_noisy[c])
                var_c = 0.025 / nc + (last_sig_r ** 2) / (nc ** 2)
                w_d = 0.015 / (0.015 + var_c)
                cell_est[c] = np.clip(w_d * mu_c[c] + (1.0 - w_d) * anc, 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)
    else:
        def _spectral_filter(X: np.ndarray) -> tuple[np.ndarray, float]:
            nc = X.shape[0]
            if nc < 4:
                return np.mean(X, axis=0), float(nc)
            u = np.full(nc, 1.0 / float(nc), dtype=np.float64)
            u_floor = max(0.25, 1.0 - 3.0 * float(alpha_corrupt))
            var_thresh = 0.025 * (1.0 + 2.0 * float(alpha_corrupt))
            for _ in range(max_iter):
                usum = float(u.sum())
                if usum <= 1e-12:
                    break
                mu_u = np.sum(u[:, None] * X, axis=0) / usum
                Xc = X - mu_u[None, :]
                cov_u = ((Xc.T * u[None, :]) @ Xc) / usum
                eigvals, eigvecs = np.linalg.eigh(0.5 * (cov_u + cov_u.T))
                lam_max = float(eigvals[-1])
                if lam_max <= var_thresh:
                    break
                v = eigvecs[:, -1]
                tau = (Xc @ v) ** 2
                active = u > 1e-12
                if not np.any(active):
                    break
                tau_max = float(np.max(tau[active]))
                if tau_max <= 1e-12:
                    break
                u = u * np.maximum(1.0 - tau / tau_max, 0.0)
                if float(u.sum()) < u_floor:
                    break
            usum = float(u.sum())
            if usum <= 1e-12:
                return np.median(X, axis=0), float(nc)
            mu_out = np.clip(np.sum(u[:, None] * X, axis=0) / usum, 0.0, 1.0)
            neff = float((usum ** 2) / max(float(np.sum(u ** 2)), 1e-12))
            return mu_out, neff

        g_mu, _ = _spectral_filter(Y_clip)
        anc = 0.7 * g_mu + 0.3 * prior_vec
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            Yc = Y_clip[s_arr == c]
            if Yc.shape[0] > 0:
                fc, neff = _spectral_filter(Yc)
                cell_est[c] = np.clip((neff * fc + kappa * anc) / (neff + kappa), 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)

    return float(out[0]) if is_1d else out


def dp_huber_mrp(
    y: np.ndarray,
    strata: np.ndarray,
    weights: np.ndarray,
    prior: float | np.ndarray,
    sigma_dp: float = 0.0,
    rng: np.random.Generator | None = None,
    huber_delta: float = 0.12,
    n_iters: int = 6,
    kappa: float = 10.0,
) -> float | np.ndarray:
    """Strictly DP Huber M-Estimator MRP (Dwork & Lei 2009 / Avella-Medina 2021)."""
    Y_clip, s_arr, w_arr, prior_vec, is_1d = _normalize_baseline_inputs(y, strata, weights, prior)
    n, d = Y_clip.shape
    n_strata = len(w_arr)
    delta_h = max(float(huber_delta), 1e-3)
    dp_mode = _validate_sigma_dp(sigma_dp)

    if not dp_mode and n == 0:
        return float(prior_vec[0]) if is_1d else prior_vec.copy()

    if dp_mode:
        if rng is None:
            rng = np.random.default_rng()
        t_it = max(int(n_iters), 1)
        # Exact RDP split: 0.15 counts (Delta=1) + t_it * (0.85/t_it) Huber steps (Delta=delta_h)
        sig_n = float(sigma_dp) / math.sqrt(0.15)
        sig_g = delta_h * float(sigma_dp) / math.sqrt(0.85 / float(t_it))
        cnt_raw = np.bincount(s_arr, minlength=n_strata).astype(np.float64)
        cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_strata)
        occ_gate = max(2.0, 1.5 * sig_n)

        mu_c = np.tile(prior_vec, (n_strata, 1))
        for t in range(t_it):
            psi_sum = np.zeros((n_strata, d), dtype=np.float64)
            if n > 0:
                diff = Y_clip - mu_c[s_arr]
                norms = np.linalg.norm(diff, axis=1, keepdims=True)
                psi = diff * np.minimum(1.0, delta_h / np.maximum(norms, 1e-12))
                np.add.at(psi_sum, s_arr, psi)
            psi_sum_p = psi_sum + rng.normal(0.0, sig_g, size=(n_strata, d))
            eta_t = 0.85 / (1.0 + 0.15 * float(t))
            for c in range(n_strata):
                if cnt_noisy[c] >= occ_gate:
                    mu_c[c] = np.clip(mu_c[c] + eta_t * psi_sum_p[c] / cnt_noisy[c], 0.0, 1.0)

        pop_mask = cnt_noisy >= occ_gate
        if int(np.sum(pop_mask)) >= 3:
            anc = 0.7 * np.median(mu_c[pop_mask], axis=0) + 0.3 * prior_vec
        else:
            anc = prior_vec.copy()
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            if cnt_noisy[c] >= occ_gate:
                nc = float(cnt_noisy[c])
                var_c = 0.025 / nc + (sig_g ** 2) / (nc ** 2)
                w_d = 0.015 / (0.015 + var_c)
                cell_est[c] = np.clip(w_d * mu_c[c] + (1.0 - w_d) * anc, 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)
    else:
        def _irls_huber(X: np.ndarray) -> np.ndarray:
            mu = np.median(X, axis=0)
            for _ in range(15):
                norms = np.linalg.norm(X - mu[None, :], axis=1)
                wt = np.minimum(1.0, delta_h / np.maximum(norms, 1e-12))
                wsum = float(np.sum(wt))
                if wsum <= 1e-12:
                    break
                mu_new = np.sum(wt[:, None] * X, axis=0) / wsum
                if float(np.linalg.norm(mu_new - mu)) < 1e-7:
                    mu = mu_new
                    break
                mu = mu_new
            return np.clip(mu, 0.0, 1.0)

        anc = 0.7 * _irls_huber(Y_clip) + 0.3 * prior_vec
        cell_est = np.tile(anc, (n_strata, 1))
        for c in range(n_strata):
            Yc = Y_clip[s_arr == c]
            nc = Yc.shape[0]
            if nc > 0:
                hc = _irls_huber(Yc)
                cell_est[c] = np.clip((nc * hc + kappa * anc) / (nc + kappa), 0.0, 1.0)
        out = np.clip(np.sum(w_arr[:, None] * cell_est, axis=0), 0.0, 1.0)

    return float(out[0]) if is_1d else out


# ==============================================================================
# 5. Strictly DP Performative-Corrected Closed-Loop Calibration (DPS-RC-DT + AE)
# ==============================================================================

def _solve_cubic_pos(mu: float, a_k: float, b_k: float) -> float:
    """Solve mu * x^3 - a_k * x - 2 * b_k = 0 for x > 0 via safeguarded Newton-Raphson."""
    if a_k <= 0.0 and b_k <= 0.0:
        return 0.0
    x = max(
        math.sqrt(a_k / mu) if a_k > 0.0 else 0.0,
        ((2.0 * b_k) / mu) ** (1.0 / 3.0) if b_k > 0.0 else 0.0,
        1e-6,
    )
    for _ in range(25):
        f = mu * (x ** 3) - a_k * x - 2.0 * b_k
        df = 3.0 * mu * (x ** 2) - a_k
        if abs(f) < 1e-14:
            break
        if df <= 1e-18:
            x *= 1.5
            continue
        x_next = x - f / df
        if x_next <= 0.0:
            x *= 0.5
        else:
            x = x_next
    return float(x)


class PerformativeDebiasedLoop:
    """Identifies and removes NPC-induced social conformity (performative prediction)
    via strictly DP 4-cohort parallel-composed Doubly-Post-Stratified Randomized
    Control Digital Twin (DPS-RC-DT) arms plus Alter-Ego ecological anchoring.

    Exact RDP/GDP Accounting (Add/Remove User-Level Adjacency):
      Partitioning each epoch into 4 mutually disjoint cohorts (Treatment, Control-Lo,
      Control-Hi, Alter-Ego) guarantees by Parallel Composition that every user is queried
      at most once at full budget sigma_dp -- zero precision-split loss.
    """

    @staticmethod
    def estimate_delta_eco_dp(
        y_virtual_ae: np.ndarray,
        y_real_ae: np.ndarray,
        sigma_ae: float = 0.0,
        rng: np.random.Generator | None = None,
        clip_diff: float = 0.35,
        strata_ae: np.ndarray | None = None,
        weights: np.ndarray | None = None,
        n_strata: int | None = None,
        coherence_ae: np.ndarray | None = None,
        base_part_share: np.ndarray | None = None,
        cv_cfg: CVDefenseConfig | None = None,
    ) -> float:
        """Strictly DP estimate of ecological shift delta_eco = E[y_virtual - y_real].

        Supports optional KOSIS post-stratification (strata_ae + weights) and optional
        Sybil defense (coherence_ae / base_part_share / cv_cfg). In DP mode (sigma_ae > 0),
        NEVER exits early on raw n_ae == 0.
        """
        yv = _sanitize_bounded(np.asarray(y_virtual_ae, dtype=np.float64).ravel(), 0.0, 1.0, nan_fill=0.5)
        yr = _sanitize_bounded(np.asarray(y_real_ae, dtype=np.float64).ravel(), 0.0, 1.0, nan_fill=0.5)
        diffs = np.clip(yv - yr, -clip_diff, clip_diff)
        n_ae = diffs.size
        dp_mode = _validate_sigma_dp(sigma_ae, "sigma_ae")

        # Branch A: KOSIS post-stratified Alter-Ego
        if strata_ae is not None and weights is not None:
            w = _normalize_strata_weights(weights)
            n_cells = int(n_strata) if n_strata is not None else len(w)
            s_ae = np.asarray(strata_ae, dtype=np.int64).ravel()

            if cv_cfg is not None or coherence_ae is not None or base_part_share is not None:
                res = CoVerifiedBTRMRP.estimate(
                    diffs,
                    s_ae,
                    w,
                    prior=0.0,
                    coherence=coherence_ae,
                    base_part_share=base_part_share,
                    sigma_dp=sigma_ae,
                    rng=rng,
                    cfg=cv_cfg,
                    val_min=-clip_diff,
                    val_max=clip_diff,
                    use_trust_band=False,
                )
                return float(res["estimate"])

            if dp_mode:
                if rng is None:
                    rng = np.random.default_rng()
                sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_ae, (0.80, 0.20), (clip_diff, 1.0))
                cnt_raw = np.bincount(s_ae, minlength=n_cells).astype(np.float64)
                sum_raw = np.bincount(s_ae, weights=diffs, minlength=n_cells).astype(np.float64)
                cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_cells)
                sum_p = sum_raw + rng.normal(0.0, sig_s, size=n_cells)

                tot_n = float(cnt_noisy.sum())
                tot_s = float(sum_p.sum())
                glob_gate = max(5.0, 1.5 * math.sqrt(float(n_cells)) * sig_n)
                if tot_n < glob_gate:
                    anc_glob = 0.0
                else:
                    dp_tot_var = n_cells * (sig_s ** 2 + (0.05 ** 2) * (sig_n ** 2))
                    var_glob = (0.03 * tot_n + dp_tot_var) / (tot_n ** 2)
                    w_glob = 0.008 / (0.008 + var_glob)
                    anc_glob = float(np.clip(w_glob * (tot_s / tot_n), -clip_diff, clip_diff))

                thresh_n = max(8.0, 2.0 * max(sig_s / max(clip_diff, 1e-6), sig_n))
                pop_w_sum = 0.0
                pop_val_sum = 0.0
                for c in range(n_cells):
                    if cnt_noisy[c] >= thresh_n:
                        pop_w_sum += w[c]
                        pop_val_sum += w[c] * float(np.clip(sum_p[c] / cnt_noisy[c], -clip_diff, clip_diff))
                if pop_w_sum > 0.25:
                    anc = float(np.clip(0.75 * (pop_val_sum / pop_w_sum) + 0.25 * anc_glob, -clip_diff, clip_diff))
                else:
                    anc = anc_glob

                occ_gate = max(2.0, 1.5 * sig_n)
                cell_est = np.full(n_cells, anc, dtype=np.float64)
                for c in range(n_cells):
                    if cnt_noisy[c] >= occ_gate:
                        nc = float(cnt_noisy[c])
                        var_c = 0.03 / nc + (sig_s ** 2 + (anc ** 2) * (sig_n ** 2)) / (nc ** 2)
                        w_data = 0.008 / (0.008 + var_c)
                        raw_c = float(np.clip(sum_p[c] / nc, -clip_diff, clip_diff))
                        cell_est[c] = float(np.clip(w_data * raw_c + (1.0 - w_data) * anc, -clip_diff, clip_diff))
                return float(np.clip(np.sum(w * cell_est), -clip_diff, clip_diff))

            if n_ae == 0:
                return 0.0
            cnt = np.bincount(s_ae, minlength=n_cells).astype(np.float64)
            s_raw = np.bincount(s_ae, weights=diffs, minlength=n_cells).astype(np.float64)
            anc = float(np.mean(diffs))
            cell_est = np.where(cnt > 0.0, (s_raw + 10.0 * anc) / (cnt + 10.0), anc)
            return float(np.clip(np.sum(w * cell_est), -clip_diff, clip_diff))

        # Branch B: Unstratified Alter-Ego (100% backward-compatible)
        if dp_mode:
            if rng is None:
                rng = np.random.default_rng()
            sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_ae, (0.85, 0.15), (clip_diff, 1.0))
            s_p = float(np.sum(diffs)) + float(rng.normal(0.0, sig_s))
            n_noisy = float(n_ae) + float(rng.normal(0.0, sig_n))
            occ_gate = max(5.0, 1.5 * sig_n)
            if n_noisy < occ_gate:
                return 0.0
            var_est = (0.03 / n_noisy) + (sig_s ** 2) / (n_noisy ** 2)
            w_eb = 0.008 / (0.008 + var_est)
            return float(np.clip(w_eb * (s_p / n_noisy), -clip_diff, clip_diff))

        if n_ae == 0:
            return 0.0
        return float(np.mean(diffs))

    @staticmethod
    def identify_conformity_and_debias(
        phi_treat_mrp: float,
        theta_t: float,
        y_ctrl_lo: np.ndarray,
        y_ctrl_hi: np.ndarray,
        theta_lo: float,
        theta_hi: float,
        eta_prior: float = 0.15,
        shrink_n: float = 120.0,
        sigma_dp_ctrl: float = 0.0,
        rng: np.random.Generator | None = None,
        strata_lo: np.ndarray | None = None,
        strata_hi: np.ndarray | None = None,
        weights: np.ndarray | None = None,
        n_strata: int | None = None,
        eta_cap: float = 0.85,
        phi_treat_cells: np.ndarray | None = None,
        coherence_lo: np.ndarray | None = None,
        coherence_hi: np.ndarray | None = None,
        base_part_share: np.ndarray | None = None,
        cv_cfg: CVDefenseConfig | None = None,
    ) -> tuple[float, float]:
        """Return (phi_debiased, eta_hat) using strictly DP randomized control-world arms.

        Supports optional KOSIS post-stratification (DPS-RC-DT) removing heterogeneous
        Simpson bias -Cov_w(eta_c, phi_c*) / (1 - eta_bar_w) and gamer skew, optional
        per-stratum inversion (phi_treat_cells), and optional Sybil defense on control arms.
        In DP mode (sigma_dp_ctrl > 0), ALWAYS adds noise first and gates strictly on
        privatized counts (ZERO raw min(n_lo, n_hi) >= 10 branching).
        """
        raw_gap = float(theta_hi) - float(theta_lo)
        eta_cap_f = float(eta_cap)
        if not math.isfinite(eta_cap_f):
            raise ValueError(f"eta_cap must be finite, got {eta_cap}")
        eta_cap_c = float(np.clip(eta_cap_f, 0.05, 0.98))
        denom_floor = max(1.0 - eta_cap_c, 0.02)
        ylo = _sanitize_bounded(np.asarray(y_ctrl_lo, dtype=np.float64).ravel(), 0.0, 1.0, nan_fill=0.5)
        yhi = _sanitize_bounded(np.asarray(y_ctrl_hi, dtype=np.float64).ravel(), 0.0, 1.0, nan_fill=0.5)
        n_lo, n_hi = ylo.size, yhi.size
        dp_mode = _validate_sigma_dp(sigma_dp_ctrl, "sigma_dp_ctrl")
        simpson_cov = 0.0

        # Public zero/inverted gap guard (zero DP impact; consistent across all 4 modes)
        if (not math.isfinite(raw_gap)) or raw_gap <= 1e-6:
            eta_hat = float(np.clip(eta_prior, 0.0, eta_cap_c))
            denom = max(1.0 - eta_hat, denom_floor)
            phi_debiased = float(np.clip((phi_treat_mrp - eta_hat * theta_t) / denom, 0.0, 1.0))
            return phi_debiased, eta_hat
        gap = raw_gap

        # Case 1: Unstratified Control Arms
        if strata_lo is None or strata_hi is None or weights is None:
            if dp_mode:
                if rng is None:
                    rng = np.random.default_rng()
                sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp_ctrl, (0.85, 0.15), (0.5, 1.0))
                n_lo_p = float(n_lo) + float(rng.normal(0.0, sig_n))
                n_hi_p = float(n_hi) + float(rng.normal(0.0, sig_n))
                z_lo_p = float(np.sum(ylo - 0.5)) + float(rng.normal(0.0, sig_s))
                z_hi_p = float(np.sum(yhi - 0.5)) + float(rng.normal(0.0, sig_s))
                occ_gate = max(10.0, 1.5 * sig_n)
                if min(n_lo_p, n_hi_p) >= occ_gate:
                    m_lo = float(np.clip(0.5 + z_lo_p / n_lo_p, 0.0, 1.0))
                    m_hi = float(np.clip(0.5 + z_hi_p / n_hi_p, 0.0, 1.0))
                    raw_eta = (m_hi - m_lo) / gap
                    var_lo = 0.04 / n_lo_p + (sig_s ** 2 + ((m_lo - 0.5) ** 2) * (sig_n ** 2)) / (n_lo_p ** 2)
                    var_hi = 0.04 / n_hi_p + (sig_s ** 2 + ((m_hi - 0.5) ** 2) * (sig_n ** 2)) / (n_hi_p ** 2)
                    var_eta = (var_lo + var_hi) / (gap ** 2)
                    tau_eta_sq = 0.05
                    w_eta = tau_eta_sq / (tau_eta_sq + var_eta)
                    eta_hat = w_eta * raw_eta + (1.0 - w_eta) * eta_prior
                else:
                    eta_hat = eta_prior
            else:
                if min(n_lo, n_hi) >= 10:
                    n_arm = min(n_lo, n_hi)
                    raw_eta = (float(np.mean(yhi)) - float(np.mean(ylo))) / gap
                    eta_hat = (n_arm * raw_eta + shrink_n * eta_prior) / (n_arm + shrink_n)
                else:
                    eta_hat = eta_prior

            eta_hat = float(np.clip(eta_hat, 0.0, eta_cap_c))
            denom = max(1.0 - eta_hat, denom_floor)
            phi_debiased = float(np.clip((phi_treat_mrp - eta_hat * theta_t) / denom, 0.0, 1.0))
            return phi_debiased, eta_hat

        # Case 2: DPS-RC-DT Post-Stratified Control Arms
        w = _normalize_strata_weights(weights)
        n_cells = int(n_strata) if n_strata is not None else len(w)
        s_lo = np.asarray(strata_lo, dtype=np.int64).ravel()
        s_hi = np.asarray(strata_hi, dtype=np.int64).ravel()
        prior_arm = float(np.clip(phi_treat_mrp, 0.0, 1.0))

        use_sybil = (
            cv_cfg is not None
            or coherence_lo is not None
            or coherence_hi is not None
            or base_part_share is not None
        )

        if dp_mode and rng is None:
            rng = np.random.default_rng()

        if use_sybil:
            res_lo = CoVerifiedBTRMRP.estimate(
                ylo, s_lo, w, prior=prior_arm, coherence=coherence_lo,
                base_part_share=base_part_share, sigma_dp=sigma_dp_ctrl, rng=rng,
                cfg=cv_cfg, val_min=0.0, val_max=1.0, use_trust_band=False, return_cells=True,
            )
            res_hi = CoVerifiedBTRMRP.estimate(
                yhi, s_hi, w, prior=prior_arm, coherence=coherence_hi,
                base_part_share=base_part_share, sigma_dp=sigma_dp_ctrl, rng=rng,
                cfg=cv_cfg, val_min=0.0, val_max=1.0, use_trust_band=False, return_cells=True,
            )
            m_lo_cells = np.asarray(res_lo["cell_means"], dtype=np.float64)
            m_hi_cells = np.asarray(res_hi["cell_means"], dtype=np.float64)
            eff_lo = np.asarray(res_lo["cell_eff_ns"], dtype=np.float64)
            eff_hi = np.asarray(res_hi["cell_eff_ns"], dtype=np.float64)
            n_lo_p = float(res_lo["n_tot_p"])
            n_hi_p = float(res_hi["n_tot_p"])

            if dp_mode:
                sig_wy, sig_w, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp_ctrl, (0.60, 0.20, 0.20), (0.5, 1.0, 1.0))
                glob_gate = max(10.0, 1.5 * math.sqrt(float(n_cells)) * sig_n)
                lo_valid = n_lo_p >= glob_gate
                hi_valid = n_hi_p >= glob_gate
                pop_lo = eff_lo >= max(2.0, 1.5 * sig_w)
                pop_hi = eff_hi >= max(2.0, 1.5 * sig_w)
                eff_var_lo = np.where(pop_lo, 0.03 / np.maximum(eff_lo, 1.0) + (sig_wy ** 2 + 0.05 * (sig_w ** 2)) / np.maximum(eff_lo ** 2, 1.0), 0.015)
                eff_var_hi = np.where(pop_hi, 0.03 / np.maximum(eff_hi, 1.0) + (sig_wy ** 2 + 0.05 * (sig_w ** 2)) / np.maximum(eff_hi ** 2, 1.0), 0.015)
            else:
                lo_valid = n_lo >= 10
                hi_valid = n_hi >= 10
                pop_lo = eff_lo >= 2.0
                pop_hi = eff_hi >= 2.0
                eff_var_lo = np.where(eff_lo > 0.0, 0.03 / np.maximum(eff_lo, 1.0), 0.015)
                eff_var_hi = np.where(eff_hi > 0.0, 0.03 / np.maximum(eff_hi, 1.0), 0.015)
        else:
            def _poststrat_arm(
                y_arm: np.ndarray, s_arm: np.ndarray
            ) -> tuple[np.ndarray, np.ndarray, np.ndarray, bool]:
                if dp_mode:
                    assert rng is not None
                    sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp_ctrl, (0.80, 0.20), (0.5, 1.0))
                    cnt_raw = np.bincount(s_arm, minlength=n_cells).astype(np.float64)
                    zsum_raw = np.bincount(s_arm, weights=y_arm - 0.5, minlength=n_cells).astype(np.float64)
                    cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_cells)
                    zsum_p = zsum_raw + rng.normal(0.0, sig_s, size=n_cells)
                    tot_n = float(cnt_noisy.sum())
                    glob_gate = max(10.0, 1.5 * math.sqrt(float(n_cells)) * sig_n)
                    arm_valid = tot_n >= glob_gate

                    thresh_n = max(8.0, 2.0 * max(sig_s, sig_n))
                    pop_w = 0.0
                    pop_v = 0.0
                    for c in range(n_cells):
                        if cnt_noisy[c] >= thresh_n:
                            pop_w += w[c]
                            pop_v += w[c] * float(np.clip(0.5 + zsum_p[c] / cnt_noisy[c], 0.0, 1.0))
                    if pop_w > 0.25:
                        anc = float(np.clip(0.75 * (pop_v / pop_w) + 0.25 * prior_arm, 0.0, 1.0))
                    else:
                        tn_eff = max(tot_n, 1.0)
                        dp_tot_var = n_cells * (sig_s ** 2 + 0.25 * (sig_n ** 2))
                        var_glob = (0.03 * tn_eff + dp_tot_var) / (tn_eff ** 2)
                        w_glob = 0.015 / (0.015 + var_glob)
                        raw_glob = float(np.clip(0.5 + float(zsum_p.sum()) / tn_eff, 0.0, 1.0))
                        anc = float(np.clip(w_glob * raw_glob + (1.0 - w_glob) * prior_arm, 0.0, 1.0))

                    occ_gate = max(2.0, 1.5 * sig_n)
                    m_cells = np.full(n_cells, anc, dtype=np.float64)
                    eff_var = np.full(n_cells, 0.015, dtype=np.float64)
                    is_pop = np.zeros(n_cells, dtype=bool)
                    for c in range(n_cells):
                        if cnt_noisy[c] >= occ_gate:
                            nc = float(cnt_noisy[c])
                            var_c = 0.03 / nc + (sig_s ** 2 + ((anc - 0.5) ** 2) * (sig_n ** 2)) / (nc ** 2)
                            w_d = 0.015 / (0.015 + var_c)
                            raw_c = float(np.clip(0.5 + zsum_p[c] / nc, 0.0, 1.0))
                            m_cells[c] = float(np.clip(w_d * raw_c + (1.0 - w_d) * anc, 0.0, 1.0))
                            eff_var[c] = (w_d ** 2) * var_c
                            is_pop[c] = True
                    return m_cells, eff_var, is_pop, arm_valid

                arm_valid = y_arm.size >= 10
                cnt = np.bincount(s_arm, minlength=n_cells).astype(np.float64)
                s_raw = np.bincount(s_arm, weights=y_arm, minlength=n_cells).astype(np.float64)
                anc = float(np.mean(y_arm)) if y_arm.size > 0 else prior_arm
                kappa_c = 8.0
                m_cells = np.where(cnt > 0.0, (s_raw + kappa_c * anc) / (cnt + kappa_c), anc)
                eff_var = np.where(cnt > 0.0, 0.03 / np.maximum(cnt, 1.0), 0.015)
                is_pop = cnt >= 2.0
                return m_cells, eff_var, is_pop, arm_valid

            m_lo_cells, eff_var_lo, pop_lo, lo_valid = _poststrat_arm(ylo, s_lo)
            m_hi_cells, eff_var_hi, pop_hi, hi_valid = _poststrat_arm(yhi, s_hi)

        # Unified DPS-RC-DT estimation & heterogeneous Simpson bias removal (pure post-processing)
        if not (lo_valid and hi_valid):
            eta_hat = eta_prior
            simpson_cov = 0.0
        else:
            m_lo_mrp = float(np.sum(w * m_lo_cells))
            m_hi_mrp = float(np.sum(w * m_hi_cells))
            raw_eta_w = (m_hi_mrp - m_lo_mrp) / gap
            var_lo_w = float(np.sum((w ** 2) * eff_var_lo))
            var_hi_w = float(np.sum((w ** 2) * eff_var_hi))
            var_eta_w = (var_lo_w + var_hi_w) / (gap ** 2)
            tau_eta_sq = 0.05
            w_eta = tau_eta_sq / (tau_eta_sq + var_eta_w)
            eta_hat = w_eta * raw_eta_w + (1.0 - w_eta) * eta_prior

            both_pop = pop_lo & pop_hi
            raw_eta_c = (m_hi_cells - m_lo_cells) / gap
            var_eta_c = np.where(both_pop, (eff_var_lo + eff_var_hi) / (gap ** 2), np.inf)
            tau_het_sq = 0.02
            w_het_c = np.where(both_pop, tau_het_sq / (tau_het_sq + var_eta_c), 0.0)
            eta_c = np.clip(w_het_c * raw_eta_c + (1.0 - w_het_c) * eta_hat, 0.0, eta_cap_c)

            if phi_treat_cells is not None:
                pt_c = _sanitize_bounded(np.asarray(phi_treat_cells, dtype=np.float64).ravel(), 0.0, 1.0, nan_fill=0.5)
                phi_c_deb = np.clip((pt_c - eta_c * theta_t) / np.maximum(1.0 - eta_c, denom_floor), 0.0, 1.0)
                phi_debiased = float(np.clip(np.sum(w * phi_c_deb), 0.0, 1.0))
                eta_bar_out = float(np.clip(np.sum(w * eta_c), 0.0, eta_cap_c))
                return phi_debiased, eta_bar_out

            theta_mid = 0.5 * (float(theta_lo) + float(theta_hi))
            phi_ctrl_c = np.clip(
                (0.5 * (m_lo_cells + m_hi_cells) - eta_c * theta_mid) / np.maximum(1.0 - eta_c, denom_floor),
                0.0,
                1.0,
            )
            eta_bar_c = float(np.sum(w * eta_c))
            phi_bar_c = float(np.sum(w * phi_ctrl_c))
            simpson_cov = float(np.clip(np.sum(w * (eta_c - eta_bar_c) * (phi_ctrl_c - phi_bar_c)), -0.15, 0.15))

        eta_hat = float(np.clip(eta_hat, 0.0, eta_cap_c))
        denom = max(1.0 - eta_hat, denom_floor)
        phi_debiased = float(np.clip((phi_treat_mrp - eta_hat * theta_t + simpson_cov) / denom, 0.0, 1.0))
        return phi_debiased, eta_hat

    @staticmethod
    def optimal_cohort_allocation(
        n_tot: float,
        eps_total: float,
        gap: float,
        m_mismatch: float,
        sigma_obs: float = 0.15,
        delta: float = 1e-5,
        eta_ref: float = 0.30,
        min_frac: float = 0.02,
    ) -> dict[str, float]:
        """Exact convex KKT minimax-optimal 4-cohort split (pi_tr, pi_lo, pi_hi, pi_ae).

        Minimizes sum_k (a_k / pi_k + b_k / pi_k^2) subject to sum_k pi_k = 1 and
        pi_k >= min_frac under parallel composition across 4 disjoint cohorts.
        """
        n_eff = max(float(n_tot), 1.0)
        gap_eff = max(float(gap), 1e-3)
        m_eff = max(float(m_mismatch), 1.0)
        sig_obs_sq = max(float(sigma_obs), 1e-4) ** 2
        eta_cl = float(np.clip(eta_ref, 0.0, 0.95))
        r_theta = 0.10 / max(1.0 - eta_cl, 0.10)
        ctrl_mult = (r_theta / gap_eff) ** 2

        sig_dp = RenyiDPAccountant.calibrate_sigma(float(eps_total), 1, float(delta), 1.0)
        sig_dp_sq = sig_dp ** 2

        a_tr = sig_obs_sq * math.sqrt(m_eff) / n_eff
        b_tr = 0.3125 * sig_dp_sq * m_eff / (n_eff ** 2)
        a_ctrl = ctrl_mult * sig_obs_sq / n_eff
        b_ctrl = ctrl_mult * (0.25 / 0.85) * sig_dp_sq / (n_eff ** 2)
        a_ae = sig_obs_sq / n_eff
        b_ae = (0.1225 / 0.85) * sig_dp_sq / (n_eff ** 2)

        a_vec = (a_tr, a_ctrl, a_ctrl, a_ae)
        b_vec = (b_tr, b_ctrl, b_ctrl, b_ae)
        min_f = min(max(float(min_frac), 0.0), 0.25)

        if min_f >= 0.25 - 1e-12:
            pis = [0.25, 0.25, 0.25, 0.25]
        else:
            def _sum_pi(mu_val: float) -> float:
                return sum(max(min_f, _solve_cubic_pos(mu_val, ak, bk)) for ak, bk in zip(a_vec, b_vec))

            mu_lo = 1e-18
            mu_hi = max(sum(a_vec) + 2.0 * sum(b_vec), 1.0) * 1e4
            while _sum_pi(mu_lo) < 1.0:
                mu_lo *= 0.1
            while _sum_pi(mu_hi) > 1.0:
                mu_hi *= 10.0

            for _ in range(80):
                mu_mid = math.sqrt(mu_lo * mu_hi)
                if _sum_pi(mu_mid) > 1.0:
                    mu_lo = mu_mid
                else:
                    mu_hi = mu_mid
            mu_opt = math.sqrt(mu_lo * mu_hi)
            pis = [max(min_f, _solve_cubic_pos(mu_opt, ak, bk)) for ak, bk in zip(a_vec, b_vec)]
            # Keep exact symmetry between control arms and exact sum == 1.0
            ctrl_avg = 0.5 * (pis[1] + pis[2])
            pis[1] = ctrl_avg
            pis[2] = ctrl_avg
            rem = 1.0 - sum(pis)
            # Absorb tiny floating-point residual (<1e-12) into largest unconstrained arm
            idx_max = max(range(4), key=lambda i: pis[i])
            pis[idx_max] = max(min_f, pis[idx_max] + rem)

        obj = sum(ak / pk + bk / (pk ** 2) for ak, bk, pk in zip(a_vec, b_vec, pis))
        return {
            "pi_tr": float(pis[0]),
            "pi_lo": float(pis[1]),
            "pi_hi": float(pis[2]),
            "pi_ae": float(pis[3]),
            "expected_mse_proxy": float(obj / max((1.0 - eta_cl) ** 2, 1e-4)),
            "sigma_dp_ref": float(sig_dp),
        }


# ==============================================================================
# 6. Multivariate Covariance-Preserving MRP & Factor-DP-MRP + W2
# ==============================================================================

def _dp_ledoit_wolf_shrink(
    raw_cov: np.ndarray,
    prior_cov: np.ndarray,
    nc: float,
    sig_cov: float,
    sig_n: float,
    z_mean: np.ndarray,
    d: int,
    pool_delta_sq: float | None = None,
    max_eig: float = 0.25,
) -> np.ndarray:
    """True DP-aware Frobenius-optimal Ledoit-Wolf shrinkage (pure DP post-processing)."""
    f_mat = 0.5 * (prior_cov + prior_cov.T)
    s_mat = 0.5 * (raw_cov + raw_cov.T)
    nc_eff = max(float(nc), 1.0)

    # Exact Frobenius DP noise risk + Wishart sampling risk
    mz = f_mat + np.outer(z_mean, z_mean)
    beta_dp = ((float(d) ** 2) * (sig_cov ** 2) + (sig_n ** 2) * float(np.sum(mz * mz))) / (nc_eff ** 2)
    tr_f = float(np.trace(f_mat))
    tr_f2 = float(np.sum(f_mat * f_mat))
    beta_samp = (tr_f2 + tr_f * tr_f) / nc_eff
    beta_tot = max(beta_samp + beta_dp, 1e-12)

    dist_sq = float(np.sum((s_mat - f_mat) ** 2))
    delta_cell = max(dist_sq - beta_tot, 0.0)
    if pool_delta_sq is not None:
        delta_sq = max(0.5 * float(pool_delta_sq) + 0.5 * delta_cell, 1e-9)
    else:
        delta_sq = max(delta_cell, 1e-9)

    lam = delta_sq / (delta_sq + beta_tot)
    ev, evec = np.linalg.eigh(s_mat)
    raw_spd = evec @ np.diag(np.clip(ev, 1e-5, max_eig)) @ evec.T
    cov_out = lam * raw_spd + (1.0 - lam) * f_mat
    return 0.5 * (cov_out + cov_out.T)


class MultivariateCovarianceMRP:
    """Jointly calibrates multi-dimensional behavioral mean vector mu and SPD covariance Sigma."""

    @staticmethod
    def gaussian_w2(mu1: np.ndarray, cov1: np.ndarray, mu2: np.ndarray, cov2: np.ndarray) -> float:
        """Exact 2-Wasserstein distance W2 between N(mu1, cov1) and N(mu2, cov2)."""
        diff = np.asarray(mu1, dtype=np.float64) - np.asarray(mu2, dtype=np.float64)
        mean_term = float(np.dot(diff, diff))

        w1, v1 = np.linalg.eigh(0.5 * (cov1 + cov1.T))
        s1_half = v1 @ np.diag(np.sqrt(np.maximum(w1, 1e-12))) @ v1.T
        inner = s1_half @ (0.5 * (cov2 + cov2.T)) @ s1_half
        wi, _ = np.linalg.eigh(0.5 * (inner + inner.T))
        tr_term = float(np.trace(cov1) + np.trace(cov2) - 2.0 * np.sum(np.sqrt(np.maximum(wi, 1e-12))))
        return float(math.sqrt(max(mean_term + tr_term, 0.0)))

    @staticmethod
    def fit_multivariate_mrp(
        Y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior_mu: np.ndarray,
        prior_cov: np.ndarray,
        kappa_mu: float = 10.0,
        kappa_cov: float = 25.0,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        shrinkage: str = "dp_ledoit_wolf",
    ) -> tuple[np.ndarray, np.ndarray]:
        """Post-stratify joint mean & total covariance via Law of Total Covariance:
            Sigma_total = sum_c w_c Sigma_c + sum_c w_c (mu_c - mu)(mu_c - mu)^T
        with true DP-aware Frobenius-optimal Ledoit-Wolf shrinkage (or legacy "linear").

        Strict DP Mode (sigma_dp > 0):
          Centers observations Z_i = Y_i - 0.5 in [-0.5, 0.5]^d with exact upper-triangular
          L2 sensitivity Delta_cov = 0.25 * sqrt(d(d+1)/2), Delta_mu = 0.5 * sqrt(d),
          Delta_n = 1.0 under exact RDP split (0.50, 0.35, 0.15). Uses unclipped cnt_noisy,
          1.5*sig_n occupancy gating, and exact count-noise variance in var_mu.
        """
        if shrinkage not in {"dp_ledoit_wolf", "linear"}:
            raise ValueError(f"Unknown shrinkage mode: {shrinkage!r}")

        prior_mu_arr = np.asarray(prior_mu, dtype=np.float64).ravel()
        d = len(prior_mu_arr)
        prior_cov_arr = _validate_spd_prior_cov(prior_cov, d)
        w_arr = _normalize_strata_weights(weights)
        n_strata = len(w_arr)

        Y_raw = np.asarray(Y, dtype=np.float64)
        Y_arr = Y_raw.reshape(-1, d) if (Y_raw.ndim == 1 or Y_raw.size == 0) else Y_raw
        s_arr = np.asarray(strata, dtype=np.int64).ravel()
        dp_mode = _validate_sigma_dp(sigma_dp)

        if not dp_mode and Y_arr.shape[0] == 0:
            return prior_mu_arr.copy(), prior_cov_arr.copy()

        Y_clip = _sanitize_bounded(Y_arr, 0.0, 1.0, nan_fill=0.5)
        Z = Y_clip - 0.5

        mu_cells = np.zeros((n_strata, d), dtype=np.float64)
        cov_within = np.zeros((d, d), dtype=np.float64)

        if dp_mode:
            if rng is None:
                rng = np.random.default_rng()
            iu = np.triu_indices(d)
            m_tri = d * (d + 1) // 2
            sens_mu = 0.5 * math.sqrt(float(d))
            sens_cov = 0.25 * math.sqrt(float(m_tri))
            sig_mu, sig_cov, sig_n = RenyiDPAccountant.split_sigmas(
                sigma_dp, (0.50, 0.35, 0.15), (sens_mu, sens_cov, 1.0)
            )
            cnt_noisy = np.zeros(n_strata, dtype=np.float64)
            zsum_p = np.zeros((n_strata, d), dtype=np.float64)
            zzsum_p = np.zeros((n_strata, d, d), dtype=np.float64)
            for c in range(n_strata):
                Zc = Z[s_arr == c] if Z.shape[0] > 0 else Z
                nc = Zc.shape[0]
                cnt_noisy[c] = float(nc) + float(rng.normal(0.0, sig_n))
                zsum_p[c] = (Zc.sum(axis=0) if nc > 0 else np.zeros(d)) + rng.normal(0.0, sig_mu, size=d)
                outer_raw = (Zc.T @ Zc) if nc > 0 else np.zeros((d, d))
                noise_vec = rng.normal(0.0, sig_cov, size=m_tri)
                noise_sym = np.zeros((d, d), dtype=np.float64)
                noise_sym[iu] = noise_vec
                noise_sym = noise_sym + np.triu(noise_sym, 1).T
                zzsum_p[c] = outer_raw + noise_sym

            # Pure DP post-processed global mean anchor
            pop_w = 0.0
            pop_v = np.zeros(d, dtype=np.float64)
            thresh_anc = max(10.0, 2.0 * max(sig_n, sig_mu / max(math.sqrt(float(d)), 1.0)))
            for c in range(n_strata):
                if cnt_noisy[c] >= thresh_anc:
                    pop_w += w_arr[c]
                    pop_v += w_arr[c] * np.clip(0.5 + zsum_p[c] / cnt_noisy[c], 0.0, 1.0)
            if pop_w > 0.25:
                anc_mu = 0.75 * (pop_v / pop_w) + 0.25 * prior_mu_arr
            else:
                tot_n = float(cnt_noisy.sum())
                if tot_n >= max(5.0, 1.5 * math.sqrt(float(n_strata)) * sig_n):
                    raw_g = np.clip(0.5 + zsum_p.sum(axis=0) / tot_n, 0.0, 1.0)
                    var_g = (0.025 * tot_n + n_strata * (sig_mu ** 2 + 0.25 * (sig_n ** 2))) / (tot_n ** 2)
                    wg = 0.015 / (0.015 + var_g)
                    anc_mu = np.clip(wg * raw_g + (1.0 - wg) * prior_mu_arr, 0.0, 1.0)
                else:
                    anc_mu = prior_mu_arr.copy()

            occ_gate = max(2.0, 1.5 * sig_n)
            tr_f = float(np.trace(prior_cov_arr))
            tr_f2 = float(np.sum(prior_cov_arr * prior_cov_arr))

            # Pass 1: cell means and pooled excess signal for DP Ledoit-Wolf
            raw_covs: dict[int, tuple[np.ndarray, float, np.ndarray]] = {}
            pool_num = 0.0
            pool_den = 0.0
            for c in range(n_strata):
                nc = float(cnt_noisy[c])
                if nc < occ_gate:
                    mu_cells[c] = anc_mu
                else:
                    raw_mu = np.clip(0.5 + zsum_p[c] / nc, 0.0, 1.0)
                    var_mu = 0.025 / nc + ((sig_mu ** 2) + ((anc_mu - 0.5) ** 2) * (sig_n ** 2)) / (nc ** 2)
                    w_mu = 0.015 / (0.015 + var_mu)
                    mu_cells[c] = np.clip(w_mu * raw_mu + (1.0 - w_mu) * anc_mu, 0.0, 1.0)

                    z_mean_c = mu_cells[c] - 0.5
                    raw_cov = zzsum_p[c] / nc - np.outer(z_mean_c, z_mean_c)
                    raw_covs[c] = (raw_cov, nc, z_mean_c)

                    mz = prior_cov_arr + np.outer(z_mean_c, z_mean_c)
                    beta_dp = ((float(d) ** 2) * (sig_cov ** 2) + (sig_n ** 2) * float(np.sum(mz * mz))) / (nc ** 2)
                    beta_samp = (tr_f2 + tr_f * tr_f) / nc
                    dist_sq = float(np.sum((0.5 * (raw_cov + raw_cov.T) - prior_cov_arr) ** 2))
                    pool_num += w_arr[c] * (dist_sq - beta_samp - beta_dp)
                    pool_den += w_arr[c]

            pool_delta_sq = max(
                (pool_num / pool_den) if pool_den > 1e-12 else 0.0,
                0.05 * tr_f2,
            )

            # Pass 2: covariance shrinkage
            for c in range(n_strata):
                if c not in raw_covs:
                    cov_c = prior_cov_arr
                else:
                    raw_cov, nc, z_mean_c = raw_covs[c]
                    if shrinkage == "dp_ledoit_wolf":
                        cov_c = _dp_ledoit_wolf_shrink(
                            raw_cov, prior_cov_arr, nc, sig_cov, sig_n, z_mean_c, d,
                            pool_delta_sq=pool_delta_sq, max_eig=0.25 * float(d),
                        )
                    else:
                        ev, evec = np.linalg.eigh(0.5 * (raw_cov + raw_cov.T))
                        raw_spd = evec @ np.diag(np.clip(ev, 1e-5, 0.25)) @ evec.T
                        lam_c = nc / (nc + kappa_cov)
                        cov_c = lam_c * raw_spd + (1.0 - lam_c) * prior_cov_arr
                cov_within += w_arr[c] * cov_c
        else:
            emp_mu = np.mean(Y_clip, axis=0)
            anc_mu = 0.7 * emp_mu + 0.3 * prior_mu_arr
            for c in range(n_strata):
                Yc = Y_clip[s_arr == c]
                nc = Yc.shape[0]
                if nc == 0:
                    mu_cells[c] = anc_mu
                    cov_c = prior_cov_arr
                else:
                    mu_cells[c] = np.clip((Yc.sum(axis=0) + kappa_mu * anc_mu) / (nc + kappa_mu), 0.0, 1.0)
                    if nc >= d + 2:
                        emp_cov_c = np.atleast_2d(np.cov(Yc, rowvar=False, ddof=1))
                        if shrinkage == "dp_ledoit_wolf":
                            xc = Yc - Yc.mean(axis=0, keepdims=True)
                            r2 = np.sum(xc * xc, axis=1)
                            beta_samp = max((float(np.mean(r2 * r2)) - float(np.sum(emp_cov_c ** 2))) / float(nc), 1e-12)
                            dist_sq = float(np.sum((emp_cov_c - prior_cov_arr) ** 2))
                            delta_sq = max(dist_sq - beta_samp, 0.0)
                            lam_c = delta_sq / (delta_sq + beta_samp) if (delta_sq + beta_samp) > 0.0 else 0.0
                        else:
                            lam_c = nc / (nc + kappa_cov)
                        cov_c = lam_c * emp_cov_c + (1.0 - lam_c) * prior_cov_arr
                    else:
                        cov_c = prior_cov_arr
                cov_within += w_arr[c] * cov_c

        mu_post = np.sum(w_arr[:, None] * mu_cells, axis=0)
        diffs = mu_cells - mu_post[None, :]
        cov_between = (diffs.T * w_arr[None, :]) @ diffs
        cov_post = cov_within + cov_between
        eigv, eigvec = np.linalg.eigh(0.5 * (cov_post + cov_post.T))
        cov_post = eigvec @ np.diag(np.maximum(eigv, 1e-6)) @ eigvec.T
        return mu_post, cov_post

    @staticmethod
    def fit_factor_dp_mrp(
        Y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior_mu: np.ndarray,
        prior_cov: np.ndarray,
        rank: int = 2,
        kappa_mu: float = 10.0,
        kappa_cov: float = 25.0,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        factor_clip_mult: float = 1.0,
    ) -> dict[str, np.ndarray | float | int]:
        """Delegate to FactorDPMRP.fit for low-rank DP-PCA covariance MRP."""
        return FactorDPMRP.fit(
            Y,
            strata,
            weights,
            prior_mu,
            prior_cov,
            rank=rank,
            kappa_mu=kappa_mu,
            kappa_cov=kappa_cov,
            sigma_dp=sigma_dp,
            rng=rng,
            factor_clip_mult=factor_clip_mult,
        )


class FactorDPMRP:
    """Low-Rank DP-PCA + Per-Cell r x r Projected Factor Covariance + Diagonal Residual MRP.

    Breaks the O(d^2 M_L / (N*eps)^2) DP covariance curse by reducing per-cell covariance
    DP complexity to O((r^2 + d) M_L / (N*eps)^2) while learning the global rank-r factor
    subspace U in R^{d x r} once across all N samples (zero M_L amplification).
    """

    @staticmethod
    def fit(
        Y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior_mu: np.ndarray,
        prior_cov: np.ndarray,
        rank: int = 2,
        kappa_mu: float = 10.0,
        kappa_cov: float = 25.0,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        factor_clip_mult: float = 1.0,
    ) -> dict[str, np.ndarray | float | int]:
        prior_mu_arr = np.asarray(prior_mu, dtype=np.float64).ravel()
        d = len(prior_mu_arr)
        prior_cov_arr = _validate_spd_prior_cov(prior_cov, d)
        r = max(1, min(int(rank), d))
        w_arr = _normalize_strata_weights(weights)
        n_strata = len(w_arr)

        Y_raw = np.asarray(Y, dtype=np.float64)
        Y_arr = Y_raw.reshape(-1, d) if (Y_raw.ndim == 1 or Y_raw.size == 0) else Y_raw
        s_arr = np.asarray(strata, dtype=np.int64).ravel()
        dp_mode = _validate_sigma_dp(sigma_dp)

        if not dp_mode and Y_arr.shape[0] == 0:
            ev_p, evec_p = np.linalg.eigh(prior_cov_arr)
            u_prior = evec_p[:, -r:][:, ::-1]
            tr_p = max(float(np.trace(prior_cov_arr)), 1e-12)
            evr_p = float(np.clip(np.trace(u_prior.T @ prior_cov_arr @ u_prior) / tr_p, 0.0, 1.0))
            return {
                "mu": prior_mu_arr.copy(),
                "cov": prior_cov_arr.copy(),
                "factors": u_prior,
                "rank": int(r),
                "cov_within": prior_cov_arr.copy(),
                "cov_between": np.zeros((d, d), dtype=np.float64),
                "explained_variance_ratio": evr_p,
            }

        Y_clip = _sanitize_bounded(Y_arr, 0.0, 1.0, nan_fill=0.5)
        Z = Y_clip - 0.5
        mu_cells = np.zeros((n_strata, d), dtype=np.float64)
        cov_within = np.zeros((d, d), dtype=np.float64)

        if dp_mode:
            if rng is None:
                rng = np.random.default_rng()
            iu_d = np.triu_indices(d)
            m_d = d * (d + 1) // 2
            iu_r = np.triu_indices(r)
            m_r = r * (r + 1) // 2
            b_f = min(0.5 * math.sqrt(float(d)), 0.5 * math.sqrt(float(r)) * max(float(factor_clip_mult), 0.25))

            sens_mu = 0.5 * math.sqrt(float(d))
            sens_g = 0.25 * math.sqrt(float(m_d))
            sens_f = b_f ** 2
            sens_d = 0.125 * math.sqrt(float(d))

            # Exact 5-mechanism RDP split (0.12 + 0.38 + 0.22 + 0.16 + 0.12 == 1.00)
            sig_n, sig_mu, sig_g, sig_f, sig_d = RenyiDPAccountant.split_sigmas(
                sigma_dp,
                (0.12, 0.38, 0.22, 0.16, 0.12),
                (1.0, sens_mu, sens_g, sens_f, sens_d),
            )

            # Mechanisms 1 & 2: per-stratum counts and centered sums
            cnt_noisy = np.zeros(n_strata, dtype=np.float64)
            zsum_p = np.zeros((n_strata, d), dtype=np.float64)
            for c in range(n_strata):
                Zc = Z[s_arr == c] if Z.shape[0] > 0 else Z
                nc = Zc.shape[0]
                cnt_noisy[c] = float(nc) + float(rng.normal(0.0, sig_n))
                zsum_p[c] = (Zc.sum(axis=0) if nc > 0 else np.zeros(d)) + rng.normal(0.0, sig_mu, size=d)

            # Mechanism 3: global upper-triangular second moment G (zero M_L amplification)
            g_raw = (Z.T @ Z) if Z.shape[0] > 0 else np.zeros((d, d), dtype=np.float64)
            noise_g_vec = rng.normal(0.0, sig_g, size=m_d)
            noise_g = np.zeros((d, d), dtype=np.float64)
            noise_g[iu_d] = noise_g_vec
            noise_g = noise_g + np.triu(noise_g, 1).T
            g_p = g_raw + noise_g

            tot_n = float(cnt_noisy.sum())
            if tot_n >= max(10.0, 1.5 * math.sqrt(float(n_strata)) * sig_n):
                tot_z = zsum_p.sum(axis=0) / tot_n
                raw_g = g_p / tot_n - np.outer(tot_z, tot_z)
                glob_spd = _dp_ledoit_wolf_shrink(
                    raw_g, prior_cov_arr, tot_n, sig_g, math.sqrt(float(n_strata)) * sig_n, tot_z, d, max_eig=0.25 * float(d)
                )
            else:
                glob_spd = prior_cov_arr.copy()

            _, eigvec_g = np.linalg.eigh(0.5 * (glob_spd + glob_spd.T))
            u_hat = eigvec_g[:, -r:][:, ::-1]
            anc_cov = glob_spd

            # Mechanisms 4 & 5 (adaptive sequential after U_hat): per-stratum r x r factor cov + centered diagonal
            if Z.shape[0] > 0:
                f_proj = Z @ u_hat
                f_norms = np.linalg.norm(f_proj, axis=1, keepdims=True)
                f_clip = f_proj * np.minimum(1.0, b_f / np.maximum(f_norms, 1e-12))
                q_centered = (Z * Z) - 0.125
            else:
                f_clip = np.zeros((0, r), dtype=np.float64)
                q_centered = np.zeros((0, d), dtype=np.float64)

            f_p = np.zeros((n_strata, r, r), dtype=np.float64)
            q_p = np.zeros((n_strata, d), dtype=np.float64)
            for c in range(n_strata):
                mask = s_arr == c
                fc = f_clip[mask] if Z.shape[0] > 0 else f_clip
                qc = q_centered[mask] if Z.shape[0] > 0 else q_centered
                f_raw_c = (fc.T @ fc) if fc.shape[0] > 0 else np.zeros((r, r), dtype=np.float64)
                nf_vec = rng.normal(0.0, sig_f, size=m_r)
                nf_sym = np.zeros((r, r), dtype=np.float64)
                nf_sym[iu_r] = nf_vec
                nf_sym = nf_sym + np.triu(nf_sym, 1).T
                f_p[c] = f_raw_c + nf_sym
                q_p[c] = (qc.sum(axis=0) if qc.shape[0] > 0 else np.zeros(d)) + rng.normal(0.0, sig_d, size=d)

            # Pure DP post-processing reconstruction
            occ_gate = max(2.0, 1.5 * sig_n)
            pop_w = 0.0
            pop_v = np.zeros(d, dtype=np.float64)
            thresh_anc = max(10.0, 2.0 * max(sig_n, sig_mu / max(math.sqrt(float(d)), 1.0)))
            for c in range(n_strata):
                if cnt_noisy[c] >= thresh_anc:
                    pop_w += w_arr[c]
                    pop_v += w_arr[c] * np.clip(0.5 + zsum_p[c] / cnt_noisy[c], 0.0, 1.0)
            if pop_w > 0.25:
                anc_mu = 0.75 * (pop_v / pop_w) + 0.25 * prior_mu_arr
            elif tot_n >= max(5.0, 1.5 * math.sqrt(float(n_strata)) * sig_n):
                raw_gm = np.clip(0.5 + zsum_p.sum(axis=0) / tot_n, 0.0, 1.0)
                var_gm = (0.025 * tot_n + n_strata * (sig_mu ** 2 + 0.25 * (sig_n ** 2))) / (tot_n ** 2)
                wgm = 0.015 / (0.015 + var_gm)
                anc_mu = np.clip(wgm * raw_gm + (1.0 - wgm) * prior_mu_arr, 0.0, 1.0)
            else:
                anc_mu = prior_mu_arr.copy()

            anc_cov_f = 0.5 * (u_hat.T @ anc_cov @ u_hat + (u_hat.T @ anc_cov @ u_hat).T)
            anc_diag_res = np.maximum(np.diag(anc_cov) - np.diag(u_hat @ anc_cov_f @ u_hat.T), 1e-5)

            for c in range(n_strata):
                nc = float(cnt_noisy[c])
                if nc < occ_gate:
                    mu_cells[c] = anc_mu
                    cov_c = anc_cov
                else:
                    raw_mu = np.clip(0.5 + zsum_p[c] / nc, 0.0, 1.0)
                    var_mu = 0.025 / nc + ((sig_mu ** 2) + ((anc_mu - 0.5) ** 2) * (sig_n ** 2)) / (nc ** 2)
                    w_mu = 0.015 / (0.015 + var_mu)
                    mu_cells[c] = np.clip(w_mu * raw_mu + (1.0 - w_mu) * anc_mu, 0.0, 1.0)

                    z_mc = mu_cells[c] - 0.5
                    f_mc = u_hat.T @ z_mc
                    raw_cov_f = f_p[c] / nc - np.outer(f_mc, f_mc)
                    cov_f_c = _dp_ledoit_wolf_shrink(
                        raw_cov_f, anc_cov_f, nc, sig_f, sig_n, f_mc, r, max_eig=0.25 * float(r)
                    )

                    raw_var_d = np.clip(0.125 + q_p[c] / nc - (z_mc ** 2), 1e-5, 0.25)
                    fac_diag = np.diag(u_hat @ cov_f_c @ u_hat.T)
                    raw_res_d = np.clip(raw_var_d - fac_diag, 1e-5, 0.25)
                    beta_dp_d = ((sig_d ** 2) + (0.125 ** 2) * (sig_n ** 2)) / (nc ** 2)
                    beta_samp_d = 2.0 * (anc_diag_res ** 2) / nc
                    dist_d = np.maximum((raw_res_d - anc_diag_res) ** 2 - beta_dp_d - beta_samp_d, 1e-7)
                    lam_d = dist_d / (dist_d + beta_dp_d + beta_samp_d)
                    diag_res_c = np.maximum(lam_d * raw_res_d + (1.0 - lam_d) * anc_diag_res, 1e-5)
                    cov_c = u_hat @ cov_f_c @ u_hat.T + np.diag(diag_res_c)
                cov_within += w_arr[c] * cov_c
        else:
            emp_mu = np.mean(Y_clip, axis=0)
            anc_mu = 0.7 * emp_mu + 0.3 * prior_mu_arr
            if Y_clip.shape[0] >= 2:
                emp_glob_cov = np.atleast_2d(np.cov(Y_clip, rowvar=False, ddof=1))
            else:
                emp_glob_cov = prior_cov_arr.copy()
            _, eigvec_g = np.linalg.eigh(0.5 * (emp_glob_cov + emp_glob_cov.T))
            u_hat = eigvec_g[:, -r:][:, ::-1]
            prior_cov_f = 0.5 * (u_hat.T @ prior_cov_arr @ u_hat + (u_hat.T @ prior_cov_arr @ u_hat).T)
            prior_diag_res = np.maximum(np.diag(prior_cov_arr) - np.diag(u_hat @ prior_cov_f @ u_hat.T), 1e-5)

            for c in range(n_strata):
                Yc = Y_clip[s_arr == c]
                nc = Yc.shape[0]
                if nc == 0:
                    mu_cells[c] = anc_mu
                    cov_c = prior_cov_arr
                else:
                    mu_cells[c] = np.clip((Yc.sum(axis=0) + kappa_mu * anc_mu) / (nc + kappa_mu), 0.0, 1.0)
                    if nc >= r + 2:
                        Fc = Yc @ u_hat
                        emp_cov_f = np.atleast_2d(np.cov(Fc, rowvar=False, ddof=1))
                        xf = Fc - Fc.mean(axis=0, keepdims=True)
                        r2_f = np.sum(xf * xf, axis=1)
                        beta_f = max((float(np.mean(r2_f * r2_f)) - float(np.sum(emp_cov_f ** 2))) / float(nc), 1e-12)
                        dist_f = float(np.sum((emp_cov_f - prior_cov_f) ** 2))
                        delta_f = max(dist_f - beta_f, 0.0)
                        lam_f = delta_f / (delta_f + beta_f) if (delta_f + beta_f) > 0.0 else 0.0
                        cov_f_c = lam_f * emp_cov_f + (1.0 - lam_f) * prior_cov_f

                        emp_var_d = np.var(Yc, axis=0, ddof=1)
                        fac_diag = np.diag(u_hat @ cov_f_c @ u_hat.T)
                        raw_res_d = np.maximum(emp_var_d - fac_diag, 1e-5)
                        lam_d = float(nc) / (float(nc) + kappa_cov)
                        diag_res_c = np.maximum(lam_d * raw_res_d + (1.0 - lam_d) * prior_diag_res, 1e-5)
                        cov_c = u_hat @ cov_f_c @ u_hat.T + np.diag(diag_res_c)
                    else:
                        cov_c = prior_cov_arr
                cov_within += w_arr[c] * cov_c

        mu_post = np.sum(w_arr[:, None] * mu_cells, axis=0)
        diffs = mu_cells - mu_post[None, :]
        cov_between = (diffs.T * w_arr[None, :]) @ diffs
        cov_post = cov_within + cov_between
        eigv, eigvec = np.linalg.eigh(0.5 * (cov_post + cov_post.T))
        cov_post = eigvec @ np.diag(np.maximum(eigv, 1e-6)) @ eigvec.T
        tr_tot = max(float(np.trace(cov_post)), 1e-12)
        evr = float(np.clip(np.trace(u_hat.T @ cov_post @ u_hat) / tr_tot, 0.0, 1.0))

        return {
            "mu": mu_post,
            "cov": cov_post,
            "factors": u_hat,
            "rank": int(r),
            "cov_within": cov_within,
            "cov_between": cov_between,
            "explained_variance_ratio": evr,
        }

    @staticmethod
    def fit_factor_dp_mrp(
        Y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior_mu: np.ndarray,
        prior_cov: np.ndarray,
        rank: int = 2,
        kappa_mu: float = 10.0,
        kappa_cov: float = 25.0,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        factor_clip_mult: float = 1.0,
    ) -> dict[str, np.ndarray | float | int]:
        """Alias for FactorDPMRP.fit."""
        return FactorDPMRP.fit(
            Y,
            strata,
            weights,
            prior_mu,
            prior_cov,
            rank=rank,
            kappa_mu=kappa_mu,
            kappa_cov=kappa_cov,
            sigma_dp=sigma_dp,
            rng=rng,
            factor_clip_mult=factor_clip_mult,
        )
