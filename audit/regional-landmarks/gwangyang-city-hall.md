# 광양시청 / Gwangyang City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](gwangyang-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`421c12284`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `421c12284`.

위에서부터 회차로와 본관, 서쪽 잔디밭에서 본 현관, 청사 전경 순이다.

From top to bottom, the rows show the turning circle and main block, the entrance seen from the west lawn and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 34.9397822, 127.6947655, 방향은 49.38°, 높이는 56.89m, 상하 각도는 -19.89°, 시야각은 52°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 34.9397822, longitude 127.6947655, heading 49.38°, height 56.89 m, pitch -19.89° and field of view 52°, with road snapping off.

## 위치와 자료 / Site and references

광양시청은 남쪽 회차로에서 소나무를 지나 본관으로 올라간다. 붉은색과 밝은색 포장이 양쪽 날개동 입구까지 이어진다.

At Gwangyang City Hall the south approach passes a pine in the turning circle before climbing to the main doors. Red and pale pavers continue to the entrances on either side.

- [광양시 청사안내도, 본청 / Gwangyang City Hall floor plans](https://gwangyang.go.kr/menu.es?mid=a11306040100)
- [광양사진공간, 광양시청 전경 / Gwangyang municipal archive, aerial view](https://gwangyang.go.kr/gallery.es?mid=a11400000000&bid=0005&act=view&list_no=20847)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 497331252](https://www.openstreetmap.org/way/497331252).

모형의 최고점은 기준점 위 27.356m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 27.356 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

본관 네 층의 창 위로 두 줄의 태양광 패널이 둥글게 올라간다. 오목하게 휜 측면과 뒤쪽 계단실은 낮은 유리 복도에서 보는 각도에 따라 겹치거나 떨어져 보인다.

Two arcs of solar panels rise over the four storeys of the central block. The curved wing and rear stair tower overlap and separate as the player moves past the low glazed links.

차양 아래에서 천장등은 보이는데 계단 아래쪽이 어두워 정문까지 거리를 가늠하기 어려웠다. 두 줄의 빛을 바닥 줄눈 너머 계단 끝까지 이었다. 보행로 끝에서는 안내판을 담장 안쪽으로 옮겨 잔디와 길 사이에 여유를 뒀다.

The canopy lights were visible from the steps, but the dark lower treads made it hard to judge the distance to the doors. Two rows of light now cross the paving joints and reach the stair edge. Moving the information boards in from the fence leaves more room beside the path.

![낮과 밤의 같은 장소 / The same views by day and at night](gwangyang-city-hall.jpg)

위에서부터 본관 정면, 현관 차양 아래 통로, 동관 출입문 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the front of the main block, the approach under the entrance canopy and the east wing doors. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 250개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 999,156번 확인했고 공중에 뜬 경우는 없었다. 같은 경로를 게임에서도 정밀 지형으로 걸었을 때 20cm 이상 단차는 교체 전 18건에서 교체 후 9건으로 줄었다. 남은 아홉 곳은 모두 기존 도로 가장자리였다.

We walked 250 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 999,156 movement samples. In the game on detailed terrain, we counted 18 height changes of at least 20 cm on the old map and nine on the new one. All nine were on the same road edges as before.

출입구 주변에서 시점 136개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.180m의 여유가 있었다.

Across 136 camera probes at the entrances, the camera stopped at least 0.180 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,290,620 bytes, 19,464 triangles, 2 draws.

```sh
node scripts/gen-gwangyang-city-hall.mjs
node tests/gwangyang-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
