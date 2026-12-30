# 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처 / Background Citizen, City, and Nation Simulation Architecture

[한국어](#백그라운드-시민-도시-국가-시뮬레이션-아키텍처) | [English](#background-citizen-city-and-nation-simulation-architecture)

---

## 백그라운드 시민, 도시, 국가 시뮬레이션 아키텍처

KO-OP의 백그라운드 시뮬레이션 v2는 브라우저 게임 클라이언트에 어떤 연산이나 번들 부담도 주지 않고(`src/`, `index.html`, `public/economy/`, `public/social/social-model.js`, `bootJS`, `totalJS`, Draw Calls 변경 0), 서버 백그라운드에서 시민 이동, PIANO 인지 제어 및 사회 진화, 도시(서울 25개 자치구) 7대 사회문제와 파레토 정책 자문, 국가(17개 시도, 228개 시군구), 현실 격차 감사를 하나의 닫힌 루프로 돌리는 3서비스 구조입니다.

### 4계층 폐루프 구조

[공용 월드 설계와 실행](SHARED-WORLD.md#한국어)에서 서버가 실행된 시간만 계산하는 모드와 기기별 생활 관측의 반영 경로를 확인할 수 있다.

1. **미시 시민 이동 계층 (`research/nationsim/backbone.py`, 기본 포트 `8765`)**
   - GPU(RTX 5080 CUDA 12.8) 또는 NumPy CPU에서 200만에서 1,000만 명의 시민 일과, 통근, 통학, 여가, 이동 상태를 1인당 52바이트 구조로 시뮬레이션합니다.
   - 플레이어 접속 시 빠른 활성 틱(`0.25s`), 무접속 시 유휴 틱(`2.0s` 또는 `5.0s`)으로 자동 전환되며, `DaySchedule`을 통해 전국 및 시도별 날씨와 이벤트 충격을 즉시 반영합니다.
2. **미시 시민 심리, PIANO 인지 제어 및 사회 진화 계층 (`research/seoulsim/society/mind-service.mjs`, `cognitive-controller.mjs`, `reflection-tree.mjs`, `social-loop.mjs`, `simile-grounding.mjs`, 기본 포트 `8787`)**
   - `public/npc/psyche.js`와 `public/data/npc/psyche.json`을 재사용해 각 시민의 Big-5 성향, 생활만족도, 외로움, 스트레스, 정(jeong), 눈치(nunchi), 일일 기분 상태를 계산합니다.
   - Project Sid / PIANO(Altera 2024, arXiv:2411.00114)에서 영감을 받은 4개 병렬 인지 모듈(`cognitive-controller.mjs`: 목표/욕구 중재, 6종 시민 역할과 5종 시민 규범 창발 및 5개 층위 전파, 고정 인구통계 시간대를 해치지 않는 동적 일과 재계획, 인지 병목 단일 초점 선택)이 승격된 시민마다 실행되며, `GET /cognition`(`?id=<id>` 또는 집계)과 `GET /api/cognition`으로 노출되고 `GET /sentiment`에 `cognition` 요약을 담아 상위 계층으로 전달합니다.
   - 백그라운드 사회 라운드(`POST /social-tick`)에서 같은 지역과 인맥을 중심으로 시민 간 만남이 일어나며, Deffuant 제한 신뢰 모형으로 정책 여론이 수렴하고 독립 연쇄 방식으로 주요 뉴스가 구전 전파됩니다.
   - `POST /world-brief`로 거시 경제, 기상 특보, 초미세먼지 대기질(`weather_dust` 야외활동 조절 트리거), 정책 뉴스를 받아 시민의 기억, 기분, 동적 일정 재계획, 대화 응답에 반영하고, `GET /sentiment`로 집계된 시민 심리와 시민 규범 지표를 상위 계층에 되돌려 줍니다.
3. **중시 도시 + 거시 국가, 다갈래 실시간 위성 엔진 및 파레토 정책 자문 계층 (`research/seoulsim/macro-service.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `epidemiology-live.mjs`, `climate-energy-live.mjs`, `housing-credit-live.mjs`, `transit-logistics-live.mjs`, `experiment-runner.mjs`, `policy-advisor.mjs`, 기본 포트 `8788`)**
   - 기존의 검증된 순수 엔진(`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `public/social/social-model.js`, `public/lib/tenure.js`, `research/seoulsim/society/diffusion.mjs`)과 정적 데이터(`public/data/seoul-metro-hours.json`, `public/data/port-freight.json`, `research/nationsim/data/regional_rail.json`)를 읽기 전용으로 재사용해 서울 25개 자치구와 전국 17개 시도, 228개 시군구의 경제, 행정, 인구 및 소멸위험, 서울 7대 사회문제, 5층위 SEIR-V 역학, 도시열섬과 PM2.5 및 전력망 예비율, 전월세 분화와 가계 DSR, 대중교통 혼잡도와 국가 물류 회복력을 연속 계산합니다.
   - `POST /micro`로 미시 활동 분포, 혼잡도, 시민 심리 및 PIANO `cognition` 규범 지표를 받아 경제 충격항, 7대 사회문제, 역학 엔진에 제한적으로 피드백하고, 게임 일수가 7일 단위를 넘으면 주간 틱을 자동 진행합니다.
   - `POST /policy`로 서울, 국가, 거시경제 정책 레버를 실시간 조정하고, `POST /shock`로 10종 충격(`weather`, `heatwave`, `festival`, `transit_strike`, `inflation_shock`, `fiscal_stimulus`, `influenza_surge`, `fine_dust`, `cold_wave`, `port_disruption`)을 주입합니다.
   - `GET /social-problems`, `GET /epidemiology`, `GET /climate-energy`, `GET /housing-credit`, `GET /transit-logistics`와 `POST /policy-advise`(7개 목적, 8차원 파레토 프런티어)를 통해 다갈래 실시간 스냅샷과 반사실 정책 비교를 제공합니다.
   - `GET /directives`로 `DaySchedule` 오버라이드와 `mind-service`용 `worldBrief`(PM2.5 `weather_dust` 조절, 전월세/DSR, 교통/물류 요약 포함)를 발행하고, `GET /news`로 한국어와 영어 속보 피드를 제공합니다.
4. **현실 격차 감사 및 폐루프 커플러 (`research/nationsim/sim_audit.py`, `research/nationsim/kr_calibrator.py`, `research/nationsim/macro_bridge.py`, `scripts/bench-multibranch.mjs`)**
   - `MacroCoupler`가 백본의 네트워크 스레드풀에서 비동기로 `backbone <-> macro-service <-> mind-service`를 주기적으로 동기화하므로, GPU 시뮬레이션 틱 루프는 네트워크 I/O 때문에 멈추지 않습니다.
   - `RealityAuditor`는 실시간 시뮬레이션 결과를 저장소의 정적 공공 통계와 대조해 기존 도메인에 더해 `social_problems`, `epidemiology`, `climate_energy`, `housing_credit`, `transit_logistics` 존재 조건부 점검을 수행하고 `GET /api/audit`으로 `ok`, `drift`, `alert` 상태와 우선순위별 현실 격차 목록을 보고합니다.

### 데이터 흐름

```
[backbone.py :8765]  --POST /micro (활동, 혼잡도, 시민 심리, PIANO cognition)-->  [macro-service.mjs :8788]
        ^                                                                                  |
        | <-- GET /state, /directives, /news, /social-problems, /epidemiology,             |
        |         /climate-energy, /housing-credit, /transit-logistics,                    |
        |         POST /policy-advise -----------------------------------------------------+
        |
        +--- POST /world-brief (기상, PM2.5 weather_dust, 거시), POST /social-tick ---> [mind-service.mjs :8787]
        ^                                                                                       |
        +------ GET /sentiment, GET /cognition (역할, 규범) ------------------------------------+
        |
        +--- RealityAuditor (실측 공공 통계 vs 모형 추정) ---> GET /api/audit, /api/cognition,
                                                              /api/social-problems, /api/epidemiology,
                                                              /api/climate-energy, /api/housing-credit,
                                                              /api/transit-logistics, POST /api/policy/advise,
                                                              /api/context, /api/oracle
```

### 원자적 상태 저장과 복구

세 서비스 모두 임시 파일 작성 후 원자적 교체(`os.replace` 또는 `fs.renameSync`) 방식으로 체크포인트를 남깁니다.

- `backbone-state.json`: 시계, 틱 수, 활동 분포, 밀집 타일, 거시 요약(인구, 사회문제, 역학, 기후전력, 주거신용, 교통물류 포함), 감사 요약
- `macro-state.json`: 주차, 게임 일수, 서울 및 전국 경제 상태, `demographyState`(228개 시군구), `socialProblemsState`(서울 25개 구 7대 사회문제), `epidemiologyState`(5층위 SEIR-V), `climateEnergyState`(열섬, PM2.5, 전력망), `housingCreditState`(전월세, DSR, 청년 RIR), `transitLogisticsState`(지하철 혼잡, 부산항, KTX/SRT 물류), 정책, 진행 중 충격, 뉴스, 여론 코호트, 칼만 보정 원장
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
    - `experiment-runner.mjs` 위에서 동작하며 라이브 엔진을 변경하지 않고(`liveMutated: false`) 동일 CRN 시드로 5개 큐레이션 한국 정책 패키지(`balanced_region`, `cost_of_living_relief`, `care_and_resilience`, `commute_and_housing`, `fiscal_stability`)와 7개 목적 특화 후보(`balanced`, `fertility`, `inflation`, `isolation`, `extinction_risk`, `social_resilience`, `climate_energy`)를 평가합니다.
    - 8차원 파레토 벡터(물가 안정, 고용, 재정 건전성, 출산율 제고, 소멸위험 방어, 사회문제 회복력, 행정 만족도, 기후와 전력망)의 비지배 파레토 프런티어와 주거, 물류 트레이드오프를 반환하며, `POST /api/oracle`의 정책, 사회문제 질의에 `[모형 추정 / 반사실 정책 비교]` 요약을 자동 보강합니다.
11. **EASE 다중 시드 메커니즘 제거 행렬 및 표본 외 보정 숙련도 벤치마크 (`scripts/bench-background-sim.mjs`, `scripts/bench-ablation-ease.mjs`, [벤치마크 보고서](research/BACKGROUND-SIM-BENCHMARK.md))**
    - `npm run bench:bg-sim`으로 24주 칼만 보정, 주제별 분산 복원, PIANO 인지 제어, 228개 시군구 소멸위험, 서울 7대 사회문제 ATE, 파레토 정책 자문 성능을 재현 측정합니다.
    - `npm run bench:ablation`으로 Sarangi et al. (2026) EASE 4요소 재현 매니페스트(`configHash`), Li & Tao (2026) 6개 실험군 x 3시드 음성 대조군 제거 행렬(`full_stack`, `no_kalman`, `no_variance_floor`, `no_contact_calib`, `no_dialogue_or_norms`, `no_reflection_tree`), 그리고 누수 없는(`forecastTwinCalibrationCycles = 0`) 4주 롤링 표본 외 보정 숙련도를 재현 검증합니다.
12. **공중보건 및 5층위 한국 접촉망 SEIR-V 역학 갈래 (`research/seoulsim/epidemiology-live.mjs`, `GET /epidemiology`, `GET /api/epidemiology`)**
    - Son et al. (2025, BMC Infectious Diseases 25, 2023-12~2024-02) 한국 전체 일평균 접촉 수(`4.81명/일`, `measured: true`)와 SeoulSim 5개 층위 보정 분할(`measured: false`), 서울 25구 주야간 생활인구 통근 결합(`living-pop-gu-2025.json`), 질병관리청 2024-2025 계절 독감 유행 기준(`8.6명/외래 1,000명`, `measured: true`)을 바탕으로 25구 및 17시도의 `R_eff`, 독감의사환자(ILI), 응급실 병상 가동률, 결근/결석률, 폭염/한파 온열 및 한랭질환 부담을 실시간 추적합니다.
13. **기후, 도시열섬(UHI), 초미세먼지(PM2.5) 및 국가 전력망 갈래 (`research/seoulsim/climate-energy-live.mjs`, `GET /climate-energy`, `GET /api/climate-energy`)**
    - 서울 25구 열섬 공간 편차 프록시, 환경부/에어코리아 4단계 PM2.5 등급(`<= 15 / 35 / 75 ug/m3`), 전력거래소(KPX) 최대전력 및 전력예비율 경보 단계(`< 10%` 주의, `< 5.5%` 경보), 재생에너지 비중 및 탄소집약도(`gCO2eq/kWh`)를 계산하고, 폭염 열스트레스를 7대 사회문제와 역학 엔진으로, 고농도 PM2.5를 `worldBrief`와 PIANO `weather_dust` 동적 일정 재계획으로 교차 결합합니다. 8차원 파레토 정책 자문에 `climate_energy` 목적을 추가했습니다.
14. **한국 주거 사다리(전월세 분화, 전환율, 가계 DSR 및 청년 RIR) 갈래 (`research/seoulsim/housing-credit-live.mjs`, `GET /housing-credit`, `GET /api/housing-credit`)**
    - 브라우저용 `public/economy/econ-core.js`를 수정하지 않고 서버 위성 엔진으로 서울 25구 및 17시도의 전세지수, 월세지수, 전월세전환율, 월세화 비중, 가계 DSR, 청년 RIR을 분리 계산합니다. `public/lib/tenure.js`(2025 인구주택총조사 표 44, 45)와 `base.json`, `economy-kr.json`을 읽기 전용으로 재사용하며, 한국은행 기준금리 인상기 전세 약세와 월세화/전환율/DSR 상승 분화 및 주택 공급, 지역 균형 정책의 청년 RIR 완화 효과를 재현합니다.
15. **서울 대중교통 혼잡도 및 국가 항만, 고속철 물류 회복력 갈래 (`research/seoulsim/transit-logistics-live.mjs`, `GET /transit-logistics`, `GET /api/transit-logistics`)**
    - `public/data/seoul-metro-hours.json`(OA-12252 305개 역 실측 승하차), `public/data/port-freight.json`(OSM 부산항 7개 터미널 911 ha 및 IC 31곳, TEU 미포함), `research/nationsim/data/regional_rail.json`(21개 노선, KTX/SRT 8개 간선, 가정 속도 170 km/h)을 읽기 전용으로 불러와 서울 12개 주요 환승 거점 지하철/버스 혼잡도와 부산항 물동량/체류일수, KTX/SRT 정시율, 국가 공급망 회복력 지수를 계산합니다. `port_disruption` 충격을 10번째 충격 종류로 통합했습니다.
16. **Round 12 다갈래 반사실 스트레스 벤치마크 (`scripts/bench-multibranch.mjs`, `npm run bench:multibranch`)**
    - 4개 갈래(역학 완화, 폭염+PM2.5+전력망 스트레스 및 완화, 기준금리 +1.5%p 전월세 분화 및 완화, 교통파업+항만차질 물류 회복력)의 3시드 반사실 ATE와 29/29 방향성 검증, EASE `configHash`, 실행 시간 및 메모리 예산, 클라이언트 번들 `0 B` 영향을 한 번에 재현합니다.
17. **Round 13 소셜 월드 모델, 360명 심층 한국 페르소나, 의사결정 스튜디오, PPI++ 보정, 5대 왜곡 감사 및 논문 프로토콜 (`behavioral-history.mjs`, `persona-corpus.mjs`, `decision-studio.mjs`, `ppi-calibration.mjs`, `twin-distortion-audit.mjs`, `paper-protocol.mjs`)**
    - 승격된 시민별 장기 행동 이력(최대 24건, `minds-cold.jsonl` `bh` 저장)과 이질적 제한적 합리성(손실회피, 현상유지, 비대칭 우위 미끼, 쌍곡 할인) 및 `O(1)` 분포 우선 배정(`GET /behavioral-history`, `GET /api/behavioral-history`)을 구현했습니다.
    - 전국 17개 시도와 서울 25개 자치구를 포괄하는 360명 층화 한국 심층 페르소나(`research/seoulsim/data/kr-deep-personas.json`, `GET /personas/stats`, `GET /api/personas/stats`, `npm run personas:check`)와 실측 패널 기준 셀(`kr-panel-benchmark-cells.json`)을 추가했습니다.
    - 다중 웨이브 코호트 RCT 의사결정 스튜디오(`POST /decision-studio`, `POST /api/decision-studio`, `POST /api/oracle` 보강), PPI++ 통계적 대체 가능성 및 2024->2025 시계열 드리프트 보정(`POST /ppi-calibrate`, `POST /api/ppi-calibrate`), Peng et al. (*Science Advances* 2026) 5대 왜곡 및 Lukauskas (2026) Cronbach alpha 감사(`GET /twin-audit`, `GET /api/twin-audit`, `RealityAuditor` `twin_distortion` 도메인), 그리고 4개 도시/국가 결합 반사실 논문 프로토콜(`POST /paper-experiments`, `GET /api/paper-protocol`, `npm run bench:swm`, `npm run paper:artifacts`)을 통합했습니다.
    - 상세 보고서: [소셜 월드 모델 2026 통합 보고서](research/SOCIAL-WORLD-MODEL-2026.md), [KO-OP 논문 기반 설계서](research/PAPER-FOUNDATION-KO-OP.md), [실세계 시뮬레이션 수요 분야 및 적용 가치](research/REAL-WORLD-APPLICATIONS.md).
18. **Round 14 모듈형 Nemotron-Korea 페르소나 엔진, 자연 한국어 줄글 및 Compact v2 코퍼스 (`research/seoulsim/society/persona-modules/{pgm-korea,narrative-ko,codec-compact,index}.mjs`)**
    - 1940년대~2000년대 출생 코호트 작명과 실존 공인 차단 목록, 한국 생애주기 확률 그래프 모형(`birthYear`, `maritalStatus`, `educationLevel`, `housingType`, 표준 `housingTenure`, 현실 제약 `dsrRatio`/취미, `skills`, `careerGoal`), 3종 자연 한국어 줄글(`persona`, `professional`, `dailyCivic`), 온디맨드 `synthesizeInterview`/`buildPersonaPrompt`, 그리고 사전+튜플 압축 스키마(`koop-kr-deep-personas/2`)를 4개 독립 모듈로 분리했습니다.
    - `research/seoulsim/data/kr-deep-personas.json` 디스크 용량을 v1 **`1,208,196 B`에서 `342,584 B`(`951.6 B/인`, `71.64%` 절감)**로 줄이면서도 100% 하위 호환을 유지하며, 읽기 전용 `GET /personas/sample?id=<id>&format=prose|nemotron|full` 및 `GET /api/personas/sample`, 확장된 `GET /personas/stats` / `GET /api/personas/stats`(`schemaVersion`, `diskBytes`, `bytesPerPersona`, `hasProseNarratives`, `modules`), 그리고 `scripts/import-kr-personas.mjs --export-nemotron <out.jsonl>`을 제공합니다.

### 실행과 검증

```bash
# 3개 서비스 통합 원커맨드 실행 (Linux / WSL2, GPU 없으면 CPU 자동 폴백)
./scripts/run-rtx5080-server.sh

# 개별 서비스 수동 실행
npm run sim:macro -- --port 8788 --state-dir .cache/nationsim-state
npm run sim:mind -- --port 8787 --state-file .cache/nationsim-state/minds-cold.jsonl
python3 research/nationsim/backbone.py --profile rtx5080-dev --macro http://127.0.0.1:8788 --minds http://127.0.0.1:8787 --state-dir .cache/nationsim-state

# 한국 공공 통계 기준표 및 360명 Compact v2 한국 페르소나 오프라인 검증 / Nemotron JSONL 내보내기
npm run anchors:check
npm run anchors:refresh -- --dry-run
npm run personas:check
node scripts/import-kr-personas.mjs --export-nemotron .cache/kr-personas-nemotron.jsonl --dry-run

# 재현 가능한 벤치마크 및 원커맨드 논문 아티팩트 출력 (클라이언트 영향 0 B)
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json
npm run bench:ablation -- --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json
npm run bench:multibranch -- --seeds 2026,2027,2028 --weeks 24 --json
npm run bench:swm -- --json
npm run paper:artifacts -- --json

# 백그라운드 시뮬레이션 전체 단위 + 다갈래 + 소셜 월드 모델 + 격리 Docker + 3서비스 E2E 테스트
npm run test:bg-sim
```

### 정직한 모형 추정 고지

모든 시민 심리, PIANO 역할 및 규범, 여론, 뉴스, 거시 경제, 행정 만족도, 7대 사회문제 실시간 지표, 파레토 반사실 비교, 패널 설문, 현실 격차 감사 수치는 공공 통계로 보정된 시뮬레이션 **모형 추정치(`estimated: true`)**입니다. 감사, 보정 원장, 벤치마크 매니페스트에서는 공공 원자료(`measured: true`)와 시뮬레이션 결과(`estimated: true`)를 항상 분리해 기록합니다.

---

## Background Citizen, City, and Nation Simulation Architecture

KO-OP Background Simulation v2 runs citizen mobility, Simile interview-grounded citizen minds with PIANO concurrent cognitive control, Seoul 25-gu city macroeconomics and 7-domain live social problems, nationwide 17-sido / 228-sigungu demography and extinction-risk modeling, Pareto counterfactual policy advising, periodic Korean-statistics Kalman calibration, and live reality-gap auditing entirely on the server side with **zero browser client cost** (`src/`, `index.html`, `public/economy/`, `public/social/social-model.js`, `bootJS`, `totalJS`, and Draw Calls remain untouched).

### Four-Layer Closed-Loop Architecture

See the [shared world design and launcher](SHARED-WORLD.md#english) for the opt-in clock that advances only while served, the device outbox and the regional planning cutoff.

1. **Micro Citizen Mobility Layer (`research/nationsim/backbone.py`, default port `8765`)**
   - Simulates 2M to 10M citizens at 52 bytes per agent on an RTX 5080 GPU (CUDA 12.8) or NumPy CPU fallback.
   - Switches automatically between active (`0.25s`) and idle (`2.0s` or `5.0s`) ticks, and applies national or regional weather/event shocks live through `DaySchedule`.
2. **Micro Citizen Psyche, Simile Grounding, PIANO Cognitive Control, Hierarchical Reflection Trees, and Social Evolution (`research/seoulsim/society/mind-service.mjs`, `cognitive-controller.mjs`, `reflection-tree.mjs`, `social-loop.mjs`, `simile-grounding.mjs`, default port `8787`)**
   - Reuses `public/npc/psyche.js` and `public/data/npc/psyche.json` for Big-5 traits, life satisfaction, loneliness, stress, jeong, nunchi, and daily mood.
   - Applies Park, Percy Liang, Bernstein et al. (2024/2025, *Generative Agent Simulations of 1,000 People* / Simile) by attaching a 10-question Korean life-story interview, 3 domain expert reflections, and biographical anchor memories to each promoted mind (with drop-in support for consented transcripts via `opts.transcripts[id]`).
   - Implements a deterministic PIANO-inspired concurrent cognitive controller (`cognitive-controller.mjs`, following Altera 2024 Project Sid / PIANO arXiv:2411.00114) per promoted citizen with 4 modules: Goal/Need Arbitration, Social Awareness & 6 Civic Roles / 5 Civic Norms diffusing across 5-layer encounters, Dynamic Daily Re-planning (preserving fixed demographic time blocks while reacting to shocks including PM2.5 `weather_dust` outdoor-activity moderation and high-importance L1/L2 reflections), and a Cognitive Bottleneck Focus Selector (rule default at zero extra LLM cost, plus optional `PooledBrain` LLM hooks `cognition_plan` and `cognition_focus`). Exposed via `GET /cognition` (`?id=<id>` or aggregate), `GET /api/cognition` on `backbone.py`, and embedded inside `GET /sentiment` for macro feedback.
   - Implements Park et al. (2023/2024) 3-level hierarchical reflection trees (`L0` -> `L1` -> `L2`) with bounded 24/7 memory compaction (`maxMemories` default `96`), `GET /reflections`, `POST /reflect`, and `GET /api/reflections`.
   - Runs background social encounters (`POST /social-tick`) with deterministic Son et al. (2025) 5-layer Korean contact tracking (`household`, `work`, `school`, `community`, `transit`; strictly separating `measured: true` `4.81/day` from `measured: false` layer splits), KOSIS age-weighted citizen panel surveys (`POST /panel-survey`), and bounded calibration (`POST /calibrate`) including 2-tier mean-preserving per-topic dispersion recovery (`restoreTopicDispersion`, `opinionTopicFloor = 0.18`) that resolves single-topic mode collapse (`minOpinionSd >= 0.18`).
3. **Meso City + Macro Nation Layer, Multi-Branch Live Satellites, Counterfactual Lab, and Pareto Policy Advisor (`research/seoulsim/macro-service.mjs`, `demography-live.mjs`, `social-problems-live.mjs`, `epidemiology-live.mjs`, `climate-energy-live.mjs`, `housing-credit-live.mjs`, `transit-logistics-live.mjs`, `experiment-runner.mjs`, `policy-advisor.mjs`, `korean-calibrator.mjs`, `kr-calibration-anchors.json`, default port `8788`)**
   - Reuses existing pure models (`public/economy/econ-core.js`, `public/gov/gov-model.js`, `public/gov/gov-nation.js`, `public/social/social-model.js`, `public/lib/tenure.js`, `research/seoulsim/society/diffusion.mjs`) and read-only public datasets (`public/data/seoul-metro-hours.json`, `public/data/port-freight.json`, `research/nationsim/data/regional_rail.json`) without modifying any browser client files.
   - Couples live 17-sido / 228-sigungu demography (`demography-live.mjs`, `GET /demography`) and 7-domain Seoul social problems (`social-problems-live.mjs`, `GET /social-problems`, `GET /api/social-problems`) into weekly steps.
   - Couples 4 Round 12 specialized domain branches into the weekly DAG and 10 supported shock kinds (`weather`, `festival`, `heatwave`, `transit_strike`, `inflation_shock`, `fiscal_stimulus`, `influenza_surge`, `fine_dust`, `cold_wave`, `port_disruption`):
     - Public Health & 5-Layer SEIR-V Epidemiology (`epidemiology-live.mjs`, `GET /epidemiology`, `GET /api/epidemiology`)
     - Climate, Seoul 25-gu UHI, MOE PM2.5 & KPX National Power Grid (`climate-energy-live.mjs`, `GET /climate-energy`, `GET /api/climate-energy`, cross-coupled into social-problems heat shelters, epidemiology heat/cold illness, and PIANO `weather_dust` re-planning)
     - Korean Housing Ladder & Household Credit (`housing-credit-live.mjs`, `GET /housing-credit`, `GET /api/housing-credit`, splitting Jeonse vs Wolse indices, conversion rate, Wolse shift share, household DSR stress, and youth RIR without modifying `public/economy/econ-core.js`)
     - Seoul Peak Transit Crowding & National Port/KTX-SRT Logistics Resilience (`transit-logistics-live.mjs`, `GET /transit-logistics`, `GET /api/transit-logistics`)
   - Performs periodic bounded Kalman-gain assimilation (`POST /calibrate`, `GET /calibration`) and zero-downtime validated anchor reloading (`POST /anchors/reload`).
   - Runs read-only counterfactual A/B policy experiments (`POST /experiment`, `POST /api/experiment`, WS `{"experiment": ...}`) with `liveMutated: false` and matched CRN seeds, returning multi-level ATEs across all branches (`ate.demography`, `ate.socialProblems`, `ate.epidemiology`, `ate.climateEnergy`, `ate.housingCredit`, `ate.transitLogistics`).
   - Provides a server-side multi-objective Pareto counterfactual policy optimizer (`policy-advisor.mjs`, `POST /policy-advise`, `POST /api/policy/advise`, WS `{"policy_advise": ...}`) evaluating curated + objective-targeted packages across 7 objectives and an 8-dimensional Pareto vector (`cpiStability`, `employmentHealth`, `fiscalDiscipline`, `fertilityLift`, `extinctionDefense`, `socialResilience`, `governanceSat`, `climateEnergy`), enriched with housing-credit and transit-logistics trade-off deltas and wired into `POST /api/oracle`.
4. **Reality-Gap Auditor, Periodic Calibration Coupler, Social World Model Evaluation, Paper Protocol, and Modular Persona Engine (`research/nationsim/sim_audit.py`, `kr_calibrator.py`, `macro_bridge.py`, `research/seoulsim/society/behavioral-history.mjs`, `persona-corpus.mjs`, `persona-modules/{pgm-korea,narrative-ko,codec-compact,index}.mjs`, `decision-studio.mjs`, `ppi-calibration.mjs`, `twin-distortion-audit.mjs`, `research/seoulsim/paper-protocol.mjs`)**
   - `MacroCoupler` synchronizes all three services off the simulation thread (`http_pool`), forwarding `cognition` from `mind-service` to `macro-service` and caching domain snapshots plus `twin_audit` and `paper_protocol`.
   - `RealityAuditor` runs presence-gated checks across core macro/activity/spatial/panel domains plus `social_problems`, `epidemiology`, `climate_energy`, `housing_credit`, `transit_logistics`, and `twin_distortion` (Peng et al. *Science Advances* 2026 5 distortions + Lukauskas 2026 Cronbach alpha) against static public references (`GET /api/audit`).
   - Round 13 adds server-only longitudinal behavioral history and bounded rationality (`GET /behavioral-history`, `GET /api/behavioral-history`), the 360-citizen stratified Korean deep persona corpus (`research/seoulsim/data/kr-deep-personas.json`, `GET /personas/stats`, `GET /api/personas/stats`, `npm run personas:check`), Dynamic Decision Studio multi-wave RCTs (`POST /decision-studio`, `POST /api/decision-studio`), PPI++ statistical substitutability with 2024 to 2025 Korea Media Panel temporal-drift detection (`POST /ppi-calibrate`, `POST /api/ppi-calibrate`), 5-distortion + psychometric twin auditing (`GET /twin-audit`, `GET /api/twin-audit`), and the 4-experiment City+National paper protocol (`POST /paper-experiments`, `GET /api/paper-protocol`).
   - Round 14 refactors the deep persona stack into 4 composable ESM modules (`research/seoulsim/society/persona-modules/{pgm-korea,narrative-ko,codec-compact,index}.mjs`) implementing a Nemotron-Korea life-cycle PGM (1940s to 2000s generational naming + unified public-figure blocklist, `birthYear`, `maritalStatus`, `educationLevel`, `housingType`, canonical `housingTenure`, realistic `dsrRatio`/hobbies, `skills`, `careerGoal`), 3 selective natural Korean prose facets (`persona`, `professional`, `dailyCivic`), on-demand `synthesizeInterview`/`buildPersonaPrompt`, and compact v2 dictionary+tuple encoding (`koop-kr-deep-personas/2`, reducing `kr-deep-personas.json` by `71.64%` from `1,208,196 B` to `342,584 B` / `951.6 B/persona`). Adds read-only `GET /personas/sample?id=<id>&format=prose|nemotron|full` and `GET /api/personas/sample`, enriched `GET /personas/stats` and `GET /api/personas/stats` (`schemaVersion`, `diskBytes`, `bytesPerPersona`, `hasProseNarratives`, `modules`), and `scripts/import-kr-personas.mjs --export-nemotron <out.jsonl>`.
   - Reproducible CLIs (`scripts/bench-background-sim.mjs`, `scripts/bench-ablation-ease.mjs`, `scripts/bench-multibranch.mjs`, `scripts/bench-social-world-model.mjs`, `scripts/export-paper-artifacts.mjs`) emit deterministic EASE `configHash` manifests and CSV tables. See [docs/research/BACKGROUND-SIM-BENCHMARK.md](research/BACKGROUND-SIM-BENCHMARK.md), [docs/research/SOCIAL-WORLD-MODEL-2026.md](research/SOCIAL-WORLD-MODEL-2026.md), [docs/research/PAPER-FOUNDATION-KO-OP.md](research/PAPER-FOUNDATION-KO-OP.md), and [docs/research/REAL-WORLD-APPLICATIONS.md](research/REAL-WORLD-APPLICATIONS.md).

### Atomic Checkpointing and Recovery

All three services persist state atomically via temp file plus atomic rename (`os.replace` / `fs.renameSync`) periodically and on graceful shutdown (`SIGINT`, `SIGTERM`, or `--stop-on-stdin-close`):

- `backbone-state.json`: authoritative clock, tick counters, activity mix, top occupied tiles, macro summary (including demography, social problems, epidemiology, climate-energy, housing-credit, and transit-logistics), and audit summary
- `macro-state.json`: week, game day, Seoul and national economy states, `demographyState`, `socialProblemsState`, `epidemiologyState`, `climateEnergyState`, `housingCreditState`, `transitLogisticsState`, active policies, shocks, news ring buffer, opinion cohort, and calibration ledger
- `minds-cold.jsonl`: per-citizen memories, reflection trees (`rt`), mood, psyche snapshot, strongest social ties (capped at 16), topic opinions, known news, grounding references, compact PIANO `cog` summary, and bounded behavioral history `bh` (capped at 24 events; backward-compatible with legacy checkpoints)

### Running and Testing

```bash
# One-command 3-service workstation launch (auto CPU fallback if no GPU)
./scripts/run-rtx5080-server.sh

# Validate Korean public-statistics anchors and 360-citizen Compact v2 persona corpus / export Nemotron JSONL
npm run anchors:check
npm run anchors:refresh -- --dry-run
npm run personas:check
node scripts/import-kr-personas.mjs --export-nemotron .cache/kr-personas-nemotron.jsonl --dry-run

# Run reproducible benchmarks and one-command publication artifact exporter (0 B client impact)
npm run bench:bg-sim -- --weeks 24 --minds 120 --seed 2026 --json
npm run bench:ablation -- --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json
npm run bench:multibranch -- --seeds 2026,2027,2028 --weeks 24 --json
npm run bench:swm -- --json
npm run paper:artifacts -- --json

# Run full unit + multi-branch + Social World Model + isolated Docker + 3-service E2E suite
npm run test:bg-sim
```

### Honest Model-Estimate Disclosure

All simulated mobility, citizen psychology, PIANO roles/norms/re-planning, interview grounding, opinions, panel surveys, news, economic indicators, governance scores, 7-domain social-problem trajectories, epidemiology, climate/UHI/PM2.5/power-grid, housing-credit Jeonse/Wolse/DSR/RIR, transit/logistics crowding/resilience, Pareto policy comparisons, and walk-forward skill metrics are **model estimates (`estimated: true`)**, not real-time censuses or real-world forecasts. Every `RealityAuditor` check, `KoreanStatsCalibrator` ledger entry, and EASE manifest keeps published public references (`measured: true`) strictly separate from synthetic parameters (`measured: false`) and live model outputs (`estimated: true`).
