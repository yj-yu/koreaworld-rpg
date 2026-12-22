# 수도권 운행 구간 / Capital area services

[서울 기본 자료](../../public/data/subway-stations.json)의 308개 역 순서를 유지합니다. [추가 역 목록](../../data/transit/capital-stations.tsv)은 노선 연결 키, 시군, OpenStreetMap 노드 번호 순입니다. 기존 저장 및 온라인 역 번호를 바꾸지 않도록 새 역은 끝에 추가합니다. 같은 이름인 서울 5호선 양평과 경기 경의중앙선 양평은 다른 역입니다. 공항 자기부상열차를 포함한 25개 노선, 35개 정차 계통을 게임에서 운행합니다. 두 개 이상의 노선이 만나는 역은 120곳입니다.

- [노선별 정차 순서](../../scripts/lib/capital-network.mjs)는 [서울교통공사](https://www.seoulmetro.co.kr/kr/cyberStation.do), [인천교통공사](https://www.ictr.or.kr/main/railway/intro.jsp), [수도권 역 목록](https://moduway.kr/stations), [노선별 시간표](https://trovia.kr/), [인천공항](https://www.airport.kr/ap_ko/985/subview.do)과 지도상의 철도역을 대조해 구성했습니다.
- 1호선은 인천, 신창, 광명, 서동탄 방면이 서로 다른 열차입니다. 경의중앙선은 문산에서 임진강 방면으로 갈아탑니다. [GTX-A](https://www.gg.go.kr/contents/contents.do?ciIdx=497&menuId=1850)는 운정중앙에서 서울역, 수서에서 동탄까지 따로 운행합니다. [서울역과 수서 사이 직결과 위례선](https://www.redaily.co.kr/news/articleView.html?idxno=18004), 신안산선 등 개통을 확인하지 못한 구간은 포함하지 않습니다.
- 수도권 전철이 연결되는 춘천, 신창 방면까지 포함합니다. 별도 발권하는 일반열차, 관광 전용 열차, 보안 구역 내부 셔틀, 모든 급행과 단거리 회차편을 재현하지는 않습니다. 실제 노선의 운행 요일이나 노선별 추가 운임 대신 게임 공통 운행 규칙과 운임을 적용합니다.
- 역 중심과 출입구의 원자료는 [대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)의 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) 데이터입니다. ODbL 1.0을 따릅니다. 여러 운영사의 승강장 위치는 환승역 한 곳으로 묶었습니다. 주변 출입구를 거리로 연결하고 차도와 건물을 피해 방향과 위치를 보정했습니다. 사용 가능한 출입구가 없던 9개 역은 위치도 추정해 exitEst로 기록합니다.
- 신규 역의 깊이, 출입구 방향, 계단, 승강장 마감과 환승 통로는 추정입니다. 23m는 지형 고도와 선로 경사를 고려한 기본 깊이이며 실측 깊이가 아닙니다. 서울의 기존 사진 목록을 추가 역에 대한 사진 검증으로 계산하지 않습니다.

## 대합실과 승강장 / Concourses and platforms

- 같은 역의 출입 계단은 하나의 대합실로 이어집니다. 요금을 내기 전에는 출구 사이를 걸어서 이동할 수 있습니다. 개찰구를 지나면 계단과 승강기를 이용해 승강장으로 갈 수 있습니다. 지상역이나 고가역으로 이어지는 마지막 계단은 올라가는 방향입니다.
- 번호가 붙은 통로의 배치와 길이는 게임용입니다. 첫 출구 계단을 기준으로 개찰구 위치를 고정하고 나머지 계단 끝에서 대합실까지 연결 통로를 만듭니다. 실제 역사에 개찰구가 여러 곳인 경우도 한 곳으로 묶었습니다.
- 양방향 열차는 같은 중심선을 기준으로 좌우에 배치합니다. 역 사이 선로 중심 간격은 4.4m입니다. 상대식 승강장은 두 선로 바깥에 놓고 섬식 승강장에서는 진입 전에 선로 간격을 넓힙니다. 응암 순환 구간은 단방향입니다.
- [노선별 관찰 기록](README.md)의 섬식 62곳은 승강장 양쪽을 걸어 다닐 수 있습니다. 나머지는 상대식을 기본으로 하고 일부 복합식과 종점의 추가 스크린도어는 외관으로 표현합니다. 승차 가능한 방향은 해당 역의 정차 계통을 따릅니다.

Street stairs converge in one unpaid hall per station. Each platform has a route back to the same readers. Platform spacing, the number of gate banks and corridor geometry are gameplay approximations. Both tracks follow one median except on the one-way Eungam loop. An island separates the tracks at the station, while side platforms flank the pair. The car opens only its platform-side doors.

## 지상선과 고가선 / Surface sections

- [서울시 지상역 안내](https://mediahub.seoul.go.kr/archives/2014269)와 [OSM 대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)을 참고했습니다. 역별 지상 여부와 역 사이의 터널, 지상, 교량 구간을 따로 기록합니다. 가좌는 홍대입구 방면과 서울역 방면을 구분합니다. 마곡철교처럼 양 끝 역이 지하인 경우도 포함합니다.
- [한강철교](https://encykorea.aks.ac.kr/Article/E0060958)의 철골 트러스와 일반 고가의 콘크리트 거더를 구분했습니다. 교량 높이와 교각 간격, 경사, 환승 층과 평행 승강장 간격은 게임 지형에 맞춘 추정입니다. 외부 열차는 가까운 지상 선로 타일에 맞춰 표시하며 열차가 다니는 모든 곳에 타일이 있는 것은 아닙니다.
- 지상이나 고가를 포함하는 역 사이 선로는 319개입니다. 역과 노선의 조합으로 세면 지상 179곳, 고가 121곳입니다. 가좌의 서울역 방면 승강장은 운행 계통에 따라 별도로 처리합니다.
- 팔당에서 운길산, 신원에서 국수, 평내호평에서 천마산까지는 [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)의 Terrarium 14단계 자료를 75m 간격으로 추출해 선로 높이를 계산합니다. 산속에서는 터널 입구와 출구를 잇고, 두 터널 사이의 짧은 지상부를 살렸습니다. 게임의 경사 한도는 8%입니다.
- [경의선 신촌역](https://namu.moe/w/%EC%8B%A0%EC%B4%8C%EC%97%AD%28%EA%B2%BD%EC%9D%98%EC%84%A0%29) 양쪽의 가좌 및 서울역 방면에서는 지붕 아래 승강장과 덮인 접근 선로를 구분합니다. [운연역](https://k-raildex.com/stations/stn-unyeon/?tab=timetable)은 인천대공원 방면 터널 밖의 지상 승강장으로 처리합니다. 신촌의 승강장 중심에서 양쪽 약 60m와 운연 종단부 약 64m에 적용한 지붕 범위는 추정입니다. 터널과 지상의 전환 순서는 양방향으로 검사하되 각 경계의 위치와 고도는 근사값입니다.

## 다시 만들기 / Rebuild

Use the Geofabrik South Korea extract for 2026-12-20 and a Python interpreter with osmium 4.4.0 and Pillow. The surface bake uses curl to cache AWS elevation tiles in the optional second directory argument. Only the sampled grids ship with the game. Run from the repository root. Input data and runtime tables derived from OpenStreetMap are subject to ODbL 1.0. The generated module contains station coordinates, fitted entrances and indexed stopping patterns. Preserve the order of existing rows when extending the registry. For each added route check its connection at the city boundary and any branch or non-through terminal.

```sh
PYTHON=python3 node scripts/bake-capital-subway.mjs /path/to/south-korea-261220.osm.pbf
python3 scripts/bake-metro-surface.py /path/to/south-korea-261220.osm.pbf /tmp/rail-dem
node tests/metro-walk.mjs
node tests/metro-interchange.mjs
node tests/metro-stations.mjs
```

This is a stopping-service simulation. Separate GTX-A segments, the Imjingang shuttle and the two stations named Yangpyeong are intentional. The game uses a common service clock and fare model. Depth, tunnel alignment, platform finishes, exit orientation, entrances marked exitEst and pedestrian paths are estimates. The surface bake crops the national terrain overview to the network bounds so that trains stay at the same height before and after regional streaming starts. It projects stops onto ordered OSM railway relations. It saves simplified bends as offsets from a station chord and tunnel, surface and viaduct boundaries by fractional distance. The rendering uses the same travel clock both on board and at street level. Portal positions, parallel platforms and bridge heights are fitted to the terrain. Timetables and express variants are simplified.

### 거리에서 본 대합실 / Street-side concourses

지상·고가 승강장이 있는 역은 [선로 분류](../../public/metro/metro-surface-data.js)와 출입구 좌표를 기준으로 그립니다. [외부 통로](../../public/metro/metro-exterior.js)는 [보행 경로](../../public/metro/metro-concourse.js)의 계단참과 대합실 문을 그대로 사용합니다. 노선색, 창호, 지붕, 기둥은 절차적으로 만든 추정 모델입니다. 모든 역의 입면과 층고를 실측한 것은 아닙니다.

The street model follows the walking route from each surface entrance to the unpaid hall. The placement of glazing, frames, roofs and supports is estimated. The following entrance groups are gameplay estimates, subject to further survey.

- 건대입구 6번은 기존 위치에서 2호선 대합실 쪽으로 계단을 돌렸습니다. 대방은 번호 없는 출구와 6번을 신림선 쪽으로, 1~5번을 1호선 쪽으로 배정했습니다.
- [수원역 환승센터 안내도](https://www.suwonudc.co.kr/cmm/fms/pdfDown.do?atchFileId=FILE_000000000018556&fileSn=1#page=2)의 2층 대합실 연결과 지하 출구를 구분했습니다. 게임에서는 1~3번을 선상역사 쪽에, 나머지를 수인분당선 지하 쪽에 연결합니다.
- [인천공항 교통센터](https://www.airport.kr/ap_ko/985/subview.do)에서 자기부상열차는 2층, 공항철도는 지하에 있습니다. 게임의 3개 출구 중 1번을 자기부상열차 쪽에 배정했습니다.

### 지상역 주변 간섭 검사 / Surface station clearance

수도권 지상·고가역 267곳의 출구 669개와 대합실 268개를 게임과 같은 함수로 배치합니다. 신도림의 직결 출구는 별도로 계산합니다. 도로에 닿는 계단은 시작 위치와 방향을 조정하고, 차도를 건너는 통로는 먼저 올라간 뒤 꺾습니다. 수목은 나무 높이와 수관 폭까지 고려합니다. 일반 건물은 겹치는 부분만 잘라내며, 남은 면적이 3㎡ 미만이거나 폭이 84cm 미만인 조각은 생성하지 않습니다. 원본 지도 파일은 유지합니다.

The survey uses the game's terrain tiles, vehicle roads, bridge heights and worker building footprints. It checks the geometry used for placement, including ramps and tree crowns. It does not trace every rendered pixel. It checks both running tracks and the separate street geometry within 760 m of a surface station. Street bridge samples are at most 2 m apart. A crossing needs 4.5 m below the structure. The ride profile keeps both directions together and limits grade to 8%. Where an existing tunnel approach cannot clear traffic, the portal can move to the far side of a crossing. The resulting heights and paths are game estimates. Separate landmark models, station shells, decorative props and camera occlusion still need visual inspection.

Run from the repository root with Node, NumPy, Shapely 2 and Python Playwright with Chromium. Serve the matching production build locally. The example uses port 4173. A fresh temporary directory keeps the browser terrain samples and road bridge profiles together across all passes. The regional DEM needs network access for the capture step. The Node worker falls back to coarser heights when that data is absent. To verify existing tables, omit both lines marked 'regenerate'.

```sh
work=$(mktemp -d)
export METRO_TILE_CACHE="$work/terrain"
python3 scripts/scan-metro-terrain.py http://127.0.0.1:4173
node scripts/audit-metro-clearance.mjs --scan-decks
node scripts/audit-metro-clearance.mjs --grades --bake  # regenerate
node scripts/audit-metro-clearance.mjs "$work/survey.json" --detail
python3 scripts/bake-metro-clearance.py "$work/survey.json" --write  # regenerate
node scripts/audit-metro-clearance.mjs "$work/check.json" --trees
python3 scripts/bake-metro-clearance.py "$work/check.json"
node tests/metro-interchange.mjs
node tests/metro-stations.mjs
```

The tree replay builds near chunks at the entrances, halls, viaducts and along open rail approaches. It reports how many candidate trees the shared filter excludes. The runtime also applies that filter to boulevard trees and indexed train routes. The optional `--baseline` survey uses the original exit pins before street snapping.
