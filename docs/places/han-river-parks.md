# 한강공원과 노들섬 중정 / Han River parks and the Nodeul courtyard

## 여의도 물빛광장

37.5306821, 126.9288145에서 수조 옆을 따라가면 흰색 그늘막과 호안, 낮은 쪽 수조로 이어지는 단을 볼 수 있습니다. 기존 자전거길과 가운데 가로지르는 길을 비워 두고 실제로 수조에 겹친 일반 시설 세 개만 뺐습니다. [서울시 물빛광장](https://hangang.seoul.go.kr/www/contents/861.do?mid=622)과 [공원 사진](https://hangang.seoul.go.kr/www/contents/669.do?mid=475)을 참고했습니다. 그늘막 폭과 개수, 난간 배열은 추정했습니다. 겨울에는 그늘막 천이 없습니다.

## 뚝섬 음악분수

37.5296667, 127.0697267의 원형 바닥에서 강 쪽을 보세요. 별과 여섯 소용돌이 무늬, 바닥 분사구와 흰 지붕, 수변으로 내려가는 다섯 구간의 단이 있습니다. [서울관광재단 사진](https://korean.visitseoul.net/attractions/TtukseomMusicFountain/KOP9vyr4k), [서울시 안내](https://hangang.seoul.go.kr/www/contents/859.do?mid=852), [항공사진](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/203099/447202)과 [분수 평면](https://www.openstreetmap.org/way/174866928)을 대조했습니다. 바닥은 분수 가동 전의 마른 모습입니다. 물줄기와 공연은 없습니다. 노즐의 세부 위치와 단 높이는 추정했습니다.

## 반포 달빛광장

37.5117456, 126.9967562가 원형무대 부근입니다. 낮은 원형무대에서 관람석으로 방향을 돌리면 굴곡진 일곱 단과 차양이 보입니다. 무대 안에 잘못 생긴 그늘막 한 동과 구조물을 통과하는 나무 두 그루만 제외했습니다. [서울시 광장 사진](https://hangang.seoul.go.kr/www/contents/663.do?mid=463)과 [한국관광공사의 무대 사진](https://tong.visitkorea.or.kr/cms/resource/54/2770154_image2_1.jpg)으로 바닥색과 곡선, 좌석 폭을 추정했습니다.

## 이촌 인라인장

37.5165198, 126.9733874의 파란 경주로입니다. [서울시 경기장 안내](https://news.seoul.go.kr/env/archives/504273)에 나온 둘레 200m와 폭 7m를 기준으로 곡선의 경사와 안쪽 공간을 만들었습니다. [자료 사진](https://www.inews365.com/data/photos/20191040/art_15703550462586.jpg)과 항공사진에서 확인한 진입부와 긴 축의 방향을 반영했습니다. 안쪽 반지름과 포장 경계는 추정했습니다. 경기장 자리를 차지하던 추정 건물 한 동을 제외했습니다.

## 노들섬 중정

37.518141, 126.958036의 복합문화공간에서 노들스퀘어 계단으로 내려가 보세요. [서울시 준공 사진](https://english.seoul.go.kr/wp-content/uploads/2019/12/nodeulseom-island-1.jpg)을 참고해 목재 데크와 석재 포장, 꺾인 좌판과 화단을 나눴습니다. [공식 1층 안내도](https://cdn.nodeul.org/wp-content/uploads/2026/09/22221049/floor_map_1_260922.png)에서 화장실은 노들갤러리 2관 안에 있습니다. 계단 아래를 막던 독립식 화장실을 빼고 외벽에 출입구를 표시했습니다. 강 쪽의 별도 화장실은 그대로 있습니다. 출입문과 포장 크기, 식물 종류와 높이, 그늘의 폭은 추정값입니다.

계단과 2층 슬래브 아래의 그늘은 바닥 꼭짓점 색에 담았습니다. 포장 줄눈은 카메라를 돌릴 때 화면에서 차지하는 폭으로 밝기를 보정합니다. 시선을 돌려도 줄눈이 갑자기 밝아지거나 어두워지지 않는지, 갤러리 앞을 지나 화단으로 돌아올 때 발이 걸리지 않는지 확인하세요.

## Where to look

Use the coordinates above to find the terrace and seasonal shade at Yeouido, the star in the dry fountain at Ttukseom, the round stage and curved seating at Banpo and the banked 200 m track at Ichon. The photographs, maps and municipal descriptions above informed the layout. Surface levels, jet spacing, canopy details and the track bend are estimates. The work uses the existing park renderer and interactions. There is no new fountain animation or venue timer.

## Nodeul courtyard

From Nodeul Square, walk down the stairs and follow the wall to the two doors of Gallery 2. The floor plan locates the toilets inside the gallery. The separate riverside facility stays in place. The doors are exterior details. Board widths, paving, plants and shade are estimates from the references above.

The local renderer requests the courtyard material with the site survey within 200 m of the hall. It reuses the hall mesh for the paving, deck and planting bed. The shade under the stairs is part of the floor colours. Projected joint widths use both screen derivatives to avoid a brightness shift during a turn. Beyond 325 m or when you enter the subway, the site releases its mesh, material, tree handles and collisions. See [local features](../LOCAL-FEATURES.md) for the separate riverside loaders.

## 물빛광장 바닥 / Mulbit paving

제방 쪽 자전거길과 보행로 두 줄은 높은 쪽에 남기고, 수조 쪽에서만 1 m 지형을 낮춥니다. 입구의 15단과 위쪽 난간, 수조 바닥 높이 7.3 m는 주변 높이와 사진에 맞춘 추정치입니다. 계단과 보행 판정은 같은 빗면을 따라갑니다. 강 쪽 물계단은 13단입니다. 네 구간이 모두 그려지기 전까지는 먼 거리용 포장이 남습니다. 가까운 분수가 켜지면 먼 거리용 물줄기는 꺼지고, 방문자가 떠나면 다시 원래 상태로 돌아갑니다.

Both paths stay on the upper bank. Only the plaza side of the 1 m grid drops to the basins. The 15 entrance steps, handrails and 7.3 m base are estimates fitted to the nearby heights and photographs. Walking surfaces follow the same slanted ends as the stone. There are 13 water steps at the river. Keep the distant paving until all four sections are visible. The two spray effects take turns as the visitor arrives and leaves.

## 저사양에서 확인하기 / Checking the low setting

뚝섬 수영장 안쪽에서 빈 수조가 강물 깊이로 내려간 곳은 바깥 길 높이로 추정한 해발 11 m에 맞춥니다. 여름 수영장과 겨울 눈썰매장이 같은 바닥을 씁니다. 낮은 쪽 1 m 격자의 끝점은 인접한 10 m 삼각형에 맞춥니다. 강의 물 높이는 그대로입니다.

뚝섬에서는 분수와 다섯 구간 계단이 함께 보이는지 살펴보세요. 분수 바닥은 중심에서 읽은 높이 12.92 m에 맞추고 바깥은 기존 1 m 지형으로 완만하게 연결합니다. 수평 반경 19 m와 진입 경사는 추정치입니다. 계단이 꺾이는 곳과 통로를 제외하고 높이 오차가 2.1 cm 이내인 구간에서만 턱과 흰 선을 이어 그립니다. 저사양은 작은 분사판과 조명 기둥의 단면을 단순하게 하고 계단 줄눈은 중앙 통로에 남깁니다. 반포 달빛광장에서는 뒤쪽 경사로를 따라 일곱 번째 단의 끝까지 걸어 보세요. 물빛광장에서는 낮은 단에서 위를 봤을 때 수로 양옆 벽이 땅까지 이어져야 합니다.

Both the summer pool and winter hill stand on the Ttukseom apron. The 11 m level is an estimate from adjacent paths. Apply it to the empty basin pits and meet the neighbouring 10 m triangles along the edge of the 1 m grid. The river level stays the same.

At Ttukseom the fountain jets, star and spirals should share the phone budget with all five flights of steps. The 19 m pad and approach grade are estimates based on the 12.92 m centre height on the 1 m grid. Risers and white edges share a span only within a straight run where interpolation stays within 2.1 cm of the sampled heights. Each bend and the central path keep separate ends. On low settings, small lights, nozzle covers and joints use fewer faces. Walk across the seventh tier onto the rear slope at Banpo. Look up from the lower treads at Mulbit to check that neither channel wall leaves a gap above the ground.

작은 화면에서 낮은 화질을 선택하고 노들섬에서 강 건너를 보세요. [지형 그리기](../../src/meter-view.js)는 50 m 구역마다 가까운 면과 먼 면 중 하나만 고릅니다. 보행 높이는 계속 1 m 간격의 원본에서 읽습니다. 가까운 면과 포장 표시가 있는 지점은 원본 지형과 높이 차이가 2 cm 이내입니다. 먼 곳의 포장되지 않은 지면은 최대 45 cm까지 허용합니다. 게임의 두 표현을 비교한 값이며 실제 땅의 측량 정확도와는 무관합니다. 모든 구역의 가장자리는 1 m 간격으로 맞춥니다.

On small screens at low detail, turn in place at Nodeul and then zoom in across the river. The nearest edge of a square must be at least 320 m away before the renderer can simplify it. A narrower field of view pushes the transition farther out. Enter the distant setting 32 m beyond the return distance. Turning alone keeps the same detail. Ground queries always use the survey. Compared with the metre mesh, the limit is 2 cm nearby and on tagged paving, and 45 cm for distant unmarked ground. The extra indices never exceed the space freed by sharing vertices in the same tile. Check seam coverage and the two draw ranges with `node tests/meter-mesh.mjs` and `node tests/stream-shell-prepare.mjs`.

물빛광장과 유람선 선착장에서 한 바퀴 돌아보세요. 포장면은 50 m 구역의 가장자리를 유지하고, 안쪽은 원본과의 높이 차이가 1 cm 이하인 곳에서만 합칩니다. 같은 위치라도 선 색이나 면의 방향이 다른 꼭짓점은 남깁니다. 한강 교량의 상판과 철골은 카메라마다 화면에 들어오는 구간을 골라 그립니다. 시선을 돌릴 때 화면 가장자리에 걸친 다리와 수면 반사가 남는지 살펴보세요.

Turn in place at Mulbit Square and at the cruise pier. The paving keeps every 50 m boundary sample. Interior patches can share a plane within 1 cm of the original height. Vertices with different paint or normals stay separate. Watch the ends of the bridge and the reflection at the edge of the screen. Each camera chooses its own visible spans. Run `node tests/han-reflections.mjs` to check the triangles skipped by a player camera and a test light camera.

## 강 건너 지형과 나무 그림자 / Ground and tree shade across the river

물빛광장에서 강 건너를 보고 제자리에서 한 바퀴 돌아보세요. 1 m 격자를 모두 쓰는 화면에서는 가까운 곳의 삼각형과 대각선을 그대로 둡니다. 한 번에 여러 구역을 그릴 수 있는 브라우저에서 50 m 정밀 구역이 24개 이상인 지형 타일에만 원거리용 면을 추가합니다. 구역의 가장 가까운 점까지 수평거리가 420 m 이내이면 가까운 면을 쓰고 확대하면 그 범위가 넓어집니다. 멀어질 때는 경계에서 32 m 더 가야 바뀝니다. 원본 높이 표본과의 차이는 포장이 표시된 곳에서 최대 2 cm, 나머지는 12 cm까지 허용합니다. 비행 중 빠르게 불러오는 타일은 먼저 원본을 표시합니다.

나무는 멀리 있는 숲만 들어오거나 나갈 때 가까운 줄기와 잎의 자료를 다시 올릴 필요가 없습니다. 그림자의 중심이 바뀌거나 나무가 쓰러지는 중이면 다시 확인합니다. 선유도공원에서 같은 나무를 화면 밖으로 보냈다가 다시 돌려 보세요. `node tests/tree-stand-replay.mjs`로 그림자를 드리우는 나무와 카메라에 보이는 나무를 함께 검사할 수 있습니다.

Look across the river at Mulbit Square and turn in place. Full metre grids retain the original triangles and diagonals nearby. On browsers with multi-draw, a tile with at least 24 surveyed 50 m squares can use a second set of indices at a distance. The close view extends at least 420 m horizontally from the nearest point of the square and farther when zoomed in. On the way out, keep that view for another 32 m. The limits against the height samples are 2 cm on tagged paving and 12 cm elsewhere. Tiles streaming in during fast flight can show the source mesh first.

At Seonyudo, turn until a tree is behind you and then look back. When only distant stands enter or leave, the existing trunk and crown buffers can stay on the card. A moving shadow centre or a falling tree still needs a check. Run `node tests/tree-stand-replay.mjs` to exercise both visible trees and shadow casters.

## 재현 / Reproduction

물빛광장의 1 m 지형을 다시 맞춘 뒤 `node scripts/bake-yeouido-plaza.mjs --refit`으로 기존 텐트와 주차칸 위치를 유지하며 높이를 다시 계산합니다. `--check`를 함께 쓰면 파일을 바꾸지 않고 검사합니다. `node tests/yeouido-slopes.mjs`로 교차 지점과 진입로를, `node tests/yeouido-plaza.mjs`로 수조와 방문자의 발 위치, 분수의 중복 여부를 확인합니다.

After fitting the 1 m plaza, run `node scripts/bake-yeouido-plaza.mjs --refit` to keep the tent and parking layouts. Add `--check` for a read-only comparison. Check junctions and approaches with `node tests/yeouido-slopes.mjs` and visitors' footing and spray handover with `node tests/yeouido-plaza.mjs`.

Run `node tests/park-range.mjs` to check interrupted arrivals and `node tests/coast-nodeul-hall.mjs` to check the stairs, floor surfaces and cleanup across two visits. Run `node scripts/fit-ttukseom.mjs --check` and `node scripts/fit-mulbit.mjs --check` to inspect the ground tiles. The focused checks are `node tests/nature-mulbit-waterfront.mjs`, `node tests/sights-ttukseom.mjs`, `node tests/nature-dalbit.mjs` and `node tests/nature-ichon.mjs`. When baking park furniture again, retain the exclusions at the three overlapping plazas.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Aerial reference from Esri World Imagery.
