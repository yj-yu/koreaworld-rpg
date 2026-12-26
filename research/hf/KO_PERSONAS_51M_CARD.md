---
license: cc-by-4.0
language:
- ko
- en
pretty_name: "KO-Personas-Full-51M v1.2: Modular 1:1 Synthetic Population & Korean Narrative Personas of South Korea"
size_categories:
- 10M<n<100M
task_categories:
- tabular-classification
- text-generation
- other
tags:
- synthetic
- persona
- korea
- korean
- social-simulation
- social-world-model
- agent-based-model
- digital-twin
- parquet
- duckdb
configs:
- config_name: showcase_prose_ko
  default: true
  data_files: showcase_prose_ko.parquet
- config_name: sample_10k
  data_files: sample_10k.parquet
- config_name: core_demographics
  data_files: core_demographics.parquet
- config_name: spatial_kinship_od
  data_files: spatial_kinship_od.parquet
- config_name: economy_finance
  data_files: economy_finance.parquet
- config_name: psyche_behavior
  data_files: psyche_behavior.parquet
- config_name: health_policy_civic
  data_files: health_policy_civic.parquet
- config_name: ext_energy_ev
  data_files: ext_energy_ev.parquet
- config_name: ext_epidemiology
  data_files: ext_epidemiology.parquet
- config_name: ext_behavioral_swm
  data_files: ext_behavioral_swm.parquet
- config_name: ext_narrative_plan
  data_files: ext_narrative_plan.parquet
- config_name: ext_prose_ko
  data_files: ext_prose_ko/sido_*.parquet
---

# KO-Personas-Full-51M (Release v1.0.0, Schema v1.2)

[English](#english) | [한국어](#한국어)

---

## English

### Overview & Versioning

**KO-Personas-Full-51M** (Release **`v1.0.0`**, Modular Schema `v1.2`) is a modular, storage-lean 1:1 synthetic resident dataset of South Korea (`51,217,221` synthetic agents, `agent_id` `uint32` `0..51,217,220`, matching MOIS `DT_1B04005N` end-of-2024 resident registration totals across all 17 provinces and metropolitan cities) created for **KO-OP** ([GitHub](https://github.com/yj-yu/koreaworld-rpg), [Live Demo](https://yj-yu.github.io/koreaworld-rpg/)).

- **Semantic Release Versioning (`VERSION` & Git Tags)**: This dataset is versioned (`v1.0.0`, planned future upgrades `v1.1.0`, `v2.0.0`) so researchers can pin reproducible snapshots via `revision="v1.0.0"` in `load_dataset` / `hf_hub_download` while future releases add calibrated statistics, domain extensions, or enriched narratives without breaking the `agent_id` primary key.
- **Instant Sample Configs**: Load `sample_10k` (`10,000` stratified residents, ~1 MB) or `showcase_prose_ko` (`100,000` stratified residents, default viewer config) before pulling full 51.2M Parquet modules.

**Strict Synthetic Disclosure (`synthetic: true`, `estimated: true`, `pii_free: true`):**
- Every row in this dataset is a **synthetic model estimate** generated from aggregate public statistics.
- Zero rows describe a real individual, zero personal identifiable information (PII) was used, and no emails, phone numbers, resident registration numbers, URLs, or street addresses appear in any column.
- Full Korean names are generated from birth-cohort x sex pools and filtered through a unified **295-entry real public-figure blocklist** (with Unicode `Cf`/`Mn`/`Mc`/`Me`/Hangul-filler/variation-selector normalization and lone-surrogate safety), plus a deterministic secondary surname pool that guarantees `"기타"` never leaks into rendered names.
- Measured aggregate statistical targets (such as MOIS population totals, KOSIS census/HIES/Time Use tables, and KMP 2024-2025 digital adoption shares) are strictly separated from synthetic individual micro-draws.

### Modular Zero-Copy Architecture (v1.2)

All full-population Parquet modules share the exact positional primary key `agent_id` (`uint32`, `0..N-1`) and Zstd level-3 compression. Extension modules never modify the 5 core Parquet files, and `publish_ko_personas_hf.py` automatically synchronizes the YAML `configs:` block in the uploaded `README.md` to match the exact staged files:

1. **5 Core Modules (67 columns total, immutable v1.1 base)**:
   - `core_demographics.parquet` (13 cols): `agent_id`, `sido_id`, `sigungu_id`, `sex`, `age` (`0..100`), `birth_year`, `marital_id`, `edu_id`, `lfp_status`, `ksco7_id`, `ksic_id`, `surname_id`, `given_name_id`
   - `spatial_kinship_od.parquet` (18 cols): household/kinship links, home/work coordinates, nearest school index, `commute_km`, `commute_mode`
   - `economy_finance.parquet` (9 cols): `annual_wage_krw_k`, `hh_disposable_krw_k`, `income_decile`, `housing_tenure`, `monthly_spend_krw_k`, `mpc`, `debt_to_income`, `wfh_eligible`
   - `psyche_behavior.parquet` (18 cols): Big Five (`b5_O..N`), life satisfaction, loneliness, stress, social trust, risk aversion, time discount, prosociality, elasticities, speech register, lifestyle archetype, raw `hobby_mask`
   - `health_policy_civic.parquet` (9 cols): chronic risk index, mobility impairment, social ties, digital literacy, civic policy preferences
2. **Existing Domain Extensions (optional, zero-copy)**:
   - `ext_energy_ev.parquet` (8 cols): KEPCO 2024 summer tariff residential power, AC cooling peak, EV adoption & charging, solar PV
   - `ext_epidemiology.parquet` (8 cols): KDCA 2024-25 vaccination, susceptibility, 5-layer contact rates, isolation compliance
3. **New v1.2 SWM Behavioral & Korean Narrative Extensions (zero-copy)**:
   - `ext_behavioral_swm.parquet` (22 cols): 2-decimal quantized bounded rationality (`loss_aversion_lambda`, `status_quo_bias`, `decoy_sensitivity`, `present_bias_beta`, `social_desirability_bias`), household-consistent `housing_type_id` keyed by `household_id` (`0..4`: `아파트`, `연립다세대`, `단독주택`, `오피스텔`, `원룸고시원`, strictly forbidding `원룸고시원` for multi-person or owner/other households), age/employment-guarded `dsr_ratio` (strictly `0.0` for all minors `age < 19` and non-earners), cleaned `hobby_mask_clean` (2-3 valid age/income/marital-guarded bits with preschool-safe hobbies and zero impossible minor golf/stock/real-estate/parenting), `career_goal_id`, `skill_mask` (`uint32` indexing `SKILL_CATALOG_32`), PIANO 6 `civic_role_id`, KMP 2024/2025 `digital_ai_2024 <= digital_ai_2025` and `shortform_2024 <= shortform_2025`, and 6 pre-sim behavioral history codes `hist_code_0..5` (`[spending, housing, commute, civic, media, micro_econ]`)
   - `ext_narrative_plan.parquet` (10 cols): ultra-lean factorized narrative blueprint (`agent_id`, `narrative_seed`, `voice_style_id`, `life_stage_id` across 12 stages including `retired_senior` strictly `age >= 60` and `adult_break` for non-working adults `19..59`, `work_frame_id`, `daily_rhythm_id`, `civic_stance_id`, `hobby_primary_id`, `hobby_secondary_id`, `local_flavor_id`) for deterministic on-the-fly streaming rendering
   - `showcase_prose_ko.parquet`: stratified Dataset Viewer preview (default `100,000` rows across 17 sidos x 7 age bands) with key demographics + 3 Nemotron-style natural Korean prose columns (`persona` <= 125 chars, `professional_persona` <= 95 chars, `daily_civic_persona` <= 95 chars)
   - `ext_prose_ko/sido_00.parquet .. sido_16.parquet` (optional Full Materialized-Prose Mode, enabled via `--materialize-prose` and staged via `--include-materialized-prose`): 17 province-sharded Parquet files materializing all 3 Korean prose columns for every single resident (`51,217,221` rows total)
   - `render_ko_personas_prose.py` & `ko_personas_dataset.py`: standalone Python modules included in the repo so users of Compact Modular Mode can stream Korean prose on the fly in `< 2 GB` RAM

### Storage Budget Comparison (Measured Smoke Benchmark vs Estimated 51.2M Projection)

The table below strictly separates **measured** Zstd level-3 Parquet sizes from a reproducible `N=20,000` synthetic smoke benchmark (`seed=20261403`, `showcase_n=2,000`, `--materialize-prose`, plus optional `ext_energy_ev` and `ext_epidemiology` built via `build_ko_personas_extensions.py` with `seed=20261214` on the exact same `N=20,000` core; `20,000 / 20,000 = 100.00%` unique `persona`, `0` mixed-housing households, `0` stuttered sector/job stems, `233.28 MB` peak RSS) from **estimated** linear bytes/row projections to `51,217,221` rows. All projected totals are rounded directly from exact unrounded projected bytes (zero component rounding drift) and reported in both **binary GiB (`1024^3 = 1,073,741,824 B`)** and **decimal GB (`10^9 = 1,000,000,000 B`)**. Base Compact and Full totals explicitly exclude optional `ext_energy_ev.parquet` and `ext_epidemiology.parquet`, which are itemized separately and combined below. Small-N runs include fixed Parquet footer and dictionary metadata overhead, so actual full-scale 51.2M bytes/row is slightly lower.

| Module / Mode | Measured Rows (`N=20,000` smoke) | Measured Bytes (`measured: true`) | Measured B/row (`measured: true`) | Projected 51.2M GiB (`1024^3`, `estimated: true`) | Projected 51.2M GB (`10^9`, `estimated: true`) |
|---|---:|---:|---:|---:|---:|
| 5 Core Modules (`core_*` .. `health_*`, 67 cols) | 20,000 | 1,972,236 B | 98.612 B/row | 4.704 GiB | 5.051 GB |
| `ext_behavioral_swm.parquet` (22 cols) | 20,000 | 357,575 B | 17.879 B/row | 0.853 GiB | 0.916 GB |
| `ext_narrative_plan.parquet` (10 cols) | 20,000 | 271,646 B | 13.582 B/row | 0.648 GiB | 0.696 GB |
| `showcase_prose_ko.parquet` (stratified preview) | 2,000 | 180,566 B | 90.283 B/row | 0.0084 GiB (100k) | 0.0090 GB (100k) |
| **Base Compact Modular Mode Total (excl. energy/epi)** | **20,000 (+2k preview)** | **2,782,023 B** | **130.073 B/row (core+swm+plan)** | **6.213 GiB** | **6.671 GB** |
| `ext_prose_ko/sido_00..16.parquet` (17 shards, 3 prose cols) | 20,000 | 1,396,670 B | 69.834 B/row | 3.331 GiB | 3.577 GB |
| **Base Full Materialized-Prose Mode Total (excl. energy/epi)** | **20,000 (all 17 shards)** | **4,178,693 B** | **199.906 B/row (core+swm+plan+prose)** | **9.544 GiB** | **10.248 GB** |
| Optional: `ext_energy_ev.parquet` (8 cols) | 20,000 | 275,730 B | 13.787 B/row | 0.658 GiB | 0.706 GB |
| Optional: `ext_epidemiology.parquet` (8 cols) | 20,000 | 625,003 B | 31.250 B/row | 1.491 GiB | 1.601 GB |
| **Optional Domain Extensions Subtotal** | **20,000** | **900,733 B** | **45.037 B/row** | **2.148 GiB** | **2.307 GB** |
| **Combined Compact + Optional Extensions Total** | **20,000 (+2k preview)** | **3,682,756 B** | **175.110 B/row** | **8.361 GiB** | **8.978 GB** |
| **Combined Full Materialized-Prose + Optional Extensions Total** | **20,000 (all 17 shards)** | **5,079,426 B** | **244.943 B/row** | **11.692 GiB** | **12.554 GB** |

#### Measured Release `v1.0.0` Full 51,217,221-Row Artifact Sizes (`measured: true`, Zstd-3)

At full 1:1 national scale (`51,217,221` residents, `23,699,292` households, `153,651,663` Korean prose sentences across 17 province shards), Parquet dictionary and row-group compression outperforms the small-N projection:
- **5 Core Modules** (`core_demographics`, `spatial_kinship_od`, `economy_finance`, `psyche_behavior`, `health_policy_civic`): **`3.508 GiB`** (`73.541 B/row`)
- **Optional Domain Extensions** (`ext_energy_ev` `766.7 MiB`, `ext_epidemiology` `1,170.0 MiB`): **`1.891 GiB`**
- **v1.2 Behavioral SWM & Narrative Plan** (`ext_behavioral_swm` `824.2 MiB`, `ext_narrative_plan` `596.1 MiB`, `showcase_prose_ko` 100k `9.5 MiB`, `sample_10k` `~1.0 MiB`): **`1.396 GiB`**
- **17-Shard Full Materialized Korean Prose** (`ext_prose_ko/sido_00..16.parquet`, all `51,217,221` rows): **`3.097 GiB` (`3.325 GB`, `64.918 B/row`)**
- **Complete `v1.0.0` Release Total (All Modules + All 17 Prose Shards + Samples)**: **`9.892 GiB` (`10.622 GB`)**

### Quickstart Loading Examples

#### 1. DuckDB (Zero-Copy SQL Join Across Modular Parquet Files)

```python
import duckdb

con = duckdb.connect()
df = con.execute("""
    SELECT c.agent_id, c.sido_id, c.age, b.housing_type_id, b.dsr_ratio,
           b.loss_aversion_lambda, b.digital_ai_2025, n.life_stage_id
    FROM read_parquet('core_demographics.parquet') c
    JOIN read_parquet('ext_behavioral_swm.parquet') b USING(agent_id)
    JOIN read_parquet('ext_narrative_plan.parquet') n USING(agent_id)
    WHERE c.sido_id = 0 AND c.age BETWEEN 25 AND 39
    LIMIT 20
""").fetchdf()
print(df.head())
```

#### 2. Polars (Lazy Scan & Filter)

```python
import polars as pl

core = pl.scan_parquet("core_demographics.parquet")
swm = pl.scan_parquet("ext_behavioral_swm.parquet")
plan = pl.scan_parquet("ext_narrative_plan.parquet")

seoul_30s = (
    core.filter((pl.col("sido_id") == 0) & pl.col("age").is_between(30, 39))
    .join(swm, on="agent_id")
    .join(plan, on="agent_id")
    .select(["agent_id", "age", "housing_type_id", "dsr_ratio", "civic_role_id"])
    .limit(100)
    .collect()
)
```

#### 3. Hugging Face `datasets` (Instant Sample, Showcase, or Version-Pinned Shards)

```python
from datasets import load_dataset

# Ultra-light 10k stratified sample (~1 MB), pinned to release v1.0.0
sample = load_dataset("yj2218/ko-personas-51m", "sample_10k", split="train", revision="v1.0.0")

# Default stratified 100k Korean prose showcase
showcase = load_dataset("yj2218/ko-personas-51m", "showcase_prose_ko", split="train", streaming=True, revision="v1.0.0")
for row in showcase.take(3):
    print(row["full_name"], row["persona"])
```

#### 4. On-the-Fly Streaming Korean Prose Renderer (`render_ko_personas_prose.py`)

```bash
# Stream Seoul (sido 0) residents directly from the Compact Modular Mode files (< 2 GB RAM)
python3 render_ko_personas_prose.py --dir . --sido 0 --limit 1000 --format jsonl --out seoul_1k.jsonl

# Materialize a specific province shard to Zstd-3 Parquet
python3 render_ko_personas_prose.py --dir . --sido 8 --format parquet --out gyeonggi_prose.parquet
```

### Provenance, Licenses & Safety

- **Dataset & Code Licenses**: Synthetic dataset outputs are released under **CC BY 4.0**. Pipeline code in `koreaworld-rpg` (including the bundled `render_ko_personas_prose.py` and `ko_personas_dataset.py` scripts) is licensed under **GNU AGPL-3.0-or-later** (preserving `LICENSE`, `NOTICE`, and `LICENSE-DATA.md`).
- **Public Statistical Inputs (Measured Aggregate Targets)**:
  - MOIS `DT_1B04005N` end-of-2024 resident registration population (`51,217,221`), Statistics Korea KOSIS census, HIES, Household Finances, and Time Use tables (Korea Open Government License Type 1).
  - KISDI Korea Media Panel (KMP) 2024-2025 generative AI & short-form video adoption rates by age band.
  - Spatial building/school calibration from OpenStreetMap / Overture Maps (ODbL 1.0) and MOLIT V-World (KOGL Type 1).
- **Privacy & Realism Guarantees**:
  - Zero PII, zero real personal records, 295-entry real public-figure blocklist, zero `"기타"` surname leaks, zero minor mortgage/DSR (`dsr_ratio == 0.0` for all `age < 19` and non-earners), zero impossible minor golf/stock/real-estate/parenting hobbies, preschool-safe hobbies and skills, zero `retired_senior` labels below age 60, 100% household-consistent `housing_type_id`, zero multi-person or owner `원룸고시원`, and zero banned punctuation (`U+2013`, `U+2014`, `U+00B7`).
- **Limitations**:
  - Individual traits, bounded rationality parameters, behavioral history codes, and Korean prose are model estimates (`synthetic: true`, `estimated: true`) designed for agent-based social world simulation and evaluation, not empirical survey records or forecasts.

---

## 한국어

### 개요 및 버전 관리

**KO-Personas-Full-51M** (릴리스 **`v1.0.0`**, 모듈 스키마 `v1.2`)은 행정안전부 2024년 말 주민등록인구(`DT_1B04005N`, 전국 17개 시도 총 `51,217,221`명)에 맞춘 1:1 합성 인구 데이터셋입니다. 모든 모듈이 공통 기본키 `agent_id` (`uint32`, `0..51,217,220`)로 정렬되어 있어, 5개 핵심 Parquet 파일을 건드리지 않고(Zero-Copy) 행동경제(SWM) 및 한국어 줄글(Nemotron 스타일 3개 패싯) 확장 모듈을 결합할 수 있습니다.

- **시맨틱 버전 업그레이드 지원 (`VERSION` 및 Git 태그)**: 현재 배포 버전은 **`v1.0.0`** 이며, 향후 신규 공공 통계 보정이나 추가 도메인 확장이 들어갈 때 `v1.1.0`, `v2.0.0` 형태로 버전업됩니다. `load_dataset("yj2218/ko-personas-51m", ..., revision="v1.0.0")`처럼 특정 버전을 고정해 재현성을 유지할 수 있습니다.
- **즉시 체험용 샘플 구성**: 전체 5,121만 행을 내려받기 전에 초경량 1만 명 층화 샘플(`sample_10k`, 약 1 MB) 또는 10만 명 뷰어 기본 샘플(`showcase_prose_ko`)을 먼저 불러와 확인할 수 있습니다.

**합성 데이터 및 정직한 표기 원칙 (`synthetic: true`, `estimated: true`, `pii_free: true`):**
- 이 데이터셋의 모든 행은 공공 집계 통계에서 생성한 **합성 모형 추정치**이며 실존 인물의 기록이 아닙니다.
- 이메일, 전화번호, 주민등록번호, URL, 도로명 상세주소 등 개인정보(PII)를 일절 포함하지 않습니다.
- 출생 코호트와 성별에 맞춘 한국어 성명을 생성하며, **295명 실존 정치인 및 저명 공직자, 유명인 차단 목록**(Unicode `Cf`/`Mn`/`Mc`/`Me`/한글 채움 문자/변형 선택자 정규화 적용)으로 필터링하고, 성씨 코드 `40("기타")`는 결정론적 보조 성씨 풀로 치환해 `"기타"` 누출을 원천 차단합니다.
- 실측 공공 통계 목표치(행안부, 통계청 KOSIS, KMP 2024-2025 등)와 합성 개인 모형 추정치를 엄격히 분리해 표기합니다.

### v1.2 모듈형 아키텍처

`publish_ko_personas_hf.py`는 실제 스테이징된 Parquet 파일 구성에 맞춰 업로드용 `README.md`의 YAML `configs:` 목록을 자동으로 동기화합니다.

1. **핵심 5개 모듈 (총 67컬럼, 불변 v1.1 기반)**:
   - `core_demographics.parquet`, `spatial_kinship_od.parquet`, `economy_finance.parquet`, `psyche_behavior.parquet`, `health_policy_civic.parquet`
2. **기존 도메인 확장 (선택, Zero-Copy)**:
   - `ext_energy_ev.parquet` (전력, 냉방, 전기차, 태양광), `ext_epidemiology.parquet` (백신, 접촉 행렬, 격리 순응도)
3. **신규 v1.2 행동 SWM 및 한국어 줄글 확장 (Zero-Copy)**:
   - `ext_behavioral_swm.parquet` (22컬럼): 제한적 합리성 5지표(소수점 2자리 양자화 `float32`), `household_id` 기준 가구 일관성 100% 주거유형 `housing_type_id` (`아파트`, `연립다세대`, `단독주택`, `오피스텔`, `원룸고시원`, 다인가구 및 자가/기타의 `원룸고시원` 원천 금지), 연령 및 취업 상태 가드가 적용된 `dsr_ratio` (만 19세 미만 미성년자 및 비취업자 전원 `0.0`), 현실성 정제 취미 비트마스크 `hobby_mask_clean` (미취학 아동 전용 취미 및 미성년자 골프/주식/부동산/육아 원천 차단), `career_goal_id`, `skill_mask` (`SKILL_CATALOG_32`), PIANO 6개 시민 역할 `civic_role_id`, KMP 2024-2025 생성형 AI 및 숏폼 이용률(`2024 <= 2025`), 사전 행동 이력 코드 `hist_code_0..5` (`[spending, housing, commute, civic, media, micro_econ]`)
   - `ext_narrative_plan.parquet` (10컬럼): 초경량 요인화 서사 설계도 (`agent_id`, `narrative_seed`, `voice_style_id`, 만 60세 이상 전용 `retired_senior`와 만 19-59세 비취업 성인용 `adult_break`를 구분한 12단계 `life_stage_id`, `work_frame_id`, `daily_rhythm_id`, `civic_stance_id`, `hobby_primary_id`, `hobby_secondary_id`, `local_flavor_id`)
   - `showcase_prose_ko.parquet`: Hugging Face 뷰어용 17개 시도 x 7개 연령대 층화 미리보기(기본 10만 행)와 3개 한국어 줄글 컬럼(`persona`, `professional_persona`, `daily_civic_persona`)
   - `ext_prose_ko/sido_00.parquet .. sido_16.parquet` (선택형 전체 줄글 실체화 모드, `--materialize-prose` 및 `--include-materialized-prose` 사용 시 포함): 전국 5,121만 행 전체의 3개 한국어 줄글을 17개 시도별 Parquet 샤드로 저장
   - `render_ko_personas_prose.py`: 기본 컴팩트 모듈 모드(`6.213 GiB` / `6.671 GB` 추정)만 다운로드한 사용자도 2 GB 미만 메모리에서 원하는 시도, 시군구, 연령대의 한국어 줄글을 즉시 스트리밍 생성할 수 있는 독립 Python 렌더러

### 저장 용량 비교 (N=20,000 실측 스모크 벤치마크 및 5,121만 행 선형 추정)

아래 표는 `N=20,000` 합성 스모크 벤치마크(`seed=20261403`, Zstd 레벨 3, `showcase_n=2,000`, `--materialize-prose`, 동일 코어에 `build_ko_personas_extensions.py` `seed=20261214` 적용; `persona` 고유율 `20,000 / 20,000 = 100.00%`, 가구 주거유형 혼재 `0`건, 업종 및 직무 어간 중복 `0`건, 최대 RSS `233.28 MB`)의 **실측값**(`measured: true`)과 이를 `51,217,221`행으로 선형 외삽한 **추정치**(`estimated: true`)를 구분해 제시합니다. 모든 추정 합계는 반올림 전 바이트 합계에서 직접 계산(반올림 오차 0)했으며 **이진 GiB (`1024^3 B`)** 와 **십진 GB (`10^9 B`)** 를 함께 표기합니다. 기본 컴팩트/전체 합계에는 선택형 도메인 확장(`ext_energy_ev`, `ext_epidemiology`)이 제외되어 있으며, 선택 확장 포함 합계를 별도 행으로 병기했습니다. 소규모 실행에는 Parquet 푸터와 사전 메타데이터 고정 오버헤드가 포함되므로 실제 5,121만 행 전체 빌드에서는 행당 바이트 수가 이보다 소폭 더 낮아집니다.

| 모듈 / 배포 모드 | 스모크 실측 행 수 | 실측 파일 크기 (`measured: true`) | 실측 행당 바이트 (`measured: true`) | 51.2M 추정 GiB (`1024^3`, `estimated: true`) | 51.2M 추정 GB (`10^9`, `estimated: true`) |
|---|---:|---:|---:|---:|---:|
| 핵심 5개 모듈 (67컬럼) | 20,000 | 1,972,236 B | 98.612 B/row | 4.704 GiB | 5.051 GB |
| `ext_behavioral_swm.parquet` (22컬럼) | 20,000 | 357,575 B | 17.879 B/row | 0.853 GiB | 0.916 GB |
| `ext_narrative_plan.parquet` (10컬럼) | 20,000 | 271,646 B | 13.582 B/row | 0.648 GiB | 0.696 GB |
| `showcase_prose_ko.parquet` (층화 미리보기) | 2,000 | 180,566 B | 90.283 B/row | 0.0084 GiB (10만 행) | 0.0090 GB (10만 행) |
| **기본 컴팩트 모듈 모드 합계 (에너지/역학 제외)** | **20,000 (+2k 미리보기)** | **2,782,023 B** | **130.073 B/row (핵심+SWM+설계)** | **6.213 GiB** | **6.671 GB** |
| `ext_prose_ko/sido_00..16.parquet` (17개 샤드, 줄글 3컬럼) | 20,000 | 1,396,670 B | 69.834 B/row | 3.331 GiB | 3.577 GB |
| **기본 전체 줄글 실체화 모드 합계 (에너지/역학 제외)** | **20,000 (17개 샤드 포함)** | **4,178,693 B** | **199.906 B/row (핵심+SWM+설계+줄글)** | **9.544 GiB** | **10.248 GB** |
| 선택: `ext_energy_ev.parquet` (8컬럼) | 20,000 | 275,730 B | 13.787 B/row | 0.658 GiB | 0.706 GB |
| 선택: `ext_epidemiology.parquet` (8컬럼) | 20,000 | 625,003 B | 31.250 B/row | 1.491 GiB | 1.601 GB |
| **선택 도메인 확장 소계** | **20,000** | **900,733 B** | **45.037 B/row** | **2.148 GiB** | **2.307 GB** |
| **통합 컴팩트 + 선택 도메인 확장 합계** | **20,000 (+2k 미리보기)** | **3,682,756 B** | **175.110 B/row** | **8.361 GiB** | **8.978 GB** |
| **통합 전체 줄글 실체화 + 선택 도메인 확장 합계** | **20,000 (17개 샤드 포함)** | **5,079,426 B** | **244.943 B/row** | **11.692 GiB** | **12.554 GB** |

#### 릴리스 `v1.0.0` 전국 5,121만 7,221행 실측 산출물 용량 (`measured: true`, Zstd-3)

전국 1:1 전체 규모(`51,217,221`명, `23,699,292`가구, 17개 시도 한국어 줄글 `153,651,663`문장) 실측 결과, 대용량 사전 압축 효과로 소규모 추정치보다 용량이 더 절감되었습니다.
- **핵심 5개 모듈** (`core_demographics`, `spatial_kinship_od`, `economy_finance`, `psyche_behavior`, `health_policy_civic`): **`3.508 GiB`** (`73.541 B/row`)
- **선택 도메인 확장 2종** (`ext_energy_ev` `766.7 MiB`, `ext_epidemiology` `1,170.0 MiB`): **`1.891 GiB`**
- **v1.2 행동 SWM 및 줄글 설계도** (`ext_behavioral_swm` `824.2 MiB`, `ext_narrative_plan` `596.1 MiB`, `showcase_prose_ko` 10만 행 `9.5 MiB`, `sample_10k` 약 `1.0 MiB`): **`1.396 GiB`**
- **17개 시도 전체 한국어 줄글 샤드** (`ext_prose_ko/sido_00..16.parquet`, 5,121만 7,221행 전원): **`3.097 GiB` (`3.325 GB`, `64.918 B/row`)**
- **`v1.0.0` 전체 릴리스 합계 (전 모듈 + 17개 줄글 샤드 + 샘플)**: **`9.892 GiB` (`10.622 GB`)**

### 라이선스 및 출처

- 합성 데이터셋 산출물은 **CC BY 4.0** 라이선스로 배포되며, `koreaworld-rpg` 생성 파이프라인 코드(함께 포함되는 `render_ko_personas_prose.py`, `ko_personas_dataset.py` 포함)는 **GNU AGPL-3.0-or-later** 라이선스입니다(`LICENSE`, `NOTICE`, `LICENSE-DATA.md` 보존).
- 공공 집계 입력 출처: 행정안전부 주민등록인구(`DT_1B04005N`), 통계청 KOSIS 인구, 가계동향, 생활시간조사(공공누리 제1유형), 정보통신정책연구원 한국미디어패널(KMP 2024-2025), OpenStreetMap / Overture Maps (ODbL 1.0), 국토교통부 V-World (공공누리 제1유형).
