# 소셜 월드 모델 2026 통합 보고서: 행동 이력, 제한적 합리성, 동적 의사결정 스튜디오 및 PPI++ 보정 / Social World Model 2026 Frontier Synthesis: Behavioral History, Bounded Rationality, Dynamic Decision Studio, and PPI++ Calibration

[한국어](#한국어-보고서) | [English](#english-report)

---

## 한국어 보고서

### 1. 연구 배경 및 2026년 핵심 문헌 통합

KO-OP Round 13은 브라우저 클라이언트에 어떤 번들, 드로우콜, 프레임 부담도 추가하지 않고(`src/`, `index.html`, `public/` 변경 `0 B`) 서버 백그라운드 시뮬레이션 계층에 2025년과 2026년의 소셜 월드 모델(Social World Model) 핵심 연구를 통합했습니다.

- **적용 맥락**: Simile AI(2025-2026, 2시간 생애사 인터뷰와 행동 이력 기반 행동 파운데이션 모형 및 코호트 RCT 의사결정 스튜디오, Park et al. 2024 `arXiv:2411.10109` 확장)와 Dalpha / 달파(2026-12, 다중 웨이브 동적 사회 궤적 시뮬레이션으로 확률 분포와 이유 설명을 제시하는 Cobra World Model)는 개별 응답의 단발성 설문을 넘어, 시간 축과 네트워크 확산이 결합된 사회 시뮬레이션 방향을 보여 주었습니다.
- **2026년 6편의 핵심 학술 검증 기준**:
  1. **Peng, Toubia et al. (2026-09, *Science Advances*, `doi:10.1126/sciadv.aeh8260`, `PMC13537255`)**: 디지털 트윈을 "왜곡 거울(funhouse mirrors)"로 분석하며 5대 체계적 왜곡(개별화 부족, 인구통계 고정관념, 집단 대표 형평성 훼손 및 PDP 평탄화, 사회적 바람직성 편향, 초합리성)을 정량 감사할 것을 요구합니다.
  2. **Pourtaheri and Zareei (2026-10, `arXiv:2610.03998`)**: 정적 인물 서술보다 **실제 과거 행동 이력(behavioral history)** 이 미래 의사결정 예측에서 일관되게 우수함을 입증했습니다.
  3. **Wang et al. (2026-09, `arXiv:2609.07987`)**: 행동 유사도에서 **통계적 대체 가능성(statistical substitutability)** 으로 기준을 전환하고, Prediction-Powered Inference (`PPI` / `PPI++`, Angelopoulos et al. 2023 `doi:10.1126/science.adi6000`, `arXiv:2311.01453`)로 소표본 인간 실측과 대표본 디지털 트윈을 결합해 편향 없는 추정과 유효한 95% 신뢰구간, 표본 절감률을 계산합니다.
  4. **Kim and Cho (2026, `arXiv:2608.28615`)**: 한국미디어패널(Korea Media Panel Survey) 2024 대비 2025 실측 자료를 바탕으로 한국 합성 페르소나 패널은 반드시 **실측 단독 기준선**(전체 평균, 연령-성별 회귀, 직전 웨이브)과 경쟁해야 하며 웨이브 간 시계열 드리프트 경고가 필수임을 보였습니다.
  5. **Ozkan (2026-07, `arXiv:2607.18310`)**: `O(N)` 개별 질의의 최빈값 붕괴와 원시 Verbalized Sampling의 과분산(`SD-ratio 1.26-1.37`)을 동시에 피하는 `O(1)` 분포 우선(Distribution-First) 배정과 과분산 감쇠를 제안했습니다.
  6. **Lukauskas and Sarkauskaite (2026, `arXiv:2608.14606`)**: 합성 설문 응답자가 표면적으로 그럴듯해도 역채점 문항과 하위 척도에서 심리측정학적 신뢰도(Cronbach alpha)와 구성타당도 상관 구조가 붕괴할 수 있음을 지적했습니다.

### 2. 연구 발견과 KO-OP 서버 모듈 매핑

| 연구 발견 및 출처 | KO-OP 서버 모듈 (`0 B` 클라이언트 영향) | HTTP 엔드포인트 (`mind-service` / `backbone`) | 정직한 범위 및 한계 |
| --- | --- | --- | --- |
| 과거 행동 이력 + 이질적 제한적 합리성 (`arXiv:2610.03998`, `doi:10.1126/sciadv.aeh8260`, Kahneman and Tversky 1979/1992, Laibson 1997, Huber et al. 1982) | `research/seoulsim/society/behavioral-history.mjs` (최대 24건 링 버퍼, `minds-cold.jsonl` 경량 `bh` 저장, 손실회피 `lambda_i`, 현상유지, 비대칭 우위 미끼, 쌍곡 할인 `beta-delta`) | `GET /behavioral-history`, `GET /api/behavioral-history` | 합성 행동 이력(`estimated: true`)이며 실제 개인 카드, 거래 기록이 아닙니다. |
| `O(1)` 분포 우선 배정과 과분산 감쇠 (`arXiv:2607.18310`) | `behavioral-history.mjs` (`allocateDistributionFirst`, `sdRatioBounds = [0.85, 1.10]`) | `bench:swm` Pillar B 및 내부 배정 엔진 | 이산 선택지 근사로 인해 소표본에서는 `TVD` 잔차가 남습니다. |
| 한국 17개 시도, 서울 25개 자치구 층화 모듈형 심층 페르소나 코퍼스(compact v2) 및 외부 임포터/익스포터 | `research/seoulsim/society/persona-modules/` (`pgm-korea.mjs`, `narrative-ko.mjs`, `codec-compact.mjs`, `index.mjs`), `research/seoulsim/data/kr-deep-personas.json` (`360명`, `koop-kr-deep-personas/2`, `342,584 B`, `CC-BY-4.0`), `scripts/build-kr-deep-personas.mjs`, `scripts/import-kr-personas.mjs`, `research/seoulsim/society/persona-corpus.mjs` | `GET /personas/stats`, `GET /api/personas/stats`, `GET /personas/sample`, `GET /api/personas/sample`, `npm run personas:check` | KOSIS/통계청 기준표에 층화된 합성 페르소나(`synthetic: true, piiFree: true`)이며 실존 인물이 아닙니다. |
| 동적 다중 웨이브 코호트 RCT 의사결정 스튜디오 (Simile / Dalpha 패턴) | `research/seoulsim/society/decision-studio.mjs` (6개 한국 템플릿 + 사용자 정의 암, 1~12 웨이브 5층위 입소문 및 PIANO 규범 확산, `liveMutated: false`) | `POST /decision-studio`, `POST /api/decision-studio`, `POST /api/oracle` 보강 | 360명 합성 코호트 모형 추정이며, 기업 내부 사설 거래 데이터나 실시간 시장 조사를 대체하지 않습니다. |
| PPI++ 통계적 대체 가능성 + 실측 기준선 경합 + 시계열 드리프트 경고 (`arXiv:2609.07987`, `arXiv:2608.28615`, `doi:10.1126/science.adi6000`) | `research/seoulsim/society/ppi-calibration.mjs`, `research/seoulsim/data/kr-panel-benchmark-cells.json` (`measured: true`) | `POST /ppi-calibrate`, `POST /api/ppi-calibrate`, `GET /ppi-calibrate/benchmarks` | 미측정 분포 이동 하에서는 점근 신뢰구간이 보장되지 않으므로 시계열 드리프트 경고를 함께 제공합니다. |
| 5대 왜곡 거울 감사 + 심리측정학적 신뢰도 감사 (`doi:10.1126/sciadv.aeh8260`, `arXiv:2608.14606`) | `research/seoulsim/society/twin-distortion-audit.mjs`, `research/nationsim/sim_audit.py` (`twin_distortion` 도메인) | `GET /twin-audit`, `GET /api/twin-audit`, `GET /api/audit` | 합성 기준 타깃 기반의 내부 일관성 및 왜곡 진단이며, 외부 인간 설문 현장 검증을 대체하지 않습니다. |

### 3. 모듈형 Nemotron-Korea 심층 한국 페르소나 코퍼스(compact v2), 외부 임포터/익스포터 및 실측 패널 기준 셀

1. **모듈형 페르소나 엔진 및 Compact v2 코퍼스 (`research/seoulsim/society/persona-modules/`, `research/seoulsim/data/kr-deep-personas.json`)**:
   - 4개 독립 순수 ESM 모듈(`pgm-korea.mjs`, `narrative-ko.mjs`, `codec-compact.mjs`, `index.mjs`)로 분리해 `composePersona(seedOrSpec, { modules })`를 통해 필요한 계층(`pgm`, `psyche`, `bounded`, `history`, `narrative`, `interview`, `prompt`)만 선택 조합할 수 있습니다.
   - Nemotron-Personas-Korea 방식의 한국 생애주기 확률 그래프 모형(PGM)으로 1940년대~2000년대 출생 코호트별 이름과 실존 공인 차단 목록, `birthYear`, `maritalStatus`, `educationLevel`, `housingType`(아파트/연립다세대/단독주택/오피스텔/원룸고시원), 표준 `housingTenure`(`owner`/`jeonse`/`wolse`/`family`), 연령/소득 현실 제약 `dsrRatio` 및 취미, `skills`(2개), `careerGoal`을 결합 생성합니다.
   - 시뮬레이션에 꼭 필요한 3종 자연 한국어 줄글(`persona`, `professional`, `dailyCivic`, 360명 `persona` 100% 고유)만 디스크에 저장하고, 10문항 생애사 인터뷰(`synthesizeInterview`)와 시스템 프롬프트(`buildPersonaPrompt`)는 메모리에서 지연 합성하며 공유 사전(`dict`) 및 튜플 인코딩(`koop-kr-deep-personas/2`)으로 디스크 용량을 v1 **`1,208,196 B`에서 `342,584 B`(`951.6 B/인`, `71.64%` 절감)**로 줄였습니다(`kosisAgeBandTvd = 0.00296`, `kosisSidoTvd = 0.00601`, `pgmViolations = 0`).
   - `persona-corpus.mjs`가 v2와 기존 v1을 투명하게 지연 복원하고, 읽기 전용 `GET /personas/sample?id=<id>&format=prose|nemotron|full` 및 `GET /api/personas/sample`과 확장된 `GET /personas/stats` / `GET /api/personas/stats`(`schemaVersion`, `diskBytes`, `bytesPerPersona`, `hasProseNarratives`, `modules`)를 제공합니다(`liveMutated: false`, 미승격 시민 메모리 증가 없음).
2. **외부 오픈 한국 페르소나 임포터 및 익스포터 (`scripts/import-kr-personas.mjs`, `npm run personas:check`)**:
   - `--check`로 compact v2 스키마, `<= 450,000 B` 용량 예산, KOSIS 층화 TVD(`< 0.01`), PGM 현실 불변식(`0`건 위반), 100% 고유 줄글, PII 부재, 실존 공인 이름 차단(NFC 및 유니코드 서식 문자 포함), 금지 문장부호 부재를 오프라인 검증합니다.
   - `--import <jsonl>`은 허용된 오픈 라이선스(`CC-BY-4.0`, `CC0-1.0`, `CC-BY-SA-4.0`, `MIT`, `Apache-2.0`, `CONSENTED-RESEARCH`)로 배포된 `nvidia/Nemotron-Personas-Korea` 26컬럼 JSONL이나 동의된 Simile 인터뷰 전사본을 compact v2로 변환하며, `--export-nemotron <out.jsonl>`은 KO-OP 페르소나를 3종 핵심 줄글 기반 Nemotron 호환 JSONL로 내보냅니다.
3. **실측 한국 패널 기준 셀 (`research/seoulsim/data/kr-panel-benchmark-cells.json`)**:
   - `[실측 / Measured]` (`measured: true`) 항목으로 통계청 2024 삶의 만족도(`6.4/10`), 외로움(`21.1%`), 질병관리청 2024 스트레스 인지율(`25.9%`), Son et al. (2025) 일평균 접촉 수(`4.81명/일`), 그리고 Kim and Cho (2026, `arXiv:2608.28615`)에 보고된 한국미디어패널 2024 대비 2025 생성형 AI 이용률(`13.7% -> 31.6%`, `+17.9%p`) 및 숏폼 동영상 이용률(`69.6% -> 86.5%`, `+16.9%p`)을 수록하고, 모형 허용 임계값(`evaluationThresholds`)은 `measured: false`로 엄격히 분리했습니다.

### 4. [모형 추정 / Model Estimate] `npm run bench:swm` 실측 검증 결과 (원문 수치)

재현 명령: `npm run bench:swm -- --json` (`configHash = 82886cdf09a4a234`, 시드 `[2026, 2027, 2028]`, `sample = 360`, `waves = 8`, 실행 시간 `5,044 ms`, `allGatesPassed = true`, 클라이언트 번들 증가 `0 B`).

#### 4.1 Pillar A: 4단계 페르소나 접지 상승 (5대 왜곡 + Cronbach alpha, 3시드 평균)

| 접지 단계 (`estimated: true`) | MAE | 종합 왜곡 점수 | SD 비율 (`sdRatio`) | 개별화 비율 | 셀 내 SD 비율 | PDP 평탄도 | 최대 하위집단 MAE 격차 | 사회적 바람직성 격차 | 제한적 합리성 검증 | 평균 Cronbach alpha | 최소 alpha | 구성타당도 일치율 | 상관 행렬 MAE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `empty` | `0.7150` | `0.8603` | `0.2501` | `0.0000` | `0.2987` | `0.9535` | `0.3759` | `0.7362` | `0 / 3` | `0.0044` | `-0.0957` | `0.5667` | `0.3606` |
| `demographic_only` | `0.5990` | `0.5509` | `0.4051` | `0.4980` | `0.3696` | `0.4027` | `0.1702` | `0.4481` | `0 / 3` | `0.7283` | `0.5432` | `1.0000` | `0.1387` |
| `interview_only` | `0.4106` | `0.2192` | `0.7116` | `1.2290` | `0.6570` | `0.0907` | `0.0776` | `0.1610` | `2 / 3` | `0.9349` | `0.9122` | `1.0000` | `0.0477` |
| `kr_deep_personas_behavioral_history_bounded_rationality` | `0.2610` | `0.0543` | `0.9439` | `2.6746` | `0.8606` | `0.0350` | `0.0217` | `0.0737` | `3 / 3` | `0.9726` | `0.9611` | `1.0000` | `0.0138` |

전체 접지 단계(Tier 4)에서는 손실회피 거부율 `100%` (평균 `lambda = 2.2867`), 기본값 유지율 `100%`, 비대칭 우위 미끼 상승 효과 `+9.47%p` (초합리 기준선 `0%p`)로 3종 행동경제학 현상이 모두 확인되었습니다.

#### 4.2 Pillar B: `O(N)` 최빈값 붕괴 및 원시 VS 과분산 대비 보정 분포 우선 배정 (`N = 360`)

| 시나리오 (`estimated: true`) | 원시 SD 비율 | 보정 목표 SD 비율 | 경험적 배정 SD 비율 | 보정 분포 대비 TVD | 적용된 보정 |
| --- | --- | --- | --- | --- | --- |
| `O(N)` 최빈값 붕괴 입력 | `0.5871` | `0.9750` | `0.9759` | `0.0017` | `mode_collapse_expanded` |
| 원시 Verbalized Sampling 과분산 입력 | `1.6330` | `0.9750` | `0.9733` | `0.0021` | `over_dispersion_damped` |

#### 4.3 Pillar C: PPI++ vs 원시 합성 vs 인간 단독 기준선 (5%, 10%, 20%) 및 2024->2025 시계열 드리프트

기준 실측 셀: `kostat_2024_life_satisfaction = 6.4` (`measured: true`), 3시드 평균 (`correlation = 0.78`, `twinBias = +0.45`):

| 검증 표본 비율 (`n / N`) | 원시 합성 절대오차 | 인간 단독 절대오차 | PPI++ 절대오차 | 쌍 상관계수 `r` | 인간 표본 절감률 | PPI++ 95% CI 커버리지 | 원시 합성 95% CI 커버리지 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `5%` (`n=18, N=360`) | `0.5427` | `0.2026` | `0.0561` | `0.8181` | `63.13%` | `0.9556` | `0.0000` |
| `10%` (`n=36, N=360`) | `0.5427` | `0.1374` | `0.0462` | `0.8053` | `58.75%` | `0.9639` | `0.0000` |
| `20%` (`n=72, N=360`) | `0.5427` | `0.1154` | `0.0519` | `0.7859` | `51.76%` | `0.9583` | `0.0000` |

한국미디어패널 2024->2025 시계열 드리프트 실측 검증(`measured: true`):
- `kmp_2024_2025_generative_ai_use`: `0.137 -> 0.316` (`+17.9%p`), `temporalDriftWarning = true`, `driftSeverity = high`, PPI++ 추정 `0.3658` (`95% CI [0.2989, 0.4326]`)
- `kmp_2024_2025_short_form_video_use`: `0.696 -> 0.865` (`+16.9%p`), `temporalDriftWarning = true`, `driftSeverity = high`, PPI++ 추정 `0.8407` (`95% CI [0.8091, 0.8723]`)

#### 4.4 Pillar D: 의사결정 스튜디오 Wave 1 정적 응답 vs Wave 8 동적 확산 RCT (`liveMutated: false`)

| 시나리오 (`estimated: true`) | 매칭 코호트 | Wave 1 정적 ATE | Wave 8 동적 ATE (`95% CI`) | 사회 확산 변화량 (방향) | 행동 이력 기여 비중 |
| --- | --- | --- | --- | --- | --- |
| `seoul_transit_climate_card` (서울 코호트) | `67명` | `+35.62%p` | `+98.18%p` (`[94.64, 100.00]`) | `+62.56%p` (`amplified`) | `21.99%` |
| `retail_dining_price_promo` (전국 3-arm) | `360명` | `-7.12%p` | `-2.97%p` (`[-6.22, 0.29]`) | `+4.15%p` (`dampened`) | `29.92%` |

### 5. 정직한 한계와 관련 문서

- 본 보고서의 모든 시뮬레이션, 감사, 벤치마크 수치는 합성 페르소나 기반 **모형 추정치(`estimated: true`)** 이며, 실제 인간 패널 조사나 공식 정책 평가를 대체하지 않습니다.
- 관련 문서: [PAPER-FOUNDATION-KO-OP.md](PAPER-FOUNDATION-KO-OP.md), [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md), [BACKGROUND-SIM-BENCHMARK.md](BACKGROUND-SIM-BENCHMARK.md), [REFERENCES.md](REFERENCES.md).

---

## English Report

### 1. Research Context and Synthesis of 2026 Frontier Studies

KO-OP Round 13 integrates 2025 to 2026 Social World Model methodologies into the server-side background simulation stack with **zero browser client impact** (`0 B` change to `src/`, `index.html`, and `public/`).

- **Applied Context**: Simile AI (2025 to 2026, behavioral foundation models grounded in 2-hour life-story interviews, behavioral histories, and cohort RCT studios, extending Park et al. 2024 `arXiv:2411.10109`) and Dalpha (Dec 2026, Cobra World Model for multi-wave dynamic social trajectory simulation returning probability distributions and "why" explanations) illustrate the shift from one-shot survey prompting toward dynamic social-world simulation.
- **Six Core 2026 Academic Benchmarks**:
  1. **Peng, Toubia et al. (Sep 2026, *Science Advances*, `doi:10.1126/sciadv.aeh8260`, `PMC13537255`)**: Diagnoses digital twins as "funhouse mirrors" across five systematic distortions (individuation collapse, demographic stereotyping, representation inequity / PDP flatness, social-desirability skew, and hyper-rationality).
  2. **Pourtaheri and Zareei (Oct 2026, `arXiv:2610.03998`)**: Demonstrates that longitudinal **behavioral history** consistently outperforms static demographic and persona descriptions for downstream prediction.
  3. **Wang et al. (Sep 2026, `arXiv:2609.07987`)**: Shifts evaluation from behavioral plausibility to **statistical substitutability** via Prediction-Powered Inference (`PPI` / `PPI++`, Angelopoulos et al. 2023 `doi:10.1126/science.adi6000`, `arXiv:2311.01453`), fusing small paired human anchors with large twin panels for debiased estimates, valid 95% confidence intervals, and exact human sample savings.
  4. **Kim and Cho (2026, `arXiv:2608.28615`)**: Uses Korea Media Panel Survey 2024 vs 2025 waves to prove Korean synthetic panels must be evaluated against **real-data-only baselines** (grand mean, age-sex regression, prior wave) and flagged for cross-wave temporal drift.
  5. **Ozkan (Jul 2026, `arXiv:2607.18310`)**: Introduces `O(1)` **Distribution-First** population allocation with over-dispersion damping to avoid both `O(N)` modal collapse and raw Verbalized Sampling overshoot (`SD-ratio 1.26 to 1.37`).
  6. **Lukauskas and Sarkauskaite (2026, `arXiv:2608.14606`)**: Shows that plausible synthetic survey respondents can fail multi-item Cronbach's alpha reliability and construct-correlation validity on reverse-coded subscales.

### 2. Mapping Research Findings to KO-OP Server Modules

| Research Finding and Citation | KO-OP Server Module (`0 B` Client Impact) | HTTP Endpoint (`mind-service` / `backbone`) | Honest Scope Limit |
| --- | --- | --- | --- |
| Longitudinal behavioral history + heterogeneous bounded rationality (`arXiv:2610.03998`, `doi:10.1126/sciadv.aeh8260`, Kahneman and Tversky 1979/1992, Laibson 1997, Huber et al. 1982) | `research/seoulsim/society/behavioral-history.mjs` (capped 24-event ring buffer, compact `bh` persistence in `minds-cold.jsonl`, prospect loss aversion `lambda_i`, status-quo bias, asymmetric-dominance decoy, `beta-delta` hyperbolic discounting) | `GET /behavioral-history`, `GET /api/behavioral-history` | Synthetic behavioral events (`estimated: true`), never real personal financial or transaction logs. |
| `O(1)` Distribution-First allocation with over-dispersion damping (`arXiv:2607.18310`) | `behavioral-history.mjs` (`allocateDistributionFirst`, `sdRatioBounds = [0.85, 1.10]`) | `bench:swm` Pillar B and allocation engine | Discrete quota rounding leaves small finite-sample TVD residuals. |
| Modular stratified 360-citizen deep Korean persona corpus (compact v2) and external importer/exporter | `research/seoulsim/society/persona-modules/` (`pgm-korea.mjs`, `narrative-ko.mjs`, `codec-compact.mjs`, `index.mjs`), `research/seoulsim/data/kr-deep-personas.json` (`360` citizens, `koop-kr-deep-personas/2`, `342,584 B`, `CC-BY-4.0`), `scripts/build-kr-deep-personas.mjs`, `scripts/import-kr-personas.mjs`, `research/seoulsim/society/persona-corpus.mjs` | `GET /personas/stats`, `GET /api/personas/stats`, `GET /personas/sample`, `GET /api/personas/sample`, `npm run personas:check` | Synthetic KOSIS-stratified personas (`synthetic: true, piiFree: true`), not real people. |
| Dynamic multi-wave cohort RCT Decision Studio (Simile / Dalpha pattern) | `research/seoulsim/society/decision-studio.mjs` (6 Korean templates + custom arms, 1 to 12 waves of 5-layer word-of-mouth and PIANO norm diffusion, `liveMutated: false`) | `POST /decision-studio`, `POST /api/decision-studio`, `POST /api/oracle` enrichment | Model estimate over 360 synthetic personas, not a substitute for private commercial telemetry or field surveys. |
| PPI++ statistical substitutability + real-data-only horse-race + temporal drift (`arXiv:2609.07987`, `arXiv:2608.28615`, `doi:10.1126/science.adi6000`) | `research/seoulsim/society/ppi-calibration.mjs`, `research/seoulsim/data/kr-panel-benchmark-cells.json` (`measured: true`) | `POST /ppi-calibrate`, `POST /api/ppi-calibrate`, `GET /ppi-calibrate/benchmarks` | Asymptotic coverage requires paired validation samples and degrades under unmeasured distribution shift, hence explicit drift warnings. |
| 5-Distortion Funhouse-Mirror Audit + Psychometric Reliability Audit (`doi:10.1126/sciadv.aeh8260`, `arXiv:2608.14606`) | `research/seoulsim/society/twin-distortion-audit.mjs`, `research/nationsim/sim_audit.py` (`twin_distortion` domain) | `GET /twin-audit`, `GET /api/twin-audit`, `GET /api/audit` | Internal diagnostic against synthetic latent targets and public aggregate anchors, not a field human survey audit. |

### 3. Modular Nemotron-Korea Deep Persona Corpus (Compact v2), External Importer/Exporter, and Measured Panel Cells

- **Modular Persona Engine and Compact v2 Corpus (`research/seoulsim/society/persona-modules/`, `research/seoulsim/data/kr-deep-personas.json`)**: Four pure-ESM modules (`pgm-korea.mjs`, `narrative-ko.mjs`, `codec-compact.mjs`, `index.mjs`) allow selective module composition via `composePersona(seedOrSpec, { modules })` across `pgm`, `psyche`, `bounded`, `history`, `narrative`, `interview`, and `prompt`. A Nemotron-Personas-Korea style probabilistic graphical model generates 1940s to 2000s birth-cohort Korean names (screened against a unified public-figure blocklist), `birthYear`, `maritalStatus`, `educationLevel`, `housingType`, canonical `housingTenure` (`owner`, `jeonse`, `wolse`, `family`), age/income-constrained `dsrRatio` and hobbies, `skills`, and `careerGoal`. Only the 3 simulation-essential natural Korean prose facets (`persona`, `professional`, `dailyCivic`, 100% unique `persona` prose across all 360 citizens) are stored on disk using shared dictionaries and compact tuples (`koop-kr-deep-personas/2`), cutting disk size by **`71.64%`** from v1 **`1,208,196 B` to `342,584 B` (`951.6 B/persona`)** while synthesizing 10-question interviews (`synthesizeInterview`) and prompts (`buildPersonaPrompt`) lazily in memory (`kosisAgeBandTvd = 0.00296`, `kosisSidoTvd = 0.00601`, `pgmViolations = 0`). `persona-corpus.mjs` transparently hydrates both compact v2 and legacy v1, and `mind-service.mjs` / `backbone.py` expose read-only `GET /personas/sample?id=<id>&format=prose|nemotron|full` and `GET /api/personas/sample` alongside enriched `GET /personas/stats` and `GET /api/personas/stats` (`liveMutated: false`).
- **External Open Dataset Importer and Exporter (`scripts/import-kr-personas.mjs`, `npm run personas:check`)**: Offline `--check` validates compact v2 structure, `<= 450,000 B` disk budget, KOSIS TVD `< 0.01`, PGM realism invariants (`0` violations), 100% unique prose, zero PII, zero blocked public figures (including NFC and Unicode format-character obfuscations), and zero banned punctuation. `--import <jsonl>` ingests open-licensed (`CC-BY-4.0`, `CC0-1.0`, `CC-BY-SA-4.0`, `MIT`, `Apache-2.0`, `CONSENTED-RESEARCH`) `nvidia/Nemotron-Personas-Korea` 26-column JSONL or consented Simile transcripts into compact v2, and `--export-nemotron <out.jsonl>` exports KO-OP personas in compact Nemotron-compatible JSONL.
- **Measured Korean Panel Benchmark Cells (`research/seoulsim/data/kr-panel-benchmark-cells.json`)**: Stores verified `measured: true` public statistics (KOSTAT 2024 life satisfaction `6.4/10` and loneliness `21.1%`, KDCA 2024 stress `25.9%`, Son et al. 2025 daily contacts `4.81/day`, and KISDI Korea Media Panel 2024 vs 2025 generative AI `13.7% -> 31.6%` and short-form video `69.6% -> 86.5%` shifts reported in Kim and Cho 2026) strictly separated from `evaluationThresholds` (`measured: false`).

### 4. [Model Estimate] Verbatim Verified `npm run bench:swm` Results

Reproduction command: `npm run bench:swm -- --json` (`configHash = 82886cdf09a4a234`, seeds `[2026, 2027, 2028]`, `sample = 360`, `waves = 8`, wall time `5,044 ms`, `allGatesPassed = true`, `0 B` client bundle impact).

#### 4.1 Pillar A: 4-Tier Persona Grounding Progression (5 Distortions + Cronbach Alpha, 3-Seed Mean)

| Grounding Tier (`estimated: true`) | MAE | Distortion Score | SD Ratio | Individuation Ratio | Within-Cell SD Ratio | PDP Flatness | Max Subgroup MAE Spread | Abs Desirability Gap | Verified BR Effects | Mean Cronbach Alpha | Min Alpha | Construct Sign Match | Construct Corr MAE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `empty` | `0.7150` | `0.8603` | `0.2501` | `0.0000` | `0.2987` | `0.9535` | `0.3759` | `0.7362` | `0 / 3` | `0.0044` | `-0.0957` | `0.5667` | `0.3606` |
| `demographic_only` | `0.5990` | `0.5509` | `0.4051` | `0.4980` | `0.3696` | `0.4027` | `0.1702` | `0.4481` | `0 / 3` | `0.7283` | `0.5432` | `1.0000` | `0.1387` |
| `interview_only` | `0.4106` | `0.2192` | `0.7116` | `1.2290` | `0.6570` | `0.0907` | `0.0776` | `0.1610` | `2 / 3` | `0.9349` | `0.9122` | `1.0000` | `0.0477` |
| `kr_deep_personas_behavioral_history_bounded_rationality` | `0.2610` | `0.0543` | `0.9439` | `2.6746` | `0.8606` | `0.0350` | `0.0217` | `0.0737` | `3 / 3` | `0.9726` | `0.9611` | `1.0000` | `0.0138` |

At Tier 4, all 3 bounded-rationality phenomena pass: loss-aversion rejection rate `100%` (mean `lambda = 2.2867`), status-quo default retention `100%`, and asymmetric-dominance decoy lift `+9.47 pp` (vs `0 pp` hyper-rational baseline).

#### 4.2 Pillar B: Calibrated Distribution-First Allocation vs O(N) Collapse and VS Overshoot (`N = 360`)

| Case (`estimated: true`) | Raw SD Ratio | Calibrated SD Ratio | Empirical SD Ratio | TVD vs Calibrated | Damping Mode |
| --- | --- | --- | --- | --- | --- |
| `O(N)` Modal Collapse Input | `0.5871` | `0.9750` | `0.9759` | `0.0017` | `mode_collapse_expanded` |
| Raw Verbalized Sampling Overshoot | `1.6330` | `0.9750` | `0.9733` | `0.0021` | `over_dispersion_damped` |

#### 4.3 Pillar C: PPI++ vs Naive Synthetic vs Classical Baselines (`5%`, `10%`, `20%`) and 2024 to 2025 Temporal Drift

Measured anchor: `kostat_2024_life_satisfaction = 6.4` (`measured: true`), 3-seed mean (`correlation = 0.78`, `twinBias = +0.45`):

| Validation Fraction (`n / N`) | Naive Abs Error | Classical Abs Error | PPI++ Abs Error | Paired Corr `r` | Human Savings Pct | PPI++ 95% Coverage | Naive 95% Coverage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `5%` (`n=18, N=360`) | `0.5427` | `0.2026` | `0.0561` | `0.8181` | `63.13%` | `0.9556` | `0.0000` |
| `10%` (`n=36, N=360`) | `0.5427` | `0.1374` | `0.0462` | `0.8053` | `58.75%` | `0.9639` | `0.0000` |
| `20%` (`n=72, N=360`) | `0.5427` | `0.1154` | `0.0519` | `0.7859` | `51.76%` | `0.9583` | `0.0000` |

Korea Media Panel 2024 to 2025 temporal drift cells (`measured: true`):
- `kmp_2024_2025_generative_ai_use`: `0.137 -> 0.316` (`+17.9 pp`), `temporalDriftWarning = true`, `driftSeverity = high`, PPI++ estimate `0.3658` (`95% CI [0.2989, 0.4326]`)
- `kmp_2024_2025_short_form_video_use`: `0.696 -> 0.865` (`+16.9 pp`), `temporalDriftWarning = true`, `driftSeverity = high`, PPI++ estimate `0.8407` (`95% CI [0.8091, 0.8723]`)

#### 4.4 Pillar D: Decision Studio Wave 1 Static vs Wave 8 Dynamic Multi-Arm RCT (`liveMutated: false`)

| Scenario (`estimated: true`) | Matched Cohort | Wave 1 Static ATE | Wave 8 Dynamic ATE (`95% CI`) | Social Shift (Direction) | Behavioral-History Share |
| --- | --- | --- | --- | --- | --- |
| `seoul_transit_climate_card` (Seoul) | `67` | `+35.62 pp` | `+98.18 pp` (`[94.64, 100.00]`) | `+62.56 pp` (`amplified`) | `21.99%` |
| `retail_dining_price_promo` (National 3-arm) | `360` | `-7.12 pp` | `-2.97 pp` (`[-6.22, 0.29]`) | `+4.15 pp` (`dampened`) | `29.92%` |

### 5. Honest Scope Limits and Cross-Links

All simulated trajectories, audit scores, and RCT distributions are synthetic model estimates (`estimated: true`), not empirical market measurements or forecasts. See also [PAPER-FOUNDATION-KO-OP.md](PAPER-FOUNDATION-KO-OP.md), [REAL-WORLD-APPLICATIONS.md](REAL-WORLD-APPLICATIONS.md), [BACKGROUND-SIM-BENCHMARK.md](BACKGROUND-SIM-BENCHMARK.md), and [REFERENCES.md](REFERENCES.md).
