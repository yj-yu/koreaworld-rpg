# 남도소리울림터 / Namdo Sori Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](namdo-sori-hall-review.jpg)

왼쪽은 교체 전 지도(`1bbe5514d`), 오른쪽은 교체 후 모형(`b1e3b4a0c`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `1bbe5514d`. The right column shows the new model from `b1e3b4a0c`.

위에서부터 정면, 현관 모서리, 지붕 순이다.

From top to bottom, the rows show the front elevation, entrance corner and roof.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 34.8044580, 126.4620936, 방향은 51.88°, 높이는 48.02m, 상하 각도는 -22.31°, 시야각은 43°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 34.8044580, longitude 126.4620936, heading 51.88°, height 48.02 m, pitch -22.31° and field of view 43°, with road snapping off.

## 위치와 자료 / Site and references

전남 무안군 남악의 남도소리울림터다. 전라남도립도서관 옆에서 계단과 양쪽 경사로를 따라 현관으로 오를 수 있다.

Namdo Sori Hall stands next to the provincial library in Namak, Muan. Stairs and a ramp on either side lead up to the portico.

- [남도소리울림터 시설 안내 / Namdo Sori Hall facilities](https://namdosori.or.kr/bbs/content.php?co_id=facilities)
- [남도소리울림터 전경 / Intrip venue photographs](https://intrip.kr/tourisms/6872)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 488810191](https://www.openstreetmap.org/way/488810191).

모형 기준점에서 지붕 꼭대기까지 높이는 26.526m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 26.526 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

유리 로비 앞에 나무 기둥을 세우고 두 모서리 너머로 창을 세 칸씩 돌렸다. 로비와 무대 뒤 높은 벽은 높이와 창 간격을 달리했다. 현관 지붕은 둥근 기둥과 가로보가 받치며 일곱 계단 양쪽에 화단이 있다.

A timber frame stands in front of the glazed foyer. The windows turn each corner for three bays. The stage house rises behind it with much smaller openings. Round posts and transverse beams support the entrance roof. Raised beds flank seven stone treads.

박공에 빗살이 어긋나 보이는 곳이 있어 경사 양쪽의 가로 줄눈을 맞추고 끝 기와를 둥글게 내려 마감했다. 양쪽 박공에서 둥근 창 다섯 개와 창 둘레가 처마에 가리지 않는지 확인했다.

The horizontal courses on the gables appeared to shift at the slope. They now meet at the same level on both pitches. The end tiles cast small scalloped shadows. We checked the five round lights and their raised rims under both gables.

처마 밑에서 올려다보면 조명이 지붕에 붙인 흰 점처럼 보였다. 테두리 안쪽으로 등을 들이고 기둥 사이 바닥과 계단 끝까지 빛이 닿게 했다.

From below, the lights looked like white dots on the soffit. They now sit inside raised rims. The pools of light reach the paving between the columns and the edges of the steps.

![낮과 밤의 같은 장소 / The same views by day and at night](namdo-sori-hall.jpg)

위에서부터 처마, 현관 기둥 사이, 출입문 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the eaves, portico and entrance doors. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and sight lines

일반 건물 1동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 230개 경로를 각각 왕복했다. 총 512,796걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 한 걸음의 최대 높이 차는 2.93cm였다.

The model replaces 1 generic building. The walking code followed 230 routes in both directions on detailed, fast and offline terrain. Across 512,796 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 2.93 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 71회 측정했다. 가장 좁은 간격은 약 22.3cm였다.

We checked camera clearance at the entrances in 71 views, including a repeat after changing the ground height. The smallest gap was about 22.3 cm.

## 재생성 / Reproduction

GLB 1,269,840 bytes, 19,972 triangles, 2 draws.

```sh
node scripts/gen-namdo-sori-hall.mjs
node tests/namdo-sori-hall.mjs
node tests/museum-entrance-cameras.mjs
```
