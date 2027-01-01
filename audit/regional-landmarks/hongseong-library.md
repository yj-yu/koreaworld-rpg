# 홍성 충남도서관 / Chungnam Library, Hongseong

![같은 자리에서 본 교체 전과 후 / Same view before and after](hongseong-library-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

충남 홍성군 홍북읍. 흰 외곽 틀이 공원 쪽으로 접히고 입구 위로 열람실이 돌출된다. 북쪽 입구 건너편의 낮은 별관은 본관과 다른 윤곽으로 만들었다.

The white frame folds towards the park in Hongbuk-eup. A reading room projects above the entrance. The low annex across the northern approach has its own outline.

- [유현준건축사사무소 설계 소개 / Architect’s project description](https://www.designwhos.com/projects/231)
- [개관 전 현장 기록 / Site report before opening](https://www.ggilbo.com/news/articleView.html?idxno=501547)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [890918470](https://www.openstreetmap.org/way/890918470), [890918471](https://www.openstreetmap.org/way/890918471).

모형 기준점에서 가장 높은 부분까지 24.36m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 24.36 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

단순한 상자를 겹치면 돌출부와 지면 사이의 깊이가 잘 드러나지 않는다. 위층 유리면을 틀보다 안쪽으로 넣고 그 아래에 그늘진 보행 공간을 남겼다. 공원 쪽에는 가는 수직 날개를 반복하고 낮은 건물 옥상은 잔디로 덮었다.

Simple stacked blocks give little sense of depth below this overhang. Recessing the upper glazing behind the frame leaves a shaded walk below. Slender vertical fins line the park side. A grass roof covers the low wing.

광장의 글자 모양 좌석은 계단을 피해서 놓고 가운데 둥근 글자 안쪽까지 면을 냈다. 현관 앞은 캐노피와 유리문을 따로 검사해 문을 마주 볼 때 머리 위 차양이 시야를 가리지 않도록 했다.

The letter seats stand to the side of the stairs. The round letter has an open centre with a lined inner edge. Separate tests for the canopy and the glazing keep the camera below the overhang when approaching the doors.

![낮과 밤의 같은 장소 / The same views by day and at night](hongseong-library.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 2동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 7개 경로를 왕복했다. 총 14,544스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 15.49cm였다.

The site replaces 2 generic buildings. The game’s walking code followed 7 paths in both directions on detailed, fast and offline terrain. Across 14,544 steps the walker stayed grounded and within 2 mm of each line. The largest height change in one step was 15.49 cm.

출입구에서 카메라와 실제 모형 표면의 거리를 42회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 18.0cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 42 obstructed views was about 18.0 cm.

## 재생성 / Reproduction

GLB 1,193,280 bytes, 15,037 triangles, 2 draws.

```sh
node scripts/gen-hongseong-library.mjs
node tests/hongseong-library.mjs
node tests/museum-entrance-cameras.mjs
```
