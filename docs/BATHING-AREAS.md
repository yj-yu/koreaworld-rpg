# 해변 주변 배치 자료 / Beach placement data

[한국어](#한국어) | [English](#english)

## 한국어

게임에서 어선이 해변 앞에 정박하거나 어촌 시설이 백사장 위에 생기지 않도록, 배치 파일을 만들 때 해변 경계를 확인합니다. 기존 `data/osm-beaches.json`의 15곳은 유지합니다. 보완 자료인 `data/osm-bathing-areas.json`은 오프라인 도구에서만 읽습니다. 해변의 개장 여부, 실제 통행이나 수영 가능 여부를 나타내는 자료는 아닙니다.

[Geofabrik 대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)의 [OpenStreetMap 기여자 자료](https://www.openstreetmap.org/copyright)를 사용합니다. 가공한 경계 데이터에는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)이 적용됩니다. 원본 파일 정보와 명령은 아래에 있습니다.

### 선정 방법

- `natural=beach`인 닫힌 면 중 `name:ko` 또는 `name`에 해수욕장, 해변, 모래사장, 비치 중 하나가 포함된 지명을 선택합니다. 일반 명칭만 있는 경우, 출입 제한, 수영 금지, 군사 시설, 공사 중 또는 폐쇄 표시가 있는 경우는 제외합니다.
- 점이나 열린 선으로 경계를 추정하지 않습니다. 경계가 올바른 면만 사용하며 동경 124도부터 132도, 북위 33도부터 39도 이내로 한정합니다. 기존 경계와 닿거나 겹치는 후보 10건은 제외했습니다.
- 원본 ID, 이름과 WGS84 경도, 위도 좌표를 보존합니다. 각 면의 첫 고리는 외곽이고 뒤따르는 고리는 내부의 빈 공간입니다. 여러 조각으로 나뉜 부산 임랑해수욕장은 해변 한 곳으로 집계합니다. 중복된 면이 내부 공간을 덮지 않도록 보완 자료끼리 면적이 겹치면 생성을 중단합니다.
- 배치 도구는 게임 좌표에서 가장 가까운 경계까지의 거리를 계산합니다. 어선 120m, 여객선과 어촌 시설 25m의 여유 거리는 게임 배치를 위한 추정값입니다. 내부의 빈 공간에도 경계와 가까운 부분에만 여유 거리가 적용됩니다.

## English

The offline boat and fishing village placement tools check beach outlines before selecting locations. The 15 curated sites in `data/osm-beaches.json` remain in use. Only offline tools read the supplement in `data/osm-bathing-areas.json`. These records do not establish current access, opening dates or swimming conditions.

The source is [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via the [Geofabrik South Korea extract](https://download.geofabrik.de/asia/south-korea.html). The derived boundary data is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

### Selection

- Select closed `natural=beach` areas whose `name:ko` or fallback `name` contains 해수욕장, 해변, 모래사장 or 비치. Skip generic names and features tagged for restricted access, forbidden swimming, military use, construction or closure.
- Only valid polygons within 124 to 132 degrees east and 33 to 39 degrees north qualify. Points and open lines do not define the landward edge. Ten candidates touched or intersected the curated outlines and were skipped.
- Each site keeps its OSM ID, name and WGS84 longitude, latitude coordinates. Each polygon stores its outer ring before any inner rings. The two parts of Imrang Beach in Busan count as one site. Overlapping supplemental features stop the bake to avoid covering holes with duplicate geometry.
- The estimated offsets in game metres are 120 for fishing boats and 25 for passenger boats and village placements. They also apply from the nearest boundary into a hole, leaving the rest of the hole open.

## 보완 자료의 지역 분포 / Regional coverage of the supplement

면 내부의 대표점이 같은 추출본의 OSM 행정 경계 4단계 중 한 곳에만 속할 때 집계합니다. 경계가 모호한 경우에는 미분류로 남깁니다. 이 집계는 해변의 전체 개수나 길이를 의미하지 않습니다.

Count one interior point per site when exactly one OSM level 4 administrative area in the same extract contains it. Ambiguous matches stay unassigned. The counts describe this selection only.

| 지역 / Area | 지명 수 / Sites |
| --- | ---: |
| 강원 / Gangwon | 40 |
| 전남광주 / Jeonnam and Gwangju | 39 |
| 경북 / Gyeongbuk | 38 |
| 인천 / Incheon | 34 |
| 충남 / Chungnam | 24 |
| 제주 / Jeju | 21 |
| 경남 / Gyeongnam | 19 |
| 전북 / Jeonbuk | 9 |
| 부산 / Busan | 8 |
| 경기 / Gyeonggi | 3 |
| 울산 / Ulsan | 1 |
| 합계 / Total | 236 |

## 재현 / Reproduction

기록한 추출본에는 일반 웨이 231건과 관계 5건, 총 237개의 면이 있습니다. 추출본의 날짜가 다르면 다시 검토해야 합니다. 아래 명령을 저장소 루트에서 실행합니다. `--check`를 빼면 보완 자료를 다시 씁니다.

The pinned extract yielded 231 ways and five relations with 237 polygons in total. Review any changes when switching snapshots. Run from the repository root. Omit `--check` to write the supplemental file.

- Geofabrik `south-korea-261210.osm.pbf`, 2026-12-10T21:21:06Z
- SHA256 `67b1ae40f922426f1d5222e14e70bbc4077ea638c81f56ae6a083dfca4dc2eb5`
- Python 3.10+, osmium 4.4.0, Shapely 2.1.2

```sh
python scripts/bathing-areas/extract.py south-korea-261210.osm.pbf --check --regions
python -m unittest discover -s scripts/bathing-areas
node tests/bathing-areas.mjs
node tests/beach-ground.mjs
```

배치 도구에서 `scripts/lib/bathing-beaches.mjs`의 `onBeach(x, z, margin)`을 호출합니다. 게임 좌표와 미터 단위 거리를 전달합니다. 기존 지역의 배와 시설 위치를 바꾸려면 해당 배치 파일을 다시 생성해야 합니다.

Placement tools call `onBeach(x, z, margin)` in `scripts/lib/bathing-beaches.mjs` with game coordinates and an offset in metres. Rebuild the corresponding placement files for updated locations to appear in the game.

## 해변 앞의 배와 어촌 시설 / Boats and harbour sites

![정동진, 후포, 표선 배치 비교 / Placement comparison](shore-placements.svg)

위 그림은 `ad78e62937`의 게임 좌표와 변경 후 좌표를 비교합니다. 모래색은 표시한 해변의
경계, 삼각형은 선박, 원은 어촌 시설 후보지, 빨간색은 배치 제한에 걸린 위치입니다.
배경에는 주변 지형과 육지, 다른 해변을 그리지 않았습니다. 실제 해도나 게임 화면으로
사용할 수 없습니다.

- 배 2,236척 중 2,128척은 해변 보정 단계에서 기존 기록을 유지했습니다. 81척은 같은 종류의 가까운 항구에서
  새 자리를 찾았고, 배치 조건을 충족할 자리가 없는 27척은 생략했습니다. 여객 노선에
  연결된 승선 위치는 보존합니다.
- 어촌 시설 후보지는 9,704곳에서 9,422곳으로 바뀌었습니다. 32개 지역에서 확인한 충돌
  417건을 제거했습니다. 후보지의 간격과 배치 순서 때문에 주변 후보도 바뀔 수 있습니다.
  게임은 이 중 현재 지면과 계절에 맞는 시설만 그립니다.
- 새로 추가한 해변 경계는 게임에 내려보내지 않습니다. 호안 배치 시에는 전국 산책로를
  4m 간격으로 복사하지 않고 해당 500m 타일과 겹치는 구간만 찾아 가장 가까운 표본을
  계산합니다. 경계 너머의 반지름 30m 초과 보호 구역도 반영합니다.

The comparison uses game coordinates from `ad78e62937` and the updated placements.
Only the named beach is drawn. The background omits land, terrain and neighbouring
beaches. These are estimated placements, not a navigation chart or a gameplay capture.

The beach pass preserved 2,128 vessel records. It moved 81 to suitable rendered water at
nearby harbours of the same type and omitted 27 with no valid replacement. Passenger
boarding points remain fixed. The harbour bake removed all 417 conflicts in 32 districts.
Spacing and ranking also affect nearby candidates, changing the total from 9,704 to 9,422
sites. Terrain and season determine which sites appear during play.

New beach outlines stay in the offline build. For sea walls the game indexes promenade
segments and clearance circles by 500 m tile. It projects each wall candidate to the
nearest discrete sample on a nearby segment. This preserves the former 4 m sampling
rule without storing nationwide samples or copying them per tile. Circles with radii
larger than the old 30 m tile margin extend across seams up to their full radius.

### 검증과 재생성 / Checks and rebuild

```sh
node scripts/bake-port-boats.mjs --beaches --check
node tests/shore-placements.mjs
node tests/shore-index.mjs
node tests/regional-sea-walls.mjs
node --expose-gc scripts/benchmark-shore-index.mjs
```

배치 변경 시에는 먼저 원래의 `port-boats.bin`에서 출발합니다. 아래 첫 명령은 충돌한
선박만 다시 배치하며 기존에 충돌이 없다면 파일을 바꾸지 않습니다. 지형 캐시가 없으면
다운로드가 필요합니다. 배치 확인과 별개로 선체의 게임 수면 판정을 검사할 수 있습니다.

To repeat the repair, start from the earlier vessel file. The first command below only
repairs affected boats and leaves a clean file unchanged. Cache misses can require
terrain downloads. The last check samples rendered water under hulls, not water depth.

```sh
node scripts/bake-port-boats.mjs --beaches
node scripts/bake-port-boats.mjs --rendered
node scripts/bake-country-harbours.mjs
node scripts/bake-harbours.mjs --port=jeju
node scripts/bake-country-harbours.mjs --check
node tests/port-boats-rendered.mjs --require-terrain
node tests/shore-placements.mjs --require-terrain
```

### 선체와 여객선 항로 / Hulls and passenger service

해변 보정 뒤 선박 2,209척의 중심과 둘레를 검사했습니다. 기존 선박 34척이 게임의 모래
지형에 걸려 3척은 제자리에서 회전하고 31척은 65m 이내로 옮겼습니다. 제주항 여객선은
승선 위치를 유지하고 방향을 조정했습니다. 운항 중에는 별도 항로를 사용하므로 제주항
입출항 경로와 해당 부두의 나무 제외 좌표도 다시 계산했습니다.

After the beach pass, nine probes per hull identified 34 existing vessels touching
rendered sand. Three turned in place and 31 shifted within 65 m. The Jeju ferry kept
its boarding coordinates. The active service follows a separate lane, so we rebaked
the Jeju approach and its quay tree clearance. Half-second inbound and outbound
sampling found 24 contacts before and none after the change.
