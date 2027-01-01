# KO-OP 백그라운드 시뮬레이션 다주차 보정 및 메커니즘 제거 벤치마크 보고서 / Background Simulation Calibration, Mechanism Ablation, and Walk-Forward Benchmark Report

[한국어](#한국어-요약-및-벤치마크-결과) | [English](#english-summary-and-benchmark-results)

---

## 한국어 요약 및 벤치마크 결과

이 보고서는 브라우저 클라이언트에 부담을 주지 않고(`src/`, `index.html`, `public/economy/`, `public/social/social-model.js` 변경 0) 서버 백그라운드에서 실행되는 KO-OP 3서비스 스택(`macro-service.mjs`, `mind-service.mjs`, `cognitive-controller.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `epidemiology-live.mjs`, `climate-energy-live.mjs`, `housing-credit-live.mjs`, `transit-logistics-live.mjs`, `experiment-runner.mjs`, `policy-advisor.mjs`)의 24주차 보정 효과, PIANO 인지 제어, 서울 7대 사회문제 반사실 실험, 파레토 정책 자문, EASE 3시드 메커니즘 제거 행렬, 누수 없는 4주 롤링 표본 외 보정 숙련도, 그리고 Round 12 4개 갈래 다중 시드 반사실 스트레스 벤치마크를 기록합니다.

재현 명령:

```bash
node scripts/bench-background-sim.mjs --weeks 24 --minds 120 --seed 2026 --json
node scripts/bench-ablation-ease.mjs --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json
node scripts/bench-multibranch.mjs --seeds 2026,2027,2028 --weeks 24 --json
```

중요 고지: 아래 표에서 `[실측 / Measured]` (`measured: true`)으로 표시된 항목만 한국 공공 통계 및 학술 조사 원자료이며, 모든 시뮬레이션 궤적, 제거 실험, 반사실 ATE, 파레토 비교, 롤링 표본 외 숙련도 수치는 `[모형 추정 / Model Estimate]` (`estimated: true`)입니다. 이 수치는 재현 가능한 합성 드리프트 시나리오에서의 모형 진단 결과이며, 실시간 인구 조사나 공식 거시경제 예측이 아닙니다.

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
| 서울 급성심장정지 생존율 및 목격자 CPR | 생존율 `9.5%`, 목격자 CPR `33.8%`, 연 `4,174건`, 119센터 `120곳` | 2022-2025 | 질병관리청, 소방청, 서울 열린데이터 `OA-21072` | `true` |
| 사회적 고립도 (60세 이상 / 서울 65세 이상 독거노인) | 60세 이상 `40.7%`, 성인 전체 `33.5%`, 등록 독거노인 `537,710명` | 2023-2025 | 통계청 사회조사 2023, 서울시 `DT_201004_F030013` | `true` |
| 서울 편도 통근, 통학 시간 | 평균 `32.66분`, 30분 미만 `42.2%`, 60분 초과 `13.8%` | 2025 | 서울서베이 2025 (`DT_201011_I050008`) | `true` |
| 서울 반지하 주택 및 시간당 100mm 침수 취약 가구 | 반지하 `202,741가구`, 100mm/hr 침수 예측 `15,102가구` | 2021-2023 | 서울연구원 반지하 침수 취약성 연구 | `true` |
| 계절 독감 유행 기준 및 2024-2025 절기 정점 | 유행 기준 `8.6명`, 정점 `99.8명` (외래 1,000명당) | 2024-2025 | 질병관리청(KDCA) 인플루엔자 표본감시 | `true` |
| 초미세먼지(PM2.5) 예보 등급 및 전국 연평균 | `<=15 / 16~35 / 36~75 / >=76 ug/m3`, 2024 전국 평균 `15.6 ug/m3` | 2024 | 환경부(MOE), 에어코리아 | `true` |
| 국가 전력망 여름/겨울 최대전력 및 예비율 기준 | 2024-08 `97.1 GW`, 2025-08 `95.951 GW`, 2022-12 `94.509 GW`, 예비율 `<10%` 주의 / `<5.5%` 경보 | 2022-2025 | 전력거래소(KPX) | `true` |
| 발전원 비중 및 국가 전력 배출계수 | 원전 `31.7%`, 가스 `28.1%`, 석탄 `28.1%`, 재생 `10.5%`, 배출계수 `417.3 gCO2eq/kWh` | 2023-2024 | 산업통상자원부, 한국전력, 환경부/GIR | `true` |
| 한국은행 기준금리, 서울 원룸 월세 및 2025 주택 점유형태 | 기준금리 `3.25%`, 서울 원룸 `640,000원`, 서울 임차가구 월세 비중 `60.83%`, 전국 `66.16%` | 2025-2026 | 한국은행, 다방(10개 구 실측), 통계청 2025 인구주택총조사 표 44, 45 | `true` |
| KB 서울 아파트 전월세전환율 및 금융위 DSR 기준 | 2022-01 `3.13%` -> 2023-03 `4.08%`, 금융위 DSR 규제선 `40.0%` | 2022-2023 | KB국민은행, 한국부동산원, 금융위원회 | `true` |
| 서울 지하철 1~9호선 시간대별 일평균 승하차 | `305개 역`, 일평균 총 승하차 `11,356,836건` (`OA-12252`) | 2026-11 | 서울 열린데이터광장 (`public/data/seoul-metro-hours.json`) | `true` |
| 부산항 터미널 면적 및 고속철 노선 위상 프록시 | 부산항 `7개 터미널`(`911 ha`), IC `31곳`, KTX/SRT `8개 간선` (`21개 노선`, 가정 `170 km/h`, TEU 및 승객 수 없음) | 2026 | OpenStreetMap (ODbL), 철도 운영사 노선도 (`port-freight.json`, `regional_rail.json`) | `false` |

### 2. [모형 추정 / Model Estimate] 거시경제 칼만 이득 보정 (24주, 동일 초기 드리프트 출발)

두 실험군 모두 동일한 초기 드리프트(인플레이션 기대 `+3.2pp`, 총수요 충격 `-0.055`, 가격 지수 `+3.2%`)에서 시작했으며, 칼만 동화 목표치는 한국은행 물가 목표 `2.0%`와 통계청 `2.7%`의 중간값 `2.35%`, 실업률 `3.5%`입니다.

| 지표 (`estimated: true`) | Arm A: 무보정 (`cycles=0`) | Arm B: 한국 통계 칼만 보정 (`cycles=6`) | 오차 감소율 |
| --- | --- | --- | --- |
| 24주 평균 CPI MAE | `3.355 pp` | `1.831 pp` | `-45.42%` |
| 24주차 최종 CPI YoY (절대오차) | `5.96%` (`3.606 pp`) | `3.20%` (`0.851 pp`) | `-76.40%` |
| 24주 평균 실업률 MAE | `1.926 pp` | `1.270 pp` | `-34.06%` |
| 24주차 최종 실업률 (절대오차) | `4.34%` (`0.842 pp`) | `3.37%` (`0.126 pp`) | `-85.04%` |

### 3. [모형 추정 / Model Estimate] Simile 시민 패널 다양성, PIANO 인지 제어 및 Son et al. (2025) 5개 층위 접촉 보정 (120명, 24주)

두 실험군 모두 동일한 초기 의견 분산 압축(`0.55x`), 삶의 만족도 및 외로움, 스트레스 편향, 과도한 일일 접촉 배율(`contactScale=1.38`)에서 시작했습니다. Round 11 Wave 1의 주제별 분산 하한 복원(`opinionTopicFloor=0.18`)과 동기 PIANO 인지 제어기(`stepCitizenCognitionSync`)가 적용되었습니다.

| 지표 (`estimated: true`) | Arm A: 무보정 (`cycles=0`) | Arm B: 보정 적용 (`cycles=12`) | 변화 및 오차 감소 |
| --- | --- | --- | --- |
| 패널 분산 비율 (`sdRatioVsRef`) | `0.2389` | `0.8548` | `+0.6159` |
| 평균 의견 표준편차 (`meanOpinionSd`) | `0.1004` | `0.4251` | `+0.3247` |
| 최소 주제 표준편차 (`minOpinionSd`) | `0.0186` | `0.2789` | `+0.2603` |
| 분산 붕괴 위험 (`modeCollapseRisk`) | `high` | `medium` | `high` 해소 |
| 리커트 엔트로피 (`likertEntropyMean`) | `1.3241` | `1.7110` | `+0.3869` |
| 재검사 일관성 (`testRetestConsistency`) | `0.6208` | `0.6656` | `+0.0448` |
| 삶의 만족도 가중 평균 (오차 vs `6.4`) | `5.737` (`0.663`) | `6.340` (`0.060`) | 오차 `-90.95%` |
| 외로움 비율 (오차 vs `0.211`) | `0.1400` (`0.0710`) | `0.2000` (`0.0110`) | 오차 `-84.51%` |
| 스트레스 비율 (오차 vs `0.259`) | `0.4150` (`0.1560`) | `0.2594` (`0.0004`) | 오차 `-99.74%` |
| 일일 접촉 수 (오차 vs `4.81명/일`) | `7.340` (`2.530`) | `4.813` (`0.003`) | 오차 `-99.88%` |
| 5개 층위 비중 TVD (vs 보정 기준선) | `0.1362` | `0.0113` | `-0.1249` |

보정 후 Arm B의 5개 층위 일일 접촉 추정치는 가정 `1.703`, 직장 `1.460`, 학교 `0.742`, 지역사회 `1.105`, 교통 `0.153` (`TVD = 0.0113`)입니다. 기존 Round 10에서 단일 주제의 `minOpinionSd`가 `0.1321`로 `0.18` 미만이라 `modeCollapseRisk`가 `high`로 남았던 한계가, Wave 1의 평균 보존 2단계 주제별 분산 복원(`restoreTopicDispersion`)을 통해 `minOpinionSd = 0.2789`, `modeCollapseRisk = medium`으로 해소되었습니다.

PIANO 인지 제어기 요약 (`Arm B`, 120명, 24주, 중반 폭염 브리핑 포함):

- 역할 분포 (`roleCounts` / `roleShares`): `neighbor_helper` `39명` (`0.325`), `senior_care_ally` `32명` (`0.2667`), `merchant_advocate` `25명` (`0.2083`), `quiet_observer` `10명` (`0.0833`), `youth_planner` `9명` (`0.075`), `commuter_voice` `5명` (`0.0417`)
- 동적 일정 재계획 (`replanCount`): `120회` (`replanRate = 1.0`), 5개 층위 시민 규범 전파 (`normSpreadCount`): `13,671회`
- 시민 규범 평균 (`civicNorms`): 상호부조 `mutualAid = 0.7408`, 어르신 돌봄 `seniorCare = 0.5817`, 시민 참여 종합 `civicEngagement = 0.5768`

### 4. [모형 추정 / Model Estimate] 228개 시군구 소멸위험, 서울 7대 사회문제 반사실 실험 및 파레토 정책 자문

#### 4.1 228개 시군구 인구 및 서울 7대 사회문제 반사실 실험 (24주, `exp-w0-24w-209b4f6e8d79`)

`experiment-runner.mjs`가 라이브 상태를 변경하지 않고(`liveMutated: false`, `calibrationMode: "off"`) 동일 난수 스트림으로 복제한 쌍둥이 엔진에서 기본 정책(Control) 대비 지역 균형 정책(Treatment: `nation.balance=0.85`, `nation.local=0.06`, `soc=0.08`, `health=0.08`, `welfare=0.34`, `industry=0.14`, `seoul.housing=1`, `seoul.wfh=0.25`)의 24주 인과 효과(ATE)를 측정했습니다.

| 지표 (`estimated: true`) | Control (기본 정책) | Treatment (지역 균형 정책) | 인과 효과 (ATE = Treatment - Control) |
| --- | --- | --- | --- |
| 전국 합계출산율 (`nationalTfr`) | `0.744` | `0.792` | `+0.048` |
| 서울 합계출산율 (`seoulTfr`) | `0.574` | `0.601` | `+0.027` |
| 65세 이상 비중 (2024 코호트 / 2026-11 시군구) | `20.31%` / `22.68%` | `20.23%` / `22.59%` | `-0.08 pp` / `-0.09 pp` |
| 청년 정착 지수 (`youthRetentionIndex`) | `0.9968` | `1.2427` | `+0.2459` |
| 소멸위험 / 고위험 시군구 수 (228곳 중) | `154곳` / `73곳` | `152곳` / `71곳` | `-2곳` / `-2곳` |
| 비수도권 평균 소멸위험지수 (`nonCapitalMeanRiskIndex`) | `0.2939` | `0.3072` | `+0.0133` |
| 전국 / 서울 행정 만족도 변화 | 기준 | 상승 | `+4.5점` / `+1.5점` |
| 서울 7대 사회문제 종합 취약지수 (`vulnerabilityIndex`) | `43.57` | `39.08` | `-4.49` |
| 119 심정지 생존율 (`emsSurvivalPct`) / 도착 시간 (`emsArrivalMin`) | `9.50%` / `5.10분` | `9.59%` / `5.05분` | `+0.09 pp` / `-0.05분` |
| 독거노인 사회조사 환산 고립률 (`isoSurveyEqRate`) | `0.4070` (`165,982명`) | `0.4149` (`169,219명`) | `+0.0079` (`+3,237명`) |
| 소아과 미커버 아동 (`kidsUncovered`) / 보육 부족 아동 (`careShortChildren`) | `251,912명` / `36,032명` | `243,590명` / `34,933명` | `-8,322명` / `-1,099명` |
| 평균 편도 통근 시간 (`commuteMeanMin`) / 60분 초과 비중 | `34.60분` / `9.40%` | `27.58분` / `5.86%` | `-7.02분` / `-3.54 pp` |
| 반지하 야간 침수 취약 가구 (`floodWeakFar`) | `25,043가구` | `20,074가구` | `-4,969가구` |

#### 4.2 파레토 반사실 정책 자문 (`policy-advisor.mjs`, `objective=balanced`, 12주, `liveMutated=false`)

5개 한국형 정책 패키지를 동일 CRN 난수 스트림으로 비교 평가한 결과 `4개` 패키지가 7차원 비지배 파레토 프런티어에 위치했습니다 (`durationMs = 1,474.53 ms`, 라이브 상태 무변경).

| 파레토 패키지 (`estimated: true`) | 균형 점수 | CPI YoY (변화) | 실업률 변화 | 순재정비용 (조원/년) | 전국/서울 TFR 변화 | 사회취약지수 변화 | 행정만족 변화 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `balanced_region` (지역균형과 청년정착) | `0.6996` | `2.58%` (`0.00 pp`) | `0.00 pp` | `0.00` | `+0.021` / `-0.001` | `-2.66` | `+2.75` |
| `commute_and_housing` (출퇴근 혁신과 도심 주거) | `0.6014` | `2.58%` (`0.00 pp`) | `0.00 pp` | `+3.75` | `+0.017` / `+0.021` | `-4.27` | `+1.80` |
| `care_and_resilience` (돌봄, 안전과 고립 해소) | `0.5605` | `2.49%` (`-0.09 pp`) | `+0.35 pp` | `-13.83` | `+0.009` / `+0.012` | `-7.66` | `+1.60` |
| `fiscal_stability` (재정 건전성과 물가 안정) | `0.2973` | `2.53%` (`-0.05 pp`) | `+0.21 pp` | `-21.64` | `-0.001` / `-0.001` | `-1.50` | `-0.10` |

### 5. [실측 실행 성능 / Runtime Performance] 틱 지연 시간과 메모리 사용량

단일 Node.js 22 프로세스에서 24주 x 2개 거시 실험군, 120명 x 2개 시민 심리 및 PIANO 인지 실험군, 24주 반사실 실험, 12주 파레토 5패키지 정책 탐색을 순차 실행한 실측 성능입니다.

- 거시 1주 틱 지연: `p50 = 8.937 ms`, `p95 = 19.436 ms`, `max = 50.524 ms`, `mean = 11.603 ms`
- 사회 라운드 틱 지연 (120명): `p50 = 6.062 ms`, `p95 = 12.000 ms`, `max = 19.181 ms`, `mean = 6.984 ms`
- 파레토 정책 자문 (5개 패키지 x 12주): `1,474.53 ms`
- `bench:bg-sim` 전체 소요 시간: `3,981.06 ms` (`heapUsed = 60.99 MB`, `heapTotal = 80.06 MB`, `rss = 137.10 MB`)
- `bench:ablation` 전체 소요 시간 (6개 실험군 x 3시드 + 4주 롤링 표본 외 검증): `17,008.55 ms` (`heapUsed = 65.81 MB`, `heapTotal = 111.06 MB`, `rss = 179.96 MB`)
- 브라우저 클라이언트 번들 증가량: `0 B` (`src/`, `index.html`, `public/economy/`, `public/social/social-model.js` 무변경)

### 6. [모형 추정 / Model Estimate] EASE (Sarangi et al. 2026) 및 Li & Tao (2026) 3시드 메커니즘 제거 행렬

- EASE 매니페스트 스키마: `koop-ease-ablation-manifest/1`, 버전 `1.0.0`, 정규 설정 해시 `configHash = 6300564a2f49dd9e`
- 시드: `[2026, 2027, 2028]` (3시드), 기간 `24주`, 시민 `120명`, 충격 일정: 6주차 폭염(`durationDays=10`) 및 14주차 대중교통 파업(`durationDays=10`)
- Li & Tao (2026) 음성 대조군(Negative Control) 통과: **`5 / 5` 통과 (`allNegativeControlsPassed = true`)**

| 실험군 (`estimated: true`, 3시드 평균 +/- SD) | CPI MAE (pp) | 실업률 MAE (pp) | 최소 의견 SD (`minOpinionSd`) | 분산붕괴 고위험률 | 접촉 오차 (`contactsAbsErr`) | 접촉 TVD | 뉴스 전파 | 규범 전파 | PIANO 재계획 | L1 / L2 회고 | 서울 취약지수 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `full_stack` (전체 활성화) | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.47 +/- 0.22` |
| `no_kalman` (칼만 동화 제거) | `3.1757 +/- 0.1102` | `2.6353 +/- 0.5752` | `0.2797 +/- 0.0533` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `665.33 +/- 55.60` | `13543.33 +/- 154.59` | `513.00 +/- 7.79` | `818.33` / `526.00` | `41.55 +/- 0.21` |
| `no_variance_floor` (분산 하한 제거) | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.0176 +/- 0.0015` | `1.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.40 +/- 0.19` |
| `no_contact_calib` (접촉 보정 제거) | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `2.3547 +/- 0.0785` | `0.1407 +/- 0.0115` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.47 +/- 0.22` |
| `no_dialogue_or_norms` (대화, 규범 제거) | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.3239 +/- 0.0148` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `0.00` | `0.00` | `480.00 +/- 0.00` | `720.00` / `460.00` | `41.96 +/- 0.14` |
| `no_reflection_tree` (L1/L2 회고 제거) | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `240.00 +/- 0.00` | `0.00` / `0.00` | `41.47 +/- 0.22` |

음성 대조군 요약:
- `kalman_reduces_macro_mae`: 통과 (`CPI MAE 3.1757 -> 1.7557 pp`, `Unemp MAE 2.6353 -> 1.7163 pp`)
- `variance_floor_prevents_mode_collapse`: 통과 (`minOpinionSd 0.0176 -> 0.2552`, 고위험률 `1.0 -> 0.0`)
- `contact_calib_converges_son2025`: 통과 (`contactsAbsErr 2.3547 -> 0.0053`, `TVD 0.1407 -> 0.0086`)
- `dialogue_and_norms_drive_spread`: 통과 (대화, 규범 제거 시 뉴스 전파 `0`, 의견 갱신 `0`, 규범 전파 `0`, 반대로 `full_stack`은 각각 `675.67`, `9,149.67`, `13,543.33` 및 취약지수 `-0.49` 개선)
- `reflection_tree_produces_l1_l2`: 통과 (회고 제거 시 `L1=0`, `L2=0`, 충격 기반 재계획만 `240회` 발생; `full_stack`은 `L1=825.33`, `L2=530.67`과 회고 기반 추가 재계획 `+275.33회` 발생)

### 7. [모형 추정 / Model Estimate] 누수 없는 4주 롤링 표본 외(Walk-Forward Out-of-Sample) 보정 숙련도

시드 `[2026, 2027, 2028]` 각각에서 4, 8, 12, 16, 20주차(시드당 5개 출발점 x 4주 = 20점, 총 60개 표본 외 지점)에 체크포인트로부터 쌍둥이 예측 엔진을 복제한 직후 양쪽 모두 칼만 보정을 강제 비활성화(`forecastTwinCalibrationCycles = 0`, `zeroLeakageVerified = true`)해 표본 외 1~4주 기준치 추적 오차와 숙련도(`skill = 1 - Err_cal / Err_uncal`)를 측정했습니다. 이는 합성 드리프트 조건에서의 모형 기준치 추적 숙련도 진단이며, 실제 거시경제 예측이 아닙니다.

| 지평 (`estimated: true`, 3시드 평균 +/- SD) | CPI 무보정 MAE / RMSE (pp) | CPI 칼만 MAE / RMSE (pp) | CPI MAE / RMSE 숙련도 | 실업률 무보정 MAE / RMSE (pp) | 실업률 칼만 MAE / RMSE (pp) | 실업률 MAE / RMSE 숙련도 |
| --- | --- | --- | --- | --- | --- | --- |
| `h = 1주` | `3.2170` / `3.2181` | `1.5804` / `1.6748` | `0.5088` / `0.4794` | `2.8058` / `2.8738` | `1.8610` / `1.9699` | `0.3403` / `0.3109` |
| `h = 2주` | `3.2166` / `3.2179` | `1.5862` / `1.6772` | `0.5069` / `0.4787` | `2.8550` / `2.9203` | `1.8169` / `1.9466` | `0.3675` / `0.3282` |
| `h = 3주` | `3.2186` / `3.2199` | `1.5915` / `1.6807` | `0.5056` / `0.4779` | `2.8927` / `2.9547` | `1.7855` / `1.9334` | `0.3878` / `0.3401` |
| `h = 4주` | `3.2217` / `3.2232` | `1.5955` / `1.6831` | `0.5049` / `0.4777` | `2.9018` / `2.9668` | `1.7692` / `1.9303` | `0.3961` / `0.3435` |
| **통합 (`Pooled`, 60지점)** | **`3.2185 +/- 0.1248`** / **`3.2198 +/- 0.1250`** | **`1.5884 +/- 0.0699`** / **`1.6790 +/- 0.0545`** | **`0.5066 +/- 0.0028`** / **`0.4784 +/- 0.0036`** | **`2.8638 +/- 0.7176`** / **`2.9296 +/- 0.7106`** | **`1.8082 +/- 0.5136`** / **`1.9454 +/- 0.4192`** | **`0.3730 +/- 0.0235`** / **`0.3308 +/- 0.0319`** |

### 8. [모형 추정 / Model Estimate] Round 12 다갈래 반사실 스트레스 벤치마크 (`bench:multibranch`)

- EASE 매니페스트 스키마: `koop-multibranch-bench-manifest/1`, 버전 `1.0.0`, 정규 설정 해시 `configHash = 35d6b1c240029bb9`
- 실행 조건: 시드 `[2026, 2027, 2028]` (3시드), 기본 지평 `24주` (`calibrationMode = "off"`, `liveMutated = false` 전체 확인)
- 방향성 검증 통과: **`29 / 29` 통과 (`allDirectionalChecksPassed = true`, `allLiveUnmutated = true`)**
- 실행 성능 및 클라이언트 영향: 전체 `5,314.21 ms` (예산 `15,000 ms` 이내), `heapUsed = 33.79 MB`, `rss = 117.04 MB`, 브라우저 클라이언트 번들 증가 `0 B` (`bootJS +0 B`, `totalJS +0 B`, Draw Calls `+0`)

| 갈래 (`estimated: true`, 3시드 평균 +/- SD) | 검증 통과 | 주요 반사실 인과 효과 (ATE = Treatment - Control) | 소요 시간 (ms) |
| --- | --- | --- | --- |
| `epidemiology_wfh_health` (역학, 6주 유행기) | `5 / 5` | 서울 `R_eff -0.065 +/- 0`, 서울 ILI `-41.58 +/- 0` (`91.39 -> 49.81`), 응급실 가동 `-22%p`, 결근/결석 `-5.46%p`, 예방접종 `+9.86%p`, 전국 ILI `-21.81` | `953.85` |
| `climate_heatwave_pm25_grid` (기후, 전력망) | `8 / 8` | 복합 충격(4주): 서울 PM2.5 `+35.35 ug/m3`, 열스트레스 `+61.22`, 최대전력 `+14.8 GW`, 예비율 `-18.25%p`, 야외활동 `-0.158`, 온열질환 `+59.76`; 청정전력 완화(24주): PM2.5 `-3.92 ug/m3`, 예비율 `+8.25%p`, 재생에너지 `+2.82%p`, 탄소 `-20.2 gCO2/kWh` | `1888.14` |
| `housing_bok_rate_divergence` (주거, 가계부채, 24주) | `8 / 8` | 기준금리 `+1.5%p` 인상: 서울 전세 `-0.0601 +/- 0`, 월세 `+0.0458 +/- 0.0001`, 분화폭 `+10.5967 +/- 0.0047 pp`, 전환율 `+0.67%p`, 월세화 `+3.82%p`, 가계 DSR `+2.52 +/- 0.0082%p`, 청년 RIR `+3.95%p`; 공급+균형 완화: 청년 RIR `-4.7433 +/- 0.0047%p`, 서울-비수도권 RIR 격차 `-4.7333 +/- 0.0047 pp` | `1964.42` |
| `transit_strike_port_logistics` (교통, 국가물류, 3주) | `8 / 8` | 파업+항만차질 충격: 서울 지하철 혼잡 `+33.44%p`, 버스 `+27.63%p`, 부산항 물동량 `-29.37`, 체류 `+5.26일`, KTX 정시율 `-16.71%p`, 공급망 회복력 `-71.4`; 재택+교통+SOC 완화: 지하철 혼잡 `-20.94%p`, 버스 `-16.87%p`, 항만 물동량 `+3.32`, 공급망 회복력 `+5.55` | `457.7` |

### 9. [모형 추정 / Model Estimate] Round 13~14 소셜 월드 모델 벤치마크(`bench:swm`), Compact v2 페르소나 및 논문 프로토콜(`paper:artifacts`)

재현 명령: `npm run personas:check` (`koop-kr-deep-personas/2`, `342,584 B`, `951.6 B/인`, v1 `1,208,196 B` 대비 `71.64%` 절감, `uniqueProseCount = 360`, `pgmViolations = 0`), `npm run bench:swm -- --json` (`configHash = 82886cdf09a4a234`, `5,044 ms`, `allGatesPassed = true`), `npm run paper:artifacts -- --json` (`configHash = 5ae3bb6a81839509`, 프로토콜 해시 `a8102609f8220a1f`, `22,903 ms`, `allPassed = true`, 클라이언트 영향 `0 B`).

| 평가 영역 (`estimated: true`, 3시드 `[2026, 2027, 2028]`) | 게이트 | 핵심 검증 결과 |
| --- | --- | --- |
| 모듈형 Compact v2 페르소나 코퍼스 (`360명`) | 통과 (`<= 450 KB`) | `1,208,196 B -> 342,584 B` (`-71.64%`, `951.6 B/인`), KOSIS TVD `0.00296` / `0.00601`, 3종 한국어 줄글 `persona` `360/360` 고유, PGM 위반 `0`건 |
| 4단계 페르소나 접지 상승 (5대 왜곡 + Cronbach alpha) | 통과 (`4/4` 단조) | `empty` (`MAE 0.7150`, `SDratio 0.2501`, `alpha 0.0044`, `BR 0/3`) -> `demographic_only` (`0.5990`, `0.4051`, `0.7283`, `0/3`) -> `interview_only` (`0.4106`, `0.7116`, `0.9349`, `2/3`) -> `full` (`0.2610`, `0.9439`, `0.9726`, `3/3`, 미끼 효과 `+9.47 pp`) |
| `O(1)` 분포 우선 보정 (`N = 360`) | 통과 | 최빈값 붕괴 `0.5871 -> 0.9759` (`TVD 0.0017`), 원시 VS 과분산 `1.6330 -> 0.9733` (`TVD 0.0021`) |
| PPI++ 대체 가능성 및 2024->2025 시계열 드리프트 | 통과 | 삶의 만족도 `6.4` 기준 `5%`/`10%`/`20%` 표본 절감 `63.13%`/`58.75%`/`51.76%` (`95%` 커버리지 `0.9556~0.9639`); 한국미디어패널 생성형 AI(`+17.9 pp`) 및 숏폼(`+16.9 pp`) `high` 드리프트 경보 감지 |
| 의사결정 스튜디오 (Wave 1 vs Wave 8, `liveMutated=false`) | 통과 | 서울 기후동행카드(`n=67`) `W1 +35.62 pp -> W8 +98.18 pp` (`+62.56 pp` 증폭); 외식 가격/프로모션(`n=360`) `W1 -7.12 pp -> W8 -2.97 pp` (`+4.15 pp` 완화) |
| 도시 및 국가 4대 반사실 프로토콜 (`E1`~`E4`, 8분기) | `40 / 40` 통과 | 평균 활성 결합 분기 `7.75 / 8`, `E1` 지하철 `-19.74 pp` 및 6주 `R_eff -0.062`, `E2` 완충 청년 RIR `-4.83 pp`, `E3` 전국 TFR `+0.0480` 및 소멸위험 `-2곳`, `E4` 복합위기 전력예비율 `+6.69 pp` 및 ILI `-33.43` |

전체 상세 표와 학술 프로토콜은 [SOCIAL-WORLD-MODEL-2026.md](SOCIAL-WORLD-MODEL-2026.md), [PAPER-FOUNDATION-KO-OP.md](PAPER-FOUNDATION-KO-OP.md), [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md)에 수록되어 있습니다.

---

## English Summary and Benchmark Results

This report documents reproducible 24-week calibration, PIANO cognitive control, live 7-domain Seoul social-problems counterfactual, Pareto policy advisor, EASE 3-seed mechanism ablation, zero-leakage rolling 4-week walk-forward calibration skill, and Round 12 multi-branch counterfactual stress benchmarks for the KO-OP server-side background simulation stack (`macro-service.mjs`, `mind-service.mjs`, `cognitive-controller.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `epidemiology-live.mjs`, `climate-energy-live.mjs`, `housing-credit-live.mjs`, `transit-logistics-live.mjs`, `experiment-runner.mjs`, and `policy-advisor.mjs`) with zero browser client overhead (`0 B` diff in `src/`, `index.html`, `public/economy/`, and `public/social/social-model.js`).

Reproduction commands:

```bash
node scripts/bench-background-sim.mjs --weeks 24 --minds 120 --seed 2026 --json
node scripts/bench-ablation-ease.mjs --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json
node scripts/bench-multibranch.mjs --seeds 2026,2027,2028 --weeks 24 --json
```

Honest disclosure: Only entries explicitly marked `[Measured]` (`measured: true`) below are published Korean public statistics or survey measurements. Every simulation trajectory, ablation matrix entry, counterfactual ATE, Pareto policy trade-off, and walk-forward skill score is a **model estimate (`estimated: true`)** evaluated on a controlled synthetic drifted scenario, never a real-time census or real-world macroeconomic forecast.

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
| Seoul OHCA Survival & Bystander CPR | survival `9.5%`, bystander CPR `33.8%`, `4,174` cases/yr, `120` stations | 2022-2025 | KDCA, NFA, Seoul Safety Office (`OA-21072`) | `true` |
| Social Isolation (Age 60+ / Seoul 65+ Solo Seniors) | age 60+ `40.7%`, adult `33.5%`, registered solo seniors `537,710` | 2023-2025 | Statistics Korea Social Survey 2023, Seoul `DT_201004_F030013` | `true` |
| Seoul One-Way Commute Time | mean `32.66 min`, under 30 min `42.2%`, over 60 min `13.8%` | 2025 | Seoul Survey 2025 (`DT_201011_I050008`) | `true` |
| Seoul Semi-Basement Households & 100mm/hr Flood | semi-basement `202,741`, 100mm/hr projected `15,102` | 2021-2023 | Seoul Institute semi-basement flood vulnerability study | `true` |
| Seasonal Influenza Threshold & 2024-2025 Peak | threshold `8.6`, peak `99.8` per 1,000 outpatients | 2024-2025 | KDCA influenza sentinel surveillance | `true` |
| PM2.5 Forecast Bands & 2024 National Mean | `<=15 / 16-35 / 36-75 / >=76 ug/m3`, 2024 mean `15.6 ug/m3` | 2024 | MOE / AirKorea | `true` |
| National Power-Grid Peaks & Reserve Thresholds | `97.1 GW` (2024-08), `95.951 GW` (2025-08), `94.509 GW` (2022-12), `<10%` warning / `<5.5%` alert | 2022-2025 | KPX | `true` |
| Generation Mix & National Grid GHG Factor | nuclear `31.7%`, gas `28.1%`, coal `28.1%`, renewable `10.5%`, `417.3 gCO2eq/kWh` | 2023-2024 | MOTIE / KEPCO / MCEE / GIR | `true` |
| BOK Base Rate, Seoul One-Room Rent & 2025 Tenure Mix | BOK `3.25%`, Seoul one-room `640,000 KRW`, Seoul renter Wolse share `60.83%`, national `66.16%` | 2025-2026 | Bank of Korea / Dabang (10 measured gus) / Statistics Korea 2025 Census Tables 44 & 45 | `true` |
| KB Seoul Conversion Rate Episode & FSC DSR Cap | `3.13%` (2022-01) -> `4.08%` (2023-03), FSC regulatory DSR cap `40.0%` | 2022-2023 | KB / KREB / FSC | `true` |
| Seoul Metro Lines 1 to 9 Hourly Card Taps | `305` stations, `11,356,836` daily taps (`OA-12252`) | 2026-11 | Seoul Open Data Plaza (`public/data/seoul-metro-hours.json`) | `true` |
| Busan Port Footprints & Regional Rail Topology Proxies | `7` Busan terminals (`911 ha`), `31` ICs, `8` KTX/SRT corridors (`21` lines, assumed `170 km/h`, no TEU/ridership) | 2026 | OpenStreetMap (ODbL), Operator Line Maps (`port-freight.json`, `regional_rail.json`) | `false` |

### 2. [Model Estimate] Macro Kalman-Gain Assimilation (24 Weeks, Identical Drifted Start)

Both arms start from an identical synthetic drift (`pie +3.2pp`, `agg -0.055`, price level `+3.2%`). The Kalman assimilation target is `2.35%` CPI YoY (midpoint of BOK `2.0%` target and Nov 2026 `2.7%` CPI) and `3.5%` unemployment.

| Metric (`estimated: true`) | Arm A: Uncalibrated (`cycles=0`) | Arm B: Kalman-Calibrated (`cycles=6`) | Error Reduction |
| --- | --- | --- | --- |
| 24-Week Mean CPI MAE | `3.355 pp` | `1.831 pp` | `-45.42%` |
| Week 24 Final CPI YoY (Abs Err) | `5.96%` (`3.606 pp`) | `3.20%` (`0.851 pp`) | `-76.40%` |
| 24-Week Mean Unemployment MAE | `1.926 pp` | `1.270 pp` | `-34.06%` |
| Week 24 Final Unemployment (Abs Err) | `4.34%` (`0.842 pp`) | `3.37%` (`0.126 pp`) | `-85.04%` |

### 3. [Model Estimate] Simile Panel Diversity, PIANO Cognition, and Son et al. (2025) 5-Layer Contact Calibration (120 Minds, 24 Weeks)

Both arms begin from identical compressed opinions (`0.55x`), psyche bias offsets, and drifted contact scale (`contactScale = 1.38`), now running with Round 11 Wave 1 per-topic adaptive variance-floor restoration (`opinionTopicFloor = 0.18`) and synchronous PIANO cognitive control (`stepCitizenCognitionSync`).

| Metric (`estimated: true`) | Arm A: Uncalibrated (`cycles=0`) | Arm B: Calibrated (`cycles=12`) | Shift / Error Reduction |
| --- | --- | --- | --- |
| Panel Dispersion Ratio (`sdRatioVsRef`) | `0.2389` | `0.8548` | `+0.6159` |
| Mean Opinion SD (`meanOpinionSd`) | `0.1004` | `0.4251` | `+0.3247` |
| Min Topic Opinion SD (`minOpinionSd`) | `0.0186` | `0.2789` | `+0.2603` |
| Mode Collapse Risk (`modeCollapseRisk`) | `high` | `medium` | resolved from `high` |
| Likert Entropy (`likertEntropyMean`) | `1.3241` | `1.7110` | `+0.3869` |
| Test-Retest Consistency | `0.6208` | `0.6656` | `+0.0448` |
| Weighted Life Satisfaction (Err vs `6.4`) | `5.737` (`0.663`) | `6.340` (`0.060`) | `-90.95%` |
| Loneliness Rate (Err vs `0.211`) | `0.1400` (`0.0710`) | `0.2000` (`0.0110`) | `-84.51%` |
| Stress Rate (Err vs `0.259`) | `0.4150` (`0.1560`) | `0.2594` (`0.0004`) | `-99.74%` |
| Daily Contacts / Person (Err vs `4.81`) | `7.340` (`2.530`) | `4.813` (`0.003`) | `-99.88%` |
| 5-Layer Share TVD (vs Baseline) | `0.1362` | `0.0113` | `-0.1249` |

After calibration, Arm B's estimated 5-layer daily contact profile is `household 1.703`, `work 1.460`, `school 0.742`, `community 1.105`, `transit 0.153` (`TVD = 0.0113`). Per-topic mean-preserving dispersion recovery (`restoreTopicDispersion`) lifted `minOpinionSd` from `0.1321` in Round 10 to `0.2789` (`>= 0.18` floor), resolving `modeCollapseRisk` from `high` to `medium` while preserving `testRetestConsistency` (`0.6656`).

PIANO Cognitive Controller summary (`Arm B`, 120 minds, 24 weeks including mid-run heatwave brief):
- Role distribution (`roleCounts` / `roleShares`): `neighbor_helper` `39` (`0.325`), `senior_care_ally` `32` (`0.2667`), `merchant_advocate` `25` (`0.2083`), `quiet_observer` `10` (`0.0833`), `youth_planner` `9` (`0.075`), `commuter_voice` `5` (`0.0417`)
- Dynamic re-planning (`replanCount`): `120` (`replanRate = 1.0`), 5-layer civic norm spreads (`normSpreadCount`): `13,671`
- Mean civic norms (`civicNorms`): `mutualAid = 0.7408`, `seniorCare = 0.5817`, `civicEngagement = 0.5768`

### 4. [Model Estimate] Live 228-Sigungu Demography, 7-Domain Seoul Social Problems Counterfactual, and Pareto Policy Advisor

#### 4.1 228-Sigungu Demography & 7-Domain Social Problems Counterfactual (24 Weeks, `exp-w0-24w-209b4f6e8d79`)

Forking matched deterministic twins via `experiment-runner.mjs` (`liveMutated: false`, `calibrationMode: "off"`) compares default policy (Control) against the balanced regional policy package (Treatment: `nation.balance = 0.85`, `nation.local = 0.06`, `soc = 0.08`, `health = 0.08`, `welfare = 0.34`, `industry = 0.14`, `seoul.housing = 1`, `seoul.wfh = 0.25`).

| Metric (`estimated: true`) | Control (Default Policy) | Treatment (Balanced Regional Policy) | Causal ATE (Treatment - Control) |
| --- | --- | --- | --- |
| National TFR (`nationalTfr`) | `0.744` | `0.792` | `+0.048` |
| Seoul TFR (`seoulTfr`) | `0.574` | `0.601` | `+0.027` |
| Age 65+ Share (2024 Cohort / 2026-11 Sigungu) | `20.31%` / `22.68%` | `20.23%` / `22.59%` | `-0.08 pp` / `-0.09 pp` |
| Youth Retention Index | `0.9968` | `1.2427` | `+0.2459` |
| At-Risk / High-Risk Sigungu (out of 228) | `154` / `73` | `152` / `71` | `-2` / `-2` |
| Non-Capital Mean KEIS Risk Index | `0.2939` | `0.3072` | `+0.0133` |
| National / Seoul Governance Satisfaction ATE | baseline | higher | `+4.5` / `+1.5` |
| Seoul 7-Domain Social Vulnerability Index | `43.57` | `39.08` | `-4.49` |
| 119 OHCA Survival (`emsSurvivalPct`) / Arrival Min | `9.50%` / `5.10 min` | `9.59%` / `5.05 min` | `+0.09 pp` / `-0.05 min` |
| Solo-Senior Survey-Equivalent Isolation Rate | `0.4070` (`165,982`) | `0.4149` (`169,219`) | `+0.0079` (`+3,237`) |
| Uncovered Kids (`kidsUncovered`) / Daycare Shortfall | `251,912` / `36,032` | `243,590` / `34,933` | `-8,322` / `-1,099` |
| Mean Commute (`commuteMeanMin`) / Over-60m Share | `34.60 min` / `9.40%` | `27.58 min` / `5.86%` | `-7.02 min` / `-3.54 pp` |
| Semi-Basement Flood Vulnerable (`floodWeakFar`) | `25,043` | `20,074` | `-4,969` |

#### 4.2 Pareto Counterfactual Policy Advisor (`policy-advisor.mjs`, `objective=balanced`, 12 Weeks, `liveMutated=false`)

Evaluating 5 curated Korean policy packages under matched CRN seeds placed `4` packages on the 7-objective non-dominated Pareto frontier (`durationMs = 1,474.53 ms`, zero live engine mutation):

| Pareto Package (`estimated: true`) | Objective Score | CPI YoY (Delta) | Unemp Delta | Net Fiscal Cost (T KRW/yr) | Nat / Seoul TFR Delta | Social Vulnerability Delta | Gov Sat Delta |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `balanced_region` | `0.6996` | `2.58%` (`0.00 pp`) | `0.00 pp` | `0.00` | `+0.021` / `-0.001` | `-2.66` | `+2.75` |
| `commute_and_housing` | `0.6014` | `2.58%` (`0.00 pp`) | `0.00 pp` | `+3.75` | `+0.017` / `+0.021` | `-4.27` | `+1.80` |
| `care_and_resilience` | `0.5605` | `2.49%` (`-0.09 pp`) | `+0.35 pp` | `-13.83` | `+0.009` / `+0.012` | `-7.66` | `+1.60` |
| `fiscal_stability` | `0.2973` | `2.53%` (`-0.05 pp`) | `+0.21 pp` | `-21.64` | `-0.001` / `-0.001` | `-1.50` | `-0.10` |

### 5. Measured Runtime Latency and Memory Footprint

Observed in a single Node.js 22 process executing all arms sequentially:

- Macro weekly tick latency: `p50 = 8.937 ms`, `p95 = 19.436 ms`, `max = 50.524 ms`, `mean = 11.603 ms`
- Social round tick latency (120 minds): `p50 = 6.062 ms`, `p95 = 12.000 ms`, `max = 19.181 ms`, `mean = 6.984 ms`
- Pareto policy advisor (5 packages x 12 weeks): `1,474.53 ms`
- `bench:bg-sim` total wall time: `3,981.06 ms` (`heapUsed = 60.99 MB`, `heapTotal = 80.06 MB`, `rss = 137.10 MB`)
- `bench:ablation` total wall time (6 arms x 3 seeds + 4-week rolling walk-forward): `17,008.55 ms` (`heapUsed = 65.81 MB`, `heapTotal = 111.06 MB`, `rss = 179.96 MB`)
- Browser client bundle impact: `0 B` (`src/`, `index.html`, `public/economy/`, and `public/social/social-model.js` untouched)

### 6. [Model Estimate] EASE (Sarangi et al. 2026) and Li & Tao (2026) 3-Seed Mechanism Ablation Matrix

- EASE manifest schema: `koop-ease-ablation-manifest/1`, version `1.0.0`, canonical `configHash = 6300564a2f49dd9e`
- Seeds: `[2026, 2027, 2028]` (3 seeds), `24` weeks, `120` minds, deterministic shock schedule: week 6 `heatwave` (`durationDays = 10`) and week 14 `transit_strike` (`durationDays = 10`)
- Li & Tao (2026) negative controls: **`5 / 5` passed (`allNegativeControlsPassed = true`)**

| Arm (`estimated: true`, 3-Seed Mean +/- SD) | CPI MAE (pp) | Unemp MAE (pp) | Min Opinion SD | High Collapse Rate | Contact Abs Err | Contact TVD | News Spreads | Norm Spreads | PIANO Replans | L1 / L2 Reflections | Social Vuln Idx |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `full_stack` | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.47 +/- 0.22` |
| `no_kalman` | `3.1757 +/- 0.1102` | `2.6353 +/- 0.5752` | `0.2797 +/- 0.0533` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `665.33 +/- 55.60` | `13543.33 +/- 154.59` | `513.00 +/- 7.79` | `818.33` / `526.00` | `41.55 +/- 0.21` |
| `no_variance_floor` | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.0176 +/- 0.0015` | `1.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.40 +/- 0.19` |
| `no_contact_calib` | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `2.3547 +/- 0.0785` | `0.1407 +/- 0.0115` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `515.33 +/- 6.55` | `825.33` / `530.67` | `41.47 +/- 0.22` |
| `no_dialogue_or_norms` | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.3239 +/- 0.0148` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `0.00` | `0.00` | `480.00 +/- 0.00` | `720.00` / `460.00` | `41.96 +/- 0.14` |
| `no_reflection_tree` | `1.7557 +/- 0.0596` | `1.7163 +/- 0.3411` | `0.2552 +/- 0.0649` | `0.0000` | `0.0053 +/- 0.0019` | `0.0086 +/- 0.0012` | `675.67 +/- 55.53` | `13543.33 +/- 154.59` | `240.00 +/- 0.00` | `0.00` / `0.00` | `41.47 +/- 0.22` |

Negative-control verification:
- `kalman_reduces_macro_mae`: PASS (`CPI MAE 3.1757 -> 1.7557 pp`, `Unemp MAE 2.6353 -> 1.7163 pp`)
- `variance_floor_prevents_mode_collapse`: PASS (`minOpinionSd 0.0176 -> 0.2552`, `modeCollapseHighRate 1.0 -> 0.0`)
- `contact_calib_converges_son2025`: PASS (`contactsAbsErr 2.3547 -> 0.0053`, `TVD 0.1407 -> 0.0086`)
- `dialogue_and_norms_drive_spread`: PASS (zero `newsSpreads`, zero `opinionUpdates`, zero `normSpreadCount` when disabled vs `675.67`, `9,149.67`, and `13,543.33` in `full_stack`, alongside `-0.49` social vulnerability reduction)
- `reflection_tree_produces_l1_l2`: PASS (zero L1/L2 reflections when disabled with `240` shock-only replans vs `825.33` L1, `530.67` L2, and `515.33` total replans in `full_stack`)

### 7. [Model Estimate] Zero-Leakage Rolling 4-Week Walk-Forward Out-of-Sample Calibration Skill

Across seeds `[2026, 2027, 2028]` at rolling origins `t0 = 4, 8, 12, 16, 20` (`5` origins x `4` horizon weeks x `3` seeds = `60` out-of-sample forecast points), twin forecast engines are forked from checkpoints and calibration is explicitly forced off (`calibration.enabled = false`, `autoEveryWeeks = 0`, verified `forecastTwinCalibrationCycles = 0`) before stepping `h = 1..4` weeks. Skill is computed as `1 - Err_cal / Err_uncal`. This measures synthetic drifted out-of-sample anchor tracking skill, not real-world macroeconomic forecasting.

| Horizon (`estimated: true`, 3-Seed Mean +/- SD) | CPI Uncal MAE / RMSE (pp) | CPI Cal MAE / RMSE (pp) | CPI MAE / RMSE Skill | Unemp Uncal MAE / RMSE (pp) | Unemp Cal MAE / RMSE (pp) | Unemp MAE / RMSE Skill |
| --- | --- | --- | --- | --- | --- | --- |
| `h = 1w` | `3.2170` / `3.2181` | `1.5804` / `1.6748` | `0.5088` / `0.4794` | `2.8058` / `2.8738` | `1.8610` / `1.9699` | `0.3403` / `0.3109` |
| `h = 2w` | `3.2166` / `3.2179` | `1.5862` / `1.6772` | `0.5069` / `0.4787` | `2.8550` / `2.9203` | `1.8169` / `1.9466` | `0.3675` / `0.3282` |
| `h = 3w` | `3.2186` / `3.2199` | `1.5915` / `1.6807` | `0.5056` / `0.4779` | `2.8927` / `2.9547` | `1.7855` / `1.9334` | `0.3878` / `0.3401` |
| `h = 4w` | `3.2217` / `3.2232` | `1.5955` / `1.6831` | `0.5049` / `0.4777` | `2.9018` / `2.9668` | `1.7692` / `1.9303` | `0.3961` / `0.3435` |
| **Pooled (60 pts)** | **`3.2185 +/- 0.1248`** / **`3.2198 +/- 0.1250`** | **`1.5884 +/- 0.0699`** / **`1.6790 +/- 0.0545`** | **`0.5066 +/- 0.0028`** / **`0.4784 +/- 0.0036`** | **`2.8638 +/- 0.7176`** / **`2.9296 +/- 0.7106`** | **`1.8082 +/- 0.5136`** / **`1.9454 +/- 0.4192`** | **`0.3730 +/- 0.0235`** / **`0.3308 +/- 0.0319`** |

### 8. [Model Estimate] Round 12 Multi-Branch Counterfactual Stress Benchmark (`bench:multibranch`)

- EASE manifest schema: `koop-multibranch-bench-manifest/1`, version `1.0.0`, canonical `configHash = 35d6b1c240029bb9`
- Execution settings: seeds `[2026, 2027, 2028]` (3 seeds), nominal horizon `24` weeks (`calibrationMode = "off"`, `liveMutated = false` verified on every run)
- Directional checks: **`29 / 29` passed (`allDirectionalChecksPassed = true`, `allLiveUnmutated = true`)**
- Runtime & client impact: total `5,314.21 ms` (within `15,000 ms` budget), `heapUsed = 33.79 MB`, `rss = 117.04 MB`, browser client impact `0 B` (`bootJS +0 B`, `totalJS +0 B`, Draw Calls `+0`)

| Branch (`estimated: true`, 3-Seed Mean +/- SD) | Checks | Key Causal ATE Summary (Treatment - Control) | Duration (ms) |
| --- | --- | --- | --- |
| `epidemiology_wfh_health` (6w active outbreak) | `5 / 5` | Seoul `R_eff -0.065 +/- 0`, Seoul ILI `-41.58 +/- 0` (`91.39 -> 49.81`), ER surge `-22%p`, absenteeism `-5.46%p`, vaccination `+9.86%p`, national ILI `-21.81` | `953.85` |
| `climate_heatwave_pm25_grid` (4w stress / 24w mit) | `8 / 8` | Stress: Seoul PM2.5 `+35.35 ug/m3`, heat stress `+61.22`, peak load `+14.8 GW`, reserve margin `-18.25%p`, outdoor mod `-0.158`, heat illness `+59.76`; Mitigation: PM2.5 `-3.92 ug/m3`, reserve `+8.25%p`, renewables `+2.82%p`, carbon `-20.2 gCO2/kWh` | `1888.14` |
| `housing_bok_rate_divergence` (24w hike & relief) | `8 / 8` | `+1.5pp` BOK hike: Seoul Jeonse `-0.0601 +/- 0`, Wolse `+0.0458 +/- 0.0001`, divergence `+10.5967 +/- 0.0047 pp`, conversion `+0.67%p`, Wolse share `+3.82%p`, DSR `+2.52 +/- 0.0082%p`, youth RIR `+3.95%p`; Supply + balance relief: youth RIR `-4.7433 +/- 0.0047%p`, Seoul-non-capital RIR gap `-4.7333 +/- 0.0047 pp` | `1964.42` |
| `transit_strike_port_logistics` (3w disruption) | `8 / 8` | Stress: Seoul subway crowding `+33.44%p`, bus `+27.63%p`, Busan port throughput `-29.37`, dwell `+5.26 d`, KTX reliability `-16.71%p`, supply-chain resilience `-71.4`; WFH+transit+SOC mitigation: subway crowding `-20.94%p`, bus `-16.87%p`, port throughput `+3.32`, resilience `+5.55` | `457.7` |

### 9. [Model Estimate] Round 13 to 14 Social World Model Benchmark (`bench:swm`), Compact v2 Personas, and Paper Protocol (`paper:artifacts`)

Reproduction commands: `npm run personas:check` (`koop-kr-deep-personas/2`, `342,584 B`, `951.6 B/persona`, `71.64%` reduction vs v1 `1,208,196 B`, `uniqueProseCount = 360`, `pgmViolations = 0`), `npm run bench:swm -- --json` (`configHash = 82886cdf09a4a234`, `5,044 ms`, `allGatesPassed = true`), and `npm run paper:artifacts -- --json` (`configHash = 5ae3bb6a81839509`, protocol hash `a8102609f8220a1f`, `22,903 ms`, `allPassed = true`, `0 B` browser client impact).

| Evaluation Pillar (`estimated: true`, 3 Seeds `[2026, 2027, 2028]`) | Gate | Verified Headline Result |
| --- | --- | --- |
| Modular Compact v2 Persona Corpus (`360` Citizens) | PASS (`<= 450 KB`) | `1,208,196 B -> 342,584 B` (`-71.64%`, `951.6 B/persona`), KOSIS TVD `0.00296` / `0.00601`, 3-facet Korean prose `persona` `360/360` unique, `0` PGM violations |
| 4-Tier Persona Grounding Progression (5 Distortions + Cronbach Alpha) | PASS (`4/4` monotonic) | `empty` (`MAE 0.7150`, `SDratio 0.2501`, `alpha 0.0044`, `BR 0/3`) -> `demographic_only` (`0.5990`, `0.4051`, `0.7283`, `0/3`) -> `interview_only` (`0.4106`, `0.7116`, `0.9349`, `2/3`) -> `full` (`0.2610`, `0.9439`, `0.9726`, `3/3`, decoy lift `+9.47 pp`) |
| `O(1)` Distribution-First Calibration (`N = 360`) | PASS | Modal collapse `0.5871 -> 0.9759` (`TVD 0.0017`); raw VS overshoot `1.6330 -> 0.9733` (`TVD 0.0021`) |
| PPI++ Substitutability and 2024 to 2025 Temporal Drift | PASS | Life satisfaction `6.4` (`5%`/`10%`/`20%`): human sample savings `63.13%`/`58.75%`/`51.76%` (`95%` coverage `0.9556 to 0.9639`); Korea Media Panel GenAI (`+17.9 pp`) and short-form video (`+16.9 pp`) flagged `high` drift |
| Decision Studio (Wave 1 vs Wave 8, `liveMutated=false`) | PASS | Seoul Climate Card (`n=67`) `W1 +35.62 pp -> W8 +98.18 pp` (`+62.56 pp` amplified); dining price/promo (`n=360`) `W1 -7.12 pp -> W8 -2.97 pp` (`+4.15 pp` dampened) |
| City and National 4-Experiment Paper Protocol (`E1` to `E4`, 8 Branches) | `40 / 40` PASS | Mean coupled active branches `7.75 / 8`; `E1` subway `-19.74 pp` and 6w `R_eff -0.062`; `E2` shield youth RIR `-4.83 pp`; `E3` national TFR `+0.0480` and extinction-risk `-2` units; `E4` compound-crisis grid reserve `+6.69 pp` and ILI `-33.43` |

Full verbatim tables and methodological disclosures are documented in [SOCIAL-WORLD-MODEL-2026.md](SOCIAL-WORLD-MODEL-2026.md), [PAPER-FOUNDATION-KO-OP.md](PAPER-FOUNDATION-KO-OP.md), and [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md).
