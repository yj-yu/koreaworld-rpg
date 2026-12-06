# Seoul World RPG 백로그 (Week 1 ~ Week 5+)

표기: `[ ]` 대기 · `[~]` 진행 중 · `[x]` 완료 · `[!]` 블로커(API 키/근거 대기)

## Phase 0 & Week 1 — 극한 최적화 스트리밍 엔진 코어
- [x] **T01** `world-rpg-template`의 `real-world-reconstruction` & `add-city-rpg` 스킬 이식 및 `CLAUDE.md` / `docs/ralph/` 체계 구축
- [x] **T02** 500m×500m 바이너리 청크 포맷(`src/chunk-format.js`) 및 청크 컴파일러(`scripts/build-chunks.mjs`, `hlod.bin` 포함) 구현
- [x] **T03** Web Worker 비동기 지오메트리 빌더(`src/chunk-worker.js`) + 3-Tier LOD 스트리머 & LRU 메모리 회수(`src/streamer.js`) 구현
- [x] **T04** S-Map 영감 환경 컨트롤러(`src/environment.js`: 아침/정오/노을/야경 태양+야간창문, 건물 투명화 Cutaway, 저/중/고 화질+Auto-DPR) 및 `F3` 실시간 성능 HUD 구축
- [x] **T05** 범용 근접 스트리밍 특화 구역 로더(`src/zones.js`, SNU `gwanak-rpg` + 향후 `seoultech-rpg`/`UOS-rpg`/랜드마크 GLB 공용) 및 Cloudflare Pages/R2 캐시 설정(`public/_headers`, `wrangler.toml`)
- [x] **T06** 자동 성능/부팅/스트리밍/거리뷰 회귀 테스트(`tests/perf-budget.mjs`) 구축 및 기준선 검증
- [x] **T07** 서울 25개 구 전역 좌표계(`LAT0=37.5665, LON0=126.9780` 서울시청 원점) 확장 및 2-Tier 타일형 DEM(`terrain_overview.bin` + 1km `height_{tx}_{tz}.bin` 869타일) 분할 스트리밍 완료
- [x] **T08** 한강 본류 실시간 물결/반사 GLSL 셰이더 및 서울 한강 교량 27개 통합 3D (`src/hanriver.js`, 야간 조명 연동, 총 3 Draw Calls) 구현 및 검증 완료
- [x] **T09** 멀티-자치구 한강 코리더 및 서울 25개 구 전역 확장 일괄 달성 (`2,624` 청크 · 초기 부팅 `1.03 MB`)

## Week 2 — 공공데이터 풀 파이프라인 (API 키 연동 즉시 착수)
- [x] **T10** 국토교통부 V-World 서울특별시 전체 `AL_D010_11_20261109.shp`(`695,746`행, `EPSG:5186`, `CP949` 한글 건물명 무손실 디코딩, 단위 오기입 정제) 25개 구 전량 반입 완료
- [ ] **T11** `scripts/fetch-building-hub.mjs`: 공공데이터포털 건축HUB 건축물대장 추가 속성(승강기·세부 외장재) 보강
- [x] **T12** 서울 25개 구 실제 1층 상가 한글 간판 **28,610개**(원천 105,773건, 1,939개 청크 `s_{tx}_{tz}.json`) 연동 및 단일 Draw Call 간판 아틀라스(`src/signs.js`) 완료
- [ ] **T13** `scripts/fetch-seoul-tgis.mjs`: 서울 열린데이터광장 T-GIS 차선·중앙버스전용차로·가로수·따릉이 수집 및 청크 인스턴싱
- [ ] **T14** 정사영상 옥상 대표색 추출 파이프라인(건물 폴리곤별 RGB 샘플링) 및 Poly Haven CC0 기반 외벽 PBR 텍스처 아틀라스 고도화
- [x] **T15** 서울 25개 구 전역 V-World(`682,298동`) + Overture(`18,369동`) 총 **700,667동** 무충돌 병합(한옥 `24,440동` 포함, 여의도·노들섬·밤섬·뚝섬 보존) 및 `audit-conflicts.mjs` 0건 달성

## Week 3 — S-Map·거리뷰 리얼리티 & 서울 랜드마크 50선
- [~] (2026-12-06 09:10Z) **T16** 서울 핵심 랜드마크 히어로 모델 Top 15 (롯데월드타워, 남산서울타워, 63빌딩, IFC/파크원, 광화문·경복궁, DDP, 서울역, 국회의사당, 시청, 예술의전당, 코엑스, 잠실주경기장, 세빛섬, 월드컵경기장, 청와대)
- [x] **T17** 기존 서울 대학 RPG 캠퍼스 합류: `seoultech-rpg`(노원 38동·붕어방), `UOS-rpg`(동대문 50동), `knsu-rpg`(송파 10동·88기념탑)를 `src/zones.js` + `public/zones/*.json` 4-DC PBR 스트리밍·로컬 DEM 높이·동적 충돌·무누수 회수·원격 하늘 동기화로 서울 월드 좌표에 통합 완료
- [x] **T18** S-Map 영감 지하철 출구 진입 및 지하 승강장 Cutaway(`src/subway.js`: 역 입구 `G`키로 열리는 스크린도어·4량 전동차 진입/정차/출발 애니메이션, `3 Draw Calls`) 완료
- [x] **T19** 실시간 서울 날씨(맑음/박무/비/눈) 및 S-Map식 한강·산악 고도별 바람길 3D 유선(`src/weather.js`, `N`키) 완료
- [ ] **T20** 25개 구 핵심 사거리 S-Map/로드뷰 `__game.shot` 순회 감사 (매 회차 2개 구씩 정밀 보정 후 `DISTRICTS.md` 갱신)

## Week 4 — RPG 게임플레이 · 대중교통 AI · 아바타/탈것
- [x] **T21** `univ-rpg-template` Quaternius 모듈러 아바타(`avatar-assets/` 84종 파츠·8프리셋) 이식 및 우측 라이브 커스터마이징 UI(`src/avatar/index.js`, `Shift+K`/`K` 스킨 전환, 단일 Draw Call 얼굴 병합, `Skeleton.dispose()` 무누수 스왑) 완료
- [x] **T22** `gwanak-rpg` 차량 플릿(`avante`, `grandeur`, `ioniq5police`, `roadster`, `shuttle`, `pcx`) + 경비행기/헬기/낙하산 물리 업그레이드 (차고 `V` · 경광등 `L` · 낙하산 `P`/공중탈출)
- [x] **T23** 서울시 버스 노선·배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동 (`src/traffic/index.js`: 간선 파랑·지선 초록 AI 버스 12대 + 해치택시·세단·SUV 20대 + 582개 교차로 3색 신호등 연동, 7 InstancedMesh Draw Calls, `B`키 탑승/하차)
- [x] **T24** 서울 지하철 1~9호선 + 신분당선 **50개 거점역** 지상 출구 캐노피(`2 Draw Calls`) 및 초성 검색 노선도 급행 환승(`src/subway.js`, `U`키) + 큰 지도(`M`키) 초성 검색 완료
- [x] **T25** RPG 핵심 루프(`src/quests/index.js`, `J`키): 25개 구 탐험 도감(`univ.passport.v1` XP 연동), 택시·실상가 배달·T23 버스 노선 직업 퀘스트, 8대 명소 사진 미션(실시간 스냅샷), S-Map 영감 "한양도성·육조거리 타임머신" 3D 성문 특별 퀘스트 완료

## Week 5+ — 멀티플레이어 · 모바일 · 지속 고도화
- [x] **T26** GitHub Pages(`yj-yu.github.io/seoulworld-rpg/`) 자동 배포(`.github/workflows/pages.yml`) + `univ-rpg` 공용 서버(`wss://univ-world.youngjae4yu.workers.dev/ws`) 멀티플레이어 및 `univ.passport.v1` 여권·`univ-rpg` 허브 카탈로그 공식 연동 완료
- [ ] **T27** 대용량 확장 시 Cloudflare R2 청크/GLB 분리 배포(`VITE_ASSET_BASE_URL`) 자동화
- [x] **T28** 모바일 터치 듀얼 조이스틱 + 상황별 액션 버튼 + 저사양 WebGL 자동 폴백(`src/mobile-touch.js`, 모바일 Draw Calls `116 < 120`) 완료
- [ ] **T29** 25개 구 전수 `real-world-reconstruction` 거리뷰/S-Map 주간 순회 개선 루프 상시화
