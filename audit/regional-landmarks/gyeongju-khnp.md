# 경주 한국수력원자력 본사 / Korea Hydro and Nuclear Power Headquarters, Gyeongju

![같은 자리에서 본 교체 전과 후 / Same view before and after](gyeongju-khnp-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

경주시 문무대왕면의 본사 정면은 긴 창과 돌출 차양이 번갈아 이어진다. 낮은 동 사이에 경사진 안뜰을 두고, 뒤편 북쪽 동에는 비스듬한 유리문을 냈다. 정원 속 금속 고리 세 개는 이 모형을 위해 새로 디자인했다.

Long windows alternate with projecting shades on the front of the Gyeongju headquarters. A sloping courtyard runs between the lower wings to an angled glass door in the north wing. The three interlocking metal rings are an original design for the garden.

- [정면과 정원 사진 / Main elevation and garden](https://commons.wikimedia.org/wiki/File:Gyeongju_City_Korea_Hydro_%26_Nuclear_Power_Headquarters.jpg)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [889568763](https://www.openstreetmap.org/way/889568763).

모형 기준점에서 가장 높은 부분까지 54.68m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 54.68 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

멀리서 표지석의 글자가 바탕에 묻히는 문제를 줄였다. 돌의 모서리를 서로 다른 각도로 깎고 평평한 앞면에 두 줄로 이름을 새겼다. 수관을 옆으로 퍼지게 하고 고리 사이의 빈 곳을 남겨 표지석 뒤로도 정원 윤곽이 보인다.

The first inscription blended into the stone at a distance. The revised stone has uneven shoulders and two lines of lettering on a flat face. Low, spreading pine crowns leave the openings in the sculpture visible from the path.

정문에서 위를 올려다보면 차양보다 낮은 선형 조명이 카메라에 닿았다. 조명 아래까지 차양의 경계를 내리고 북쪽 뒷문의 손잡이까지 별도의 면으로 잡았다. 유리다리 아래 세 통로는 보행과 시야를 위해 열어 두었다.

Tilting up from the main doors put the camera too close to the light strips. The canopy limit now includes their undersides. At the northern return a separate boundary reaches the handles of the oblique door. Three walking lines remain clear under the glazed bridge.

정문으로 걷는 화면에서 큰 이름판 아래쪽이 차양에 가렸다. 사진처럼 차양 위의 유리면을 드러내고 건물 상단과 정원 표지석에 이름을 남겼다. 동쪽 낮은 동의 금속판은 사선 유리창과 작은 개구부의 가장자리에서 끊어 이음새가 창을 가로지르지 않게 했다.

On approach, the canopy hid the bottom of a large sign. The glazing above the canopy is now exposed as in the reference view. The name remains on the top of the building and on the garden marker. The metal panels on the east wing stop at the sloping glass and the edges of each small window.

![낮과 밤의 같은 장소 / The same views by day and at night](gyeongju-khnp.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 1동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 39개 경로를 왕복했다. 총 144,156스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 4.75cm였다.

The site replaces 1 generic building. The game’s walking code followed 39 paths in both directions on detailed, fast and offline terrain. Across 144,156 steps the walker stayed grounded and within 2 mm of each line. The largest height change in one step was 4.75 cm.

정문에서 카메라를 비스듬히 들어 올릴 때 문 위 가로보에 너무 가까워졌다. 가로보에 맞춰 경계를 추가하고 같은 거리와 각도 조합 6,144개를 다시 검사했다. 8cm 미만인 경우는 14건에서 0건으로 줄었고 최소 간격은 5.85cm에서 10.48cm로 늘었다.

가로보에 가까워지는 각도를 재현하는 검사를 추가했다. 지형 높이를 바꾼 뒤의 검사까지 포함해 출입구의 고정 시점 58개에서 카메라와 실제 모형 표면의 최소 간격은 약 17.4cm였다.

The camera came too close to the lintel when tilted up at the main doors. Adding the lintel to the camera boundary reduced the number of gaps under 8 cm from 14 to zero over the same 6,144 combinations of distance and angle at the entrances. The minimum gap rose from 5.85 cm to 10.48 cm.

The fixed camera tests now include a view that grazed the lintel. The smallest distance from the camera to the mesh across 58 fixed views was about 17.4 cm, including a repeat after changing ground height.

## 재생성 / Reproduction

GLB 1,411,780 bytes, 18,379 triangles, 2 draws.

```sh
node scripts/gen-gyeongju-khnp.mjs
node tests/gyeongju-khnp.mjs
node tests/museum-entrance-cameras.mjs
```
