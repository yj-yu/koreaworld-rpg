# 지역 탐방로 자료 / Regional trail atlas

[한국어](#한국어) | [English](#english)

## 한국어

서울 밖의 도보, 등산, 자전거 노선을 담은 지도 자료다. 같은 길을 여러 노선이 지날 수 있어
구간별 길이를 합하면 중복이 생긴다. 지도상 연결이 끊긴 곳에는 직선을 새로 긋지 않는다.
두 구간의 끝점이 가깝더라도 이어 걸을 수 있는지는 알 수 없다.

### 출처와 범위

- 노선, 편의시설, 행정경계는 [Geofabrik 대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)의
  2026년 12월 10일 자료에서 가져왔다. © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright).
  가공한 OSM 데이터베이스는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따른다.
- 지형은 2026년 12월 27일 조회한 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)의
  Terrarium 확대 단계 12를 사용했다. 전 지구 원자료는 미국 지질조사국의 SRTM 및 GMTED2010,
  미국 해양대기청의 ETOPO1이다. [자료별 이용 조건과 출처 표기](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)를 참고한다.
- 이름이 있거나 양쪽 지점이 표시된 도보 노선과 이름이 있는 자전거 노선을 선별했다.
  서울특별시 경계에 닿는 원본 길, 통행 제한이 표시된 길, 좌표가 불완전한 길 등은 제외한다.
  도보는 20m, 자전거는 100m 미만의 연속 구간을 제외한다. 남은 구간의 합이 각각 200m,
  500m 미만인 노선도 제외한다. OSM 관계의 순서와 같은 노드 번호를 근거로 구간을 연결한다.
- 거리와 노면 통계는 단순화 전의 좌표를 기준으로 한다. 계단과 포장 구간은 겹칠 수 있고
  재질이 없는 구간은 포장 여부를 추정하지 않는다. 출발지와 도착지는 원본 노선의 표기다.
  실제 남은 구간의 양 끝과 다를 수 있다. 행정구역은 구간 끝점과 250m 간격의 표본으로 정한다.
- 편의시설은 종류별로 길에서 직선거리 8~40m 안의 일부 지점을 표시한다. 같은 종류의
  가까운 지점은 이름이 있거나 길에 가까운 쪽을 우선한다. 시설 위치와 실제 출입구는 다를 수 있다.
  통행 가능 여부, 계절별 폐쇄, 시설 운영, 음용 적합성은 확인하지 않는다.
- 고도는 360m 이상인 연속 구간마다 약 90m 간격으로 최대 200개 지점을 뽑아 지면 높이를
  추정한다. 다리나 터널의 실제 노면과 다르다. 유효하지 않은 표본이 있으면 그 구간의 고도와
  누적 오르내림을 생략한다. 세 점의 중앙값과 가중평균으로 잡음을 줄이고 5m 미만의 방향 전환을
  무시하므로 짧고 가파른 오르내림은 작게 나타날 수 있다.

### 자료 형식과 재현

아래 [공통 형식](#format)과 [명령](#rebuild)을 사용한다. 좌표는 경도, 위도 순서로 10만을 곱해
반올림한 정수다. 길이는 미터 단위다. 색인의 지역 번호, 구간 번호와 페이지 번호는 0부터 시작한다.
경로에 대응하는 페이지에서 구간 번호로 상세 기록을 찾는다. 표본이 없을 때의 null과 실제 0은 다르다.

버전 1 색인은 `public/data/trails/index.json`에 있다. 노선은 OSM 관계 번호 앞에 r을 붙이고,
편의시설은 노드, 길, 관계에 따라 n, w, r을 붙인다. partial은 확인한 누락이나 단절만 표시한다.
지역 번호는 표본 수가 많은 순이며 시군구가 없는 곳은 빈 문자열을 쓴다. 중점은 원본 구간을
따라 거리의 절반에 이르는 좌표다. 편의시설에는 구간 시작부터의 진행 거리와 길에서 떨어진
직선거리를 함께 기록한다.

한 페이지에는 같은 노선의 연속한 구간을 UTF-8 기준 48,000바이트 이내로 담는다. 파일 이름은
SHA-256의 첫 16자리다. 좌표를 단순화하는 허용 오차는 2m로 시작해 꼭짓점이 2,000개 이내가
될 때까지 1m씩 늘린다. tolerance는 좌표를 반올림하기 전 허용 오차다. 좌표 차분은 원점부터
경도와 위도를 번갈아 지그재그 방식으로 부호화한다. 문자당 데이터 5비트와 연속 비트 32를
사용하며 문자 코드에 63을 더한다.

Python 3.10 이상에서 지정한 원본 파일로 실행한다. 최초 실행은 필요한 지형 타일만 받아
로컬 캐시에 저장한다. 원본과 타일 해시가 달라지면 중단한다. --offline은 캐시만 사용하고,
--check는 배포 자료를 바꾸지 않고 다시 만들어 바이트 단위로 대조한다.
원본과 캐시를 배포 폴더에 넣지 않는다.

## English

The atlas describes mapped walking, hiking and cycling routes outside Seoul. Different routes
can follow the same road. Adding the lengths of every leg counts shared stretches more than once.
Gaps stay open. Nearby endpoints alone do not establish a connection.

### Data and limits

- Routes, amenities and boundaries come from the 2026-12-10 [Geofabrik South Korea extract](https://download.geofabrik.de/asia/south-korea.html).
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  The derived OSM database is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Ground estimates use [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/),
  Terrarium zoom 12, accessed 2026-12-27. Global SRTM and GMTED2010 data courtesy of the
  U.S. Geological Survey. Global ETOPO1 data courtesy of the U.S. National Oceanic and
  Atmospheric Administration. See [source terms and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Walking routes have a name or a pair of tagged endpoints. Bicycle routes have a route name.
  The bake filters restricted ways, incomplete geometry and ways touching Seoul's administrative
  polygon. Consecutive relation members join only at matching OSM node IDs. The minimum leg
  lengths are 20 m for walking and 100 m for cycling. The minimum retained totals per route
  are 200 m and 500 m respectively.
- Distance and surface counts use original geometry. Steps can overlap paved or unpaved lengths.
  Unknown surfaces remain unclassified. The source route's endpoint labels can differ from
  the retained trace. Region assignment samples both endpoints and every 250 m along the leg.
- A pin marks a nearby mapped feature, sometimes an interior point of a footprint. The search
  radius ranges from 8 to 40 m by category. Thinning favours named and closer features.
  Straight-line proximity gives no assurance of access, opening hours, seasonal closures or water quality.
- Legs of at least 360 m receive up to 200 ground samples at roughly 90 m spacing, farther apart
  on long legs. The bake interpolates between pixel centres across tile seams. An invalid sample
  suppresses the profile. A three-point median, then a weighted mean and a 5 m reversal threshold
  reduce noise. Short climbs can be understated. Terrain may depart from bridge or tunnel elevations.

<a id="format"></a>
### Format / 공통 형식

The version 1 index lives in `public/data/trails/index.json`. Each route references detail pages
with the first 16 hex digits of their SHA-256. A page holds consecutive legs of one route and
fits within 48,000 raw UTF-8 bytes. All indices start at zero. Coordinates use longitude first,
latitude second, in units of 0.00001 degree. Distances are metres. Null indicates missing relief.

| Record / 기록 | Fields in order / 필드 순서 |
| --- | --- |
| index | version, regions, routes |
| regions[i] | [province, district] |
| routes[i] | id, name, en, kind, network, from, to, partial, legs, pages |
| legs[j] | [lengthM, midLonE5, midLatE5, regionIndices, pinCount, pageIndex, gainM, lossM] |
| pages[pageIndex] | file stem / 파일 이름에서 확장자를 뺀 값 |
| detail[j] | line, tolerance, surface, pins, optional profile |
| surface | [pavedM, unpavedM, stepsM] |
| pins[k] | [kind, name, en, lonE5, latE5, alongM, distanceM, id] |
| profile | equally spaced heights in metres / 등간격 지면 고도 배열 |

A route ID uses `r` plus the source relation number. Pin IDs use `n`, `w` or `r` for node,
way or relation. The partial flag records known gaps or omissions. Other routes may still be
incomplete. Region indices are ordered by decreasing sample count. A missing district is empty.
The midpoint lies halfway along the source path. The pin offsets measure progress along the
leg and lateral separation from it.

The line string stores alternating longitude and latitude deltas from zero using signed zigzag
encoding, five data bits per character, continuation bit 32 and ASCII offset 63.
Simplification starts at 2 m and increases in 1 m steps until at most 2,000 vertices remain.
The tolerance field records the chosen value before coordinate rounding.

<a id="rebuild"></a>
### Rebuild / 재현 명령

Use Python 3.10 or later. Run from the repository root with the snapshot below.
Replace the example path with the location of the archived extract.

```sh
python -m pip install osmium==4.4.0 shapely==2.1.2 numpy==2.2.6 Pillow==12.2.0 requests==2.34.2
python -B scripts/trail-atlas/build.py south-korea-261210.osm.pbf
python -B scripts/trail-atlas/build.py south-korea-261210.osm.pbf --offline --check
```

PBF SHA-256 `67b1ae40f922426f1d5222e14e70bbc4077ea638c81f56ae6a083dfca4dc2eb5`.

The build runs walking and cycling extraction, administrative boundaries, the stop inventory
and join, terrain sampling, then packing. The first run fetches missing tiles into
`.cache/trail-terrarium/`. The local `.cache/trail-relief-sources.json` records the input,
tile and profile checksums. The builder checks a pinned digest of the tile manifest.
The offline option requires those cached tiles. The check option rebuilds in a temporary
folder and compares the published files byte for byte, including page hashes and references.
Keep source files and caches out of the public directory.
