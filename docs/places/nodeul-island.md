# 노들섬의 두 높이 / Walking Nodeul Island

## 잔디마당에서 한강대교까지

37.5182356, 126.9574248에서 동남쪽을 보세요. 잔디마당에서 4번 출입구로 들어가면 위층 광장을 받치는 기둥 사이로 걸어갈 수 있습니다. 바깥쪽 노들스탠드는 세 구역, 12열로 나뉩니다. 관람석 사이로 올라가거나 안쪽 선큰마당 계단으로 올라가도 같은 광장에 닿습니다. 서가 테라스와 외벽의 유리, 문, 금속 가림판은 이 동선을 따라 배치했습니다.

[노들섬 소개](https://nodeul.org/about/)와 [층별 안내](https://nodeul.org/floor-guide/)를 함께 보고 1층 통로, 윗마당과 보행교가 만나는 높이를 구분했습니다. [건축 사진과 단면](https://vmspace.com/project/project_view.html?base_seq=OTA4)에서 기둥과 마당의 관계를 확인했습니다. 잔디 가장자리와 관람단 방향은 Esri World Imagery 항공사진과 대조했습니다. 출입구의 정확한 폭, 층고, 유리 분할과 관람단 높이는 사진과 게임 속 기존 데크를 바탕으로 추정했습니다. 공연과 점포의 영업 상태는 재현하지 않습니다.

## 동쪽 계단과 물가

37.5176553, 126.9593271에서 북쪽 계단을 올라가세요. 옥상으로 나가는 마지막 단과 지붕의 높이를 맞췄습니다. 37.5170107, 126.9618539에서는 물가로 휘는 길과 난간을 따라갈 수 있습니다. [설계사 도면](https://mmkplus.com/nodeul-island-completed/)과 공식 층별 지도를 대조해 건물과 계단의 위치를 잡았습니다. 동쪽의 나무와 수변 쪽 접근로는 항공사진을 참고해 범위를 정했습니다. 길 중심과 양옆의 높낮이가 다르며 물가 경사는 남아 있습니다.

## Two routes through the island

Start on the west lawn at 37.5182356, 126.9574248. Walk through Gate 4 under the upper plaza, then return by the stairs between the three seating blocks. The lower path remains open while the upper plaza and bookstore terrace are walkable overhead. Check the east stairs at 37.5176553, 126.9593271 and the river bend at 37.5170107, 126.9618539.

The official floor guides, architect's drawings, site photos and aerial imagery above informed the layout. Opening widths, stair rises, facade spacing and local ground levels are estimates fitted to the existing bridge and building. The riverbank still slopes beyond the path.

## 재현 / Reproduction

`node scripts/fit-nodeul.mjs --check` checks the island tile against the grading rules. Run `node tests/nodeul-footbridge.mjs`, `node tests/nodeul-island.mjs`, `node tests/coast-nodeul-hall.mjs`, `node tests/coast-nodeul-east.mjs` and `node tests/coast-live.mjs` for the paths, geometry and visit lifetime.

The west court shares the hall mesh. The east bank is a separate visit. On departure each releases its geometry, solids and walking surfaces. Keep the island terrain, the bridge axis and the main landmark height in agreement when adjusting the steps.
