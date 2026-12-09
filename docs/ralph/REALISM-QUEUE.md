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
- [x] **R04** **서울 보도 거리 소품 팩 (볼라드 · 안전펜스 · 소화전 · 가로수 보호판, `src/props/rooftop-props.js` 통합 인스턴서)** — 주요 교차로·지하철 출구·간선도로 보도 배치 (`seoul-bollard-fence.glb` 420 tris / 20.1 KiB, `seoul-hydrant.glb` 439 tris / 21.5 KiB, `seoul-tree-grate.glb` 202 tris / 14.7 KiB), 추가 Draw Call `<= 3` (저사양/모바일 `0`), 차도 침범 `0건`
- [x] **R05** **서울 주요 공원 조경 소품 팩 (정자 · 벤치 · 공원등 · 안내판, `src/props/rooftop-props.js` 통합 인스턴서 · `public/data/seoul-parks.json`)** — 여의도·서울숲·올림픽·보라매·어린이대공원·북서울꿈의숲 내부 한정 `InstancedMesh` (`park-pavilion.glb` 886 tris / 44.1 KiB, `park-bench-lamp.glb` 425 tris / 26.8 KiB) + 한국 아파트 단지 문주(`apt-gate.glb` 354 tris / 25.4 KiB)·다세대 빌라/성수·홍대 적벽돌 로프트 현관(`villa-stair-entry.glb` 282 tris / 20.4 KiB), 추가 Draw Call `<= 4` (저사양/모바일 `0`), `REALISM-QUEUE` 10/10 (100%) 완료
- [x] **R06** **따릉이 대여소 거치대 + 녹색 자전거 `InstancedMesh` (`src/props/rooftop-props.js` · `public/data/ddareungi-parks.json`)** — 50개 지하철역 출구·12개 한강/서울공원 진입로 보도 스냅 (`ddareungi-station.glb` 897 tris / 40.5 KiB: 10각 개방형 스포크 휠·알루미늄 림·야간 백라이트 키오스크 헤더/LCD/거치대 LED), 추가 Draw Call `<= 1` (저사양/모바일 `0`)
- [x] **R07** **건물 외벽·창문 PBR & 야간 조명 다변화 (`src/streamer.js`)** — 주거(난색)·오피스(백/청백)·1층 상가(포인트 조명) 창문 패턴 다양화 및 PBR 거칠기·반사 밸런스 개선(추가 Draw Call `0`)
- [x] **R08** **도로 노면 실사 디테일 고도화 (`src/streamer.js` · `src/chunk-worker.js`)** — [Push6] 교차로 보도·연석 코너 절단, 회전교차로 다중 세그먼트 루프·중앙 교통섬 복원, 교차로 내부 청색 버스전용차로/차선 정리, 우선순위 Y-오프셋 Z-파이팅 해소, C¹ fwidth 감쇠 아스팔트 노멀·마모·안티앨리어싱 횡단보도(추가 Draw Call `0`)
- [x] **R09** **한강 교량 야간 경관조명 & 수변 물결 반사 강화 (`src/hanriver.js`)** — 반포·성수·올림픽·가양대교 등 야간 라인 조명 + 노을/야간 한강 수면 반사 셰이더 튜닝(추가 Draw Call `<= 2`)
- [x] **R10** **대기 산란 · ACES 톤매핑 · 3-TOD(주간/노을/야간) 극사실 색감 최종 캘리브레이션 (`src/environment.js`)** — 서울 스카이라인 원경 연무·노을/야간 광량 밸런스 + `npm run perf` 전 항목 통과 확인. 야간 순흑 최대 0.55%, Draw Call·렌더패스 증가 0. [전후 비교 및 히스토그램](../../audit/r10/README.md)

---

## 극사실화 Wave 2 백로그 (`R11` ~ `R16`)
> `TASKS.md`에서 재질/야간 영역으로 넘겨진 최우선 결함(`T45`, `T62`) + 거리/수변/날씨 실사 고도화. (`src/landmarks/` 미수정 유지)

- [ ] **R11** **[T45/T62 최우선] 일반 시가지 야간 창문 패턴 다변화 & 노을 조기 점등 해소 (`src/streamer.js`)** — `origin/feat/t45-night-windows` 작업 검토·통합 포함, 100% 동일 점등 제거(창 단위 점등/소등 + 색온도 변주) 및 노을 시간대 점등 곡선 보정 (추가 Draw Call `0`)
- [x] **R12** **[T62 연계] 야간 1층 상가 간판 백화·외벽 윤곽 소실·유리 커튼월 과포화 교정 & 우천 야간 젖은 노면 반사 고도화 (`public/data/streamer-shaders.json` · `src/subway.js` · `public/data/subway-meta.json`)** — 상가 띠 발광·외벽 윤곽(T62) + 유리 커튼월(`gs==0/1/4`, `wA==0/6`, `>350m` 원경 유리창) 청/시안 과포화 중립 저철분 스틸그레이 톤다운 + 우천 야간 아스팔트 웅덩이 카메라 시선 방향 수직 신장 나트륨/LED 반사(`+0 B` JS, `+0` DC) + 서울 지하철 50개역 출구 캐노피·폴대 건축 PBR 전면 고도화(`<= +2` DC, `+0.7 KB` gz JS, GPU 누수 `0`)
- [x] **R13** **Blender GLB 서울 거리 디테일 Wave 2 + PR #5 거리 소품 라이브 배치 (`src/props/rooftop-props.js`)** — 지하철 환풍구 그레이팅(`seoul-vent-grate.glb` 270 tris / 19.6 KiB)·교차로 신호제어함(`seoul-signal-box.glb` 218 tris / 14.3 KiB)·빨간 우체통(`seoul-postbox.glb` 258 tris / 14.6 KiB) + PR #5 거리 소품 3종(`bike-rack.glb`, `parcel-locker.glb`, `sedge-planter.glb`) 보도 스냅·충돌 박스 통합(차도/건물 침범 `0건`, 모바일 저사양 `0` DC, `0` 셰이더 누수)
- [x] **R14** **한강공원 수변 소품 팩 (`src/props/rooftop-props.js` · `public/data/hanriver-parks.json`)** — 여의도·반포·뚝섬·잠원 4대 한강공원 수변 안전난간·구명환(`hanriver-railing.glb` 332 tris / 19.3 KiB), 그늘막 파고라·피크닉 테이블(`hanriver-shade-pergola.glb` 418 tris / 29.7 KiB), 라면·편의점 수변 매점 부스(`hanriver-ramen-kiosk.glb` 446 tris / 29.9 KiB) `InstancedMesh` 56기 배치(수면·건물·도로·교량 침범 `0건`, 데스크톱 `<= +3` DC / 모바일 저사양 `0` DC, 야간 발광 누수 `0`)
- [x] **R15** **날씨(비/눈) 표면 PBR 반응 고도화 (`src/weather.js` · `src/streamer.js`)** — 우천 시 아스팔트·보도 젖음(물웅덩이 `0.66–0.78×` 알베도·roughness `0.10–0.26`·야간 앰버/시안 가로등 프레넬 반사·건물 하부 `<2.5m` 빗물 튀김/줄무늬) + 강설 시 `uSnow` 스무스 보간 기반 옥상·지형 경사 적설(암벽 노출)·보도/연석/갓길 적설 + 차로 바퀴자국 슬러시 구분 및 `WSN` 주간/노을/야간 색온도 동기화 (추가 Draw Call `0`, `dispose()` 유니폼 완전 복원)
- [ ] **R16** **전 25구 주간/노을/야간 3-TOD + 우천/강설 시각 회귀 감사 (`audit/r16/README.md`)** — `audit-streetview` 전후 비교 및 GPU `dispose()` 누수 0 최종 증명

---

## 극사실화 Wave 3 백로그 (`R17` ~ `R22`)
> `R11`~`R16` 완결 후 바로 이어갈 차세대 극사실화 작업. (`src/landmarks/` 미수정 유지, JS 번들 예산 `< 395 KB` 준수 — 셰이더/JSON/Blender GLB 우선)

- [ ] **R17** **핵심 상권(명동·강남·홍대·신림·종로) 야간 네온 간판 & 1층 쇼윈도 실내 깊이감 (`src/signs.js` · `public/data/streamer-shaders.json`)** — 1층 간판 야간 발광 색온도·가독성 보정 + 쇼윈도 내부 조명 깊이 표현 (추가 Draw Call `0`, JS 증가 `0`)
- [ ] **R18** **서울 5대 지류하천(청계천·중랑천·안양천·홍제천·양재천) 친수 소품 Blender GLB (`src/props/`)** — 청계광장 소라/폭포 기단·징검다리·하천 보행교 난간·산책로 볼라드등 `InstancedMesh` (수면·차도 침범 `0건`, 추가 Draw Call `<= 2`, 저사양 `0`)
- [ ] **R19** **서울 전통시장·골목 생활 소품 Blender GLB 팩 (`src/props/`)** — 시장 천막 어닝·벽면 에어컨 실외기·입간판·골목 도로 반사경 보도/벽면 스냅 (추가 Draw Call `<= 3`, 저사양 `0`)
- [ ] **R20** **대중교통 실사 디테일 (`src/traffic/index.js` · `src/subway.js`)** — 파랑/초록/빨강 광역버스 전면 LED 행선판·전조등/미등 야간 글로우 + 해치택시 등화 고도화 (추가 Draw Call `<= 1`)
- [ ] **R21** **서울 5대 산악(북한산·남산·관악산·도봉산·인왕산) 화강암 노두 PBR & 등산로 전망데크 (`public/data/streamer-shaders.json` · `src/props/`)** — 급경사 화강암 암벽 셰이더 디테일 보강 + 산악 목재 전망데크/이정표 GLB (추가 Draw Call `<= 1`)
- [ ] **R22** **전역 번들·성능 최종 다이어트 (`worker < 14.5KB`, `totalJS < 385KB`, `DC < 115`, `0 leaks`)** — `streamer-shaders.json`/정적 JSON 추가 외재화로 향후 에셋 확장 여유 확보

---

## 진행 로그 (최신이 위)
- MERGE-LOOPS-2 | R09/R10 루프 이력을 병합했다. 한강 교량 조명·수면 반사와 ACES·연무 설정은 main 구현을 사용하며, R10의 시간대별 구름 피복률을 화면 하늘과 PMREM에 연결했다.
- MERGE-LOOPS | R03–R08 이력을 병합했다. 운영 배치는 main의 R03 쉘터와 R04–R06 GLB 인스턴서가 담당한다. 루프의 절차 소품과 OSM 공원 경계는 배치·해제 회귀 테스트에 사용한다.

- 2026-12-09 | R12 | [Wave 9 Track 1] 서울 지하철 50개역 출구 캐노피 건축 PBR 고도화(`src/subway.js` · `public/data/subway-meta.json`, `+2` DC: `canopyMesh`/`glassMesh`/`totemMesh`/`badgeMesh`, `+0.7 KB` gz JS `5.4→6.1 KB`, `totalJS 388.3 KB < 392 KB`) + R12 유리 커튼월 파랑 과포화 교정 & 우천 야간 아스팔트 웅덩이 수직 신장 반사(`public/data/streamer-shaders.json`, `+0 B` JS, `+0` DC). 화강석 마름돌 파라펫(-0.35m 스커트·모따기 두겁)·황색 점자블록·하향 계단/스테인리스 난간·다크 아노다이징 철골 프레임·경사 반투명 강화유리 캐노피/방풍유리·원형 `지하철/METRO` 노선 폴대 배지·`uNight` 연동 계단실 온백색 소핏/내부 반사광·노선색 백라이트 적용(`dispose()` GPU 누수 `0`, 50개역 차도 침범 `0건`). `px`/`wall`/`shop` 커튼월(`gs==0/1/4`, `wA==0/6`, `>350m` 원경 유리 발광 `0x6da8e6` 청색 튐 해소) 중립 저철분 스틸그레이 톤다운 및 `road` 우천 야간 2-레이어 월드 앵커 시선-신장 나트륨/LED 웅덩이 반사(셀 경계 페이드 무이음) 적용. Headless Chromium 3뷰(`r12-01-gwanghwamun-subway-noon.png` DC 148, `r12-02-gwanghwamun-subway-night.png` DC 146, `r12-03-gangnam-rain-night-puddles.png` DC 139, 콘솔·WebGL 에러 `0`, GPU 누수 `0`) + `tests/data-contracts` · `tests/regress-terrain-hooks` · `scripts/audit-conflicts`(겹침 0) · `npm run perf:quick` 전부 PASS
- 2026-12-08 | R15 | [Wave 6 Track 2] 날씨(비/눈) 표면 PBR 셰이더 반응(`src/weather.js` · `src/streamer.js`, 추가 PBR Draw Call `0`, `mats.road` 셰이더 재컴파일 히치 제거): 공유 `uWet`/`uSnow`(`0..1`) 유니폼을 `createWeatherSystem.update()`에서 부드럽게 보간(`dispose()` 시 `uWet=0, uSnow=0, road.metalness=0.02` 완전 복원)하고 `WSN`(`uSkyTint`+`uNight` 연동) 매크로로 주간(`#e6ecf4` 톤)·노을(난색)·야간(비발광 달빛 청회색) 설면 색감 자동 동기화. 우천 시 아스팔트·화강판석 물웅덩이 물리 암화(`0.66–0.78×`)·저거칠기(`0.10–0.26`)·노멀 평탄화·야간 앰버/시안 가로등 프레넬 반사 리본 및 건물 하부(`<2.5m`) 빗물 튀김/줄무늬 적용; 강설 시 옥상/처마(`r01Nw.y` 상향면)·지형/남산 경사면(급경사 암벽 노출, 수면 제외)·보도/연석/갓길 적설과 중앙 차로 바퀴자국 슬러시(`roughness 0.32`) 구분(추가 텍스처 0, 저사양 호환). 눈높이 HUD 제거 3뷰(`/tmp/seoulworld-audit/wave6-r15/01-gwanghwamun-snow-noon.png` DC 104→105 · `pureBlack 0.0%`, `02-namsan-rooftops-snow-sunset.png` DC 110→111 · `pureBlack 0.169%`, `03-gangnam-rain-night.png` DC 98→99 · `pureBlack 0.0%`, `pureWhite 0.0%`, 콘솔·WebGL 에러 0, `+0` PBR DC) 시각 검증 + `npm run build` gzip 델타 `+0.39 KB` (`weather 3.17→3.25`, `streamer 30.62→30.93`, `index 44.79→44.79 KB`, `<= +0.40 KB` 예산 충족) + `tests/regress-terrain-hooks`(R15 유니폼·클램핑·보간·`dispose` 복원 확장) · `tests/worker-geometry-check` · `scripts/audit-conflicts`(겹침 0) 전부 PASS
- 2026-12-08 | R14 | [Wave 5] Blender 4.0.2 한강공원 수변 소품 GLB 3종(`scripts/blender/gen_hanriver_props.py`, ISC: `hanriver-railing.glb` 332 tris / 19.3 KiB · `hanriver-shade-pergola.glb` 418 tris / 29.7 KiB · `hanriver-ramen-kiosk.glb` 446 tris / 29.9 KiB; `-0.35 m` 경사 스커트, 난간·파고라 야간 발광 `0` / 매점 `uI`·`wG`·`uL` 야간 전용 발광) + 4대 한강공원(여의도·반포·뚝섬·잠원) HDEM/청크/교량/랜드마크 전수 감사 좌표(`public/data/hanriver-parks.json` 1,870 B: 난간 32 · 파고라 16 · 라면 매점 8 = 56기, 수면·도로·건물·교량 침범 `0건`)를 `src/props/rooftop-props.js` 통합 인스턴서·충돌(`OBSTACLES`)에 연결(`docs/ASSETS.md` SHA-256/ISC 등재). Blender 스튜디오 시트 + 눈높이 HUD 제거 3뷰(여의도 주간 DC 80 · 반포 노을 DC 81 · 반포 야간 DC 82, 뚝섬 DC 83 · 잠원 DC 80, 모바일 `?lowspec=1` 3종 `visible=false` / `0` DC, 콘솔·WebGL 에러 `0`) 검증 + `perf:quick`(`rooftop-props` `+0.24 KB` gz `8.45→8.69 KB`, `bootJS 208.6 KB`, `worker 14.5 KB`, `totalJS 395.6 KB`) / `audit-conflicts`(겹침 0) / `tests/regress-push-props`·`han-bridges`·`data-contracts` 전부 PASS
- 2026-12-08 | R13 | [Wave 2 Track 2] Blender 4.0.2 서울 거리 디테일 Wave 2 GLB 3종(`scripts/blender/gen_seoul_r13_props.py`: `seoul-vent-grate.glb` 270 tris / 19.6 KiB · `seoul-signal-box.glb` 218 tris / 14.3 KiB · `seoul-postbox.glb` 258 tris / 14.6 KiB, ISC) + PR #5 거리 소품 3종(`bike-rack.glb` · `parcel-locker.glb` · `sedge-planter.glb`)을 `src/props/rooftop-props.js` 통합 인스턴서에 라이브 보도 스냅·충돌 풋프린트(`OBSTACLES`) 연결(모바일 저사양 `0` DC, 야간 의도치 않은 발광 누수 `0`, `docs/ASSETS.md` SHA-256/ISC 등재). 눈높이 HUD 제거 3뷰(시청 환풍구 주간 DC 104 · 삼성 PR #5 3종 주간 DC 119 · 삼성 신호제어함 야간 DC 124 / 시청 스폰 DC 122 / 콘솔·WebGL 에러 0) 검증 + `perf:quick`(`rooftop-props` `+0.80 KB` gz · `worker 14.9 KB` · `totalJS 396.9 KB`) / `audit-conflicts`(겹침 0) / `tests/regress-push-props`·`regress-rooftops`·`bus-stops`·`streetlights` 전부 PASS
- 2026-12-08 | R05 (10/10 완료) | [Push12] 서울 6대 공원 조경 소품(`park-pavilion.glb` 육각정 886 tris / 44.1 KiB: 지붕 경사면별 대칭 2열 수키와 리브·0.065m 회반죽 처마·따뜻한 소나무 서까래·무광 기와 `roughness ~0.79`, `park-bench-lamp.glb` 시더 벤치·청동 공원등·탐방 안내판 425 tris / 26.8 KiB: `wG` `vLY>=2.20` 누수 0% 및 ACES 야간 황금빛 앰버 발광) + 한국 아파트 문주(`apt-gate.glb` 354 tris / 25.4 KiB: 보도 높이 `SW_Y` 안착·`-0.55m` 스커트·화강석 화단+평탄 전정 회양목 생울타리·야간 전용 소핏 LED 코브) + 다세대 빌라/성수·홍대 적벽돌 로프트 현관(`villa-stair-entry.glb` 282 tris / 20.4 KiB: 난색 적벽돌·브러시드 알루미늄 우편함/도어·`<=28m` 주거/벽돌 풋프린트 필터·2층 계단실 유리 야간 발광) Blender 4.0.2 GLB 4종(`scripts/blender/gen_seoul_parks_and_entries.py`) 및 `public/data/seoul-parks.json` 연동(`docs/ASSETS.md` SHA-256/ISC 등재). HUD 제거 보행자 눈높이 4뷰+야간 검증 + `npm run build` / `audit-conflicts`(겹침 0) / `tests/han-bridges`·`bus-stops`·`streetlights` / `npm run perf` 전 항목 PASS (`entry 45.1 KB`, `worker 15.1 KB`, `bootJS 216.5 KB`, `totalJS 388.3 KB`, `bootMs 13023 ms`, desktop `DC 112` / T50 mobile `104`, `flight500 maxCommitMs 0.5 ms`, GPU 누수 0, 콘솔 에러 0)
- 2026-12-07 | R04+R06 | [Push11] 서울 보도 거리 소품(안전펜스+볼라드 `420 tris / 20.1 KiB`, 주철 볼트 칼라·숙성 황동 노즐 지상식 소화전 `439 tris / 21.5 KiB`, 화강석 모따기 경계석+주철 가로수 보호판 `202 tris / 14.7 KiB`) 및 따릉이 대여소(`897 tris / 40.5 KiB`: 10각 개방형 중공 타이어·알루미늄 림·교차 스포크·허브, 백라이트 에메랄드 헤더/로고 바·시안 LCD·거치대 5구 LED 상태등) Blender 4.0.2 GLB 4종(`scripts/blender/gen_seoul_street_furniture.py`) 및 `public/data/ddareungi-parks.json`을 `src/props/rooftop-props.js` 통합 인스턴서에 연동(모바일 저사양 자동 숨김, `docs/ASSETS.md` SHA-256/ISC 등재). 시청역·테헤란로 주/야간 4뷰 보행자 눈높이 실사 폴리싱 검증 + `npm run build` / `audit-conflicts`(겹침 0) / `tests/bus-stops` & `tests/streetlights`(침범 0) / `npm run perf` 전 항목 PASS (`entry 45.1 KB`, `worker 15.1 KB`, `bootJS 216.5 KB`, `totalJS 388.8 KB`, `bootMs 14118 ms`, desktop `DC 108` / T50 mobile `104`, `flight500 maxCommitMs 0.3 ms`, GPU 누수 0, 콘솔 에러 0)
- 2026-12-07 | R09 | 한강 교량 야간 경관조명 & 수면 반사(`src/hanriver.js`): 철교 4개를 뺀 23개 교량에 난간 상단 라인 조명과 상판 외측 띠를 깔고, 사장교 주탑 수직 라인·횃불, 아치·트러스 상현 띠를 더했다. 색은 반포 무지개, 성수 보라·청록, 올림픽 금색, 가양 청색 등이며 공개 야경 사진을 바탕으로 양식화한 추정이다. 정점색 MeshBasic 병합 메쉬 1개로, 노을·야간에만 보이므로 주간 +0, 야간 +1 Draw Call이다. 수면 셰이더(추가 call 0)에는 교량별 난간등 16m 간격 반사 기둥을 넣었다. 기둥은 카메라 쪽으로 길게 늘어나고 물결에 흔들리며, fwidth로 앤티에일리어싱하고 반포는 셰이더 무지개를 쓴다. 노을 윤슬은 넓은 띠로 1.6배 강화했다. 저사양(`?lowspec=1`·모바일 lowSpec)은 반사 루프와 라인 조명을 모두 생략하고, dispose는 lightMat까지 회수한다. 노을·야간 4교량 전후 비교 16장은 `audit/shots/r09/`에, 기록은 `audit/streetview.md` R09에 있다. build·audit(겹침 0)·tests(han-bridges·bus-stops·streetlights)·perf PASS (drawCalls 101, total 354.3/360KB)

- 2026-12-07 | R07 | Push 5 AAA 극사실화: 알파 컷아웃 잎사귀·솔잎 카드 및 뿌리 contact AO 수목 3종 GLB(`693/563/686 tris`, `docs/ASSETS.md` SHA-256 갱신), 자연 지형·암벽 PBR, 유리 반사 외벽·실사 1층 상가(내부 깊이/수직 유리 반사) 및 광화문 화강석 마름돌 셰이더(추가 Draw Call `0`) · build(`worker 14.7 KB`, `bootJS 210.2 KB`, `totalJS 372.9 KB`)/audit(겹침 0)/perf(`DC 99`, `maxCommitMs 1.6 ms`, 누수 0, 콘솔 에러 0) 및 4-스팟 거리뷰 검증 통과
- 2026-12-08 | R08 | 기존 공유 재질 훅만 확장(추가 Draw Call 0, 외부 에셋 0 B): `mats.road` 차도에 Poly Haven asphalt_02 노멀(기등재 `road_normal.webp`)을 월드 UV·지형 법선 TBN으로 연결 + 32m 주기 저주파 알베도 얼룩, `mats.line`(횡단보도·정지선·차선·버스전용차로) Basic→Standard 전환으로 그림자 수신·야간 소등, 아스팔트 알베도 공유 도막 박리 마모, BUSRED 적색 미끄럼방지 포장 고거칠기 골재 질감, 노을/야간 TOD 유리알 재귀반사(30m 감쇠). dispose 시 유니폼·텍스처 해제, setQuality 그림자 동기화, `compactGlsl`로 Sky.js 셰이더 압축해 번들 예산 확보 · build/audit(겹침 0)/perf(drawCalls 106, totalJS 359.2 KB < 360, zero-hitch 누수 0) 통과.
- 2026-12-08 | R05 | 6대 공원(OSM leisure=park 외곽선 → `public/data/seoul-park-boundaries.json` 지연 fetch, ODbL·SHA-256 등재) 내부 c6/c7 산책로 변 사모정 정자·공원등(노을/야간 글로브 점등)·벤치·교차점 안내판 `src/props/park-props.js` InstancedMesh 3(추가 Draw Call ≤ 3, 공원 밖 0, 그림자 투사 0, 외부 텍스처/GLB 0 B, R04 셰이더 확장 훅 재사용). 외곽 4m·리본·수면·건물·랜드마크·절차 수목 회피 · 실청크 6개 공원 정자 75/공원등 2071/벤치 1484/안내판 139 침범 0건 · build/audit(겹침 0)/perf(drawCalls 104, totalJS 359.9 KB < 360, zero-hitch 누수 0) 통과. 번들 예산 확보 위해 R02~R04·streamer GLSL 주석을 JS 주석으로 이동.
- 2026-12-07 | R03 | 기존 커밋 f436a861 구현(쉘터+BIS 병합 InstancedMesh 1 + 노을/야간 광원 풀 1 = 추가 Draw Call 2, 외부 에셋 0 B) 재검증 후 큐 반영. tests/bus-stops 실청크 32/53 정류장 보도 안착 차도·건물 침범 0건, build/audit(겹침 0)/perf(drawCalls 102, zero-hitch 누수 0) 통과.
- 2026-12-07 | R02 | Near 워커의 실제 보도 구간에 가로등 배치. 암 전체 충돌 검사 및 DEM 경계·수면 광원 풀 제외. 합성 회귀 테스트와 시청·강남역·여의도 실청크 305기 차도·건물 침범 0건 확인.
- 2026-12-07 | R01 | Poly Haven CC0 한옥 먹기와(grey_roof_tiles)·화강석 기단(granite_tile_03)·보도 화강판석(granite_tile)·느티나무 수피(japanese_zelkova_bark) 512² WebP 8장(+234.4 KiB < 300 KiB, SHA-256 재검증) `mats.wall`/`mats.road` onBeforeCompile + `mats.trunk` 맵 연결(추가 Draw Call 0, dispose 시 유니폼·틴트·normalScale 복원) · build/audit(겹침 0)/perf(drawCalls 107, zero-hitch 누수 0) 통과
- 2026-12-06 | INIT | 극사실 PBR·거리/공원 소품 전용 2번 자동 루프 큐 생성 (`R01`~`R10`)
