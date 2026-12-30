# 광주시립미술관 / Gwangju Museum of Art

![같은 자리에서 본 교체 전과 후 / Same view before and after](gwangju-museum-of-art-review.jpg)

왼쪽은 교체 전 지도(`1bbe5514d`), 오른쪽은 교체 후 모형(`cbb44a1aa`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `1bbe5514d`. The right column shows the new model from `cbb44a1aa`.

위에서부터 현관 계단, 어린이갤러리 입구, 유리벽과 차양 순이다.

From top to bottom, the rows show the entrance steps, children’s gallery entrance and glazed facade with canopy.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 35.1823278, 126.8852453, 방향은 34.59°, 높이는 26.25m, 상하 각도는 -13.96°, 시야각은 44°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 35.1823278, longitude 126.8852453, heading 34.59°, height 26.25 m, pitch -13.96° and field of view 44°, with road snapping off.

## 위치와 자료 / Site and references

광주 북구 중외공원에 있는 광주시립미술관이다. 본관과 어린이미술관이 만나는 두 윤곽을 따라 하나의 모형을 만들고 두 현관을 구분했다.

The Gwangju Museum of Art stands in Jungoe Park in Buk-gu. The model follows the adjoining outlines of the main and children’s galleries and keeps their entrances distinct.

- [한국관광공사 열린관광 / Korea Tourism Organization access guide](https://access.visitkorea.or.kr/ms/detail.do?cotId=f23fb0f4-ddff-43be-b237-f06cd3999bdd)
- [디지털광주문화대전 건물 사진 / Encyclopedia of Korean Local Culture, Gwangju](https://www.grandculture.net/gwangju/bukgu/dir/GC60003430)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 105686368](https://www.openstreetmap.org/way/105686368), [Way 468964142](https://www.openstreetmap.org/way/468964142).

모형 기준점에서 지붕 꼭대기까지 높이는 24.164m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 24.164 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

계단에서 올려다보면 길게 내민 전시실 아래로 둥근 유리 현관이 보인다. 현관 유리를 열네 면으로 나누고 가운데 문짝마다 손잡이를 달았다. 어린이미술관 쪽에는 돌기둥 사이로 사각 격자를 넣었다.

From the steps, the curved glass entrance sits below the projecting galleries. Fourteen panes form the curve, with paired handles at the central doors. Square grilles sit between stone fins on the children’s wing.

처음에는 둥근 현관을 따라 걸을 때 같은 반사가 유리 한 장마다 반복됐다. 유리 전체에 한 장면이 이어지도록 바꿨다. 어린이미술관 간판은 창 아래에 받침을 대고 앞쪽으로 옮겨 처마 그늘에서도 글자를 읽을 수 있게 했다.

A reflection used to repeat on every facet of the entrance. A single reflection now continues across all fourteen. Brackets bring the lettering on the children’s gallery forward from the windows so the name stays legible under the canopy.

동쪽 정원길 끝에서는 잔디가 판석 일부를 덮었다. 판석 여덟 쌍을 경사로 위로 옮기고 앞뒤 모서리를 길의 높이에 맞춰 끝까지 두 줄이 보이게 했다.

Grass obscured the ends of the slate strips in the east garden. Both rows of eight now sit on the ramp, with each leading and trailing edge following the slope.

![낮과 밤의 같은 장소 / The same views by day and at night](gwangju-museum-of-art.jpg)

위에서부터 열주, 유리 현관, 정원길 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the colonnade, curved glass entrance and garden path. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and sight lines

일반 건물 2동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 162개 경로를 각각 왕복했다. 총 408,240걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 한 걸음의 최대 높이 차는 16.00cm였다.

The model replaces 2 generic buildings. The walking code followed 162 routes in both directions on detailed, fast and offline terrain. Across 408,240 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 16.00 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 92회 측정했다. 가장 좁은 간격은 약 21.8cm였다.

We checked camera clearance at the entrances in 92 views, including a repeat after changing the ground height. The smallest gap was about 21.8 cm.

## 재생성 / Reproduction

GLB 877,428 bytes, 13,992 triangles, 2 draws.

```sh
node scripts/gen-gwangju-museum-of-art.mjs
node tests/gwangju-museum-of-art.mjs
node tests/museum-entrance-cameras.mjs
```
