# 노들섬의 두 높이 / Walking Nodeul Island

## 잔디마당에서 한강대교까지

37.5182356, 126.9574248에서 동남쪽을 보세요. 잔디마당에서 4번 출입구로 들어가면 위층 광장을 받치는 기둥 사이로 걸어갈 수 있습니다. 바깥쪽 노들스탠드는 세 구역, 12열로 나뉩니다. 관람석 사이로 올라가거나 안쪽 선큰마당 계단으로 올라가도 같은 광장에 닿습니다. 서가 테라스와 외벽의 유리, 문, 금속 가림판은 이 동선을 따라 배치했습니다.

[노들섬 소개](https://nodeul.org/about/)와 [층별 안내](https://nodeul.org/floor-guide/)를 함께 보고 1층 통로, 윗마당과 보행교가 만나는 높이를 구분했습니다. [건축 사진과 단면](https://vmspace.com/project/project_view.html?base_seq=OTA4)에서 기둥과 마당의 관계를 확인했습니다. 잔디 가장자리와 관람단 방향은 Esri World Imagery 항공사진과 대조했습니다. 출입구의 정확한 폭, 층고, 유리 분할과 관람단 높이는 사진과 게임 속 기존 데크를 바탕으로 추정했습니다. 공연과 점포의 영업 상태는 재현하지 않습니다.

## 동쪽 계단과 물가

37.5176553, 126.9593271에서 북쪽 계단을 올라가세요. 옥상으로 나가는 마지막 단과 지붕의 높이를 맞췄습니다. 37.5170107, 126.9618539에서는 물가로 휘는 길과 난간을 따라갈 수 있습니다. [설계사 도면](https://mmkplus.com/nodeul-island-completed/)과 공식 층별 지도를 대조해 건물과 계단의 위치를 잡았습니다. 동쪽의 나무와 수변 쪽 접근로는 항공사진을 참고해 범위를 정했습니다. 길 중심과 양옆의 높낮이가 다르며 물가 경사는 남아 있습니다.

## Two routes through the island

Start on the west lawn at 37.5182356, 126.9574248. Walk through Gate 4 under the upper plaza, then return by the stairs between the three seating blocks. The lower path remains open while the upper plaza and bookstore terrace are walkable overhead. Check the east stairs at 37.5176553, 126.9593271 and the river bend at 37.5170107, 126.9618539.

The official floor guides, architect's drawings, site photos and aerial imagery above informed the layout. Opening widths, stair rises, facade spacing and local ground levels are estimates fitted to the existing bridge and building. The riverbank still slopes beyond the path.

## 계단 아래 확인하기

[노들섬 공식 1층 안내도](https://cdn.nodeul.org/wp-content/uploads/2026/09/22221049/floor_map_1_260922.png)에서 중정 화장실은 노들갤러리 2관 안에 있습니다. 1층과 2층이 한 위치에 겹치는 곳입니다. 화장실 위치 점에 별동을 또 세우면 계단 아래가 막힙니다. [서울시 준공 사진](https://english.seoul.go.kr/wp-content/uploads/2019/12/nodeulseom-island-1.jpg)을 보고 화단에서 계단 밑과 윗마당을 번갈아 확인하세요. 통로에서는 햇빛을 가리는 고정 구조물과 계절에 따라 바뀌는 나무를 따로 확인합니다.

## Under the stairs

The [official first floor plan](https://cdn.nodeul.org/wp-content/uploads/2026/09/22221049/floor_map_1_260922.png) places the courtyard restroom inside Nodeul Gallery 2. A separate cabin on that point blocks the approach beneath the stairs. Check both levels against the [Seoul city photograph](https://english.seoul.go.kr/wp-content/uploads/2019/12/nodeulseom-island-1.jpg). From the planter, look up at the raised walk and back under the landing. Check the fixed shade of the roof separately from the seasonal trees.

## 재현 / Reproduction

`node scripts/fit-nodeul.mjs --check` checks the island tile against the grading rules. Run `node tests/nodeul-footbridge.mjs`, `node tests/nodeul-island.mjs`, `node tests/coast-nodeul-hall.mjs`, `node tests/coast-nodeul-east.mjs` and `node tests/coast-live.mjs` for the paths, geometry and visit lifetime.

The west court shares the hall mesh. The east bank is a separate visit. On departure each releases its geometry, solids and walking surfaces. Keep the island terrain, the bridge axis and the main landmark height in agreement when adjusting the steps.

## 강변 지형과 산책로

잔디는 중앙동의 기존 기준면보다 4.5cm 높습니다. 바닥 지형을 게임 좌표계의 8.70m에 맞춰 잔디와 출입구가 드러나게 했습니다. 북쪽 보행로에서 해상도가 바뀌는 50m 구간 한 칸은 기존 삼각형에서 높이를 보간한 뒤 보행로 경사에 맞춰 조정했습니다. 이 구간과 잔디 높이는 게임용 추정값입니다. 한강대교 상판과 동쪽 계단의 높이는 유지했습니다.

윗마당에서 계단으로 내려가는 선큰의 바닥은 중앙동 기준면보다 16cm 높습니다. 화단이 꺾이는 곳을 포함해 포장 가장자리 바깥까지 한 칸의 대각선 길이만큼 여유를 두고 지형을 맞췄습니다. 지형을 다시 만들 때는 벤치 옆과 계단 아래가 흙에 덮이지 않는지 확인하세요.

The sunken court stands 16 cm above the hall datum. Keep the ground below the paving along the entire bench, including one grid diagonal outside the court for interpolation. The survey check samples the finished surface every 25 cm.

The bank fit uses the original 10 m grades, the west lawn outline and the shipped paths. The added 50 m square at (-1800, 5300) is modelled infill between the existing sections. It inherits the base colours. Existing water and paving samples are preserved. Smoothing and slope limits run offline. No new frame task or per-visit solver runs on the client.

Reproduce from the bank input in `b0090f8480`, after the 10 m lawn correction and the edge repair. The `--check` command compares all bytes. The corresponding `--write` command accepts the original or the fitted file. After writing the terrain, run `node scripts/build-bank-heights.mjs --write` to refresh the road clearances in a development checkout.

```sh
bank=$(mktemp -d)
git show b0090f8480:public/chunks/height_-2_5.bin > "$bank/height_-2_5.bin"
node scripts/fit-nodeul-bank.mjs --check "$bank/height_-2_5.bin"
node scripts/fit-nodeul.mjs --check
node scripts/fit-nodeul-survey.mjs --check
node scripts/build-bank-heights.mjs --check
node tests/han-bank-survey.mjs
```
