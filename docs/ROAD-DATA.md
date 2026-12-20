# 서울 도로를 다시 만들 때 필요한 자료

기존 [8종 3D 가공본](../data/ngii/README.md#한국어)과 [좌표, 코드, API 명세](ROAD-SOURCES.md#한국어)에서 범위를 먼저 조회한다. 빈 구간과 판본 차이를 확인하고 아래 자료로 보완한다.

Check the [eight processed layers](../data/ngii/README.md) and [3D source guide](ROAD-SOURCES.md#english) first. Cover both approaches and neighbouring sheets, verify lane topology and compare surveyed deck separation with the mesh before changing a road.

먼저 한강대교 양안과 노들섬, 노량진, 성수의 도로와 연결 램프를 한 세트로 받는다. 도곽 경계에서 이음새를 확인할 수 있도록 인접 도곽까지 포함한다. 교량 상판과 강변 하부도로는 같은 평면 좌표에 서로 다른 높이가 있다.

## 먼저 받을 자료

1. [국토지리정보원 국토정보플랫폼](https://map.ngii.go.kr/)에서 **정밀도로지도**를 검색한다. 해당 구간에 제공되는 버전과 이용 조건을 먼저 확인한다. 가능하면 원본 배포 묶음과 그 버전의 객체 정의서, 좌표계, 수직 기준, 구축일, 이용 허락 조건을 함께 보존한다.
   - A1_NODE, A2_LINK는 주행 경로의 연결과 방향을 확인하는 데 쓴다. 입체교차를 2차원 교점으로 연결하지 않는다.
   - B2_SURFACELINEMARK, B3_SURFACEMARK는 중앙선의 색과 실선, 점선, 정지선, 횡단보도 등 노면 표시를 구분하는 데 쓴다. 버전별 코드표를 확인한다. 중앙선이 없는 도로에 폭만 보고 선을 넣지 않는다.
   - A3_DRIVEWAYSECTION, C3_VEHICLEPROTECTIONSAFETY, C1_TRAFFICLIGHT 등 제공되는 차도, 방호시설, 신호등 레이어를 함께 받는다. 신호등 위치만으로 실제 현시와 주기를 알 수는 없다.
   - SHP이면 .shp, .shx, .dbf, .prj와 .cpg 등 동봉 파일을 그대로 보관한다. GIS에서 평면으로 재저장하면 Z와 인코딩이 사라질 수 있다.
2. 높이가 없거나 상하부 분리가 불명확하면 도로 관리기관의 **교량, 지하차도, 터널 및 램프 종단면도와 횡단면도**를 우선한다. 지표면 수치표고모형은 주변 지형과 접속부에 쓰고, 구조물의 높이를 대신하지 않는다.
3. [국가교통정보센터](https://www.its.go.kr/)의 **표준노드링크**는 분기 방향과 연결 관계 대조용이다. [서울 열린데이터광장](https://data.seoul.go.kr/)에서 버스전용차로, 교통안전시설 등 필요한 보조 자료를 확인한다. 실제 배포 범위와 파일명은 기관, 버전에 따라 다르다.

원자료는 외부 저장소나 Git에서 제외한 로컬 `raw/`에서만 다룬다. 공개 저장소나 게임에 넣기 전에 출처 표기, 재배포와 가공 허용 범위를 확인한다.

저장소의 [정밀도로지도 변환기 안내](NGII-HDMAP-GUIDE.md)를 참고해 raw/ngii-hdmap/ 아래에 원본을 풀고 `node scripts/import-ngii-hdmap.mjs`를 실행한다. 현재 A1, A2, B2, B3, C1을 읽는다. A3와 C3는 추후 대조용으로 보관한다. JSON 변환 후에도 게임 노면과의 정합 및 주행 검증이 필요하다.

## 공개 도로망 재현

[Geofabrik 대한민국](https://download.geofabrik.de/asia/south-korea.html)의 OSM PBF와 같은 날짜의 체크섬을 함께 받는다. 날짜가 바뀌는 latest 링크 대신 고정 스냅샷을 쓰면 비교하기 쉽다. OpenStreetMap 기여자 데이터는 [ODbL](https://www.openstreetmap.org/copyright)로 제공된다.

2026년 12월 13일에 받은 표본은 내부 기준 시각 2026-12-12T21:21:21Z, SHA-256 `14787bf4cb1450b0f53ba2a56e310a5f336a39068d64878c8239866a8a766a12`다. 기존 게임을 굽던 당시의 원본과 동일하다고 가정하지 않는다.

```sh
python3 -m pip install osmium==4.4.0
python3 scripts/extract-road-lanes.py raw/osm/2026-12-13/south-korea-latest.osm.pbf
```

Python 3.11 이상에서 실행한다. 같은 폴더에 서울 지형 격자와 겹치는 도로의 좌표와 태그를 담은 seoul-road-lanes.jsonl.gz 및 집계표 seoul-road-lanes.stats.json을 만든다. 간선도로 수치는 연결 램프를 제외한 OSM way 개수로 집계한다. 구간 길이, 차로 수나 실제 도로 수가 아니다. ele 태그가 없어도 다른 자료에 고도가 있을 수 있다. 결과를 검토한 다음 필요할 때만 scripts/match-osm-lanes.mjs에 넘긴다. 이 단계는 게임의 road-lanes.json을 덮어쓴다.

해당 표본에서 서울 게임 격자와 겹치는 자동차 도로는 121,579개다. 램프를 제외한 주요 도로 17,593개 중 lanes 태그는 8,113개(46.1%), width는 96개, ele는 4개다. 도로 길이 비율이 아닌 OSM way 단위이며, ele 태그만으로 연속적인 노면 고도를 얻을 수 없다.

## 검증 순서

- 실측 표면, OSM 태그, 폭 기반 추정치를 구분한다. 누락된 Z를 0으로 간주하지 않는다.
- 한 도로의 거리 축을 따라 종단과 좌우 횡단을 만든다. 경사와 곡선 편경사는 살리고, 동일 단면에서 노면과 도색, 충돌면 높이를 구한다.
- 지면과 교량의 접속, 터널 입구, 분리도로의 일방통행, 교차로 안에서 의도된 차선 끊김을 따로 검사한다.
- 게임과 같은 이웃 지형 타일을 불러온 뒤 실제 노면 메시의 좌우 끝과 중간 차로를 모두 재본다. 단면 평균만으로는 한쪽 차로의 급격한 꺾임을 찾을 수 없다.

## 중앙선과 흰 차선의 연결 검사

서울부터 점검할 때는 `node scripts/build-road-paint.mjs --seoul`을 실행한다. `--near=37.60868,126.95533,80`을 붙이면 해당 위치의 반경 80m 안에서 연결한 지점, 도로 폭, 차로 수의 출처와 점선 오차를 볼 수 있다. 실제 도로 위치와의 측량 오차는 이 값으로 알 수 없다.

`--seoul`을 빼면 전국 오프라인 지도까지 읽는다. 도로를 변경한 뒤에는 `node scripts/build-road-paint.mjs --write`로 가공한 파일을 만들고 `--check`로 일치 여부를 확인한다. `node tests/road-paint.mjs`는 서울, 대구, 부산의 근거리 렌더링 입력을 검사한다.

- 같은 높이의 지상도로에서 폭, 등급, 방향 조건이 같고 갈림길이 없는 완만한 이음만 연결한다. 교량 상판, 회전교차로, 차로가 갈라지는 곳은 이 규칙으로 잇지 않는다.
- 서울 도로의 차로 수는 경로 길이의 60%를 넘는 구간에서 지도값이 일치할 때 채택한다. 양방향 도로는 두 방향의 값이 같아야 한다. 나머지는 폭으로 추정한다. 양방향 도로는 양쪽 차로를 같은 폭으로 그리므로 중앙선도 도로 단면의 정중앙을 따른다. 실측 중앙선은 노면과 방향이 맞는 구간에서 선의 종류와 점선 방향을 정한다. 한쪽 두 차로 이상은 두 줄을 기본으로 그린다. 실제 차로 수가 양쪽에서 다른 지점의 위치는 추정이다.
- 진행 방향과 거의 나란한 흰 점선이 차로 경계에서 35cm 넘게 어긋나면 도로 폭과 차로 수로 계산한 점선을 사용한다. 합류처럼 비스듬히 이동하는 선에는 이 기준을 적용하지 않는다.
- `joins`는 연결한 지점 수다. `multiLaneJoins`는 그중 한 방향에 두 차로 이상인 곳이다. 차로 구분선이 없는 좁은 길도 중앙선과 도로 가장자리를 맞추기 위해 검사한다.

## Regional mapped mid-block crossings

For the national mid-block crossing layer, use the dated Geofabrik extract `south-korea-261219.osm.pbf` (MD5 `d6d4e5786537953f0e382d0fca807181`, SHA-256 `e9b02d34bc32b630b376d31db79497f076a26e643d40c32fa193b98b0b2b68b6`) and `osmium==4.4.0`. The PBF is an OpenStreetMap contributors extract under ODbL-1.0. `scripts/extract-korea-crossings.py` writes only `highway=crossing` nodes and their `crossing` and `crossing:markings` tags to an ignored raw JSONL gzip file. `scripts/build-korea-crossings.mjs` matches them to the public regional road packs. This snapshot had 81,281 mapped nodes; 32,684 were retained after filtering (3,045 unmarked or prohibited, 24,153 too far from a road, 2,431 near an intersection, 5,954 duplicates and 13,014 in Seoul-covered chunks). The output is 271 regional macro tiles and 298,171 compressed bytes. These positions are mapped features fitted to simplified road geometry, not surveyed paint or signal positions. Width and class come from the existing road pack and the rendered crosswalk is illustrative.

```sh
mkdir -p raw/osm/2026-12-19
curl -fL https://download.geofabrik.de/asia/south-korea/south-korea-261219.osm.pbf -o raw/osm/2026-12-19/south-korea.osm.pbf
echo 'e9b02d34bc32b630b376d31db79497f076a26e643d40c32fa193b98b0b2b68b6  raw/osm/2026-12-19/south-korea.osm.pbf' | sha256sum -c -
python3 -m pip install osmium==4.4.0
python3 scripts/extract-korea-crossings.py raw/osm/2026-12-19/south-korea.osm.pbf
node scripts/build-korea-crossings.mjs
```

The build writes only macro tiles with retained crossings as `public/korea/xw_{x}_{z}.bin`, updates `xwTiles` in `public/data/korea-atlas.json`, and can be repeated from the same source and road packs. Runtime requests each 16 km tile only when a regional 500 m chunk needs a crossing. The source, coverage counts and generated files are distinct from field validation; unmapped or unmarked crossings remain absent.

## Checking road markings

Run `node scripts/build-road-paint.mjs --seoul` first. Append `--near=37.60868,126.95533,80` to inspect joins within 80 m. Each example reports the width, lane count source and dash phase error. The phase compares two pieces of the rendered road. It cannot establish survey accuracy.

Omit `--seoul` to include all offline regions. After editing roads, run `node scripts/build-road-paint.mjs --write` to rebuild the derived packs. Use `--check` to verify them. Run `node tests/road-paint.mjs` to inspect the near meshes in Seoul, Daegu and Busan.

- Join gentle, unbranched ground paths with matching widths, classes and direction rules. Bridge decks, roundabouts and forks keep their own handling.
- In Seoul, use a mapped count when it covers more than 60% of the path by length. Two-way paths require matching counts in both directions. Other paths use width estimates. Two-way roads have symmetric lanes, so the centre line follows the midpoint of each cross section. Compatible surveys provide the pattern and the broken side of mixed pairs. Two or more lanes per direction default to a double line. This position is an estimate on real streets with unequal lane counts.
- For near-parallel dashed dividers more than 35 cm away from a lane boundary, use the spacing from road width and lane count. This tolerance does not apply to tapers.
- `joins` counts all matched ends. `multiLaneJoins` counts the subset with at least two lanes per direction of travel. Narrow roads also need continuous centre and edge lines.
