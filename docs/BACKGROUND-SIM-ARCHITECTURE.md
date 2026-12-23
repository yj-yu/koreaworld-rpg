# 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처 / Background Citizen, City, and Nation Simulation Architecture

[한국어](#백그라운드-시민-도시-국가-시뮬레이션-아키텍처) | [English](#background-citizen-city-and-nation-simulation-architecture)

---

## 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처

KO-OP의 백그라운드 시뮬레이션 v2는 브라우저 게임 클라이언트에 어떤 연산이나 번들 부담도 주지 않고(`src/`, `index.html`, `public/economy/`, `public/social/social-model.js`, `bootJS`, `totalJS`, Draw Calls 변경 0), 서버 백그라운드에서 시민 이동, PIANO 인지 제어 및 사회 진화, 도시(서울 25개 자치구) 7대 사회문제와 파레토 정책 자문, 국가(17개 시도, 228개 시군구), 현실 격차 감사를 하나의 닫힌 루프로 돌리는 3서비스 구조입니다.

### 4계층 폐루프 구조

1. **미시 시민 이동 계층 (`research/nationsim/backbone.py`, 기본 포트 `8765`)**
   - GPU(RTX 5080 CUDA 12.8) 또는 NumPy CPU에서 200만에서 1,000만 명의 시민 일과, 통근, 통학, 여가, 이동 상태를 1인당 52바이트 구조로 시뮬레이션합니다.
   - 플레이어 접속 시 빠른 활성 틱(`0.25s`), 무접속 시 유휴 틱(`2.0s` 또는 `5.0s`)으로 자동 전환되며, `DaySchedule`을 통해 전국 및 시도별 날씨와 이벤트 충격을 즉시 반영합니다.
2. **미시 시민 심리, PIANO 인지 제어 및 사회 진화 계층 (`research/seoulsim/society/mind-service.mjs`, `cognitive-controller.mjs`, `reflection-tree.mjs`, `social-loop.mjs`, `simile-grounding.mjs`, 기본 포트 `8787`)**
   - `public/npc/psyche.js`와 `public/data/npc/psyche.json`을 재사용해 각 시민의 Big-5 성향, 생활만족도, 외로움, 스트레스, 정(jeong), 눈치(nunchi), 일일 기분 상태를 계산합니다.
   - Project Sid / PIANO(Altera 2024, arXiv:2411.00114)에서 영감을 받은 4개 병렬 인지 모듈(`cognitive-controller.mjs`: 목표/욕구 중재, 6종 시민 역할과 5종 시민 규범 창발 및 5개 층위 전파, 고정 인구통계 시간대를 해치지 않는 동적 일과 재계획, 인지 병목 단일 초점 선택)이 승격된 시민마다 실행되며, `GET /cognition`(`?id=<id>` 또는 집계)과 `GET /api/cognition`으로 노출되고 `GET /sentiment`에 `cognition` 요약을 담아 상위 계층으로 전달합니다.
   - 백그라운드 사회 라운드(`POST /social-tick`)에서 같은 지역과 인맥을 중심으로 시민 간 만남이 일어나며, Deffuant 제한 신뢰 모형으로 정책 여론이 수렴하고 독립 연쇄 방식으로 주요 뉴스가 구전 전파됩니다.
   - `POST /world-brief`로 거시 경제와 기상 특보, 정책 뉴스를 받아 시민의 기억, 기분, 동적 일정 재계획, 대화 응답에 반영하고, `GET /sentiment`로 집계된 시민 심리와 시민 규범 지표를 상위 계층에 되돌려 줍니다.
3. **중시 도시 + 거시 국가, 7대 사회문제 및 파레토 정책 자문 계층 (`research/seoulsim/macro-service.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `experiment-runner.mjs`, `policy-advisor.mjs`, 기본 포트 `8788`)**
   - 기존의 검증된 순수 엔진(`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `public/social/social-model.js`, `research/seoulsim/society/diffusion.mjs`)을 읽기 전용으로 재사용해 서울 25개 자치구와 전국 17개 시도, 228개 시군구의 물가, 기준금리, 고용, 임대료, 상가 공실, 공공서비스 혼잡도, 만족도, 지지율, 여론, 인구 및 소멸위험, 서울 7대 사회문제를 연속 계산합니다.
   - `POST /micro`로 미시 활동 분포, 혼잡도, 시민 심리 및 PIANO `cognition` 규범 지표를 받아 경제 충격항과 서울 7대 사회문제 엔진에 제한적으로 피드백하고, 게임 일수가 7일 단위를 넘으면 주간 틱을 자동 진행합니다.
   - `POST /policy`로 서울, 국가, 거시경제 정책 레버를 실시간 조정하고, `POST /shock`로 기상 특보(`weather`), 폭염(`heatwave`), 지역 축제(`festival`), 대중교통 파업(`transit_strike`), 물가 충격(`inflation_shock`), 재정 부양(`fiscal_stimulus`)을 주입합니다.
   - `GET /social-problems`와 `POST /policy-advise`를 통해 7대 사회문제 실시간 스냅샷과 다목적 파레토 반사실 정책 탐색 결과를 제공합니다.
   - `GET /directives`로 `DaySchedule` 오버라이드와 `mind-service`용 `worldBrief`를 발행하고, `GET /news`로 한국어와 영어 속보 피드를 제공합니다.
4. **현실 격차 감사 및 폐루프 커플러 (`research/nationsim/sim_audit.py`, `research/nationsim/kr_calibrator.py`, `research/nationsim/macro_bridge.py`)**
   - `MacroCoupler`가 백본의 네트워크 스레드풀에서 비동기로 `backbone <-> macro-service <-> mind-service`를 주기적으로 동기화하므로, GPU 시뮬레이션 틱 루프는 네트워크 I/O 때문에 멈추지 않습니다.
   - `RealityAuditor`는 실시간 시뮬레이션 결과를 저장소의 정적 공공 통계(서울 25개 구 시간대별 생활인구 `living-pop-gu-2025.json`, KOSIS 17개 시도 인구 `kosis_calib.json`, 한국은행 물가 목표 2.0%, 실업률, KOSIS 외로움과 KDCA 스트레스, Son et al. 2025 접촉 수, 228개 시군구 소멸위험, 서울 7대 사회문제 기준치)와 대조해 `GET /api/audit`으로 `ok`, `drift`, `alert` 상태와 우선순위별 현실 격차 목록을 보고합니다.

### 데이터 흐름

```
[backbone.py :8765]  --POST /micro (활동, 혼잡도, 시민 심리, PIANO cognition)-->  [macro-service.mjs :8788]
        ^                                                                                  |
        | <-- GET /state, /directives, /news, /social-problems, POST /policy-advise -------+
        |
        +--- POST /world-brief, POST /social-tick ---> [mind-service.mjs :8787]
        ^                                                      |
        +------ GET /sentiment, GET /cognition (역할, 규범) ---+
        |
        +--- RealityAuditor (실측 공공 통계 vs 모형 추정) ---> GET /api/audit, /api/cognition,
                                                              /api/social-problems, POST /api/policy/advise,
                                                              /api/context, /api/oracle
```

### 원자적 상태 저장과 복구

세 서비스 모두 임시 파일 작성 후 원자적 교체(`os.replace` 또는 `fs.renameSync`) 방식으로 체크포인트를 남깁니다.

- `backbone-state.json`: 시계, 틱 수, 활동 분포, 밀집 타일, 거시 요약(인구 및 사회문제 포함), 감사 요약
- `macro-state.json`: 주차, 게임 일수, 서울 및 전국 경제 상태, `demographyState`(228개 시군구), `socialProblemsState`(서울 25개 구 7대 사회문제), 정책, 진행 중 충격, 뉴스, 여론 코호트, 칼만 보정 원장
- `minds-cold.jsonl`: 시민별 기억, 계층적 회고 트리(`rt`), 기분, 심리 상태, 인맥(최대 16명), 의견, 인지 뉴스, 생애사 접지, 그리고 PIANO 인지 요약 `cog`(`role`, `norms`, `activeGoal`, `replanCount`, `lastPlanSummary`, `appliedTriggers`; 전체 `dailyPlan`은 제외해 경량 유지, 기존 레거시 체크포인트 하위 호환)

### 최신 연구 반영 및 검증 체계

1. **생애사 인터뷰 기반 시민 접지와 3인 전문가 회고 (`research/seoulsim/society/simile-grounding.mjs`)**
   - Park, Zou, Shaw, Hill, Cai, Morris, Willer, Percy Liang, Bernstein (2024/2025, *Generative Agent Simulations of 1,000 People*, Simile)의 방법론을 실시간 백그라운드 서비스에 적용했습니다.
   - 얇은 인구통계 프롬프트 대신 10개 문항의 한국어 생애사 인터뷰와 심리학자, 경제학자, 사회학자 3인의 전문가 회고, 생애 핵심 기억을 시민 승격 시 연결합니다. 실제 동의된 인터뷰 전사본도 `opts.transcripts[id]`로 바로 주입할 수 있습니다.
   - `POST /api/panel`과 `GET /api/panel`에서 KOSIS 성인 연령 사후 층화 가중을 적용한 시민 패널 설문과 행동경제학 미니게임(독재자 게임 나눔 비율, 공공재 기여, 최후통첩 최소 수락선)을 실행합니다.
2. **주제별 분산 축소(Variance Compression) 방지 및 다양성 감사 (`simile-grounding.mjs`, `sim_audit.py`)**
   - LLM 및 규칙 기반 시뮬레이션이 평균값으로 과도하게 수렴하는 문제(Bisbee et al. 2024, Santurkar et al. 2023)를 감시하기 위해 `RealityAuditor`가 패널 설문의 표준편차 비율(`sdRatioVsRef`), 최소 주제 표준편차(`minOpinionSd`), 리커트 엔트로피, 재검사 일관성(`testRetestConsistency`)을 매 주기 점검합니다.
   - 전체 하한(`varianceFloor`)뿐 아니라 개별 주제의 표준편차가 `opinionTopicFloor`(기본 `0.18`) 아래로 내려가면 `restoreTopicDispersion`이 평균을 보존하는 2단계 복원(상한 배율 조정 + 영평균 인구통계 사전분포 혼합 + `[-1, 1]` 반복 사영)을 적용해 단일 주제 분산 붕괴를 해소하고, 보정 원격측정(`lastAntiCollapse`)에 투명하게 기록합니다.
3. **PIANO 영감 병렬 인지 제어기 및 동적 일과 재계획 (`research/seoulsim/society/cognitive-controller.mjs`, `GET /cognition`, `GET /api/cognition`)**
   - Altera (2024, Project Sid / PIANO)의 병렬 모듈 구조를 규칙 기반 기본값(추가 LLM 비용 0)과 선택적 `PooledBrain` LLM 훅(`cognition_plan`, `cognition_focus`)으로 구현했습니다.
   - 목표 중재(`income_security`, `rest_recovery`, `social_belonging`, `civic_engagement`, `routine_stability`), 6종 시민 역할(`neighbor_helper`, `merchant_advocate`, `commuter_voice`, `youth_planner`, `senior_care_ally`, `quiet_observer`)과 5종 시민 규범(`mutual_aid`, `senior_check_in`, `heat_safety`, `transit_etiquette`, `shop_solidarity`)의 5개 층위 전파, 폭염, 대중교통 파업, 기상 특보 및 고중요도 L1/L2 회고에 반응하는 동적 재계획(고정 근로/통학 시간대 무변경), 인지 병목 단일 초점 선택을 수행합니다.
4. **매 주기 한국 공공 통계 칼만 이득 보정 및 무중단 핫 리로드 (`kr-calibration-anchors.json`, `korean-calibrator.mjs`, `kr_calibrator.py`, `scripts/refresh-kr-stats-anchors.mjs`)**
   - 한국은행, 통계청, KOSIS, 질병관리청, 서울 생활인구(`OA-15439`), 한국 접촉 조사(Son et al. 2025, 일평균 4.81명) 실측 기준표(`measured: true`)를 사용해 제한된 칼만 이득 `K`(기본 `0.25`)으로 오차 수정 보정을 수행합니다. 충격이나 정책 실험 중에는 이득을 자동 감쇠하고 `GET /api/calibration` 원장에 기록합니다.
   - `npm run anchors:check` (오프라인 검증), `npm run anchors:refresh` (선택적 HTTPS 갱신, 비밀키 무노출), `POST /anchors/reload` 및 `POST /api/calibration/reload` (무중단 핫 리로드)를 지원합니다.
5. **계층적 회고 트리(L0 -> L1 -> L2)와 24/7 상한 기억 압축 (`research/seoulsim/society/reflection-tree.mjs`, `GET /reflections`, `POST /reflect`, `GET /api/reflections`)**
   - Park et al. (2023/2024)의 3단계 계층 회고 구조(L0 관찰 -> L1 1차 회고 -> L2 생애 주제 신념, 근거 ID 연결)와 시민당 `maxMemories`(기본 `96`) 상한 기억 압축을 구현해 24/7 장기 실행 시 메모리 폭주를 방지합니다.
6. **반사실적 A/B 정책 실험실 (`research/seoulsim/experiment-runner.mjs`, `POST /experiment`, `POST /api/experiment`, WS `{"experiment": ...}`)**
   - 실행 중인 `MacroEngine`의 `exportCheckpoint()` 스냅샷에서 두 개의 결정론적 쌍둥이(`control`, `treatment`)를 복제해 라이브 세계를 변경하지 않고(`liveMutated: false`) 동일 난수 스트림(`matchedRng: true`, 기본 `calibrationMode: 'off'`)으로 1~104주 인과 효과(ATE)를 계산합니다. 서울 25구, 전국 17시도, 인구 집단, 228개 시군구 소멸위험(`ate.demography`), 서울 7대 사회문제(`ate.socialProblems`), 업종별 궤적을 반환합니다.
7. **Son et al. (2025) 5개 층위 한국 사회 접촉 추적 및 보정 (`social-loop.mjs`, `simile-grounding.mjs`, `sim_audit.py`)**
   - 모든 사회 만남을 `household`, `work`, `school`, `community`, `transit` 5개 층위로 분류하고, 일평균 `4.81명/일`(`measured: true`)과 SeoulSim 5개 층위 분할(`measured: false`)을 엄격히 구분해 보정 및 감사합니다.
8. **실시간 17개 시도 및 228개 시군구 인구, 소멸위험 루프 (`research/seoulsim/demography-live.mjs`, `GET /demography`)**
   - 통계청 2024 출생통계(전국 TFR `0.75`, 서울 `0.58`), 행정안전부 2024-12 코호트(`20.03%`), 2026-11 228개 시군구 소멸위험 기준선(`152곳` 위험, `70곳` 고위험)을 주간 경제, 정책, 충격에 연동합니다.
9. **실시간 서울 7대 사회문제 엔진 (`research/seoulsim/social-problems-live.mjs`, `GET /social-problems`, `GET /api/social-problems`)**
   - `public/data/social/seoul-social.json`의 서울 25개 자치구 실측, 베이크 기준선과 `public/social/social-model.js`의 Valenzuela et al. (1997) 급성심장정지 생존 모형(질병관리청/소방청 2025 생존율 `9.5%`, 목격자 CPR `33.8%` 앵커)을 7개 영역(119 심정지, 65세 이상 독거노인 폭염 쉼터, 독거노인 사회적 고립, 소아과 접근성, 국공립 어린이집 2SFCA 부족, 60분 초과 통근, 반지하 야간 침수 대피)으로 실시간 주간 시뮬레이션에 연결합니다.
   - 독거노인 고립 영역은 `AUDIT-2026-12.md` TODO #5에 따라 1주 시뮬레이션 무연결 비율(`70.43%`, `measured: false`)과 통계청 2023 사회조사 60세 이상 사회적 고립도(`40.7%`, `measured: true`)를 명시적으로 병기하고 환산 지표로 연결합니다. `RealityAuditor`의 `social_problems` 점검과 `macro-state.json`의 `socialProblemsState`에 통합됩니다.
10. **다목적 파레토 반사실 정책 자문 ("AI Governor", `research/seoulsim/policy-advisor.mjs`, `POST /policy-advise`, `POST /api/policy/advise`, `POST /api/oracle`)**
    - `experiment-runner.mjs` 위에서 동작하며 라이브 엔진을 변경하지 않고(`liveMutated: false`) 동일 CRN 시드로 5개 큐레이션 한국 정책 패키지(`balanced_region`, `cost_of_living_relief`, `care_and_resilience`, `commute_and_housing`, `fiscal_stability`)와 목적 특화 후보(`balanced`, `fertility`, `inflation`, `isolation`, `extinction_risk`, `social_resilience`)를 평가합니다.
    - 7개 목적(물가 안정, 고용, 재정 건전성, 출산율 제고, 소멸위험 방어, 사회문제 회복력, 행정 만족도)의 비지배 파레토 프런티어와 트레이드오프를 반환하며, `POST /api/oracle`의 정책, 사회문제 질의에 `[모형 추정 / 반사실 정책 비교]` 요약을 자동 보강합니다.
11. **EASE 다중 시드 메커니즘 제거 행렬 및 표본 외 보정 숙련도 벤치마크 (`scripts/bench-background-sim.mjs`, `scripts/bench-ablation-ease.mjs`, [벤치마크 보고서](research/BACKGROUND-SIM-BENCHMARK.md))**
    - `npm run bench:bg-sim`으로 24주 칼만 보정, 주제별 분산 복원, PIANO 인지 제어, 228개 시군구 소멸위험, 서울 7대 사회문제 ATE, 파레토 정책 자문 성능을 재현 측정합니다.
    - `npm run bench:ablation`으로 Sarangi et al. (2026) EASE 4요소 재현 매니페스트(`configHash`), Li & Tao (2026) 6개 실험군 x 3시드 음성 대조군 제거 행렬(`full_stack`, `no_kalman`, `no_variance_floor`, `no_contact_calib`, `no_dialogue_or_norms`, `no_reflection_tree`), 그리고 누수 없는(`forecastTwinCalibrationCycles = 0`) 4주 롤링 표본 외 보정 숙련도를 재현 검증합니다.

### 실행과 검증

```bash
# 3개 서비스 통합 원커맨드 실행 (Linux / WSL2, GPU 없으면 CPU 자동 폴백)
./scripts/run-rtx5080-server.sh

# 개별 서비스 수동 실행
npm run sim:macro -- --port 8788 --state-dir .cache/nationsim-state
npm run sim:mind -- --port 8787 --state-file .cache/nationsim-state/minds-cold.jsonl
python3 research/nationsim/backbone.py --profile rtx5080-dev --macro http://127.0.0.1:8788 --minds http://127.0.0.1:8787 --state-dir .cache/nationsim-state

# 한국 공공 통계 기준표 오프라인 검증 및 선택적 온라인 갱신
npm run anchors:check
npm run anchors:refresh -- --dry-run

# 24주 보정/정책 벤치마크 및 EASE 3시드 메커니즘 제거 + 4주 롤링 표본 외 벤치마크
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json
npm run bench:ablation -- --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json

# 백그라운드 시뮬레이션 전체 단위 + PIANO 인지 + 7대 사회문제 + 파레토 자문 + EASE 제거 + 격리 Docker + 3서비스 E2E 테스트
npm run test:bg-sim
```

### 정직한 모형 추정 고지

모든 시민 심리, PIANO 역할 및 규범, 여론, 뉴스, 거시 경제, 행정 만족도, 7대 사회문제 실시간 지표, 파레토 반사실 비교, 패널 설문, 현실 격차 감사 수치는 공공 통계로 보정된 시뮬레이션 **모형 추정치(`estimated: true`)**입니다. 감사, 보정 원장, 벤치마크 매니페스트에서는 공공 원자료(`measured: true`)와 시뮬레이션 결과(`estimated: true`)를 항상 분리해 기록합니다.

---

## Background Citizen, City, and Nation Simulation Architecture

KO-OP Background Simulation v2 runs citizen mobility, Simile interview-grounded citizen minds with PIANO concurrent cognitive control, Seoul 25-gu city macroeconomics and 7-domain live social problems, nationwide 17-sido / 228-sigungu demography and extinction-risk modeling, Pareto counterfactual policy advising, periodic Korean-statistics Kalman calibration, and live reality-gap auditing entirely on the server side with **zero browser client cost** (`src/`, `index.html`, `public/economy/`, `public/social/social-model.js`, `bootJS`, `totalJS`, and Draw Calls remain untouched).

### Four-Layer Closed-Loop Architecture

1. **Micro Citizen Mobility Layer (`research/nationsim/backbone.py`, default port `8765`)**
   - Simulates 2M to 10M citizens at 52 bytes per agent on an RTX 5080 GPU (CUDA 12.8) or NumPy CPU fallback.
   - Switches automatically between active (`0.25s`) and idle (`2.0s` or `5.0s`) ticks, and applies national or regional weather/event shocks live through `DaySchedule`.
2. **Micro Citizen Psyche, Simile Grounding, PIANO Cognitive Control, Hierarchical Reflection Trees, and Social Evolution (`research/seoulsim/society/mind-service.mjs`, `cognitive-controller.mjs`, `reflection-tree.mjs`, `social-loop.mjs`, `simile-grounding.mjs`, default port `8787`)**
   - Reuses `public/npc/psyche.js` and `public/data/npc/psyche.json` for Big-5 traits, life satisfaction, loneliness, stress, jeong, nunchi, and daily mood.
   - Applies Park, Percy Liang, Bernstein et al. (2024/2025, *Generative Agent Simulations of 1,000 People* / Simile) by attaching a 10-question Korean life-story interview, 3 domain expert reflections, and biographical anchor memories to each promoted mind (with drop-in support for consented transcripts via `opts.transcripts[id]`).
   - Implements a deterministic PIANO-inspired concurrent cognitive controller (`cognitive-controller.mjs`, following Altera 2024 Project Sid / PIANO arXiv:2411.00114) per promoted citizen with 4 modules: Goal/Need Arbitration, Social Awareness & 6 Civic Roles / 5 Civic Norms diffusing across 5-layer encounters, Dynamic Daily Re-planning (preserving fixed demographic time blocks while reacting to shocks and high-importance L1/L2 reflections), and a Cognitive Bottleneck Focus Selector (rule default at zero extra LLM cost, plus optional `PooledBrain` LLM hooks `cognition_plan` and `cognition_focus`). Exposed via `GET /cognition` (`?id=<id>` or aggregate), `GET /api/cognition` on `backbone.py`, and embedded inside `GET /sentiment` for macro feedback.
   - Implements Park et al. (2023/2024) 3-level hierarchical reflection trees (`L0` -> `L1` -> `L2`) with bounded 24/7 memory compaction (`maxMemories` default `96`), `GET /reflections`, `POST /reflect`, and `GET /api/reflections`.
   - Runs background social encounters (`POST /social-tick`) with deterministic Son et al. (2025) 5-layer Korean contact tracking (`household`, `work`, `school`, `community`, `transit`; strictly separating `measured: true` `4.81/day` from `measured: false` layer splits), KOSIS age-weighted citizen panel surveys (`POST /panel-survey`), and bounded calibration (`POST /calibrate`) including 2-tier mean-preserving per-topic dispersion recovery (`restoreTopicDispersion`, `opinionTopicFloor = 0.18`) that resolves single-topic mode collapse (`minOpinionSd >= 0.18`).
3. **Meso City + Macro Nation Layer, Live Demography, 7-Domain Live Social Problems, Counterfactual Lab, and Pareto Policy Advisor (`research/seoulsim/macro-service.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `experiment-runner.mjs`, `policy-advisor.mjs`, `korean-calibrator.mjs`, `kr-calibration-anchors.json`, default port `8788`)**
   - Reuses existing pure models (`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `public/social/social-model.js`, `research/seoulsim/society/diffusion.mjs`) to step Seoul's 25 districts and Korea's 17 provinces / 228 municipalities continuously.
   - Couples a live 17-sido / 228-sigungu demography and KEIS extinction-risk loop (`demography-live.mjs`, `GET /demography`) into weekly steps, `macro-state.json`, `/api/macro`, `/api/audit`, `/api/oracle`, and `ate.demography`.
   - Couples a live 7-domain Seoul social-problems engine (`social-problems-live.mjs`, `GET /social-problems`, `GET /api/social-problems`) anchored to `public/data/social/seoul-social.json` across 119 cardiac arrest survival (Valenzuela et al. 1997 anchored to 2025 KDCA/NFA 9.5% survival and 33.8% bystander CPR), 65+ solo-senior heatwave shelter gap, solo-senior isolation (explicitly reconciling 1-week simulated no-tie elderly rate with Statistics Korea 2023 Social Survey 40.7% age 60+ isolation per `AUDIT-2026-12.md` TODO #5), pediatric clinic access, public daycare 2SFCA gap, >60 min commute burden, and semi-basement night flash-flood evacuation, responding weekly to shocks, policies, congestion, and PIANO civic norms.
   - Performs periodic bounded Kalman-gain assimilation (`POST /calibrate`, `GET /calibration`) and zero-downtime validated anchor reloading (`POST /anchors/reload`).
   - Runs read-only counterfactual A/B policy experiments (`POST /experiment`, `POST /api/experiment`, WS `{"experiment": ...}`) with `liveMutated: false` and matched CRN seeds, returning multi-level ATEs including `ate.demography` and `ate.socialProblems`.
   - Provides a server-side multi-objective Pareto counterfactual policy optimizer (`policy-advisor.mjs`, `POST /policy-advise`, `POST /api/policy/advise`, WS `{"policy_advise": ...}`) built strictly on `experiment-runner.mjs` (`liveMutated: false`), evaluating curated + objective-targeted packages across 7 objectives (`cpiStability`, `employmentHealth`, `fiscalDiscipline`, `fertilityLift`, `extinctionDefense`, `socialResilience`, `governanceSat`), returning the non-dominated Pareto frontier with explicit trade-offs and enriching `POST /api/oracle` policy queries.
4. **Reality-Gap Auditor, Periodic Calibration Coupler, and EASE Ablation / Walk-Forward Suite (`research/nationsim/sim_audit.py`, `kr_calibrator.py`, `macro_bridge.py`, `scripts/bench-background-sim.mjs`, `scripts/bench-ablation-ease.mjs`)**
   - `MacroCoupler` synchronizes all three services off the simulation thread (`http_pool`), forwarding `cognition` from `mind-service` to `macro-service` and caching `/social-problems` and `/cognition`.
   - `RealityAuditor` compares live simulated distributions, panel diversity, 5-layer daily contacts, live demography, live 7-domain social problems (`social_problems` presence-gated checks), Seoul 25-gu living population, and KOSIS 17-sido shares against static public references (`GET /api/audit`).
   - `scripts/bench-background-sim.mjs` (`npm run bench:bg-sim`) reproduces synchronous 24-week calibration, PIANO cognition, 228-sigungu demography, 7-domain social-problem ATE, and Pareto policy advisor benchmarks.
   - `scripts/bench-ablation-ease.mjs` (`npm run bench:ablation`) implements Sarangi et al. (2026) EASE canonical reproducibility manifests (`configHash`), a 6-arm x 3-seed Li & Tao (2026) negative-control mechanism ablation matrix (`full_stack`, `no_kalman`, `no_variance_floor`, `no_contact_calib`, `no_dialogue_or_norms`, `no_reflection_tree`), and a zero-leakage (`forecastTwinCalibrationCycles = 0`) rolling 4-week walk-forward out-of-sample calibration skill evaluation; full bilingual findings are published in [docs/research/BACKGROUND-SIM-BENCHMARK.md](research/BACKGROUND-SIM-BENCHMARK.md).

### Atomic Checkpointing and Recovery

All three services persist state atomically via temp file plus atomic rename (`os.replace` / `fs.renameSync`) periodically and on graceful shutdown (`SIGINT`, `SIGTERM`, or `--stop-on-stdin-close`):

- `backbone-state.json`: authoritative clock, tick counters, activity mix, top occupied tiles, macro summary (including demography and social problems), and audit summary
- `macro-state.json`: week, game day, Seoul and national economy states, live 228-sigungu `demographyState`, live 25-gu 7-domain `socialProblemsState`, active policies, shocks, news ring buffer, opinion cohort, and calibration ledger
- `minds-cold.jsonl`: per-citizen memories, reflection trees (`rt`), mood, psyche snapshot, strongest social ties (capped at 16), topic opinions, known news, grounding references, and compact PIANO `cog` summary (`role`, `norms`, `activeGoal`, `replanCount`, `lastPlanSummary`, `appliedTriggers`; backward-compatible with legacy checkpoints)

### Running and Testing

```bash
# One-command 3-service workstation launch (auto CPU fallback if no GPU)
./scripts/run-rtx5080-server.sh

# Validate Korean public-statistics anchors offline, or test online refresh in dry-run mode
npm run anchors:check
npm run anchors:refresh -- --dry-run

# Run reproducible 24-week calibration/policy benchmark and EASE 3-seed ablation + walk-forward benchmark
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json
npm run bench:ablation -- --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json

# Run full unit + PIANO cognition + 7-domain social problems + Pareto advisor + EASE ablation + isolated Docker + 3-service E2E suite
npm run test:bg-sim
```

### Honest Model-Estimate Disclosure

All simulated mobility, citizen psychology, PIANO roles/norms/re-planning, interview grounding, opinions, panel surveys, news, economic indicators, governance scores, 7-domain social-problem trajectories, Pareto policy comparisons, and walk-forward skill metrics are **model estimates (`estimated: true`)**, not real-time censuses or real-world forecasts. Every `RealityAuditor` check, `KoreanStatsCalibrator` ledger entry, and EASE manifest keeps published public references (`measured: true`) strictly separate from live model outputs (`estimated: true`).
