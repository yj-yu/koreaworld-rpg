# Seoul World RPG 백로그 (Week 1 ~ Week 5+)

표기: `[ ]` 대기 · `[~]` 진행 중 · `[x]` 완료 · `[!]` 블로커(API 키/근거 대기)

## 🚨 [SENTINEL] 15:55Z Red-Team 엔진·시각 감사 최우선 수정 (회귀·성능·시각)
- [~] **[SENTINEL-08]** `500 km/h` 고속 비행 멀티패스 GPU 커밋 스파이크(`maxCommitMs 7.5~12.5 ms > 1.8 ms`) 완전 해소 · `totalJS < 300 KB` 회복 · R2 실연동 (`3bc4091` `npm run perf` 1회 패스는 `1.3ms` 통과했으나 3패스 연속 `500km/h` 비행 검증 시 Pass 0 `maxCommitMs 7.5ms/overBudget 1`, Pass 1 `12.5ms/overBudget 2` 재발 → `src/streamer.js` `commitChunkPayload`/`commitTerrainPayload` 6지오메트리+3인스턴스메쉬 업로드 마이크로배치 분할 및 `tests/perf-budget.mjs` 멀티패스 `500km/h` 게이트 강화; `totalJS 316.8 KB > QUALITY-BAR.md < 300 KB` 절감 및 GitHub Actions `vars.ASSET_BASE_URL`/R2 시크릿 연결로 Pages ~39MB→1.1MB 실분리) — **JS 축소 부분 진행(`feat/sentinel-08-js`)**: 히어로 랜드마크 27종 빌더를 `src/landmarks/heroes/*.js` 26개 근접 지연 청크(Near+700m 프리페치, 도착 전 원거리 실루엣 유지)로 분리해 부팅 직후 받는 랜드마크 청크 31.6→14.3 KB, `SEOUL_DONGS`·지하철 50역 테이블을 `public/data/*.json`으로, 아바타·퀘스트·모바일 런타임 `<style>` 주입을 정적 CSS로 이전, 미사용 레거시 지형 경로(`initTerrainData`) 제거, `SEOUL_TOP15_META` 좌표 중복 22건을 `SEOUL_HERO_LANDMARKS` 단일 출처로 통합. 빌더 27종 지오메트리 바이트 동일 검증. `npm run perf`: bootJS 206.6→204.1 KB, totalJS 347.8→347.6 KB(분할 청크 gzip 오버헤드 ~4.6 KB 상쇄 후), 신규 `JS split` 게이트(boot/lazy 분리 집계·히어로 청크별 < 6 KB·합계 < 40 KB·랜드마크 코어 < 20 KB·투어 중 근접분만 로드 17/27). 기능·외형 무변경 조건에서 −20 KB는 미달(three.js 146.6 KB가 최소 렌더러 137.7 KB에 근접) — `totalJS < 300 KB`·GPU 커밋·R2는 미완
- [x] **[SENTINEL-09]** 프레임당 힙 할당 감축 (시청, Chromium CDP 256 B 간격, 정지·보행 각각 360프레임 × 3회, GC 회수 객체 포함). 정지 8.65→3.56 KiB/f (−58.8%), 보행 4.33→2.91 KiB/f (−32.9%), 동일 가중 평균 6.49→3.24 KiB/f (−50.2%). 최소 감축 기준 충족, 1.0 KB/f 목표는 미달. 상위 5개 경로는 교통 갱신, 지형 높이, 가로등 배치, 프러스텀, 가로등 도로 검사. 충돌·신호등·가로등·DEM 버퍼를 재사용하고 동일 카메라의 프러스텀을 공유.
- [x] **[SENTINEL-10]** 한강 교량(`반포·한강대교`) 공중 단절·이중 수면 도로·`세빛섬` 관통 충돌 해소 (① `scripts/build-han-bridges.mjs`가 10m DEM 수면 구간+교대 30m에서 5~13% 램프를 폭 3점 최저 지형까지 하강·지중 매입한 프로파일을 `src/han-bridge-data.js`로 생성, `src/hanriver.js`가 27교 29상판을 스윕(램프·난간 조명·교각) — 58단부 전부 접합, 반포 남단 156m@5%·한강대교 북단 82m@6.5% ② `src/chunk-worker.js` 교량 수면 회랑 도로 띠 분할 마스킹(잔류 0) + `src/traffic/index.js` 수면 간선 중 상판 위 120간선만 상판 고도 연동·170간선 마스킹(수면 주행 0) ③ 수상 랜드마크 평면 이격 자동 보정·검증(세빛섬 이격 95.3/97.8m) · Draw Call 3 유지·`dispose()` 추가 · `tests/han-bridges.mjs` PASS · 상판 고도/경사는 추정치, 잔여: 양화대교 북단 교대부 추정고 건물 1동 상판 하면 접촉 근거 확인)
- [x] **[SENTINEL-11]** 퇴화 초박형 빌딩 슬리버(`0.2~1m` 벽판·바늘 기둥) 및 창문 미표시 회색 고층 박스 일소 (① `src/footprint-metrics.js` `sliverReason`(면적<12㎡·최소 폭<2.5m·두께 2A/P<1.25m·h≥10m&h/폭>12)을 `scripts/audit-conflicts.mjs` 감사 게이트/`--fix`·`scripts/build-seoul-25gu.mjs` 인입 필터에 적용 → 30,338동 제거(688,443→658,105, 2,108청크 재기록, 고아 간판 106 정리, 겹침 0 유지) ② 회색 박스 원인=축정렬 AABB HLOD(풋프린트 대비 2.1배) + 중심 청크 단일 마스킹으로 미로드 이웃 블록 2,483개가 로드 청크 경계를 침범 → `hlod.bin` 13,292블록 회전 최소 외접 사각형 재정합(헤더 yaw flag, 하위 호환) + `src/streamer.js` 걸친 청크 참조 카운트 마스킹, `tests/perf-budget.mjs` 검증 갱신(위반 0) · 외벽 UV는 이상 없음 확인)
- [x] **[SENTINEL-12]** 한글 상가·지명 간판 좌우 반전(`DoubleSide` 뒷면 거울 텍스트) 수정 (`3bc4091` `gu_jungnang.png` 역상 `"소모보..."`, `gu_yangcheon.png` 역상 `"nognaY"` 확인 — `src/signs.js` 양면 렌더링 또는 내향 법선으로 도로 반대편에서 좌우 반전 노출, 외향 법선 정렬·단면(`FrontSide`) 또는 정방향 양면 2쿼드 적용) — 완료: `signs.js` 간판을 정면+배면(U 반전·역와인딩) 쿼드 동일 지오메트리 + `FrontSide`로 교체(Draw Call 증가 0), `zones.js` 게이트 현판 `FrontSide`, `subway.js` 배너 `!gl_FrontFacing` U 반전 셰이더 패치
- [x] **[SENTINEL-13]** Top-15 히어로 랜드마크 조형·배치 충돌 결함 6건 보정 (`__game.shot()` 시각 점검: ① `국회의사당` 상단 처마 링이 열주 상단에서 `~2m` 공중 분리·지붕 슬래브 누락 및 앞 잔디 고립 갈색 패치 ② `서울역` 우측 열주·광장 전면을 일반 박스 건물 2동(`서울역광장` 간판)이 가리고 광장 무텍스처 백회색 사막화 ③ `파크원(Parc1)` 붉은 철골 외골격(`exclusionRadius 82`) 내부/앞을 일반 오피스 건물이 가로막음 ④ `청와대` 정면 잔디 언덕이 본관 기단/계단을 매몰+야간 청기와 갈변 및 날개 처마 아래 1px 흰틈(서울역 정면 처마 동일) ⑤ `남산서울타워` 북서 사면 거대 검은 역전/부유 지형 메쉬가 타워 하부와 수목 절단 ⑥ `광화문` 2층 누각 역광 흑실루엣·홍예문 너머 일반 빌딩 노출 및 `63빌딩` 280m 강변 시야 청회색 안개+전면 회색 HLOD 프리즘 차폐)
  - 반영: 국회의사당 열주 상단에 닿는 지붕 슬래브 밑면 추가, 서울역 포티코 처마 접합 및 전면 중복 청크 건물 2동·간판 3개 제거, 청와대 날개 열주와 처마 사이 띠장 연결, 청와대·광화문 등 전통 지붕의 추녀마루를 기와 곡면에 밀착.
  - 후속 반영: 서울역 전면 광장에 기존 화강판석 PBR 적용, 청와대 야간 청기와 갈변과 광화문 누각 역광 완화. 남산의 검은 면은 지형을 각각 숨겨도 남고 청크 수목 인스턴스를 숨기면 사라졌다. 임도 중심선에서 61m 떨어진 기존 감사 시점을 임도 위로 옮겼다.
  - 잔여 5건 재감사: 의사당 갈색 보행로는 중성색으로 보정, 파크원 앞 BNK금융타워 식별·보존, 청와대 계단의 DEM 관통 0/48, 홍예문 너머 흥례문의 사무실 창문 무늬 제거, 63빌딩 280m HLOD 전면 차폐 미재현 및 촬영 모드 맑음 전환 안개 거리 복원. 시점·출처·남은 시각적 한계는 [거리뷰 감사](../../audit/streetview.md#sentinel-13b-잔여-시점-재감사)에 기록.
- [x] **[SENTINEL-14]** 야간(TOD=2) 도로·지형·광장 암흑 해소 및 기존 히어로 조명 연결. 하늘 방향과 기존 달빛 방향광을 분리하고 야간 지면 조도 하한과 히어로 발광 정점색을 적용했다. 동일 __game.shot 전경(1280×720, x 100–1179/y 550–699)의 순흑 픽셀 비율은 광화문 100→0%, 시청 86.42→0%, DDP 94.13→0%, 남산 97.70→2.19%. 새 조명 객체·렌더 패스 0, build·충돌 감사 0건·perf 통과(기본 Draw Call 108).
- [x] **[SENTINEL-14a]** 주간 외곽 자치구 단지·이면도로 공터의 백회색 지표와 DDP 알루미늄 패싯 스무딩 보완. `src/chunk-format.js` 공용 `COVER_COL`(시가지 0: 0.60→0.43, 바위·광장 6: 0.55→0.46 선형)과 세계좌표 `groundMottle`(40m+110m value noise 밝기 0.84~1.06, 60m 잡초 녹색 최대 22%)을 근거리 타일 worker·원거리 개요가 공유(타일 경계 연속, 추가 DC 0). `curvedShell` 윗면을 중앙차분 해석 법선+정점별 음영(`pushQuadSmooth`)으로 바꾸고 DDP 분할 14×10→28×20. 도봉 창동 정오 시점 하단 160px 휘도>170 백회색 비율 85.1%→0.6%, DDP 삼각 패싯 소거(동일 `__game.shot`). 기본 DC 101, totalJS 355.3KB.
- [x] **[SENTINEL-14b]** 서울식물원 온실 내부 바닥: 단색 원판 캡을 극좌표 판석 동선(중앙 링·방사 4방향·외곽 순환로) + 0.32m 융기 식재 화단(경계석) + 중앙 수경 원으로 교체(`buildGreenhouseFloor`, 배치는 추정 — 실측 평면도 미확보, 기존 stone/accent 버킷·추가 DC 0, Greenhouse 74 calls 유지).
- [ ] **[SENTINEL-14d]** 서울식물원 온실 내부 동측(화면 우측)에 밝은 회색 면이 바닥 위로 돌출 — 지형/도로 메시가 기단(plinthTop 0.45m)보다 높은 지점으로 추정, 원인 미확인.
- [ ] **[SENTINEL-14c]** 시가지 지표 얼룩이 근거리(<60m)에서는 잘 안 보임 — 기존 `installRoadDetail` 류 셰이더 디테일을 `terrainMat`에 0 DC로 확장 검토(텍스처 1장 이내, 번들 예산 totalJS<360KB 여유 4.7KB 유의).
- [x] **[SENTINEL-15]** (2열 그리드 + 헤더 전폭, 1280×720·960×540에서 버튼 16개 전부 표시·스크롤 0·HUD 겹침 0) `#jump` 우측 바로가기 목록 세로 클리핑(`108~163px`) 해소 (`1280×720` `scrollH 516 > clientH 408`, `960×540` `416 > 253`으로 하단 4개 대학 버튼 스크롤 숨김; HUD 겹침은 `0`건 유지하며 2열 콤팩트/접이식 레이아웃 개선)

## 🚨 [SENTINEL] 09:34Z Red-Team 감사 최우선 수정 (회귀·성능·시각)
- [x] **[SENTINEL-01]** `npm run perf` 실패 수정 · 25구 실청크 충돌 감사 확장 · CI 게이트 강화 (`scripts/audit-conflicts.mjs`를 `public/chunks/c_*.bin` 2,624청크 전역 크로스청크+1.5m 차도 샘플링 감사/`--fix`로 확장 및 `scripts/build-seoul-25gu.mjs:437` 1.5m 샘플링+캠퍼스 체크 반영, `--fix`로 충돌 건물 12,170동·캠퍼스 도로 1건·HLOD 74블록 정리해 688,497동·0 conflicts/0 non-bridge road 달성, `.github/workflows/ci.yml`에 `perf-budget`+gzip 번들 상한 추가)
- [x] **[SENTINEL-02]** S-Map `X` 건물 투명화(Cutaway) 무동작 버그 및 4대 캠퍼스 동기화 (`src/environment.js:82-98` `.needsUpdate=true` 복원 + `zero-hitch.js` 부팅 반투명 셰이더 변형 사전 예열로 `0 recompile` 반투명(`0.34`, `depthWrite=false`) 전환 및 `src/main.js` `zones` `isCutaway` 연동 · `perf-budget.mjs` 검증 완료)
- [x] **[SENTINEL-03]** 원거리 HLOD(`hlod.bin` 13,378블록) 활성 `Near`/`Mid` 청크 중첩 컬링 제거 (`src/streamer.js` `buildHLODMesh` 청크별 인스턴스 인덱스 인덱싱 + `setChunkMasked` zero-scale 마스킹으로 활성 청크 로드·evict 시 즉시 가시성 전환, SNU 118·CityHall 323 마스크/0 violations 검증)
- [x] **[SENTINEL-04]** 500 km/h 고속 비행 시 GPU 커밋 스파이크(`maxCommitMs 11.4~16 ms > 1.8 ms`) 해소 (`src/chunk-worker.js` `computePosBoundingSphere`+`trees0/1/trunk` 행렬 오프스레드 선계산, `src/signs.js` `144×36` 인셋 `fillRect`+분할 `createSignChunkTask`, `src/streamer.js` 청크 커밋/간판 프레임 분리(`committed===0`)로 `maxCommitMs 1ms`·`overBudget 0` 달성)
- [x] **[SENTINEL-05]** 전체 JS 번들 `354.7 KiB gzip > 300 KB` 초과 및 11~14s 부팅 최적화 (`src/earcut.js` 분리로 `chunk-worker.js` `three` 의존 제거(`32.6→8.9 KB`), `src/main.js` 7개 서브시스템 프록시·지연 동적 임포트+`src/zones.js` `GLTFLoader`/`MeshoptDecoder` 동적 로드, 미사용 `src/rpg-quests.js`·`src/vehicles.js` 제거 → `entry 47.0 KB`/`bootJS 245.4 KB`, `boot 6189ms`)
- [x] **[SENTINEL-06]** 지하철 50개역 지상 캐노피·폴대 차도/중앙버스전용차로 침범 보정 (`src/subway.js` 역 중심 교차로 좌표를 최근접 차도 반폭+2.5m 바깥 보도로 오프셋 스냅해 신림역·시청역 차도 위 폴대/캐노피 돌출 제거, 50개역 `roadViolations=0`)
- [x] **[SENTINEL-07]** 960×540 HUD UI 겹침 · 미니맵 글자 비대화 · `shot()`/`구` 판별 오차 수정 (`index.html`/`src/subway.js`/`src/quests/index.js` HUD 0겹침; `src/map.js` 로컬 벡터 도로/라벨·지연 `bigBase` 분리; `src/main.js` `shot()`/`teleport()` 즉시 갱신 + `src/districts.js` Voronoi 자치구 판별 및 25구 112 `-동` 보강)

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
- [!] **T11** `scripts/fetch-building-hub.mjs`: 공공데이터포털 건축HUB 건축물대장 추가 속성(승강기·세부 외장재) 보강 (`scripts/check-apis.mjs` `DATA_GO_KR_API_KEY` HTTP 403 `SERVICE_KEY_IS_NOT_REGISTERED_ERROR` · 재등록 필요)
- [x] **T12** 서울 25개 구 실제 1층 상가 한글 간판 **27,082개**(원천 105,773건, 고아 1,528건 프루닝 완료 `orphanSigns 0`) 연동 및 단일 Draw Call 간판 아틀라스(`src/signs.js`) 완료
- [!] **T13** `scripts/fetch-seoul-tgis.mjs`: 서울 열린데이터광장 T-GIS 차선·중앙버스전용차로·가로수·따릉이 수집 및 청크 인스턴싱 (`scripts/check-apis.mjs` `SEOUL_OPEN_API_KEY` HTTP 403 `Forbidden by Agent Access Policy` · 네트워크 허용 필요)
- [x] **T14** 정사영상 옥상 대표색 추출 파이프라인 및 Poly Haven CC0 외벽/도로 PBR 텍스처 아틀라스 고도화 (Poly Haven CC0 512×512 WebP PBR 9장 `459.5 KiB`·`docs/ASSETS.md` SHA-256 출처 등재, `wall/glass/shop/road` PBR 업그레이드+`initTexture` 예열·추가 Draw Call 0, `b.flags` 상위 6비트(`2..7`) 16색 `ROOF_PALETTE` 0바이트 청크 오버헤드, `scripts/sample-rooftop-colors.mjs` `--ortho-dir`+`--calibrate-chunks`로 25구 688,466동 적용 완료)
- [x] **T15** 서울 25개 구 전역 V-World(`682,298동`) + Overture(`18,369동`) 총 **700,667동** 무충돌 병합(한옥 `24,440동` 포함, 여의도·노들섬·밤섬·뚝섬 보존) 및 `audit-conflicts.mjs` 0건 달성

## Week 3 — S-Map·거리뷰 리얼리티 & 서울 랜드마크 50선
- [x] **T16** 서울 핵심 랜드마크 히어로 모델 Top 15 (16개 거점 — 롯데월드타워, 남산서울타워, 63빌딩, IFC·파크원 2거점, 광화문·경복궁 3홍예문 보행통과, DDP, 서울역, 국회의사당, 시청, 예술의전당, 코엑스, 잠실주경기장, 세빛섬, 월드컵경기장, 청와대) — 7-PBR-버킷 공유(`src/landmarks/index.js`, `10.08 KB gzip` 지연 청크), 2-Tier Near/Far 스카이라인 LOD, Zero-GC 프러스텀 컬링, S-Map Cutaway/TOD 연동 및 `audit-conflicts` 0건 검증 완료
- [x] **T17** 기존 서울 대학 RPG 캠퍼스 합류: `seoultech-rpg`(노원 38동·붕어방), `UOS-rpg`(동대문 50동), `knsu-rpg`(송파 10동·88기념탑)를 `src/zones.js` + `public/zones/*.json` 4-DC PBR 스트리밍·로컬 DEM 높이·동적 충돌·무누수 회수·원격 하늘 동기화로 서울 월드 좌표에 통합 완료
- [x] **T18** S-Map 영감 지하철 출구 진입 및 지하 승강장 Cutaway(`src/subway.js`: 역 입구 `G`키로 열리는 스크린도어·4량 전동차 진입/정차/출발 애니메이션, `3 Draw Calls`) 완료
- [x] **T19** 실시간 서울 날씨(맑음/박무/비/눈) 및 S-Map식 한강·산악 고도별 바람길 3D 유선(`src/weather.js`, `N`키) 완료
- [x] **T20** 25개 구 핵심 사거리 S-Map/로드뷰 `__game.shot` 순회 감사 (**25/25 완료**: 9차 **강서·구로·금천·양천·은평·강북·도봉·강동** 16시점 감사 — 고척스카이돔 OSM `way 258637347` 실측 외곽 히어로 모델(외곽 압출 외벽+내접 돔 62m·동일 다각형 충돌) + `exclusionPoly` 외곽 배제·꼭짓점 교차 검사로 돔 내부 10동 제거(`688,456동`), 구로디지털단지·남구로·증산·미아사거리·꿈의숲 자치구 오판별 5건 교정(83/83, Codex 레드팀 9건 반영), 감사 러너 HUD `#where` 수집·Windows `python` 런처 대응; 이전: 송파·영등포·종로·중·강남·서초·용산·관악·마포·성동·동작 + **광진·동대문·노원·서대문·성북·중랑** 8차 감사 완료 — 한강 수면 와인딩/수위(`3.55m`)+동부 교량 제방 접안, `HanMainMask`+`p25` 지류 하천 43,027셀(`중랑천` 15m 협곡 해소), `PARK_BOXES` 어린이대공원/독립공원/용마폭포공원 녹지 복원, `UOS`/`SeoulTech` 캠퍼스 수목 배제+도로 좌우연석 밀착, 외벽 `12.5m` 고아 간판 1,680건 추가 정리(`25,402건`), `+26개 -동` HUD 정합, `SENTINEL-04` 500km/h 커밋 스파이크 해소(`0.3ms`); `DISTRICTS.md` 25구 `audited` 갱신)
- [x] **T20a** 도봉산역 장대 매스 3개를 기존 풋프린트 기반 개방형 지붕으로 보정. OSM의 1호선 승강장 624700677–680과 7호선 역사 201236014, 서울시 시공·지붕 개량 기록으로 용도를 확인했다. 높이는 사진 비교용 근사치이며, 근접 촬영에서 기존 장대 충돌체가 기둥 충돌체로 바뀐 것을 확인했다. [출처와 보정 범위](../ASSETS.md#dobongsan-station-platforms-t20a)
- [x] **T20b** SGIS 25개 자치구 경계의 점-다각형 포함 판정을 우선 적용했다. 장월초 정류장(37.62347, 127.0486)은 성북구, 경계 건너(37.62400, 127.04900)는 강북구로 회귀 검증했다. 가좌·DMC의 기존 점 기대값은 원천 경계와 일치시켰다. [경계 출처 및 가공 방식](../ASSETS.md#seoul-district-boundaries-t20b)

## Week 4 — RPG 게임플레이 · 대중교통 AI · 아바타/탈것
- [x] **T21** `univ-rpg-template` Quaternius 모듈러 아바타(`avatar-assets/` 84종 파츠·8프리셋) 이식 및 우측 라이브 커스터마이징 UI(`src/avatar/index.js`, `Shift+K`/`K` 스킨 전환, 단일 Draw Call 얼굴 병합, `Skeleton.dispose()` 무누수 스왑) 완료
- [x] **T22** `gwanak-rpg` 차량 플릿(`avante`, `grandeur`, `ioniq5police`, `roadster`, `shuttle`, `pcx`) + 경비행기/헬기/낙하산 물리 업그레이드 (차고 `V` · 경광등 `L` · 낙하산 `P`/공중탈출)
- [x] **T23** 서울시 버스 노선·배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동 (`src/traffic/index.js`: 간선 파랑·지선 초록 AI 버스 12대 + 해치택시·세단·SUV 20대 + 582개 교차로 3색 신호등 연동, 7 InstancedMesh Draw Calls, `B`키 탑승/하차)
- [x] **T24** 서울 지하철 1~9호선 + 신분당선 **50개 거점역** 지상 출구 캐노피(`2 Draw Calls`) 및 초성 검색 노선도 급행 환승(`src/subway.js`, `U`키) + 큰 지도(`M`키) 초성 검색 완료
- [x] **T25** RPG 핵심 루프(`src/quests/index.js`, `J`키): 25개 구 탐험 도감(`univ.passport.v1` XP 연동), 택시·실상가 배달·T23 버스 노선 직업 퀘스트, 8대 명소 사진 미션(실시간 스냅샷), S-Map 영감 "한양도성·육조거리 타임머신" 3D 성문 특별 퀘스트 완료

## Week 5+ — 멀티플레이어 · 모바일 · 지속 고도화
- [x] **T26** GitHub Pages(`yj-yu.github.io/seoulworld-rpg/`) 자동 배포(`.github/workflows/pages.yml`) + `univ-rpg` 공용 서버(`wss://univ-world.youngjae4yu.workers.dev/ws`) 멀티플레이어 및 `univ.passport.v1` 여권·`univ-rpg` 허브 카탈로그 공식 연동 완료
- [x] **T27** 대용량 확장 시 Cloudflare R2 청크/GLB 분리 배포(`VITE_ASSET_BASE_URL`) 자동화 (`src/streamer.js` `assetUrl` 슬래시 정규화·`public/_headers` `/zones/*.json` CORS·`vite.config.js` `SPLIT_R2_ASSETS=1` `1.1MB` Pages 분리·`scripts/r2-deploy.mjs` SHA-256 차분 증분 업로드/CORS 정책 생성·`pages.yml` 자동 전환 완료)
- [x] **T28** 모바일 터치 듀얼 조이스틱 + 상황별 액션 버튼 + 저사양 WebGL 자동 폴백(`src/mobile-touch.js`, 모바일 Draw Calls `116 < 120`) 완료
- [ ] **T29** 25개 구 전수 `real-world-reconstruction` 거리뷰/S-Map 주간 순회 개선 루프 상시화

## 기본(청크) 건물 품질 — 사용자 요청 2026-12-07 (REALISM/ASSETS 자동 루프와 비중첩: `src/chunk-worker.js` 지오메트리만)
- [x] **T30** Near LOD 기본 건물 외벽: 최상단 0.9m 무창 코핑 띠(잘린 반쪽 창문 줄 제거, 커튼월은 금속톤) + 지반 3.2m 접촉 음영 행(하단 0.62배). 정점색·단색 텍셀만 사용, 추가 DC/셰이더 0. 최밀집 청크 `c_-17_17` 삼각형 108만→126만, 힙 122~143MB(<450MB).
- [x] **T32** 판상형 아파트 무창 측벽: `k=1`·h≥15·비유리 건물에서 최장변 방향 장축 기준 종횡비 ≥1.8이면 장축에 수직이고 폭×1.25 이하인 변을 무창 측벽으로(u=단색 텍셀 0.06, 벽색 0.94배, 야간 발광 없음). 정점 추가 0·DC 0, 전 LOD 동일. 대상 1.44만 동/측벽 변 9.6만(전체 아파트 2.9만 동 중). 노원 상계·도봉 창동 `__game.shot` 확인.
- [x] **T33** 저층 주거 평지붕 옥상 소품(장식용 결정론적 배치, 실측 아님): `k=2` 또는 `k=1`&h<15, 6≤h<20, 비기와·지붕 40㎡↑ 건물에 물탱크 70%(1.2~2.0m, 스테인리스·청색 FRP·연녹·백색)·실외기 35%, 지붕 가장자리 여유 확인(`insideWithMargin`). Near LOD 전용·추가 DC 0, perf 장면 tris 1.10M→1.13M(+3%). 망원동 항공 시점 확인.
- [x] **T31** (검토 결과 미적용) Mid LOD 코핑 띠: 최밀집 `c_-17_17` 기준 Mid 링 외벽 변 15만~24만 → 정점 +60만~95만(약 25~40MB) 대비, 900m+ 거리에서 0.9m 띠는 720p·FOV60 기준 0.6px 이하로 비가시. Near 전용 유지.
- [x] **T34** `__game.shot()` 반환값에 `insideBuilding` 추가(카메라 지점이 Near 청크 건물 풋프린트 안 또는 벽 0.3m 이내, 랜드마크 풋프린트는 의도된 실내 시점이라 제외) + `scripts/audit-streetview.mjs` 표에 `⚠ camera inside/against building`·요약 경고. 기존 감사 시점 전수(정오) 결과 3곳 적발: magoknaru, geumcheon-office, omokgyo.
- [x] **T37** 감사 시점 좌표는 역 단위 근사치(audit/streetview.md 근거도 카카오맵 지점 링크)라 원 좌표는 그대로 두고, `shot()`이 건물 안/벽 밀착이거나 화각(±40°) 앞 15m가 막히면 2~60m 나선 탐색으로 가장 가까운 트인 바깥 지점으로 옮기고 `movedOut`(m)을 반환·감사표에 `↪ moved Nm` 표시. 결과: magoknaru 4m·geumcheon-office 10m·omokgyo 8m, 경고 0건.
- [x] **T36** 원인: 기본 건물 지오메트리가 아니라 원거리 HLOD 박스(InstancedMesh)의 GPU 갱신 누락. 해당 블록(#8438, c_-15_24)은 CPU에서 숨김(스케일 0)인데 GPU 행렬이 옛 값이라 Near 유리 커튼월 장변을 무창 단색 박스로 덮음(유리 재질 자홍색 치환·인스턴스 수 이분 탐색으로 특정, 강제 전체 업로드 시 소거). `setChunkMasked`의 부분 updateRange 업로드를 항상 전체 업로드로 변경(마스킹 변경 프레임당 ≈0.85MB 1회). 부분 범위가 갱신을 잃는 정확한 경로는 미확정. 금천 시점 가운데 고층 건물의 무창 면도 함께 해소.
- [x] **T36a** (1차 조사 종료 · 코드 변경 없음 · T37로 병합) 금천 유리 건물 무창 면: 감사 시점(geumcheon-office, snap 15)에서는 3회 모두 재현되지만, 이 시점은 T34 `insideBuilding` 경고 대상(카메라가 건물 안). 50m 남쪽 시점·별도 촬영(HLOD 표시/숨김 양쪽)에서는 같은 면에 유리 창 띠가 정상. 해당 면 UV(63칸×14층, 1.6m/3.8m)·이방성(최대 16, 설정 8)도 정상 → 기본 건물 지오메트리 결함 아님으로 판단, 시점 보정(T37) 후 재확인.
- [x] **T47** 워커 바이트 절감: 단색 세로 사각면(코핑·필로티·발코니 앞면·box 면)을 공용 `wq()`로 통합. 출력 동일성: 구로 시점 Near 청크 메시 119개·정점 1,203,101의 순서 무관 해시가 수정 전 2회·수정 후 모두 `9e164925`. 절감은 worker gzip 83B뿐(gzip이 반복을 이미 압축) — 바이트 확보 수단으로는 한계, totalJS 상한(360KB, 통합 기준값) 재검토가 필요해 BLOCKED에 기록.
- [x] **T44** 다세대 모임지붕(절차적 추정): 4각·모서리 직각(±10°)·변 4m+ k=2·9~20m Near 상세 건물 중 해시 30%에 모임지붕(용마루 장축, 높이 min(2.4m, 단변×0.3), 데이터 지붕색·경사면 음영). 해당 건물은 물탱크·실외기 생략, 옥상 충돌 높이 = 지붕 중간(+rise/2). tris 1,256,873 → 1,255,899(탱크 생략분 상쇄), DC 0. worker 13.6 → 14.1KB, totalJS 359.0KB(여유 1.0KB) — 다음 워커 기능 전에 여유 확보 필요.
- [x] **T48** 저층 공장·창고(k=6, 4~12m, 직사각형) 박공지붕(절차적 추정): 장축 용마루, 박공벽은 외벽색, 지붕은 강판 청색/회색 — T44 모임지붕 코드 공유. → 완료: 서울 전체 k=6 5,417동 중 4~12m 사각형 1,290동 적용(전부, 절차적 추정 플래그는 코드 주석). 성수(c_14_5) 확인. worker +0.1KB.
- [x] **T49** reviewer(Codex) main 리뷰(.team/reviews/main-2026-12-07.md) 반영: ①경사 지붕 착지 높이를 용마루 거리로 계산 ②콤보를 충돌체 단위로 ③낙하산 지면 착지 시 콤보 초기화 ④localStorage 타입 검증 ⑤shot() 시야 판정을 실제 pitch·FOV로, snap=0이면 내부일 때만 이동 ⑥det 표시를 청크 사각형 최근접 거리로. → 완료(important 1~5 + nit 2). 브라우저 재현: 경사 지붕 용마루 착지 27.17m=용마루, 처마 쪽 26.30m=기대값, 같은 지붕 왕복 콤보 0건, 건물 간 콤보 ×2·×3 유지, tanks에 `{}` 저장돼도 예외 없음. det 표시 반경은 DC 유지 위해 청크 사각형 180m.
- [~] (2026-12-07 08:41Z @snupi-5090-1) **T52** reviewer 재검토(.team/reviews/main-2026-12-07-recheck.md) important 3건: ①모임지붕 끝면을 평면식으로(용마루 거리 원뿔 근사 제거) ②콤보 '같은 건물' 판정을 경계 상자 겹침 대신 건물 식별(물탱크는 소속 건물 좌표 bx,bz) ③shot 시야 판정을 실제 pitch 시선 높이로.
- [ ] **T50** (게이트 정책) 모바일 DC < 120 측정 시나리오 없음 — perf-budget은 데스크톱 장면만, 120은 출력용 목표. avatar 시나리오 데스크톱 121~125. 모바일 뷰포트·설정 시나리오 추가 여부는 오케스트레이터 결정(BLOCKED).
- [ ] **T51** 리뷰 nit 잔여: 직각 근사 박공 용마루 끝 0.15m 돌출·박공벽 법선, 저장 불가 세션의 도감 통계 불일치, 절차적 추정 외벽(필로티·지붕형)을 출력 데이터에서 구분하는 플래그.
- [ ] **T45** (재질 영역 · REALISM 루프 협의 대상) 야간 창이 전부 똑같이 켜짐(100% 점등): 야간 발광 맵에 창 단위 점등/소등·색온도 변화를 넣어야 함(`streamer.js` 발광 텍스처/셰이더). 워커 쪽은 건물별 u 오프셋으로 패턴 다양화 가능 — 텍스처가 바뀌면 연동.
- [x] **T46** 근거리 디테일 LOD: T38~T43 디테일(필로티 기둥·발코니·코어 옥탑·물탱크)은 Near 전 반경(850m)에 생성돼 원거리 Near 청크에서 1px 이하 낭비(tris 누적 +11%). 'near' 판정이 streamer 곳곳에 있어 3번째 등급 추가는 신중히 설계할 것. → 완료: 발코니·코어 옥탑·물탱크·실외기를 별도 `det` 메시로 분리, zero-hitch `cullChunkDetails`가 청크 중심 450m 밖이면 숨김(충돌체는 그대로). perf 장면 삼각형 1,255,899→1,148,848(−8.5%), DC 102→105(+청크당 1, 상한 120 이내), 번들 +69B.
- [x] **T43** 탑상형 아파트 발코니: T42 난간 띠 조건을 판상형 한정에서 k=1·15m 이상·유리 제외 아파트 전체(6m 이상 변, 판상형 측벽 제외)로 확대. 대상 판상형 1.44만 + 탑상형 1.48만 동. 관악 탑상형 밀집지 촬영 확인. tris 1,173,904 → 1,256,873(+7.1%, T30 때 최밀집 수준 1.26M과 동일), DC 102, perf PASS. 다음에 삼각형을 늘리는 작업은 이 증가분을 감안할 것.
- [x] **T42** 판상형 아파트 발코니 난간 띠(절차적 추정): T32 판상형 아파트 장변(측벽·6m 미만 변 제외)에 2층부터 층마다 1.2m 난간 띠를 0.2m 돌출(앞면 + 어두운 밑면, 무창 단색 텍셀, 밝은 톤) → 아래 창 절반을 가려 층마다 이어지는 발코니 입면. 첫 시도(0.9m·벽색 근접)는 창 사이 벽에만 걸려 약해 조정. tris 1,156,096 → 1,173,904(+1.5%), DC 0, worker 13.6KB.
- [x] **T41** 워커 번들 여유 확보: `src/earcut.js`(mapbox/earcut 3.0.2, ISC)에서 워커가 쓰지 않는 구멍 처리 함수 6개 제거(워커 전용 경량판, holeIndices 무시). 원본과 전 청크 2,624개·건물 65.8만 폴리곤(삼각형 344만) 삼각화 결과 완전 동일. worker gzip 13.8 → 13.4KB(여유 1.6KB), totalJS 358.4 → 358.0KB, tris 동일.
- [x] **T40** 판상형 아파트 옥탑 코어 반복(절차적 추정): T32 판상형 판정(종횡비 ≥1.8) 아파트는 축정렬 중앙 상자 대신 장축 방향 회전 상자(6m×측폭 55%×3.2m)를 약 24m마다 N개 배치, 상자가 풋프린트 안쪽일 때만. `box()`에 축 벡터 인자 추가(기본값은 기존과 동일). tris 1,155,726 → 1,156,096(+370), DC 0, worker 13.8KB.
- [x] **T39** 필로티 기둥: T38 필로티 띠 양끝 0.35m(인접 변과 합쳐 모서리 기둥) + 9m 넘는 변 중간 0.5m를 벽색(×0.86) 기둥으로, 2.5m 미만 짧은 변(곡선 모서리 분할)은 통째로 기둥 처리해 꼭짓점 줄무늬 방지. 색 분할만(오목 들여쌓기 없음). 측정: tris 1,133,358 → 1,155,726(+2.0%), DC 0, worker 13.6KB.
- [x] **T38** 다세대·빌라 1층 필로티(절차적 표현 — 실측 아님, 추정): k=2·9~20m·Near 상세 외벽 건물 중 결정적 해시 50%의 1층 AO 행(지반~3.2m)을 무창 단색 텍셀(0.06)+어두운 톤 `lin([0.3,0.3,0.31])`으로, detail=2로 셰이더 석재 기단 제외 → 바닥까지 빈 주차 공간처럼 보임. 큰길 상가 1층 면은 기존대로 상가 유지. 대상 약 7.8만 동(조건 충족 15.7만 동, 전체의 23.8%). 정점·삼각형 증감 0(창문 하단 정점을 필로티 정점으로 대체), DC 0, worker 13.5KB.
- [x] **T35** 창문 층 간격 건물별 보정: 외벽(코핑 제외) 높이를 `round(높이/공칭 층고)`개 층으로 나눈 층고로 v 매핑 → 데이터 h(층수×3.5m)와 공칭 층고(주거 3.1·아파트 2.9 등) 불일치로 생기던 맨 위 잘린 창문 줄 제거. 전 LOD 적용, 정점·DC·tris 변화 0(1,133,358 동일).
- [x] **[FUN-01]** 기본 건물 옥상 착지 + 자치구별 옥상 도장: `ChunkCollider.roofAt()`(Near 청크 건물만, Zero-GC)로 걷기 중 옥상을 지면으로 취급(0.6m 단차), 낙하산 하강 중 옥상 통과 시 착지(fleet 미수정). 지면 +8m 이상 옥상에 처음 내리면 `🏙️ 옥상 착지! ○○구 첫 옥상 도장 (Hm) · n/25구`, 더 높은 옥상은 최고 기록 경신(`localStorage seoulworld.rooftops.v1`). DC 0.
- [x] **[FUN-02]** 퀘스트 창(J) 상단 통계에 `옥상 n/25`, 25구 도감 카드마다 `🏙️ 옥상 Hm` / `옥상 미도장` 표시(`seoulworld.rooftops.v1` 읽기, `src/quests/index.js` renderModal만 수정).
- [x] **[FUN-03]** (축소 구현) 구 최고층 기본 건물 옥상 칭호: `scripts/build-roof-records.mjs`가 청크 데이터에서 25구별 최고층 일반 건물(h·중심)을 `public/data/roof-records.json`(902B)으로 생성, 첫 옥상 착지 때 1회 지연 로드. 해당 건물 중심 40m·높이 ±3m 이내 착지 시 `👑 ○○구 최고 옥상 정복! (Hm) · 칭호 n/25`, 퀘스트 도감 카드에 👑. 360° 지명 라벨은 번들 여유(2.6KB) 때문에 제외 → [FUN-04]로 이관.
- [x] **[FUN-04]** 구 최고 옥상 칭호 직후 6초 360° 전망 회전(`updateCamera`, 이동 키 입력 시 즉시 종료) + 그동안 지명 라벨 최대치(10) 표시. 별도 청크 없이 main.js ~0.1KB(totalJS 357.6KB).
- [x] **[FUN-05]** 옥상 연속 착지 콤보: 지면을 밟지 않고 서로 다른 기본 건물 옥상에 연달아 착지하면 `🦘 옥상 연속 착지 ×N`, 최고 기록 저장(`seoulworld.roofhop.best.v1`), 지면에 닿으면 초기화.
- [x] **[FUN-08]** 옥상 콤보 목표감: 퀘스트 창(J) 통계에 `옥상 콤보 최고 ×N`, 콤보 토스트에 기록 미달이면 `(최고 ×B)` 표시.
- [x] **[FUN-09]** 물탱크 수집 목표감: 퀘스트 창(J) 통계에 `물탱크 n`, 10개 단위 돌파 시 `🛢️ 물탱크 n개 돌파!` 강조 토스트.
- [ ] **[FUN-10]** 아파트 발코니 난간(T42)을 디딤판으로: 0.2m 돌출 띠 위에 착지 가능하게 해 아파트 외벽 오르기 — 충돌체 형식 확장 필요, 큰 조작 변화라 IDEAS 검토 후.
- [ ] **[FUN-11]** 필로티(T38) 아래에 들어가면 비·햇빛 피함 표시(날씨 비일 때 '☂️ 비 피함') — weather 모듈 연동.
- [x] **[FUN-12]** 옥상 콤보 누적 낙차: 콤보 토스트에 그 콤보 동안 옥상→옥상으로 내려온 높이 합 `↓Nm` 표시(높은 곳부터 연쇄할수록 커짐).
- [x] **[FUN-13]** 물탱크 점프대: 물탱크 위에서 점프하면 도약력 6→10(최고점 0.9m→2.5m) — 옆 건물의 한 층 높은 옥상으로 오를 수 있음.
- [ ] **[FUN-06]** 야간(TOD 밤)에 불 켜진 창이 가장 많은 기본 건물 옥상에 처음 오르면 '야경 명당' 도장 — 창 발광 데이터 재사용, 번들 여유 확인 후.
- [x] **[FUN-07]** 옥상 물탱크 정복: T33 물탱크를 Near 충돌체에 `tank` 플래그로 등록(걸어서 들이받으면 막힘, 점프로 올라섬), `ChunkCollider.lastRoof`로 착지 대상 판별, 처음 올라선 물탱크마다 `🛢️ 물탱크 정복! · n개째`(`seoulworld.tanks.v1`, 위치 키 최대 500). 점프로 오를 수 있게 물탱크 높이를 1.0~1.42m → 0.8~1.08m로 조정(실제 옥상 FRP 탱크 범위 내 장식값). tris·DC 변화 0.
