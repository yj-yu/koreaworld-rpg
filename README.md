# Seoul & Korea 3D Open-World RPG (`yj-yu/seoulworld-rpg`)

[![License: MIT](https://img.shields.io/badge/Code_License-MIT-2563eb.svg)](LICENSE)
[![Open Data: ODbL + CC0](https://img.shields.io/badge/Data_%26_Assets-ODbL_%C2%B7_CC0_%C2%B7_KOGL-10b981.svg)](docs/ASSETS.md)
[![PRs Welcome](https://img.shields.io/badge/PRs_%26_Local_Spots-Welcome-f59e0b.svg)](CONTRIBUTING.md)

**서울 25개 자치구 전역(605.23㎢, 2,624개 500m 바이너리 청크 · 38개 히어로 랜드마크 · 27개 한강 교량 · 9개 지하철 노선)**을 초정밀 코어로 삼고, 서울 경계를 넘는 순간 **과천·판교·수원·송도 등 수도권 링부터 강원·충청·호남·영남·부산·제주·울릉도·독도까지 대한민국 전국을 실시간 3D로 스트리밍**하는 오픈소스 웹 3D 디지털 트윈 · 오픈월드 RPG입니다.

누구나 **코드 한 줄 없이 우리 동네 실제 건물 색상과 한글 간판을 제보**하거나, **JSON 파일 하나 / 블렌더 `.glb` 캠퍼스 모델 / WebGL & AI 시민 코드 PR**로 함께 대한민국 3D 월드를 완성해 갈 수 있습니다.

---

## ⚡ 30초 빠른 시작 (API 키 불필요)

```bash
git clone https://github.com/yj-yu/seoulworld-rpg.git
cd seoulworld-rpg
npm install
npm run dev            # http://localhost:5199 즉시 실행 (서울 프리베이크 + 전국 실시간 스트리밍)
```

---

## 🤝 오픈소스로 함께 만드는 4가지 참여 트랙

게임 화면 상단 **`🤝 오픈소스 (O)`** 버튼을 누르면 지금 서 있는 3D 위치에서 바로 참여할 수 있습니다. 자세한 안내는 **[CONTRIBUTING.md](CONTRIBUTING.md)** 및 **[전국 공동 구축 로드맵](docs/OPEN-SOURCE-ROADMAP.md)**을 참고하세요.

| 트랙 | 참여 대상 | 참여 방법 | 번들 비용 |
|---|---|---|---|
| **① 30초 인게임 제보** | 누구나 (비개발자 환영) | 게임 내 **`🤝 오픈소스 (O)`** → 외벽 색상·간판 입력 → **`🚀 GitHub 이슈로 30초 제보`** 클릭 | `0 B` |
| **② 1-File JSON PR** | 동네 주민 · 입문 개발자 | `npm run contrib:new -- --url "<네이버/카카오 지도 링크>" ...` 로 [`contributions/`](contributions/README.md)에 JSON 1개 추가 (Git 충돌 0%) | `0 B` |
| **③ 캠퍼스 · 3D GLB 구역** | 대학생 · 3D 모델러(Blender) | 전국 대학교 캠퍼스(`public/zones/<id>.json`) 또는 CC0 `.glb`(`≤ 1.5 MB`) 등록 | 근접 지연 로드 |
| **④ 코어 엔진 · AI 시민** | WebGL · 프론트엔드 · AI 연구자 | 지역 히어로 랜드마크(`src/landmarks/heroes/<id>.js`, `< 6 KB`), 스트리밍 최적화, 한국어 경어법(`HVR=0%`) 시민 시뮬레이션 | 예산 가드 내 |

```bash
# 예시: 카카오맵/네이버지도 링크 하나로 내 동네 명소 & 실제 건물색 스캐폴딩
npm run contrib:new -- --type place --id daejeon-sungsimdang --name "대전 성심당 본점" \
  --url "https://map.kakao.com/link/map/성심당,36.32766,127.42728" \
  --wall "#b86b43" --style brick --sign "성심당 본점" --contributor 본인깃허브ID

npm run contrib:build   # public/data/community.json 컴파일
npm run contrib:check   # 좌표·스키마·프라이버시·라이선스 검증
```

---

## 🎮 조작법

- **탐험 & 주행**: `WASD` 이동, `Shift` 달리기·니트로, `Space` 점프·드리프트·상승, `C` 하강, `F` 차량 탑승, `B` 시내버스 탑승, `V` 차고·항공 플릿, `G` 비행 / 지하철 출입, `P` 낙하산, `K` 복장·아바타
- **전국 지도 & 검색**: `/` 또는 `Ctrl+K` 전국 장소·초성(`ㅍㄱㅇ`, `ㅎㅇㄷ`, `ㅅㅅㄷ`)·네이버/카카오/구글 지도 URL 순간이동, `M` 다중 스케일 큰 지도(`서울` / `수도권` / `전국` + 마우스 휠 줌 + 클릭 이동)
- **시민 & 오픈소스 & 환경**: `E` 인근 시민 대화, `N` AI 시민 상황판(비주행 시 날씨 전환), `O` **오픈소스 참여·기여 모달**, `J` 퀘스트·도감, `Y` 레이싱, `T` 시간대(정오·노을·야경·아침), `X` 건물 투명화, `Q` 화질, `F3` 성능 HUD

---

## 🏗️ 아키텍처 핵심

| 구성 요소 | 주요 파일 | 역할 |
|---|---|---|
| **바이너리 청크 & 2-Tier DEM 코덱** | `src/chunk-format.js` | `500m` 도시 청크(`SEOU`), `1000m` 정밀 지형(`HDEM`), `2km` 전국 지형 개요(`HDEO`), 원경 `HLOD` |
| **오프스레드 지오메트리 워커** | `src/chunk-worker.js` | 건물·실측/커뮤니티 외벽색·100% 고체 3D 도로/인도·한국 수목 오프스레드 빌드 (`< 15.5 KB` gzip) |
| **서울 코어 + 전국 3D 스트리머** | `src/streamer.js`, `src/korea-stream.js` | 서울 2,624 청크 프리베이크 + 서울 경계 `0.0m` 무봉합 수도권·전국 MVT/Terrarium 실시간 합성 |
| **실제 한글 3D 간판 아틀라스** | `src/signs.js` | 외벽 밀착 3D 입체 간판 박스 (청크당 1 Draw Call, 커뮤니티 기여 간판 실시간 병합) |
| **특화 구역 & 전국 캠퍼스 로더** | `src/zones.js` | 대학교 캠퍼스 절차적 건축 컴파일러 및 커뮤니티 `.glb` 근접 스트리밍 |
| **38 히어로 랜드마크 & 한강 27교** | `src/landmarks/`, `src/hanriver.js` | 랜드마크별 독립 Lazy Chunk(`< 6 KB`) + 실시간 한강 물결 셰이더 & 27개 교량 |
| **한국어 AI 시민 생태계 (SeoulSim)** | `src/npc/` | Nemotron-Personas-Korea 25구 코호트, 인도 생태계 서식지 기반 스폰, 한국어 경어법(`HVR = 0.0%`) |
| **오픈소스 커뮤니티 레이어** | `src/community.js`, `scripts/contrib.mjs` | 충돌 없는 `contributions/**` → `public/data/community.json` 컴파일 및 인게임 30초 기여 도구 |

---

## 🧪 검증 및 빌드 스크립트

```bash
npm run contrib:check          # 커뮤니티 기여 JSON 스키마·좌표·안전성·동기화 검사
npm run test:oss               # 오픈소스 기여 파이프라인 + 33개 런타임 데이터 계약 테스트
npm run perf:quick             # 프로덕션 번들 빌드 + Gzip 용량 예산(Boot < 300KB, Total < 400KB) 검증
npm run perf                   # 실브라우저 헤드리스 WebGL + Zero-Hitch 프레임/메모리 예산 검증
node tests/korea-stream.mjs    # 전국 지형·아틀라스·서울↔경기 0.0m 경계 스티칭·실시간 청크 테스트
node tests/npc-sim.mjs         # AI 시민 경어법(HVR=0%)·인도 생태계 스폰 30개 단위 테스트
```

---

## 📜 라이선스 및 자료 출처

- **소스 코드**: [MIT License](LICENSE) (`src/`, `scripts/`, `tests/`)
- **지도·지형·3D 에셋**: [docs/ASSETS.md](docs/ASSETS.md) 참조
  - 지도·건물·도로 벡터: © OpenStreetMap contributors (ODbL-1.0), Overture Maps Foundation (ODbL-1.0), OpenFreeMap
  - 지형 고도(DEM): AWS Terrain Tiles (SRTM / GMTED2010 / ETOPO1)
  - PBR 재질 및 모듈러 캐릭터: Poly Haven (CC0-1.0), Quaternius (CC0-1.0)
  - 공공데이터(키 연동 시): 국토교통부 V-World · 건축HUB · 소상공인시장진흥공단 · 서울 열린데이터광장 (공공누리 제1유형)
