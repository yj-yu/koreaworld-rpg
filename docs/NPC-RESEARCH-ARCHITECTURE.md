# SeoulSim — NVIDIA Nemotron Korean NPC & Urban Multi-Agent Research Architecture
# 서울심(SeoulSim) — NVIDIA Nemotron 한국인 NPC 및 도시 다중 에이전트 연구 아키텍처

**Phase 1 Core Platform** for [`yj-yu/seoulworld-rpg`](../README.md) · Pure-ES Headless Research Runtime & Phase 2 3D Browser Embodiment Ready.

---

## 1. 연구 배경 및 목표 / Research Motivation & Goals

**한국어:**
**SeoulSim**은 서울특별시 25개 자치구(605.23㎢)의 실제 WGS84 지리·지하철·공원·행정동 좌표 위에 **NVIDIA `Nemotron-Personas-Korea` (CC-BY-4.0)** 기반 한국인 시민 에이전트를 공간적으로 정착시키고, 한국어 사회언어학 높임법(`L0..L3`), 시공간 기억 스트림(`MemoryStream`), 그리고 **`arXiv:2606.12433v1`** 결합분포 감사 게이트를 결합한 재현 가능한 다중 에이전트 도시 시뮬레이션 플랫폼입니다.

**English:**
**SeoulSim** is a reproducible urban multi-agent simulation and evaluation platform grounded in real WGS84 coordinates across all 25 autonomous districts of Seoul. It combines demographic personas from **NVIDIA `Nemotron-Personas-Korea` (CC-BY-4.0)**, a mathematically explicit **`arXiv:2606.12433v1` Joint-Distribution Audit Gate**, Korean sociolinguistic honorific pragmatics (`L0..L3`), a spatial-semantic `MemoryStream`, and a 3-tier **NVIDIA Nemotron 3 / 3.5** inference bridge that runs deterministically offline (`Tier 0`) or against local `vLLM`/`SGLang` (`Tier 1`) and NVIDIA NIM BYOK (`Tier 2`).

---

## 2. 시스템 아키텍처 / System Architecture

```
┌────────────────────────────────────────────────────────────────────────────┐
│ 1. Data Ingestion, Audit & Spatial Grounding                               │
│    scripts/import-nemotron-personas.mjs                                    │
│    ├── Mode A: --input <jsonl> (HF nvidia/Nemotron-Personas-Korea CC-BY-4) │
│    ├── Mode B: --mode schema-seed (Offline reproducible 25-gu fallback)    │
│    ├── arXiv:2606.12433v1 Joint-Distribution Audit Gate                    │
│    │     • military_status × (sex, age)                                    │
│    │     • bachelors_field × occupation (+ education_level)                │
│    │     • sex × occupation parity-flattening & L1 divergence diagnostic   │
│    │     • Seoul 25-gu marginal TVD & Horvitz-Thompson post-stratification │
│    └── Spatial Grounder (seoul-dongs + district polygons + subways + parks)│
│          └─► public/data/npc/seoul-citizens.json (< 180 KB) + manifest.json│
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ 2. Pure-ES Shared Cognition, Pragmatics & Memory Core (Zero Three.js/DOM)  │
│    src/npc/core.js                                                         │
│    ├── selectHonorificRegister(npc, interlocutor, ctx) -> L0 | L1 | L2 | L3│
│    ├── evaluateHonorificCompliance(utterance, expected) -> HVR metric      │
│    ├── MemoryStream (Recency × Importance × Spatial-Semantic + Rerank hook)│
│    ├── scheduleActivity(npc, todHour, weather, event) -> 24h WGS84 target  │
│    ├── sanitizeUntrustedText + buildNemotronSystemPrompt (injection-safe)  │
│    └── NemotronBridge                                                      │
│          • Tier 0: Deterministic Korean persona-grounded fallback (0 API)  │
│          • Tier 1: Local RTX 5090 vLLM/SGLang (Nemotron-3-Nano-30B-A3B /   │
│                    Nemotron-3.5-Lightning + optional Rerank-1B)            │
│          • Tier 2: NVIDIA NIM API (BYOK runtime key only, never persisted) │
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │
               ┌───────────────────┴───────────────────┐
               ▼                                       ▼
┌──────────────────────────────────┐   ┌─────────────────────────────────────┐
│ 3A. Headless Benchmark CLI (P1)  │   │ 3B. 3D Browser Embodiment (Phase 2) │
│ scripts/run-npc-sim.mjs          │   │ Lazy-loaded chunk (0 B boot delta)  │
│ • Mulberry32 deterministic PRNG  │   │ • Consumes src/npc/core.js directly │
│ • 24h WGS84 movement & diffusion │   │ • Reuses Quaternius avatar instancer│
│ • JSONL telemetry + SHA-256 hash │   │ • Respects <220 DC / <8 MB budgets  │
└──────────────────────────────────┘   └─────────────────────────────────────┘
```

---

## 3. NVIDIA Nemotron 3 / 3.5 3-Tier 추론 스택 / 3-Tier Inference Stack

| Tier | Runtime Target | Default Model(s) | Network / Cost | Security & Fallback |
|---|---|---|---|---|
| **Tier 0** | GitHub Pages / Cloudflare Pages / Node CI | `deterministic-korean-persona-v1` | **0 API key, 0 server cost, 100% offline** | Deterministic Mulberry32 PRNG; **0.0% HVR** verified across `L0..L3` |
| **Tier 1** | Local GPU Workstation (e.g. RTX 5090 `vLLM` / `SGLang`) | `nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B`, `nvidia/NVIDIA-Nemotron-3.5-Lightning`, optional `Nemotron-3.5-Rerank-1B` | Local OpenAI-compatible HTTP (`http://127.0.0.1:8000/v1`) | `enable_thinking: false` low-latency mode; timeout/error auto-fallback to Tier 0 |
| **Tier 2** | NVIDIA NIM Cloud API | `nvidia/nemotron-3-nano-30b-a3b` via `https://integrate.api.nvidia.com/v1` | User BYOK (`NVIDIA_API_KEY` env or runtime modal only) | Key kept in closure, never serialized in `toJSON()`/logs/errors; auto-fallback to Tier 0 |

### Prompt-Injection Hardening (`sanitizeUntrustedText` & `buildNemotronSystemPrompt`)
All player or inter-agent utterances are treated as **untrusted data**, sanitized to strip control sequences, chat-template delimiter breakouts (`<|im_start|>`, `<|system|>`, fenced role overrides), and English/Korean instruction-override attempts, then enclosed inside explicit `<untrusted_utterance>...</untrusted_utterance>` XML boundaries with a bilingual security policy header.

---

## 4. `arXiv:2606.12433v1` 결합분포 감사 게이트 / Joint-Distribution Audit Methodology

Paper grounding: **`arXiv:2606.12433v1` ("Marginal Alignment Does Not Guarantee Joint-Distribution Fidelity")** demonstrates that synthetic demographic datasets aligned on 1-D marginals can still exhibit severe joint-distribution artifacts. `scripts/import-nemotron-personas.mjs` enforces four explicit gates:

1. **`military_status × (sex, age)` Institutional Consistency (병역법 정합성):**
   - Rejects underage service (`age < 18` with active/completed service), female non-military-career conscription anomalies, over-age active duty (`age > 55`), and late non-career active duty (`age >= 32` without military occupation).
2. **`bachelors_field × occupation` (+ `education_level`) Conditional Coherence:**
   - Enforces structural degree consistency (`education_level ∈ {무학..고등학교} ⇔ bachelors_field = '해당없음'`) and Korean statutory licensing prerequisites for physicians (`의사`/`한의사`), veterinarians (`수의사`), pharmacists (`약사`), registered nurses (`간호사`), legal practitioners (`변호사`/`판사`/`검사`), school teachers (`교사`), and professors (`교수`).
3. **`sex × occupation` Parity-Flattening & Divergence Diagnostic:**
   - Maps occupations into 5 KSCO/KOSIS reference buckets (`운전·경비·건설·기계`, `IT·공학·연구`, `사무·경영·회계·행정`, `서비스·판매·음식·청소`, `보건·의료·교육·돌봄`), computes weighted L1 divergence against KOSIS reference female shares, and flags **parity flattening** (cross-bucket variance `< 0.004`) or **extreme single-sex skew** (`femaleShare < 0.25` or `> 0.75`).
4. **Seoul 25-District Marginal TVD vs KOSIS:**
   - Computes $\mathrm{TVD}(P_{\text{cohort}}, P_{\text{KOSIS}}) = \frac{1}{2}\sum_{d=1}^{25}|P_{\text{cohort}}(d) - P_{\text{KOSIS}}(d)|$.
   - Under spatially uniform 5-per-gu stratification (`125` citizens, complete 25/25 spatial coverage), emits per-district Horvitz-Thompson post-stratification weights $w_d = P_{\text{KOSIS}}(d)/P_{\text{cohort}}(d)$ so city-wide weighted estimators achieve **`postStratifiedTvdVsKosis = 0.0000`**.

### Empirical Findings on Real `nvidia/Nemotron-Personas-Korea` (Commit `ada0f5b53a38bb5a30cce09358adde883c1ab63a`, CC-BY-4.0)
Sampling `600` real Seoul rows (`24` per gu × `25` gu) from shard `data/train-00000-of-00009.parquet`:
- **Raw violations caught:** `6 / 600` (**`1.00%`**), all in `bachelors_field × occupation` (e.g., `약사` with `공학·제조·건설`, `전문 간호사` with `교육`, `과학 교사` with `고등학교 / 해당없음`, `내과 전문 의사` with `예술·인문`) — directly confirming `arXiv:2606.12433v1` on real NPK records.
- **Audited 125-citizen cohort (`public/data/npc/seoul-citizens.json`):** `125 / 125` valid (`0.00%` violations), `25/25` districts covered, `raw TVD = 0.1273`, `post-stratified TVD = 0.0000`, `sex × occupation` L1 divergence `= 0.1665` (variance `> 0.004`, no parity flattening).

---

## 5. 한국어 높임법 체계 / Korean Honorific Register Specification (`L0..L3`)

Implemented in [`src/npc/core.js`](../src/npc/core.js) (`selectHonorificRegister`, `evaluateHonorificCompliance`):

| Register | Korean Style | Selection Rule | Morphological Verification (HVR) |
|---|---|---|---|
| **`L0`** | 해라체 / 반말 | Close peer friend (`relation='friend'`, `|Δage|≤4`) or high familiarity (`≥0.75`, non-formal) | Sentence-final non-polite endings (`-아/어`, `-야`, `-지`, `-네`, `-자`) with zero `-요`/`-습니다` |
| **`L1`** | 해요체 | Default Seoul adult stranger / polite neighbor | Polite `-요` endings (`-아요/어요/해요/네요/예요/죠/세요`, incl. space-separated `해요`) |
| **`L2`** | 하십시오체 | Work superior, customer, formal/public setting, or `Δage ≥ 15` low familiarity | `-습니다/-습니까/-입니다/-입니까` + exact Hangul Unicode `ㅂ`-coda (`(code - 0xAC00) % 28 === 17`) + `니다/니까` |
| **`L3`** | 극존칭 / 어르신 높임 | Elder interlocutor (`age ≥ 65` & `Δage ≥ 20`, or `family_elder`, or `elder_respect`) | Deferential endings with subject honorification (`-시-`, `-셨습니다`, `-시길 바랍니다`) & elder markers (`어르신`, `께서`, `말씀`) |

**Honorific Violation Rate (HVR):**
$$\mathrm{HVR} = \frac{\text{Non-compliant utterances (register drop, mismatch, or cross-sentence mixing)}}{\text{Total evaluated Korean utterances}}$$

---

## 6. 재현 가능한 4대 벤치마크 실험 / 4 Reproducible Benchmark Experiments

All experiments run deterministically via `scripts/run-npc-sim.mjs` (Mulberry32 PRNG + SHA-256 trace verification):

### Exp-1: Weather Evacuation / 기상 악화 대피 반응 (`clear` vs `rain`)
```bash
node scripts/run-npc-sim.mjs --seed 42 --district 강남구 --hours 24 --step-min 30 --intervention clear --out /tmp/exp1-clear.jsonl
node scripts/run-npc-sim.mjs --seed 42 --district 강남구 --hours 24 --step-min 30 --intervention rain  --out /tmp/exp1-rain.jsonl
```
- **Observed Baseline (Tier 0, audited HF NPK cohort):**
  - `강남구` (5 agents): `shelterShiftRate` increases **`0.00%` → `46.67%`** (`0` → `56/120` daytime steps at nearest Seoul Metro stations), `HVR = 0.00%`.
  - Citywide `all` (125 agents, 25 gu): `shelterShiftRate` increases **`0.00%` → `41.97%`** (`0` → `1,259/3,000` daytime steps), `HVR = 0.00%`.

### Exp-2: Spatial Information Diffusion / 공간 기반 정보 확산 (`festival`)
```bash
node scripts/run-npc-sim.mjs --seed 42 --district 강남구 --hours 24 --step-min 30 --intervention festival --out /tmp/exp2-gangnam.jsonl
node scripts/run-npc-sim.mjs --seed 42 --district all   --hours 24 --step-min 30 --intervention festival --out /tmp/exp2-all.jsonl
```
- **Observed Baseline (Tier 0):**
  - `강남구`: `1/5` seed (`20%`) spreads via `4` encounters to **`5/5` (`100.0%` reach)**, `HVR = 0.00%`.
  - Citywide `all`: `25/125` seeds (`20%`) spread via `89` proximity encounters to **`114/125` (`91.2%` reach)**, `505` dialogues, `HVR = 0.00%`.

### Exp-3: Raw vs Joint-Audited Cohort A/B (`--no-audit-joints` vs `--audit-joints`)
```bash
node scripts/import-nemotron-personas.mjs --input /tmp/npk-seoul-raw.jsonl --seed 2026 --per-district 5 --no-audit-joints --out /tmp/raw-cohort.json --manifest /tmp/raw-manifest.json
node scripts/run-npc-sim.mjs --seed 42 --district all --citizens /tmp/raw-cohort.json --intervention clear --out /tmp/exp3-raw.jsonl
node scripts/run-npc-sim.mjs --seed 42 --district all --citizens public/data/npc/seoul-citizens.json --intervention clear --out /tmp/exp3-audited.jsonl
```
- Compares demographic validity (`bachelors_field × occupation` violation rate `1.00%` raw vs `0.00%` audited) and downstream occupational routine / honorific distribution shifts.

### Exp-4: Honorific Compliance & Persona Grounding Evaluation (Tier 0 vs Tier 1/2 LLMs)
```bash
# Tier 0 deterministic reference (HVR = 0.00% across 1,239 dialogues)
node tests/npc-sim.mjs
# Tier 1 local RTX 5090 vLLM evaluation (when vLLM server is running on :8000)
node scripts/run-npc-sim.mjs --seed 42 --district 강남구 --intervention festival --tier tier1 --endpoint http://127.0.0.1:8000/v1 --model nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B --out /tmp/exp4-nemotron3.jsonl
```
- Measures exact `HVR`, `L0..L3` coverage, prompt-injection resilience, and persona-grounded spatial reference rate across models.

---

## 7. 정직한 출처 구분 정책 / Honest Provenance Policy

`scripts/import-nemotron-personas.mjs` explicitly separates:
- **`provenance: "hf-nemotron-personas-korea"`**: Imported directly from `nvidia/Nemotron-Personas-Korea` (`CC-BY-4.0`) with pinned HF commit SHA (`ada0f5b53a38bb5a30cce09358adde883c1ab63a` for the committed `public/data/npc/seoul-citizens.json`).
- **`provenance: "offline-schema-seed"`**: Generated 100% offline via `--mode schema-seed` for environments without Hugging Face access; explicitly labeled as ISC offline schema-compatible fixtures and **never** misattributed to Hugging Face.
