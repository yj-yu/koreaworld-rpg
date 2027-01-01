# KO-OP 논문 기반 설계서: 한국 다중 스케일(미시, 도시, 국가) 소셜 월드 모델 및 벤치마크 플랫폼 / KO-OP Paper Foundation: An Open Multi-Scale Korean Social World Model and Coupled City-National Benchmark

[한국어](#한국어-논문-기반-설계서) | [English](#english-paper-foundation)

---

## 한국어 논문 기반 설계서

### 초록 (Abstract)

기존의 언어모형 기반 사회 시뮬레이션은 주로 비공간적 설문 응답이나 단발성 텍스트 상호작용에 머물러 있으며, 반대로 정적 3D GIS 디지털 트윈은 제한적 합리성을 지닌 시민의 의사결정과 다중 웨이브 사회 확산, 거시경제 피드백을 결여하고 있습니다. 본 연구 기반 설계서는 실제 대한민국의 3D 공간 환경(서울 25개 자치구, 전국 17개 시도, 228개 시군구) 위에 한국 공공 통계(`measured: true`)로 보정된 미시-중시-거시 폐루프 소셜 월드 모델 **KO-OP**을 구축하고 재현 가능한 벤치마크 프로토콜을 제시합니다. KO-OP은 브라우저 클라이언트 부담을 `0 B`로 유지한 채 서버에서 (1) 200만~1,000만 명 GPU 이동 엔진, (2) 360명 한국 심층 페르소나, 장기 행동 이력, 제한적 합리성 커널, 5계층 접촉망 및 PIANO 병렬 인지 제어기, (3) 8개 결합 도메인 분기(거시경제, 전월세/DSR, 5계층 SEIR-V 역학, 열섬/PM2.5/전력망, 대중교통/항만/고속철 물류, 서울 7대 사회문제, 228개 시군구 소멸위험, 행정/여론)를 동시 구동합니다. 원커맨드 아티팩트 출력기(`npm run paper:artifacts`, `configHash = 5ae3bb6a81839509`)는 4단계 페르소나 접지 상승(Peng et al. *Science Advances* 2026 5대 왜곡 및 Lukauskas 2026 Cronbach alpha), PPI++ 통계적 대체 가능성 및 2024->2025 한국미디어패널 시계열 드리프트 경보, EASE 5/5 음성 대조군, 그리고 4개 도시 및 국가 반사실 정책 프로토콜(`E1`~`E4`, `40/40` 방향성 검증 통과, `liveMutated: false`)을 결정론적으로 재현합니다.

### 1. 핵심 연구 질문 (Core Research Questions)

- **RQ1 (미시-중시-거시 폐루프 결합)**: 단일 정책 개입(예: 서울 대중교통 요금 및 재택근무, 한국은행 기준금리 인상 및 주거 완충, 국가 균형발전, 동시 복합위기 대응)이 서울 25개 자치구와 전국 228개 시군구의 8개 분기 전반에 어떤 정량적 교차 파급(cross-branch spillover)을 일으키는가?
- **RQ2 (행동 이력 및 제한적 합리성 접지)**: `empty -> demographic_only -> interview_only -> kr_deep_personas + behavioral_history + bounded_rationality`로 접지 수준을 높일 때 5대 왜곡 거울 지표와 심리측정학적 신뢰도가 단조적으로 개선되는가?
- **RQ3 (통계적 대체 가능성과 시계열 드리프트)**: PPI++가 편향된 원시 디지털 트윈을 소표본 실측 앵커로 교정해 실측 단독 기준선을 능가하는 조건과, 급격한 시계열 이동(2024->2025 생성형 AI, 숏폼 이용률)에서 드리프트 경보가 필요한 한계는 무엇인가?
- **RQ4 (오픈 한국형 테스트베드 보완성)**: 개방적이고 감사 가능한 공간, 공공통계, 거시경제 결합 테스트베드인 KO-OP은 Simile의 개인 수준 행동 파운데이션 모형이나 Dalpha(Cobra World Model) 같은 상용 소셜 월드 모델을 어떻게 학술적으로 보완하는가?

### 2. 공식 아키텍처 및 데이터 출처 매니페스트 (`measured: true` vs `measured: false`)

| 계층 / 데이터셋 | 파일 경로 | 기준 시점 및 기관 | 실측 여부 (`measured`) | 역할 |
| --- | --- | --- | --- | --- |
| 서울 생활인구 25구 주야간 패턴 | `research/seoulsim/data/living-pop-gu-2025.json` | 2025, 서울시 (`OA-15439`) | `true` | 25구 통근 유출입 및 역학 접촉 결합 |
| 전국 및 서울 출생통계, 연령 코호트 | `research/seoulsim/data/korea-targets.json`, `demography-targets.json` | 2024 확정, 통계청 / 행안부 | `true` | 전국 TFR `0.75`, 서울 `0.58`, 65세+ `20.03%` |
| 228개 시군구 소멸위험 및 서울 7대 사회문제 | `public/data/social/korea-social.json`, `seoul-social.json` | 2023~2026-11, 행안부/고용정보원/질병청/소방청/서울시 | `true` | 소멸위험 `152곳`, 고위험 `70곳`, 심정지 생존율 `9.5%`, 통근 `32.66분` |
| 한국 접촉 조사 일평균 접촉 수 | `research/seoulsim/data/kr-panel-benchmark-cells.json` | 2023-12~2024-02, Son et al. (2025) | `true` | 일평균 `4.81명/일` (`n=1,987`) |
| 한국미디어패널 2024 대비 2025 이용률 | `research/seoulsim/data/kr-panel-benchmark-cells.json` | 2024 vs 2025, KISDI (Kim and Cho 2026) | `true` | 생성형 AI `13.7% -> 31.6%`, 숏폼 `69.6% -> 86.5%` |
| 거시경제 및 주택 점유형태, 지하철 승하차 | `kr-calibration-anchors.json`, `public/lib/tenure.js`, `seoul-metro-hours.json` | 2025~2026-11, 한은/통계청/서울시 (`OA-12252`) | `true` | CPI `2.7%`, 기준금리 `3.25%`, 305역 `11,356,836건/일` |
| 360명 모듈형 한국 심층 페르소나 코퍼스 (compact v2) | `research/seoulsim/data/kr-deep-personas.json`, `research/seoulsim/society/persona-modules/` | 합성 (`koop-kr-deep-personas/2`, `342,584 B`, `CC-BY-4.0`, 무 PII) | `false` (`estimated: true`) | 17개 시도, 서울 25구 층화 Nemotron-Korea PGM, 3종 한국어 줄글, 온디맨드 인터뷰 |
| 5계층 접촉 분할, 부산항/철도 위상 프록시, 감사 임계값 | `port-freight.json`, `regional_rail.json`, `twin-distortion-audit.mjs` | OSM / 노선도 / 문헌 기준 | `false` (`estimated: true`) | 물류 용량 프록시 및 문헌 기반 진단 임계값 |

### 3. 실험 프로토콜 및 검증된 원문 결과 (`npm run paper:artifacts`)

재현 명령: `npm run paper:artifacts -- --out .cache/paper-artifacts --seeds 2026,2027,2028 --weeks 24 --ablation-minds 48 --ablation-weeks 12 --json`

- 통합 아티팩트 해시: `configHash = 5ae3bb6a81839509` (도시/국가 프로토콜 해시 `a8102609f8220a1f`, EASE 제거 해시 `62f6091209ad3dcf`, SWM 벤치마크 해시 `82886cdf09a4a234`)
- 소요 시간 및 클라이언트 영향: `22,903 ms`, `liveMutated = false`, `matchedRng = true`, `bootJsDeltaBytes = 0`, `totalJsDeltaBytes = 0`, `drawCallsDelta = 0`
- 전체 게이트: `swmAllGatesPassed = true`, `easeNegativeControlsPassed = true` (`5/5`), `walkForwardZeroLeakage = true`, `cityNationalDirectionalPassed = true` (`40/40`)

#### 3.1 Table 1: 4단계 페르소나 접지 상승 (`table1_persona_grounding_4tier.csv`, `estimated: true`)

| 단계 | MAE (평균 +/- SD) | 종합 왜곡 | SD 비율 | 셀 내 SD 비율 | PDP 평탄도 | 바람직성 격차 | 제한적 합리성 | 평균 Cronbach alpha |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `empty` | `0.7150 +/- 0.0059` | `0.8603` | `0.2501` | `0.2987` | `0.9535` | `0.7362` | `0 / 3` | `0.0044` |
| `demographic_only` | `0.5990 +/- 0.0033` | `0.5509` | `0.4051` | `0.3696` | `0.4027` | `0.4481` | `0 / 3` | `0.7283` |
| `interview_only` | `0.4106 +/- 0.0012` | `0.2192` | `0.7116` | `0.6570` | `0.0907` | `0.1610` | `2 / 3` | `0.9349` |
| `kr_deep_personas_behavioral_history_bounded_rationality` | `0.2610 +/- 0.0015` | `0.0543` | `0.9439` | `0.8606` | `0.0350` | `0.0737` | `3 / 3` | `0.9726` |

#### 3.2 Table 2: PPI++ 통계적 대체 가능성, 실측 기준선 경합 및 시계열 드리프트 (`table2_ppi_horserace_drift.csv`)

| 실측 셀 (`measured: true`) | 실측 기준값 | 드리프트 경보 (`shiftPp`) | 원시 합성 추정 | PPI++ 추정 (`95% CI`) | 상관계수 `r` | 표본 절감률 | 전체평균 / 연령성별 / PPI++ LOO RMSE | 95% 커버리지 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `kostat_2024_life_satisfaction` | `6.4` | `false` (`none`) | `6.9371` | `6.5188` (`[6.3168, 6.7208]`) | `0.7190` | `45.14%` | `1.0869` / `1.0478` / `0.7619` | `0.9667` |
| `kostat_2024_loneliness_rate` | `0.211` | `false` (`none`) | `0.3241` | `0.2671` (`[0.2119, 0.3223]`) | `0.6705` | `39.42%` | `0.2829` / `0.2698` / `0.2111` | `0.9667` |
| `kdca_2024_stress_perception_rate` | `0.259` | `false` (`none`) | `0.3708` | `0.3124` (`[0.2517, 0.3732]`) | `0.6706` | `39.40%` | `0.3109` / `0.2976` / `0.2321` | `0.9667` |
| `son2025_daily_contacts_mean` | `4.81` | `false` (`none`) | `5.4170` | `4.9656` (`[4.7078, 5.2233]`) | `0.6937` | `42.03%` | `1.3493` / `1.3008` / `0.9790` | `0.9667` |
| `kmp_2024_2025_generative_ai_use` | `0.316` | `true` (`+17.9 pp`, `high`) | `0.4235` | `0.3658` (`[0.2989, 0.4326]`) | `0.6466` | `36.60%` | `0.3346` / `0.3222` / `0.2567` (직전 `0.4309`) | `0.9667` |
| `kmp_2024_2025_short_form_video_use` | `0.865` | `true` (`+16.9 pp`, `high`) | `0.8865` | `0.8407` (`[0.8091, 0.8723]`) | `0.6051` | `31.24%` | `0.1517` / `0.1491` / `0.1215` (직전 `0.2175`) | `0.9583` |

#### 3.3 Table 3: EASE 음성 대조군 제거 검증 (`table3_ease_ablations.csv`, 3시드, `48명`, `12주`, `5/5` 통과)

| 음성 대조군 | 제거 실험군 | 전체 활성화 평균 | 제거 평균 | 개선폭 (`delta`) | 통과 |
| --- | --- | --- | --- | --- | --- |
| `kalman_reduces_macro_mae` | `no_kalman` | `2.3537` | `3.1660` | `0.8123` | `true` |
| `variance_floor_prevents_mode_collapse` | `no_variance_floor` | `0.2715` | `0.0594` | `0.2121` | `true` |
| `contact_calib_converges_son2025` | `no_contact_calib` | `0.0047` | `2.0030` | `1.9983` | `true` |
| `dialogue_and_norms_drive_spread` | `no_dialogue_or_norms` | `61.3333` | `0.0000` | `61.3333` | `true` |
| `reflection_tree_produces_l1_l2` | `no_reflection_tree` | `382.6667` | `0.0000` | `382.6667` | `true` |

#### 3.4 Table 4: 4대 도시 및 국가 결합 반사실 프로토콜 교차 파급 행렬 (`table4_city_national_spillovers.csv`, 3시드 평균 및 95% CI, `40/40` 방향성 통과)

| 실험 ID (`estimated: true`) | 방향성 | 거시경제 (`CPI YoY`) | 주거신용 (`Youth RIR / 격차`) | 역학/접촉 (`접촉 / ILI / R_eff`) | 기후/전력 (`PM2.5 / 예비율`) | 교통/물류 (`지하철 / 회복력`) | 사회문제 (`통근 / 취약지수`) | 인구 (`TFR / 소멸위험`) | 행정/형평 (`만족도 / 격차`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `E1_seoul_mobility_climate` (서울 25구, 24주/6주 유행기) | `7/7` | `-0.09 pp` (`[-0.10, -0.07]`) | `-0.12 pp` (`[-0.13, -0.10]`) | 접촉 `-0.313/일`, 6주 `R_eff -0.062` | PM2.5 `-3.15 ug/m3` | 지하철 `-19.74 pp`, 버스 `-15.86 pp` | 통근 `-6.48분` | 서울 TFR `+0.0133` | 서울 만족 `+3.50` |
| `E2_rate_hike_housing_shield` (금리 +1.5%p vs 완충, 24주) | `12/12` | 스트레스 CPI `-0.08 pp` | 스트레스 RIR `+3.95 pp`, 완충 `-4.83 pp` (`[-4.84, -4.81]`), DSR `-1.12 pp` | 접촉 `-0.177/일` | PM2.5 `-1.57 ug/m3` | 지하철 `-8.40 pp` | 취약지수 `-7.83` (`[-7.86, -7.80]`) | 서울 TFR `+0.0277` | 서울 만족 `+1.90` |
| `E3_national_regional_balance` (전국 17시도/228시군구, 24주) | `11/11` | `0.00 pp` | 서울-비수도권 RIR 격차 `-4.51 pp` (`[-4.53, -4.50]`) | 접촉 `-0.133/일` | PM2.5 `-2.37 ug/m3` | 공급망 회복력 `+1.57` | 취약지수 `-3.87` (`[-3.89, -3.86]`) | 전국 TFR `+0.0480`, 소멸 `-2곳`, 고위험 `-2곳` | 비수도권 격차 `+0.138`, 농어촌 `+2.818` |
| `E4_compound_crisis_resilience` (5중 복합위기, 6주 급성기) | `10/10` | `-1.34 pp` (`[-1.35, -1.32]`) | `-1.10 pp` (`[-1.11, -1.08]`) | ILI `-33.43`, `R_eff -0.068`, 응급실 `-22.17 pp` | 전력예비율 `+6.69 pp` | 회복력 `+3.58`, 운임 `-1.64` | 취약지수 `-5.52`, 쉼터 사각 `-3,407명` | 전국 TFR `+0.0130` | 서울 만족 `+3.10` |

평균 결합 활성 분기 수는 `7.75 / 8`, 서울 25구 최대 만족도 편차 `8.70`, 전국 17시도 최대 편차 `5.50`으로 미시-중시-거시 다중 분기 창발이 확인되었습니다.

### 4. 타당성 위협, 윤리 및 개인정보 보호, 재현 체크리스트

- **타당성 위협**: (1) 합성 페르소나(`360명`)는 실존 응답자가 아니므로 외부 인간 설문 표본을 대체하지 않습니다. (2) 부산항/고속철 위상 프록시와 5계층 접촉 분할은 `measured: false` 구조 가정에 의존합니다. (3) 모든 시뮬레이션 결과는 정책 시나리오 간 상대적 방향과 메커니즘을 탐색하는 모형 추정(`estimated: true`)이며 예측이 아닙니다.
- **윤리 및 개인정보 보호**: 실존 인물 식별자, 실존 정치인 이름, 상용 게임/영화/차량 브랜드, 개인정보(PII)를 일절 포함하지 않습니다. 외부 페르소나 임포터(`scripts/import-kr-personas.mjs`)는 허용 라이선스와 PII 차단 검사를 강제합니다.
- **재현 체크리스트**:
  ```bash
  npm run personas:check
  npm run bench:swm
  npm run paper:artifacts
  npm run test:bg-sim
  ```
- 실세계 활용처와 수요 섹터 연결은 [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md)에 정리되어 있습니다.

---

## English Paper Foundation

### Abstract

Text-only LLM survey simulators lack 3D spatial bottlenecks, real municipal infrastructure, and coupled macroeconomic feedback, while static 3D GIS digital twins lack bounded-rational citizen minds, multi-wave social diffusion, and counterfactual policy dynamics. This foundation blueprint defines **KO-OP** as an open, auditable, multi-scale Korean Social World Model spanning micro citizens (2M to 10M mobility plus 360 stratified deep personas), meso city scale (Seoul 25 gu), and macro national scale (17 sido, 228 sigungu), with **zero browser client overhead** (`0 B` added to `src/`, `index.html`, or `public/`). Every public agency anchor is strictly tagged `measured: true`, separated from `measured: false` structural assumptions and `estimated: true` simulation outputs. A single reproducible exporter (`npm run paper:artifacts`, `configHash = 5ae3bb6a81839509`) verifies 4-tier persona grounding lift across the 5 Peng, Toubia et al. (*Science Advances* 2026) distortions and Lukauskas (2026) Cronbach's alpha, PPI++ statistical substitutability and 2024 to 2025 Korea Media Panel temporal-drift warnings, 5/5 EASE negative controls with zero-leakage walk-forward skill, and 4 canonical City+National coupled counterfactual experiments (`E1` to `E4`, `40/40` directional checks passed, `liveMutated: false`).

### 1. Core Research Questions

- **RQ1 (Closed-Loop Multi-Scale Spillovers)**: How does a single city or national intervention ripple quantitatively across all 8 coupled branches (macro economy, Jeonse/Wolse DSR, 5-layer SEIR-V contacts, UHI/PM2.5/power grid, transit/port/rail logistics, 7 Seoul social problems, 228-sigungu extinction risk, and governance/opinion)?
- **RQ2 (Longitudinal Grounding Lift)**: Does progressing through `empty -> demographic_only -> interview_only -> kr_deep_personas + behavioral_history + bounded_rationality` produce monotonic reduction across all 5 funhouse-mirror distortions and lift multi-item psychometric reliability?
- **RQ3 (Statistical Substitutability and Drift Guards)**: Under what correlation and bias regimes does PPI++ outperform naive twins and real-data-only baselines, and how reliably do temporal-drift flags catch rapid real-world adoption jumps (2024 to 2025 generative AI and short-form video)?
- **RQ4 (Open Testbed Complementarity)**: How does an open, spatially grounded, Korean-statistics-coupled platform complement individual behavioral foundation models (Simile) and commercial trajectory simulators (Dalpha Cobra World Model)?

### 2. Data Provenance Matrix (`measured: true` vs `measured: false`)

| Layer / Dataset | Repository Path | Period and Agency | Measured Flag | Role |
| --- | --- | --- | --- | --- |
| Seoul 25-gu Living Population | `research/seoulsim/data/living-pop-gu-2025.json` | 2025, Seoul Open Data (`OA-15439`) | `true` | Diurnal commute coupling and contact mixing |
| National & Seoul Fertility / Age Cohorts | `research/seoulsim/data/korea-targets.json`, `demography-targets.json` | 2024 final, KOSTAT / MOIS | `true` | National TFR `0.75`, Seoul `0.58`, age 65+ `20.03%` |
| 228-Sigungu Extinction & 7 Seoul Social Domains | `public/data/social/korea-social.json`, `seoul-social.json` | 2023 to 2026-11, MOIS/KEIS/KDCA/NFA/Seoul | `true` | `152` at-risk / `70` high-risk units, OHCA `9.5%`, commute `32.66 min` |
| Korean Interpersonal Contact Mean | `research/seoulsim/data/kr-panel-benchmark-cells.json` | 2023-12 to 2024-02, Son et al. (2025) | `true` | `4.81` daily contacts (`n=1,987`) |
| Korea Media Panel 2024 vs 2025 Waves | `research/seoulsim/data/kr-panel-benchmark-cells.json` | 2024 vs 2025, KISDI (Kim and Cho 2026) | `true` | GenAI `13.7% -> 31.6%`, short-form video `69.6% -> 86.5%` |
| Macro Anchors, 2025 Tenure, Seoul Metro Taps | `kr-calibration-anchors.json`, `public/lib/tenure.js`, `seoul-metro-hours.json` | 2025 to 2026-11, BOK/KOSTAT/Seoul (`OA-12252`) | `true` | CPI `2.7%`, BOK `3.25%`, 305 stations `11,356,836` taps/day |
| 360-Citizen Modular Deep Korean Persona Corpus (Compact v2) | `research/seoulsim/data/kr-deep-personas.json`, `research/seoulsim/society/persona-modules/` | Synthetic (`koop-kr-deep-personas/2`, `342,584 B`, `CC-BY-4.0`, PII-free) | `false` (`estimated: true`) | Stratified 17-sido / 25-gu Nemotron-Korea PGM, 3-facet Korean prose, on-demand interviews |
| 5-Layer Contact Split, Port/Rail Proxies, Audit Thresholds | `port-freight.json`, `regional_rail.json`, `twin-distortion-audit.mjs` | OSM / line maps / literature thresholds | `false` (`estimated: true`) | Structural proxies and diagnostic tolerances |

### 3. Experimental Protocol and Verbatim Verified Artifacts (`npm run paper:artifacts`)

Command: `npm run paper:artifacts -- --out .cache/paper-artifacts --seeds 2026,2027,2028 --weeks 24 --ablation-minds 48 --ablation-weeks 12 --json`

- Bundle hashes: `configHash = 5ae3bb6a81839509` (protocol hash `a8102609f8220a1f`, EASE hash `62f6091209ad3dcf`, SWM hash `82886cdf09a4a234`)
- Runtime and client impact: `22,903 ms`, `liveMutated = false`, `matchedRng = true`, `bootJsDeltaBytes = 0`, `totalJsDeltaBytes = 0`, `drawCallsDelta = 0`
- All verification gates: `swmAllGatesPassed = true`, `easeNegativeControlsPassed = true` (`5/5`), `walkForwardZeroLeakage = true`, `cityNationalDirectionalPassed = true` (`40/40`)

#### 3.1 Table 1: 4-Tier Persona Grounding Lift (`table1_persona_grounding_4tier.csv`, `estimated: true`)

| Tier | MAE (Mean +/- SD) | Distortion Score | SD Ratio | Within-Cell SD Ratio | PDP Flatness | Desirability Gap | BR Verified | Mean Cronbach Alpha |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `empty` | `0.7150 +/- 0.0059` | `0.8603` | `0.2501` | `0.2987` | `0.9535` | `0.7362` | `0 / 3` | `0.0044` |
| `demographic_only` | `0.5990 +/- 0.0033` | `0.5509` | `0.4051` | `0.3696` | `0.4027` | `0.4481` | `0 / 3` | `0.7283` |
| `interview_only` | `0.4106 +/- 0.0012` | `0.2192` | `0.7116` | `0.6570` | `0.0907` | `0.1610` | `2 / 3` | `0.9349` |
| `kr_deep_personas_behavioral_history_bounded_rationality` | `0.2610 +/- 0.0015` | `0.0543` | `0.9439` | `0.8606` | `0.0350` | `0.0737` | `3 / 3` | `0.9726` |

#### 3.2 Table 2: PPI++ Calibration, Real-Data Horse-Race, and Drift Flags (`table2_ppi_horserace_drift.csv`)

| Measured Cell (`measured: true`) | Anchor | Drift Warning (`shiftPp`) | Naive Est | PPI++ Est (`95% CI`) | Corr `r` | Savings Pct | GrandMean / AgeSex / PPI++ LOO RMSE | 95% Cov |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `kostat_2024_life_satisfaction` | `6.4` | `false` (`none`) | `6.9371` | `6.5188` (`[6.3168, 6.7208]`) | `0.7190` | `45.14%` | `1.0869` / `1.0478` / `0.7619` | `0.9667` |
| `kostat_2024_loneliness_rate` | `0.211` | `false` (`none`) | `0.3241` | `0.2671` (`[0.2119, 0.3223]`) | `0.6705` | `39.42%` | `0.2829` / `0.2698` / `0.2111` | `0.9667` |
| `kdca_2024_stress_perception_rate` | `0.259` | `false` (`none`) | `0.3708` | `0.3124` (`[0.2517, 0.3732]`) | `0.6706` | `39.40%` | `0.3109` / `0.2976` / `0.2321` | `0.9667` |
| `son2025_daily_contacts_mean` | `4.81` | `false` (`none`) | `5.4170` | `4.9656` (`[4.7078, 5.2233]`) | `0.6937` | `42.03%` | `1.3493` / `1.3008` / `0.9790` | `0.9667` |
| `kmp_2024_2025_generative_ai_use` | `0.316` | `true` (`+17.9 pp`, `high`) | `0.4235` | `0.3658` (`[0.2989, 0.4326]`) | `0.6466` | `36.60%` | `0.3346` / `0.3222` / `0.2567` (prior `0.4309`) | `0.9667` |
| `kmp_2024_2025_short_form_video_use` | `0.865` | `true` (`+16.9 pp`, `high`) | `0.8865` | `0.8407` (`[0.8091, 0.8723]`) | `0.6051` | `31.24%` | `0.1517` / `0.1491` / `0.1215` (prior `0.2175`) | `0.9583` |

#### 3.3 Table 3: EASE Negative Controls (`table3_ease_ablations.csv`, 3 Seeds, 48 Minds, 12 Weeks, `5/5` Pass)

| Negative Control | Ablated Arm | Full Mean | Ablated Mean | Delta | Passed |
| --- | --- | --- | --- | --- | --- |
| `kalman_reduces_macro_mae` | `no_kalman` | `2.3537` | `3.1660` | `0.8123` | `true` |
| `variance_floor_prevents_mode_collapse` | `no_variance_floor` | `0.2715` | `0.0594` | `0.2121` | `true` |
| `contact_calib_converges_son2025` | `no_contact_calib` | `0.0047` | `2.0030` | `1.9983` | `true` |
| `dialogue_and_norms_drive_spread` | `no_dialogue_or_norms` | `61.3333` | `0.0000` | `61.3333` | `true` |
| `reflection_tree_produces_l1_l2` | `no_reflection_tree` | `382.6667` | `0.0000` | `382.6667` | `true` |

#### 3.4 Table 4: Canonical City and National Coupled Spillover Matrix (`table4_city_national_spillovers.csv`, 3-Seed Mean and 95% CI, `40/40` Checks Pass)

| Experiment (`estimated: true`) | Checks | Macro (`CPI YoY`) | Housing (`Youth RIR / Gap`) | Epi / Contacts | Climate / Grid | Transit / Logistics | Social Problems | Demography | Governance / Equity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `E1_seoul_mobility_climate` (Seoul 25-gu, 24w / 6w wave) | `7/7` | `-0.09 pp` (`[-0.10, -0.07]`) | `-0.12 pp` (`[-0.13, -0.10]`) | Contacts `-0.313/d`, 6w `R_eff -0.062` | PM2.5 `-3.15 ug/m3` | Subway `-19.74 pp`, bus `-15.86 pp` | Commute `-6.48 min` | Seoul TFR `+0.0133` | Seoul sat `+3.50` |
| `E2_rate_hike_housing_shield` (+1.5pp hike vs shield, 24w) | `12/12` | Stress CPI `-0.08 pp` | Stress RIR `+3.95 pp`, shield `-4.83 pp` (`[-4.84, -4.81]`), DSR `-1.12 pp` | Contacts `-0.177/d` | PM2.5 `-1.57 ug/m3` | Subway `-8.40 pp` | Vuln `-7.83` (`[-7.86, -7.80]`) | Seoul TFR `+0.0277` | Seoul sat `+1.90` |
| `E3_national_regional_balance` (17 sido / 228 sigungu, 24w) | `11/11` | `0.00 pp` | Seoul-non-capital RIR gap `-4.51 pp` (`[-4.53, -4.50]`) | Contacts `-0.133/d` | PM2.5 `-2.37 ug/m3` | Supply resilience `+1.57` | Vuln `-3.87` (`[-3.89, -3.86]`) | Nat TFR `+0.0480`, extinct `-2`, high-risk `-2` | Non-cap gap `+0.138`, rural `+2.818` |
| `E4_compound_crisis_resilience` (5-shock crisis, 6w acute) | `10/10` | `-1.34 pp` (`[-1.35, -1.32]`) | `-1.10 pp` (`[-1.11, -1.08]`) | ILI `-33.43`, `R_eff -0.068`, ER `-22.17 pp` | Grid reserve `+6.69 pp` | Resilience `+3.58`, freight `-1.64` | Vuln `-5.52`, heat uncov `-3,407` | Nat TFR `+0.0130` | Seoul sat `+3.10` |

Mean coupled active branches across `E1` to `E4` is `7.75 / 8`, with max Seoul 25-gu satisfaction spread `8.70` and max 17-sido spread `5.50`.

### 4. Threats to Validity, Ethics, Privacy, and Reproducibility Checklist

- **Threats to Validity**: Synthetic personas (`360`) are not human survey respondents; structural proxies (OSM port footprints, rail topology, 5-layer split) carry `measured: false`; counterfactual outputs are directional model diagnostics (`estimated: true`), not forecasts.
- **Ethics and Privacy**: Zero personal records (PII), zero real politicians, zero commercial game/film/car brands. External imports (`scripts/import-kr-personas.mjs`) enforce license allow-lists and PII-free schema validation.
- **Reproducibility Commands**:
  ```bash
  npm run personas:check
  npm run bench:swm
  npm run paper:artifacts
  npm run test:bg-sim
  ```
- For real-world deployment fit and demand sectors, see [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md) and [SOCIAL-WORLD-MODEL-2026.md](SOCIAL-WORLD-MODEL-2026.md).
