# 속초 국립산악박물관 / National Mountain Museum, Sokcho

![같은 자리에서 본 교체 전과 후 / Same view before and after](sokcho-mountain-museum-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

주출입구와 수공간, 전시동은 서로 다른 각도로 놓였다. 어두운 금속 외벽을 비스듬히 나누고 황금색 별동은 입구 쪽으로 접었다. 전시동 안쪽의 암벽 형태와 전망 공간은 운영 기관의 층별 안내를 바탕으로 단순화했다.

The main door, reflecting pool and exhibition wing follow different axes. Diagonal seams divide the dark cladding. The gold wing folds towards the entrance. The climbing wall and overlook are simplified interpretations of the operator’s floor guide.

- [시설 안내 / Facilities](https://komount.or.kr/nmm/khtml/index.do?html=facility)
- [층별 안내 / Floor guide](https://komount.or.kr/nmm/khtml/index.do?html=floor)
- [건립 배경 / Museum history](https://komount.or.kr/nmm/khtml/index.do?html=construct)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [923680035](https://www.openstreetmap.org/way/923680035).

모형 기준점에서 가장 높은 부분까지 22.76m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 22.76 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

계단과 정원 길을 한 축에 놓으면 연결부가 어긋난다. 계단참과 두 번째 문 바깥의 길을 별도로 돌렸다. 물가의 계단 두 구간을 지나 전시동으로 들어가 반대편 정원으로 나가는 세 줄의 동선을 양방향으로 검사했다.

Aligning the stair and garden along a single axis would leave a mismatch at the turn. The landing and the walk outside the second opening now turn independently. Three lines through the two stair flights, across the gallery and into the garden are tested in both directions.

정면의 높은 부분은 창 아래로 발코니를 깊게 넣었다. 반대쪽은 수면 옆 돌 턱과 난간, 바깥 계단의 디딤판을 분리했다. 전망대에서는 발이 닿는 높이와 카메라가 마주치는 지붕을 각각 검사한다.

A recessed balcony sits below the glazing on the high front. By the water the stone edge, railing and treads are separate. The roof tests distinguish the walking surface of the overlook from the structure above it.

![낮과 밤의 같은 장소 / The same views by day and at night](sokcho-mountain-museum.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 1동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 41개 경로를 왕복했다. 총 179,178스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 4.15cm였다.

The site replaces 1 generic building. The game’s walking code followed 41 paths in both directions on detailed, fast and offline terrain. Across 179,178 steps the walker stayed grounded and within 2 mm of each line. The largest height change in one step was 4.15 cm.

출입구에서 카메라와 실제 모형 표면의 거리를 53회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 17.3cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 53 obstructed views was about 17.3 cm.

## 재생성 / Reproduction

GLB 1,287,888 bytes, 17,230 triangles, 2 draws.

```sh
node scripts/gen-sokcho-mountain-museum.mjs
node tests/sokcho-mountain-museum.mjs
node tests/museum-entrance-cameras.mjs
```
