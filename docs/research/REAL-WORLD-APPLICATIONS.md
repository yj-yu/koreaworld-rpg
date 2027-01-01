# 실세계 시뮬레이션 수요 분야 및 KO-OP 적용 가치 / Real-World Applications of KO-OP: Bridging Physical Virtual Environments, National Statistics, and Multi-Scale Social World Models

[한국어](#한국어-안내) | [English](#english-guide)

---

## 한국어 안내

### 1. KO-OP이 채우는 고유한 기술 공백

실세계 의사결정과 연구 현장에는 두 가지 영역이 서로 단절되어 있습니다.

- **텍스트 전용 LLM 설문 시뮬레이터의 한계**: 개별 페르소나의 말투와 설문 응답을 모사할 수는 있으나, 실제 도시의 3D 지형과 도로, 지하철 환승 병목, 냉방 쉼터 거리, 항만과 고속철 물류망, 기준금리와 전월세 DSR 같은 거시경제 피드백이 존재하지 않습니다.
- **정적 3D GIS 디지털 트윈의 한계**: 실제 건물과 도로 형상을 정밀하게 시각화하지만, 그 안을 살아가는 시민의 제한적 합리성(손실회피, 현상유지, 미끼 효과), 5계층 대면 접촉망과 입소문 확산, 그리고 정책 변화에 대한 반사실적 집단 반응이 빠져 있습니다.

**KO-OP**은 **실제 한국 3D 가상 환경 + 검증된 한국 공공 통계(`measured: true`) + 다중 스케일(미시, 도시 25구, 국가 17시도 및 228시군구) 소셜 월드 모델**을 하나의 개방적이고 감사 가능한 코드베이스에서 연결합니다. 아래 6개 수요 분야에서는 **오늘 바로 실행되는 검증된 기능(Runs Today)** 과 **향후 확장 계획(Planned Future Extensions)** 을 명확히 구분해 정리합니다.

### 2. 6대 실세계 수요 분야 및 기술 적합도

#### 2.1 국가 및 지자체 공공정책 연구기관 (도시 25구, 국가 228시군구 교차 파급 분석)
- **현장 수요**: 교통 요금, 주거 지원, 지역 균형 재정 같은 단일 정책이 출산율, 소멸위험 시군구, 초미세먼지, 감염병, 재정 건전성 사이에 어떤 트레이드오프를 만드는지 사전 탐색할 도구가 필요합니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - `POST /experiment` 및 `POST /api/experiment`: 라이브 상태를 변경하지 않고(`liveMutated: false`) 동일 난수 스트림으로 서울 25구, 전국 17시도, 228개 시군구 ATE 비교
  - `POST /policy-advise` 및 `POST /api/policy/advise`: 7개 목적, 8차원 비지배 파레토 프런티어 정책 패키지 탐색
  - `POST /paper-experiments`, `GET /api/paper-protocol`, `npm run paper:artifacts`: `E1`~`E4` 도시/국가 결합 프로토콜 3시드 95% CI 및 8분기 교차 파급 CSV 출력
  - `GET /api/audit`: 한국 공공 통계 실측치 대비 현실 격차 자동 점검
- **향후 확장 계획 (Planned)**: 지자체별 세입/세출 세부 조례 파라미터 연동 및 중앙-지방 재정 이전 세부 모형 고도화.

#### 2.2 도시계획, 재난안전, 공중보건 및 전력망 회복탄력성
- **현장 수요**: 폭염, 인플루엔자 유행, 대중교통 파업, 항만 물류 차질, 고농도 미세먼지가 동시에 겹치는 복합재난 상황에서 전력 예비율, 독거노인 무더위쉼터, 119 응급실 과밀, 물류 운임의 연쇄 붕괴를 사전에 스트레스 테스트해야 합니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - `POST /shock` 및 `POST /api/shock`: 10종 재난 및 거시 충격(`heatwave`, `influenza_surge`, `transit_strike`, `port_disruption`, `fine_dust`, `cold_wave`, `inflation_shock` 등) 동시 주입
  - `POST /paper-experiments` (`E4_compound_crisis_resilience`): 5중 복합위기 대비 회복탄력성 정책 패키지의 KPX 전력 예비율(`+6.69 pp`), 쉼터 사각지대(`-3,407명`), 서울 ILI(`-33.43`), 응급실 가동(`-22.17 pp`) 완화 정량 평가
  - `GET /api/epidemiology`, `GET /api/climate-energy`, `GET /api/social-problems`, `GET /api/transit-logistics`: 4개 도메인 실시간 스냅샷 조회
- **향후 확장 계획 (Planned)**: 기상청 실시간 API 및 지자체 실시간 쉼터, 응급실 병상 피드와의 자동 스트리밍 결합.

#### 2.3 오픈 소셜 월드 모델 및 AI 안전, 벤치마크 연구 커뮤니티
- **현장 수요**: LLM 디지털 트윈의 분산 붕괴, 고정관념, 사회적 바람직성 왜곡, 심리측정학적 신뢰도 저하, 시계열 드리프트를 객관적으로 검증할 오픈 한국어 벤치마크가 부족합니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - `GET /twin-audit` 및 `GET /api/twin-audit`: Peng et al. (*Science Advances* 2026) 5대 왜곡 및 Lukauskas (2026) Cronbach alpha 감사
  - `POST /ppi-calibrate` 및 `POST /api/ppi-calibrate`: PPI++ 통계적 대체 가능성, 실측 단독 기준선 경합, 2024->2025 한국미디어패널 시계열 드리프트 경보
  - `GET /api/calibration`, `npm run bench:swm`, `npm run paper:artifacts`: EASE `configHash` 기반 결정론적 다중 시드 벤치마크 및 5/5 음성 대조군 검증
- **향후 확장 계획 (Planned)**: 다양한 오픈웨이트 LLM 백엔드(vLLM / SGLang) 간 동일 EASE 프로토콜 표준 비교 리더보드.

#### 2.4 피지컬 AI, 로보틱스 및 도심 모빌리티 테스트베드
- **현장 수요**: 자율주행, 배달 로봇, 도심 모빌리티 알고리즘은 정적인 빈 도로가 아니라 실제 한국 지형, 교차로, 신호 체계, 시간대별 생활인구 혼잡, 폭염/파업 시 시민의 동적 경로 재계획이 어우러진 환경에서 검증되어야 합니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - 실제 대한민국 지형(DEM), 도로망, 건물, 서울 생활인구(`OA-15439`) 기반 시간대별 밀집 분포
  - `research/nationsim/backbone.py`: 200만~1,000만 명 규모 시민 이동 시뮬레이션 및 `DaySchedule` 기상/이벤트 오버라이드
  - `cognitive-controller.mjs`: 폭염, 파업, 고농도 PM2.5 시 시민의 동적 일정 재계획(`weather_dust` 등)
- **향후 확장 계획 (Planned)**: 로봇 물리엔진 및 LiDAR/카메라 합성 센서 스트림 인터페이스 연동(현재는 계획 단계이며 미구현).

#### 2.5 유통, 모빌리티, 주거 및 금융 의사결정 지원
- **현장 수요**: 요금제 개편, 외식/유통 가격 인상 및 프로모션, 청년 주거 금융 지원 상품 출시 전 지역, 소득, 주거 점유형태별 세분화 반응과 입소문 확산 이후의 균형 점유율을 확률 분포로 가늠해야 합니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - `POST /decision-studio` 및 `POST /api/decision-studio`: 360명 한국 심층 페르소나 코호트 필터(`sido`, `gu`, `ageBand`, `incomeTier`, `housingTenure`, `ksic`, `ksco`) x 6개 한국 템플릿 및 사용자 정의 다중 암 RCT x Wave 1 정적 vs Wave K 동적 확산 비교, 하위집단 CATE 및 이유 설명 제공
  - `POST /ppi-calibrate`: 소규모 실제 고객 조사 표본(`n`)과 디지털 트윈(`N`)을 결합해 편향 보정 및 표본 절감률 산출
  - `GET /api/housing-credit`, `GET /api/personas/stats`: 기준금리 연동 전월세 분화, 가계 DSR, 청년 RIR 현황 조회
  - **범위 구분**: 현재 내장 데이터는 공개 공공통계 기반 합성 페르소나(`CC-BY-4.0`)이며, 기업이 동의된 자체 조사/패널 데이터를 결합하려면 `scripts/import-kr-personas.mjs`를 통해 로컬 서버에서 안전하게 가져오는 확장 경로를 사용합니다.
- **향후 확장 계획 (Planned)**: 동의된 사설 소비자 패널 및 POS 집계 지표와의 프라이버시 보존형 PPI++ 연동 파이프라인.

#### 2.6 시민 교육, 참여형 도시계획 및 인터랙티브 저널리즘
- **현장 수요**: 저출생, 지방 소멸, 전월세 분화, 기후 전력망 예비율 같은 복합 국가 난제는 표와 기사만으로는 시민이 체감하기 어렵습니다.
- **오늘 바로 실행되는 기능 (Verified Today)**:
  - 실제 대한민국 3D 공간 탐색과 결합된 서버 측 반사실 질의(`POST /api/oracle`, `POST /api/decision-studio`, `POST /api/policy/advise`)
  - 모든 출력에 `[모형 추정 / Model Estimate]` (`estimated: true`)와 실측 출처(`measured: true`)를 투명하게 병기
- **향후 확장 계획 (Planned)**: 공공 토론회 및 교육 현장을 위한 다중 시나리오 비교 리포트 웹 뷰어.

### 3. 수요 분야별 검증 역량 요약 매트릭스

| 수요 분야 | 오늘 실행 가능한 검증된 API / CLI | 현재 성숙도 |
| --- | --- | --- |
| 공공정책 연구기관 | `POST /experiment`, `POST /policy-advise`, `POST /paper-experiments`, `GET /api/audit`, `npm run paper:artifacts` | 서버 실행 및 테스트 검증 완료 |
| 도시계획, 재난, 보건, 전력망 | `POST /shock`, `POST /paper-experiments` (`E4`), `GET /api/epidemiology`, `GET /api/climate-energy`, `GET /api/social-problems`, `GET /api/transit-logistics` | 서버 실행 및 테스트 검증 완료 |
| AI 안전, SWM 벤치마크 | `GET /api/twin-audit`, `POST /ppi-calibrate`, `GET /api/calibration`, `npm run bench:swm`, `npm run paper:artifacts` | 서버 실행 및 테스트 검증 완료 |
| 피지컬 AI, 모빌리티 테스트베드 | 3D 한국 지형/도로, `backbone.py` 대규모 이동, `cognitive-controller.mjs` 재계획 | 이동/공간 기반 검증 완료 (로봇 물리/센서 연동은 계획) |
| 유통, 모빌리티, 주거, 금융 지원 | `POST /decision-studio`, `POST /ppi-calibrate`, `GET /api/housing-credit`, `GET /api/personas/stats`, `scripts/import-kr-personas.mjs` | 오픈 공공데이터 기반 검증 완료 (사설 데이터 연동은 확장 경로) |
| 시민 교육, 저널리즘 | 3D 한국 월드 + `/api/oracle`, `/api/decision-studio`, `/api/policy/advise` | 백엔드 질의 및 고지 검증 완료 |

---

## English Guide

### 1. The Unique Gap KO-OP Fills

Two communities in real-world simulation currently operate in silos:

- **Text-only LLM survey simulators** generate plausible individual responses, yet lack 3D spatial bottlenecks, real municipal infrastructure, transit/port capacity limits, and coupled macroeconomic feedback.
- **Static 3D GIS digital twins** render accurate buildings and roads, yet lack bounded-rational citizen minds, 5-layer social diffusion, and counterfactual policy dynamics.

**KO-OP** connects **a navigable 3D Physical Virtual Environment of Korea + verified Korean public statistics (`measured: true`) + a multi-scale (micro, Seoul 25-gu, national 17-sido / 228-sigungu) Social World Model** in one open, auditable codebase with zero browser client burden (`0 B` added to `src/`, `index.html`, or `public/`). Below, each of six concrete demand sectors strictly separates **Runs Today (Verified APIs/CLIs)** from **Planned Future Extensions**.

### 2. Six Real-World Demand Sectors

#### 2.1 National and Municipal Public Policy Research Institutes
- **Need**: Quantifying cross-sector trade-offs before enacting transit, housing, welfare, or regional-balance interventions across Seoul 25 gu and Korea's 228 sigungu.
- **Runs Today (Verified)**:
  - `POST /experiment` and `POST /api/experiment`: read-only (`liveMutated: false`) CRN counterfactual ATE across 25 gu, 17 sido, and 228 sigungu
  - `POST /policy-advise` and `POST /api/policy/advise`: 7-objective, 8-dimensional non-dominated Pareto policy frontier search
  - `POST /paper-experiments`, `GET /api/paper-protocol`, `npm run paper:artifacts`: multi-seed 95% CIs and 8-branch spillover CSV tables for `E1` to `E4`
  - `GET /api/audit`: live gap auditing against published Korean agency statistics
- **Planned Future Extensions**: Municipal ordinance-level revenue/expenditure rules and fine-grained intergovernmental fiscal transfer modules.

#### 2.2 Urban Planning, Disaster Safety, Public Health, and Power-Grid Resilience
- **Need**: Compound-crisis stress testing when heatwaves, seasonal influenza surges, transit strikes, port disruptions, and PM2.5 episodes coincide.
- **Runs Today (Verified)**:
  - `POST /shock` and `POST /api/shock`: 10 shock types (`heatwave`, `influenza_surge`, `transit_strike`, `port_disruption`, `fine_dust`, `cold_wave`, `inflation_shock`, etc.)
  - `POST /paper-experiments` (`E4_compound_crisis_resilience`): evaluates resilience packages across KPX grid reserve (`+6.69 pp`), uncovered solo seniors (`-3,407`), Seoul ILI (`-33.43`), and ER surge (`-22.17 pp`)
  - `GET /api/epidemiology`, `GET /api/climate-energy`, `GET /api/social-problems`, `GET /api/transit-logistics`
- **Planned Future Extensions**: Live streaming assimilation from KMA weather alerts and real-time emergency bed feeds.

#### 2.3 Open Social World Model and AI Safety / Benchmark Community
- **Need**: An open, reproducible Korean evaluation harness detecting digital-twin variance collapse, stereotyping, social-desirability bias, psychometric invalidity, and temporal drift.
- **Runs Today (Verified)**:
  - `GET /twin-audit` and `GET /api/twin-audit`: Peng et al. (*Science Advances* 2026) 5-distortion audit + Lukauskas (2026) Cronbach's alpha
  - `POST /ppi-calibrate` and `POST /api/ppi-calibrate`: PPI++ statistical substitutability, real-data-only horse-race, and 2024 to 2025 Korea Media Panel drift detection
  - `GET /api/calibration`, `npm run bench:swm`, `npm run paper:artifacts`: deterministic EASE `configHash` multi-seed benchmarks and 5/5 negative controls
- **Planned Future Extensions**: Cross-model open-weight LLM leaderboard (vLLM / SGLang) under the same EASE harness.

#### 2.4 Physical AI, Robotics, and Urban Mobility Testbeds
- **Need**: Testing urban mobility and embodied agents in realistic Korean roads, terrain, diurnal living-population crowds, and behavioral re-planning under disruptions rather than empty synthetic grids.
- **Runs Today (Verified)**:
  - Real Korean terrain (DEM), road geometry, and Seoul living-population (`OA-15439`) diurnal densities
  - `research/nationsim/backbone.py`: 2M to 10M citizen mobility simulation with `DaySchedule` overrides
  - `cognitive-controller.mjs`: PIANO dynamic daily re-planning under heatwaves, transit strikes, and `weather_dust`
- **Planned Future Extensions**: Physics-engine robotics integration and synthetic camera/LiDAR sensor streams (explicitly planned, not yet implemented).

#### 2.5 Retail, Mobility, Housing, and Financial Decision Support
- **Need**: Testing pricing, promotions, transit passes, and youth housing programs across segmented Korean cohorts with multi-wave word-of-mouth equilibrium and small-sample real-data debiasing.
- **Runs Today (Verified)**:
  - `POST /decision-studio` and `POST /api/decision-studio`: 360-citizen deep Korean persona cohort filters x 6 Korean RCT templates + custom arms x Wave 1 static vs Wave K dynamic diffusion, subgroup CATE, and "why" drivers
  - `POST /ppi-calibrate`: combines small real customer validation samples (`n`) with digital twins (`N`) for debiased estimates and human measurement savings
  - `GET /api/housing-credit`, `GET /api/personas/stats`: Jeonse/Wolse divergence, household DSR, and youth RIR diagnostics
  - **Scope distinction**: Built-in data uses open public-statistics synthetic personas (`CC-BY-4.0`); organizations bringing consented proprietary survey panels can ingest them locally via `scripts/import-kr-personas.mjs` with PII-free schema enforcement.
- **Planned Future Extensions**: Privacy-preserving PPI++ connectors for consented commercial panel and aggregate POS telemetry.

#### 2.6 Civic Education, Participatory Planning, and Interactive Journalism
- **Need**: Making complex national trade-offs (low fertility, regional extinction, housing divergence, climate grid stress) tangible inside a real navigable Korea with honest uncertainty disclosure.
- **Runs Today (Verified)**:
  - Navigable 3D Korea paired with read-only server counterfactuals via `/api/oracle`, `/api/decision-studio`, and `/api/policy/advise`, explicitly labeled `[Model Estimate]` (`estimated: true`) alongside `measured: true` agency baselines.
- **Planned Future Extensions**: Classroom and public-forum multi-scenario comparison report viewer.

### 3. Capability Matrix Summary

| Sector | Verified APIs / CLIs Available Today | Current Maturity |
| --- | --- | --- |
| Public Policy Institutes | `POST /experiment`, `POST /policy-advise`, `POST /paper-experiments`, `GET /api/audit`, `npm run paper:artifacts` | Implemented and test-verified |
| Urban Planning, Disaster, Health, Grid | `POST /shock`, `POST /paper-experiments` (`E4`), `GET /api/epidemiology`, `GET /api/climate-energy`, `GET /api/social-problems`, `GET /api/transit-logistics` | Implemented and test-verified |
| AI Safety and SWM Benchmarks | `GET /api/twin-audit`, `POST /ppi-calibrate`, `GET /api/calibration`, `npm run bench:swm`, `npm run paper:artifacts` | Implemented and test-verified |
| Physical AI and Mobility Testbeds | 3D Korea terrain/roads, `backbone.py` 2M to 10M mobility, `cognitive-controller.mjs` re-planning | Spatial/mobility base verified (robotics physics/sensors planned) |
| Retail, Mobility, Housing, Finance | `POST /decision-studio`, `POST /ppi-calibrate`, `GET /api/housing-credit`, `GET /api/personas/stats`, `scripts/import-kr-personas.mjs` | Open public-data scope verified (consented private-data extension supported) |
| Civic Education and Journalism | 3D Korea world + `/api/oracle`, `/api/decision-studio`, `/api/policy/advise` | Backend queries and disclosures verified |

Related documents: [PAPER-FOUNDATION-KO-OP.md](PAPER-FOUNDATION-KO-OP.md), [SOCIAL-WORLD-MODEL-2026.md](SOCIAL-WORLD-MODEL-2026.md), [BACKGROUND-SIM-BENCHMARK.md](BACKGROUND-SIM-BENCHMARK.md).
