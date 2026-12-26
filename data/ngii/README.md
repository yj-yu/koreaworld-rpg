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
| `tunnels-n3a-a0110020.geojson.gz` | NGII continuous digital topographic map, tunnel layer N3A_A0110020 (nationwide) | 3,647 | Polygon (tunnel footprint) | Yes, outside Seoul, through `scripts/build-korea-tunnels.mjs` and `scripts/build-rail-tunnels.mjs` (Seoul keeps its OSM tunnels) |
| `seoul-a055-turn-arrows.geojson.gz` | Seoul traffic safety facilities A055_P 방향표시 (road arrows), 2026-09-10 | 158,373 | Point | Yes, through `scripts/build-seoul-turn-arrows.mjs` |
| `seoul-a058-bus-lanes-20260213.geojson.gz` | Seoul A058_L 선규제차선, 2026-02-13 extract (bus lane lines only) | 3,249 | LineString | Yes, bus lanes |
| `seoul-crosswalks-20260824.geojson.gz` | Seoul Open Data Plaza, 교차로 및 횡단보도 시설 위치정보, 2026-08-24 | 21,775 | Point | Yes, `scripts/build-seoul-signals.mjs` |

Licence: Korea Open Government Licence Type 1 (공공누리 제1유형) for NGII and Seoul data. Credit the original publisher.

### Tunnels outside Seoul

`node scripts/build-korea-tunnels.mjs` joins the outlines of the 3,084 road tunnels to the roads of the national tiles and
writes `public/data/korea-tunnels.bin` (68 KB). Add `--check` to compare with the committed file, for example after a change
of `public/korea/r_*.bin`. `node tests/korea-tunnels.mjs` compares the mouths and lengths with the outlines.

- Measured: the place of both mouths, the length and the name.
- Taken from the game: the line in between (its own road, one bore per carriageway) and the width of the road.
- Estimated: every height. The map has none, so the floor runs straight between the ground at the two mouths. The lining,
  lamps and safety equipment follow common practice, as in Seoul.
- Left out: 563 railway tunnels, 103 outlines that touch the Seoul map, 27 shorter than 25 m, and 578 with no road of the
  game running through them (mostly newer roads and paths that the national road tiles do not carry).

### Railway tunnels outside Seoul

`node --max-old-space-size=6000 scripts/build-rail-tunnels.mjs` joins the track ends of `public/korea/rw_*.json`, which stop
at every tunnel, and writes `public/data/rail-tunnels.bin` (62 KB). Add `--check` after a change of those tiles.
The rules are in `scripts/lib/rail-tunnels/`, the part the game runs in `public/structs/rail-bores/`.

- Surveyed: 377 tunnels (385 km) join the two mouths that an outline of class A0071213 connects, and follow its line.
- Estimated line: 319 more (114 km), none over 1 km, join two mouths that face each other. Tried on the surveyed ones
  without looking at the map, the same rule finds the right mouth 238 times out of 244.
- One mouth only: 294. Where they lead is not known, so a train disappears inside the hill as before.
- Estimated for all: every height, the portal, the lining and the cutting in front. The approach keeps to 2 %, the bore to
  3.5 %. A mouth is drawn only where the terrain of the game rises over the crown.
- Left out: yards, and gaps with another track on the ground above.

### Decks outside Seoul

`public/data/regional-decks/*.bin` holds the lane heights of 14,332 bridge, viaduct and ramp records (1,455 km) in 5,511
structures, from the A2 links of `survey-3d`. Rebuild with `node --max-old-space-size=11000 scripts/build-regional-decks.mjs`
after a change of `public/korea/r_*.bin`, or add `--check`. The rules are in `scripts/lib/regional-decks/`, the part the game
runs in `public/structs/deck-survey/`.

- Measured: the shape of each deck and its height over the ground roads around it.
- Not used: the source heights as such. Their vertical datum is unverified, so the shift to the game's terrain is read at
  69,955 places where both have a road on the ground, and carried to the deck, near places first.
- Estimated: a ramp meets the game's ground at its foot, which bends the last 160 m by what the terrain is off there. The
  deck is lifted where the 30 m terrain would cover it.
- Left as before (a fixed height over the ground): structures the survey covers only in part, and those with no surveyed
  ground road within 420 m.

### Toll plazas and rest areas outside Seoul

`public/data/toll-gates.bin` holds the surveyed toll plazas, `public/props/rest-survey/tiles/*.bin` the service areas and rest stops.
Rebuild from `survey-3d` with `node scripts/build-toll-gates.mjs`, `node scripts/build-rest-survey.mjs` and then
`node scripts/bake-regional-rest-areas.mjs`, or add `--check`. Pass `--root=survey-3d` for an unpacked copy.

- Measured, tolls: the booth line, the number, order and spacing of the lanes, which are Hi-Pass (A2 linktype 2 and 3, A1 nodetype 9),
  and the kerbs of most islands (B2).
- Measured, rest areas: the outline, name, direction and whether there is fuel, LPG, a charger or a toilet (A4), the lanes into, through
  and out of them (A2 linktype 7 to 12), and painted lines (B2).
- Estimated: roofs, booths and columns, the blue lines where the survey has none, names of plazas taken from shops and stops near by,
  every parking bay, the place of toilets, pumps, chargers and signs, and what is asphalt inside a service area.
- Left out: islands that would stand where the traffic of the game drives, because its road there is narrower or runs elsewhere, and
  plazas or rest areas without a road of the game.

### Checking the Seoul signals

Run `node tests/seoul-signal-sources.mjs` for an offline comparison with the 21,775 located crossings.
Add `--fit` to measure the angle to the closest B3 crossing at least 4 m wide within 25 m.
The smaller angle to either crossing axis checks alignment. It cannot establish signal timing.
With `--fit --compare=before.bin` the two tables must have the same positions in the same order.
Use `node scripts/build-hd-elevated.mjs --check` after road changes to check which decks
exclude mid-block stops from the roads below.

The [Seoul workbook](https://data.seoul.go.kr/dataList/OA-23081/F/1/datasetView.do) for 2026-08-24
has one more row without coordinates. Its 6,607 groups with a pedestrian signal come first in
`public/data/seoul-signals.bin`. The header stores this count at byte 12. A zero there denotes a legacy
city-only table. Another 1,838 positions fill gaps using Overture Maps 2026-11-18.0 and OpenStreetMap
contributors (ODbL). Points within 60 m of a city record are excluded before clustering within 40 m.

Signal axes are estimates. A2 lane tangents and B2 stop lines vote within 24 m, treating opposing and
perpendicular directions as one pair of axes. A 3.2 m stop bar starts with the weight of a lane through
the centre (32 weighted metres). When the stop bars contribute over 12 weighted metres and their
directional agreement exceeds 80%, their votes count four times to limit the influence of turning
paths. Below 12 weighted metres in total or 25% agreement the map and crossing estimate stays in use.
Restored one-way approaches are missing from the main road grid. If an incoming endpoint is
within 28 m, its final segment provides the reference bearing for the first phase. Use the closest
such endpoint. This distinguishes the two perpendicular axes at an oblique junction.
The workbook records crossing types and pedestrian lights. Vehicle turns, signal phases, intersection
spans and the signal attributes inferred for the OSM gaps are model assumptions.

To verify a full rebuild, supply the original workbook and fetch the matching Overture release.

```sh
python scripts/fetch-overture-signals.py 2026-11-18.0
node scripts/build-osm-signal-gaps.mjs --xlsx path/to/crossings.xlsx --check
```

Omit `--check` to write the combined table in one replacement. Omit `--xlsx` to keep the existing city
records. To inspect the city records alone, run
`node scripts/build-seoul-signals.mjs path/to/crossings.xlsx --out out/city.bin`.
The gap builder also accepts `--input out/city.bin`, `--source path/to/signals.json` and `--out out/all.bin`.

### Checking the road markings

Run `node tests/seoul-turn-arrows.mjs` to compare every stored marking against the Seoul TOPIS A055_P export.
The export rounds positions and omits the view flag. Use the original SHP and DBF for a new selection.
Keep the physical row order when joining the files. A DBF deletion also suppresses the corresponding shape.
Two bicycle symbols without a recorded direction retain the original zero rotation as a display convention.

To rebuild only the spatial index from the exact stored coordinates, run
`node scripts/build-seoul-turn-arrows.mjs --reindex data/roads/seoul-turn-arrows.bin --out out/arrows.bin`.
This preserves the decimetre positions and groups them in 250 m cells.
Then run `node scripts/build-seoul-turn-arrows.mjs --pack` to write the 4 km packs the game reads. Run it again after
the HD tiles change: it moves each arrow sideways, by up to 1.7 m, to the middle of its NGII lane.
The outline of each kind of arrow is an estimate. Yield signs and bicycle marks are not drawn yet.

### Checking the bus lanes

Run `node tests/seoul-bus-lanes.mjs` to compare the simplified OA-22396 lines with the Seoul A058_L export.
Check the driving table with `node scripts/build-bus-lane-roads.mjs --check` and the chunk flags with
`node scripts/build-seoul-bus-lanes.mjs --check --stats`. Both checks work offline.

Each builder measures how much of the road runs alongside a surveyed line. Overlapping stretches of the same
kind count once. The map needs 40% coverage within half a road width plus 4 m. Chunks need 45% and at
least 20 m within half a road width plus 2 m. These estimates account for the different road geometries.
A chunk favours a median lane and preserves the separate use of the kerb bit on explicit roads.

The driving table checks the one-way direction in `mapOW` as well as the centreline. A kerb line
only seen more than 2.5 m to the left of traffic is likely on another carriageway. The allowance
is an estimate for survey and map offsets. This filter leaves median and two-way flags alone.
Regional packs have local road numbers, so never index the Seoul table with a regional edge.

서울 주행표는 지도선의 순서와 `mapOW`의 일방통행 방향을 함께 확인합니다. 가로변 선이
진행 방향 왼쪽 2.5m 밖에서만 관측되면 옆 차도에 그려진 것으로 봅니다. 2.5m는
측량선과 지도선의 차이를 고려한 추정치입니다. 중앙차로와 양방향 판정은 유지합니다.
지방 도로 번호는 서울 도로 번호와 겹치므로 서울 주행표를 조회하지 않습니다.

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

`sejong-kerbs.json` contains profiles of five A4 footways and three refuges around Gwanghwamun Square, with the two source tile digests. The plaza edge is stored as [Z, X] and the islands as [X, north Z, south Z] in game metres. See the [road guide](../../docs/NGII-HDMAP-GUIDE.md) for extraction and terrain fitting.

`gangnam-safety.json` records the B2 feature numbers for four yellow safety areas and the source tile digest. Each area stores the intersection of its two straight arms and the measured bend as [X, Z] in game metres.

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

`sejong-kerbs.json`에 광화문광장 A4 보도 경계 5건과 보행섬 3건, 원본 타일 두 개의 해시를 담았습니다. 게임 좌표(m)로 광장 경계는 [Z, X], 보행섬은 [X, 북쪽 Z, 남쪽 Z] 순서입니다. 추출 방법과 지형 보정은 [정밀도로 안내](../../docs/NGII-HDMAP-GUIDE.md)를 참고하세요.

`gangnam-safety.json`에 강남역의 황색 안전지대 네 곳을 구성하는 B2 번호와 원본 타일의 해시를 담았습니다. 두 직선의 교점과 실측 곡선은 게임 좌표(m) [X, Z]로 저장했습니다.

### 서울 밖 터널

`node scripts/build-korea-tunnels.mjs`가 도로 터널 3,084곳의 외곽선을 전국 도로 타일의 길과 이어
`public/data/korea-tunnels.bin`(68 KB)을 만듭니다. `public/korea/r_*.bin`을 바꾼 뒤에는 `--check`로 맞는지 봅니다.
입구 위치, 길이, 이름은 수치지형도 값입니다. 그 사이의 선과 폭은 게임 도로를 따르고, 차도마다 굴을 하나씩 둡니다.
높이는 자료에 없어 양쪽 입구의 땅을 곧게 이은 추정입니다. 철도 터널 563곳, 서울 지도에 걸친 103곳, 25 m보다 짧은 27곳,
게임 도로가 지나지 않는 578곳은 뺐습니다.

### 서울 밖 철도 터널

`node --max-old-space-size=6000 scripts/build-rail-tunnels.mjs`가 터널마다 끊겨 있는 `public/korea/rw_*.json`의 선로 끝을 이어
`public/data/rail-tunnels.bin`(62 KB)을 만듭니다. 선로 타일을 바꾼 뒤에는 `--check`로 맞는지 봅니다.
377곳(385 km)은 수치지형도의 철도 터널 외곽선으로 잇고 그 선을 따릅니다. 319곳(114 km)은 마주 보는 두 입구를 1 km 안에서
이은 추정입니다. 같은 규칙을 측량된 곳에 자료를 보지 않고 써 보면 244번 중 238번 맞습니다. 294곳은 한쪽 입구만 둡니다.
높이, 갱문, 내부 벽, 앞의 깎은 자리는 모두 추정입니다. 게임 지형이 천장 위로 올라오는 곳에만 갱문을 세웁니다.

### 서울 밖 고가도로와 교량

`public/data/regional-decks/*.bin`에 고가, 교량, 램프 5,511개(1,455 km)의 차로 높이를 담았습니다. 자료는 `survey-3d`의 A2입니다.
`public/korea/r_*.bin`을 바꾼 뒤 `node --max-old-space-size=11000 scripts/build-regional-decks.mjs`로 다시 만듭니다.
원자료 높이의 수직 기준은 확인되지 않아 그대로 쓰지 않습니다. 주변 지상 도로보다 얼마나 높은지만 쓰고, 게임 지형과의 차이는
양쪽에 모두 지상 도로가 있는 69,955곳에서 읽습니다. 램프 끝 160 m는 게임의 땅에 맞춰 휘므로 추정입니다.
일부만 측량된 구조물과 420 m 안에 측량된 지상 도로가 없는 구조물은 예전처럼 일정한 높이로 둡니다.

### 서울 밖 요금소와 휴게소

`public/data/toll-gates.bin`에 요금소를, `public/props/rest-survey/tiles/*.bin`에 휴게소와 졸음쉼터를 담았습니다.
`node scripts/build-toll-gates.mjs`, `node scripts/build-rest-survey.mjs`, `node scripts/bake-regional-rest-areas.mjs` 순서로 다시 만들고
`--check`로 맞는지 봅니다. 요금소 위치, 차로 수와 순서와 간격, 하이패스 여부, 대부분의 섬 연석은 실측입니다. 휴게소는 윤곽, 이름, 방향,
주유소와 LPG와 충전기와 화장실 유무, 드나드는 길, 칠한 선이 실측입니다. 지붕과 부스, 주변 상호와 정류장에서 딴 요금소 이름, 주차 칸,
화장실과 주유기와 표지판 자리, 휴게소 안의 포장 범위는 추정입니다. 게임 도로의 차가 달리는 자리에 걸리는 섬과, 게임 도로가 없는 곳은 뺐습니다.

### 서울 신호 자료 검사

`node tests/seoul-signal-sources.mjs`로 좌표가 있는 횡단보도 21,775곳과 신호 표를 오프라인에서 대조합니다.
`--fit`을 붙이면 반경 25 m에서 폭 4 m 이상인 가장 가까운 B3 횡단보도와 각도를 비교합니다.
횡단보도의 두 축 중 작은 각도 차이로 정렬을 확인합니다. 신호 주기는 알 수 없습니다.
`--fit --compare=before.bin`을 쓰면 좌표와 순서가 같은 두 표를 비교합니다.
도로를 바꾼 뒤에는 `node scripts/build-hd-elevated.mjs --check`로 아래 도로의 횡단 신호를
제외할 고가도로를 확인합니다.

[서울시 2026년 8월 24일 자료](https://data.seoul.go.kr/dataList/OA-23081/F/1/datasetView.do)에는 좌표가 빈 행이 하나 더 있습니다.
`public/data/seoul-signals.bin` 앞에는 보행등이 있는 교차로 6,607곳을 담습니다. 머리의 12바이트 위치에
그 수를 기록합니다. 예전 표에서 0이면 전체가 서울시 자료입니다. 나머지 1,838곳은 Overture Maps 2026-11-18.0과
OpenStreetMap 기여자 자료(ODbL)로 보완합니다. 서울시 좌표에서 60 m 미만인 점을 제외하고 중심에서 40 m
미만인 점을 묶습니다.

신호 방향은 반경 24 m의 A2 차로와 B2 정지선으로 추정합니다. 반대 방향과 직각 방향은 같은 축 쌍으로 봅니다.
3.2 m 정지선과 중심을 관통하는 차로(가중 길이 32 m)에 같은 기본 비중을 둡니다. 정지선의 가중 길이가
12 m를 넘고 방향 일치도가 80%를 넘으면 회전 차로의 영향을 줄이기 위해 정지선 비중을 네 배로 높입니다.
전체 가중 길이가 12 m 미만이거나 일치도가 25% 미만이면 지도와 횡단보도의 추정 방향을 유지합니다.
기본 도로망에 없는 복원 일방통행로가 28 m 안에서 끝나면 가장 가까운 진입로의 마지막 구간을 기준 방향으로 씁니다.
이 방향은 비스듬한 교차로에서 서로 직각인 두 방향 중 먼저 진행할 쪽을 구분합니다.
서울시 자료에 있는 항목은 횡단보도
종류와 보행등 유무입니다. 차량 회전, 신호 주기, 교차로 폭과 OSM 보완 지점의 신호 속성은 모형의 추정입니다.

[전체 재생성 명령](#checking-the-seoul-signals)에 원본 엑셀 파일을 지정합니다. `--check`를 빼면 두 자료가 모두
준비된 뒤 한 번에 교체합니다. `--xlsx`를 빼면 기존 서울시 부분을 유지합니다. `--input`은 서울시 표,
`--source`는 Overture 가공본, `--out`은 별도 출력 파일입니다.

### 도로 표시 검사

`node tests/seoul-turn-arrows.mjs`로 게임의 도로 표시와 서울시 TOPIS A055_P 가공본을 대조합니다.
가공본은 좌표를 반올림하고 표시 여부를 제외했습니다. 시설을 다시 선별할 때는 원본 SHP와 DBF가 필요합니다.
두 파일은 물리적 행 번호로 연결하며 DBF에서 삭제한 행의 도형은 함께 건너뜁니다.
방향 값이 없는 자전거 표지 두 곳은 화면 표시용으로 기존 회전값 0을 유지합니다.
[색인 재생성 명령](#checking-the-road-markings)은 저장된 좌표를 보존하고 250 m 격자로 묶습니다.
이어서 `node scripts/build-seoul-turn-arrows.mjs --pack`으로 게임이 읽는 4 km 묶음을 만듭니다. 정밀도로 타일이 바뀌면
다시 실행합니다. 화살표를 정밀도로지도의 차로 가운데로 최대 1.7 m 옮깁니다. 화살표 모양은 추정이며
양보와 자전거 표시는 아직 그리지 않습니다.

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
- 터널 자료는 서울 밖 도로 터널에 씁니다. 방향표시, 버스차로, 횡단보도도 기존 빌드 스크립트가 씁니다.
- 10 MB를 넘는 A054_P 노면 문자표시, 차선시설물현황, C_UQ151 도시계획도로는 아직 Drive에만 있습니다.
