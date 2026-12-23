# 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처 / Background Citizen, City, and Nation Simulation Architecture

[한국어](#백그라운드-시민-도시-국가-시뮬레이션-아키텍처) | [English](#background-citizen-city-and-nation-simulation-architecture)

---

## 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처

KO-OP의 백그라운드 시뮬레이션 v2는 브라우저 게임 클라이언트에 어떤 연산이나 번들 부담도 주지 않고(`src/`, `index.html`, `bootJS`, `totalJS`, Draw Calls 변경 0), 서버 백그라운드에서 시민, 도시(서울 25개 자치구), 국가(17개 시도, 228개 시군구), 현실 격차 감사를 하나의 닫힌 루프로 돌리는 3서비스 구조입니다.

### 4계층 폐루프 구조

1. **미시 시민 이동 계층 (`research/nationsim/backbone.py`, 기본 포트 `8765`)**
   - GPU(RTX 5080 CUDA 12.8) 또는 NumPy CPU에서 200만에서 1,000만 명의 시민 일과, 통근, 통학, 여가, 이동 상태를 1인당 52바이트 구조로 시뮬레이션합니다.
   - 플레이어 접속 시 빠른 활성 틱(`0.25s`), 무접속 시 유휴 틱(`2.0s` 또는 `5.0s`)으로 자동 전환되며, `DaySchedule`을 통해 전국 및 시도별 날씨와 이벤트 충격을 즉시 반영합니다.
2. **미시 시민 심리 및 사회 진화 계층 (`research/seoulsim/society/mind-service.mjs` + `social-loop.mjs`, 기본 포트 `8787`)**
   - `public/npc/psyche.js`와 `public/data/npc/psyche.json`을 재사용해 각 시민의 Big-5 성향, 생활만족도, 외로움, 스트레스, 정(jeong), 눈치(nunchi), 일일 기분 상태를 계산합니다.
   - 백그라운드 사회 라운드(`POST /social-tick`)에서 같은 지역과 인맥을 중심으로 시민 간 만남이 일어나며, Deffuant 제한 신뢰 모형으로 정책 여론이 수렴하고 독립 연쇄 방식으로 주요 뉴스가 구전 전파됩니다.
   - `POST /world-brief`로 거시 경제와 기상 특보, 정책 뉴스를 받아 시민의 기억, 기분, 대화 응답에 반영하고, `GET /sentiment`로 집계된 시민 심리를 상위 계층에 되돌려 줍니다.
3. **중시 도시 + 거시 국가 시뮬레이션 계층 (`research/seoulsim/macro-service.mjs`, 기본 포트 `8788`)**
   - 기존의 검증된 순수 엔진(`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `research/seoulsim/society/diffusion.mjs`)을 그대로 재사용해 서울 25개 자치구와 전국 17개 시도, 228개 시군구의 물가, 기준금리, 고용, 임대료, 상가 공실, 공공서비스 혼잡도, 만족도, 지지율, 여론을 연속 계산합니다.
   - `POST /micro`로 미시 활동 분포, 혼잡도, 시민 심리를 받아 경제 충격항에 제한적으로 피드백하고, 게임 일수가 7일 단위를 넘으면 주간 틱을 자동 진행합니다.
   - `POST /policy`로 서울, 국가, 거시경제 정책 레버를 실시간 조정하고, `POST /shock`로 기상 특보(`weather`), 폭염(`heatwave`), 지역 축제(`festival`), 대중교통 파업(`transit_strike`), 물가 충격(`inflation_shock`), 재정 부양(`fiscal_stimulus`)을 주입합니다.
   - `GET /directives`로 `DaySchedule` 오버라이드와 `mind-service`용 `worldBrief`를 발행하고, `GET /news`로 한국어와 영어 속보 피드를 제공합니다.
4. **현실 격차 감사 및 폐루프 커플러 (`research/nationsim/sim_audit.py`, `research/nationsim/macro_bridge.py`)**
   - `MacroCoupler`가 백본의 네트워크 스레드풀에서 비동기로 `backbone <-> macro-service <-> mind-service`를 주기적으로 동기화하므로, GPU 시뮬레이션 틱 루프는 네트워크 I/O 때문에 멈추지 않습니다.
   - `RealityAuditor`는 실시간 시뮬레이션 결과를 저장소의 정적 공공 통계(서울 25개 구 시간대별 생활인구 `living-pop-gu-2025.json`, KOSIS 17개 시도 인구 `kosis_calib.json`, 한국은행 물가 목표 2.0%, 실업률, KOSIS 외로움과 KDCA 스트레스 기준치)와 대조해 `GET /api/audit`으로 `ok`, `drift`, `alert` 상태와 우선순위별 현실 격차 목록을 보고합니다.

### 데이터 흐름

```
[backbone.py :8765]  --POST /micro (활동, 혼잡도, 시민 심리)-->  [macro-service.mjs :8788]
        ^                                                                  |
        | <-- GET /state, /directives, /news (DaySchedule + worldBrief) ---+
        |
        +--- POST /world-brief, POST /social-tick ---> [mind-service.mjs :8787]
        ^                                                      |
        +----------- GET /sentiment (기분, 외로움, 스트레스) ----+
        |
        +--- RealityAuditor (실측 공공 통계 vs 모형 추정) ---> GET /api/audit, /api/context, /api/oracle
```

### 원자적 상태 저장과 복구

세 서비스 모두 임시 파일 작성 후 원자적 교체(`os.replace` 또는 `fs.renameSync`) 방식으로 체크포인트를 남깁니다.

- `backbone-state.json`: 시계, 틱 수, 활동 분포, 밀집 타일, 거시 요약, 감사 요약
- `macro-state.json`: 주차, 게임 일수, 서울 및 전국 경제 상태, 정책, 진행 중 충격, 뉴스, 여론 코호트
- `minds-cold.jsonl`: 시민별 기억, 기분, 심리 상태, 인맥(최대 16명), 의견, 인지 뉴스

### 최신 연구 반영 (Simile, Percy Liang 등) 및 매 주기 한국 통계 보정

1. **생애사 인터뷰 기반 시민 접지와 3인 전문가 회고 (`research/seoulsim/society/simile-grounding.mjs`)**
   - Park, Zou, Shaw, Hill, Cai, Morris, Willer, Percy Liang, Bernstein (2024/2025, *Generative Agent Simulations of 1,000 People*, Simile)의 방법론을 실시간 백그라운드 서비스에 적용했습니다.
   - 얇은 인구통계 프롬프트 대신 10개 문항의 한국어 생애사 인터뷰(주거, 월세와 전세 부담, 통근, 가족 돌봄, 이웃 신뢰, 경제 전망 등)와 심리학자, 경제학자, 사회학자 3인의 전문가 회고, 생애 핵심 기억을 시민 승격 시 연결합니다. 실제 동의된 인터뷰 전사본도 `opts.transcripts[id]`로 바로 주입할 수 있습니다.
   - `POST /api/panel`과 `GET /api/panel`에서 KOSIS 성인 연령 사후 층화 가중을 적용한 시민 패널 설문과 행동경제학 미니게임(독재자 게임 나눔 비율, 공공재 기여, 최후통첩 최소 수락선)을 실행합니다.
2. **분산 축소(Variance Compression) 방지 및 다양성 감사 (`sim_audit.py`)**
   - LLM 및 규칙 기반 시뮬레이션이 평균값으로 과도하게 수렴하는 문제(Bisbee et al. 2024, Santurkar et al. 2023)를 감시하기 위해 `RealityAuditor`가 패널 설문의 표준편차 비율(`sdRatioVsRef`), 리커트 엔트로피, 재검사 일관성(`testRetestConsistency`)을 매 주기 점검합니다.
   - 의견 표준편차가 하한(`varianceFloor`, 기본 `0.30`) 아래로 붕괴하면 `mind-service`가 평균을 보존하는 완만한 분산 복원(`POST /calibrate`)을 적용합니다.
3. **매 주기 한국 공공 통계 칼만 이득 보정 (`kr-calibration-anchors.json`, `korean-calibrator.mjs`, `kr_calibrator.py`)**
   - 한국은행(물가 목표 2.0%, 기준금리 3.25%, 금리 파급 탄력성), 통계청(소비자물가, 기업생멸 폐업률, 합계출산율, 고령화율, 삶의 질 6.4/10), KOSIS(17개 시도 인구, 외로움 21.1%), 질병관리청(스트레스 인지율 25.9%), 서울 생활인구(`OA-15439`), 한국 접촉 조사(Son et al. 2025, 일평균 4.81명) 실측 기준표(`measured: true`)를 사용합니다.
   - 시뮬레이션 추정치(`estimated: true`)를 정적 숫자로 덮어쓰지 않고, 제한된 칼만 이득 `K`(기본 `0.25`)으로 오차 수정 보정을 수행합니다. 진행 중인 충격이나 플레이어 정책 실험이 있을 때는 이득을 자동 감쇠(`x 0.25`, `x 0.40`)해 반사실적 정책 효과를 보존하며, 모든 보정 이력은 `GET /api/calibration` 원장(Calibration Ledger)에 투명하게 남깁니다.
4. **공공 통계 기준표 검증, 갱신 및 무중단 핫 리로드 (`scripts/refresh-kr-stats-anchors.mjs`, `POST /anchors/reload`, `POST /api/calibration/reload`)**
   - `npm run anchors:check` (`--check`)는 오프라인에서 `kr-calibration-anchors.json`의 스키마, 유한 범위, 성인 연령 비중 합계, 출처 메타데이터(`agency`, `period`, `reference`, `measured`), 참조 데이터 파일, 금지 문장부호를 검증합니다.
   - `npm run anchors:refresh` (`--fetch`)는 환경 변수 `$SEOUL_OPEN_API_KEY` (`openapi.seoul.go.kr`, 서울 생활인구 `SPOP_LOCAL_RESD_JACHI` 및 버스 승하차 `CardBusTimeNew`)와 `$DATA_GO_KR_API_KEY` (`apis.data.go.kr`, 소상공인 상가 정보 `storeListInDong`)로 실측 스냅샷을 조회하며, HTTPS 고정 호스트, `redirect: 'error'`, 이상치 급변 차단, 임시 파일 검증 후 원자적 교체(`fs.renameSync`)를 적용합니다. 요청 URL, API 키, 원시 오류 본문은 어떤 로그에도 출력하지 않습니다.
   - 실행 중인 서비스는 `POST /anchors/reload` (`macro-service.mjs`, 토큰 보호, 요청 본문의 임의 경로 무시)와 `POST /api/calibration/reload` (`backbone.py`, `KoreanStatsCalibrator`와 `RealityAuditor`를 락 아래에서 원자적 교체 후 `macro-service`로 전달, `macro-service` 오프라인 시 HTTP 200 `degraded: true`로 안전 저하)를 통해 재시작 없이 최신 실측 기준표를 반영합니다.
5. **계층적 회고 트리(L0 -> L1 -> L2)와 24/7 상한 기억 압축 (`research/seoulsim/society/reflection-tree.mjs`, `GET /reflections`, `POST /reflect`, `GET /api/reflections`)**
   - Park et al. (2023/2024)의 계층적 회고 구조를 적용해 L0 관찰 기억(`MemoryStream`, 단조 증가 `nextId`)에서 L1 1차 회고(`reflection`, 유효한 L0 `evidenceIds` 연결), L2 생애 주제 신념(`reflection_l2`, 유효한 L1 `evidenceNodeIds` 및 `evidenceIds` 연결, 5개 주제 `social`, `work_economy`, `housing_place`, `wellbeing`, `civic_trust`)으로 단계적 추상화를 수행합니다.
   - 24시간 서버 장기 실행 시 메모리 폭주를 막기 위해 `compactMemoryStream`이 시민당 기억 수를 `maxMemories`(기본 `96`) 이내로 유지하면서 Simile 생애사 핵심 기억(`bio`), L2 신념, 상위 L1 회고, 고중요도 기억을 우선 보호하고 퇴출된 L0 근거는 `archivedEvidenceCount`로 추적합니다. `minds-cold.jsonl` 체크포인트와 기존 5-튜플 포맷을 모두 하위 호환합니다.
6. **반사실적 A/B 정책 실험실 (`research/seoulsim/experiment-runner.mjs`, `POST /experiment`, `POST /api/experiment`, WS `{"experiment": ...}`)**
   - 실행 중인 `MacroEngine`의 `exportCheckpoint()` 스냅샷에서 정적 데이터셋을 공유하는 두 개의 결정론적 쌍둥이(`control`, `treatment`)를 복제해 라이브 세계를 전혀 변경하지 않고(`liveMutated: false`) 1주에서 104주까지 동일 난수 스트림(해시 기반 Common Random Numbers, `matchedRng: true`)으로 나란히 시뮬레이션합니다.
   - 기본 `calibrationMode: 'off'`로 순수 인과 효과(ATE = 처치 - 대조)를 계산하며, 서울 25개 자치구, 전국 17개 시도, 서울 7개 인구 집단, 수도권 대 비수도권, 228개 시군구 도시 대 농촌, 지역 인구 및 소멸위험(`ate.demography`), 직군별 여론, 16개 업종, 주차별 궤적과 `estimated: true` 모형 추정 고지를 함께 반환합니다.
7. **Son et al. (2025) 5개 층위 한국 사회 접촉 추적 및 보정 (`social-loop.mjs`, `simile-grounding.mjs`, `mind-service.mjs`, `sim_audit.py`)**
   - 모든 사회 만남 쌍을 `household`, `work`, `school`, `community`, `transit` 5개 층위로 결정론적 분류하고, 시민 가구원수, 고용, 통근시간, 재택근무(`seoul.wfh`), 대중교통 파업(`transit_strike`)과 기상 특보에 반응하는 1인당 일일 접촉 추정치(`estimateDailyContacts`)를 계산합니다.
   - 전체 일평균 `4.81명/일`은 Son et al. (2025, BMC Infectious Diseases 25) 실측치(`measured: true`)로, 5개 층위 분할(`1.72, 1.50, 0.71, 1.08, 0.15`)은 SeoulSim 보정 기준선(`measured: false`)으로 엄격히 구분하며, `POST /calibrate`의 상한 보정(`contactScale`, `contactLayerScales`)과 `RealityAuditor` 점검(`social_daily_contacts_total`, `social_contacts_5layer_balance`)으로 감시합니다.
8. **실시간 17개 시도 및 228개 시군구 인구, 소멸위험 루프 (`research/seoulsim/demography-live.mjs`, `GET /demography`, `/api/macro`, `/api/audit`, `/api/oracle`)**
   - 통계청 2024년 출생통계(전국 TFR `0.75`, 서울 `0.58`), 행정안전부 2024-12 코호트(`65세 이상 20.03%`), 2026-11 228개 시군구 주민등록 및 한국고용정보원 소멸위험지수(`public/data/social/korea-social.json`, 소멸위험 `152곳`, 고위험 `70곳`)를 초기 실측 기준선으로 불러와 매주 국가 균형발전 정책(`balance`, `local`, `soc`, `health`), 서울 주거 및 재택 정책, 시도별 고용과 물가 변화에 연동합니다.
   - `GET /demography`와 `/api/macro`의 `state.demography`, `macro-state.json` 체크포인트, `RealityAuditor`(`macro_demography_seoul_tfr`, `macro_demography_extinction_risk`), `/api/oracle`의 `[모형 추정]` 진단에 일관되게 노출됩니다.
9. **다주차 보정 벤치마크 (`scripts/bench-background-sim.mjs`, [벤치마크 보고서](research/BACKGROUND-SIM-BENCHMARK.md))**
   - 동일 드리프트 초기 상태에서 무보정 대비 칼만 이득 보정과 지역 균형 정책 반사실 실험의 오차 감소율, 5개 층위 접촉 수렴, 228개 시군구 소멸위험 변화, 틱 지연 시간, 메모리 사용량을 `npm run bench:bg-sim`으로 재현 측정합니다.

### 실행과 검증

```bash
# 3개 서비스 통합 원커맨드 실행 (Linux / WSL2, GPU 없으면 CPU 자동 폴백)
./scripts/run-rtx5080-server.sh

# 개별 서비스 수동 실행
npm run sim:macro -- --port 8788 --state-dir .cache/nationsim-state
npm run sim:mind -- --port 8787 --state-file .cache/nationsim-state/minds-cold.jsonl
python3 research/nationsim/backbone.py --profile rtx5080-dev --macro http://127.0.0.1:8788 --minds http://127.0.0.1:8787 --state-dir .cache/nationsim-state

# 한국 공공 통계 기준표 오프라인 검증 및 선택적 온라인 갱신 + 핫 리로드
npm run anchors:check
npm run anchors:refresh -- --dry-run

# 24주 다주차 보정 및 정책 반사실 벤치마크 실행
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json

# 백그라운드 시뮬레이션 전체 단위 + Simile 접지 + 한국 통계 보정 + 3서비스 E2E 테스트
npm run test:bg-sim
```

### 정직한 모형 추정 고지

모든 시민 심리, 여론, 뉴스, 거시 경제, 행정 만족도, 패널 설문, 현실 격차 감사 수치는 공공 통계로 보정된 시뮬레이션 **모형 추정치(`estimated: true`)**입니다. 감사와 보정 원장에서는 공공 원자료(`measured`)와 시뮬레이션 결과(`estimated`)를 항상 분리해 기록합니다.

---

## Background Citizen, City, and Nation Simulation Architecture

KO-OP Background Simulation v2 runs citizen mobility, Simile interview-grounded citizen minds and social evolution, Seoul 25-gu city macroeconomics and governance, nationwide 17-sido / 228-sigungu simulation, periodic Korean-statistics Kalman calibration, and live reality-gap auditing entirely on the server side with **zero browser client cost** (`src/`, `index.html`, `bootJS`, `totalJS`, and Draw Calls remain untouched).

### Four-Layer Closed-Loop Architecture

1. **Micro Citizen Mobility Layer (`research/nationsim/backbone.py`, default port `8765`)**
   - Simulates 2M to 10M citizens at 52 bytes per agent on an RTX 5080 GPU (CUDA 12.8) or NumPy CPU fallback.
   - Switches automatically between active (`0.25s`) and idle (`2.0s` or `5.0s`) ticks, and applies national or regional weather/event shocks live through `DaySchedule`.
2. **Micro Citizen Psyche, Simile Grounding, Hierarchical Reflection Trees, and Social Evolution (`research/seoulsim/society/mind-service.mjs`, `reflection-tree.mjs`, `social-loop.mjs`, `simile-grounding.mjs`, default port `8787`)**
   - Reuses `public/npc/psyche.js` and `public/data/npc/psyche.json` for Big-5 traits, life satisfaction, loneliness, stress, jeong, nunchi, and daily mood.
   - Applies Park, Percy Liang, Bernstein et al. (2024/2025, *Generative Agent Simulations of 1,000 People* / Simile) by attaching a 10-question Korean life-story interview, 3 domain expert reflections (psychologist, economist, sociologist), and biographical anchor memories to each promoted mind (with drop-in support for consented transcripts via `opts.transcripts[id]`).
   - Implements Park et al. (2023/2024) 3-level hierarchical reflection trees (`L0` observations with monotonic `nextId` -> `L1` reflections with validated L0 `evidenceIds` -> `L2` life-theme beliefs across `social`, `work_economy`, `housing_place`, `wellbeing`, and `civic_trust` citing L1 `evidenceNodeIds` and `evidenceIds`), plus bounded 24/7 memory compaction (`maxMemories` default `96`) that always protects Simile `bio` anchors and L2 beliefs, tracks `archivedEvidenceCount`, persists in `minds-cold.jsonl` with backward compatibility for legacy 5-tuple checkpoints, and exposes `GET /reflections?id=<id>`, `POST /reflect`, and `GET /api/reflections?id=<id>`.
   - Runs background social encounters (`POST /social-tick`) with deterministic Son et al. (2025) 5-layer Korean contact classification and daily contact estimation (`household`, `work`, `school`, `community`, `transit`; responsive to `seoul.wfh`, `transit_strike`, and weather, strictly separating the `measured: true` `4.81/day` total from the `measured: false` `[1.72, 1.50, 0.71, 1.08, 0.15]` calibrated layer baseline), KOSIS age-weighted citizen panel surveys with behavioral economics games and variance-compression diagnostics (`POST /panel-survey`), macro world-brief ingestion (`POST /world-brief`), and bounded population + contact calibration plus anti-mode-collapse dispersion recovery (`POST /calibrate`).
3. **Meso City + Macro Nation Layer, Live Demography/Extinction-Risk Loop, and Counterfactual A/B Policy Lab (`research/seoulsim/macro-service.mjs`, `demography-live.mjs`, `experiment-runner.mjs`, `korean-calibrator.mjs`, `kr-calibration-anchors.json`, default port `8788`)**
   - Reuses existing pure models (`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `research/seoulsim/society/diffusion.mjs`) to step Seoul's 25 districts and Korea's 17 provinces / 228 municipalities continuously.
   - Couples a live 17-sido / 228-sigungu demography and KEIS extinction-risk loop (`demography-live.mjs`, anchored to Statistics Korea 2024 TFR `0.75` / Seoul `0.58`, MOIS 2024-12 `20.03%` age 65+ cohort, and MOIS/KEIS 2026-11 `152` at-risk / `70` high-risk out of `228` sigungu) into weekly steps, `macro-state.json` checkpoints, `GET /demography`, `/api/macro`, `/api/audit`, `/api/oracle`, and counterfactual `ate.demography`.
   - Performs periodic bounded Kalman-gain assimilation (`POST /calibrate`, `GET /calibration`) against measured Korean economic benchmarks (Bank of Korea, Statistics Korea) with automatic gain dampening during active shocks or policy experiments.
   - Supports zero-downtime validated anchor reloading via `POST /anchors/reload` (token-protected, ignores arbitrary paths in request bodies, preserves prior in-memory anchors on validation failure).
   - Runs read-only counterfactual A/B policy experiments (`POST /experiment`, `POST /api/experiment`, WS `{"experiment": ...}`) by forking two deterministic twin `MacroEngine` instances from `exportCheckpoint()` with shared read-only static datasets, zero live mutation (`liveMutated: false`), stripped `autoStep`, default `calibrationMode: 'off'`, matched hash-CRN random streams (`matchedRng: true`), and 1 to 104 week horizons, returning multi-level causal ATE (`treatment - control`) across Seoul 25 gu, Korea 17 sido, 7 Seoul demographic groups, Capital vs Non-Capital, 228-sigungu Urban vs Rural, live demography/extinction risk (`ate.demography`), opinion roles, 16 industry sectors, and weekly trajectories with explicit `estimated: true` model-estimate disclosure.
4. **Reality-Gap Auditor, Periodic Calibration Coupler, and Benchmark Suite (`research/nationsim/sim_audit.py`, `kr_calibrator.py`, `macro_bridge.py`, `scripts/bench-background-sim.mjs`)**
   - `MacroCoupler` synchronizes all three services off the simulation thread (`http_pool`), so GPU ticks never stall on network I/O.
   - `RealityAuditor` compares live simulated distributions, panel diversity (`sdRatioVsRef`, `testRetestConsistency`, KOSIS loneliness/life-sat), presence-gated 5-layer daily contacts (`social_daily_contacts_total`, `social_contacts_5layer_balance`), live demography (`macro_demography_seoul_tfr`, `macro_demography_extinction_risk`), Seoul 25-gu living population, and KOSIS 17-sido shares against static public references (`GET /api/audit`).
   - `KoreanStatsCalibrator` orchestrates periodic calibration cycles (`GET /api/calibration`, `POST /api/calibration/run`) and maintains a transparent Calibration Ledger separating `measured` Korean statistics from `estimated` model states.
   - `scripts/refresh-kr-stats-anchors.mjs` validates (`--check`) and optionally fetches (`--fetch`) measured public snapshots over HTTPS from `openapi.seoul.go.kr` (`$SEOUL_OPEN_API_KEY`) and `apis.data.go.kr` (`$DATA_GO_KR_API_KEY`) with `redirect: 'error'`, schema/range/outlier guardrails, atomic file writes, provenance logging, and strict zero-secret/URL logging. `POST /api/calibration/reload` on `backbone.py` reloads `KoreanStatsCalibrator` and `RealityAuditor` atomically under lock and forwards the reload to `macro-service` (degrading cleanly with HTTP 200 and `degraded: true` when `macro-service` is offline).
   - `scripts/bench-background-sim.mjs` reproduces multi-week uncalibrated vs Kalman-calibrated drift reduction, 5-layer contact convergence, balanced regional policy extinction-risk counterfactuals, tick latency, and memory footprint; full bilingual findings are published in [docs/research/BACKGROUND-SIM-BENCHMARK.md](research/BACKGROUND-SIM-BENCHMARK.md).

### Atomic Checkpointing and Recovery

All three services persist state atomically via temp file plus atomic rename (`os.replace` / `fs.renameSync`) periodically and on graceful shutdown (`SIGINT`, `SIGTERM`, or `--stop-on-stdin-close`):

- `backbone-state.json`: authoritative clock, tick counters, activity mix, top occupied tiles, macro summary (including demography), and audit summary
- `macro-state.json`: week, game day, Seoul and national economy states, live 228-sigungu `demographyState`, active policies, shocks, news ring buffer, opinion cohort, and calibration ledger
- `minds-cold.jsonl`: per-citizen memories, reflection trees, mood, psyche snapshot, strongest social ties (capped at 16), topic opinions, known news, and grounding references

### Running and Testing

```bash
# One-command 3-service workstation launch (auto CPU fallback if no GPU)
./scripts/run-rtx5080-server.sh

# Validate Korean public-statistics anchors offline, or test online refresh in dry-run mode
npm run anchors:check
npm run anchors:refresh -- --dry-run

# Run reproducible 24-week calibration and regional-policy benchmark
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json

# Run full unit + Simile grounding + Korean calibration + anchor refresh + Wave 3 + live 3-service E2E test suite
npm run test:bg-sim
```

### Honest Model-Estimate Disclosure

All simulated mobility, citizen psychology, interview grounding, opinions, panel surveys, news, economic indicators, and governance scores are **model estimates (`estimated: true`)**, not real-time censuses or forecasts. Every `RealityAuditor` check and `KoreanStatsCalibrator` ledger entry keeps static public references (`measured`) strictly separate from live model outputs (`estimated`).
