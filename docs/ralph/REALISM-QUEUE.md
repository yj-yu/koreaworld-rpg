# Seoul World RPG 극사실 PBR · 거리/공원 소품 · 환경 자율 큐 (`REALISM-QUEUE`)

표기: `[ ]` 대기 · `[~]` 진행 중 · `[x]` 완료 · `[!]` 블로커(사유 기재)

이 파일은 **왼쪽 Herdr 창 전용 Worktree(`feat/auto-realism`)**에서 도는 2번 자동 루프용 백로그입니다.
오른쪽 창의 랜드마크 루프(`feat/auto-3d-assets` · `src/landmarks/index.js`)와 파일 충돌을 원천 차단하기 위해 **`src/landmarks/index.js`는 절대 수정하지 않고**, **`public/textures/`, `src/props/`, `src/streamer.js`, `src/hanriver.js`, `src/environment.js`, `docs/ASSETS.md`** 영역만 담당합니다.

---

## 절대 규칙 (매 회차 필수 준수)
1. **충돌 원천 차단**: `src/landmarks/index.js`, `docs/ralph/ASSETS-QUEUE.md`, `public/chunks/*.bin`은 이 루프에서 수정하지 않습니다.
2. **성능 예산 엄수 (`CLAUDE.md` §3)**:
   - Draw Calls: 데스크톱 `< 220`, 모바일 `< 120` (모든 반복 소품은 반드시 `InstancedMesh` 배치)
   - 초기 코어 + 첫 3×3 청크 `< 8 MB`, 신규 모듈은 `src/main.js`에서 지연 동적 임포트 유지
   - 모든 신규 지오메트리/머티리얼/텍스처는 `dispose()` 경로 연결 (메모리 누수 `0`)
   - 차도 침범/건물 겹침 `0건` (`node scripts/audit-conflicts.mjs`)
3. **CC0 / 라이선스 · 출처 보존**:
   - 외부 PBR 텍스처/GLB는 검증된 CC0(Poly Haven, KayKit, Kenney, Quaternius 등)만 사용.
   - 추가한 모든 외부 파일은 `docs/ASSETS.md`에 원본 URL · 라이선스 · 포맷/용량 · SHA-256을 반드시 기록.
   - S-Map / 카카오 로드뷰 / 네이버 거리뷰는 눈 대조 참조 전용(무단 스크래핑·저장 금지).
4. **검증 게이트**: `npm run build` + `node scripts/audit-conflicts.mjs` + `npm run perf` 전부 통과 후 이 파일의 완료 항목을 `[x]`로 바꾸고 하단 진행 로그 1줄 추가.

---

## 극사실화 백로그 (`R01` ~ `R10`)
- [x] **R01** **Poly Haven CC0 추가 실사 PBR 맵 팩 (한옥 기와 · 화강석 · 보도 화강암 · 수피)** — `public/textures/` 512×512 WebP(추가 `< 300 KiB`), `docs/ASSETS.md` SHA-256/CC0 등재, `src/streamer.js` 연결(추가 Draw Call `0`)
- [x] **R02** **서울 보도 가로등 + 야간 발광 `InstancedMesh` (`src/props/streetlights.js`)** — 주요 간선도로 보도 스냅(차도 침범 `0건`), TOD 노을/야간 점등 연동, 추가 Draw Call `<= 2`, `dispose()` 완비
- [x] **R03** **서울 버스정류장 쉘터 + BIS 안내판 `InstancedMesh` (`src/props/bus-stops.js`)** — `src/traffic/index.js` 53개 정류장 좌표 연동, 보도 정렬 + 야간 조명, 추가 Draw Call `<= 2`
- [x] **R04** **서울 보도 거리 소품 팩 (볼라드 · 안전펜스 · 소화전 · 가로수 보호판, `src/props/sidewalk-props.js`)** — 주요 교차로·지하철 출구 인근 보도 배치, 추가 Draw Call `<= 3`, 차도 침범 `0건`
- [x] **R05** **서울 주요 공원 조경 소품 팩 (정자 · 벤치 · 공원등 · 안내판, `src/props/park-props.js`)** — 여의도·서울숲·올림픽·보라매·어린이대공원·북서울꿈의숲 내부 한정 `InstancedMesh`(추가 Draw Call `<= 3`)
- [x] **R06** **따릉이 대여소 거치대 + 녹색 자전거 `InstancedMesh` (`src/props/ddareungi.js`)** — 50개 지하철역 출구·한강공원 진입로 보도 스냅(추가 Draw Call `<= 2`)
- [x] **R07** **건물 외벽·창문 PBR & 야간 조명 다변화 (`src/streamer.js`)** — 주거(난색)·오피스(백/청백)·1층 상가(포인트 조명) 창문 패턴 다양화 및 PBR 거칠기·반사 밸런스 개선(추가 Draw Call `0`)
- [x] **R08** **도로 노면 실사 디테일 고도화 (`src/streamer.js`)** — 횡단보도·정지선·버스전용차로 적색 포장·아스팔트 노멀 대비 강화(추가 Draw Call `0`)
- [x] **R09** **한강 교량 야간 경관조명 & 수변 물결 반사 강화 (`src/hanriver.js`)** — 반포·성수·올림픽·가양대교 등 야간 라인 조명 + 노을/야간 한강 수면 반사 셰이더 튜닝(추가 Draw Call `<= 2`)
- [x] **R10** **대기 산란 · ACES 톤매핑 · 3-TOD(주간/노을/야간) 극사실 색감 최종 캘리브레이션 (`src/environment.js`)** — 서울 스카이라인 원경 연무·노을/야간 광량 밸런스 + `npm run perf` 전 항목 통과 확인

---

## 진행 로그 (최신이 위)
- 2026-12-08 | R08 | 기존 공유 재질 훅만 확장(추가 Draw Call 0, 외부 에셋 0 B): `mats.road` 차도에 Poly Haven asphalt_02 노멀(기등재 `road_normal.webp`)을 월드 UV·지형 법선 TBN으로 연결 + 32m 주기 저주파 알베도 얼룩, `mats.line`(횡단보도·정지선·차선·버스전용차로) Basic→Standard 전환으로 그림자 수신·야간 소등, 아스팔트 알베도 공유 도막 박리 마모, BUSRED 적색 미끄럼방지 포장 고거칠기 골재 질감, 노을/야간 TOD 유리알 재귀반사(30m 감쇠). dispose 시 유니폼·텍스처 해제, setQuality 그림자 동기화, `compactGlsl`로 Sky.js 셰이더 압축해 번들 예산 확보 · build/audit(겹침 0)/perf(drawCalls 106, totalJS 359.2 KB < 360, zero-hitch 누수 0) 통과.
- 2026-12-08 | R05 | 6대 공원(OSM leisure=park 외곽선 → `public/data/seoul-parks.json` 지연 fetch, ODbL·SHA-256 등재) 내부 c6/c7 산책로 변 사모정 정자·공원등(노을/야간 글로브 점등)·벤치·교차점 안내판 `src/props/park-props.js` InstancedMesh 3(추가 Draw Call ≤ 3, 공원 밖 0, 그림자 투사 0, 외부 텍스처/GLB 0 B, R04 셰이더 확장 훅 재사용). 외곽 4m·리본·수면·건물·랜드마크·절차 수목 회피 · 실청크 6개 공원 정자 75/공원등 2071/벤치 1484/안내판 139 침범 0건 · build/audit(겹침 0)/perf(drawCalls 104, totalJS 359.9 KB < 360, zero-hitch 누수 0) 통과. 번들 예산 확보 위해 R02~R04·streamer GLSL 주석을 JS 주석으로 이동.
- 2026-12-07 | R03 | 기존 커밋 f436a861 구현(쉘터+BIS 병합 InstancedMesh 1 + 노을/야간 광원 풀 1 = 추가 Draw Call 2, 외부 에셋 0 B) 재검증 후 큐 반영. tests/bus-stops 실청크 32/53 정류장 보도 안착 차도·건물 침범 0건, build/audit(겹침 0)/perf(drawCalls 102, zero-hitch 누수 0) 통과.
- 2026-12-07 | R02 | Near 워커의 실제 보도 구간에 가로등 배치. 암 전체 충돌 검사 및 DEM 경계·수면 광원 풀 제외. 합성 회귀 테스트와 시청·강남역·여의도 실청크 305기 차도·건물 침범 0건 확인.
- 2026-12-07 | R01 | Poly Haven CC0 한옥 먹기와(grey_roof_tiles)·화강석 기단(granite_tile_03)·보도 화강판석(granite_tile)·느티나무 수피(japanese_zelkova_bark) 512² WebP 8장(+234.4 KiB < 300 KiB, SHA-256 재검증) `mats.wall`/`mats.road` onBeforeCompile + `mats.trunk` 맵 연결(추가 Draw Call 0, dispose 시 유니폼·틴트·normalScale 복원) · build/audit(겹침 0)/perf(drawCalls 107, zero-hitch 누수 0) 통과
- 2026-12-06 | INIT | 극사실 PBR·거리/공원 소품 전용 2번 자동 루프 큐 생성 (`R01`~`R10`)
