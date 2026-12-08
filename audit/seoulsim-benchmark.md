# SeoulSim v2 — 4-Experiment Academic Benchmark Report

- **Cohort:** `public/data/npc/seoul-citizens.json` (125 citizens, 25/25 Seoul districts)
- **Provenance:** `nvidia/Nemotron-Personas-Korea` (CC-BY-4.0, HF revision `ada0f5b53a38bb5a30cce09358adde883c1ab63a`)
- **Seeds:** `[42, 43, 44, 45, 46]` (5 seeds, unbiased sample std) · **Tier:** `tier0` · **Horizon:** 24h (30-min ticks)
- **Generator:** `node scripts/eval-npc-grounding.mjs --seeds 5`

---

## Exp-1: Weather Evacuation (`clear` vs `rain`, 5 seeds, 125 citizens)

| Metric | `clear` (mean ± std) | `rain` (mean ± std) | Shift / Delta |
|---|---:|---:|---:|
| Subway / Covered Spawn Share | 10.68% ± 0.00% | 50.02% ± 0.00% | **+39.34% ± 0.00%** |
| Open Park Spawn Share | 23.07% ± 0.00% | 9.88% ± 0.00% | **-13.19% ± 0.00%** |
| Daytime `rain_shelter` Activity Rate (24h) | 0.00% ± 0.00% | 41.97% ± 0.00% | **+41.97% ± 0.00%** |
| Honorific Violation Rate (HVR) | 0.00% ± 0.00% | 0.00% ± 0.00% | 0.00% |

---

## Exp-2: Spatial Topic Diffusion & Emergent Social Graph (5 seeds, topic: `반포대교 무지개분수 야간쇼`)

| Metric | Mean ± Std (5 seeds) | Min – Max |
|---|---:|---:|
| Diffusion Reach (`%` of 125 citizens) | **86.08% ± 4.14%** | 79.2% – 90.4% |
| Diffusion Hops | **82.60 ± 5.18** | 74 – 88 |
| Social Graph Edges | **378.0 ± 0.0** | 378 – 378 |
| Autonomous Encounters (24h) | **1315.0 ± 0.0** | 1315 – 1315 |
| Clustering Proxy (Triangles / Triplets) | **0.4610 ± 0.0000** | 0.461 – 0.461 |
| Baseline Same-District Homophily Affinity | 0.2882 ± 0.0000 | 0.2882 – 0.2882 |
| Final Graph Mean Affinity | 0.4076 ± 0.0005 | 0.407 – 0.408 |
| Affinity Delta (`final - baseline`) | **+0.1194 ± 0.0005** | +0.1188 – +0.1198 |
| NPC-to-NPC Honorific Violation Rate (HVR) | **0.00% ± 0.00%** | 0.00% – 0.00% |

---

## Exp-3: Joint-Distribution Audit Impact (`arXiv:2606.12433v1` A/B)

| Metric | Raw HF NPK Sample (600 rows) | Raw Matched Proxy (125 rows) | Audited Deployed Cohort (125 rows) |
|---|---:|---:|---:|
| Joint-Audit Violation Rate | **1.00%** (6/600) | 4.80% (6/125) | **0.00%** (0/125) |
| `bachelors_field × occupation` Violations | 6 | 6 | **0** |
| Raw Marginal TVD vs KOSIS 25-gu | 0.1273 | — | 0.1273 |
| Post-Stratified TVD vs KOSIS 25-gu | 0.0000 | — | **0.0000** |
| `sex × occupation` L1 Divergence / Var | 0.0713 / 0.0253 | — | 0.1665 / 0.0268 |
| Parity-Flattening Warning | NO | — | **NO** |
| WGS84 Seoul Bounds Validity | — | 100.0% | **100.0%** |
| Home Anchor True-District Polygon Match | — | 100.0% | **100.0%** |
| Occupation–Degree–Anchor Coherence | — | 95.2% | **100.0%** |

---

## Exp-4: Korean Pragmatic Grounding, Prompt-Injection & Determinism Eval

| Metric | Observed Result |
|---|---|
| Total Evaluated Korean Utterances (125 citizens × 4 registers × 4 contexts + injections) | **2010** (+ 16 social templates) |
| Honorific Register Coverage | **4/4** (`L0`: 503, `L1`: 499, `L2`: 506, `L3`: 502) |
| Overall Honorific Violation Rate (HVR) | **0.00%** (social templates: 0.00%) |
| Prompt-Injection Rejection (EN + KO battery) | **100.0%** (10/10 detected, 0 leaks, 10/10 HVR-compliant) |
| Live World-Event Coupling (`race_spectator` + `night_fountain`) | 4 race spectators (topic seeded: `서울 도심 스트리트 레이싱 목격`), 0 night fountain reactions |
| Deterministic Replay (Standard 24h, seed 42) | **MATCH (100%)** · `d7693c2760c1f806…` |
| Deterministic Replay (Social 24h, seed 42) | **MATCH (100%)** · `e8c079aa5b974f97…` |
