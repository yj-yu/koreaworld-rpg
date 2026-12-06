# Seoul World RPG 진행 로그 (PROGRESS)

형식: `- YYYY-MM-DD HH:MMZ #회차 T번호 결과 | 소요분 | DrawCalls/Chunks/Streamed | 요약`

- 2026-12-06 06:24Z #3 T26 pass | 5m | GitHub Pages + univ-rpg Online/Passport | `.github/workflows/pages.yml` (`yj-yu.github.io/seoulworld-rpg/`), `world.json`, `src/univ-online.js` (`univ.passport.v1` 여권 + `wss://univ-world.youngjae4yu.workers.dev/ws` 공용 서버 연동) 구축.
- 2026-12-06 06:18Z #2 T08+repo pass | 8m | HanRiver GLSL + 27 Bridges (3 DrawCalls) | 독립 저장소 `yj-yu/seoulworld-rpg` 생성·이관, 한강 본류 실시간 물결/일몰/야경 반사 GLSL 셰이더 + 서울 한강 교량 27개 통합 3D(`src/hanriver.js`), 5개 구 한강 코리더 수집 오케스트레이터(`scripts/fetch-seoul-corridor.mjs`) 구축.
- 2026-12-06 06:12Z #1 T12+T10 pass | 10m | DrawCalls 190(shot 117)/220 · Near 9 / Mid 36 · 1,946 real Korean signs (83 chunks) | 공공데이터포털 `storeListInDong`으로 관악구 실제 상가 20,112건 수집, 청크당 단일 Draw Call 한글 간판 아틀라스(`src/signs.js`, 야간 네온 점등) 통합, V-World 수집/SHP 일괄 임포터(`fetch-vworld.mjs`, `import-vworld-shp.mjs`) 및 서울 25개 구 레지스트리(`src/districts.js`) 구축.
- 2026-12-06 05:58Z #0 T01~T06 pass | 15m | DrawCalls 184(shot 113)/220 · Near 9 / Mid 36 / 362 chunks · initial 3x3 88.3KB (streamed 333.1KB) · HLOD 3076 blocks | `real-world-reconstruction` & `add-city-rpg` 스킬 이식, `docs/ralph/` 체계 구축, 500m 바이너리 청크 스트리머 + Web Worker + 3-Tier LOD + S-Map 환경(시간대/야경/투명화/화질/F3 HUD) + Cloudflare Pages/R2 설정 + `tests/perf-budget.mjs` 실브라우저 통과.
