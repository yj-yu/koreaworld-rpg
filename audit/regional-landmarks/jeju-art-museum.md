# 제주도립미술관 / Jeju Museum of Art

![같은 자리에서 본 교체 전과 후 / Same view before and after](jeju-art-museum-review.jpg)

왼쪽은 교체 전(`15cee3e50`), 오른쪽은 교체 후(`4dbe3a1a7`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`15cee3e50`, left) and after (`4dbe3a1a7`, right) from the same position, orientation and field of view.

맨 아래 전후 사진은 맑은 여름날 13시에 촬영했다. 위도와 경도는 33.4527395, 126.4888179, 방향은 101.04°, 높이는 3.32059m, 상하 각도는 1.93°, 시야각은 60°다.

The last pair above was captured at 13:00 in clear summer weather. Camera settings were 33.4527395, 126.4888179 (latitude, longitude), heading 101.04°, height 3.32059 m, pitch 1.93° and field of view 60°.

## 위치와 자료 / Site and references

제주시 연동에서 2009년 6월 26일 문을 열었다. 디지털제주문화대전에는 지하 1층, 지상 2층, 연면적 7,087㎡로 기록되어 있다. 서쪽에서 보면 회랑이 수면 위로 길게 가로지르고, 뒤편은 유리 전시동과 밝은 돌벽으로 나뉜다.

The museum in Yeon-dong, Jeju City, opened on 26 June 2009. The Encyclopedia of Jeju Culture gives 7,087 square metres on two storeys and one basement level. From the west a long portico crosses the pool in front of a glass pavilion and pale stone walls.

- [디지털제주문화대전의 연혁과 건물 규모 / Encyclopedia of Jeju Culture, history and dimensions](https://www.grandculture.net/jeju/dir/GC00712112)
- [비짓제주의 서쪽 수공간과 전시관 사진 / Visit Jeju, west pool and galleries](https://visitjeju.net/kr/detail/view?contentsid=CONT_000000000500544)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 169639454](https://www.openstreetmap.org/way/169639454).

모형 기준점에서 가장 높은 부분까지 18.63m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 18.63 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

첫 시안에서는 잔디밭을 따라 다가갈 때 눈높이가 수면보다 약 22cm 낮았다. 산책로의 완만한 부분을 정원 끝까지 연장하고, 길이 내려가는 지점을 옮겼다. 다리 중앙에서 보이는 보와 교각은 구분해서 기둥 사이로 걸을 수 있다.

In the first model the eye on the lawn was about 22 cm below the water. Moving the steeper grade beyond the garden brings the water back into view. The overhead beam has its own clearance above the approach, so the walker can pass between the piers.


작품과 포스터의 도안은 새로 만들었다. 고리 모양의 청동 조형물과 타일 무늬, 수면에 비치는 색은 추정이다. 물은 다리 아래 10.4cm부터 바닥까지 6cm만 표현했다. 물가에서 발이 갑자기 떨어지지 않도록 가장자리와 바닥의 단차를 16.4cm로 잡았다.

The bronze loops, coloured panels and painted reflections are original interpretations. Water begins 10.4 cm below the bridge and covers a shallow bed by 6 cm. The 16.4 cm drop keeps the edge traversable.

![낮과 밤의 같은 장소 / The same views by day and at night](jeju-art-museum.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 55개 경로를 각각 왕복했다. 총 225,882스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 16.40cm였다.

The model replaces one generic building. The walking code followed 55 routes in both directions on detailed, fast and offline terrain. Across 225,882 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 16.40 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 49회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 18.3cm였다.

We measured the gap between the camera and the model on 49 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 18.3 cm.

## 재생성 / Reproduction

GLB 1,067,480 bytes, 14,762 triangles, 2 draws.

```sh
node scripts/gen-jeju-art-museum.mjs
node tests/jeju-art-museum.mjs
node tests/museum-entrance-cameras.mjs
```
