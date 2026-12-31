# 진주시립이성자미술관 / Rhee Seund Ja Jinju Museum of Art

![같은 자리에서 본 교체 전과 후 / Same view before and after](jinju-rhee-seundja-review.jpg)

왼쪽은 교체 전 지도(`1bbe5514d`), 오른쪽은 교체 후 모형(`d0ae0c20d`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `1bbe5514d`. The right column shows the new model from `d0ae0c20d`.

위에서부터 거리에서 본 전시실, 진입로, 중정과 경사로 순이다.

From top to bottom, the rows show the gallery from the street, approach and courtyard ramp.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 35.1754054, 128.1435193, 방향은 -51.87°, 높이는 23.66m, 상하 각도는 -23.82°, 시야각은 46°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 35.1754054, longitude 128.1435193, heading -51.87°, height 23.66 m, pitch -23.82° and field of view 46°, with road snapping off.

## 위치와 자료 / Site and references

진주시 충무공동의 진주시립이성자미술관이다. 지도에서 건물로 표시된 윤곽에는 긴 경사로가 포함된다. 그 안에서 전시실 폭을 줄여 벽과 바깥길 사이에 통로를 남겼다.

At the Rhee Seund Ja Jinju Museum of Art in Chungmugong-dong, the mapped outline includes long ramps. Narrowing the gallery inside that outline leaves a path between the wall and the outer edge.

- [한국관광공사 미술관 소개 / Korea Tourism Organization museum guide](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=1649285)
- [진주 미술관 외관 사진 / TrPak exterior photographs](https://trpak.kr/triptour/12989)
- [단디뉴스 미술관 전경 / Dandi News view of the museum](http://www.dandinews.com/news/articleView.html?idxno=14723)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 991630225](https://www.openstreetmap.org/way/991630225).

모형 기준점에서 지붕 꼭대기까지 높이는 10.842m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 10.842 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

돌을 깐 광장에서 기둥 사이로 들어가면 나무 바닥으로 바뀐다. 경사로가 중정 옆을 지나 전시실 앞 높은 길과 만난다. 강 쪽 계단에서는 난간이 길을 가로막지 않도록 옆으로 돌렸다.

Stone paving gives way to timber under the raised gallery. The ramp skirts the courtyard and meets the upper walk. By the riverside stairs the railing turns along the coping, leaving the steps clear.

처음 본 야경에서는 두 번 꺾이는 길과 그 아래 통로가 모두 그늘에 가려졌다. 모서리까지 판재의 결을 잇고 난간 아래에는 안쪽을 향한 작은 등을 띄엄띄엄 달았다. 필로티 천장의 원형 등은 테두리보다 안으로 들였다.

In the first night view both bends and the passage below disappeared into shadow. The boards now follow each turn. Low lamps face inward from alternate posts. The circular lights above the lower path sit inside raised rims.

![낮과 밤의 같은 장소 / The same views by day and at night](jinju-rhee-seundja.jpg)

위에서부터 중정, 전시실 아래 통로, 위쪽 나무 보행로 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the courtyard, passage under the gallery and upper timber walk. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and sight lines

일반 건물 1동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 148개 경로를 각각 왕복했다. 총 367,554걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 한 걸음의 최대 높이 차는 19.80cm였다.

The model replaces 1 generic building. The walking code followed 148 routes in both directions on detailed, fast and offline terrain. Across 367,554 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 19.80 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 149회 측정했다. 가장 좁은 간격은 약 18.8cm였다.

We checked camera clearance at the entrances in 149 views, including a repeat after changing the ground height. The smallest gap was about 18.8 cm.

## 재생성 / Reproduction

GLB 903,496 bytes, 17,664 triangles, 2 draws.

```sh
node scripts/gen-jinju-rhee-seundja.mjs
node tests/jinju-rhee-seundja.mjs
node tests/museum-entrance-cameras.mjs
```
