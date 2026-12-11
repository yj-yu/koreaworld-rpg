# Contributing to Seoul & Korea 3D Open-World RPG (`CONTRIBUTING.md`)

**서울 25개 자치구 초정밀 3D 월드**에서 출발해 **수도권과 대한민국 전국 17개 시도**로 실시간 스트리밍되는 오픈소스 3D 디지털 트윈,오픈월드 RPG에 오신 것을 환영합니다!
코드를 전혀 모르는 동네 주민부터 3D 모델러(Blender), 프론트엔드/WebGL 엔지니어, AI 시뮬레이션 연구자까지 누구나 참여할 수 있도록 설계되어 있습니다.

## Start here (English)

Pick the path that fits you. None of the first three needs git.

| You want to | Do this | Time |
|---|---|---|
| Fix a building color or shop sign where you stand | Press **O** in the [game](https://yj-yu.github.io/koreaworld-rpg/), fill the form, it opens a GitHub issue | 1 min |
| Send a 3D model (GLB, OBJ, FBX) | [Upload page](https://yj-yu.github.io/koreaworld-rpg/contribute/): drop, check, download zip, attach to the prefilled issue | 10 min |
| Pick a small task | [Good first issues](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and the [asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3Aasset) | |
| Add a local spot as one JSON file | `npm run contrib:new -- --type place ...` (Track 2 below) | 5 min |
| Work on code | `npm install && npm run dev`, then `npm run check` before your pull request | |

One command setup: `git clone https://github.com/yj-yu/koreaworld-rpg.git && cd koreaworld-rpg && npm install && npm run dev` (no API keys). `npm run check` runs the fast offline checks (contributions, assets, data contracts, text rules) in under a minute. Reusable tools are listed in [tools/README.md](tools/README.md).

---

## ⚡ 30초 로컬 실행 (API 키 불필요!)

모든 서울 사전 베이킹 청크(`public/chunks/`)와 전국 실시간 스트리밍(AWS Terrarium + OpenFreeMap MVT)은 **별도의 API 키 없이** 즉시 동작합니다.

```bash
git clone https://github.com/yj-yu/koreaworld-rpg.git
cd koreaworld-rpg
npm install
npm run dev          # http://localhost:5199 에서 즉시 실행
```

---

> **3D models, textures and sign data**: read the [asset contribution guide](docs/CONTRIBUTING-ASSETS.md) (English first, Korean below). It covers specs, budgets, licenses, `npm run assets:check` and the local preview page.
> **3D 모델, 텍스처, 간판 데이터 기여**는 [에셋 기여 안내](docs/CONTRIBUTING-ASSETS.md#한국어)를 먼저 읽어 주세요.

## 🤝 참여하는 4가지 방법 (4 Contribution Tracks)

### Track 1. 코드 없이 30초 만에 동네 건물색, 간판, 명소 제보 (비개발자 환영!)
1. 게임 실행 후 상단 바의 **`🤝 오픈소스 (O)`** 버튼을 누릅니다 (또는 네이버,카카오,구글 지도 링크로 원하는 동네에 순간이동합니다).
2. **`📍 지금 위치 제보, 기여 JSON 만들기`** 탭에서 건물 실제 외벽 색상(예: 서울대입구 에그옐로우 `#f2c22e`, 대전 성심당 `#b86b43`), 3D 간판 문구, 마감 스타일(`panel`,`brick`,`stone`,`glass`)을 고릅니다.
3. **`🚀 코드 없이 GitHub 이슈로 30초 제보`** 버튼을 누르면 좌표와 검증된 JSON이 자동 입력된 GitHub 이슈 페이지가 열립니다. 등록만 누르면 끝!

### Track 2. JSON 파일 하나로 충돌 없는 PR 보내기 (`contributions/`)
여러 사람이 동시에 기여해도 Git 충돌(Merge Conflict)이 나지 않도록 **1 PR = 1 JSON 파일** 구조를 사용합니다. **JS 번들 용량이 `0 B` 증가**하므로 수만 건의 명소,건물색도 부담 없이 추가할 수 있습니다.

- `contributions/places/<id>.json`, 동네 명소,로컬 거리,역세권 거점 (검색 `/`, 큰 지도 `M`, 3D 간판, 건물 색상 동시 반영 + `@기여자` 크레딧 표시)
- `contributions/buildings/<id>.json`, 전국 실제 건물 외벽/지붕/포인트 색상 및 마감재,옥상 크라운/루버 디테일

```bash
# 네이버,카카오,구글 지도 URL로 스캐폴딩 (서울 25구 및 전국 시군구 자동 감지!)
npm run contrib:new -- \
  --type place \
  --id daegu-kimkwangseok-gil \
  --name "대구 김광석다시그리기길" \
  --url "https://map.kakao.com/link/map/김광석길,35.8601,128.6062" \
  --wall "#c46243" \
  --style brick \
  --sign "김광석길" \
  --contributor 본인깃허브ID

# 런타임 레지스트리(public/data/community.json) 컴파일 & 검증
npm run contrib:build
npm run contrib:check
```

### Track 3. 전국 대학교 캠퍼스, 특화 거리, 블렌더 3D GLB 구역 (`zones`)
`src/zones.js` 근접 스트리밍 로더를 통해 서울 4대 캠퍼스(`snu`, `seoultech`, `uos`, `knsu`)뿐 아니라 **전국 대학교(KAIST, 부산대, 전남대, 경북대, 포스텍, 연세대, 고려대 등)**나 지역 특화 구역을 추가할 수 있습니다.

1. **절차적 캠퍼스 JSON 방식**: `public/zones/<id>.json` + `contributions/zones/<id>.json` 등록
2. **커스텀 3D 모델(`.glb`) 방식**:
   - `public/zones/<id>/<model>.glb` 배치 후 `contributions/zones/<id>.json`에 `origin: [경도, 위도]`, `files: ["<model>.glb"]`, `license: "CC0-1.0"` 또는 `"CC-BY-4.0"` 명시
   - **GLB 규격, 예산, 라이선스**: [docs/CONTRIBUTING-ASSETS.md](docs/CONTRIBUTING-ASSETS.md) (파일당 1536 KB, 텍스처 1024 px 이하, 직접 제작 또는 CC0-1.0, CC-BY-4.0, MIT, 상표 금지). `npm run assets:check`로 검사합니다.

### Track 4. 코어 WebGL 엔진, 지역 히어로 랜드마크, AI 시민 시뮬레이션 코드 기여
- **지역 히어로 랜드마크 (`src/landmarks/heroes/<id>.js`)**:
  - 랜드마크마다 독립 지연 로드(Lazy Chunk)로 분리되며 단일 청크 gzip **`< 6.0 KB`** 예산을 지킵니다.
  - 7종 공유 PBR 재질 버킷(`stone`, `glass`, `metal`, `heritage`, `accent`, `glow`, `dark`)을 사용해 추가 텍스처/드로우콜 없이 조형합니다.
- **전국 스트리밍 & 도로/지형 (`src/korea-stream.js`, `src/streamer.js`, `src/chunk-worker.js`)**:
  - 모든 주행 가능 도로와 인도는 **100% 고체 충돌체(`det === 1..2`)**여야 하며, 서울↔수도권 경계 단차는 `0.0m`를 유지합니다.
- **AI 시민 & 한국어 사회 시뮬레이션 (`src/npc/`)**:
  - 시민은 반드시 **인도 생태계(`evaluateSidewalkHabitat`)** 위에만 스폰되어야 하며(산 중턱,자동차 전용도로,교량 위 억지 소환 금지), 한국어 경어법 위반율 **`HVR = 0.0%`**(`node tests/npc-sim.mjs`)를 통과해야 합니다.

---

## 🛡️ 필수 성능, 품질 가드레일 (CI 자동 검증)

모든 Pull Request는 GitHub Actions에서 아래 기준을 자동 검사합니다. PR 제출 전 로컬에서 꼭 실행해 보세요!

```bash
npm run contrib:check            # 기여 JSON 스키마,대한민국 좌표,개인정보/안전성,동기화 검증
npm run assets:check             # 3D 모델, 텍스처 규격,예산,라이선스 검증 (docs/CONTRIBUTING-ASSETS.md)
node tests/community-oss.mjs     # 오픈소스 기여 파이프라인 & 거버넌스 단위 테스트
node tests/data-contracts.mjs    # public/data/*.json 런타임 계약 & 바이너리 청크 무결성 검증
node tests/korea-stream.mjs      # 서울↔경기 DEM 무봉합(0.0m) 및 전국 실시간 청크 합성 검증
node tests/npc-sim.mjs           # AI 시민 경어법(HVR=0%) & 인도 생태계 스폰 30개 테스트
npm run perf:quick               # 프로덕션 빌드 & 번들 예산 검증
```

| 항목 | 예산 상한 | 이유 |
|---|---|---|
| `Entry JS` (`index-*.js` gzip) | `< 60 KB` | 첫 화면 즉시 부팅 |
| `Boot Core JS` 합계 (gzip) | `< 300 KB` | 모바일/저사양 초기 로딩 보장 |
| `chunk-worker.js` (gzip) | `< 15.5 KB` | 워커에 `Three.js` 유입 원천 차단 |
| `Total JS` 전체 합계 (gzip) | `< 400 KB` | 트리셰이킹 회귀 방지 (데이터는 `public/data/*.json`으로 분리) |
| 메모리 해제 (`dispose()`) | 누수 `0` | 청크,존 진입/이탈 시 Geometry/Material/Texture 완전 해제 |

---

## 🔒 실세계 지도 프라이버시 & 안전 원칙
- 3D 간판(`sign`)이나 설명(`description`)에 **개인 휴대전화 번호(`010-...`), 일반 전화번호, 이메일 주소, 외부 광고 URL, 특정 개인 주택 식별 정보, 비방 문구**를 넣지 마세요 (`npm run contrib:check`가 자동 차단합니다).
- 보호 데이터(`public/data/npc/seoul-citizens.json`, `public/data/npc/manifest.json`)는 연구 재현성용 SHA-256 해시 잠금 대상이므로 직접 수정하지 않습니다.

---

## English Quick Summary
- **Zero-Key Setup**: `npm install && npm run dev` works out of the box (Seoul 25-gu pre-baked binary chunks + nationwide Korea live AWS Terrarium DEM & OpenFreeMap MVT streaming).
- **Conflict-Free Contributions**: Add one JSON file per place/building/zone under `contributions/{places,buildings,zones}/<id>.json`, run `npm run contrib:build && npm run contrib:check`, and open a PR, or click **`🤝 오픈소스 (O)`** in-game to submit an issue without writing code.
- **3D assets**: specs, budgets, license rules, validator and preview in [docs/CONTRIBUTING-ASSETS.md](docs/CONTRIBUTING-ASSETS.md).
- **License**: Code is **MIT** (`LICENSE`); geodata & 3D assets follow **ODbL-1.0 / CC0-1.0 / KOGL Type 1** (`docs/ASSETS.md`).
