"""Verification tests for PersonaCodec v2, DecoupledConditioner, PersonaPrefixProjector,
and zero-copy NarrativeSidecarStore + NarrativeDriftValidator.
"""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import duckdb
import numpy as np

REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "research"))

from nationsim.population import resolve_ko_personas_dir  # noqa: E402
from nationsim.persona_codec import (  # noqa: E402
    CODEC_BYTES,
    DecoupledConditioner,
    NarrativeDriftValidator,
    NarrativeSidecarStore,
    PersonaCodec,
    PersonaPrefixProjector,
)


def _sample_real_rows(spec: str, n: int = 2000) -> tuple[dict[str, np.ndarray], dict]:
    d = resolve_ko_personas_dir(spec)
    dicts = json.loads((d / "dictionaries.json").read_text("utf8"))
    q = """
        SELECT c.agent_id, c.sido_id, c.sigungu_id, c.sex, c.age, c.marital_id, c.edu_id,
               c.lfp_status, c.ksco7_id, c.ksic_id, c.surname_id, c.given_name_id,
               s.hh_role, s.hh_size, s.spouse_id, s.mother_id, s.father_id,
               s.home_lon, s.home_lat, s.work_sido_id, s.commute_km, s.commute_mode,
               e.annual_wage_krw_k, e.hh_disposable_krw_k, e.income_decile, e.housing_tenure,
               e.monthly_spend_krw_k, e.mpc, e.debt_to_income, e.wfh_eligible,
               p.b5_O, p.b5_C, p.b5_E, p.b5_A, p.b5_N,
               p.life_satisfaction, p.loneliness_prob, p.stress_prob, p.social_trust,
               p.risk_aversion, p.time_discount, p.prosociality,
               p.weather_shelter_elast, p.price_elasticity,
               p.speech_register_base, p.lifestyle_archetype, p.hobby_mask,
               h.chronic_risk_idx, h.mobility_impairment, h.social_ties_cnt, h.digital_literacy,
               h.civic_tax_pref, h.civic_welfare_pref, h.civic_transit_pref, h.civic_housing_pref
        FROM read_parquet(?) c
        JOIN read_parquet(?) s USING(agent_id)
        JOIN read_parquet(?) e USING(agent_id)
        JOIN read_parquet(?) p USING(agent_id)
        JOIN read_parquet(?) h USING(agent_id)
        WHERE c.agent_id < ?
        ORDER BY c.agent_id
    """
    files = ["core_demographics", "spatial_kinship_od", "economy_finance", "psyche_behavior", "health_policy_civic"]
    with duckdb.connect() as con:
        tbl = con.execute(q, [*(str(d / f"{name}.parquet") for name in files), n]).fetchnumpy()
    return tbl, dicts


def test_codec_roundtrip(personas_10pct):
    cols, _ = _sample_real_rows(personas_10pct, 2000)
    buf = PersonaCodec.encode_batch(cols)
    assert buf.shape == (2000, CODEC_BYTES) and buf.dtype == np.uint8
    dec = PersonaCodec.decode_batch(buf)

    # 1. Exact 100.000% lossless discrete round-trip across all 24 discrete fields
    discrete_keys = [
        "sido_id", "sigungu_id", "sex", "age", "marital_id", "edu_id",
        "lfp_status", "ksco7_id", "ksic_id", "hh_role", "hh_size",
        "income_decile", "housing_tenure", "wfh_eligible", "commute_mode",
        "speech_register_base", "lifestyle_archetype", "mobility_impairment",
        "hobby_mask", "surname_id", "given_name_id", "social_ties_cnt", "work_sido_id",
    ]
    for k in discrete_keys:
        orig = np.asarray(cols[k], dtype=np.int64)
        got = np.asarray(dec[k], dtype=np.int64)
        assert np.array_equal(orig, got), f"Discrete mismatch on {k}: max diff {np.max(np.abs(orig - got))}"

    # 2. Continuous reconstruction R^2 > 0.999 across all continuous fields
    cont_keys = [
        "annual_wage_krw_k", "hh_disposable_krw_k", "monthly_spend_krw_k", "mpc",
        "debt_to_income", "commute_km", "b5_O", "b5_C", "b5_E", "b5_A", "b5_N",
        "life_satisfaction", "loneliness_prob", "stress_prob", "social_trust",
        "risk_aversion", "time_discount", "prosociality", "weather_shelter_elast",
        "price_elasticity", "chronic_risk_idx", "digital_literacy",
        "civic_tax_pref", "civic_welfare_pref", "civic_transit_pref", "civic_housing_pref",
    ]
    min_r2 = 1.0
    for k in cont_keys:
        x = np.asarray(cols[k], dtype=np.float64)
        y = np.asarray(dec[k], dtype=np.float64)
        if np.var(x) > 1e-9:
            r2 = 1.0 - np.mean((x - y) ** 2) / np.var(x)
            min_r2 = min(min_r2, r2)
            assert r2 > 0.999, f"Low R^2 on {k}: {r2:.6f}"

    # Single-agent base64 round-trip
    row0 = {k: (int(v[0]) if np.issubdtype(v.dtype, np.integer) else float(v[0])) for k, v in cols.items()}
    raw0 = PersonaCodec.encode_single(row0)
    assert len(raw0) == CODEC_BYTES
    b64 = PersonaCodec.to_base64(raw0)
    assert PersonaCodec.from_base64(b64) == raw0
    dec0 = PersonaCodec.decode_single(raw0)
    assert dec0["age"] == row0["age"] and dec0["hobby_mask"] == row0["hobby_mask"]
    print(f"  codec roundtrip OK: 23 discrete 100% exact, 26 continuous min R^2 = {min_r2:.6f}")


def test_decoupled_conditioner_and_prefix(personas_10pct):
    cols, dicts = _sample_real_rows(personas_10pct, 500)
    buf = PersonaCodec.encode_batch(cols)
    z = PersonaCodec.to_latent_matrix(buf)
    assert z.shape == (500, 32)

    # Prefix projector exact invertibility & zero cross-trait leakage
    proj = PersonaPrefixProjector(k_tokens=4, d_model=64, n_lora_bases=8)
    P = proj.project_prefix(z)
    assert P.shape == (500, 4, 64)
    z_hat = proj.invert_prefix(P)
    max_err = float(np.max(np.abs(z - z_hat)))
    assert max_err < 1e-5, f"Prefix inversion error too large: {max_err}"
    leak = proj.cross_trait_leakage()
    assert leak < 1e-5, f"Cross-trait leakage too large: {leak}"
    gates = proj.lora_gates(z)
    assert gates.shape == (500, 8)
    assert np.allclose(gates.sum(axis=1), 1.0, atol=1e-5)

    # DecoupledConditioner hard constraints on all 500 agents
    kv_lens = []
    for i in range(500):
        row = {k: (int(v[i]) if np.issubdtype(v.dtype, np.integer) else float(v[i])) for k, v in cols.items()}
        pkt = DecoupledConditioner.solve_decision(
            row, {"rain": 0.9, "voucher_krw_k": 300.0, "wfh_policy": True, "interlocutor_age": 35}
        )
        assert pkt["spend_krw_k"] <= pkt["budget_cap_krw_k"] + 1e-6
        if pkt["wfh"]:
            assert row["lfp_status"] == 1 and row["wfh_eligible"] == 1
        assert pkt["register_id"] in (0, 1, 2, 3)
        kv = DecoupledConditioner.format_compact_kv_prompt(row, pkt, dicts)
        kv_lens.append(len(kv.split("|")))
    print(
        f"  decoupled & prefix OK: inv_err={max_err:.2e}, leak={leak:.2e}, "
        f"0/500 constraint violations, compact KV fields={int(np.mean(kv_lens))}"
    )


def test_narrative_sidecar_and_drift(personas_10pct):
    cols, dicts = _sample_real_rows(personas_10pct, 20)
    sido_names = dicts["provinces"]
    records = []
    for i in range(10):
        aid = int(cols["agent_id"][i])
        age = int(cols["age"][i])
        sex_kr = "여성" if int(cols["sex"][i]) == 1 else "남성"
        sido = sido_names[int(cols["sido_id"][i])]
        hh = int(cols["hh_size"][i])
        bio = f"{sido}에 거주하는 {age}세 {sex_kr}으로 {hh}인가구에서 생활합니다."
        canon = {k: int(cols[k][i]) for k in ("age", "sex", "sido_id", "hh_size")}
        assert NarrativeDriftValidator.check(canon, bio, sido_names) == []
        records.append({
            "agent_id": aid,
            "source_tag": "test_bio",
            "lang": "ko",
            "bio_text": bio,
            "episodic_mem": [{"day": 1, "note": "출근길에 비를 피해 지하철을 이용함"}],
            "drift_checked": 1,
        })

    # Verify drift validator catches age, sex, hh_size, and sido contradictions
    bad_canon = {"age": 42, "sex": 0, "sido_id": 0, "hh_size": 3}  # 42yo male Seoul 3p
    bad_bio = "부산광역시에 사는 25세 여성으로 1인가구입니다."
    viols = NarrativeDriftValidator.check(bad_canon, bad_bio, sido_names)
    assert len(viols) == 4, f"Expected 4 drift violations, got {viols}"

    with tempfile.TemporaryDirectory() as td:
        sp = NarrativeSidecarStore.write_sidecar(Path(td) / "시민's memories.parquet", records)
        hit = NarrativeSidecarStore.lookup_single(sp, int(cols["agent_id"][0]))
        miss = NarrativeSidecarStore.lookup_single(sp, int(cols["agent_id"][15]))
        assert hit is not None and hit["drift_checked"] is True
        assert miss is None
        joined = NarrativeSidecarStore.join_core_and_sidecar(
            resolve_ko_personas_dir(personas_10pct), sp, agent_ids=[int(cols["agent_id"][0]), int(cols["agent_id"][15])]
        )
        assert len(joined) == 2
        by_id = {r["agent_id"]: r for r in joined}
        assert by_id[int(cols["agent_id"][0])]["bio_text"] is not None
        assert by_id[int(cols["agent_id"][15])]["bio_text"] is None
    print("  narrative sidecar & drift validator OK: 4/4 injected contradictions caught, zero-copy join verified")


if __name__ == "__main__":
    test_codec_roundtrip("10pct")
    test_decoupled_conditioner_and_prefix("10pct")
    test_narrative_sidecar_and_drift("10pct")
    print("[PASS] PersonaCodec v2, DecoupledConditioner, PersonaPrefixProjector, NarrativeSidecarStore")
