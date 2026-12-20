# Shared road survey layers (agent readable)

[한국어](#한국어) | [English](#english)

## English

For 3D lane paths and heights start with the [HD road map](#ngii-hd-road-map-정밀도로지도). For API requests and field meanings see the [source guide](../../docs/ROAD-SOURCES.md#english), [API index](road-apis.json) and [codebook](hd-codes.json). Original deliveries stay on the project Drive.

The four local files below are compressed GeoJSON, ready to read with `zcat` or a JSON parser.

Every file is a `FeatureCollection` with:

- `source`: original file name, SHA-256 of the file that was converted, licence note.
- `crs_note`: coordinates are WGS84 `[lon, lat]`, rounded to 1e-6 degree (about 0.1 m). The rounding is not a statement of survey accuracy.
- `layers`: original SHP or sheet, its CRS, shape count and kept fields.
- `features`: one per source record. Every attribute is kept except internal admin columns listed below. Empty values are left out.

Read in Node:

```js
import zlib from 'node:zlib'; import fs from 'node:fs';
const fc = JSON.parse(zlib.gunzipSync(fs.readFileSync('data/ngii/seoul-a055-turn-arrows.geojson.gz')));
```

Game coordinates: use `wgs84ToLocal(lat, lon)` in `scripts/lib/ngii-hdmap.js`.

### Files

| File | Source | Features | Geometry | Used in the game now |
| --- | --- | ---: | --- | --- |
| `tunnels-n3a-a0110020.geojson.gz` | NGII continuous digital topographic map, tunnel layer N3A_A0110020 (nationwide) | 3,647 | Polygon (tunnel footprint) | No. Tunnels come from OSM. |
| `seoul-a055-turn-arrows.geojson.gz` | Seoul traffic safety facilities A055_P 방향표시 (road arrows), 2026-09-10 | 158,373 | Point | Yes, through `scripts/build-seoul-turn-arrows.mjs` |
| `seoul-a058-bus-lanes-20260213.geojson.gz` | Seoul A058_L 선규제차선, 2026-02-13 extract (bus lane lines only) | 3,249 | LineString | Yes, bus lanes |
| `seoul-crosswalks-20260824.geojson.gz` | Seoul Open Data Plaza, 교차로 및 횡단보도 시설 위치정보, 2026-08-24 | 21,775 | Point | Yes, `scripts/build-seoul-signals.mjs` |

Licence: Korea Open Government Licence Type 1 (공공누리 제1유형) for NGII and Seoul data. Credit the original publisher.

### Checking the road markings

Run `node tests/seoul-turn-arrows.mjs` to compare every stored marking against the Seoul TOPIS A055_P export.
The export rounds positions and omits the view flag. Use the original SHP and DBF for a new selection.
Keep the physical row order when joining the files. A DBF deletion also suppresses the corresponding shape.
Two bicycle symbols without a recorded direction retain the original zero rotation as a display convention.

To rebuild only the spatial index from the exact stored coordinates, run
`node scripts/build-seoul-turn-arrows.mjs --reindex public/data/seoul-turn-arrows.bin --out out/arrows.bin`.
This preserves the decimetre positions and groups them in the same 250 m cells the game queries.

### Checking the bus lanes

Run `node tests/seoul-bus-lanes.mjs` to compare the simplified OA-22396 lines with the Seoul A058_L export.
Check the driving table with `node scripts/build-bus-lane-roads.mjs --check` and the chunk flags with
`node scripts/build-seoul-bus-lanes.mjs --check --stats`. Both checks work offline.

Each builder measures how much of the road runs alongside a surveyed line. Overlapping stretches of the same
kind count once. The map needs 40% coverage within half a road width plus 4 m. Chunks need 45% and at
least 20 m within half a road width plus 2 m. These estimates account for the different road geometries.
A chunk favours a median lane and preserves the separate use of the kerb bit on explicit roads.

If two road edits conflict in the compact `public/data/arch-map/index.json`, finish merging the chunks,
the manifest and the matching `arch-inst` tiles first. Run `node scripts/resolve-arch-index.mjs` to check
the two versions in the conflict markers. It accepts only identical building assignments and verifies each
chunk against its instance header and at least one side of the index. Add `--write` to replace the conflicted
file. Rebuild the driving table with `node scripts/build-bus-lane-roads.mjs` after a map change.
Run the checks above and `node tests/data-contracts.mjs` before staging either index.

### Field codes

Tunnels (`SCLS`): `A0110020` road tunnel, `A0071213` railway tunnel. `LENG` length m, `WIDT` width m, `HEIG` height m, `NAME` name (may be missing).

A055_P road arrows (`A055_KND_C`, kind):
001 no right turn, 002 no straight, 003 no left or right turn, 004 no U-turn, 005 left, 006 right, 007 straight, 008 straight and left, 009 straight and right, 010 U-turn, 011 left and U-turn, 012 no left turn, 013 left and right, 014 straight, left and right, 015 straight and U-turn, 016 no straight or U-turn, 017 no straight or right, 018 no straight or left, 019 uphill, 020 U-turn (to the right), 021 yield, 022 bicycle only road, 023 bicycle priority road, 024 no left turn or U-turn.
`DRN` heading in degrees as stored by the source (check against the lane before relying on it), `LENX` length m.

A058_L lines (`A058_KND_C` main, `A058_KND2_` sub):
001 centre line (sub 001 yellow solid, 002 yellow dashed, 003 yellow double, 004 solid/dashed, 005 dashed/solid), 002 reversible lane (001 yellow double solid, 002 yellow double dashed), 003 U-turn zone (white dashed), 004 stop line (white solid), 005 bus lane, kerbside (001 blue solid, 002 blue dashed, 003 blue double solid, 004 blue double dashed), 006 lane line (001 white solid, 002 white dashed), 007 edge line, 008 no lane change (001 solid, 002 solid/dashed, 003 dashed/solid), 009 no parking (yellow dashed), 010 no stopping or parking, 011 variable parking, 012 guide line (white dashed), 013 bicycle crossing, 014 no stopping box, 015 bus stop box, 016 road obstacle (001 yellow, 002 white), 017 bus lane, median (as 005), 018 bicycle priority road (as 005).

Shared codes: `STAT_CDE` 001 good, 002 damaged, 003 painted, 004 worn. `EVE_CDE` 001 ground, 002 elevated, 003 underground. `ROD_GBN_CD` 001 city road (시도), 002 district road (구도). `GU_CDE` district code of the source system. `ESB_YMD` install date. `MGRNU` facility id.

Dropped admin columns (not road facts): police station codes, work and approval state, view flag, office, history ids, construction ids, managing agency, replacement date.

### NGII HD road map (정밀도로지도)

Keep [data-hdmap](https://github.com/yj-yu/koreaworld-rpg/tree/data-hdmap) separate from main. There are two ways to inspect a location.

- `survey-3d/` holds 3,562,557 objects from eight layers collected on 2026-12-13. Use the command below for heights, lane topology, edges and types. These 17 urban extracts and 10 motorway corridors have gaps. Check the local coverage before modelling.
- `hd-tiles/` contains six 2D GeoJSON files exported by `scripts/export-hd-tiles-geojson.mjs` from the game's filtered `public/data/hd` tiles. Compare these against what the renderer actually draws.

The [reader](../../scripts/hd-survey.py) uses Python 3.11+ with the standard library. It checks the hash of each selected tile. Use the local Git ref or pass `--root` with a checked-out `survey-3d` directory. The first fetch transfers the dataset. Later queries use local objects. Use [the fixed snapshot](https://github.com/yj-yu/koreaworld-rpg/tree/657649b55caa501460f009686f20dc0753d8617b) with `--ref 657649b55` for this example if the branch moves.

```sh
git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
python3 scripts/hd-survey.py --near 126.981667 37.476584 --radius 230 --format summary
python3 scripts/hd-survey.py --world 323.6 9976.3 --radius 230 --format levels
python3 scripts/hd-survey.py --bbox 126.977 37.473 126.986 37.480 --layers A1,A2,B2 --out sadang.geojson
python3 scripts/hd-survey.py --world -1916.5 5854.8 --radius 225 --layers A2 --id A223AD000889 --format game
git show origin/data-hdmap:hd-tiles/lanes.geojson.gz | gzip -dc | head -c 500
```

The reader uses `--bbox W S E N` and `--near longitude latitude`. GeoJSON returns longitude, latitude and optional source height. In `--format game` vertices are **[east x, south z, source height]** in game metres. The separate WFS collector accepts a south-first bbox and stores **[x, height, z]**. Do not swap axes between these tools.

Match the feature ID (layer plus WFS number) within one release. A road reference in `properties.id` can recur. Check geometry, travel direction and adjacent references before joining. `--format levels` estimates vertical separation where A2 links cross at a transverse angle. Check the actual bridge underside, rails and supports for vehicle clearance. Absolute vertical datum remains unverified. See [how to validate and rebuild](../../docs/ROAD-SOURCES.md#english).

### What is still only on Drive

| Drive file | Size | Content | Status |
| --- | ---: | --- | --- |
| `A054_P(노면표시).zip` | 26.6 MB | Seoul road text markings (문자표시, e.g. 천천히, 어린이보호구역) | Not converted: over the 10 MB connector limit |
| `차선시설물현황_0724.xlsx` | 20.7 MB | Seoul lane facility points by district (2023-07-24), kind and colour | Not converted: over the limit |
| `A058_L_차선.zip` | 27.2 MB | Full Seoul A058_L lines | Used by `build-seoul-lines.mjs` from a local copy; not shared here |
| `C_UQ151.zip` | 290 MB | Urban planning road facilities (도시계획시설 도로, UPIS), road function and plan state | Not converted |
| `N3A_A0070000.zip` | 18.6 MB | NGII bridges (nationwide) | Used by `build-korea-roads.mjs` from a local copy |
| `전자지도/*.zip` | 27 to 689 MB | Road name address maps per province (TL_SPRD_*) | Used by the national road build from local copies |
| `AL_D162_*`, `AL_D164_*` | up to 154 MB | Building registers per province | Used by `build-korea-buildings.mjs` |

### Rebuild

```sh
node scripts/share-ngii-layer.mjs <zip or xlsx> --out=data/ngii/<name>.geojson.gz --drop=<cols> --source="..."
```

Exact arguments per file are in `data/ngii/sources.json`. Add `--check` to compare with the committed file.

## 한국어

`node tests/seoul-turn-arrows.mjs`로 게임의 도로 표시와 서울시 TOPIS A055_P 가공본을 대조합니다.
가공본은 좌표를 반올림하고 표시 여부를 제외했습니다. 시설을 다시 선별할 때는 원본 SHP와 DBF가 필요합니다.
두 파일은 물리적 행 번호로 연결하며 DBF에서 삭제한 행의 도형은 함께 건너뜁니다.
방향 값이 없는 자전거 표지 두 곳은 화면 표시용으로 기존 회전값 0을 유지합니다.
[색인 재생성 명령](#checking-the-road-markings)은 저장된 좌표를 보존하고 게임과 같은 250 m 격자로 묶습니다.

`node tests/seoul-bus-lanes.mjs`로 서울시 A058_L 가공본과 OA-22396 단순화 선형을 대조합니다.
[주행용 표와 청크 검사](#checking-the-bus-lanes)는 인터넷 연결 없이 실행할 수 있습니다.
도로와 나란한 버스전용차로의 길이를 재고 같은 종류가 겹친 구간은 한 번만 셉니다.
지도에서는 도로 반폭에 4 m를 더한 거리 안에서 40% 이상, 청크에서는 2 m를 더한 거리 안에서 45% 이상이면서
20 m 이상인 경우를 채택합니다. 두 도로망의 선형 차이를 고려한 추정 기준입니다.
청크는 중앙차로를 우선하고 별도 지정 도로에서는 가로변 차로와 같은 비트에 든 기존 정보를 유지합니다.

두 도로 수정이 `public/data/arch-map/index.json` 한 줄에서 충돌하면 청크와 매니페스트, 해당
`arch-inst` 파일부터 병합합니다. 충돌 표시가 남은 색인에서 `node scripts/resolve-arch-index.mjs`를
실행합니다. 건물 배정이 양쪽에서 같고 각 청크가 인스턴스 머리와 양쪽 색인 중 하나에 일치해야 합니다.
확인 후 `--write`를 붙이면 색인을 갱신합니다. 지도 변경 후에는 `node scripts/build-bus-lane-roads.mjs`로
주행 표를 다시 만들고 위 검사와 `node tests/data-contracts.mjs`를 거쳐 두 색인을 반영합니다.

정밀도로 작업은 [3D 조회 예제](#ngii-hd-road-map-정밀도로지도)에서 시작합니다. 원본은 프로젝트 드라이브에 보관합니다. [도로 자료 안내](../../docs/ROAD-SOURCES.md#한국어), [API 목록](road-apis.json), [필드별 코드](hd-codes.json)를 함께 확인하세요.

[별도 브랜치 data-hdmap](https://github.com/yj-yu/koreaworld-rpg/tree/data-hdmap)는 유지합니다. `survey-3d/`는 2026년 12월 13일 8개 레이어를 가공한 3,562,557건입니다. 도시 17개 권역과 고속도로 10개 구간에도 빈 곳이 있습니다. `hd-tiles/`는 현재 게임이 사용하는 6종의 2차원 도형입니다.

처음 한 번 받으면 Python 3.11 이상에서 키 없이 조회합니다. 위 예제는 사당역과 한강대교 남단을 다룹니다. `--bbox`는 서, 남, 동, 북 순이고 `--near`는 경도, 위도 순입니다. 일반 GeoJSON은 경도, 위도, 유효한 높이를 반환합니다. `--format game`은 [동쪽 x, 남쪽 z, 원자료 높이] 순이고, 별도 WFS 수집기는 [x, 높이, z] 순입니다. 수직 기준은 미확인입니다.

한 수집본에서는 레이어와 WFS 번호로 객체를 구별합니다. `properties.id`가 같은 도형이 있으므로 좌표와 진행 방향, 인접 관계도 확인합니다. `--format levels`는 A2가 비스듬히 가로지르는 곳의 노면 간격을 추정합니다. 아래에서 차량이 지나갈 여유는 상판 밑면, 난간과 교각을 따로 검사합니다.

이 폴더의 압축 GeoJSON 4개는 지리정보 도구 없이 `zcat`이나 JSON 파서로 읽을 수 있습니다.

- 좌표는 WGS84 `[경도, 위도]`이고 1e-6도(약 0.1 m)로 반올림했습니다. 반올림 단위는 측량 정확도가 아닙니다.
- 원본 속성은 모두 남기고 경찰서 코드, 작업 상태 같은 관리 열만 뺐습니다. 코드 뜻은 위 영어 표와 같습니다.
- 출처: 국토지리정보원, 서울특별시 (공공누리 제1유형). 원 출처를 밝혀 씁니다.
- 터널 자료는 아직 게임에 쓰지 않았습니다. 방향표시, 버스차로, 횡단보도는 기존 빌드 스크립트가 이미 씁니다.
- 10 MB를 넘는 A054_P 노면 문자표시, 차선시설물현황, C_UQ151 도시계획도로는 아직 Drive에만 있습니다.
