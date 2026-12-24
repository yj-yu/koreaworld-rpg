# 다갈래 서버 시뮬레이션 반사실 스트레스 측정: 역학, 기후전력, 전월세와 물류 4개 갈래의 방향성과 결합 확인 (모형 추정)

- 날짜: 2026-12-24
- 주제: public-health Q1, Q2, climate-environment Q1, Q2, economics Q1, mobility-transport
- 등급: 측정
- 맡긴 사람 / 실행한 에이전트: yj-yu / Teamwork
- 커밋: 이 파일을 더한 커밋

## 질문

브라우저 게임 클라이언트(`src/`, `index.html`, `public/economy/econ-core.js`, `public/social/social-model.js`)를 전혀 건드리지 않고(`0 B` 클라이언트 변경), 서버 백그라운드 시뮬레이션에 4개의 전문 갈래(5층위 SEIR-V 역학, 서울 25구 열섬과 PM2.5 및 국가 전력망, 한국 전월세 분화와 가계 DSR, 서울 지하철 혼잡도와 부산항/고속철 국가 물류)를 위성 모듈로 결합했을 때, 각 갈래가 동일 난수 스트림 반사실 실험에서 한국 통계 기준선에 맞춘 기대 방향성과 교차 결합을 재현하는가.

## 방법

`scripts/bench-multibranch.mjs` (`npm run bench:multibranch`)로 3개 시드(`[2026, 2027, 2028]`)에서 결정론적 쌍둥이 엔진(`experiment-runner.mjs`, `calibrationMode: "off"`, `liveMutated: false`)을 복제해 4개 갈래의 충격과 완화 정책을 비교했다.

1. 공중보건, 역학 (`epidemiology-live.mjs`): Son et al. (2025, BMC Infectious Diseases 25, 2023-12~2024-02) 한국 전체 일평균 접촉 수(`4.81명/일`, `measured: true`)와 SeoulSim 5층위 보정 분할(`measured: false`), 서울 25구 생활인구(`living-pop-gu-2025.json`), 질병관리청 2024-2025 계절 독감 유행기준(`8.6명/외래 1,000명`, `measured: true`)을 기준으로 계절 독감 급증(`influenza_surge`, severity `0.8`) 대비 재택근무(`wfh=0.4`) + 국가 보건 예산(`health=0.12`)의 6주 유행기 완화 효과를 쟀다.
2. 기후, 대기질, 전력망 (`climate-energy-live.mjs`): 환경부/에어코리아 PM2.5 등급(`<=15/35/75 ug/m3`, 2024 평균 `15.6 ug/m3`, `measured: true`), KPX 최대전력(`97.1 GW`, 예비율 `<10%` 주의 / `<5.5%` 경보, `measured: true`), 2024 재생에너지(`10.5%`) 및 2023 배출계수(`417.3 gCO2eq/kWh`, `measured: true`)를 기준으로 폭염+미세먼지 복합 충격(4주)과 청정전력, 교통, 재택 완화(24주)를 비교했다.
3. 주거 사다리, 가계부채 (`housing-credit-live.mjs`): `public/lib/tenure.js`(2025 인구주택총조사 표 44, 45, 서울 임차가구 월세 비중 `60.83%`, `measured: true`), 한국은행 기준금리 `3.25%`, 다방 서울 원룸 `640,000원`(10개 구 실측), 금융위 DSR `40%` 규제선과 2021~2023 금리 인상기 분화 기록(`findings/2026-12-20-rent-rate-response.md`)을 기준으로 기준금리 `+1.5%p` 인상(24주)과 주택 공급(`seoul.housing=1`) + 지역 균형(`nation.balance=0.85`, `local=0.08`) 완화 효과를 쟀다.
4. 교통, 국가물류 (`transit-logistics-live.mjs`): 서울 지하철 1~9호선 305개 역 실측 카드 승하차(`public/data/seoul-metro-hours.json`, `11,356,836건/일`, `measured: true`), 부산항 OSM 터미널 면적(`public/data/port-freight.json`, 7개 터미널 `911 ha`, IC `31곳`, TEU 없음, `measured: false`), 철도 노선 위상(`research/nationsim/data/regional_rail.json`, 21개 노선, KTX/SRT 8개 간선, 가정 속도 `170 km/h`, 승객 수 없음, `measured: false`)을 읽기 전용으로 읽어 대중교통 파업+항만 차질(`port_disruption`) 3주 충격과 재택+교통+SOC 완화 효과를 쟀다.

## 결과

실행 명령 `node scripts/bench-multibranch.mjs --seeds 2026,2027,2028 --weeks 24 --json`의 원문 결과(`configHash = 35d6b1c240029bb9`, 29/29 방향성 점검 통과, `allLiveUnmutated = true`, 전체 `5,314.21 ms`, `heapUsed = 33.79 MB`, 클라이언트 변경 `0 B`)는 아래와 같다. 아래 시뮬레이션 수치는 모두 모형 추정(`estimated: true`)이다.

- 역학 갈래 (`epidemiology_wfh_health`, 6주 유행기, 5/5 통과): 대조군 서울 ILI `91.39`에서 처치군 `49.81`로 `-41.58 +/- 0` 감소, 서울 `R_eff -0.065 +/- 0`, 응급실 병상 가동률 `-22%p`, 결근/결석 `-5.46%p`, 예방접종률 `+9.86%p`, 전국 ILI `-21.81`.
- 기후, 대기질, 전력망 갈래 (`climate_heatwave_pm25_grid`, 8/8 통과): 복합 폭염+미세먼지 충격(4주)에서 서울 PM2.5 `+35.35 ug/m3`, 열스트레스 `+61.22`, 최대전력 `+14.8 GW`, 전력예비율 `-18.25%p`, 야외활동 조절계수 `-0.158`, 역학 온열질환 지수 `+59.76`로 교차 결합이 확인됐다. 청정전력, 재택, 교통 완화(24주)에서는 PM2.5 `-3.92 ug/m3`, 전력예비율 `+8.25%p`, 재생에너지 비중 `+2.82%p`, 탄소집약도 `-20.2 gCO2/kWh`를 기록했다.
- 주거, 가계부채 갈래 (`housing_bok_rate_divergence`, 24주, 8/8 통과): 기준금리 `+1.5%p` 인상 시 서울 전세지수 `-0.0601 +/- 0`, 월세지수 `+0.0458 +/- 0.0001`, 월세-전세 분화폭 `+10.5967 +/- 0.0047 pp`, 전월세전환율 `+0.67%p`, 월세화 비중 `+3.82%p`, 가계 DSR `+2.52 +/- 0.0082%p`, 청년 RIR `+3.95%p`로 `2026-12-20-rent-rate-response.md`에 기록된 구조 분화 방향을 재현했다. 서울 주택 공급과 지역 균형 완화에서는 서울 청년 RIR `-4.7433 +/- 0.0047%p`, 서울-비수도권 RIR 격차 `-4.7333 +/- 0.0047 pp`가 줄었다.
- 교통, 국가물류 갈래 (`transit_strike_port_logistics`, 3주, 8/8 통과): 서울 파업 + 전국 항만 차질 충격에서 서울 피크 지하철 혼잡도 `+33.44%p`, 버스 혼잡도 `+27.63%p`, 부산항 물동량 지수 `-29.37`, 체류일수 `+5.26일`, KTX/SRT 정시율 `-16.71%p`, 국가 공급망 회복력 `-71.4`를 기록했다. 재택+교통+SOC 완화에서는 지하철 혼잡도 `-20.94%p`, 버스 혼잡도 `-16.87%p`, 항만 물동량 `+3.32`, 공급망 회복력 `+5.55`가 개선됐다.

## 한계

이 기록의 등급은 `측정`이며 `검증`이 아니다. 다음과 같은 실측 대조 공백이 그대로 남아 있다.

1. 역학 갈래의 25개 구별 유행 시차와 온열, 한랭질환 부담은 질병관리청 주간 표본감시 구별 시계열에 적합하거나 숨긴 기간으로 검증하지 않았다.
2. 기후 갈래의 서울 25구 열섬 공간 편차와 PM2.5 야외활동 감소 탄력성은 서울시 S-DoT 센서 실측 기온이나 생활인구 공원, 한강 방문 회귀로 검증하지 않았다.
3. 주거 갈래의 전월세전환율, 월세화 비중, 가계 DSR 탄력성은 모두 합성 모형 매개변수(`measured: false`)이며 한국부동산원 2019~2025 월별 전월세 시계열에 추정 적합하지 않았다. 또한 `public/economy/econ-core.js` 자체는 수정하지 않았고 서버 위성 엔진으로만 분리했다.
4. 교통, 물류 갈래에서 `seoul-metro-hours.json`은 승하차 카드 태그만 실측(`measured: true`)이며 열차 좌석 정원 대비 혼잡도 환산은 합성 프록시다. `port-freight.json`에는 TEU나 물동량 톤수가 없고 OSM 터미널 면적(`911 ha`)과 IC 좌표(`31곳`)만 있으며, `regional_rail.json`에도 수송 인원이나 좌석 공급 자료가 없다.

## 선행 연구

저장소에서 직접 확인한 문헌만 적는다.

- Son et al. (2025, BMC Infectious Diseases 25, 2023-12~2024-02), 한국 일일 사회 접촉 조사(전체 일평균 `4.81명/일`, `measured: true`; SeoulSim 5층위 분할은 보정 기준선 `measured: false`, `docs/research/AUDIT-2026-12.md` 수록)
- Valenzuela et al. (1997), 급성심장정지 도착시간-생존율 모형(`public/social/social-model.js` 수록)
- Park et al. (2023/2024), Generative Agents 계층 회고 및 Simile 인터뷰 접지(`docs/research/AI-SOCIETY.md` 수록)
- Sarangi et al. (2026) EASE 재현 매니페스트 및 Li & Tao (2026) 메커니즘 제거 음성 대조군(`scripts/bench-ablation-ease.mjs`, `docs/research/BACKGROUND-SIM-BENCHMARK.md` 수록)
- 한국 2021~2023 금리 인상기 전월세 분화 비교 자료(`findings/2026-12-20-rent-rate-response.md` 수록; 계량 시계열 재추정 문헌은 확인 필요)

## 재현

```bash
node scripts/bench-multibranch.mjs --seeds 2026,2027,2028 --weeks 24 --json
npm run test:bg-sim
```

## 다음

1. 질병관리청 주간 인플루엔자 및 온열질환 감시 자료를 구해 역학 갈래의 구별 시차와 정점 크기를 숨긴 기간으로 검증한다 (`public-health` Q1, Q2).
2. 서울시 S-DoT 센서 기온과 생활인구 공원, 한강 방문 자료로 열섬 공간 편차와 PM2.5 야외활동 탄력성을 회귀 검증한다 (`climate-environment` Q1, Q2).
3. 한국부동산원 월별 전세, 월세, 전월세전환율 시계열과 부산항만공사 실제 월별 TEU 자료를 확보해 위성 모형의 탄력성을 실측 대조한다.

모든 모형 값은 모형 추정(estimated: true)이며 예측이나 실시간 조사가 아니다.
