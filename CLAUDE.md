# Seoul World RPG (`yj-yu/koreaworld-rpg`) 작업 규칙

서울 25개 자치구 전역(605.23㎢, 건물 약 69만 동)을 공공데이터와 극한 웹 3D 최적화로 구현하는 오픈월드 RPG 저장소입니다 (`yj-yu/city` 관악구 3D 프로토타입에서 독립 확장).

> 저장소 이름은 2026-12-10에 `seoulworld-rpg`에서 `koreaworld-rpg`로 바뀌었습니다 (배포 주소 `https://yj-yu.github.io/koreaworld-rpg/`). 세계 ID, 저장 namespace, 멀티플레이 방 접두사, localStorage 키, Cloudflare/R2 이름은 기존 데이터 호환을 위해 `seoulworld-rpg`를 유지합니다.

## 1. 필수 스킬 및 Copy-First 게이트
실제 지형,도로,건물,상가,소품 변경 전 반드시 아래 이식 스킬을 읽고 따릅니다:
- `.claude/skills/real-world-reconstruction/SKILL.md` (원본: `yj-yu/world-rpg-template`, MIT)
  - 도로 변경 전: `.claude/skills/real-world-reconstruction/references/urban-roads.md`
  - 상가,간판 변경 전: `.claude/skills/real-world-reconstruction/references/urban-commerce.md`
  - 입면,거리뷰 감사: `.claude/skills/real-world-reconstruction/references/facade-review.md`, `verification.md`
- `.claude/skills/add-city-rpg/SKILL.md` (원본: `yj-yu/world-rpg-template`)
- **Copy-First 원칙**: `gwanak-rpg`, `univ-rpg-template`, `world-rpg-template`, `rpg-core`에 이미 검증된 아바타,차량,셰이더,캠퍼스 GLB,도구가 있으면 새로 작성하지 않고 출처 SHA와 라이선스를 기록해 복제,적응합니다.

## 2. 데이터 출처, 저작권, 안전 규칙
- **허용 데이터**: OpenStreetMap (ODbL), Overture Maps (ODbL), 국토지리정보원 수치지형도/DEM/정사영상 가공색(공공누리 제1유형), 국토교통부 V-World GIS건물통합정보, 공공데이터포털 건축물대장,상가정보, 서울 열린데이터광장 T-GIS,신호등,버스,지하철,따릉이.
- **시각 참조 전용**: 서울시 S-Map(`smap.seoul.go.kr`), 카카오 로드뷰, 네이버 거리뷰는 **눈 대조 참조 및 링크 기록 전용**입니다. 독점 이미지,타일,에셋,로고를 무단 스크래핑하거나 저장소에 저장하지 않습니다.
- **근거 없는 추측 금지**: 확인되지 않은 건물 높이,외벽,상호는 추정치임을 데이터 플래그로 구분하며 실측처럼 표기하지 않습니다.
- **시크릿 금지**: `VWORLD_API_KEY`, `DATA_GO_KR_API_KEY`, `SEOUL_OPEN_API_KEY`, Cloudflare 토큰 등을 커밋,로그,클라이언트 번들에 절대 포함하지 않습니다.

## 3. 극한 성능 예산 (Performance Budget)
구현 중에는 변경한 기능을 집중 검증합니다. 푸시 직전에 `npm run perf:quick`으로 프로덕션 빌드와 전송,gzip 예산을 확인하고, 충돌 영향이 있는 변경은 `node scripts/audit-conflicts.mjs`를 추가로 실행합니다. 전체 브라우저 성능 검사(`npm run perf`)는 GitHub CI와 WebGL 성능 문제 진단에 사용합니다.

| 항목 | 데스크톱 상한 | 모바일 상한 |
|---|---:|---:|
| 초기 코어 + 첫 3×3 청크 전송량 | **< 8 MB** | **< 6 MB** |
| 프레임레이트 / p99 프레임 시간 | **60 fps / < 16.6 ms** | **30~60 fps** |
| Draw Calls (장면 전체) | **< 220** | **< 120** |
| JS Heap | **< 450 MB** | **< 220 MB** |
| 건물,도로,캠퍼스 겹침 오류 | **0건** | **0건** |

### 최적화 필수 원칙
1. **단일 거대 JSON 금지**: 모든 서울 데이터는 500m×500m 바이너리 청크(`public/chunks/c_{tx}_{tz}.bin`)와 원거리 HLOD(`public/chunks/hlod.bin`)로 스트리밍합니다.
2. **메인 스레드 지오메트리 빌드 금지**: 청크 디코딩과 `BufferGeometry` 생성은 Web Worker(`src/chunk-worker.js`)에서 수행하고 `Transferable ArrayBuffer`로 제로카피 전달합니다.
3. **LRU 메모리 해제**: 시야 반경 밖 청크는 반드시 `geometry.dispose()`로 VRAM과 힙을 회수합니다.
4. **3-Tier LOD 준수**: Near(0~900m 풀 디테일+충돌) / Mid(900~2400m 경량 셸) / Far(2400m+ HLOD 스카이라인).

## 4. 거리뷰, S-Map 대조 규칙
- 브라우저 콘솔에서 `__game.shot(lat, lon, heading, eye, pitch, fov)`으로 실제 로드뷰/S-Map과 동일 시점을 촬영하고, `__game.endShot()`으로 복귀합니다.
- 비교 결과(좌표, 파노라마 링크, 차이, 조치, 상태)는 `audit/streetview.md` 및 `docs/ralph/DISTRICTS.md`에 기록합니다.

## 5. 호스팅 및 배포 (Cloudflare Pages + R2)
- 앱 정적 파일(`dist/`)은 **Cloudflare Pages**, 대용량 바이너리 청크(`chunks/*.bin`) 및 특화 구역/랜드마크 GLB(`zones/*.glb`)는 **Cloudflare R2**(`VITE_ASSET_BASE_URL` 환경변수로 분리 가능)로 배포합니다.
- 정적 캐시 헤더는 `public/_headers`에서 관리합니다.
