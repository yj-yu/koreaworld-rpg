# KO-OP 백그라운드 시뮬레이션 다주차 보정 벤치마크 보고서 / Background Simulation Multi-Week Calibration Benchmark Report

[한국어](#한국어-요약-및-벤치마크-결과) | [English](#english-summary-and-benchmark-results)

---

## 한국어 요약 및 벤치마크 결과

이 보고서는 브라우저 클라이언트에 부담을 주지 않고(`src/`, `index.html`, `public/economy/` 변경 0) 서버 백그라운드에서 실행되는 KO-OP 3서비스 스택(`macro-service.mjs`, `mind-service.mjs`, `demography-live.mjs`, `experiment-runner.mjs`)의 24주차 보정 효과와 지역 균형 정책 반사실 실험 결과를 기록합니다.

재현 명령:

```bash
node scripts/bench-background-sim.mjs --weeks 24 --minds 120 --seed 2026 --json
```

중요 고지: 아래 표에서 `[실측 / Measured]`으로 표시된 항목만 한국 공공 통계 및 학술 조사 원자료이며, 모든 시뮬레이션 결과는 `[모형 추정 / Model Estimate]`(`estimated: true`)입니다. 이 수치는 재현 가능한 드리프트 시나리오에서의 모형 진단 결과이며, 실시간 인구 조사나 공식 경제 예측이 아닙니다.

### 1. [실측 / Measured] 한국 공공 통계 및 조사 기준치

| 지표 | 기준치 | 기준 시점 | 기관 및 출처 | 실측 여부 (`measured`) |
| --- | --- | --- | --- | --- |
| 소비자물가 상승률 (CPI YoY) | `2.7%` | 2026-11 | 통계청 (`kr-calibration-anchors.json`) | `true` |
| 한국은행 중기 물가안정목표 | `2.0%` | 중기 목표 | 한국은행 (`econ-core.js`) | `true` |
| 실업률 모형 기준선 | `3.5%` | 2026 기준 | KO-OP 경제 모형 기준 (`economy-kr.json`) | `false` |
| 국민 삶의 만족도 (0-10) | `6.4` | 2024 | 통계청 국민 삶의 질 2024 보고서 | `true` |
| 성인 외로움 비율 | `21.1%` (`0.211`) | 2024 | 통계청 2024 한국의 사회지표 | `true` |
| 스트레스 인지율 | `25.9%` (`0.259`) | 2024 | 질병관리청 2024 국민건강통계 | `true` |
| 1인당 일일 접촉 수 | `4.81명/일` | 2023-12 ~ 2024-02 | Son et al. (2025) BMC Infectious Diseases 25 | `true` |
| 5개 층위 접촉 기준 분할 | 가정 `1.72`, 직장 `1.50`, 학교 `0.71`, 지역사회 `1.08`, 교통 `0.15` | 2026 기준 | SeoulSim 보정 기준선 (`docs/research/AUDIT-2026-12.md`) | `false` |
| 전국 합계출산율 (TFR) | `0.75` | 2024 확정 | 통계청 2024년 출생통계 (`korea-targets.json`) | `true` |
| 서울 합계출산율 (TFR) | `0.58` | 2024 확정 | 통계청 2024년 출생통계 (`demography-targets.json`) | `true` |
| 65세 이상 인구 비중 (2024 코호트 기준) | `20.03%` | 2024-12 | 행정안전부 주민등록인구 (`korea-targets.json`) | `true` |
| 228개 시군구 소멸위험 기준선 | 인구 `50,642,137명`, 65세 이상 `22.37%`, 소멸위험 `152곳`, 고위험 `70곳` | 2026-11 | 행정안전부, 한국고용정보원 (`korea-social.json`) | `true` |

### 2. [모형 추정 / Model Estimate] 거시경제 칼만 이득 보정 (24주, 동일 초기 드리프트 출발)

두 실험군 모두 동일한 초기 드리프트(인플레이션 기대 `+3.2pp`, 총수요 충격 `-0.055`, 가격 지수 `+3.2%`)에서 시작했으며, 칼만 동화 목표치는 한국은행 물가 목표 `2.0%`와 통계청 `2.7%`의 중간값 `2.35%`, 실업률 `3.5%`입니다.

| 지표 (`estimated: true`) | Arm A: 무보정 (`cycles=0`) | Arm B: 한국 통계 칼만 보정 (`cycles=6`) | 오차 감소율 |
| --- | --- | --- | --- |
| 24주 평균 CPI MAE | `3.355 pp` | `1.831 pp` | `-45.42%` |
| 24주차 최종 CPI YoY (절대오차) | `5.96%` (`3.606 pp`) | `3.20%` (`0.851 pp`) | `-76.40%` |
| 24주 평균 실업률 MAE | `1.926 pp` | `1.270 pp` | `-34.06%` |
| 24주차 최종 실업률 (절대오차) | `4.34%` (`0.842 pp`) | `3.37%` (`0.126 pp`) | `-85.04%` |

### 3. [모형 추정 / Model Estimate] Simile 시민 패널 다양성 및 Son et al. (2025) 5개 층위 접촉 보정 (120명, 24주)

두 실험군 모두 동일한 초기 의견 분산 압축(`0.55x`), 삶의 만족도 및 외로움, 스트레스 편향, 과도한 일일 접촉 배율(`contactScale=1.38`)에서 시작했습니다.

| 지표 (`estimated: true`) | Arm A: 무보정 (`cycles=0`) | Arm B: 보정 적용 (`cycles=12`) | 변화 및 오차 감소 |
| --- | --- | --- | --- |
| 패널 분산 비율 (`sdRatioVsRef`) | `0.2389` | `0.8370` | `+0.5981` |
| 평균 의견 표준편차 (`meanOpinionSd`) | `0.1004` | `0.4036` | `+0.3032` |
| 최소 주제 표준편차 (`minOpinionSd`) | `0.0186` | `0.1321` | `+0.1135` |
| 리커트 엔트로피 (`likertEntropyMean`) | `1.3241` | `1.6899` | `+0.3658` |
| 재검사 일관성 (`testRetestConsistency`) | `0.6208` | `0.6542` | `+0.0334` |
| 삶의 만족도 가중 평균 (오차 vs `6.4`) | `5.737` (`0.663`) | `6.340` (`0.060`) | 오차 `-90.95%` |
| 외로움 비율 (오차 vs `0.211`) | `0.1400` (`0.0710`) | `0.2000` (`0.0110`) | 오차 `-84.51%` |
| 스트레스 비율 (오차 vs `0.259`) | `0.4150` (`0.1560`) | `0.2594` (`0.0004`) | 오차 `-99.74%` |
| 일일 접촉 수 (오차 vs `4.81명/일`) | `7.340` (`2.530`) | `4.812` (`0.002`) | 오차 `-99.92%` |
| 5개 층위 비중 TVD (vs 보정 기준선) | `0.1362` | `0.0108` | `-0.1254` |

보정 후 Arm B의 5개 층위 일일 접촉 추정치는 가정 `1.704`, 직장 `1.461`, 학교 `0.742`, 지역사회 `1.102`, 교통 `0.153`으로, 기준 분할(`[1.72, 1.50, 0.71, 1.08, 0.15]`)과의 TVD가 `0.0108`까지 줄었습니다. 참고로 `sdRatioVsRef`는 `0.8370`까지 회복되었으나, 초기 분산이 가장 좁은 단일 주제의 `minOpinionSd`가 `0.1321`로 경계치(`0.18`) 아래에 남아 `modeCollapseRisk` 진단은 정직하게 `high`를 유지했습니다.

### 4. [모형 추정 / Model Estimate] 228개 시군구 소멸위험 및 지역 균형 정책 반사실 실험 (24주, `exp-w0-24w-209b4f6e8d79`)

`experiment-runner.mjs`가 라이브 상태를 건드리지 않고 동일 난수 스트림으로 복제한 쌍둥이 엔진에서, 기본 정책(Control) 대비 지역 균형 정책(Treatment: `nation.balance=0.85`, `nation.local=0.06`, `soc=0.08`, `health=0.08`, `industry=0.14`, `seoul.housing=1`, `seoul.wfh=0.25`)의 24주 인과 효과(ATE)를 측정했습니다.

| 지표 (`estimated: true`) | Control (기본 정책) | Treatment (지역 균형 정책) | 인과 효과 (ATE = Treatment - Control) |
| --- | --- | --- | --- |
| 전국 합계출산율 (`nationalTfr`) | `0.744` | `0.792` | `+0.048` |
| 서울 합계출산율 (`seoulTfr`) | `0.574` | `0.601` | `+0.027` |
| 65세 이상 비중 (2024 코호트 기준) | `20.31%` | `20.23%` | `-0.08 pp` |
| 65세 이상 비중 (2026-11 시군구 기준) | `22.68%` | `22.59%` | `-0.09 pp` |
| 청년 정착 지수 (`youthRetentionIndex`) | `0.9968` | `1.2427` | `+0.2459` |
| 소멸위험 시군구 수 (`< 0.5`, 228곳 중) | `154곳` | `152곳` | `-2곳` |
| 소멸고위험 시군구 수 (`< 0.2`, 228곳 중) | `73곳` | `71곳` | `-2곳` |
| 비수도권 평균 소멸위험지수 (`nonCapitalMeanRiskIndex`) | `0.2939` | `0.3072` | `+0.0133` |
| 전국 행정 만족도 변화 (`nationSatDelta`) | 기준 | 상승 | `+4.5점` |

### 5. [실측 실행 성능 / Runtime Performance] 틱 지연 시간과 메모리 사용량

단일 Node.js 프로세스에서 24주 x 2개 거시 실험군, 120명 x 2개 시민 심리 실험군, 24주 쌍둥이 반사실 실험을 모두 순차 실행한 실측 성능입니다.

- 거시 1주 틱 지연: `p50 = 9.105 ms`, `p95 = 21.208 ms`, `max = 45.698 ms`, `mean = 11.176 ms`
- 사회 라운드 틱 지연 (120명): `p50 = 4.290 ms`, `p95 = 11.483 ms`, `max = 17.349 ms`, `mean = 5.421 ms`
- 전체 벤치마크 소요 시간: `1,601.13 ms` (약 1.6초)
- Node.js 메모리 사용량: `heapUsed = 32.76 MB`, `heapTotal = 57.78 MB`, `rss = 104.82 MB`
- 브라우저 클라이언트 번들 증가량: `0 B` (`src/`, `index.html`, `public/economy/` 무변경)

---

## English Summary and Benchmark Results

This report documents a reproducible 24-week benchmark of the KO-OP server-side background simulation stack (`macro-service.mjs`, `mind-service.mjs`, `demography-live.mjs`, and `experiment-runner.mjs`) with zero browser client overhead (`0 B` diff in `src/`, `index.html`, and `public/economy/`).

Reproduction command:

```bash
node scripts/bench-background-sim.mjs --weeks 24 --minds 120 --seed 2026 --json
```

Honest disclosure: Only entries explicitly marked `measured: true` below are published Korean public statistics or survey measurements. Every simulation trajectory, error reduction, and policy counterfactual ATE is a **model estimate (`estimated: true`)** evaluated on a controlled drifted test scenario, never a real-time census or official forecast.

### 1. [Measured] Korean Public Statistics and Survey Reference Anchors

| Metric | Reference Value | Period | Agency / Source | Measured Flag |
| --- | --- | --- | --- | --- |
| Consumer Price Index (CPI YoY) | `2.7%` | 2026-11 | Statistics Korea (`kr-calibration-anchors.json`) | `true` |
| Bank of Korea Inflation Target | `2.0%` | medium-term | Bank of Korea (`econ-core.js`) | `true` |
| Unemployment Model Baseline | `3.5%` | 2026 baseline | KO-OP economy baseline (`economy-kr.json`) | `false` |
| Mean Life Satisfaction (0-10) | `6.4` | 2024 | Statistics Korea Quality of Life 2024 Report | `true` |
| Adult Loneliness Rate | `21.1%` (`0.211`) | 2024 | Statistics Korea 2024 Korean Social Indicators | `true` |
| Stress Perception Rate | `25.9%` (`0.259`) | 2024 | KDCA 2024 Korea National Health Statistics | `true` |
| Daily Contacts per Person | `4.81 / day` | 2023-12 to 2024-02 | Son et al. (2025) BMC Infectious Diseases 25 | `true` |
| 5-Layer Contact Baseline Split | household `1.72`, work `1.50`, school `0.71`, community `1.08`, transit `0.15` | 2026 baseline | SeoulSim calibrated 5-layer baseline (`docs/research/AUDIT-2026-12.md`) | `false` |
| National Total Fertility Rate (TFR) | `0.75` | 2024 final | Statistics Korea 2024 Birth Statistics (`korea-targets.json`) | `true` |
| Seoul Total Fertility Rate (TFR) | `0.58` | 2024 final | Statistics Korea 2024 Birth Statistics (`demography-targets.json`) | `true` |
| Age 65+ Share (2024 Cohort Anchor) | `20.03%` | 2024-12 | MOIS Resident Registration (`korea-targets.json`) | `true` |
| 228-Sigungu Extinction-Risk Baseline | pop `50,642,137`, age 65+ `22.37%`, at-risk `152`, high-risk `70` | 2026-11 | MOIS and KEIS (`public/data/social/korea-social.json`) | `true` |

### 2. [Model Estimate] Macro Kalman-Gain Assimilation (24 Weeks, Identical Drifted Start)

Both arms start from an identical synthetic drift (`pie +3.2pp`, `agg -0.055`, price level `+3.2%`). The Kalman assimilation target is `2.35%` CPI YoY (midpoint of BOK `2.0%` target and Nov 2026 `2.7%` CPI) and `3.5%` unemployment.

| Metric (`estimated: true`) | Arm A: Uncalibrated (`cycles=0`) | Arm B: Kalman-Calibrated (`cycles=6`) | Error Reduction |
| --- | --- | --- | --- |
| 24-Week Mean CPI MAE | `3.355 pp` | `1.831 pp` | `-45.42%` |
| Week 24 Final CPI YoY (Abs Err) | `5.96%` (`3.606 pp`) | `3.20%` (`0.851 pp`) | `-76.40%` |
| 24-Week Mean Unemployment MAE | `1.926 pp` | `1.270 pp` | `-34.06%` |
| Week 24 Final Unemployment (Abs Err) | `4.34%` (`0.842 pp`) | `3.37%` (`0.126 pp`) | `-85.04%` |

### 3. [Model Estimate] Simile Panel Diversity and Son et al. (2025) 5-Layer Contact Calibration (120 Minds, 24 Weeks)

Both arms begin from identical compressed opinions (`0.55x`), psyche bias offsets, and drifted contact scale (`contactScale = 1.38`).

| Metric (`estimated: true`) | Arm A: Uncalibrated (`cycles=0`) | Arm B: Calibrated (`cycles=12`) | Shift / Error Reduction |
| --- | --- | --- | --- |
| Panel Dispersion Ratio (`sdRatioVsRef`) | `0.2389` | `0.8370` | `+0.5981` |
| Mean Opinion SD (`meanOpinionSd`) | `0.1004` | `0.4036` | `+0.3032` |
| Min Topic Opinion SD (`minOpinionSd`) | `0.0186` | `0.1321` | `+0.1135` |
| Likert Entropy (`likertEntropyMean`) | `1.3241` | `1.6899` | `+0.3658` |
| Test-Retest Consistency | `0.6208` | `0.6542` | `+0.0334` |
| Weighted Life Satisfaction (Err vs `6.4`) | `5.737` (`0.663`) | `6.340` (`0.060`) | `-90.95%` |
| Loneliness Rate (Err vs `0.211`) | `0.1400` (`0.0710`) | `0.2000` (`0.0110`) | `-84.51%` |
| Stress Rate (Err vs `0.259`) | `0.4150` (`0.1560`) | `0.2594` (`0.0004`) | `-99.74%` |
| Daily Contacts / Person (Err vs `4.81`) | `7.340` (`2.530`) | `4.812` (`0.002`) | `-99.92%` |
| 5-Layer Share TVD (vs Baseline) | `0.1362` | `0.0108` | `-0.1254` |

After calibration, Arm B's estimated 5-layer daily contact profile is `household 1.704`, `work 1.461`, `school 0.742`, `community 1.102`, `transit 0.153` (`TVD = 0.0108`). While overall `sdRatioVsRef` recovered strongly to `0.8370`, the narrowest individual topic's `minOpinionSd` (`0.1321`) remained below the strict `0.18` floor after 12 capped `1.15x` restoration steps, so `modeCollapseRisk` honestly remained flagged as `high`.

### 4. [Model Estimate] Live 228-Sigungu Demography and Balanced Regional Policy Counterfactual (24 Weeks, `exp-w0-24w-209b4f6e8d79`)

Forking matched deterministic twins via `experiment-runner.mjs` (`liveMutated: false`, `calibrationMode: "off"`) compares default policy (Control) against a balanced regional policy package (Treatment: `nation.balance = 0.85`, `nation.local = 0.06`, `soc = 0.08`, `health = 0.08`, `industry = 0.14`, `seoul.housing = 1`, `seoul.wfh = 0.25`).

| Metric (`estimated: true`) | Control (Default Policy) | Treatment (Balanced Regional Policy) | Causal ATE (Treatment - Control) |
| --- | --- | --- | --- |
| National TFR (`nationalTfr`) | `0.744` | `0.792` | `+0.048` |
| Seoul TFR (`seoulTfr`) | `0.574` | `0.601` | `+0.027` |
| Age 65+ Share (2024-12 Cohort Anchor) | `20.31%` | `20.23%` | `-0.08 pp` |
| Age 65+ Share (2026-11 Sigungu Anchor) | `22.68%` | `22.59%` | `-0.09 pp` |
| Youth Retention Index | `0.9968` | `1.2427` | `+0.2459` |
| At-Risk Sigungu (`< 0.5`, out of 228) | `154` | `152` | `-2` |
| High-Risk Sigungu (`< 0.2`, out of 228) | `73` | `71` | `-2` |
| Non-Capital Mean KEIS Risk Index | `0.2939` | `0.3072` | `+0.0133` |
| National Governance Satisfaction ATE | baseline | higher | `+4.5` |

### 5. Measured Runtime Latency and Memory Footprint

Observed in a single Node.js 22 process executing all three arms sequentially (48 macro weeks + 48 social rounds across 120 minds + 24-week twin counterfactual):

- Macro weekly tick latency: `p50 = 9.105 ms`, `p95 = 21.208 ms`, `max = 45.698 ms`, `mean = 11.176 ms`
- Social round tick latency (120 minds): `p50 = 4.290 ms`, `p95 = 11.483 ms`, `max = 17.349 ms`, `mean = 5.421 ms`
- Total benchmark wall time: `1,601.13 ms`
- Node.js memory footprint: `heapUsed = 32.76 MB`, `heapTotal = 57.78 MB`, `rss = 104.82 MB`
- Browser client bundle impact: `0 B` (`src/`, `index.html`, and `public/economy/` untouched)
