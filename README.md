# Seoul World RPG (`yj-yu/seoulworld-rpg`)

서울 25개 자치구 전역(605.23㎢)을 공공데이터 + 극한 웹 3D 최적화(500m 바이너리 청크 스트리밍 · Web Worker · 3-Tier LOD · 실제 한글 상가 간판 · 한강 물결 셰이더 & 27개 교량 · S-Map 영감 환경)로 구현하는 오픈월드 RPG입니다. Vite + Three.js + Cloudflare Pages/R2.

```bash
npm install
npm run build-chunks   # public/data/world.json → 500m 바이너리 청크 + HLOD + 한글 간판 컴파일
npm run dev            # http://localhost:5199
npm run build          # dist/ 프로덕션 번들 빌드
npm run perf           # 실브라우저 WebGL + Web Worker 스트리밍 · 성능 예산 자동 검증
npm run check-apis     # V-World / 공공데이터포털 / 서울 열린데이터광장 키 연동 확인
```

## 조작법
- **이동/탐험**: `WASD` 이동, `Shift` 달리기/부스트, `Space` 점프·상승, `C` 하강, `F` 차 타기·내리기, `G` 비행, `K` 스카이슈트/평상복, `M` 큰 지도(클릭 순간이동)
- **S-Map 영감 환경 & 진단**: `T` 시간대 전환(정오·노을·야경·아침), `X` 건물 투명화(Cutaway), `Q` 화질 전환(고/중/저), `F3` 실시간 성능·스트리밍 HUD, `H` 도움말 토글

## 극한 최적화 아키텍처
| 구성 요소 | 파일 | 역할 |
|---|---|---|
| 바이너리 청크 코덱 | `src/chunk-format.js` | 500m×500m 청크(`c_{tx}_{tz}.bin`, 0.1m 양자화) 및 원거리 스카이라인(`hlod.bin`) |
| 청크 컴파일러 | `scripts/build-chunks.mjs` | 단일 거대 JSON을 수 KB 단위 청크 + `manifest.json` + 실제 상가 간판으로 분할 |
| Web Worker 빌더 | `src/chunk-worker.js` | 청크 디코딩·지오메트리·충돌·나무 오프스레드 생성(Zero-copy Transferable) |
| 3-Tier LOD 스트리머 | `src/streamer.js` | Near(풀 디테일+충돌) / Mid(경량 셸) / Far(HLOD) + 속도 예측 선행 로딩 + LRU `dispose()` |
| 실제 한글 간판 아틀라스 | `src/signs.js` | 공공데이터포털 소상공인 상가정보 기반 청크당 1 Draw Call 한글 간판 + 야간 네온 발광 |
| 한강 물결 & 27개 교량 | `src/hanriver.js` | 실시간 GLSL 물결·일몰/야경 반사 셰이더 + 서울 한강 교량 27개 통합 메쉬 (총 3 Draw Calls) |
| S-Map 환경 제어 | `src/environment.js` | 태양 일조·야간 창문 발광·건물 투명화(Cutaway)·화질 3단계·`F3` 성능 계측 |
| 특화 구역 GLB 로더 | `src/zones.js` | `gwanak-rpg`(서울대) 및 향후 서울 대학 RPG / 랜드마크 GLB 근접 스트리밍 |

## 3D 완성 스킬 & 1개월+ 자율 개선 루프
- **이식된 3D 스킬**: `.claude/skills/real-world-reconstruction/` 및 `.claude/skills/add-city-rpg/` (원본: `yj-yu/world-rpg-template`)
- **거리뷰 · S-Map 대조**: 콘솔에서 `await __game.shot(위도, 경도, 방위, 눈높이, 숙임, 시야각)` → `__game.endShot()` (`audit/streetview.md`에 기록)
- **장기 개선 루프**: `docs/ralph/PROMPT.md`, `TASKS.md`, `PROGRESS.md`, `LEARNINGS.md`, `DISTRICTS.md`
- **공공 API 발급 안내**: `docs/PUBLIC-API-GUIDE.md`

## Cloudflare Pages + R2 배포
- 정적 앱(`dist/`)은 `wrangler.toml` 및 `public/_headers` 기반으로 Cloudflare Pages에 바로 배포합니다.
- 서울 전역 25개 구 확장 시 대용량 청크(`public/chunks/*.bin`)와 GLB를 Cloudflare R2에 올리고 Pages 환경변수 `VITE_ASSET_BASE_URL`로 연결합니다.

## 자료 출처
© OpenStreetMap contributors (ODbL), Overture Maps Foundation (ODbL), AWS Terrain Tiles (SRTM 등), 국토교통부 V-World · 건축HUB · 서울 열린데이터광장(공공누리 제1유형, 키 연동 시).
