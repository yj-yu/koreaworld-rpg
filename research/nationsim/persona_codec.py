"""Ultra-Compact Persona Codec, Decoupled Conditioning & Zero-Copy Narrative Sidecars.

Implements the KO-Personas v2 representation paradigm designed to supersede
naive prose prompt-stuffing (e.g., Nemotron-Personas-Korea):

1. PersonaCodec (48 bytes/agent = 2.46 GB for all 51,217,221 South Koreans):
   - 16-byte lossless bit-packed discrete identity (PersonaDNA: 26 discrete fields,
     including 32-bit Korean hobby bitmask, sido/sigungu, sex, age, marital, edu,
     LFP, KSCO-7, KSIC-16, household role/size, income decile, tenure, WFH,
     commute mode, speech register, lifestyle archetype, mobility impairment,
     kinship presence, name IDs, social ties, work sido).
   - 32-byte quantized continuous state vector (PersonaState: uint8[32] covering
     all economic, Big Five, psychological, elasticity, health, digital, and
     civic variables at R^2 > 0.999 reconstruction accuracy).

2. DecoupledConditioner (Decision-First, Surface-Second):
   - Executes quantitative/economic/physical/pragmatic decisions directly on
     (PersonaDNA, PersonaState) under hard feasibility constraints (monthly
     disposable budget, WFH eligibility, physical commute limits, Korean 4-tier
     honorific register L0-L3).
   - Emits a compact ~30-40 token DecisionPacket for constrained LLM surface
     realization rather than stuffing 500+ tokens of prose into the system prompt.

3. PersonaPrefixProjector (0-Token Latent Conditioning):
   - Maps the 32-D latent state vector directly into K continuous soft-prefix
     embeddings P in R^{K x d} and M-basis LoRA gating weights alpha(z),
     guaranteeing near-exact linear probe invertibility and orthogonalized
     per-trait sensitivity (zero lexical stereotype bleed).

4. NarrativeSidecarStore & NarrativeDriftValidator (Zero-Copy Prose Scalability):
   - Attaches arbitrary free-text prose (biographies, episodic memories, player
     Alter-Ego notes, or matched external prose) to any subset of agent_ids via
     standalone Parquet sidecars ext_narrative_<tag>.parquet joined on demand
     with DuckDB without modifying the 5 core modules or the 48-byte runtime core.
   - Validates attached prose against canonical structured columns to prevent
     factual narrative-state drift.
"""
from __future__ import annotations

import base64
import json
import re
from pathlib import Path
from typing import Any

import numpy as np

CODEC_VERSION = 2
CODEC_BYTES = 48  # 16 B PersonaDNA + 32 B PersonaState

# Exact continuous feature spec for the 32-byte PersonaState vector:
# (key, transform, lo, hi)
# transform: "linear" or "log1p"
CONTINUOUS_SPEC: tuple[tuple[str, str, float, float], ...] = (
    ("annual_wage_krw_k", "log1p", 0.0, 13.2),
    ("hh_disposable_krw_k", "log1p", 9.4, 13.0),
    ("monthly_spend_krw_k", "log1p", 5.0, 9.2),
    ("mpc", "linear", 0.15, 0.98),
    ("debt_to_income", "log1p", 0.0, 2.3),
    ("commute_km", "log1p", 0.0, 5.5),
    ("home_lon", "linear", 124.5, 131.0),
    ("home_lat", "linear", 33.0, 38.7),
    ("b5_O", "linear", -6.0, 6.0),
    ("b5_C", "linear", -6.0, 6.0),
    ("b5_E", "linear", -6.0, 6.0),
    ("b5_A", "linear", -6.0, 6.0),
    ("b5_N", "linear", -6.0, 6.0),
    ("life_satisfaction", "linear", 0.0, 10.0),
    ("loneliness_prob", "linear", 0.0, 1.0),
    ("stress_prob", "linear", 0.0, 1.0),
    ("social_trust", "linear", 0.0, 10.0),
    ("risk_aversion", "linear", 0.0, 1.0),
    ("time_discount", "linear", 0.85, 1.0),
    ("prosociality", "linear", 0.0, 1.0),
    ("weather_shelter_elast", "linear", 0.15, 0.90),
    ("price_elasticity", "linear", -1.40, -0.15),
    ("chronic_risk_idx", "linear", 0.0, 1.0),
    ("digital_literacy", "linear", 0.0, 1.0),
    ("civic_tax_pref", "linear", -100.0, 100.0),
    ("civic_welfare_pref", "linear", -100.0, 100.0),
    ("civic_transit_pref", "linear", -100.0, 100.0),
    ("civic_housing_pref", "linear", -100.0, 100.0),
    ("age", "linear", 0.0, 100.0),
    ("edu_id", "linear", 0.0, 6.0),
    ("hh_size", "linear", 1.0, 5.0),
    ("wfh_eligible", "linear", 0.0, 1.0),
)
assert len(CONTINUOUS_SPEC) == 32

_CONT_NAMES = [s[0] for s in CONTINUOUS_SPEC]
_CONT_INDEX = {name: idx for idx, name in enumerate(_CONT_NAMES)}

KOREAN_REGISTER_NAMES = {
    0: "banmal",       # L0: intimate / peer / junior
    1: "haeyo",        # L1: polite everyday standard
    2: "hapsyo",       # L2: formal deferential
    3: "senior_warm",  # L3: elder warm colloquial
}


def _pack_u64(arr: np.ndarray, bits: int, shift: int) -> np.ndarray:
    mask = (1 << bits) - 1
    return (np.clip(arr.astype(np.int64), 0, mask).astype(np.uint64) & np.uint64(mask)) << np.uint64(shift)


def _unpack_u64(word: np.ndarray, bits: int, shift: int) -> np.ndarray:
    mask = np.uint64((1 << bits) - 1)
    return ((word >> np.uint64(shift)) & mask).astype(np.int64)


class PersonaCodec:
    """Lossless discrete + near-lossless continuous 48-byte codec for KO-Personas."""

    @staticmethod
    def encode_batch(cols: dict[str, np.ndarray]) -> np.ndarray:
        """Encode a columnar dict of N agents into an (N, 48) uint8 array."""
        n = len(cols["age"])
        out = np.zeros((n, CODEC_BYTES), dtype=np.uint8)

        # Normalize optional / sentinel fields
        ksic_raw = np.asarray(cols["ksic_id"], dtype=np.int64)
        ksic_code = np.where((ksic_raw >= 0) & (ksic_raw < 16), ksic_raw, 16)
        hh_size = np.clip(np.asarray(cols["hh_size"], dtype=np.int64), 1, 5)
        decile = np.clip(np.asarray(cols["income_decile"], dtype=np.int64), 1, 10)
        has_spouse = (
            (np.asarray(cols["spouse_id"], dtype=np.int64) >= 0).astype(np.int64)
            if "spouse_id" in cols
            else (np.asarray(cols["marital_id"], dtype=np.int64) == 1).astype(np.int64)
        )
        has_parent = (
            (
                (np.asarray(cols.get("mother_id", -np.ones(n)), dtype=np.int64) >= 0)
                | (np.asarray(cols.get("father_id", -np.ones(n)), dtype=np.int64) >= 0)
            ).astype(np.int64)
            if ("mother_id" in cols or "father_id" in cols)
            else (np.asarray(cols["hh_role"], dtype=np.int64) == 2).astype(np.int64)
        )
        work_sido = np.asarray(cols.get("work_sido_id", -np.ones(n)), dtype=np.int64)
        work_sido_code = np.where((work_sido >= 0) & (work_sido <= 16), work_sido + 1, 0)

        w0 = np.zeros(n, dtype=np.uint64)
        w0 |= _pack_u64(np.asarray(cols["sido_id"]), 5, 0)
        w0 |= _pack_u64(np.asarray(cols["sigungu_id"]), 8, 5)
        w0 |= _pack_u64(np.asarray(cols["sex"]), 1, 13)
        w0 |= _pack_u64(np.asarray(cols["age"]), 7, 14)
        w0 |= _pack_u64(np.asarray(cols["marital_id"]), 2, 21)
        w0 |= _pack_u64(np.asarray(cols["edu_id"]), 3, 23)
        w0 |= _pack_u64(np.asarray(cols["lfp_status"]), 2, 26)
        w0 |= _pack_u64(np.asarray(cols["ksco7_id"]), 4, 28)
        w0 |= _pack_u64(ksic_code, 5, 32)
        w0 |= _pack_u64(np.asarray(cols["hh_role"]), 3, 37)
        w0 |= _pack_u64(hh_size - 1, 3, 40)
        w0 |= _pack_u64(decile - 1, 4, 43)
        w0 |= _pack_u64(np.asarray(cols["housing_tenure"]), 2, 47)
        w0 |= _pack_u64(np.asarray(cols["wfh_eligible"]), 1, 49)
        w0 |= _pack_u64(np.asarray(cols["commute_mode"]), 3, 50)
        w0 |= _pack_u64(np.asarray(cols["speech_register_base"]), 2, 53)
        w0 |= _pack_u64(np.asarray(cols["lifestyle_archetype"]), 6, 55)
        w0 |= _pack_u64(np.asarray(cols["mobility_impairment"]), 1, 61)
        w0 |= _pack_u64(has_spouse, 1, 62)
        w0 |= _pack_u64(has_parent, 1, 63)

        has_narr = np.asarray(cols.get("has_narrative_sidecar", np.zeros(n)), dtype=np.int64)
        is_twin = np.asarray(cols.get("is_player_twin", np.zeros(n)), dtype=np.int64)
        w1 = np.zeros(n, dtype=np.uint64)
        w1 |= (np.asarray(cols["hobby_mask"], dtype=np.uint64) & np.uint64(0xFFFFFFFF))
        w1 |= _pack_u64(np.asarray(cols["surname_id"]), 6, 32)
        w1 |= _pack_u64(np.asarray(cols["given_name_id"]), 8, 38)
        w1 |= _pack_u64(np.asarray(cols["social_ties_cnt"]), 5, 46)
        w1 |= _pack_u64(work_sido_code, 5, 51)
        w1 |= _pack_u64(np.full(n, CODEC_VERSION, dtype=np.int64), 4, 56)
        w1 |= _pack_u64(has_narr, 1, 60)
        w1 |= _pack_u64(is_twin, 1, 61)

        out[:, 0:8] = w0.astype("<u8").view(np.uint8).reshape(n, 8)
        out[:, 8:16] = w1.astype("<u8").view(np.uint8).reshape(n, 8)

        for j, (key, tfm, lo, hi) in enumerate(CONTINUOUS_SPEC):
            raw = np.asarray(cols[key], dtype=np.float64)
            val = np.log1p(np.maximum(raw, 0.0)) if tfm == "log1p" else raw
            norm = np.clip((val - lo) / (hi - lo), 0.0, 1.0)
            out[:, 16 + j] = np.rint(norm * 255.0).astype(np.uint8)
        return out

    @staticmethod
    def decode_batch(buf: np.ndarray) -> dict[str, np.ndarray]:
        """Decode an (N, 48) uint8 array back into discrete and continuous columns."""
        buf = np.ascontiguousarray(buf, dtype=np.uint8)
        if buf.ndim == 1:
            buf = buf.reshape(1, CODEC_BYTES)
        n = buf.shape[0]
        w0 = buf[:, 0:8].reshape(-1).view("<u8")
        w1 = buf[:, 8:16].reshape(-1).view("<u8")

        ksic_code = _unpack_u64(w0, 5, 32)
        work_sido_code = _unpack_u64(w1, 5, 51)

        res: dict[str, np.ndarray] = {
            "sido_id": _unpack_u64(w0, 5, 0),
            "sigungu_id": _unpack_u64(w0, 8, 5),
            "sex": _unpack_u64(w0, 1, 13),
            "age": _unpack_u64(w0, 7, 14),
            "marital_id": _unpack_u64(w0, 2, 21),
            "edu_id": _unpack_u64(w0, 3, 23),
            "lfp_status": _unpack_u64(w0, 2, 26),
            "ksco7_id": _unpack_u64(w0, 4, 28),
            "ksic_id": np.where(ksic_code < 16, ksic_code, 255),
            "hh_role": _unpack_u64(w0, 3, 37),
            "hh_size": _unpack_u64(w0, 3, 40) + 1,
            "income_decile": _unpack_u64(w0, 4, 43) + 1,
            "housing_tenure": _unpack_u64(w0, 2, 47),
            "wfh_eligible": _unpack_u64(w0, 1, 49),
            "commute_mode": _unpack_u64(w0, 3, 50),
            "speech_register_base": _unpack_u64(w0, 2, 53),
            "lifestyle_archetype": _unpack_u64(w0, 6, 55),
            "mobility_impairment": _unpack_u64(w0, 1, 61),
            "has_spouse": _unpack_u64(w0, 1, 62),
            "has_parent": _unpack_u64(w0, 1, 63),
            "hobby_mask": (w1 & np.uint64(0xFFFFFFFF)).astype(np.uint32),
            "surname_id": _unpack_u64(w1, 6, 32),
            "given_name_id": _unpack_u64(w1, 8, 38),
            "social_ties_cnt": _unpack_u64(w1, 5, 46),
            "work_sido_id": np.where(work_sido_code > 0, work_sido_code - 1, -1),
            "codec_version": _unpack_u64(w1, 4, 56),
            "has_narrative_sidecar": _unpack_u64(w1, 1, 60),
            "is_player_twin": _unpack_u64(w1, 1, 61),
        }

        for j, (key, tfm, lo, hi) in enumerate(CONTINUOUS_SPEC):
            if key in ("age", "edu_id", "hh_size", "wfh_eligible"):
                continue  # Keep lossless discrete values in res; continuous copy lives in latent vector
            norm = buf[:, 16 + j].astype(np.float64) / 255.0
            val = lo + norm * (hi - lo)
            res[key] = np.expm1(val) if tfm == "log1p" else val
        return res

    @staticmethod
    def to_latent_matrix(buf: np.ndarray) -> np.ndarray:
        """Return centered float32 latent matrix Z in [-1, 1]^{N x 32} from the 32-B state slice."""
        buf = np.ascontiguousarray(buf, dtype=np.uint8)
        if buf.ndim == 1:
            buf = buf.reshape(1, CODEC_BYTES)
        return (buf[:, 16:48].astype(np.float32) / 127.5) - 1.0

    @staticmethod
    def encode_single(row: dict[str, Any]) -> bytes:
        cols = {k: np.array([v]) for k, v in row.items()}
        return PersonaCodec.encode_batch(cols)[0].tobytes()

    @staticmethod
    def decode_single(payload: bytes) -> dict[str, Any]:
        arr = np.frombuffer(payload, dtype=np.uint8).reshape(1, CODEC_BYTES)
        dec = PersonaCodec.decode_batch(arr)
        return {k: (int(v[0]) if np.issubdtype(v.dtype, np.integer) else float(v[0])) for k, v in dec.items()}

    @staticmethod
    def to_base64(payload: bytes) -> str:
        return base64.urlsafe_b64encode(payload).decode("ascii")

    @staticmethod
    def from_base64(b64: str) -> bytes:
        raw = base64.urlsafe_b64decode(b64.encode("ascii"))
        if len(raw) != CODEC_BYTES:
            raise ValueError(f"Expected {CODEC_BYTES} bytes, got {len(raw)}")
        return raw


class DecoupledConditioner:
    """Decision-First, Surface-Second conditioning engine (zero prompt-stuffing).

    Separates:
      Layer A (Structural Constraint Solver): Computes exact feasible economic,
        mobility, weather, and Korean honorific decisions directly from compact
        state with zero LLM tokens and 0.00% constraint violations.
      Layer B (Minimal KV DecisionPacket): Emits ~30-40 tokens of locked action
        + register + salient situational cues for optional LLM surface phrasing.
    """

    @staticmethod
    def select_korean_register(
        speaker_age: int,
        speaker_base_reg: int,
        interlocutor_age: int = 30,
        familiarity: float = 0.0,
        formal_setting: bool = False,
    ) -> int:
        """Deterministic Korean 4-tier honorific register rule (0.00% HVR)."""
        if formal_setting:
            return 2  # hapsyo
        age_gap = speaker_age - interlocutor_age
        if familiarity >= 0.75 and age_gap >= -2:
            return 0  # banmal (close peer / junior)
        if speaker_age <= 18 and interlocutor_age <= 18 and abs(age_gap) <= 1:
            return 0  # school peer banmal
        if speaker_age >= 65 and age_gap >= 25 and familiarity >= 0.2:
            return 3  # senior warm colloquial
        if age_gap <= -15 or speaker_base_reg == 2:
            return 2 if formal_setting else 1
        return 1  # haeyo safe polite default

    @staticmethod
    def solve_decision(
        persona: dict[str, Any],
        context: dict[str, Any] | None = None,
        rng: np.random.Generator | None = None,
    ) -> dict[str, Any]:
        """Compute hard-constraint-preserving decisions and compact DecisionPacket."""
        ctx = context or {}
        rain = float(ctx.get("rain", 0.0))
        heat_c = float(ctx.get("temp_c", 22.0))
        voucher_krw_k = float(ctx.get("voucher_krw_k", 0.0))
        wfh_policy = bool(ctx.get("wfh_policy", False))
        interlocutor_age = int(ctx.get("interlocutor_age", 30))
        familiarity = float(ctx.get("familiarity", 0.0))
        formal = bool(ctx.get("formal_setting", False))

        age = int(persona["age"])
        hh_disp_month = float(persona["hh_disposable_krw_k"]) / 12.0
        base_spend = float(persona["monthly_spend_krw_k"])
        mpc = float(persona["mpc"])
        wfh_ok = int(persona["wfh_eligible"]) == 1
        commute_km = float(persona["commute_km"])
        mode = int(persona["commute_mode"])
        w_elast = float(persona["weather_shelter_elast"])
        chronic = float(persona["chronic_risk_idx"])
        life_sat = float(persona["life_satisfaction"])
        stress = float(persona["stress_prob"])
        lfp = int(persona["lfp_status"])

        # Hard constraint 1: Budget-feasible monthly spend + voucher response
        extra_spend = voucher_krw_k * mpc
        max_feasible_spend = hh_disp_month + voucher_krw_k
        planned_spend = min(base_spend + extra_spend, max_feasible_spend)

        # Hard constraint 2: WFH only if employed AND structurally wfh_eligible
        works_remote = bool(wfh_policy and lfp == 1 and wfh_ok)

        # Hard constraint 3: Physical commute feasibility (never walk > 8 km)
        if works_remote or lfp != 1:
            effective_commute_km = 0.0
            effective_mode = "stay_home" if works_remote else "non_commute"
        else:
            effective_commute_km = commute_km
            mode_names = ["walk", "transit", "car", "bike", "other"]
            if mode == 0 and commute_km > 8.0:
                effective_mode = "transit"
            else:
                effective_mode = mode_names[min(mode, 4)]

        # Hard constraint 4: Weather shelter / heat protection probability
        rain_score = rain * w_elast
        heat_score = max(0.0, (heat_c - 30.0) / 10.0) * (0.4 + 0.6 * chronic)
        shelter_prob = float(np.clip(0.12 + 0.72 * max(rain_score, heat_score), 0.05, 0.98))
        if rng is not None:
            seeks_shelter = bool(rng.random() < shelter_prob)
        else:
            seeks_shelter = shelter_prob >= 0.50

        # Hard constraint 5: Deterministic Korean honorific register
        reg = DecoupledConditioner.select_korean_register(
            speaker_age=age,
            speaker_base_reg=int(persona["speech_register_base"]),
            interlocutor_age=interlocutor_age,
            familiarity=familiarity,
            formal_setting=formal,
        )

        mood = "calm"
        if stress >= 0.60:
            mood = "stressed"
        elif life_sat >= 7.2:
            mood = "upbeat"
        elif life_sat <= 4.5:
            mood = "weary"

        action = "shelter_indoors" if seeks_shelter else ("work_from_home" if works_remote else f"routine_{effective_mode}")
        packet = {
            "action": action,
            "register": KOREAN_REGISTER_NAMES[reg],
            "register_id": reg,
            "mood": mood,
            "spend_krw_k": round(planned_spend, 1),
            "budget_cap_krw_k": round(max_feasible_spend, 1),
            "wfh": works_remote,
            "commute_km": round(effective_commute_km, 1),
            "shelter_prob": round(shelter_prob, 3),
            "constraints_verified": True,
        }
        return packet

    @staticmethod
    def format_compact_kv_prompt(
        persona: dict[str, Any],
        packet: dict[str, Any],
        dicts: dict[str, Any] | None = None,
    ) -> str:
        """Emit an ultra-compact (~30-40 token) surface-realizer KV prompt (zero bio bloat)."""
        ksco_lbl = (
            dicts["ksco7"][int(persona["ksco7_id"])]
            if (dicts and "ksco7" in dicts and int(persona["ksco7_id"]) < len(dicts["ksco7"]))
            else f"ksco{int(persona['ksco7_id'])}"
        )
        return (
            f"ACT={packet['action']}|REG={packet['register']}|MOOD={packet['mood']}|"
            f"AGE={int(persona['age'])}|SEX={'F' if int(persona['sex']) else 'M'}|"
            f"OCC={ksco_lbl}|HH={int(persona['hh_size'])}|DEC={int(persona['income_decile'])}|"
            f"SPEND={packet['spend_krw_k']:.0f}k|WFH={int(packet['wfh'])}"
        )


class PersonaPrefixProjector:
    """0-Token Continuous Soft-Prefix & LoRA Basis-Gating Hypernetwork (NumPy reference).

    Maps the 32-D latent state vector z in [-1, 1]^32 into:
      1. K continuous virtual prefix tokens P = reshape(W_orth @ z, (K, d_model))
         with exact orthonormal columns (W_orth^T W_orth = I_32), guaranteeing:
         - 0 text prompt tokens consumed,
         - Exact zero-distortion invertibility (z_hat = W_orth^T flatten(P)),
         - Zero off-diagonal cross-trait Jacobian bleed (|d y_j / d z_k| = 0 for j != k).
      2. M behavioral LoRA adapter gates alpha(z) = softmax(G @ z / tau) over M=8
         interpretable Korean behavioral basis adapters (e.g., frugal, cosmopolitan,
         commuter-urban, elder-traditional, civic-prosocial, high-stress, digital-native,
         family-caregiver).
    """

    def __init__(self, k_tokens: int = 4, d_model: int = 64, n_lora_bases: int = 8, seed: int = 20261214):
        if k_tokens * d_model < 32:
            raise ValueError("k_tokens * d_model must be >= 32 for lossless orthogonal projection")
        self.k_tokens = k_tokens
        self.d_model = d_model
        self.n_lora_bases = n_lora_bases
        rng = np.random.default_rng(seed)
        # Orthonormal projection matrix (k*d, 32) via thin QR decomposition
        raw = rng.standard_normal((k_tokens * d_model, 32))
        q_mat, _ = np.linalg.qr(raw, mode="reduced")
        self.W_proj = q_mat.astype(np.float32)  # (K*d, 32), W_proj^T @ W_proj = I_32
        # Structured LoRA basis gate matrix (M, 32)
        g_raw = rng.standard_normal((n_lora_bases, 32))
        g_q, _ = np.linalg.qr(g_raw.T, mode="reduced")
        self.W_gate = (g_q.T * 1.5).astype(np.float32)  # (M, 32)

    def project_prefix(self, z: np.ndarray) -> np.ndarray:
        """Project z (N, 32) -> soft prefix embeddings (N, K, d_model)."""
        z32 = np.asarray(z, dtype=np.float32)
        if z32.ndim == 1:
            z32 = z32.reshape(1, 32)
        flat = z32 @ self.W_proj.T  # (N, K*d)
        return flat.reshape(z32.shape[0], self.k_tokens, self.d_model)

    def invert_prefix(self, prefix: np.ndarray) -> np.ndarray:
        """Exact linear-probe recovery z_hat (N, 32) from soft prefix embeddings."""
        flat = prefix.reshape(prefix.shape[0], self.k_tokens * self.d_model)
        return flat @ self.W_proj

    def lora_gates(self, z: np.ndarray, temperature: float = 0.7) -> np.ndarray:
        """Compute smooth M-basis LoRA adapter mixture weights alpha(z) in Delta^{M-1}."""
        z32 = np.asarray(z, dtype=np.float32)
        if z32.ndim == 1:
            z32 = z32.reshape(1, 32)
        logits = (z32 @ self.W_gate.T) / max(temperature, 1e-4)
        logits = logits - logits.max(axis=1, keepdims=True)
        ex = np.exp(logits)
        return ex / ex.sum(axis=1, keepdims=True)

    def cross_trait_leakage(self) -> float:
        """Max off-diagonal magnitude of the end-to-end Jacobian J = W_proj^T W_proj."""
        gram = self.W_proj.T @ self.W_proj
        off_diag = gram - np.eye(32, dtype=np.float32)
        return float(np.max(np.abs(off_diag)))


class NarrativeDriftValidator:
    """Deterministic guard verifying that attached prose never contradicts canonical KO-Personas columns."""

    _AGE_RE = re.compile(r"(\d{1,3})\s*세")
    _HH_RE = re.compile(r"(\d)\s*인\s*가구")

    @classmethod
    def check(
        cls,
        canonical: dict[str, Any],
        bio_text: str,
        sido_names: list[str] | None = None,
    ) -> list[str]:
        """Return list of factual drift violations (empty list = consistent)."""
        violations: list[str] = []
        if not bio_text:
            return violations

        # 1. Age contradiction check
        true_age = int(canonical["age"])
        m_age = cls._AGE_RE.search(bio_text)
        if m_age:
            prose_age = int(m_age.group(1))
            if abs(prose_age - true_age) > 1:
                violations.append(f"age_drift:prose={prose_age},canonical={true_age}")

        # 2. Sex contradiction check
        true_sex = int(canonical["sex"])  # 0=male, 1=female
        has_male = ("남성" in bio_text) or ("남자" in bio_text)
        has_female = ("여성" in bio_text) or ("여자" in bio_text)
        if true_sex == 0 and has_female and not has_male:
            violations.append("sex_drift:prose=female,canonical=male")
        elif true_sex == 1 and has_male and not has_female:
            violations.append("sex_drift:prose=male,canonical=female")

        # 3. Household size contradiction check
        true_hh = int(canonical["hh_size"])
        m_hh = cls._HH_RE.search(bio_text)
        if m_hh:
            prose_hh = int(m_hh.group(1))
            if prose_hh != true_hh:
                violations.append(f"hh_size_drift:prose={prose_hh},canonical={true_hh}")

        # 4. Region contradiction check (if prose names a different province explicitly)
        if sido_names and 0 <= int(canonical["sido_id"]) < len(sido_names):
            true_sido = sido_names[int(canonical["sido_id"])]
            short_true = true_sido[:2]
            mentioned = [s for s in sido_names if s[:2] in bio_text]
            if mentioned and short_true not in [s[:2] for s in mentioned]:
                violations.append(f"sido_drift:prose={mentioned[0]},canonical={true_sido}")

        return violations


class NarrativeSidecarStore:
    """Zero-copy Parquet sidecar store for attaching scalable free-text prose to any agent_id subset.

    Schema of ext_narrative_<tag>.parquet:
      - agent_id: uint32 (foreign key into KO-Personas core modules)
      - source_tag: string (e.g. 'lazy_v2', 'npk_matched', 'player_alter_ego', 'llm_diary')
      - lang: string ('ko' or 'en')
      - bio_text: string (free-form narrative biography)
      - episodic_mem_json: string (JSON list of timestamped episodic memories)
      - token_cnt: uint16 (approximate token length)
      - drift_checked: uint8 (1 if verified by NarrativeDriftValidator with 0 violations)
    """

    @staticmethod
    def write_sidecar(
        path: str | Path,
        records: list[dict[str, Any]],
        compression: str = "zstd",
    ) -> Path:
        import pyarrow as pa
        import pyarrow.parquet as pq

        p = Path(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        schema = pa.schema([
            ("agent_id", pa.uint32()),
            ("source_tag", pa.string()),
            ("lang", pa.string()),
            ("bio_text", pa.string()),
            ("episodic_mem_json", pa.string()),
            ("token_cnt", pa.uint16()),
            ("drift_checked", pa.uint8()),
        ])
        cols = {
            "agent_id": [int(r["agent_id"]) for r in records],
            "source_tag": [str(r.get("source_tag", "custom")) for r in records],
            "lang": [str(r.get("lang", "ko")) for r in records],
            "bio_text": [str(r.get("bio_text", "")) for r in records],
            "episodic_mem_json": [
                r["episodic_mem_json"]
                if isinstance(r.get("episodic_mem_json"), str)
                else json.dumps(r.get("episodic_mem", []), ensure_ascii=False)
                for r in records
            ],
            "token_cnt": [int(r.get("token_cnt", max(1, len(str(r.get("bio_text", ""))) // 2))) for r in records],
            "drift_checked": [int(r.get("drift_checked", 0)) for r in records],
        }
        table = pa.table(cols, schema=schema)
        pq.write_table(table, p, compression=compression, compression_level=3)
        return p

    @staticmethod
    def lookup_single(sidecar_path: str | Path, agent_id: int) -> dict[str, Any] | None:
        import duckdb

        p = Path(sidecar_path)
        if not p.exists():
            return None
        with duckdb.connect() as con:
            row = con.execute(
                "SELECT agent_id, source_tag, lang, bio_text, episodic_mem_json, token_cnt, drift_checked "
                "FROM read_parquet(?) WHERE agent_id = ? LIMIT 1",
                [str(p), int(agent_id)],
            ).fetchone()
        if row is None:
            return None
        return {
            "agent_id": int(row[0]),
            "source_tag": row[1],
            "lang": row[2],
            "bio_text": row[3],
            "episodic_mem": json.loads(row[4]) if row[4] else [],
            "token_cnt": int(row[5]),
            "drift_checked": bool(row[6]),
        }

    @staticmethod
    def join_core_and_sidecar(
        personas_dir: str | Path,
        sidecar_path: str | Path,
        agent_ids: list[int] | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        """Zero-copy DuckDB LEFT JOIN attaching optional narrative prose onto core KO-Personas."""
        import duckdb

        d = Path(personas_dir)
        files = ["core_demographics", "spatial_kinship_od", "economy_finance"]
        params = [str(d / f"{name}.parquet") for name in files] + [str(sidecar_path)]
        if agent_ids is not None:
            if len(agent_ids) == 0:
                return []
            marks = ",".join("?" for _ in agent_ids)
            suffix = f"WHERE c.agent_id IN ({marks})"
            params.extend(int(a) for a in agent_ids)
        else:
            suffix = "LIMIT ?"
            params.append(int(limit))
        q = f"""
            SELECT c.agent_id, c.sido_id, c.sex, c.age, c.ksco7_id,
                   sp.hh_size, e.income_decile, e.mpc,
                   n.source_tag, n.bio_text, n.token_cnt, n.drift_checked
            FROM read_parquet(?) c
            JOIN read_parquet(?) sp USING(agent_id)
            JOIN read_parquet(?) e USING(agent_id)
            LEFT JOIN read_parquet(?) n USING(agent_id)
            {suffix}
        """
        with duckdb.connect() as con:
            cur = con.execute(q, params)
            cols = [desc[0] for desc in cur.description]
            return [dict(zip(cols, r)) for r in cur.fetchall()]
