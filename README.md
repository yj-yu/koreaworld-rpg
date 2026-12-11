# Korea Openworld Opensource Project (KO-OP Korea)

[![License: MIT](https://img.shields.io/badge/Code_License-MIT-2563eb.svg)](LICENSE)
[![Open Data](https://img.shields.io/badge/Data_%26_Assets-ODbL%2C_CC0%2C_CC_BY%2C_KOGL-10b981.svg)](docs/ASSETS.md)
[![PRs Welcome](https://img.shields.io/badge/PRs_%26_Local_Spots-Welcome-f59e0b.svg)](CONTRIBUTING.md)

[English](#korea-world-rpg) | [한국어](#한국어)

A project to build a virtual South Korea you can walk around in your web browser.

You start in Seoul by default, or at your own location if your browser can share GPS. The goal is an open source, open world RPG where the terrain and roads of the whole country connect, and you can take a trip, drive a car, ride buses and the subway, and talk with citizens on the street. We hope anyone can take part, and over time we want to grow it with the latest AI models.

The game has an English UI. Press **🌐 English** at the top right of the loading screen, or pick it under Menu, Settings, Language. You can also open the game with `?lang=en`. Shop signs, place names and citizen dialogue stay in Korean.

## Goal

Keep building until the cities in the game matches the real Korea: the color of the buildings in each alley, the shop signs, the bus stops and street trees, down to every crosswalk.

We started this planning to keep going for at least five years, until it gets hard to tell from the real thing. Cities keep changing, so we will keep maintaining it together with AI, and we plan to make heavy use of open source AI models and world models.

That is why we don't want to build it alone. The people who know a neighborhood best are the people who live there, and every neighborhood holds its own stories. Just telling us the color of a building you pass every day, or which shop is on its first floor, moves the map one step closer to reality. You don't need to know how to code to help.

Everything we make is public by default. Code is MIT, and data follows the license of its source. As long as you cite us or credit the source, you are welcome to build your own city or project on top of this repository, or use it in research and teaching. What we keep as a principle is that what we build together goes back to everyone.

Project page, regenerated automatically with each major update:
https://yj-yu.github.io/koreaworld-rpg/project/
(screenshots, social simulation results, data sources, BibTeX)

Play on Hugging Face: https://huggingface.co/spaces/yj2218/ko-op

Research dataset on Hugging Face (synthetic citizens, simulation outputs, agent benchmark):
https://huggingface.co/datasets/yj2218/koop-research

## Run it

No API keys needed.

```bash
git clone https://github.com/yj-yu/koreaworld-rpg.git
cd koreaworld-rpg
npm install
npm run dev            # http://localhost:5199
```

## How to contribute

Press the `Contribute (O)` button at the top of the game screen to report something right where you are standing. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [nationwide roadmap](docs/OPEN-SOURCE-ROADMAP.md) for details.

| Way | Good for | What you do |
|---|---|---|
| Report in game | Anyone | Enter a facade color and sign under `O` and send it as a GitHub issue |
| One JSON file | Locals, first time contributors | Add one file to [`contributions/`](contributions/README.md) from a map link |
| Campuses and 3D models | Students, Blender users | Add a `.glb` prop, landmark or zone with one manifest, see the [asset guide](docs/CONTRIBUTING-ASSETS.md) |
| Engine and citizens | WebGL, frontend, AI researchers | Landmarks, streaming performance, Korean speaking citizen simulation |

Adding a local spot from a KakaoMap or Naver Map link:

```bash
npm run contrib:new -- --type place --id daejeon-sungsimdang --name "대전 성심당 본점" \
  --url "https://map.kakao.com/link/map/성심당,36.32766,127.42728" \
  --wall "#b86b43" --style brick --sign "성심당 본점" --contributor your-github-id

npm run contrib:build   # build public/data/community.json
npm run contrib:check   # check coordinates, format, personal info, license
```

Adding a 3D model or texture: follow the [asset contribution guide](docs/CONTRIBUTING-ASSETS.md) (spec, budgets, licenses, `npm run assets:check`, or skip git entirely with the [upload page](https://yj-yu.github.io/koreaworld-rpg/contribute/)). Reusable tools are listed in [tools/README.md](tools/README.md).

## Controls

- Moving and driving: `WASD` move, `Shift` run, `Space` jump, `C` descend, `F` get in a car, `B` ride a bus, `V` garage, `G` fly and enter the subway, `P` parachute, `K` avatar
- Map and search: `/` or `Ctrl+K` to search places, Korean initials or map URLs, `M` big map
- Other: `E` talk to citizens, `N` citizen dashboard, `O` contribute, `J` quests, `Y` racing, `T` time of day, `Shift+T` digital twin, `X` building X-ray, `Q` quality, `F3` performance info

## Structure

| Part | Files | What it does |
|---|---|---|
| Chunk format | `src/chunk-format.js` | 500 m city chunks, 1 km detailed terrain, 2 km nationwide terrain, far skyline |
| Geometry worker | `src/chunk-worker.js` | Builds buildings, roads, sidewalks and trees off the main thread |
| Streaming | `src/streamer.js`, `src/korea-stream.js` | Joins Seoul chunks and nationwide terrain without seams |
| Signs | `src/signs.js` | Draws Korean shop signs in one draw call per chunk |
| Campuses | `src/zones.js` | Loads university campuses and community `.glb` files as you get close |
| Landmarks and the Han | `src/landmarks/`, `src/hanriver.js` | About 230 landmarks, 27 Han River bridges, river water |
| Citizens | `src/npc/` | Citizens shaped by each district's population traits, with Korean dialogue |
| Social simulation | `research/seoulsim/` | Headless simulation that scales to Seoul's population (published results use a 200k sample): households, work and school, daily routines, meetings and social networks, needs driven behavior, GPU LLM hookup. Compared with 2025 living population data ([method](docs/research/SEOULSIM-ODD.md), [results](docs/research/RESULTS.md)) |
| Research kit | `research/kit/` | Run your own agent model (any language, or an OpenAI compatible server) in the same synthetic city on fixed tracks, with record and replay, and compare with the rule baseline. Code and synthetic data only ([how to](research/kit/README.md), [dataset](https://huggingface.co/datasets/yj2218/koop-research)) |
| Digital twin | `public/twin/` | `Shift+T`: real weather, air quality and sun for where you stand (one tap matches the game sky), the dataset, license and date behind the building in view, GeoJSON export with provenance, and every model number compared with official statistics ([notes](docs/research/TWIN.md)) |
| English UI | `public/i18n/` | Optional English UI text, loaded only when picked (`en.json` holds the strings) |
| Community | `src/community.js`, `scripts/contrib.mjs` | Collects reports from `contributions/` into the game |

## Checks

```bash
npm run contrib:check          # check contribution files
npm run assets:check           # check 3D models and textures
npm run test:oss               # contribution pipeline and data contract tests
npm run perf:quick             # production build and transfer budget
npm run perf                   # frame and memory budget in a browser
node tests/korea-stream.mjs    # seams between nationwide terrain and Seoul
node tests/npc-sim.mjs         # citizen dialogue and placement
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3   # run and export the social simulation
```

## Citing

If you use or mention KO-OP (Korea World RPG) in a paper, report or another project, please cite it with the BibTeX below. The "Cite this repository" button on the right of the GitHub page shows the same information ([CITATION.cff](CITATION.cff)).

```bibtex
@software{koop2026,
  author       = {{KO-OP Contributors}},
  title        = {KO-OP: A Playable Open-Data Digital Twin of Korea},
  year         = {2026},
  version      = {0.1.0},
  url          = {https://github.com/yj-yu/koreaworld-rpg},
  note         = {Live demo: https://yj-yu.github.io/koreaworld-rpg/},
  license      = {MIT}
}
```

If you also use the map and terrain data, please credit the original providers listed below (OpenStreetMap, Overture Maps, ESA WorldCover and others).

## License and data sources

- Source code: [MIT License](LICENSE) (`src/`, `scripts/`, `tests/`)
- Maps, terrain, 3D assets: see [docs/ASSETS.md](docs/ASSETS.md)
  - Maps, buildings, roads: © OpenStreetMap contributors (ODbL-1.0), Overture Maps Foundation (ODbL-1.0), OpenFreeMap
  - Elevation: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1)
  - Land cover: ESA WorldCover 2021 v200 10m (CC BY 4.0, © ESA WorldCover project), baked by `scripts/build-korea-landcover.py` into 40 m, 16 km tiles (`public/korea/lc_*.bin`) and used for shore sand, farmland, bare ground and wetland colors. Seoul terrain tiles get park grass, urban forest and farmland painted from the 10 m source by `scripts/paint-worldcover-seoul.py` (roads, buildings and park props excluded)
  - Materials and characters: Poly Haven (CC0-1.0), Quaternius (CC0-1.0)
  - Citizen population traits: NVIDIA Nemotron-Personas-Korea (CC-BY-4.0)
  - Places and facilities: Overture Maps places and base themes (CDLA-Permissive-2.0, ODbL-1.0 for parts derived from OSM)
  - Subway stations and lines: Wikidata (CC0-1.0), OpenStreetMap (ODbL-1.0)
  - Road names: Ministry of the Interior and Safety road name address map (KOGL Type 1)
  - Seoul Open Data Plaza (KOGL Type 1): intersection locations, street trees (OA-22904), bus lanes (OA-22396), living population (OA-15439, for simulation comparison) and more
  - Small Enterprise and Market Service commercial district data (KOGL Type 1): shop names on signs
  - Statistics Korea KOSIS (KOGL Type 1): census, life tables, household survey, regional accounts and industry tables for the population and economy simulations; resident registration population (Ministry of the Interior and Safety) for the national governance model
  - Seoul Open Data Plaza safety centre locations (OA-21072) and senior halls (OA-15052) for the social problems lab
  - Other public data downloaded with your own keys: MOLIT V-World, Building HUB (KOGL Type 1)
  - Browser AI citizens (optional): Qwen3 0.6B ONNX (Apache-2.0), downloaded from Hugging Face the first time you turn it on, not stored in this repository
  - Real business and institution names are shown as written in public data, and trademarks and logos belong to their owners. Vehicles and the suit use generic names and are not modeled on specific products.

---

# 한국어

웹 브라우저에서 걸어 다닐 수 있는 가상 대한민국을 만드는 프로젝트입니다.

일단 기본은 서울에서 시작하지만, 본인 GPS가 가능하다면, 본인 위치에서 시작할 수 있습니다. 전국 지형과 도로가 이어지고, 여행을 떠나며 차를 몰고, 버스와 지하철을 타고, 길에서 시민과 이야기할 수 있는 오픈소스 오픈월드 RPG를 지향합니다. 모두가 참여할 수 있다면 좋겠고, 장기적으로는 최신 AI 모델들을 적용해 발전시키려 합니다.

게임 화면은 영어로도 볼 수 있습니다. 로딩 화면 오른쪽 위 **🌐 English** 버튼이나 메뉴, 설정, Language에서 고르고, 주소 끝에 `?lang=en`을 붙여도 됩니다. 간판, 지명, 시민 대사는 한국어 그대로입니다.

## 프로젝트 목표는..

게임 속 서울이 실제 한국과 똑같아질 때까지 계속 만드는 것입니다. 골목의 건물 색, 상가 간판, 정류장과 가로수, 횡단보도 하나까지요.

적어도 5년 이상, 현실과 구분하기 어려워질 때까지 이어갈 생각으로 시작했습니다. 도시는 계속 바뀌니 AI와 함께 계속 유지보수 하고요. 오픈소스 AI 모델과 월드모델을 적극 활용하려고 합니다.
그래서 혼자 만들지 않으려고 합니다. 자기 동네를 가장 잘 아는 사람은 그 동네에 사는 사람이고, 여러 이야기가 담겨 있다고 생각합니다. 매일 지나다니는 건물 외벽이 무슨 색인지, 1층에 어떤 가게가 있는지 알려 주는 것만으로도 지도는 한 칸씩 현실에 가까워집니다. 코드를 몰라도 참여해 주세요.

만든 것은 모두 공개를 원칙으로 합니다. 코드는 MIT, 데이터는 출처의 라이선스를 그대로 따릅니다. 인용하거나 출처만 밝힌다면, 누군가 이 저장소를 기반으로 자기 도시나 프로젝트를 만들어도 좋고, 연구나 수업에 써도 좋습니다. 함께 만든 결과가 다시 모두의 것이 되는 것이 지키고 싶은 원칙입니다.

AI 프로젝트 소개 페이지, 주요 업데이트 마다 자동으로 생성됩니다.
https://yj-yu.github.io/koreaworld-rpg/project/ 
(스크린샷, 사회 시뮬레이션 결과, 데이터 출처, BibTeX)

허깅페이스에서 플레이: https://huggingface.co/spaces/yj2218/ko-op

허깅페이스 연구 데이터셋 (합성 시민, 시뮬레이션 결과, 에이전트 벤치마크):
https://huggingface.co/datasets/yj2218/koop-research

## 바로 실행하기

API 키 없이 실행됩니다.

```bash
git clone https://github.com/yj-yu/koreaworld-rpg.git
cd koreaworld-rpg
npm install
npm run dev            # http://localhost:5199
```

## 참여하는 방법

게임 화면 위쪽의 `오픈소스 (O)` 버튼을 누르면 지금 서 있는 자리에서 바로 제보할 수 있습니다. 자세한 안내는 [CONTRIBUTING.md](CONTRIBUTING.md)와 [전국 확장 로드맵](docs/OPEN-SOURCE-ROADMAP.md)에 있습니다.

| 방법 | 이런 분께 | 하는 일 |
|---|---|---|
| 게임 안에서 제보 | 누구나 | `O` 버튼에서 외벽 색과 간판을 입력하고 GitHub 이슈로 보내기 |
| JSON 파일 하나 | 동네 주민, 처음 기여하는 개발자 | 지도 링크로 [`contributions/`](contributions/README.md)에 파일 하나 추가 |
| 캠퍼스와 3D 모델 | 대학생, Blender 사용자 | 매니페스트 하나와 `.glb` 소품, 랜드마크, 구역 추가, [에셋 기여 안내](docs/CONTRIBUTING-ASSETS.md#한국어) 참고 |
| 엔진과 시민 | WebGL, 프론트엔드, AI 연구자 | 랜드마크, 스트리밍 성능, 한국어로 말하는 시민 시뮬레이션 |

카카오맵이나 네이버 지도 링크 하나로 동네 명소를 추가하는 예시입니다.

```bash
npm run contrib:new -- --type place --id daejeon-sungsimdang --name "대전 성심당 본점" \
  --url "https://map.kakao.com/link/map/성심당,36.32766,127.42728" \
  --wall "#b86b43" --style brick --sign "성심당 본점" --contributor 본인깃허브ID

npm run contrib:build   # public/data/community.json 만들기
npm run contrib:check   # 좌표, 형식, 개인정보, 라이선스 확인
```

3D 모델이나 텍스처는 [에셋 기여 안내](docs/CONTRIBUTING-ASSETS.md#한국어)를 따릅니다 (규격, 예산, 라이선스, `npm run assets:check`, git 없이 [업로드 페이지](https://yj-yu.github.io/koreaworld-rpg/contribute/)로 보내도 됩니다). 다시 쓸 수 있는 도구 목록은 [tools/README.md](tools/README.md)에 있습니다.

## 조작법

- 이동과 주행: `WASD` 이동, `Shift` 달리기, `Space` 점프, `C` 하강, `F` 차 타기, `B` 버스 타기, `V` 차고, `G` 비행과 지하철 출입, `P` 낙하산, `K` 아바타
- 지도와 검색: `/` 또는 `Ctrl+K`로 장소, 초성, 지도 URL 검색, `M` 큰 지도
- 그 밖에: `E` 시민과 대화, `N` 시민 상황판, `O` 참여하기, `J` 퀘스트, `Y` 레이싱, `T` 시간대, `Shift+T` 디지털 트윈, `X` 건물 투명화, `Q` 화질, `F3` 성능 정보

## 구조

| 부분 | 파일 | 하는 일 |
|---|---|---|
| 청크 형식 | `src/chunk-format.js` | 500m 도시 청크, 1km 정밀 지형, 2km 전국 지형, 원경 스카이라인 |
| 지오메트리 워커 | `src/chunk-worker.js` | 건물, 도로, 인도, 나무를 메인 스레드 밖에서 생성 |
| 스트리밍 | `src/streamer.js`, `src/korea-stream.js` | 서울 청크와 전국 지형을 경계 없이 이어 붙이기 |
| 간판 | `src/signs.js` | 한글 간판을 청크마다 한 번의 드로우 콜로 그리기 |
| 캠퍼스 | `src/zones.js` | 대학 캠퍼스와 커뮤니티 `.glb`를 가까이 갈 때 불러오기 |
| 랜드마크와 한강 | `src/landmarks/`, `src/hanriver.js` | 랜드마크 230여 곳과 한강 다리 27개, 한강 물결 |
| 시민 | `src/npc/` | 자치구별 인구 특성을 반영한 시민과 한국어 대화 |
| 사회 시뮬레이션 | `research/seoulsim/` | 서울 인구 규모까지 늘릴 수 있는 헤드리스 시뮬레이션(공개 결과는 20만 명 표본): 가구, 직장과 학교, 하루 일과, 만남과 관계망, 욕구 기반 자율 행동, GPU LLM 연동. 2025 생활인구와 비교 ([방법](docs/research/SEOULSIM-ODD.md), [결과](docs/research/RESULTS.md)) |
| 연구 키트 | `research/kit/` | 연구자가 자기 에이전트 모델(어떤 언어든, OpenAI 호환 서버도 가능)을 같은 합성 도시에서 정해진 과제로 돌리고 기록과 재현, 규칙 기준선과 비교. 코드와 합성 데이터만 공개 ([사용법](research/kit/README.md), [데이터셋](https://huggingface.co/datasets/yj2218/koop-research)) |
| 디지털 트윈 | `public/twin/` | `Shift+T`: 서 있는 곳의 실제 날씨, 대기질, 해 위치(한 번에 게임 하늘 맞추기), 바라보는 건물의 원자료, 라이선스, 날짜, 출처가 붙은 GeoJSON 내보내기, 공식 통계와 비교한 모든 모형 숫자 ([설명](docs/research/TWIN.md)) |
| 영어 화면 | `public/i18n/` | 고를 때만 받는 영어 화면 문구 (`en.json`에 문구 모음) |
| 커뮤니티 | `src/community.js`, `scripts/contrib.mjs` | `contributions/`의 제보를 모아 게임에 반영 |

## 검사

```bash
npm run contrib:check          # 기여 파일 검사
npm run assets:check           # 3D 모델, 텍스처 검사
npm run test:oss               # 기여 파이프라인과 데이터 계약 테스트
npm run perf:quick             # 프로덕션 빌드와 전송량 예산 확인
npm run perf                   # 브라우저에서 프레임과 메모리 예산 확인
node tests/korea-stream.mjs    # 전국 지형과 서울 경계 이음새
node tests/npc-sim.mjs         # 시민 대화와 배치
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3   # 사회 시뮬레이션 실행과 내보내기
```

## 인용하기

논문, 보고서, 다른 프로젝트에서 KO-OP(Korea World RPG)를 쓰거나 언급하셨다면 아래 BibTeX로 인용해 주세요. GitHub 저장소 오른쪽의 "Cite this repository" 버튼도 같은 정보([CITATION.cff](CITATION.cff))를 보여 줍니다.

```bibtex
@software{koop2026,
  author       = {{KO-OP Contributors}},
  title        = {KO-OP: A Playable Open-Data Digital Twin of Korea},
  year         = {2026},
  version      = {0.1.0},
  url          = {https://github.com/yj-yu/koreaworld-rpg},
  note         = {Live demo: https://yj-yu.github.io/koreaworld-rpg/},
  license      = {MIT}
}
```

지도와 지형 데이터를 함께 쓰셨다면 아래 라이선스와 자료 출처의 원 제공처(OpenStreetMap, Overture Maps, ESA WorldCover 등)도 함께 표기해 주세요.

## 라이선스와 자료 출처

- 소스 코드: [MIT License](LICENSE) (`src/`, `scripts/`, `tests/`)
- 지도, 지형, 3D 에셋: 자세한 내용은 [docs/ASSETS.md](docs/ASSETS.md)
  - 지도, 건물, 도로: © OpenStreetMap contributors (ODbL-1.0), Overture Maps Foundation (ODbL-1.0), OpenFreeMap
  - 지형 고도: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1)
  - 토지 피복: ESA WorldCover 2021 v200 10m (CC BY 4.0, © ESA WorldCover project), `scripts/build-korea-landcover.py`로 40m, 16km 타일(`public/korea/lc_*.bin`)로 구움. 해안 모래, 농경지, 맨땅, 습지 색 배정에 사용. 서울 지형 타일은 `scripts/paint-worldcover-seoul.py`로 10m 원본에서 공원 잔디, 도심 숲, 농경지를 칠함 (도로, 건물, 공원 소품 주변 제외)
  - 재질과 캐릭터: Poly Haven (CC0-1.0), Quaternius (CC0-1.0)
  - 시민 인구 특성: NVIDIA Nemotron-Personas-Korea (CC-BY-4.0)
  - 장소, 시설: Overture Maps places와 base 테마 (CDLA-Permissive-2.0, OSM 유래 부분은 ODbL-1.0)
  - 지하철역과 노선: Wikidata (CC0-1.0), OpenStreetMap (ODbL-1.0)
  - 도로 이름: 행정안전부 도로명주소 전자지도 (공공누리 제1유형)
  - 서울 열린데이터광장 (공공누리 제1유형): 교차로 위치, 가로수(OA-22904), 버스전용차로(OA-22396), 생활인구(OA-15439, 시뮬레이션 비교용) 등
  - 소상공인시장진흥공단 상가(상권)정보 (공공누리 제1유형): 간판 상호
  - 통계청 KOSIS (공공누리 제1유형): 인구, 경제 시뮬레이션의 인구총조사, 생명표, 가계동향, 지역계정, 산업 통계. 전국 시정 모형의 시군구 인구는 행정안전부 주민등록 인구
  - 서울 열린데이터광장 소방 안전센터 위치(OA-21072), 경로당 목록(OA-15052): 사회문제 실험실
  - 그 밖에 키를 연결해 내려받는 공공데이터: 국토교통부 V-World, 건축HUB (공공누리 제1유형)
  - 브라우저 AI 시민(선택 기능): Qwen3 0.6B ONNX (Apache-2.0), 처음 켤 때 Hugging Face에서 내려받으며 저장소에는 들어 있지 않음
  - 실제 상호와 기관명은 공공데이터에 적힌 그대로 표시하며, 상표와 로고는 각 권리자에게 있습니다. 차량과 슈트는 특정 상품을 본뜨지 않은 일반 명칭을 씁니다.
