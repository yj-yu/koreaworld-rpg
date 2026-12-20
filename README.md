# KO-OP road survey for agents | 정밀도로지도

**Keep the `data-hdmap` branch.** This is a separate dataset, outside the game download. Keep original exports and keys private. Use the processed tiles here for KO-OP road work.

**이 브랜치는 지우지 마세요.** 게임 설치 용량에 포함되지 않는 도로 작업용 자료입니다. 원본 응답과 키는 외부에 보관하고, 이곳에는 가공 자료만 둡니다.

## Find a road | 위치로 조회

From the main repository, fetch once and run the reader with Python 3.11+. The reader uses the local Git ref and reads only overlapping tiles. No API key, checkout switch or Python packages are required.

메인 저장소에서 아래처럼 받으면 작업 브랜치를 바꾸지 않고 조회할 수 있습니다. 별도 패키지와 API 키가 필요 없습니다. 경도, 위도 순입니다.

```sh
git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
git show origin/data-hdmap:hd-survey.py > hd-query.py
python3 hd-query.py --near 126.981667 37.476584 --radius 230 --format summary
python3 hd-query.py --world 323.6 9976.3 --radius 230 --format levels
python3 hd-query.py --bbox 126.977 37.473 126.986 37.480 --layers A1,A2,B2 --out sadang.geojson
```

From this branch's checkout use `python3 hd-survey.py --root survey-3d --verify` to check every tile, or replace `--verify` with the location arguments above. Use a fresh path for `--out`. In a partial clone Git may still need to download missing objects.

이 브랜치를 직접 내려받았다면 `python3 hd-survey.py --root survey-3d --verify`로 전체 타일을 확인합니다. 위치 조회 시 `--verify` 대신 위의 구역 옵션을 넣습니다. `--out`은 기존 파일을 덮어쓰지 않습니다.

## survey-3d | 높이와 연결 관계

The December 13, 2026 snapshot covers 17 city extracts and 10 highway corridors. Coverage varies within each region. The source does not cover every road in Korea. The index records the WFS service timestamp, input fingerprints, per-region counts before deduplication and per-layer quality counts after deduplication.

2026년 12월 13일 수집분으로 도시 17개 권역과 고속도로 10개 구간을 다룹니다. 권역 안에서도 비는 구간이 있습니다. [색인](survey-3d/index.json)에 수집 시각, 입력 지문, 중복 제거 전 지역별 수량, 제거 후 품질 집계와 필드명이 있습니다.

| Code | Objects | Use | 용도 |
| --- | ---: | --- | --- |
| A1 | 669,018 | Lane endpoints, ITS references | 주행경로 노드 |
| A2 | 722,877 | Lane paths, side links, structure and lane codes | 차로 중심선, 좌우 연결, 구조와 차로 코드 |
| A3 | 16,113 | Driveway sections, with interior rings | 차도 구간과 내곽선 |
| A4 | 89,169 | Subsidiary areas, subtype 3 sidewalk, 4 cycleway | 도로 부속구간, 보도와 자전거도로 구분 |
| B2 | 1,429,141 | Line markings and stop lines | 중앙선, 차선, 정지선 등 |
| B3 | 443,138 | Marked areas, arrows, crossings | 노면표시, 방향과 횡단 영역 |
| C1 | 182,617 | Traffic lights at device height | 신호기 위치와 기기 높이 |
| C4 | 10,484 | Bump outlines, type 1 raised, 2 painted | 과속방지턱, 실물과 평면 도색 구분 |

The 3,562,557 objects retain 85,588,302 surveyed vertices. Horizontal coordinates are projected onto the game's grid and rounded to centimetres. Precision of storage does not imply survey accuracy. Height is source Z in metres with an unconfirmed vertical datum. Never set a deck's absolute height using the device on a traffic light. Adjacent layers can have identical road codes.

가공 후 객체 3,562,557건, 정점 85,588,302개입니다. 게임 격자의 수평 좌표를 cm로 반올림했습니다. 저장 단위만으로 측량 정확도를 보증할 수 없습니다. 높이는 수직 기준면이 확인되지 않은 원 자료의 Z(m)입니다. 신호기 높이로 도로면을 정하지 마세요. 같은 도로 코드도 상하로 분리된 구간이 있습니다.

- Standard output is a longitude, latitude GeoJSON FeatureCollection with optional source height. Missing heights are 2D positions. `--format game` returns [x east, z south, source height or null] in game metres. Three.js uses [x, y up, z], after local height alignment. `--format levels` linearly interpolates near-perpendicular A2 intersections with at least 4 m separation, one per pair. This is a screening test for grade separation, not a clearance measurement.
- 기본 출력은 경도, 위도, 유효한 경우 원 높이를 붙인 GeoJSON입니다. `--format game`은 [동쪽 x, 남쪽 z, 원 높이 또는 null]입니다. 현지 기준면을 맞춘 뒤 Three.js에서는 [x, 높이 y, z]로 재배열합니다. `--format levels`는 경사 경고가 없는 A2에서 교차각 사인 절댓값이 0.75 이상이고 선형 보간한 높이 차가 4m 이상인 후보를 링크 쌍당 한 건 보여줍니다. 실측 통과 높이는 별도입니다.
- Each gzip JSON line stores one feature, assigned once by its bounding box centre to a 4 km cell. Query the **actual bounds** in the index. Each line stores the layer, WFS row number, bounds [min x, min z, max x, max z] in cm, warning bits, a field array and the part-preserving shape. In each path the first point is absolute, the rest are delta triples. Height after null is absolute. Each point, line part or polygon ring resets independently. Keep holes and the original direction.
- 4km 셀에 객체 외접 사각형 중심으로 한 번만 배정합니다. 타일 밖으로 이어지는 길이 있어 **색인의 실제 범위**로 찾습니다. gzip의 한 줄에 레이어, WFS 행 번호, 외접 사각형(cm), 경고 비트, 속성 배열과 좌표를 담았습니다. 각 경로의 첫 점은 절대값, 다음은 차분값입니다. 높이 누락 직후의 높이는 절대값입니다. 선의 각 부분, 다각형 외곽과 구멍마다 처음부터 읽습니다.
- Join A2 endpoints to A1 by `properties.id` and check XYZ, keeping ambiguous matches separate. Object names may repeat. The reader's top-level ID (layer plus WFS number) is unique within this release. Flag 1 means missing Z, 2 outside the screening range [-200,2000] m, 4 a step of at least 0.5 m with grade above 30%, 8 missing object ID. Only bits 1 and 2 remove individual elevations. Zero and negative heights can be valid.
- A2의 시종점은 A1의 `properties.id`와 맞춘 뒤 좌표와 높이로 확인합니다. 같은 ID가 여러 곳에 있습니다. 이 판에서는 레이어와 WFS 번호를 합친 최상위 ID가 고유합니다. 경고 비트 1은 높이 누락, 2는 검토 범위 [-200,2000]m 밖, 4는 0.5m 이상 변하면서 경사 30% 초과, 8은 도로 객체 ID 누락입니다. 1과 2에 해당한 점의 높이만 비웁니다. 0과 음수도 실제 관측일 수 있습니다.

## hd-tiles | 게임에 쓰인 2D 도형

Decoded by `scripts/export-hd-tiles-geojson.mjs` from the game's HDR1 tiles. These six files have 0.1 m rounding, a subset of kinds and no height. End-to-end segments with matching attributes are chained when unambiguous. Their counts differ from the 3D source objects.

게임의 HDR1 타일을 복원한 자료입니다. 0.1m 단위로 반올림하고 특정 종류만 남긴 평면 자료이며, 속성이 같고 갈림이 없는 선분은 이어 붙였습니다. 3D 원천 객체 수와 다릅니다.

| File | Features | Content |
| --- | ---: | --- |
| lanes.geojson.gz | 343,590 | B2 kinds 501, 503 |
| links.geojson.gz | 280,867 | A2 roadtype 1 and linktype 1 or 6 |
| stops.geojson.gz | 79,181 | B2 kind 530 |
| signals.geojson.gz | 181,121 | C1 points |
| crossings.geojson.gz | 80,004 | Fitted B3 rectangles |
| bumps.geojson.gz | 10,405 | Fitted C4 rectangles |

The lane number is a code. Do not infer a lane count from 91 to 95 or a speed limit from `maxspeed=0`. In B2 type, the hundreds digit indicates yellow (1), white (2) or blue (3), tens single (1) or double (2), units solid (1), dashed (2), dashed left (3) or dashed right (4) in survey order. Preserve other codes such as 999.

차로 번호 91~95는 차로 수가 아닙니다. `maxspeed=0`은 미상입니다. B2 유형은 백의 자리 황색(1), 백색(2), 청색(3), 십의 자리 단선(1), 겹선(2), 일의 자리 실선(1), 점선(2), 좌점혼선(3), 우점혼선(4)입니다. 방향을 뒤집으면 좌우도 바뀝니다. 999 같은 별도 코드는 그대로 보존합니다.

## Sources | 출처

국토교통부 국토지리정보원 정밀도로지도, [V-World WFS](https://www.vworld.kr/) via NGII, 공공누리 제1유형 (KOGL Type 1). [2023.07 manual, table 9.44](https://www.ngii.go.kr/kor/contents/view.do?sq=1379&board_code=contents_data). Retain attribution when reusing these processed data. 활용 시 출처와 가공 사실을 표시합니다.

[KO-OP road notes and tools](https://github.com/yj-yu/koreaworld-rpg/tree/main/data/ngii)
