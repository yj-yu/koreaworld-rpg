# Seoul World RPG 품질 센티넬 감사 로그 (SENTINEL)

6시간 주기 품질·시각 회귀 센티넬(`5 */6 * * *`, `Asia/Seoul`)과 팀워크 센티넬이 기록하는 독립 감사 보고서입니다.

| 일시 (UTC) | Pages 배포 | Draw Calls (shot) | 초기 3×3 | 무충돌 | 주요 발견 및 조치 |
|---|---|---:|---:|---|---|
| 2026-12-06 06:25Z | **LIVE** (`ca0b7c3`) | 193 (120) / 220 | 88.3 KB | 0건 | 초기 기준선 통과. `signChunks=9`(한글 간판 1,946개), 한강 물결+27교량(3 DrawCalls), `univ-rpg` 여권/온라인 연동 확인. 다음 우선순위: T07/T09(5개 구 한강 코리더 실데이터) & T16(서울 랜드마크 Top 15). |
| 2026-12-06 08:36Z | **PASS** (로컬 검증) | 127 (104) / 220 | 88.3 KB | 0건 | `[SENTINEL]` `perf-budget.mjs` `Chunk texture leak: 18→21` 회귀 수정(지명 스프라이트 59개→1024px 단일 공유 아틀라스+`initTexture` 예열, `zones.js` 동기 캐시 재빌드 → `textures=14` 무누수) + T23 AI 시내버스 12·차량 20·신호교차로 582 통합 검증. |
| 2026-12-06 09:34Z | **LIVE** (`6b808fd` · 1.43MB) | 90~143 / 220 | 1.03 MiB | **FAIL** (구스크립트) | **[FAIL `npm run perf` & 회귀 7건]** ① `perf-budget.mjs:484` 시청 `(0,0)` `near=12!==0` 실패(CI 미실행). ② `audit-conflicts.mjs`는 구 `world.json`(3.2만동)만 검사, 실청크 `700,667동` 점검 시 차도관통 `11,528`건·중첩 `1`건. ③ `totalJS=354.7 KiB gzip > 300KB`(부팅 7모듈 일괄임포트·미사용 2파일). ④ `X` 투명화 `.needsUpdate` 누락으로 100% 불투명·캠퍼스 미동기화. ⑤ `hlod.bin` 13,378블록 활성 청크 중첩. ⑥ 비행 커밋 스파이크 `11.4~16ms > 1.8ms`. ⑦ 지하철 캐노피 차도 돌출·960×540 HUD 겹침·미니맵 `8.7x` 라벨 비대화·`shot()` HUD 지연. (4캠퍼스/25구 2왕복 GPU 누수 `0건`, 0콘솔에러 통과 → `[SENTINEL-01~07]` 최상위 등록) |
| 2026-12-06 09:47Z | **PASS** (로컬 검증) | 101 (shot 89, campus 39) / 220 | 1.03 MiB | 0건 (`world.json`) | **`[SENTINEL-02]` 완료** (`environment.js` `.needsUpdate=true`+`zero-hitch` Cutaway 변형 예열+`zones.isCutaway`, `cutWallOn/Off` 통과) & **부팅·회귀 복구** (`bootMs 17813ms → 9777ms`: `map.js` 도로 배치/1600px, `mobile-touch.js` 지연 GPU 조회+`fleet`/`quests` API 정합화, `traffic` O(N) 공간해시, `streamer.js` Zero-GC DEM 캐시, `main.js` 25구 캠퍼스 `ensureAt`·즉시 `updateHud(1)`, `districts.js` 25구 `enriched`·서초/강남 bbox 정제, `perf-budget.mjs` 25구 시청 `near=12`+T17/18/19/25/28 검증 추가). 잔존: `SENTINEL-01`(실청크 감사/CI), `03`~`07` 잔여항목. |
